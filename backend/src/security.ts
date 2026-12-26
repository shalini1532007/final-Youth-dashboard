import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Request, Response, NextFunction } from 'express';
import type { DatabaseSync } from 'node:sqlite';

let supabaseAuthClient: SupabaseClient | null = null;
function getSupabaseAuthClient(): SupabaseClient | null {
  if (supabaseAuthClient) return supabaseAuthClient;
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (url && key && !url.includes('REPLACE_WITH') && !key.includes('REPLACE_WITH')) {
    supabaseAuthClient = createClient(url, key);
  }
  return supabaseAuthClient;
}

function getEnvEmailRole(email: string | undefined): 'staff' | 'youth_leader' | null {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  const staffList = (process.env.STAFF_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (staffList.includes(normalized)) return 'staff';
  const youthList = (process.env.YOUTH_LEADER_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (youthList.includes(normalized)) return 'youth_leader';
  return null;
}

const SESSION_COOKIE = 'ylc_session';
const VOTER_COOKIE = 'ylc_voter';

function getSecret(): string {
  return process.env.SESSION_SECRET || 'dev-only-local-secret-change-in-prod';
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = scryptSync(password, salt, 64);
  const key = Buffer.from(keyHex, 'hex');
  if (derived.length !== key.length) return false;
  return timingSafeEqual(derived, key);
}

export interface SessionPayload {
  userId: string;
  centreId: string;
  role: 'staff' | 'youth_leader';
  displayName: string;
  teamLabel: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.userId || !parsed.role || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    if (k) result[k] = v;
  }
  return result;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 1000 * 60 * 60 * 12,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export function getOrCreateVoterTokenHash(req: Request, res: Response): string {
  const cookies = parseCookies(req);
  let raw = cookies[VOTER_COOKIE];
  if (!raw || raw.length < 16) {
    raw = randomBytes(24).toString('hex');
    res.cookie(VOTER_COOKIE, raw, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 1000 * 60 * 60 * 24 * 30,
    });
  }
  return createHmac('sha256', getSecret()).update(raw).digest('hex');
}

export interface AuthenticatedRequest extends Request {
  user?: SessionPayload;
}

export function attachAuth(db: DatabaseSync) {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      const sb = getSupabaseAuthClient();
      if (sb && bearer) {
        try {
          const { data, error } = await sb.auth.getUser(bearer);
          if (!error && data.user) {
            const rawRole = data.user.app_metadata?.role;
            const envRole = getEnvEmailRole(data.user.email);
            const existingUser = db
              .prepare('SELECT role, centre_id, team_label FROM users WHERE id = ? OR lower(username) = lower(?)')
              .get(data.user.id, data.user.email || '') as
              | { role: 'staff' | 'youth_leader'; centre_id: string; team_label: string }
              | undefined;

            const role: 'staff' | 'youth_leader' =
              rawRole === 'staff'
                ? 'staff'
                : rawRole === 'youth_leader'
                ? 'youth_leader'
                : envRole ?? existingUser?.role ?? 'youth_leader';

            const centreId =
              (typeof data.user.app_metadata?.centre_id === 'string' &&
                data.user.app_metadata.centre_id) ||
              existingUser?.centre_id ||
              'centre-main';
            const displayName =
              (typeof data.user.user_metadata?.display_name === 'string' &&
                data.user.user_metadata.display_name) ||
              data.user.email ||
              'Authenticated User';
            const teamLabel =
              (typeof data.user.app_metadata?.team_label === 'string' &&
                data.user.app_metadata.team_label) ||
              existingUser?.team_label ||
              (role === 'staff' ? 'Centre Facilitation Team' : 'Youth Leadership Group');

            req.user = {
              userId: data.user.id,
              centreId,
              role,
              displayName,
              teamLabel,
              exp: Date.now() + 1000 * 60 * 60,
            };

            // Ensure a matching local user row exists so SQLite foreign keys
            // (moderated_by, actor_user_id, created_by, published_by) succeed for Supabase users.
            // Preserve local role assignment when app_metadata.role is not explicitly set.
            db.prepare(`
              INSERT INTO users (id, centre_id, username, display_name, role, team_label, password_hash, is_active, created_at)
              VALUES (?, ?, ?, ?, ?, ?, 'supabase-auth', 1, ?)
              ON CONFLICT(id) DO UPDATE SET
                centre_id = excluded.centre_id,
                display_name = excluded.display_name,
                role = excluded.role,
                team_label = excluded.team_label
            `).run(
              data.user.id,
              centreId,
              data.user.email || data.user.id,
              displayName,
              role,
              teamLabel,
              new Date().toISOString()
            );

            next();
            return;
          }
        } catch {
          // Fall through to cookie session check
        }
      }
    }

    const cookies = parseCookies(req);
    const token = cookies[SESSION_COOKIE];
    if (!token) {
      next();
      return;
    }
    const payload = verifySessionToken(token);
    if (!payload) {
      next();
      return;
    }
    const row = db
      .prepare('SELECT id, centre_id, role, display_name, team_label, is_active FROM users WHERE id = ?')
      .get(payload.userId) as
      | {
          id: string;
          centre_id: string;
          role: 'staff' | 'youth_leader';
          display_name: string;
          team_label: string;
          is_active: number;
        }
      | undefined;

    if (row && row.is_active === 1) {
      req.user = {
        userId: row.id,
        centreId: row.centre_id,
        role: row.role,
        displayName: row.display_name,
        teamLabel: row.team_label,
        exp: payload.exp,
      };
    }
    next();
  };
}

export function requireRole(...roles: Array<'staff' | 'youth_leader'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission for this action.' });
      return;
    }
    next();
  };
}
