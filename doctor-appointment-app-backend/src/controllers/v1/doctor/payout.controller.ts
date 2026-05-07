import { Request, Response, NextFunction } from 'express';
import payoutService from '../../../services/doctor/payout.service';
import { Doctor } from '../../../db/models';
import User from '../../../db/models/auth/user.model';

export default class PayoutController {
  protected async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { queryOpts } = req;

      const { type } = queryOpts;

      const data = await payoutService.getAllPaginated(
        {
          ...(type && { status: type }),
        },
        queryOpts,
        [
          {
            model: Doctor,
            as: 'doctor',
            include: [
              {
                model: User,
                as: 'user',
              },
            ],
          },
        ],
      );

      res.status(200).json({
        message: 'Payout Request retrieved successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async request(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;

      const data = await payoutService.create(body);

      res.status(200).json({
        message: 'Payout Request created Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async updateStatusPaid(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        body,
        paramIds: { id },
      } = req;

      const data = await payoutService.paid(id, body);

      res.status(200).json({
        message: 'Payout Request updated Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async updateStatusRejected(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const {
        body,
        paramIds: { id },
      } = req;

      const data = await payoutService.rejected(id, body);

      res.status(200).json({
        message: 'Payout Request updated Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
