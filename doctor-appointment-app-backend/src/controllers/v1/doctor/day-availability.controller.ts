import { Request, Response, NextFunction } from 'express';
import { dayAvailabilityService } from '../../../services';

export default class DayAvailabilityController {
  protected async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        paramIds: { id: doctorId },
      } = req;

      const data = await dayAvailabilityService.getAll({ doctorId });
      
      res.status(200).json({
        message: 'Doctor day Availability retrieved Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async bulkUpdate(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        body,
        paramIds: { id: doctorId },
      } = req;

      const data = await dayAvailabilityService.updateWeeklyAvailability(
        doctorId,
        body,
      );
      res.status(200).json({
        message: 'Doctor day Availability Updated Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
