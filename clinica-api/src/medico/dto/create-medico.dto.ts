import { IsEmail, IsNumber, IsString } from 'class-validator';

export class CreateMedicoDto {
  @IsEmail()
  email!: string;

  @IsString()
  senha!: string;

  @IsString()
  crm!: string;

  @IsString()
  nome!: string;

  @IsString()
  especialidade!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  valorConsulta!: number;
}
