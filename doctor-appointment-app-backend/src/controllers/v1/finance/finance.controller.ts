import { Request, Response, NextFunction } from 'express';
import {
  doctorService,
  patientService,
  paymentService,
} from '../../../services';
import { UserRoleEnum } from '../../../enums';

export default class FinanceController {
  protected async getCredit(req: Request, res: Response, next: NextFunction) {
    try {
      const { user } = req;

      let credits: number;

      if (user.payload.role === UserRoleEnum.PATIENT) {
        const patient = await patientService.getOrError({
          userId: user.payload.id,
        });

        credits = patient.credits;
      }

      if (user.payload.role === UserRoleEnum.DOCTOR) {
        const doc = await doctorService.getOrError({
          userId: user.payload.id,
        });

        credits = doc.credits;
      }

      res.status(200).json({
        message: 'Credit retrieved Successfully',
        data: { credits },
      });
    } catch (err) {
      next(err);
    }
  }
}
