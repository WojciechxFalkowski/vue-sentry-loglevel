import log, { type LogLevelDesc, type LogLevelNumbers } from 'loglevel'
import * as Sentry from '@sentry/vue'

type LogLevelName = 'trace' | 'debug' | 'info' | 'warn' | 'error'

const originalFactory = log.methodFactory

log.methodFactory = (
  methodName: LogLevelName,
  logLevel: LogLevelNumbers,
  loggerName: string | symbol
) => {
  const rawMethod = originalFactory(methodName, logLevel, loggerName)

  return (...args: unknown[]) => {
    rawMethod(...args)

    if (import.meta.env.PROD) {
      const message = args
        .map((arg) => (typeof arg === 'object' ? JSON.stringify(arg) : String(arg)))
        .join(' ')

      if (methodName === 'error') {
        const error = args.find((arg) => arg instanceof Error)
        Sentry.captureException(error ?? new Error(message))
      } else if (methodName === 'warn') {
        Sentry.captureMessage(message, 'warning')
      } else {
        Sentry.addBreadcrumb({
          category: 'log',
          message,
          level: methodName as Sentry.SeverityLevel,
        })
      }
    }
  }
}

const logLevel: LogLevelDesc = import.meta.env.DEV ? 'trace' : 'warn'
log.setLevel(logLevel)

export default log

