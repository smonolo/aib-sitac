import { Inject, Injectable } from '@nestjs/common'
import { IncidentsService } from './incidents.service'

const CLEANUP_INTERVAL_MS = 60 * 60_000

@Injectable()
export class EmptyRoomsCleanup {
  constructor(
    @Inject(IncidentsService) private readonly incidents: IncidentsService
  ) {}

  start(): void {
    void this.run()
    setInterval(() => void this.run(), CLEANUP_INTERVAL_MS).unref()
  }

  private async run(): Promise<void> {
    try {
      const deleted = await this.incidents.deleteEmptyRooms()
      if (deleted > 0) console.log(`Deleted ${deleted} empty rooms`)
    } catch (error) {
      console.error(error)
    }
  }
}
