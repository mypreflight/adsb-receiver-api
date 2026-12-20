import { Position } from '../../modules/position/entity/position.entity';
import { LatestPosition } from '../../modules/position/entity/latest-position.entity';

/**
 * The latest report of each callsign. The cache store can't list its keys,
 * so they are indexed here; like the tracks, they live in this process only.
 */
export class LatestPositions {
  private readonly byCallsign = new Map<string, LatestPosition>();

  // The Transponder sends its reports in order, but nothing in the payload
  // promises it, so a report older than the one held never replaces it.
  record(position: Position, receivedAt: Date): void {
    const held = this.byCallsign.get(position.callsign);

    if (
      held !== undefined &&
      new Date(held.date).getTime() > new Date(position.date).getTime()
    ) {
      return;
    }

    this.byCallsign.set(position.callsign, {
      ...position,
      receivedAt: receivedAt.toISOString(),
    });
  }

  list(now: Date, maxAgeSeconds?: number): LatestPosition[] {
    const oldest =
      maxAgeSeconds === undefined ? null : now.getTime() - maxAgeSeconds * 1000;

    return [...this.byCallsign.values()]
      .filter(
        (position) =>
          oldest === null || new Date(position.receivedAt).getTime() >= oldest,
      )
      .sort((a, b) => a.callsign.localeCompare(b.callsign));
  }

  forget(callsign: string): void {
    this.byCallsign.delete(callsign);
  }
}
