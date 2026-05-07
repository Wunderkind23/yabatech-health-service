import { Router, Request, Response } from 'express';
import { AuthController } from '../../../controllers/v1';
import systemMiddleware from '../../../middlewares/system.middleware';
import { authValidatorUtil } from '../../../utils/validators';

class AuthRoutes extends AuthController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.post(
      '/signup',
      systemMiddleware.validateRequestBody(authValidatorUtil.signUp),
      this.signUp,
    );

    this.router.post(
      '/login',
      systemMiddleware.validateRequestBody(authValidatorUtil.login),
      this.login,
    );

    this.router.post(
      '/forgot-password',
      systemMiddleware.validateRequestBody(authValidatorUtil.forgotPassword),
      this.forgotPassword,
    );

    this.router.post(
      '/reset-password',
      systemMiddleware.validateRequestBody(authValidatorUtil.resetPassword),
      this.resetPassword,
    );

    this.router.post(
      '/verify-otp',
      systemMiddleware.validateRequestBody(authValidatorUtil.verifyOtp),
      this.verifyOTP,
    );

    this.router.post(
      '/resend-otp',
      systemMiddleware.validateRequestBody(authValidatorUtil.resendOTP),
      this.resendOTP,
    );
  }
}

export default new AuthRoutes().router;
