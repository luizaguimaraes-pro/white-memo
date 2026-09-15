import pino from 'pino';

const isBrowser = typeof window !== 'undefined';

export const logger = isBrowser
  ? pino({
      browser: { asObject: true },
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    })
  : pino({
      level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
      transport:
        process.env.NODE_ENV !== 'production'
          ? {
              target: 'pino-pretty',
              options: {
                colorize: true,
                ignore: 'pid,hostname',
                translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l o',
              },
            }
          : undefined,
    });
