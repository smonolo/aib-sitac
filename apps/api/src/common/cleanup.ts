import { Inject, Injectable } from '@nestjs/common'
import { AccountsService } from '../accounts/accounts.service'

const CLEANUP_INTERVAL_MS = 60 * 60_000

@Injectable()
export class Cleanup {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService
  ) {}

  start(): void {
    void this.run()
    setInterval(() => void this.run(), CLEANUP_INTERVAL_MS).unref()
  }

  private async run(): Promise<void> {
    try {
      await this.accounts.deleteExpiredSecrets()
    } catch (error) {
      console.error(error)
    }
  }
}
