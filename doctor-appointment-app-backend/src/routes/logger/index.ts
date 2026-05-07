import { Router } from 'express';
import { LoggerController } from '../../controllers/logger';

class LogRoutes extends LoggerController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  private routes(): void {
    this.router.route('/:level').get(this.getAllForLevel);

    this.router.route('/:level/:date').get(this.getLog);

    this.router.route('/:level/:date/download').get(this.downloadLogContent);
  }
}

export default new LogRoutes().router;
