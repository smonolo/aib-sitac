import { Inject, Module, OnModuleInit } from '@nestjs/common'
import { AccountsController } from './accounts/accounts.controller'
import { AccountsService } from './accounts/accounts.service'
import { AdminController } from './admin/admin.controller'
import { AdminService } from './admin/admin.service'
import { Cleanup } from './common/cleanup'
import { ensureSchema } from './db/index'
import { HealthController } from './health.controller'
import { IncidentsController } from './incidents/incidents.controller'
import { IncidentsService } from './incidents/incidents.service'
import { EventsController } from './events/events.controller'
import { EventsService } from './events/events.service'

@Module({
  controllers: [
    HealthController,
    AccountsController,
    AdminController,
    IncidentsController,
    EventsController,
  ],
  providers: [
    AccountsService,
    AdminService,
    IncidentsService,
    EventsService,
    Cleanup,
  ],
})
export class AppModule implements OnModuleInit {
  constructor(@Inject(Cleanup) private readonly cleanup: Cleanup) {}

  async onModuleInit() {
    await ensureSchema()
    this.cleanup.start()
  }
}
