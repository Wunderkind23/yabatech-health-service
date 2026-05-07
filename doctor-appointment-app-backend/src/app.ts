import express, { Application, Request, Response } from 'express';
import { Server as HttpServer, createServer } from 'http';
import compression from 'compression';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import serverConfig from './config/server.config';
import { ServerEnvOptions } from './config/constants';

import db from './db';
import systemMiddleware from './middlewares/system.middleware';

import routes from './routes';
import logger from './logger';
import { startAutoEndCallsJob, startMonthlyStudentCreditJob } from './jobs';
import registerSockets from './sockets';

// import rabbitmqClient from './client/rabbitmq.client';

class Server {
  public app: Application;

  public server: HttpServer;

  public io: SocketIOServer | null = null;

  protected port: number;

  private corsOptions: cors.CorsOptions;

  private isShuttingDown = false;

  private rooms: Map<string, Set<string>> = new Map();

  constructor() {
    this.app = express();
    this.port = serverConfig.server.port;
    this.corsOptions = this.buildCorsOptions();

    // Create HTTP server FIRST (needed for Socket.IO)
    this.server = createServer(this.app);

    // Configure middlewares
    this.configureMiddlewares();

    // Configure Socket.IO (now server exists)
    this.configureSocketIO();

    // Configure routes
    this.configureRoutes();

    // Configure error handling
    this.configureErrorHandling();

    // Configure graceful shutdown
    this.configureGracefulShutdown();
  }

  /**
   * Initialize database connection
   */
  public async initializeDb(): Promise<void> {
    try {
      await db.connect();
    } catch (error) {
      logger.error('Failed to connect to database', { error });
      throw error;
    }
  }

  /**
   * Build cors option
   */
  private buildCorsOptions(): cors.CorsOptions {
    const rawOrigins = serverConfig.cors.allowedOrigins
      ? serverConfig.cors.allowedOrigins.map((o) => o.trim())
      : [];

    const exactOrigins = rawOrigins.filter(
      (o) => !o.includes('*') && o !== '*',
    );

    const wildcardOrigins = rawOrigins
      .filter((o) => o.includes('*') && o !== '*')
      .map((pattern) => {
        const regexStr = pattern
          .replace(/\./g, '\\.')
          .replace(/\*/g, '([a-z0-9-]+)');
        return new RegExp(`^${regexStr}$`);
      });

    const allowAll =
      rawOrigins.includes('*') && serverConfig.node.env === 'development';

    return {
      origin: (origin, callback) => {
        const hostname = origin ? new URL(origin).hostname : '';

        if (
          allowAll ||
          !origin ||
          exactOrigins.includes(origin) ||
          wildcardOrigins.some((regex) => regex.test(hostname))
        ) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    };
  }

  /**
   * Initialize rabbitmq connection
   */
  public async initializeRabbitMq(): Promise<void> {
    try {
      // await rabbitmqClient.init();
      logger.info('Rabbit MQ stays here');
    } catch (error) {
      logger.error('Failed to connect to RabbitMQ', { error });
      throw error;
    }
  }

  /**
   * Configure Socket.IO for video calling
   */

  private configureSocketIO(): void {
    this.io = new SocketIOServer(this.server, {
      cors:
        serverConfig.node.env === ServerEnvOptions.PRODUCTION
          ? this.corsOptions
          : { origin: '*', methods: ['GET', 'POST'] },
      transports: ['websocket', 'polling'],
    });

    // 👇 Register socket modules
    registerSockets(this.io);

    logger.info('[SERVER] Socket.IO initialized');
  }

  /**
   * Configure Express middlewares
   */
  private configureMiddlewares(): void {
    // Trust first proxy for rate limiting
    this.app.set('trust proxy', 1);

    // Compression - compress responses
    this.app.use(
      compression({
        level: 6, // Balanced compression (0-9)
        threshold: 1024, // Only compress responses larger than 1KB
      }),
    );

    // CORS configuration
    if (serverConfig.node.env === ServerEnvOptions.PRODUCTION) {
      this.app.use(cors(this.corsOptions));
    } else {
      this.app.use(cors());
    }

    // Body parsing
    this.app.use(express.json({ limit: '5mb' }));
    this.app.use(express.urlencoded({ limit: '5mb', extended: true }));

    // Security headers
    this.app.use(
      helmet({
        contentSecurityPolicy:
          serverConfig.node.env === ServerEnvOptions.PRODUCTION,
        crossOriginEmbedderPolicy:
          serverConfig.node.env === ServerEnvOptions.PRODUCTION,
      }),
    );

    // Rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // Limit each IP to 100 requests per window
      standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
      legacyHeaders: false, // Disable the `X-RateLimit-*` headers
      handler: (req: Request, res: Response) => {
        res.status(429).json({
          message:
            'Too many requests from this IP, please try again in 15 minutes',
        });
      },
    });

    // TODO: REMOVE
    // this.app.use(limiter);

    // Request logging
    this.app.use(systemMiddleware.requestLogger);
  }

  /**
   * Configure API routes
   */
  private configureRoutes(): void {
    // Health check endpoint
    this.app.get('/health', (req, res) => {
      const healthcheck = {
        uptime: process.uptime(),
        status: 'ok',
        timestamp: new Date().toISOString(),
        db: db.isConnected() ? 'connected' : 'disconnected',
        socketio: this.io ? 'initialized' : 'not initialized',
      };
      res.status(db.isConnected() ? 200 : 503).json(healthcheck);
    });

    // API routes
    this.app.use('/', routes);
  }

  /**
   * Configure error handling middleware
   */
  private configureErrorHandling(): void {
    // Error handling should be the last middleware
    this.app.use(systemMiddleware.errorHandler);

    // Handle 404 errors for routes that do not exist
    this.app.use((req, res) => {
      res.status(404).json({
        message: `Route not found: ${req.method} ${req.url}`,
      });
    });
  }

  /**
   * Configure graceful shutdown handlers
   */
  private configureGracefulShutdown(): void {
    const signals = ['SIGINT', 'SIGUSR1', 'SIGUSR2', 'SIGTERM'];

    signals.forEach((signal) => {
      process.on(signal, async () => {
        if (this.isShuttingDown) return;

        this.isShuttingDown = true;
        logger.info(`Received ${signal}, starting graceful shutdown`);

        try {
          await this.shutDown();
        } catch (error) {
          logger.error('Error during shutdown', { error });
          process.exit(1);
        }
      });
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', { error });
      this.shutDown().catch(() => process.exit(1));
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled promise rejection', { reason });
    });
  }

  /**
   * Start the server
   */
  public async start(): Promise<void> {
    try {
      // Connect to database first
      await this.initializeDb();

      // Connect to RabbitMQ
      await this.initializeRabbitMq();

      // Start cron jobs for auto-ending expired video calls
      startAutoEndCallsJob();
      startMonthlyStudentCreditJob();
      logger.info('Cron jobs started');

      // Start the HTTP server (which already has Socket.IO attached)
      this.server.listen(this.port);

      // Handle server events
      this.server.on('listening', () => {
        logger.info(
          `Server running on http://localhost:${this.port} in ${serverConfig.node.env} mode`,
        );
      });

      this.server.on('error', (error: NodeJS.ErrnoException) => {
        logger.error('Server error', { error });
        throw error;
      });
    } catch (error) {
      logger.error('Failed to start server', { error });
      await this.shutDown();
      throw error;
    }
  }

  /**
   * Gracefully shut down the server
   */
  public async shutDown(): Promise<void> {
    try {
      logger.info('Shutting down server...');

      // Close Socket.IO connections
      if (this.io) {
        this.io.close(() => {
          logger.info('Socket.IO server closed');
        });
      }

      // Close HTTP server (stop accepting new connections)
      if (this.server) {
        await new Promise<void>((resolve, reject) => {
          this.server?.close((err) => {
            if (err) return reject(err);
            logger.info('HTTP server closed');
            resolve();
          });
        });
      }

      // Close database connections
      if (db.isConnected()) {
        await db.disconnect();
        logger.info('Database connections closed');
      }

      logger.info('Shutdown completed successfully');
    } catch (error) {
      logger.error('Error during shutdown', { error });
      throw error;
    } finally {
      process.exit(0);
    }
  }
}

const server = new Server();
server.start().catch(() => process.exit(1));
