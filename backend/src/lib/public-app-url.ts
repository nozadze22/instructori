import type { ConfigService } from '@nestjs/config';

/** Canonical public site — matches frontend `site-config`. */
export const PRODUCTION_APP_URL = 'https://www.instructorebi.com';

const LOCAL_APP_URL = 'http://localhost:3001';

function isDeployedRuntime(): boolean {
  return (
    Boolean(process.env.FLY_APP_NAME?.trim()) ||
    process.env.NODE_ENV === 'production'
  );
}

function isLocalhostUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

/** Links in emails (verify, admin broadcast). Never localhost when running on Fly. */
export function resolvePublicAppUrl(config: ConfigService): string {
  const raw = config.get<string>('FRONTEND_URL')?.trim();
  const fromEnv = raw?.replace(/\/$/, '');

  if (fromEnv && !isLocalhostUrl(fromEnv)) {
    return fromEnv;
  }

  if (fromEnv && isLocalhostUrl(fromEnv) && isDeployedRuntime()) {
    return PRODUCTION_APP_URL;
  }

  if (fromEnv) {
    return fromEnv;
  }

  return isDeployedRuntime() ? PRODUCTION_APP_URL : LOCAL_APP_URL;
}