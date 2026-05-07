import { Request, Response, NextFunction } from 'express';
import { chatBotService } from '../../../services';
import { BadRequestError } from '../../../errors';

export default class ChatBotController {
  protected async sendMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const { messages } = req.body;

      const userId = req.ip || req.headers['x-forwarded-for'] || 'anonymous';

      const canSend = await chatBotService.checkRateLimit(userId as string);
      if (!canSend) {
        return res.status(429).json({
          error: 'Daily message limit reached',
          message:
            'You have reached your daily limit of 10 messages. Please try again tomorrow or book an appointment.',
        });
      }

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        throw new BadRequestError('Messages are required');
      }

      const { reply, provider } =
        await chatBotService.sendChatMessage(messages);

      chatBotService.incrementRateLimit(userId as string);

      res.status(200).json({
        message: 'Message sent successfully',
        data: {
          reply,
          provider,
        },
      });
    } catch (err) {
      next(err);
    }
  }
}
