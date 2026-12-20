import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PositionStore } from '../../providers/store/position.store';
import { Position } from './entity/position.entity';
import {
  CreatePositionRequest,
  CreatePositionResponse,
  LatestPositionResponse,
  ListLatestPositionsQuery,
} from './dto/position.dto';
import {
  AdminGuard,
  ClientGuard,
  ReaderGuard,
} from '../../core/http/auth/guard';
import { UnauthorizedResponse } from '../../core/http/response/unauthorized.response';
import { ForbiddenRequest } from '../../core/http/response/forbidden.response';

@ApiTags('position')
@Controller('/api/v1/position')
export class PositionController {
  constructor(private readonly positionStore: PositionStore) {}

  @ApiOperation({ summary: 'Store aircraft position' })
  @ApiBearerAuth('access-token')
  @ApiBody({ type: CreatePositionRequest })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ type: UnauthorizedResponse })
  @Post()
  @UseGuards(ClientGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async post(@Body() position: Position): Promise<void> {
    await this.positionStore.set(position);
  }

  @ApiOperation({ summary: 'Store aircraft position' })
  @ApiBearerAuth('access-token')
  @ApiBody({ type: CreatePositionRequest })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ type: UnauthorizedResponse })
  @Delete('/:callsign')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async clear(@Param('callsign') callsign: string): Promise<void> {
    await this.positionStore.clearForCallsign(callsign);
  }

  @ApiOperation({
    summary: 'List the latest position of every callsign',
    description:
      'One report per callsign, the one with the latest date, with when the receiver took it. Takes the reader or admin token.',
  })
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: LatestPositionResponse, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponse })
  @ApiForbiddenResponse({ type: ForbiddenRequest })
  @Get()
  @UseGuards(ReaderGuard)
  listLatest(
    @Query() query: ListLatestPositionsQuery,
  ): LatestPositionResponse[] {
    return this.positionStore.listLatest(query.maxAgeSeconds);
  }

  @ApiOperation({
    summary: 'Get aircraft position by callsign',
    description:
      'Every report of the callsign, oldest first. Takes the reader or admin token.',
  })
  @ApiBearerAuth('access-token')
  @ApiOkResponse({
    type: CreatePositionResponse,
    isArray: true,
  })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponse })
  @ApiForbiddenResponse({ type: ForbiddenRequest })
  @Get('/:callsign')
  @UseGuards(ReaderGuard)
  async getForCallsign(
    @Param('callsign') callsign: string,
  ): Promise<CreatePositionResponse[]> {
    return this.positionStore.getForCallsign(callsign);
  }
}
