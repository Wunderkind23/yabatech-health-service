import { Router } from 'express';

import systemMiddleware from '../../../middlewares/system.middleware';
import {
  availabilityValidator,
  payoutValidatorUtil,
} from '../../../utils/validators';
import authMiddleware from '../../../middlewares/auth.middleware';
import PayoutController from '../../../controllers/v1/doctor/payout.controller';

class PayoutRoutes extends PayoutController {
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
      .route('/')
      .post(
        systemMiddleware.validateRequestBody(payoutValidatorUtil.create),
        this.request,
      )
      .get(this.getAll);

    this.router
      .route('/:id/paid')
      .patch(
        systemMiddleware.formatRequestParamId('id'),
        this.updateStatusPaid,
      );

    this.router
      .route('/:id/reject')
      .patch(
        systemMiddleware.formatRequestParamId('id'),
        this.updateStatusRejected,
      );
  }
}

export default new PayoutRoutes().router;
