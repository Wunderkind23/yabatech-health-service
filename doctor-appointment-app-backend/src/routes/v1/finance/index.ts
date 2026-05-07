import { Router, Request, Response } from 'express';
import serverConfig from '../../../config/server.config';
import systemMiddleware from '../../../middlewares/system.middleware';
import { PaymentController } from '../../../controllers/v1/payment';
import { execPath } from 'process';
import { FinanceController } from '../../../controllers/v1';

class FinanceRoutes extends FinanceController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    // TODO: ADD VALIDATORS HERE
    this.router.route('/credits').get(this.getCredit);
  }
}

export default new FinanceRoutes().router;
