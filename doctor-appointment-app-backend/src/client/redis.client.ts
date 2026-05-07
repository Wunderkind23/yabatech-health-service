import Redis, { RedisOptions } from 'ioredis';
import serverConfig from '../config/server.config';
import logger from '../logger';
import { RedisOption } from '../interfaces/common.interface';

class RedisClient {
  private client: Redis;

  private _isConnected = false;

  private readonly defaultTTL = 21600; // 6 hours in seconds

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const options: RedisOptions = {
      host: serverConfig.redis.host,
      port: Number(serverConfig.redis.port),
      password: serverConfig.redis.password,
      tls: { servername: serverConfig.redis.host },
      connectTimeout: 10000,

      // Enhanced retry strategy with exponential backoff
      retryStrategy: (times) => {
        const delay = Math.min(times * 200, 3000);
        logger.info(`Redis reconnecting, attempt ${times}, delay: ${delay}ms`);
        return delay;
      },

      // Performance optimizations
      enableOfflineQueue: true,
      enableReadyCheck: true,
      maxRetriesPerRequest: 3,
      keepAlive: 30000,
    };

    this.client = new Redis(options);
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.on('connect', () => {
      this._isConnected = true;
      logger.info('Connection established to Redis.');
    });

    this.client.on('ready', () => {
      logger.info('Redis client ready and accepting commands');
    });

    this.client.on('error', (error) => {
      this._isConnected = false;
      logger.error('Redis error:', error);
    });

    this.client.on('close', () => {
      this._isConnected = false;
      logger.warn('Redis connection closed');
    });

    this.client.on('reconnecting', () => {
      logger.info('Attempting to reconnect to Redis...');
    });
  }

  /**
   * Store a value in Redis with optional expiration
   */
  public async setValue<T>(
    option: RedisOption,
    id: number | string,
    value: T,
    expireIn?: number,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const ttl = expireIn || this.defaultTTL;
      const serializedValue = JSON.stringify(value);

      await this.client.setex(key, ttl, serializedValue);
      return true;
    } catch (error) {
      logger.error(
        `Error in RedisClient setValue method for ${option}-${id}:`,
        error instanceof Error ? error.message : error,
      );
      return false;
    }
  }

  /**
   * Retrieve a value from Redis
   */
  public async getValue<T = any>(
    option: RedisOption,
    id: number | string,
  ): Promise<T | null> {
    try {
      const key = this.getKey(option, id);
      const result = await this.client.get(key);

      return result ? JSON.parse(result) : null;
    } catch (error) {
      logger.error(
        `Error in RedisClient getValue method for ${option}-${id}:`,
        error instanceof Error ? error.message : error,
      );
      return null;
    }
  }

  /**
   * Delete a value from Redis
   */
  public async delete(
    option: RedisOption,
    id: number | string,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const result = await this.client.del(key);

      return result > 0;
    } catch (error) {
      logger.error(
        `Error in RedisClient delete method for ${option}-${id}:`,
        error instanceof Error ? error.message : error,
      );
      return false;
    }
  }

  /**
   * Delete multiple keys matching a pattern
   */
  public async deleteByPattern(pattern: string): Promise<number> {
    try {
      const keys = await this.client.keys(pattern);

      if (keys.length === 0) {
        return 0;
      }

      return await this.client.del(...keys);
    } catch (error) {
      logger.error(
        `Error in RedisClient deleteByPattern method for ${pattern}:`,
        error instanceof Error ? error.message : error,
      );
      return 0;
    }
  }

  /**
   * Check if a key exists
   */
  public async exists(
    option: RedisOption,
    id: number | string,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const result = await this.client.exists(key);

      return result === 1;
    } catch (error) {
      logger.error(
        `Error in RedisClient exists method for ${option}-${id}:`,
        error instanceof Error ? error.message : error,
      );
      return false;
    }
  }

  /**
   * Store multiple values in a pipeline for better performance
   */
  public async setMany<T>(
    items: Array<{
      option: RedisOption;
      id: number | string;
      value: T;
      expireIn?: number;
    }>,
  ): Promise<boolean> {
    try {
      const pipeline = this.client.pipeline();

      for (const item of items) {
        const key = this.getKey(item.option, item.id);
        const ttl = item.expireIn || this.defaultTTL;

        pipeline.setex(key, ttl, JSON.stringify(item.value));
      }

      await pipeline.exec();
      return true;
    } catch (error) {
      logger.error(
        `Error in RedisClient setMany method:`,
        error instanceof Error ? error.message : error,
      );
      return false;
    }
  }

  /**
   * Get TTL of a key
   */
  public async getTTL(
    option: RedisOption,
    id: number | string,
  ): Promise<number> {
    try {
      const key = this.getKey(option, id);
      return await this.client.ttl(key);
    } catch (error) {
      logger.error(
        `Error in RedisClient getTTL method for ${option}-${id}:`,
        error instanceof Error ? error.message : error,
      );
      return -2; // Redis returns -2 if the key does not exist
    }
  }

  /**
   * Extend TTL of a key
   */
  public async extendTTL(
    option: RedisOption,
    id: number | string,
    additionalSeconds: number,
  ): Promise<boolean> {
    try {
      const key = this.getKey(option, id);
      const exists = await this.client.exists(key);

      if (exists) {
        await this.client.expire(key, additionalSeconds);
        return true;
      }

      return false;
    } catch (error) {
      logger.error(
        `Error in RedisClient extendTTL method for ${option}-${id}:`,
        error instanceof Error ? error.message : error,
      );
      return false;
    }
  }

  /**
   * Health check method
   */
  public async healthCheck(): Promise<{ status: string; latency?: number }> {
    try {
      const start = Date.now();
      const ping = await this.client.ping();
      const latency = Date.now() - start;

      return {
        status: ping === 'PONG' ? 'healthy' : 'degraded',
        latency,
      };
    } catch (error) {
      logger.error('Redis health check failed:', error);
      return { status: 'unhealthy' };
    }
  }

  /**
   * Get the connection status
   */
  public isConnected(): boolean {
    return this._isConnected;
  }

  /**
   * Generate a key from option and ID
   */
  private getKey(option: RedisOption, id: number | string): string {
    return `${option}-${id}`;
  }

  /**
   * Get the raw Redis client for advanced operations
   */
  public getClient(): Redis {
    return this.client;
  }

  /**
   * Gracefully close the Redis connection
   */
  public async shutdown(): Promise<void> {
    try {
      await this.client.quit();
      logger.info('Redis connection closed gracefully');
    } catch (error) {
      logger.error('Error during Redis shutdown:', error);
      this.client.disconnect();
    }
  }
}

const redisClient = new RedisClient();
export default redisClient;
