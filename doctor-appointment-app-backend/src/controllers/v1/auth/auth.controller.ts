import { Request, Response, NextFunction } from 'express';
import authService from '../../../services/auth/auth.service';

export default class AuthController {
  protected async signUp(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;
      const data = await authService.signup(body);
      res.status(200).json({ message: 'Sign Up successful', data });
    } catch (err) {
      next(err);
    }
  }

  protected async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;
      const data = await authService.login(body, req);
      res.status(200).json({ message: 'Login successful', data });
    } catch (err) {
      next(err);
    }
  }

  protected async forgotPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { email } = req.body;
      const data = await authService.forgotPassword(email, req);
      res.status(200).json({
        message: 'Password reset instructions sent to your email',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async resetPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;
      const data = await authService.resetPassword(body);
      res.status(200).json({
        message: 'Password reset successful',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async resendOTP(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;
      await authService.resendOTP(email);
      res.status(200).json({
        message: 'OTP resent successfully to your email',
      });
    } catch (err) {
      next(err);
    }
  }

  protected async verifyOTP(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;
      const data = await authService.verifyOTP(body.email, body.otp);

      const accessToken = authService.generateAccessToken(data);

      res.status(200).json({
        message: 'OTP verified successfully',
        data,
        accessToken,
      });
    } catch (err) {
      next(err);
    }
  }
}
