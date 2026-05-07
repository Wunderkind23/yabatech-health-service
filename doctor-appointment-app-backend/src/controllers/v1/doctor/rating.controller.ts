import { Request, Response, NextFunction } from 'express';
import { ratingService } from '../../../services';

export default class RatingController {
  protected async getAllByDoc(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id: doctorId },
        queryOpts,
      } = req;

      const data = await ratingService.getAllPaginated({ doctorId }, queryOpts);

      res.status(200).json({
        message: 'Doctor ratings retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;

      const data = await ratingService.addRating(body);
      res.status(200).json({
        message: 'Doctor rating creating Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
