import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import type {
  AuthenticatedUser,
  PassportRequest,
} from '../../auth/authenticated-user.js';
import { MedicoService } from '../../medico/medico.service.js';
import { PacienteService } from '../../paciente/paciente.service.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { ROLES_KEY } from '../../common/decorators/roles.decorator.js';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    private readonly pacienteService: PacienteService,
    private readonly medicoService: MedicoService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const isAuthenticated = await super.canActivate(context);
    if (!isAuthenticated) return false;

    const request = context.switchToHttp().getRequest<PassportRequest>();
    const [paciente, medico] = await Promise.all([
      this.pacienteService.buscarPorIdEEmail(
        request.user.userId,
        request.user.email,
      ),
      this.medicoService.buscarPorIdEEmail(
        request.user.userId,
        request.user.email,
      ),
    ]);
    if (Boolean(paciente) === Boolean(medico)) {
      throw new UnauthorizedException('Token inválido ou expirado');
    }

    const registro = paciente ?? medico;
    if (!registro?.ativo) {
      throw new UnauthorizedException('Token inválido ou expirado');
    }

    const user: AuthenticatedUser = {
      ...request.user,
      role: paciente ? 'paciente' : 'medico',
    };
    request.user = user;

    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, targets);
    if (roles && !roles.includes(user.role)) {
      throw new ForbiddenException('Acesso não autorizado');
    }

    return true;
  }
}
