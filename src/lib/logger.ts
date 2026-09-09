import pino from 'pino';

const isBrowser = typeof window !== 'undefined';

export const logger = isBrowser
  ? pino({
      browser: { asObject: true },
      level: process.env.NEXT_PUBLIC_LOG_LEVEL || 'info',
    })
  : pino({
      level: process.env.LOG_LEVEL || 'info',
      transport:
        process.env.NODE_ENV !== 'production'
          ? {
              target: 'pino-pretty',
              options: {
                colorize: true,
                ignore: 'pid,hostname',
                translateTime: 'SYS:standard',
              },
            }
          : undefined,
    });
