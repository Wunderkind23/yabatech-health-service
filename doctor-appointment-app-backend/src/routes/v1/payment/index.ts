import { Router, Request, Response } from 'express';
import serverConfig from '../../../config/server.config';
import systemMiddleware from '../../../middlewares/system.middleware';
import { PaymentController } from '../../../controllers/v1/payment';

class PaymentRoutes extends PaymentController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    // TODO: ADD VALIDATORS HERE
    this.router.route('/').post(this.createCheckout);

    this.router.route('/verify').post(this.verify);
  }
}

export default new PaymentRoutes().router;
