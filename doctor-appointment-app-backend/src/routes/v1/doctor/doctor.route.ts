import { Router, Request, Response } from 'express';
import {
  AuthController,
  DayAvailabilityController,
  DoctorController,
} from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import { availabilityValidator } from '../../../utils/validators';
import authMiddleware from '../../../middlewares/auth.middleware';
import { timeStamp } from 'console';

class DoctorRoutes extends DoctorController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.route('/').get(this.getAll);

    this.router.get('/specialization', this.getBySpecialization);

    this.router
      .route('/:doctorId')
      .get(
        systemMiddleware.formatRequestParamId('doctorId'),
        this.getSingleDoc,
      );

    this.router
      .route('/:doctorId/dashboard')
      .get(
        systemMiddleware.formatRequestParamId('doctorId'),
        this.getDashboard,
      );

    this.router
      .route('/:doctorId/admin')
      .get(
        systemMiddleware.formatRequestParamId('doctorId'),
        this.getSingleDocForAdmin,
      );

    this.router
      .route('/:doctorId/verify')
      .post(
        systemMiddleware.formatRequestParamId('doctorId'),
        this.updateDoctorStatus,
      );

    this.router
      .route('/:doctorId/suspend')
      .post(
        systemMiddleware.formatRequestParamId('doctorId'),
        this.suspendDoctor,
      );
  }
}

export default new DoctorRoutes().router;
