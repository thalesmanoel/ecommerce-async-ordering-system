import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';

class HealthResponse {
  @ApiProperty({ example: 'ok', enum: ['ok'] })
  readonly status = 'ok';

  @ApiProperty({ example: 'api-gateway' })
  readonly service = 'api-gateway';
}

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Verifica se o processo do Gateway está respondendo' })
  @ApiOkResponse({ type: HealthResponse })
  check(): HealthResponse {
    return new HealthResponse();
  }
}
