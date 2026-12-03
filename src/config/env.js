import dotenv from 'dotenv';

dotenv.config();

const parseInteger = (value, defaultValue) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInteger(process.env.PORT || process.env.SERVER_PORT, 3002),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  jwtSecret: process.env.JWT_SECRET || '',
  gestionServiceUrl: (process.env.GESTION_SERVICE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  gestionTimeoutMs: parseInteger(process.env.GESTION_TIMEOUT_MS, 25000),
  gestionMaxRetries: parseInteger(process.env.GESTION_MAX_RETRIES, 2)
};
