import { SetMetadata } from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/authenticated-user.js';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AuthenticatedUser['role'][]) =>
  SetMetadata(ROLES_KEY, roles);
