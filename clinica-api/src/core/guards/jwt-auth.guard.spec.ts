import {
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const passportCanActivate = vi.spyOn(
    AuthGuard('jwt').prototype,
    'canActivate',
  );
  const patientService = { buscarPorIdEEmail: vi.fn() };
  const doctorService = { buscarPorIdEEmail: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  function makeGuard(roles: string[] | undefined) {
    const reflector = {
      getAllAndOverride: vi
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(roles),
    };
    return new JwtAuthGuard(
      reflector as unknown as Reflector,
      patientService as never,
      doctorService as never,
    );
  }

  function makeContext() {
    const request: {
      user?: { userId: string; email: string; role?: string };
    } = {};
    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({ getRequest: () => request }),
    };
    return { context: context as unknown as ExecutionContext, request };
  }

  it('allows a public route without invoking Passport', async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(true) };
    const guard = new JwtAuthGuard(
      reflector as unknown as Reflector,
      patientService as never,
      doctorService as never,
    );
    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(passportCanActivate).not.toHaveBeenCalled();
  });

  it('enriches the Passport identity with its database-backed patient role', async () => {
    passportCanActivate.mockImplementation(async (context) => {
      context.switchToHttp().getRequest().user = {
        userId: '507f1f77bcf86cd799439011',
        email: 'ana@example.com',
      };
      return true;
    });
    patientService.buscarPorIdEEmail.mockResolvedValue({ ativo: true });
    doctorService.buscarPorIdEEmail.mockResolvedValue(null);
    const guard = makeGuard(undefined);
    const { context, request } = makeContext();

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({
      userId: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
      role: 'paciente',
    });
  });

  it('enforces role metadata after Passport authentication', async () => {
    passportCanActivate.mockImplementation(async (context) => {
      context.switchToHttp().getRequest().user = {
        userId: '507f1f77bcf86cd799439011',
        email: 'ana@example.com',
      };
      return true;
    });
    patientService.buscarPorIdEEmail.mockResolvedValue({ ativo: true });
    doctorService.buscarPorIdEEmail.mockResolvedValue(null);
    const guard = makeGuard(['medico']);
    const { context } = makeContext();

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
