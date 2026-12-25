import 'reflect-metadata'
import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { NestFactory } from '@nestjs/core'
import { json, urlencoded } from 'express'
import { AppModule } from './module'
import {
  GlobalExceptionFilter,
  securityHeadersMiddleware,
} from './common/security'

loadEnv({ path: resolve(__dirname, '../../../.env') })

const CORS_ORIGINS = [
  'https://aib-sitac.smnl.dev',
  'https://sitac.aib.smnl.dev',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
] as const

const JSON_BODY_LIMIT = '32kb'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    cors: {
      origin: [...CORS_ORIGINS],
      credentials: false,
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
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
