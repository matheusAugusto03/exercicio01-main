import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateMedicoDto } from './create-medico.dto.js';

export class UpdateMedicoDto extends PartialType(
  PickType(CreateMedicoDto, ['especialidade', 'valorConsulta'] as const),
) {}