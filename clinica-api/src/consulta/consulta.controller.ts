import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth/authenticated-user.js';
import {
  AddProcedimentoDto,
  CreateConsultaDto,
} from './dto/create-consulta.dto.js';
import { FinalizarConsultaDto } from './dto/finalizar-consulta.dto.js';
import { FilterConsultaDto } from './dto/filter-consulta.dto.js';
import { UpdateConsultaDto } from './dto/update-consulta.dto.js';
import { ConsultaService } from './consulta.service.js';

@Controller('consultas')
export class ConsultaController {
  constructor(private readonly consultaService: ConsultaService) {}

  @Post()
  async create(
    @Body() createConsultaDto: CreateConsultaDto,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Pick<Response, 'location'>,
  ) {
    const consulta = await this.consultaService.create(
      createConsultaDto,
      request.user,
    );
    response.location(`/consultas/${consulta.id}`);
    return consulta;
  }

  @Get()
  findAll(
    @Query() filter: FilterConsultaDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.consultaService.findAll(filter, request.user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.consultaService.findOne(id, request.user);
  }

  @Get(':id/prontuario')
  prontuario(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.consultaService.prontuario(id, request.user);
  }

  @Post(':id/procedimentos')
  adicionarProcedimento(
    @Param('id') id: string,
    @Body() dto: AddProcedimentoDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.consultaService.adicionarProcedimento(id, dto, request.user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateConsultaDto: UpdateConsultaDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.consultaService.update(id, updateConsultaDto, request.user);
  }

  @Patch(':id/finalizar')
  finalizar(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
    @Body() dto: FinalizarConsultaDto = {},
  ) {
    return this.consultaService.finalizar(id, dto, request.user);
  }

  @Patch(':id/cancelar')
  cancelar(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.consultaService.cancelar(id, request.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.consultaService.remove(id, request.user);
  }
}
