import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { CsrfGuard } from '../../common/guards/csrf.guard.js';
import { SesionAdminGuard } from '../../common/guards/sesion-admin.guard.js';
import { TraducirDto, TraduccionDto } from '../traduccion/dto/traducir.dto.js';
import { TraduccionMyMemoryService } from '../traduccion/mymemory.service.js';

@Controller('admin/traduccion')
@UseGuards(SesionAdminGuard)
@ApiTags('Traducción')
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiForbiddenResponse({ type: ErrorResponseDto })
export class AdminTraduccionController {
  constructor(private readonly traduccion: TraduccionMyMemoryService) {}

  @Post()
  @UseGuards(CsrfGuard)
  @HttpCode(HttpStatus.OK)
  @ApiSecurity({ cookieAuth: [], csrfToken: [] })
  @ApiOperation({
    summary: 'Traducir un texto del panel de español a inglés',
    description:
      'Lo usa el contenido del sitio para actualizar el campo en inglés mientras se edita. Si MyMemory no responde, `texto` llega null y el inglés no se borra.',
  })
  @ApiOkResponse({ type: TraduccionDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  async traducir(@Body() cuerpo: TraducirDto): Promise<TraduccionDto> {
    return { texto: await this.traduccion.alIngles(cuerpo.texto) };
  }
}
