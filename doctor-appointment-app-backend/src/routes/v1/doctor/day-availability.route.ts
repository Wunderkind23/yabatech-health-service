import { Router, Request, Response } from 'express';
import {
  AuthController,
  DayAvailabilityController,
} from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import { availabilityValidator } from '../../../utils/validators';
import authMiddleware from '../../../middlewares/auth.middleware';

class DayAvailabilityRoutes extends DayAvailabilityController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    // this.router.use(authMiddleware.validateUserAccess);
    // this.router.use(authMiddleware.getPermissionAccessDoctors);

    this.router
      .route('/:id')
      .get(systemMiddleware.formatRequestParamId('id'), this.getAll)
      .put(
        systemMiddleware.formatRequestParamId('id'),
        systemMiddleware.validateRequestBody(availabilityValidator.update),
        this.bulkUpdate,
      );
  }
}

export default new DayAvailabilityRoutes().router;
