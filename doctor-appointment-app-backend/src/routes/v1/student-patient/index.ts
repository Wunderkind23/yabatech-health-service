import { Router, Request, Response } from 'express';
import systemMiddleware from '../../../middlewares/system.middleware';
import { StudentPatientController } from '../../../controllers/v1';

class StudentPatientRoutes extends StudentPatientController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.route('/').post(this.create);
  }
}

export default new StudentPatientRoutes().router;
