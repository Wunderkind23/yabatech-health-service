import { Request, Response, NextFunction } from 'express';
import { doctorService } from '../../../services';
import { WhereOperators, WhereOptions } from 'sequelize';
import { Doctor } from '../../../db/models';
import User from '../../../db/models/auth/user.model';

export default class DoctorController {
  protected async getBySpecialization(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { queryOpts } = req;

      const data = await doctorService.getBySpecialization(queryOpts);

      res.status(200).json({
        message: 'Doctors by specialization retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getSingleDoc(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { doctorId },
      } = req;

      const data = await doctorService.getSingleDoc(doctorId);

      res.status(200).json({
        message: 'Doctor with slot retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async updateDoctorStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { doctorId },
      } = req;

      const data = await doctorService.verifyDoc(doctorId);

      res.status(200).json({
        message: 'Doctor with slot retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async suspendDoctor(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { doctorId },
        queryOpts,
      } = req;

      const data = await doctorService.suspendDoc(doctorId, queryOpts);

      res.status(200).json({
        message: 'Doctor suspended Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getSingleDocForAdmin(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { doctorId },
      } = req;

      const data = await doctorService.getSingleDocForAdmin(doctorId);

      res.status(200).json({
        message: 'Doctor retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { queryOpts } = req;

      const { type } = queryOpts;

      const whereOptions: WhereOptions<Doctor> = {
        isVerified: type === 'verified' ? true : false,
      };

      const data = await doctorService.getAllPaginated(
        whereOptions,
        queryOpts,
        [
          {
            model: User,
            as: 'user',
          },
        ],
      );

      res.status(200).json({
        message: 'Doctors retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async getDashboard(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        paramIds: { doctorId },
      } = req;

      const data = await doctorService.doctorDashboard(doctorId);

      res.status(200).json({
        message: 'Doctor dashboard retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
