import { describe, expect, it } from '@jest/globals';
import { LatestPositions } from './latest-positions';
import { Position } from '../../modules/position/entity/position.entity';

function report(callsign: string, date: string): Position {
  return {
    callsign,
    date,
    latitude: 50,
    longitude: 8,
    altitude: 10000,
    verticalRate: 0,
    squawk: '1000',
    groundSpeed: 250,
    track: 90,
    alert: false,
    emergency: false,
    spi: false,
    isOnGround: false,
  };
}

describe('LatestPositions', () => {
  it('keeps the report with the latest date, stamped when the receiver took it', () => {
    const latest = new LatestPositions();

    latest.record(
      report('DLH1', '2026-12-18T12:00:20.000Z'),
      new Date('2026-12-18T12:10:00.000Z'),
    );
    latest.record(
      report('DLH1', '2026-12-18T12:00:10.000Z'),
      new Date('2026-12-18T12:10:05.000Z'),
    );

    expect(latest.list(new Date('2026-12-18T12:10:05.000Z'))).toEqual([
      {
        ...report('DLH1', '2026-12-18T12:00:20.000Z'),
        receivedAt: '2026-12-18T12:10:00.000Z',
      },
    ]);
  });

  it('leaves out callsigns last heard longer ago than asked, by when they arrived', () => {
    const latest = new LatestPositions();

    latest.record(
      report('DLH1', '2026-12-18T12:09:00.000Z'),
      new Date('2026-12-18T12:09:59.000Z'),
    );
    // sent with an old date, but just received
    latest.record(
      report('DLH2', '2026-12-18T11:00:00.000Z'),
      new Date('2026-12-18T12:20:00.000Z'),
    );

    const now = new Date('2026-12-18T12:20:00.000Z');

    expect(latest.list(now, 600).map((position) => position.callsign)).toEqual([
      'DLH2',
    ]);
    expect(latest.list(now).map((position) => position.callsign)).toEqual([
      'DLH1',
      'DLH2',
    ]);
  });

  it('keeps a callsign heard exactly as long ago as asked', () => {
    const latest = new LatestPositions();

    latest.record(
      report('DLH1', '2026-12-18T12:00:00.000Z'),
      new Date('2026-12-18T12:00:00.000Z'),
    );

    expect(latest.list(new Date('2026-12-18T12:10:00.000Z'), 600)).toHaveLength(
      1,
    );
  });

  it('forgets a callsign', () => {
    const latest = new LatestPositions();

    latest.record(
      report('DLH1', '2026-12-18T12:09:00.000Z'),
      new Date('2026-12-18T12:10:00.000Z'),
    );
    latest.forget('DLH1');

    expect(latest.list(new Date('2026-12-18T12:10:00.000Z'))).toEqual([]);
  });
});
