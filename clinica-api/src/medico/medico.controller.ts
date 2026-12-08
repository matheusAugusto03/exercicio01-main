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
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { CreateMedicoDto } from './dto/create-medico.dto.js';
import { FilterMedicoDto } from './dto/filter-medico.dto.js';
import { UpdateMedicoDto } from './dto/update-medico.dto.js';
import { MedicoService } from './medico.service.js';
import { Roles } from '../common/decorators/roles.decorator.js';

@Controller('medicos')
export class MedicoController {
  constructor(private readonly medicoService: MedicoService) {}

  @Post()
  @Roles('medico')
  async create(
    @Body() createMedicoDto: CreateMedicoDto,
    @Res({ passthrough: true }) response: Pick<Response, 'location'>,
  ) {
    const medico = await this.medicoService.create(createMedicoDto);
    response.location(`/medicos/${medico.id}`);
    return medico;
  }

  @Get()
  findAll(@Query() filter: FilterMedicoDto) {
    return this.medicoService.findAll(filter);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.medicoService.findOne(id);
  }

  @Patch(':id')
  @Roles('medico')
  update(@Param('id') id: string, @Body() updateMedicoDto: UpdateMedicoDto) {
    return this.medicoService.update(id, updateMedicoDto);
  }

  @Delete(':id')
  @Roles('medico')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.medicoService.remove(id);
  }
}
