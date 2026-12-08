import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProcedimentoExtraDto {
  @IsString()
  descricao!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantidade?: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  valorUnitario!: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  subtotal?: number;
}

export class AddProcedimentoDto {
  @IsString()
  descricao!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantidade?: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  valorUnitario!: number;
}

export class CreateConsultaDto {
  @IsString()
  codigoAtendimento!: string;

  @IsMongoId()
  paciente!: string;

  @IsMongoId()
  medico!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  valorBaseConsulta!: number;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProcedimentoExtraDto)
  procedimentosExtras?: ProcedimentoExtraDto[];

  @IsOptional()
  @IsIn(['Agendada', 'Realizada', 'Cancelada'])
  status?: string;
}
