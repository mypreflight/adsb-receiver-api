import { ApiProperty } from '@nestjs/swagger';
import { Position } from './position.entity';

export class LatestPosition extends Position {
  @ApiProperty({
    description:
      "When the receiver took this report, by the receiver's clock, never the sender's",
    example: '2023-01-01T12:00:03Z',
  })
  receivedAt: string;
}
