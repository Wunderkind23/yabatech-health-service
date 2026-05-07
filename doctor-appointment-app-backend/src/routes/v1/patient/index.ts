import { Router, Request, Response } from 'express';
import systemMiddleware from '../../../middlewares/system.middleware';
import { PatientController } from '../../../controllers/v1';

class PatientRoutes extends PatientController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.route('/').get(this.getAll);

    this.router.route('/revoke').post(this.revokeStudentAccess);

    this.router.route('/suspend').post(this.suspend);
  }
}

export default new PatientRoutes().router;
