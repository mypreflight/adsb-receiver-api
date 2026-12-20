import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { Position } from '../../modules/position/entity/position.entity';
import { LatestPosition } from '../../modules/position/entity/latest-position.entity';
import { LatestPositions } from './latest-positions';

@Injectable()
export class PositionStore {
  private readonly latest = new LatestPositions();

  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  async getForCallsign(callsign: string): Promise<Position[]> {
    const positions = await this.cacheManager.get<Position[]>(
      this.getCacheKey(callsign),
    );

    if (positions === undefined) {
      return [];
    }

    return positions.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
  }

  async set(position: Position): Promise<void> {
    let currentPositions = await this.cacheManager.get<Position[]>(
      this.getCacheKey(position.callsign),
    );

    if (currentPositions === undefined) {
      currentPositions = [];
    }

    const stored = {
      ...position,
      date: position.date ?? new Date().toISOString(),
    };

    await this.cacheManager.set(this.getCacheKey(position.callsign), [
      ...currentPositions,
      stored,
    ]);

    this.latest.record(stored, new Date());
  }

  listLatest(maxAgeSeconds?: number): LatestPosition[] {
    return this.latest.list(new Date(), maxAgeSeconds);
  }

  async clearForCallsign(callsign: string): Promise<void> {
    await this.cacheManager.del(this.getCacheKey(callsign));
    this.latest.forget(callsign);
  }

  private getCacheKey(callsign: string): string {
    return `pos:${callsign}`;
  }
}
