> 🇬🇧 [English version below](#english-version)

# Vue Sentry + Loglevel

Przykładowy projekt Vue 3 demonstrujący integrację **loglevel** z **Sentry** - automatyczne wysyłanie błędów i ostrzeżeń do Sentry w produkcji.

## Co osiągnięto?

- **Centralny logger** (`src/utils/logger.ts`) oparty na loglevel z automatyczną integracją Sentry
- **Różne poziomy logów** w zależności od środowiska (DEV: wszystkie, PROD: tylko warn/error)
- **Automatyczne wysyłanie do Sentry** błędów (`log.error()`) i ostrzeżeń (`log.warn()`) w produkcji
- **Breadcrumbs** - logi info/debug/trace są zapisywane jako kontekst przy błędach
- **Session Replay** - nagrywanie sesji użytkownika przy błędach
- **Source Maps** - automatyczny upload do Sentry przy buildzie

## Jak to działa?

| Metoda        | DEV (konsola) | PROD (Sentry)         |
| ------------- | ------------- | --------------------- |
| `log.trace()` | ✅            | Breadcrumb            |
| `log.debug()` | ✅            | Breadcrumb            |
| `log.info()`  | ✅            | Breadcrumb            |
| `log.warn()`  | ✅            | **Issue (warning)**   |
| `log.error()` | ✅            | **Issue (exception)** |

## Konfiguracja w nowym projekcie

### 1. Instalacja pakietów

```bash
npm i loglevel @sentry/vue
npm i -D @sentry/vite-plugin
```

### 2. Utwórz plik `.env`

```env
VITE_SENTRY_DSN=https://your-key@sentry.io/your-project-id
SENTRY_AUTH_TOKEN=your_auth_token
```

- **DSN** znajdziesz w: Sentry → Settings → Projects → [projekt] → Client Keys (DSN)
- **Auth Token** znajdziesz w: Sentry → Settings → Auth Tokens → Create New Token (scope: `project:releases`, `org:read`)

### 3. Konfiguracja Vite (`vite.config.ts`)

```typescript
import { sentryVitePlugin } from '@sentry/vite-plugin'

export default defineConfig({
  build: {
    sourcemap: true, // Wymagane dla source maps w Sentry
  },
  plugins: [
    vue(),
    sentryVitePlugin({
      org: 'twoja-organizacja',
      project: 'twoj-projekt',
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
  ],
})
```

### 4. Inicjalizacja Sentry (`src/main.ts`)

```typescript
import * as Sentry from '@sentry/vue'

const app = createApp(App)

if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    app,
    dsn: import.meta.env.VITE_SENTRY_DSN,
    integrations: [
      Sentry.browserTracingIntegration({ router }),
      Sentry.replayIntegration({ maskAllText: false }),
    ],
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1, // 10% sesji nagrywanych
    replaysOnErrorSampleRate: 1.0, // 100% sesji z błędami nagrywanych
    environment: import.meta.env.MODE,
  })
}
```

### 5. Logger wrapper (`src/utils/logger.ts`)

```typescript
import log, { type LogLevelDesc, type LogLevelNumbers } from 'loglevel'
import * as Sentry from '@sentry/vue'

type LogLevelName = 'trace' | 'debug' | 'info' | 'warn' | 'error'

const originalFactory = log.methodFactory

log.methodFactory = (
  methodName: LogLevelName,
  logLevel: LogLevelNumbers,
  loggerName: string | symbol,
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
```

## Użycie w komponentach

```typescript
import log from '@/utils/logger'

// Wszystkie widoczne w DEV, tylko warn/error idą do Sentry w PROD
log.trace('Szczegółowe info dla debugowania')
log.debug('Info dla developera')
log.info('Standardowa informacja')
log.warn('Ostrzeżenie - trafi do Sentry!')
log.error('Błąd krytyczny', new Error('Coś poszło nie tak'))
```

## Testowanie lokalne

Aby testować Sentry w DEV (bez builda), zmień w `main.ts`:

```typescript
// Było:
if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN)

// Zmień na:
if (import.meta.env.VITE_SENTRY_DSN)
```

I w `logger.ts` zmień `PROD` na `DEV`:

```typescript
if (import.meta.env.DEV) { // zamiast PROD
```

## Komendy

```bash
npm run dev      # Serwer deweloperski
npm run build    # Build produkcyjny (uploaduje source maps do Sentry)
npm run preview  # Podgląd builda produkcyjnego
```

## Linki

- [loglevel docs](https://github.com/pimterry/loglevel)
- [Sentry Vue SDK](https://docs.sentry.io/platforms/javascript/guides/vue/)
- [Sentry Vite Plugin](https://docs.sentry.io/platforms/javascript/sourcemaps/uploading/vite/)

---

# English Version

# Vue Sentry + Loglevel

Example Vue 3 project demonstrating **loglevel** integration with **Sentry** - automatic error and warning reporting to Sentry in production.

## What was achieved?

- **Centralized logger** (`src/utils/logger.ts`) based on loglevel with automatic Sentry integration
- **Different log levels** depending on environment (DEV: all, PROD: only warn/error)
- **Automatic Sentry reporting** of errors (`log.error()`) and warnings (`log.warn()`) in production
- **Breadcrumbs** - info/debug/trace logs are saved as context for errors
- **Session Replay** - user session recording on errors
- **Source Maps** - automatic upload to Sentry during build

## How it works?

| Method        | DEV (console) | PROD (Sentry)         |
| ------------- | ------------- | --------------------- |
| `log.trace()` | ✅            | Breadcrumb            |
| `log.debug()` | ✅            | Breadcrumb            |
| `log.info()`  | ✅            | Breadcrumb            |
| `log.warn()`  | ✅            | **Issue (warning)**   |
| `log.error()` | ✅            | **Issue (exception)** |

## Configuration in a new project

### 1. Install packages

```bash
npm i loglevel @sentry/vue
npm i -D @sentry/vite-plugin
```

### 2. Create `.env` file

```env
VITE_SENTRY_DSN=https://your-key@sentry.io/your-project-id
SENTRY_AUTH_TOKEN=your_auth_token
```

- **DSN** can be found at: Sentry → Settings → Projects → [project] → Client Keys (DSN)
- **Auth Token** can be found at: Sentry → Settings → Auth Tokens → Create New Token (scope: `project:releases`, `org:read`)

### 3. Vite configuration (`vite.config.ts`)

```typescript
import { sentryVitePlugin } from '@sentry/vite-plugin'

export default defineConfig({
  build: {
    sourcemap: true, // Required for source maps in Sentry
  },
  plugins: [
    vue(),
    sentryVitePlugin({
      org: 'your-organization',
      project: 'your-project',
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
  ],
})
```

### 4. Sentry initialization (`src/main.ts`)

```typescript
import * as Sentry from '@sentry/vue'

const app = createApp(App)

if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    app,
    dsn: import.meta.env.VITE_SENTRY_DSN,
    integrations: [
      Sentry.browserTracingIntegration({ router }),
      Sentry.replayIntegration({ maskAllText: false }),
    ],
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1, // 10% of sessions recorded
    replaysOnErrorSampleRate: 1.0, // 100% of sessions with errors recorded
    environment: import.meta.env.MODE,
  })
}
```

### 5. Logger wrapper (`src/utils/logger.ts`)

```typescript
import log, { type LogLevelDesc, type LogLevelNumbers } from 'loglevel'
import * as Sentry from '@sentry/vue'

type LogLevelName = 'trace' | 'debug' | 'info' | 'warn' | 'error'

const originalFactory = log.methodFactory

log.methodFactory = (
  methodName: LogLevelName,
  logLevel: LogLevelNumbers,
  loggerName: string | symbol,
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
```

## Usage in components

```typescript
import log from '@/utils/logger'

// All visible in DEV, only warn/error go to Sentry in PROD
log.trace('Detailed info for debugging')
log.debug('Info for developer')
log.info('Standard information')
log.warn('Warning - will be sent to Sentry!')
log.error('Critical error', new Error('Something went wrong'))
```

## Local testing

To test Sentry in DEV (without build), change in `main.ts`:

```typescript
// Was:
if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN)

// Change to:
if (import.meta.env.VITE_SENTRY_DSN)
```

And in `logger.ts` change `PROD` to `DEV`:

```typescript
if (import.meta.env.DEV) { // instead of PROD
```

## Commands

```bash
npm run dev      # Development server
npm run build    # Production build (uploads source maps to Sentry)
npm run preview  # Preview production build
```

## Links

- [loglevel docs](https://github.com/pimterry/loglevel)
- [Sentry Vue SDK](https://docs.sentry.io/platforms/javascript/guides/vue/)
- [Sentry Vite Plugin](https://docs.sentry.io/platforms/javascript/sourcemaps/uploading/vite/)
