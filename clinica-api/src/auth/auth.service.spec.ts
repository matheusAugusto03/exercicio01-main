import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { MedicoService } from '../medico/medico.service.js';
import { PacienteService } from '../paciente/paciente.service.js';

describe('AuthService', () => {
  let service: AuthService;
  const pacienteService = { buscarPorEmailComSenha: vi.fn() };
  const medicoService = { buscarPorEmailComSenha: vi.fn() };
  const jwtService = { signAsync: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    pacienteService.buscarPorEmailComSenha.mockResolvedValue(null);
    medicoService.buscarPorEmailComSenha.mockResolvedValue(null);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PacienteService, useValue: pacienteService },
        { provide: MedicoService, useValue: medicoService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('authenticates a patient and signs only subject and email claims', async () => {
    const senha = await bcrypt.hash('senha-segura', 4);
    pacienteService.buscarPorEmailComSenha.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
      senha,
      ativo: true,
    });
    jwtService.signAsync.mockResolvedValue('signed-token');

    await expect(
      service.login({ email: 'ana@example.com', senha: 'senha-segura' }),
    ).resolves.toEqual({ access_token: 'signed-token' });
    expect(pacienteService.buscarPorEmailComSenha).toHaveBeenCalledWith(
      'ana@example.com',
    );
    expect(medicoService.buscarPorEmailComSenha).toHaveBeenCalledWith(
      'ana@example.com',
    );
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
    });
  });

  it('authenticates a doctor through the same login endpoint', async () => {
    const senha = await bcrypt.hash('senha-segura', 4);
    medicoService.buscarPorEmailComSenha.mockResolvedValue({
      _id: '507f1f77bcf86cd799439012',
      email: 'medico@example.com',
      senha,
      ativo: true,
    });
    jwtService.signAsync.mockResolvedValue('signed-token');

    await service.login({
      email: 'medico@example.com',
      senha: 'senha-segura',
    });

    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: '507f1f77bcf86cd799439012',
      email: 'medico@example.com',
    });
  });

  it.each([
    ['missing account', null, null],
    [
      'incorrect password',
      {
        _id: '507f1f77bcf86cd799439011',
        email: 'ana@example.com',
        senha: '$2b$04$C6UzMDM.H6dfI/f/IKcEe.5v4n7wAv89nVvQxXjzC7Ar5dN8hN2fK',
        ativo: true,
      },
      null,
    ],
  ])('returns identical unauthorized credentials for %s', async (_case, paciente) => {
    pacienteService.buscarPorEmailComSenha.mockResolvedValue(paciente);

    const error = await service
      .login({ email: 'ana@example.com', senha: 'senha-errada' })
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(UnauthorizedException);
    expect((error as UnauthorizedException).message).toBe(
      'Credenciais inválidas.',
    );
    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('rejects credentials that match both account types as ambiguous', async () => {
    const senha = await bcrypt.hash('senha-segura', 4);
    const account = {
      _id: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
      senha,
      ativo: true,
    };
    pacienteService.buscarPorEmailComSenha.mockResolvedValue(account);
    medicoService.buscarPorEmailComSenha.mockResolvedValue(account);

    await expect(
      service.login({ email: 'ana@example.com', senha: 'senha-segura' }),
    ).rejects.toThrow('Credenciais inválidas.');
    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });
});
