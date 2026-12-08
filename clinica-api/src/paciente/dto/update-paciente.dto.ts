import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreatePacienteDto } from './create-paciente.dto.js';

export class UpdatePacienteDto extends PartialType(
  PickType(CreatePacienteDto, ['nome', 'idade', 'convenio'] as const),
) {}