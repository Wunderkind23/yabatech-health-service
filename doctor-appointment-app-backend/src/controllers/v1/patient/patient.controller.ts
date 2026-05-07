import { Request, Response, NextFunction } from 'express';
import { patientService } from '../../../services';
import { Op, WhereOptions } from 'sequelize';
import { Patient } from '../../../db/models';
import User from '../../../db/models/auth/user.model';

export default class PatientController {
  protected async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { queryOpts } = req;

      const { search, type } = queryOpts;

      const whereOptions: WhereOptions<Patient> = {
        isStudent: type === 'student' ? true : false,
      };

      const include = [
        {
          model: User,
          as: 'user',
          required: true,
          where: search
            ? {
                [Op.or]: [
                  { firstName: { [Op.iLike]: `%${search}%` } },
                  { lastName: { [Op.iLike]: `%${search}%` } },
                  {
                    [Op.and]: [
                      {
                        firstName: { [Op.iLike]: `%${search.split(' ')[0]}%` },
                      },
                      {
                        lastName: {
                          [Op.iLike]: `%${search.split(' ')[1] || ''}%`,
                        },
                      },
                    ],
                  },
                ],
              }
            : undefined,
        },
      ];

      const data = await patientService.getAllPaginated(
        whereOptions,
        queryOpts,
        include,
      );

      res.status(200).json({
        message: 'Patients retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async revokeStudentAccess(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;
      const { patientId } = body;

      const data = await patientService.revokeStudent(patientId);

      res.status(200).json({
        message: 'Patients student privileges revoked Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async suspend(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;

      const data = await patientService.suspend(body);

      res.status(200).json({
        message: 'Patient suspended Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
