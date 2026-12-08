import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { CreatePacienteDto } from './dto/create-paciente.dto.js';
import { FilterPacienteDto } from './dto/filter-paciente.dto.js';
import { UpdatePacienteDto } from './dto/update-paciente.dto.js';
import { PacienteService } from './paciente.service.js';
import { Public } from '../core/decorators/public.decorator.js';

@Controller('pacientes')
export class PacienteController {
  constructor(private readonly pacienteService: PacienteService) {}

  @Post()
  @Public()
  async create(
    @Body() createPacienteDto: CreatePacienteDto,
    @Res({ passthrough: true }) response: Pick<Response, 'location'>,
  ) {
    const paciente = await this.pacienteService.create(createPacienteDto);
    response.location(`/pacientes/${paciente.id}`);
    return paciente;
  }

  @Get()
  findAll(@Query() filter: FilterPacienteDto) {
    return this.pacienteService.findAll(filter);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.pacienteService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePacienteDto: UpdatePacienteDto) {
    return this.pacienteService.update(id, updatePacienteDto);
  }

  @Patch(':id/reativar')
  reativar(@Param('id') id: string) {
    return this.pacienteService.reativar(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.pacienteService.remove(id);
  }
}
