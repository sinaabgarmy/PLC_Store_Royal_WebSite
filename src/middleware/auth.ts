import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

export type AdminRole = 'owner' | 'sales' | 'engineer';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminUser?: {
    id: number;
    uid: string;
    email: string;
    displayName: string;
    role: AdminRole;
  };
}

const OWNER_EMAIL = (process.env.ICS_OWNER_EMAIL || 'hades01blade02@gmail.com').toLowerCase();

async function getOrCreateAdminUser(decoded: DecodedIdToken) {
  const email = (decoded.email || '').toLowerCase();
  const displayName = decoded.name || email.split('@')[0] || 'مدیر فنی';

  // Only allow Google Workspace / known admin domains plus the owner override,
  // so random Google accounts cannot self-provision into the users table.
  const allowedDomains = (process.env.ICS_ADMIN_EMAIL_DOMAINS || '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  if (allowedDomains.length > 0 && email !== OWNER_EMAIL) {
    const domain = email.split('@')[1] || '';
    if (!allowedDomains.includes(domain)) {
      return null;
    }
  }

  const existingUsers = await db.select().from(users);
  const existing = existingUsers.find((u) => u.uid === decoded.uid);
  if (existing) {
    return {
      id: existing.id,
      uid: existing.uid,
      email: existing.email,
      displayName: existing.displayName,
      role: existing.role as AdminRole,
    };
  }

  // First user or designated owner email gets owner role; others default to engineer until updated by owner
  const hasOwner = existingUsers.some((u) => u.role === 'owner');
  const assignedRole: AdminRole =
    email === OWNER_EMAIL || !hasOwner ? 'owner' : 'engineer';

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email: email || 'user@ics.local',
      displayName,
      role: assignedRole,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: email || 'user@ics.local',
        displayName,
      },
    })
    .returning();

  const row = inserted[0];
  if (!row) {
    // Conflict path where RETURNING came back empty (rare driver edge case):
    // re-read the row instead of crashing with an undefined access.
    const fallback = await getAdminUserByUid(decoded.uid);
    if (!fallback) return null;
    return {
      id: fallback.id,
      uid: fallback.uid,
      email: fallback.email,
      displayName: fallback.displayName,
      role: fallback.role as AdminRole,
    };
  }
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    displayName: row.displayName,
    role: row.role as AdminRole,
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'احراز هویت الزامی است. لطفاً وارد پنل مدیریت شوید.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const adminUser = await getOrCreateAdminUser(decodedToken);
    if (!adminUser) {
      res.status(403).json({ error: 'این حساب کاربری مجاز به ورود به پنل مدیریت نیست.' });
      return;
    }
    req.adminUser = adminUser;
    next();
  } catch (error) {
    console.error('Firebase token verification error:', error);
    res.status(401).json({ error: 'نشست کاربری نامعتبر یا منقضی شده است.' });
  }
};

export function requireRole(allowed: AdminRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.adminUser) {
      res.status(401).json({ error: 'احراز هویت الزامی است.' });
      return;
    }
    if (!allowed.includes(req.adminUser.role)) {
      res.status(403).json({ error: 'سطح دسترسی شما برای این عملیات مجاز نیست.' });
      return;
    }
    next();
  };
}

export async function getAdminUserByUid(uid: string) {
  const rows = await db.select().from(users).where(eq(users.uid, uid));
  return rows[0] ?? null;
}
