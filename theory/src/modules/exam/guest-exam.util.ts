import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export const THEORY_EXAM_GUEST_COOKIE = 'theory_exam_guest';
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 90;

export function guestOwnerId(raw: string): string {
  return `guest:${raw}`;
}

export function readGuestCookie(req: Request): string | undefined {
  const value: unknown = req.cookies?.[THEORY_EXAM_GUEST_COOKIE];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length >= 8 ? trimmed : undefined;
}

/** Ensures anonymous exam actor id; sets httpOnly cookie when missing. */
export function ensureGuestCookie(req: Request, res: Response): string {
  const existing = readGuestCookie(req);
  if (existing) return existing;

  const id = randomUUID();
  res.cookie(THEORY_EXAM_GUEST_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE_MS,
    path: '/',
  });
  return id;
}