import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreatePacienteDto {
  @IsEmail()
  email!: string;

  @IsString()
  senha!: string;

  @IsString()
  cpf!: string;

  @IsString()
  nome!: string;

  @IsInt()
  idade!: number;

  @IsOptional()
  @IsString()
  convenio?: string;

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
