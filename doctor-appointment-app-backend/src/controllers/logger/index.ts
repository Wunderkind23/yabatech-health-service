import { NextFunction, Request, Response } from 'express';
import loggerService from '../../logger/logger.service';

export class LoggerController {
  public async getAllForLevel(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        params: { level: logLevel },
      } = req;

      const data = await loggerService.getAllForLevel(logLevel);

      res.status(200).send(data);
    } catch (error) {
      next(error);
    }
  }

  public async getLog(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        params: { level: logLevel, date },
      } = req;

      const data = await loggerService.getLogContent(logLevel, date);

      res.status(200).header('Content-Type', 'text/plain').send(data);
    } catch (error) {
      next(error);
    }
  }

  public async downloadLogContent(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        params: { level: logLevel, date },
      } = req;

      const data = loggerService.getLogPath(logLevel, date);

      return res.download(data);
    } catch (error) {
      next(error);
    }
  }
}
