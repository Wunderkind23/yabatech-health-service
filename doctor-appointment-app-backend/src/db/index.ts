import { Sequelize, Options, QueryTypes } from 'sequelize';
import { init as initModels } from './models';
import serverConfig from '../config/server.config';
import { ServerEnvOptions } from '../config/constants';
import logger from '../logger';
import defaults from './defaults';

class DB {
  public sequelize: Sequelize;

  private connectionRetries = 0;

  private maxRetries = 5;

  private retryInterval = 5000; // 5 seconds

  constructor(private readonly DefaultData = defaults) {}

  /**
   *
   * @returns {Sequelize} Sequelize instance
   * @description Connects to the database using Sequelize ORM and initializes models.
   */
  async connect(): Promise<Sequelize> {
    try {
      const options: Options = {
        logging: [ServerEnvOptions.DEVELOPMENT].includes(serverConfig.node.env)
          ? (msg: string) => logger.debug(msg)
          : (sql: string, timing: number) =>
              logger.query(sql, { executionTime: timing }),
        dialect: 'postgres',
        ssl: true,
        dialectOptions: { ssl: { require: true } },
        // Connection pool configuration
        pool: {
          max: 10, // Maximum number of connections in pool
          min: 2, // Keep at least some connections ready for faster response
          acquire: 30000, // Maximum time (ms) that pool will try to get connection before throwing error
          idle: 10000, // Maximum time (ms) that a connection can be idle before being released
          evict: 1000, // Frequency to check for idle connections
        },
        define: {
          timestamps: true, // Enable timestamps for all models
        },
        benchmark: serverConfig.node.env === ServerEnvOptions.DEVELOPMENT, // Log query execution time
        retry: {
          max: 3,
          match: [
            /Deadlock/i,
            /Lock wait timeout/i,
            /SequelizeConnectionError/i,
            /SequelizeConnectionRefusedError/i,
          ],
        },
      };

      this.sequelize = new Sequelize(serverConfig.db.uri, options);
      await this._attemptConnection();

      initModels(this.sequelize);

      // Sync only in development
      if (
        serverConfig.node.env === ServerEnvOptions.DEVELOPMENT &&
        serverConfig.db.syncDb
      ) {
        // TODO: CHANGE THIS LATER
        // await this.sequelize.sync({ force: true });
        // await this.sequelize.sync({ alter: true });
        logger.info('Database synchronized (development mode).');
      }

      // This is in the case of default migrations
      if (serverConfig.db.runMigration) {
        await this.DefaultData.runDataMigration();
        logger.debug('default data migration completed.');
      }

      // In production, we assume the database schema is managed externally
      logger.info('Database connection established successfully.');

      return this.sequelize;
    } catch (error) {
      logger.error('Failed to connect to database:', error);
      throw error;
    }
  }

  private async _attemptConnection() {
    try {
      await this.sequelize.authenticate();
      this.connectionRetries = 0; // Reset retry counter on success
    } catch (error) {
      if (this.connectionRetries < this.maxRetries) {
        this.connectionRetries++;
        const backoffTime =
          this.retryInterval * Math.pow(1.5, this.connectionRetries - 1); // Exponential backoff

        logger.warn(
          `Connection attempt ${this.connectionRetries} failed. Retrying in ${backoffTime / 1000}s...`,
          { error: error.message },
        );

        // Wait and retry with exponential backoff
        await new Promise((resolve) => setTimeout(resolve, backoffTime));
        return this._attemptConnection();
      }
      throw error;
    }
  }

  /**
   * Checks if database connection is active
   * @returns {boolean} Connection status
   * @description Returns true if the database connection is established and active.
   */
  public isConnected(): boolean {
    if (!this.sequelize) {
      return false;
    }

    return true;
  }

  /**
   * Closes the database connection
   * @returns {Promise<void>} Promise that resolves when the connection is closed
   * @description Closes the database connection and logs the status.
   */
  public async disconnect(): Promise<void> {
    logger.info('Closing database connection...');
    if (this.sequelize) {
      try {
        await this.sequelize.close();
        logger.info('Database connection closed successfully.');
      } catch (error) {
        logger.error('Error closing database connection:', error);
      }
    }
  }

  /**
   * Checks database connection health
   * @returns {Promise<{isHealthy: boolean, message: string}>} Health status
   */
  public async checkHealth(): Promise<{ isHealthy: boolean; message: string }> {
    try {
      if (!this.sequelize) {
        return {
          isHealthy: false,
          message: 'Database connection not initialized.',
        };
      }

      // Check connection with simple query
      await this.sequelize.query('SELECT 1', {
        type: QueryTypes.SELECT,
        raw: true,
      });

      return {
        isHealthy: true,
        message: 'Database connection is healthy',
      };
    } catch (error) {
      logger.error('Database health check failed:', error);
      return {
        isHealthy: false,
        message: `Database health check failed: ${error.message}`,
      };
    }
  }
}

export default new DB();
