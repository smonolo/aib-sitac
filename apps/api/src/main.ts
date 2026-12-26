import 'reflect-metadata'
import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { json } from 'express'
import { warnIfAlertsAreOff } from './common/discord'
import { CORS_ORIGINS } from './common/origins'
import { AppModule } from './module'
import {
  GlobalExceptionFilter,
  securityHeadersMiddleware,
} from './common/security'

loadEnv({ path: resolve(__dirname, '../../../.env') })

const JSON_BODY_LIMIT = '32kb'

async function bootstrap() {
  warnIfAlertsAreOff()
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    forceCloseConnections: true,
    cors: {
      origin: [...CORS_ORIGINS],
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Passphrase', 'X-Owner-Key'],
      maxAge: 86400,
    },
  })

  app.disable('x-powered-by')
  app.use(securityHeadersMiddleware)
  app.use(json({ limit: JSON_BODY_LIMIT }))
  app.useGlobalFilters(new GlobalExceptionFilter())
  app.setGlobalPrefix('api')
  app.enableShutdownHooks()

  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 4000)
  await app.listen(port, '0.0.0.0')
}

bootstrap().catch(error => {
  console.error(error)
  process.exitCode = 1
})
