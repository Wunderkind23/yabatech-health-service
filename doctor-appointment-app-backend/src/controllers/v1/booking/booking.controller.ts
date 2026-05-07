import { NextFunction, Request, Response } from 'express';
import {
  bookingService,
  doctorService,
  patientService,
} from '../../../services';
import { AppointmentStatusEnum, UserRoleEnum } from '../../../enums';
import { WhereOptions } from 'sequelize';
import { Booking } from '../../../db/models';

class BookingController {
  public async createBooking(req: Request, res: Response, next: NextFunction) {
    try {
      const { body, user } = req;

      const patient = await patientService.getOrError({
        userId: user?.payload.id,
      });

      const data = await bookingService.create(patient.id, body);

      res.status(200).json({
        message: 'Booking created successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async updateNote(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        body,
        user,
        paramIds: { id },
      } = req;

      const doctor = await doctorService.getOrError({
        userId: user?.payload.id,
      });

      const data = await bookingService.addNote(id, doctor.id, body);

      res.status(200).json({
        message: 'Booking note added successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async bookingComplete(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id },
      } = req;

      const data = await bookingService.finishBooking(id);

      res.status(200).json({
        message: 'Booking session completed successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getBooking(req: Request, res: Response, next: NextFunction) {
    try {
      const bookingId = parseInt(req.params.id);

      const data = await bookingService.getOrError(
        { id: bookingId },
        bookingService.includables,
      );

      res.status(200).json({
        message: 'Booking retrieved successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async cancelBooking(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id: bookingId },
      } = req;

      await bookingService.cancel(bookingId);

      res.status(200).json({
        message: 'Booking cancelled successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  public async beginBooking(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id: bookingId },
      } = req;

      const data = await bookingService.start(bookingId);

      res.status(200).json({
        message: 'Booking started successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getAppointments(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { queryOpts, user } = req;

      const doctor = await doctorService.getOrError({
        userId: user?.payload.id,
      });

      const data = await bookingService.upcomingAppointments(
        doctor.id,
        queryOpts,
      );

      res.status(200).json({
        message: 'Upcoming appointment retrieved successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getAllAppointments(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { queryOpts, user } = req;

      const role = user?.payload.role;

      let id: number;

      if (role === UserRoleEnum.PATIENT) {
        const patient = await patientService.getOrError({
          userId: user?.payload.id,
        });

        id = patient.id;
      }

      if (role === UserRoleEnum.DOCTOR) {
        const doctor = await doctorService.getOrError({
          userId: user?.payload.id,
        });

        id = doctor.id;
      }

      const whereOptions: WhereOptions<Booking> = {
        ...(role === UserRoleEnum.DOCTOR
          ? { doctorId: id }
          : { patientId: id }),
        ...(role === UserRoleEnum.DOCTOR && {
          status: [
            AppointmentStatusEnum.SCHEDULED,
            AppointmentStatusEnum.IN_PROGRESS,
          ],
        }),
      };

      const data = await bookingService.getAllPaginated(
        whereOptions,
        queryOpts,
        bookingService.includables,
      );

      res.status(200).json({
        message: 'Appointment retrieved successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async generateVideoRoom(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id: bookingId },
        user: { payload },
      } = req;

      const userId = payload?.doctor ? payload.doctor.id : payload.patient.id;
      const userType = payload.role;

      const data = await bookingService.generateVideoCallRoom(
        bookingId,
        userId,
        userType,
      );

      res.status(200).json({
        message: 'Video room generated successfully',
        data: {
          roomId: data.roomId,
          booking: {
            id: data.booking.id,
            status: data.booking.status,
            bookingDate: data.booking.bookingDate,
            startTime: data.booking.startTime,
            endTime: data.booking.endTime,
            medicalConcern: data.booking.medicalConcern,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async canStartVideoCall(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const bookingId = parseInt(req.params.id);

      const data = await bookingService.canStartVideoCall(bookingId);

      res.status(200).json({
        message: data.canStart
          ? 'Call can be started'
          : data.reason || 'Call cannot be started',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async startVideoCall(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id: bookingId },
        user: { payload },
      } = req;

      const userId = payload.doctor ? payload.doctor.id : payload.patient.id;
      const userType = payload.role;

      const data = await bookingService.startVideoCall(
        bookingId,
        userId,
        userType,
      );

      res.status(200).json({
        message: 'Call started successfully',
        data: {
          callStartedAt: data.callStartedAt,
          status: data.status,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async endVideoCall(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id: bookingId },
        user: { payload },
      } = req;

      const userId = payload.doctor ? payload.doctor.id : payload.patient.id;
      const userType = payload.role;

      const data = await bookingService.endVideoCall(
        bookingId,
        userId,
        userType,
        false,
      );

      res.status(200).json({
        message: 'Call ended successfully',
        data: {
          callEndedAt: data.callEndedAt,
          callDuration: data.callDuration,
          status: data.status,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async getVideoCallStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id: bookingId },
        user: { payload },
      } = req;

      const userId = payload.doctor ? payload.doctor.id : payload.patient.id;
      const userType = payload.role;

      const data = await bookingService.getVideoCallStatus(
        bookingId,
        userId,
        userType,
      );

      res.status(200).json({
        message: 'Video call status retrieved successfully',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getActiveVideoCalls(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { id: bookingId },
        user: { payload },
      } = req;

      const userId = payload.doctor ? payload.doctor.id : payload.patient.id;
      const userType = payload.role;

      const data = await bookingService.getActiveVideoCalls(userId, userType);

      res.status(200).json({
        message: 'Active video calls retrieved successfully',
        data: {
          count: data.length,
          activeCalls: data,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async getCallHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id: bookingId },
        user: { payload },
      } = req;

      const userId = payload.doctor ? payload.doctor.id : payload.patient.id;
      const userType = payload.role;

      const limit = parseInt(req.query.limit as string) || 10;

      const data = await bookingService.getCallHistory(userId, userType, limit);

      res.status(200).json({
        message: 'Call history retrieved successfully',
        data: {
          count: data.length,
          history: data,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export default BookingController;
