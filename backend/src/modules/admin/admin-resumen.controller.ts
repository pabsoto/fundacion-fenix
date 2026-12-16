import { Controller, Get, Header, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiSecurity,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { SesionAdminGuard } from '../../common/guards/sesion-admin.guard.js';
import { ResumenAdminDto } from './dto/resumen-admin.dto.js';
import { ResumenAdminService } from './resumen-admin.service.js';

/** Cifras de la pantalla de inicio del panel. Solo lectura. */
@Controller('admin/resumen')
@UseGuards(SesionAdminGuard)
@ApiTags('Resumen administrativo')
@ApiUnauthorizedResponse({
  description: 'No existe una sesión válida.',
  type: ErrorResponseDto,
})
export class AdminResumenController {
  constructor(private readonly resumen: ResumenAdminService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiSecurity('cookieAuth')
  @ApiQuery({ name: 'anio', required: false, type: Number })
  @ApiOperation({
    summary: 'Resumen del panel',
    description:
      'Esterilizaciones, animales en la fundación, adopciones del año, días promedio hasta adoptar, la serie de enero a diciembre del año pedido y animales que llevan más tiempo esperando.',
  })
  @ApiOkResponse({ type: ResumenAdminDto })
  @ApiForbiddenResponse({
    description: 'La cuenta administrativa está desactivada.',
    type: ErrorResponseDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'PostgreSQL no está disponible.',
    type: ErrorResponseDto,
  })
  obtener(
    @Query('anio', new ParseIntPipe({ optional: true })) anio?: number,
  ): Promise<ResumenAdminDto> {
    return this.resumen.obtener(anio);
  }
}
