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

const OWNER_EMAIL = 'hades01blade02@gmail.com';

async function getOrCreateAdminUser(decoded: DecodedIdToken) {
  const email = (decoded.email || '').toLowerCase();
  const displayName = decoded.name || email.split('@')[0] || 'مدیر فنی';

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
    req.adminUser = await getOrCreateAdminUser(decodedToken);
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
