import { PartialType, PickType } from '@nestjs/mapped-types';
import { IsOptional, IsString } from 'class-validator';
import { CreateConsultaDto } from './create-consulta.dto.js';

export class UpdateConsultaDto extends PartialType(
  PickType(CreateConsultaDto, [
    'valorBaseConsulta',
    'procedimentosExtras',
  ] as const),
) {
  @IsOptional()
  @IsString()
  observacoesMedicas?: string;
}
