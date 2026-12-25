import 'reflect-metadata'
import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { NestFactory } from '@nestjs/core'
import { json, urlencoded } from 'express'
import { CORS_ORIGINS } from './common/origins'
import { AppModule } from './module'
import {
  GlobalExceptionFilter,
  securityHeadersMiddleware,
} from './common/security'

loadEnv({ path: resolve(__dirname, '../../../.env') })

const JSON_BODY_LIMIT = '32kb'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    cors: {
      origin: [...CORS_ORIGINS],
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Passphrase', 'X-Owner-Key'],
      maxAge: 86400,
    },
  })

  app.use(json({ limit: JSON_BODY_LIMIT }))
  app.use(urlencoded({ extended: false, limit: JSON_BODY_LIMIT }))
  app.use(securityHeadersMiddleware)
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
