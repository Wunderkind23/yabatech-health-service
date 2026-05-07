import { Router, Request, Response } from 'express';
import systemMiddleware from '../../../middlewares/system.middleware';
import { ChatBotController } from '../../../controllers/v1/chat-bot';

class ChatBotRoutes extends ChatBotController {
  public router: Router;

  constructor() {
    super();
    this.router = Router();
    this.routes();
  }

  routes(): void {
    this.router.use(systemMiddleware.formatRequestQuery);

    this.router.route('/').post(this.sendMessage.bind(this));
  }
}

export default new ChatBotRoutes().router;
