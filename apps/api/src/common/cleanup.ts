import { Inject, Injectable } from '@nestjs/common'
import { AccountsService } from '../accounts/accounts.service'
import { IncidentsService } from '../incidents/incidents.service'

const CLEANUP_INTERVAL_MS = 60 * 60_000

@Injectable()
export class Cleanup {
  constructor(
    @Inject(IncidentsService) private readonly incidents: IncidentsService,
    @Inject(AccountsService) private readonly accounts: AccountsService
  ) {}

  start(): void {
    void this.run()
    setInterval(() => void this.run(), CLEANUP_INTERVAL_MS).unref()
  }

  private async run(): Promise<void> {
    try {
      const deleted = await this.incidents.deleteExpiredRooms()
      if (deleted > 0) console.log(`Deleted ${deleted} expired or empty rooms`)
      await this.accounts.deleteExpiredSecrets()
    } catch (error) {
      console.error(error)
    }
  }
}
