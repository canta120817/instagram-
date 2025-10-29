// 認証ミドルウェア
import { Context, Next } from 'hono';
import { verifyToken } from '../utils/auth';
import { Env, JWTPayload } from '../types';

/**
 * JWT認証ミドルウェア
 */
export async function authMiddleware(c: Context<{ Bindings: Env }>, next: Next) {
  const authHeader = c.req.header('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, error: '認証が必要です' }, 401);
  }

  const token = authHeader.substring(7);
  const payload = verifyToken(token) as JWTPayload;

  if (!payload) {
    return c.json({ success: false, error: '無効なトークンです' }, 401);
  }

  // トークンの有効性をデータベースで確認（オプション）
  // const db = c.env.DB;
  // const session = await db.prepare('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > datetime("now")').bind(tokenHash).first();
  
  // contextにユーザー情報を追加
  c.set('staff_id', payload.staff_id);
  c.set('staff_email', payload.email);
  c.set('staff_role', payload.role);

  await next();
}

/**
 * 管理者権限チェックミドルウェア
 */
export async function adminOnly(c: Context<{ Bindings: Env }>, next: Next) {
  const role = c.get('staff_role') as string;

  if (role !== 'admin') {
    return c.json({ success: false, error: '管理者権限が必要です' }, 403);
  }

  await next();
}
