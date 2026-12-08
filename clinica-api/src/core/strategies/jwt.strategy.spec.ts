import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy.js';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;

  beforeEach(() => {
    vi.clearAllMocks();
    strategy = new JwtStrategy(
      {
        get: vi.fn().mockReturnValue('a'.repeat(32)),
      } as unknown as ConfigService,
    );
  });

  it('returns only the user ID and email from the JWT payload', () => {
    expect(
      strategy.validate({
        sub: '507f1f77bcf86cd799439011',
        email: 'ana@example.com',
      }),
    ).toEqual({
      userId: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
    });
  });

  it('rejects a malformed payload', () => {
    expect(() =>
      strategy.validate({ sub: 123, email: null } as never),
    ).toThrow(UnauthorizedException);
  });
});
