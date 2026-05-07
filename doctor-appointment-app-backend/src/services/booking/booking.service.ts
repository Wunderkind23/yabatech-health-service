import { Op, Transaction } from 'sequelize';
import {
  Booking,
  Doctor,
  Earnings,
  Patient,
  StudentPatient,
} from '../../db/models';
import { AppointmentStatusEnum, UserRoleEnum } from '../../enums';
import { BadRequestError, UnauthorizedError } from '../../errors';
import { ReqQueryOptions } from '../../interfaces/common.interface';
import BaseService from '../base.service';
import { doctorService } from '../doctor';
import { patientService } from '../patient';
import { addDays, startOfDay, isBefore, isAfter, endOfDay } from 'date-fns';
import { bookingValidatorHelper } from '../../helper/service-validations/booking';
import { CreateBookingDto } from '../../interfaces/dtos/booking';
import User from '../../db/models/auth/user.model';
import uuid from 'uuid-random';
import logger from '../../logger';
import earingService from '../doctor/earning.service';

class BookingService extends BaseService<Booking> {
  constructor() {
    super(Booking, 'Booking');
  }

  public includables = [
    this.generateIncludeable(Doctor, 'doctor', undefined, undefined, [
      this.generateIncludeable(User, 'user'),
    ]),
    this.generateIncludeable(Patient, 'patient', undefined, undefined, [
      this.generateIncludeable(User, 'user'),
    ]),
  ];

  public async create(
    patientId: number,
    data: CreateBookingDto,
  ): Promise<Booking> {
    const { doctorId, bookingDate, medicalConcern, startTime, endTime, type } =
      data;

    const creditCost = 5;

    return this.defaultModel.sequelize!.transaction(
      async (transaction: Transaction) => {
        const patient = await patientService.getWithTransaction(
          { id: patientId },
          transaction,
        );

        const doctor = await doctorService.getWithTransaction(
          { id: doctorId },
          transaction,
        );

        bookingValidatorHelper.validateBookingDate(
          new Date(bookingDate),
          startTime,
        );

        bookingValidatorHelper.validateFutureTime(startTime);
        bookingValidatorHelper.validateTimeOrder(startTime, endTime);
        bookingValidatorHelper.validateDuration(startTime, endTime, 30);
        bookingValidatorHelper.validateTimeAlignment(startTime, endTime);

        await bookingValidatorHelper.validateDoctorAvailability(
          doctorId,
          startTime,
          endTime,
          transaction,
        );

        await bookingValidatorHelper.validateNoConflictingBookings(
          doctorId,
          startTime,
          endTime,
          transaction,
        );

        const needCredit = await bookingValidatorHelper.validatePatientCredits(
          patientId,
          creditCost,
          transaction,
        );

        if (needCredit) {
          await Patient.update(
            {
              credits: patient.credits - creditCost,
            },
            {
              where: { id: patientId },
              transaction,
            },
          );

          const doc = await Doctor.update(
            {
              credits: Number(doctor.credits) + creditCost,
            },
            {
              where: { id: doctorId },
              transaction,
            },
          );

          await Earnings.create(
            { doctorId: doctor.id, earning: creditCost },
            { transaction },
          );
        }

        const booking = await Booking.create(
          {
            patientId,
            doctorId,
            bookingDate: new Date(bookingDate),
            medicalConcern,
            startTime,
            endTime,
            creditCost,
            status: AppointmentStatusEnum.SCHEDULED,
            doctorNote: '',
            type,
          },
          { transaction },
        );

        return booking;
      },
    );
  }

  public async getBookingById(id: number): Promise<Booking | null> {
    return Booking.findByPk(id, {
      include: this.includables,
    });
  }

  public async cancel(bookingId: number): Promise<Booking> {
    return this.defaultModel.sequelize!.transaction(
      async (transaction: Transaction) => {
        const booking = await Booking.findOne({
          where: { id: bookingId },
          transaction,
        });

        if (!booking) {
          throw new BadRequestError('Booking not found');
        }

        if (booking.status === 'CANCELLED') {
          throw new BadRequestError('Booking is already cancelled');
        }

        if (booking.status === 'COMPLETED') {
          throw new BadRequestError('Cannot cancel a completed booking');
        }

        const patientId = booking.patientId;

        const student = await StudentPatient.findOne({ where: { patientId } });

        if (!student) {
          await Patient.increment(
            { credits: booking.creditCost },
            { where: { id: booking.patientId }, transaction },
          );
        }

        await Doctor.decrement(
          { credits: booking.creditCost },
          { where: { id: booking.doctorId }, transaction },
        );

        booking.status = AppointmentStatusEnum.CANCELLED;

        await booking.save({ transaction });

        return booking;
      },
    );
  }

  public async start(bookingId: number): Promise<Booking> {
    return this.defaultModel.sequelize!.transaction(
      async (transaction: Transaction) => {
        const booking = await Booking.findOne({
          where: { id: bookingId },
          transaction,
        });

        if (!booking) {
          throw new BadRequestError('Appointment not found');
        }

        if (booking.status === 'IN_PROGRESS') {
          return booking;
        }

        if (booking.status === 'COMPLETED') {
          throw new BadRequestError('Cannot start a completed appointment');
        }

        if (booking.status === 'CANCELLED') {
          throw new BadRequestError('Cannot start a cancelled appointment');
        }

        booking.status = AppointmentStatusEnum.IN_PROGRESS;

        await booking.save({ transaction });

        return booking;
      },
    );
  }

  public async upcomingAppointments(
    doctorId: number,
    queryOpts: ReqQueryOptions,
  ) {
    const bookings = await this.getAllPaginated(
      {
        doctorId,
        status: [
          AppointmentStatusEnum.SCHEDULED,
          AppointmentStatusEnum.IN_PROGRESS,
        ],
      },
      queryOpts,
      this.includables,
    );

    return bookings;
  }

  public async addNote(
    id: number,
    doctorId: number,
    data: { doctorNote: string },
  ) {
    const { doctorNote } = data;

    const booking = await this.getOrError({ id, doctorId });
    booking.update({ doctorNote });
    booking.save();

    return booking;
  }

  public async finishBooking(id: number) {
    const booking = await this.getOrError({ id });

    booking.update({ status: AppointmentStatusEnum.COMPLETED });
    booking.save();

    return booking;
  }

  public async getBookedSlotsForDoctor(
    doctorId: number,
    numberOfDays: number = 4,
  ): Promise<{ startTime: Date; endTime: Date }[]> {
    const today = new Date();
    const endDate = addDays(today, numberOfDays);

    const appointments = await this.defaultModel.findAll({
      where: {
        doctorId,
        startTime: {
          [Op.between]: [startOfDay(today), endOfDay(endDate)],
        },
        status: {
          [Op.notIn]: ['CANCELLED'],
        },
      },
      attributes: ['startTime', 'endTime'],
    });

    return appointments.map((apt) => ({
      startTime: new Date(apt.startTime),
      endTime: new Date(apt.endTime),
    }));
  }

  public async generateVideoCallRoom(
    bookingId: number,
    userId: number,
    userType: UserRoleEnum,
  ): Promise<{ roomId: string; booking: Booking }> {
    const booking = await this.getBookingById(bookingId);

    if (!booking) {
      throw new BadRequestError('Booking not found');
    }

    // Verify user is authorized for this booking
    const isAuthorized =
      (userType === UserRoleEnum.PATIENT && booking.patientId === userId) ||
      (userType === UserRoleEnum.DOCTOR && booking.doctorId === userId);

    if (!isAuthorized) {
      throw new UnauthorizedError(
        'You are not authorized to access this booking',
      );
    }

    // Check booking status
    if (booking.status === AppointmentStatusEnum.CANCELLED) {
      throw new BadRequestError('Cannot start call for a cancelled booking');
    }

    if (
      booking.status === AppointmentStatusEnum.COMPLETED &&
      booking.callEndedAt
    ) {
      throw new BadRequestError('This call has already been completed');
    }

    // Generate room ID if it doesn't exist
    if (!booking.roomId) {
      booking.roomId = `room-${uuid()}`;

      await booking.save();
    }

    return {
      roomId: booking.roomId,
      booking,
    };
  }

  public async startVideoCall(
    bookingId: number,
    userId: number,
    userType: UserRoleEnum,
  ): Promise<Booking> {
    const booking = await this.getBookingById(bookingId);

    if (!booking) {
      throw new BadRequestError('Booking not found');
    }

    const isAuthorized =
      (userType === UserRoleEnum.PATIENT && booking.patientId === userId) ||
      (userType === UserRoleEnum.DOCTOR && booking.doctorId === userId);

    if (!isAuthorized) {
      throw new UnauthorizedError(
        'You are not authorized to access this booking',
      );
    }

    const now = new Date();
    const startTime = new Date(booking.startTime);
    const endTime = new Date(booking.endTime);

    // Check if current time is before start time
    if (isBefore(now, startTime)) {
      const minutesUntilStart = Math.ceil(
        (startTime.getTime() - now.getTime()) / 60000,
      );
      throw new BadRequestError(
        `Call cannot be started yet. Please wait ${minutesUntilStart} minute(s) until ${startTime.toLocaleTimeString()}`,
      );
    }

    if (isAfter(now, endTime)) {
      throw new BadRequestError('The scheduled call time has expired');
    }

    // Only start the call once (first person to join)
    if (!booking.callStartedAt) {
      booking.callStartedAt = new Date();
      booking.status = AppointmentStatusEnum.IN_PROGRESS;
      await booking.save();
    }

    return booking;
  }

  public async endVideoCall(
    bookingId: number,
    userId?: number,
    userType?: UserRoleEnum,
    isAutomatic: boolean = false,
  ): Promise<Booking> {
    return this.defaultModel.sequelize!.transaction(
      async (transaction: Transaction) => {
        const booking = await Booking.findOne({
          where: { id: bookingId },
          transaction,
        });

        if (!booking) {
          throw new BadRequestError('Booking not found');
        }

        // Verify user is authorized (skip for automatic ending)
        if (!isAutomatic && userId && userType) {
          const isAuthorized =
            (userType === UserRoleEnum.PATIENT &&
              booking.patientId === userId) ||
            (userType === UserRoleEnum.DOCTOR && booking.doctorId === userId);

          if (!isAuthorized) {
            throw new UnauthorizedError(
              'You are not authorized to access this booking',
            );
          }
        }

        // Only end the call once
        if (!booking.callEndedAt) {
          booking.callEndedAt = new Date();

          // Calculate duration in minutes
          if (booking.callStartedAt) {
            const durationMs =
              booking.callEndedAt.getTime() - booking.callStartedAt.getTime();
            booking.callDuration = Math.round(durationMs / 60000);
          }

          booking.status = AppointmentStatusEnum.COMPLETED;
          await booking.save({ transaction });
        }

        return booking;
      },
    );
  }

  public async getVideoCallStatus(
    bookingId: number,
    userId: number,
    userType: UserRoleEnum,
  ): Promise<{
    roomId: string | null;
    callStartedAt: Date | null;
    callEndedAt: Date | null;
    callDuration: number | null;
    status: AppointmentStatusEnum;
    isActive: boolean;
    canStart: boolean;
    shouldEnd: boolean;
    timeUntilStart?: number;
    timeUntilEnd?: number;
  }> {
    const booking = await this.getBookingById(bookingId);

    if (!booking) {
      throw new BadRequestError('Booking not found');
    }

    const isAuthorized =
      (userType === UserRoleEnum.PATIENT && booking.patientId === userId) ||
      (userType === UserRoleEnum.DOCTOR && booking.doctorId === userId);

    if (!isAuthorized) {
      throw new UnauthorizedError(
        'You are not authorized to access this booking',
      );
    }

    const now = new Date();
    const startTime = new Date(booking.startTime);
    const endTime = new Date(booking.endTime);

    const canStart = !isBefore(now, startTime) && !isAfter(now, endTime);
    const shouldEnd =
      isAfter(now, endTime) && booking.callStartedAt && !booking.callEndedAt;

    if (shouldEnd) {
      await this.endVideoCall(bookingId, undefined, undefined, true);
      const updatedBooking = await this.getBookingById(bookingId);
      return {
        roomId: updatedBooking!.roomId,
        callStartedAt: updatedBooking!.callStartedAt,
        callEndedAt: updatedBooking!.callEndedAt,
        callDuration: updatedBooking!.callDuration,
        status: updatedBooking!.status,
        isActive: false,
        canStart: false,
        shouldEnd: false,
      };
    }

    return {
      roomId: booking.roomId,
      callStartedAt: booking.callStartedAt,
      callEndedAt: booking.callEndedAt,
      callDuration: booking.callDuration,
      status: booking.status,
      isActive: !!(booking.callStartedAt && !booking.callEndedAt),
      canStart,
      shouldEnd,
      timeUntilStart: isBefore(now, startTime)
        ? Math.ceil((startTime.getTime() - now.getTime()) / 60000)
        : undefined,
      timeUntilEnd: !isAfter(now, endTime)
        ? Math.ceil((endTime.getTime() - now.getTime()) / 60000)
        : undefined,
    };
  }

  public async getActiveVideoCalls(
    userId: number,
    userType: UserRoleEnum,
  ): Promise<Booking[]> {
    const whereClause: any = {
      status: AppointmentStatusEnum.IN_PROGRESS,
      callStartedAt: { [Op.ne]: null },
      callEndedAt: null,
    };

    if (userType === UserRoleEnum.PATIENT) {
      whereClause.patientId = userId;
    } else {
      whereClause.doctorId = userId;
    }

    return this.defaultModel.findAll({
      where: whereClause,
      include: this.includables,
      order: [['callStartedAt', 'DESC']],
    });
  }

  public async getCallHistory(
    userId: number,
    userType: UserRoleEnum,
    limit: number = 10,
  ): Promise<Booking[]> {
    const whereClause: any = {
      status: AppointmentStatusEnum.COMPLETED,
      callStartedAt: { [Op.ne]: null },
      callEndedAt: { [Op.ne]: null },
    };

    if (userType === UserRoleEnum.PATIENT) {
      whereClause.patientId = userId;
    } else {
      whereClause.doctorId = userId;
    }

    return this.defaultModel.findAll({
      where: whereClause,
      include: this.includables,
      order: [['callEndedAt', 'DESC']],
      limit,
    });
  }

  public async canStartVideoCall(bookingId: number): Promise<{
    canStart: boolean;
    reason?: string;
    minutesUntilStart?: number;
  }> {
    const booking = await this.getBookingById(bookingId);

    if (!booking) {
      return { canStart: false, reason: 'Booking not found' };
    }

    if (booking.status === AppointmentStatusEnum.CANCELLED) {
      return { canStart: false, reason: 'Booking is cancelled' };
    }

    if (
      booking.status === AppointmentStatusEnum.COMPLETED &&
      booking.callEndedAt
    ) {
      return { canStart: false, reason: 'Call already completed' };
    }

    const now = new Date();
    const startTime = new Date(booking.startTime);
    const endTime = new Date(booking.endTime);

    // Check if before start time
    if (isBefore(now, startTime)) {
      const minutesUntilStart = Math.ceil(
        (startTime.getTime() - now.getTime()) / 60000,
      );
      return {
        canStart: false,
        reason: `Call starts at ${startTime.toLocaleTimeString()}`,
        minutesUntilStart,
      };
    }

    if (isAfter(now, endTime)) {
      return {
        canStart: false,
        reason: 'The scheduled call time has expired',
      };
    }

    return { canStart: true };
  }

  public async autoEndExpiredCalls(): Promise<void> {
    const now = new Date();

    // TODO: DO I NEED MORE CHECKS HERE
    const expiredCalls = await this.defaultModel.findAll({
      where: {
        status: [
          AppointmentStatusEnum.IN_PROGRESS,
          AppointmentStatusEnum.SCHEDULED,
        ],
        endTime: { [Op.lt]: now },
      },
    });

    console.log(expiredCalls, 'This are the expired calls');

    for (const booking of expiredCalls) {
      try {
        await this.endVideoCall(booking.id, undefined, undefined, true);
        logger.debug(`Auto-ended call for booking ${booking.id}`);
      } catch (error) {
        logger.error(
          `Failed to auto-end call for booking ${booking.id}:`,
          error,
        );
      }
    }
  }

  public async changeBookingStatus({
    bookingId,
    status,
  }: {
    bookingId: number;
    status: AppointmentStatusEnum;
  }) {
    const booking = await this.getOrError({ id: bookingId });

    const currentStatus = booking.status;

    if (
      currentStatus === AppointmentStatusEnum.CANCELLED &&
      status === AppointmentStatusEnum.IN_PROGRESS
    ) {
      throw new BadRequestError('Cancelled appointments cannot be started');
    }

    if (
      currentStatus === AppointmentStatusEnum.CANCELLED ||
      currentStatus === AppointmentStatusEnum.COMPLETED
    ) {
      throw new BadRequestError(`Cannot change status from ${currentStatus}`);
    }

    if (
      currentStatus === AppointmentStatusEnum.SCHEDULED &&
      status === AppointmentStatusEnum.COMPLETED
    ) {
      throw new BadRequestError(
        'Scheduled appointment must be in progress before completion',
      );
    }

    if (
      currentStatus === AppointmentStatusEnum.IN_PROGRESS &&
      status === AppointmentStatusEnum.SCHEDULED
    ) {
      throw new BadRequestError(
        'Cannot revert an appointment back to scheduled',
      );
    }

    booking.status = status;
    return booking.save();
  }
}

export default new BookingService();
