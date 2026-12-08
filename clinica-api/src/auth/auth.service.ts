import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { MedicoService } from '../medico/medico.service.js';
import { PacienteService } from '../paciente/paciente.service.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly pacienteService: PacienteService,
    private readonly medicoService: MedicoService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase();
    const [paciente, medico] = await Promise.all([
      this.pacienteService.buscarPorEmailComSenha(email),
      this.medicoService.buscarPorEmailComSenha(email),
    ]);

    const [senhaPacienteValida, senhaMedicoValida] = await Promise.all([
      paciente?.ativo ? bcrypt.compare(dto.senha, paciente.senha) : false,
      medico?.ativo ? bcrypt.compare(dto.senha, medico.senha) : false,
    ]);
    const registrosValidos = [
      ...(senhaPacienteValida && paciente ? [paciente] : []),
      ...(senhaMedicoValida && medico ? [medico] : []),
    ];

    if (registrosValidos.length !== 1) {
      throw new UnauthorizedException('Credenciais inválidas.');
    }

    const registro = registrosValidos[0];
    const accessToken = await this.jwtService.signAsync({
      sub: registro._id.toString(),
      email: registro.email,
    });

    return { access_token: accessToken };
  }
}
