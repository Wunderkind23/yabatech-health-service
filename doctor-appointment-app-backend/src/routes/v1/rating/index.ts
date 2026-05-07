import systemMiddleware from '../../../middlewares/system.middleware';
import { Router } from 'express';
import { payoutValidatorUtil } from '../../../utils/validators';
import { RatingController } from '../../../controllers/v1';

class RatingRoutes extends RatingController {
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
      .post(this.create)
      .get(systemMiddleware.formatRequestParamId('id'), this.getAllByDoc);
  }
}

export default new RatingRoutes().router;
