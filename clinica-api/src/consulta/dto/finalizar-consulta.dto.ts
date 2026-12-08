import { IsOptional, IsString } from 'class-validator';

export class FinalizarConsultaDto {
  @IsOptional()
  @IsString()
  observacoesMedicas?: string;
}
