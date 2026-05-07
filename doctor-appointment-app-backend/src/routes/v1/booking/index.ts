import { Router, Request, Response } from 'express';
import { BookingController } from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import authMiddleware from '../../../middlewares/auth.middleware';
import { bookingValidator } from '../../../utils/validators';

class BookingRoutes extends BookingController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router
      .route('/')
      .post(
        systemMiddleware.validateRequestBody(bookingValidator.create),
        authMiddleware.getPermissionAccessPatients,
        this.createBooking,
      )
      .get(this.getAllAppointments);

    this.router.patch(
      '/note/:id',
      systemMiddleware.formatRequestParamId('id'),
      systemMiddleware.validateRequestBody(bookingValidator.updateNote),
      authMiddleware.getPermissionAccessDoctors,
      this.updateNote,
    );

    this.router.get(
      '/appointments',
      authMiddleware.getPermissionAccessDoctors,
      this.getAppointments,
    );

    this.router.patch(
      '/:id/start',
      systemMiddleware.formatRequestParamId('id'),
      this.beginBooking,
    );

    this.router.patch(
      '/:id/complete',
      systemMiddleware.formatRequestParamId('id'),
      this.bookingComplete,
    );

    this.router.patch(
      '/:id/cancel',
      systemMiddleware.formatRequestParamId('id'),
      this.cancelBooking,
    );

    this.router.post(
      '/:id/video/generate',
      systemMiddleware.formatRequestParamId('id'),
      this.generateVideoRoom,
    );

    this.router.get(
      '/:id/video/can-start',
      systemMiddleware.formatRequestParamId('id'),
      this.canStartVideoCall,
    );

    this.router.post(
      '/:id/video/start',
      systemMiddleware.formatRequestParamId('id'),
      this.startVideoCall,
    );

    this.router.post(
      '/:id/video/end',
      systemMiddleware.formatRequestParamId('id'),
      this.endVideoCall,
    );

    this.router.get(
      '/:id/video/status',
      systemMiddleware.formatRequestParamId('id'),
      this.getVideoCallStatus,
    );

    this.router.get('/video-calls/active', this.getActiveVideoCalls);

    this.router.get('/video-calls/history', this.getCallHistory);
  }
}

export default new BookingRoutes().router;
