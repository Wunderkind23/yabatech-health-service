import { Router, Request, Response } from 'express';
import serverConfig from '../../../config/server.config';
import systemMiddleware from '../../../middlewares/system.middleware';
import dayAvailabilityRoutes from './day-availability.route';
import doctorRoutes from './doctor.route';
import payoutRoutes from '../payout/payout.route';

class DoctorRoutes {
  public router: Router;

  constructor() {
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.use('/', doctorRoutes);
    this.router.use('/day-availability', dayAvailabilityRoutes);
    this.router.use('/payout', payoutRoutes);
    // this.router.use('/rating)
  }
}

export default new DoctorRoutes().router;
