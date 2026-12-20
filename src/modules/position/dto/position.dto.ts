import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Position } from '../entity/position.entity';
import { LatestPosition } from '../entity/latest-position.entity';

export class CreatePositionRequest extends Position {}
export class CreatePositionResponse extends Position {}
export class LatestPositionResponse extends LatestPosition {}

export class ListLatestPositionsQuery {
  @ApiPropertyOptional({
    description:
      'Leave out callsigns whose latest report the receiver took more than this many seconds ago',
    example: 600,
    minimum: 1,
    maximum: 86400,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(86400)
  maxAgeSeconds?: number;
}
