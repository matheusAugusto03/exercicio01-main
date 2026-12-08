import type { Request } from 'express';

export type PassportIdentity = {
  userId: string;
  email: string;
};

export type AuthenticatedUser = PassportIdentity & {
  role: 'paciente' | 'medico';
};

export type PassportRequest = Request & {
  user: PassportIdentity;
};

export type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};
