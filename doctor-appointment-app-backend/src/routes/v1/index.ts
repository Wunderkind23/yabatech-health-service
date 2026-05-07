import { Router, Request, Response } from 'express';
import serverConfig from '../../config/server.config';
import systemMiddleware from '../../middlewares/system.middleware';
import authRoutes from './auth';
import doctorRoutes from './doctor';
import bookingRoutes from './booking';
import authMiddleware from '../../middlewares/auth.middleware';
import paymentRoutes from './payment';
import financeRoutes from './finance';
import payoutRoutes from './payout/payout.route';
import patientRoutes from './patient';
import studentPatientRoutes from './student-patient';
import ratingRoutes from './rating';
import chatBotRoutes from './chat-bot';

class V1Routes {
  public router: Router;

  constructor() {
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.get('/', (req: Request, res: Response) => {
      res.status(200).json({
        message: 'Welcome to Babcock Healthcare API.',
        data: {
          service: serverConfig.node.service,
          environment: serverConfig.node.env,
          version: serverConfig.node.version,
        },
      });
    });

    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.use('/auth', authRoutes);

    this.router.use(authMiddleware.validateUserAccess);

    this.router.use('/doctor', doctorRoutes);

    this.router.use('/booking', bookingRoutes);

    this.router.use('/payment', paymentRoutes);

    this.router.use('/finance', financeRoutes);

    this.router.use('/payout', payoutRoutes);

    this.router.use('/patient', patientRoutes);

    this.router.use('/student', studentPatientRoutes);

    this.router.use('/rating', ratingRoutes);

    this.router.use('/chat-bot', chatBotRoutes)
  }
}

export default new V1Routes().router;
