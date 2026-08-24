import { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.ts';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email?: string;
    aud: string;
    role?: string;
    name?: string;
    picture?: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const { data: { user }, error } = await getSupabaseAdmin.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    }
    const metadata = user.user_metadata || {};
    req.user = {
      id: user.id,
      email: user.email || undefined,
      aud: user.aud,
      role: user.role,
      name: metadata.full_name || metadata.name || undefined,
      picture: metadata.avatar_url || metadata.picture || undefined,
    };
    next();
  } catch (error) {
    console.error('Error verifying Supabase access token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    try {
      const { data: { user }, error } = await getSupabaseAdmin.auth.getUser(token);
      if (!error && user) {
        const metadata = user.user_metadata || {};
        req.user = {
          id: user.id,
          email: user.email || undefined,
          aud: user.aud,
          role: user.role,
          name: metadata.full_name || metadata.name || undefined,
          picture: metadata.avatar_url || metadata.picture || undefined,
        };
      }
    } catch (err) {
      console.warn('Optional auth token invalid:', err);
    }
  }
  next();
};
