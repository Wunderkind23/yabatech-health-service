import amqp from 'amqplib';
import serverConfig from '../config/server.config';
import logger from '../logger';
import { QueueType } from '../interfaces/rabbitmq.interface';

class RabbitmqClient {
  private static instance: RabbitmqClient;

  private connection: amqp.ChannelModel | null = null;

  private channel: amqp.Channel | null = null;

  private readonly retryInterval = 1000;

  private readonly maxRetryInterval = 30000;

  public static getInstance(): RabbitmqClient {
    if (!RabbitmqClient.instance) {
      RabbitmqClient.instance = new RabbitmqClient();
    }
    return RabbitmqClient.instance;
  }

  public async init(): Promise<void> {
    await this.connectWithRetry();
    this.setupGracefulShutdown();
  }

  public async publishToQueue(queue: QueueType, data: object) {
    if (!this.channel) {
      logger.info('RabbitMQ channel is closed. Attempting to reconnect...');
      await this.connectWithRetry();
    }

    try {
      await this.channel?.assertQueue(queue, { durable: false });
      this.channel?.sendToQueue(queue, Buffer.from(JSON.stringify(data)), {
        persistent: true,
      });
      return true;
    } catch (error) {
      logger.error('Failed to send message:', error);
      return false;
    }
  }

  private async connectWithRetry() {
    let backoff = this.retryInterval;

    while (true) {
      try {
        this.connection = await amqp.connect(serverConfig.rabbitmq.uri);

        this.channel = await this.connection.createChannel();

        this.connection.on('close', () =>
          logger.info('RabbitMQ connection closed'),
        );
        this.channel.on('close', () => logger.info('RabbitMQ channel closed'));
        logger.info('Connected to RabbitMQ');
        break;
      } catch (error) {
        logger.error(
          `Failed to connect to RabbitMQ, retrying in ${
            backoff / 1000
          } seconds...`,
        );

        await this.delay(backoff);
        backoff = Math.min(backoff * 2, this.maxRetryInterval);
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private setupGracefulShutdown() {
    const shutdown = async () => {
      logger.info('Gracefully shutting down RabbitMQ connection...');
      await this.close();
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }

  private async close() {
    if (this.channel) {
      await this.channel.close();
      this.channel = null;
    }

    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
  }
}

export default RabbitmqClient.getInstance();
