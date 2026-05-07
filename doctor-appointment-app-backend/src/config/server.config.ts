import { config } from 'dotenv';
import Joi from 'joi';
import { DebugOptions, ServerEnvOptions } from './constants';

config();

interface IServerConfig {
  node: {
    env: ServerEnvOptions;
    service: string;
    version: string;
  };
  server: {
    port: number;
    baseUrl?: string;
    frontendUrl?: string;
  };
  cors: {
    allowedOrigins: string[];
  };
  db: {
    syncDb?: boolean;
    runMigration?: boolean;
    uri: string;
  };
  rabbitmq: {
    uri: string;
  };
  redis: {
    host: string;
    port: number;
    password: string;
  };
  auth: {
    tokenExpires: string;
    saltRounds: number;
    verificationSecret: string;
    adminPassword: string;
  };
  google: {
    mapKey: string;
    clientId: string;
    clientSecret: string;
    redirectUrl: string;
  };
  email: {
    host: string;
    // service: string;
    port: number;
    user: string;
    sender: string;
    pass: string;
    alert: string;
  };

  PAYSTACK: {
    TRANSACTION_INI_UR: string;
    SECRET_KEY: string;
    PUBLIC_KEY: string;
    CALLBACK_URL: string;
    WEBHOOK_CRYPTO_ALGO: string;
    WEBHOOK_SIGNATURE_KEY: string;
    SUCCESS_STATUS: string;
  };

  ADMIN: {
    EMAIL: string;
    PASSWORD: string;
  };
}

const envVarsSchema = Joi.object()
  .keys({
    NODE_ENV: Joi.string()
      .default(ServerEnvOptions.DEVELOPMENT)
      .valid(...Object.values(ServerEnvOptions)),
    PORT: Joi.number().default(3300),
    DEBUG_MODE: Joi.string()
      .default(DebugOptions.DEVELOPMENT)
      .valid(...Object.values(DebugOptions)),
    BASE_URL: Joi.string().uri().required(),
    ALLOWED_ORIGINS: Joi.string()
      .default('*')
      .custom((value, helpers) => {
        // format string into an array of string
        const parts = value.split(',');
        if (parts.length === 0) {
          return helpers.error('any.invalid');
        }
        return parts;
      }),
    SYNC_DB: Joi.string().default('false'),
    RUN_DEFAULT_DATA_MIGRATION: Joi.string().default('false'),
    DB_URI: Joi.string().required(),
    FRONTEND_URL: Joi.string().required(),
    RABBITMQ_URI: Joi.string().required(),
    REDIS_HOST: Joi.string().required(),
    REDIS_PORT: Joi.number().default(6379),
    REDIS_ACCESS_KEY: Joi.string().allow(''),
    ACCESS_TOKEN_EXPIRES_IN: Joi.string().required(),
    BCRYPT_SALT_ROUNDS: Joi.number().required(),
    GOOGLE_API_KEY: Joi.string().required(),
    VERIFICATION_SECRET: Joi.string().required(),
    GOOGLE_OAUTH_CLIENT_ID: Joi.string().required(),
    GOOGLE_OAUTH_CLIENT_SECRET: Joi.string().required(),
    GOOGLE_OAUTH_REDIRECT_URI: Joi.string().required(),
    EMAIL_HOST: Joi.string().required(),
    EMAIL_PORT: Joi.number().required(),
    EMAIL_USER: Joi.string().required(),
    EMAIL_SENDER: Joi.string().required(),
    EMAIL_PASSWORD: Joi.string().required(),
    // EMAIL_SERVICE: Joi.string().required(),
    ALERT_EMAIL: Joi.string().required(),
    DEFAULT_ADMIN_PASSWORD: Joi.string().required(),
    PAYSTACK_TRANSACTION_INI_URL: Joi.string().required(),
    PAYSTACK_SECRET_KEY: Joi.string().required(),
    PAYSTACK_PUBLIC_KEY: Joi.string().required(),
    // PAYSTACK_PAYMENT_VERIFY_BASE_URL: Joi.string().optional(),
    PAYSTACK_CALLBACK_URL: Joi.string().required(),
    PAYSTACK_WEBHOOK_CRYPTO_ALGO: Joi.string().required(),
    PAYSTACK_WEBHOOK_SIGNATURE_KEY: Joi.string().required(),
    PAYSTACK_SUCCESS_STATUS: Joi.string().required(),
    // PAYSTACK_TRANSACTION_VERIFY_BASE_URL: Joi.string().optional(),
    ADMIN_EMAIL: Joi.string().required(),
    ADMIN_PASSWORD: Joi.string().required(),
  })
  .unknown();

const { value: envVars, error } = envVarsSchema
  .prefs({ errors: { label: 'key' }, convert: true })
  .validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

const serverConfig: IServerConfig = Object.freeze({
  node: {
    env: envVars.NODE_ENV,
    service: envVars.npm_package_name,
    version: envVars.npm_package_version,
  },
  server: {
    port: envVars.PORT,
    baseUrl: envVars.BASE_URL,
    frontendUrl: envVars.FRONTEND_URL,
  },
  cors: {
    allowedOrigins: envVars.ALLOWED_ORIGINS,
  },
  db: {
    syncDb: envVars.SYNC_DB === 'true',
    uri: envVars.DB_URI,
    runMigration: envVars.RUN_DEFAULT_DATA_MIGRATION === 'true',
  },
  rabbitmq: {
    uri: envVars.RABBITMQ_URI,
  },
  redis: {
    host: envVars.REDIS_HOST,
    port: envVars.REDIS_PORT,
    password: envVars.REDIS_ACCESS_KEY,
  },
  auth: {
    tokenExpires: envVars.ACCESS_TOKEN_EXPIRES_IN,
    saltRounds: Number(envVars.BCRYPT_SALT_ROUNDS),
    verificationSecret: envVars.VERIFICATION_SECRET,
    adminPassword: envVars.DEFAULT_ADMIN_PASSWORD,
  },
  google: {
    mapKey: envVars.GOOGLE_API_KEY,
    clientId: envVars.GOOGLE_OAUTH_CLIENT_ID,
    clientSecret: envVars.GOOGLE_OAUTH_CLIENT_ID,
    redirectUrl: envVars.GOOGLE_OAUTH_CLIENT_ID,
  },
  email: {
    host: envVars.EMAIL_HOST,
    port: envVars.EMAIL_PORT,
    user: envVars.EMAIL_USER,
    sender: envVars.EMAIL_SENDER,
    pass: envVars.EMAIL_PASSWORD,
    alert: envVars.ALERT_EMAIL,
    // service: envVars.EMAIL_SERVICE,
  },

  PAYSTACK: {
    TRANSACTION_INI_UR: envVars.PAYSTACK_TRANSACTION_INI_URL,
    SECRET_KEY: envVars.PAYSTACK_SECRET_KEY,
    PUBLIC_KEY: envVars.PAYSTACK_PUBLIC_KEY,
    CALLBACK_URL: envVars.PAYSTACK_CALLBACK_URL,
    WEBHOOK_CRYPTO_ALGO: envVars.PAYSTACK_WEBHOOK_CRYPTO_ALGO,
    WEBHOOK_SIGNATURE_KEY: envVars.PAYSTACK_WEBHOOK_SIGNATURE_KEY,
    SUCCESS_STATUS: envVars.PAYSTACK_SUCCESS_STATUS,
  },
  ADMIN: {
    EMAIL: envVars.ADMIN_EMAIL,
    PASSWORD: envVars.ADMIN_PASSWORD,
  },
});

export default serverConfig;
