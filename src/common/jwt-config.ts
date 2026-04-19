import { ConfigService } from '@nestjs/config';

export function getAccessJwtSecret(config: ConfigService): string {
  const value =
    config.get<string>('JWT_SECRET_KEY') ?? config.get<string>('JWT_SECRET');
  if (!value) {
    throw new Error('Set JWT_SECRET_KEY or JWT_SECRET');
  }
  return value;
}

export function getRefreshJwtSecret(config: ConfigService): string {
  const value =
    config.get<string>('JWT_SECRET_REFRESH_KEY') ??
    config.get<string>('JWT_REFRESH_SECRET');
  if (!value) {
    throw new Error('Set JWT_SECRET_REFRESH_KEY or JWT_REFRESH_SECRET');
  }
  return value;
}

export function getAccessTokenTtl(config: ConfigService): string {
  return (
    config.get<string>('TOKEN_EXPIRE_TIME') ??
    config.get<string>('JWT_ACCESS_TTL') ??
    '15m'
  );
}

export function getRefreshTokenTtl(config: ConfigService): string {
  return (
    config.get<string>('TOKEN_REFRESH_EXPIRE_TIME') ??
    config.get<string>('JWT_REFRESH_TTL') ??
    '7d'
  );
}
