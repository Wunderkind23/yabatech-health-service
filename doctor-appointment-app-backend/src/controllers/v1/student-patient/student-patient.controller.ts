import { Request, Response, NextFunction } from 'express';
import { studentPatientService } from '../../../services';

export default class StudentPatientController {
  protected async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;

      const data = await studentPatientService.create(body);

      res.status(200).json({
        message: 'Student Patient created Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
