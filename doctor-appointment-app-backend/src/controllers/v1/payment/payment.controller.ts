import { Request, Response, NextFunction } from 'express';
import { doctorService, paymentService } from '../../../services';

export default class PaymentController {
  protected async createCheckout(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { body } = req;

      const data = await paymentService.initializePaystackPayment(body);

      res.status(200).json({
        message: 'Payment initialized Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  protected async verify(req: Request, res: Response, next: NextFunction) {
    try {
      const { body } = req;

      const data = await paymentService.verifyTransaction(body);

      res.status(200).json({
        message: 'Payment verified Successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
