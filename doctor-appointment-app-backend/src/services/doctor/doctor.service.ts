import { col, fn, Transaction } from 'sequelize';
import Doctor from '../../db/models/doctor/doctor.model';
import BaseService from '../base.service';
import { dayAvailabilityService } from './index';
import { BadRequestError, NotFoundError } from '../../errors';
import { ReqQueryOptions } from '../../interfaces/common.interface';
import { DayAvailability, Rating } from '../../db/models';
import bookingService from '../booking/booking.service';
import { bookingValidatorHelper } from '../../helper/service-validations/booking';
import User from '../../db/models/auth/user.model';
import { AppointmentStatusEnum, PayoutStatusEnum } from '../../enums';
import earingService from './earning.service';
import Earnings from '../../db/models/finance/earning.model';
import payoutService from './payout.service';

class DoctorService extends BaseService<Doctor> {
  constructor() {
    super(Doctor, 'Doctor');
  }

  private doctorModel = Doctor;
  public async create(
    data: Partial<Doctor>,
    transaction?: Transaction,
  ): Promise<Doctor> {
    const {
      userId,
      medicalLicense,
      specialization,
      yearsOfExperience,
      hospitalAffiliation,
      professionalBio,
      termsAccepted,
    } = data;

    const checkMedicalLicense = await this.doctorModel.findOne({
      where: { medicalLicense },
      transaction,
    });

    if (checkMedicalLicense) {
      throw new BadRequestError('You cannot use someone elses license.');
    }

    const attributes = {
      userId,
      medicalLicense,
      specialization,
      yearsOfExperience,
      hospitalAffiliation,
      professionalBio,
      termsAccepted,
    };

    const [doctor] = await this.doctorModel.findOrCreate({
      where: { userId },
      defaults: attributes,
      transaction,
    });

    await dayAvailabilityService.bulkCreateForDoctor(doctor.id, transaction);

    await Earnings.create({ doctorId: doctor.id }, { transaction });

    return doctor;
  }

  public async getBySpecialization(
    queryOpts: ReqQueryOptions,
  ): Promise<Partial<Doctor>[]> {
    const { type } = queryOpts;

    const doctors = await this.doctorModel.findAll({
      where: {
        ...(type && { specialization: type }),
        isVerified: true,
        isSuspended: false,
      },
      include: {
        model: User,
        as: 'user',
      },
    });

    const doctorIds = doctors.map((doc) => doc.id);

    const ratings = await Rating.findAll({
      where: {
        doctorId: doctorIds,
      },
      attributes: ['doctorId', [fn('AVG', col('rating')), 'avgRating']],
      group: ['doctorId'],
      raw: true,
    });

    const ratingMap = new Map(
      ratings.map((r: any) => [
        r.doctorId,
        Math.min(Number(r.avgRating) || 0, 5),
      ]),
    );

    const doctorsWithRating = doctors.map((doctor) => ({
      ...doctor.toJSON(),
      rating: Number((ratingMap.get(doctor.id) || 0).toFixed(1)),
    }));

    return doctorsWithRating;
  }

  public async getSingleDoc(id: number) {
    const doctor = await Doctor.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
        },
        {
          model: DayAvailability,
          as: 'dayAvailabilities',
        },
        {
          model: Rating,
          as: 'ratings',
        },
      ],
    });

    if (!doctor) {
      throw new NotFoundError('Doctor not found');
    }

    const ratings = await Rating.findAll({
      where: {
        doctorId: doctor.id,
      },
      attributes: ['doctorId', [fn('AVG', col('rating')), 'avgRating']],
      group: ['doctorId'],
      raw: true,
    });

    const ratingMap = new Map(
      ratings.map((r: any) => [
        r.doctorId,
        Math.min(Number(r.avgRating) || 0, 5),
      ]),
    );

    const availability = await DayAvailability.findAll({
      where: { doctorId: doctor.id },
      order: [['dayOfWeek', 'ASC']],
    });

    const bookedSlots = await bookingService.getBookedSlotsForDoctor(
      doctor.id,
      4,
    );

    const slotsForNextDays = bookingValidatorHelper.generateSlotsForNextDays(
      availability.map((a) => a.toJSON()),
      bookedSlots,
      4,
      30,
    );

    return {
      ...doctor.toJSON(),
      rating: Number((ratingMap.get(doctor.id) || 0).toFixed(1)),
      availability: slotsForNextDays,
    };
  }

  public async getSingleDocForAdmin(id: number) {
    const doctor = await this.getOrError({ id }, [
      {
        model: User,
        as: 'user',
      },
    ]);

    return doctor;
  }

  public async suspendDoc(id: number, options: ReqQueryOptions) {
    const doctor = await this.getOrError({ id });
    const { type } = options;

    if (type === 'suspend') {
      if (doctor.isSuspended === true) {
        throw new BadRequestError('Doctor already suspended.');
      }

      doctor.isSuspended = true;
      await doctor.save();
    }

    if (type === 'reinstate') {
      if (doctor.isSuspended === false) {
        throw new BadRequestError('Doctor already reinstated.');
      }

      doctor.isSuspended = false;
      await doctor.save();
    }

    return doctor;
  }

  public async verifyDoc(id: number) {
    const doctor = await this.getOrError({ id });

    if (doctor.isVerified === true) {
      throw new BadRequestError('Doctor already verified.');
    }

    doctor.isVerified = true;

    await doctor.save();
    return doctor;
  }

  public async doctorDashboard(id: number) {
    const doctor = await this.getOrError({ id });

    const totalEarnings = await earingService.sum('earning', {
      doctorId: doctor.id,
    });

    const totalPayouts = await payoutService.sum('amount', {
      doctorId: doctor.id,
      status: PayoutStatusEnum.PAID,
    });

    const completedAppointment = await bookingService.count({
      doctorId: id,
      status: AppointmentStatusEnum.COMPLETED,
    });

    return {
      totalPayouts: totalPayouts * 200,
      totalEarnings: totalEarnings * 200,
      availableBalance: doctor.credits,
      completedAppointment,
    };
  }
}

export default new DoctorService();
