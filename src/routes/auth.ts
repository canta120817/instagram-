// 認証APIルート
import { Hono } from 'hono';
import { Env, LoginRequest, LoginResponse, CreateStaffRequest, StaffWithoutPassword } from '../types';
import { hashPassword, verifyPassword, createToken } from '../utils/auth';

const auth = new Hono<{ Bindings: Env }>();

/**
 * POST /api/auth/login
 * ログイン
 */
auth.post('/login', async (c) => {
  try {
    const { email, password } = await c.req.json<LoginRequest>();

    if (!email || !password) {
      return c.json({ success: false, error: 'メールアドレスとパスワードは必須です' }, 400);
    }

    const db = c.env.DB;

    // ユーザー検索
    const staff = await db
      .prepare('SELECT * FROM staff WHERE email = ? AND is_active = 1')
      .bind(email)
      .first();

    if (!staff) {
      return c.json({ success: false, error: 'メールアドレスまたはパスワードが間違っています' }, 401);
    }

    // パスワード検証
    const isValid = await verifyPassword(password, staff.password_hash as string);
    
    if (!isValid) {
      return c.json({ success: false, error: 'メールアドレスまたはパスワードが間違っています' }, 401);
    }

    // JWTトークン生成
    const token = createToken({
      staff_id: staff.id,
      email: staff.email,
      role: staff.role
    });

    // セッション保存（オプション）
    // const tokenHash = await hashToken(token);
    // await db.prepare('INSERT INTO sessions (staff_id, token_hash, expires_at) VALUES (?, ?, datetime("now", "+24 hours"))').bind(staff.id, tokenHash).run();

    // パスワードハッシュを除外
    const { password_hash, ...staffWithoutPassword } = staff as any;

    return c.json<LoginResponse>({
      token,
      staff: staffWithoutPassword as StaffWithoutPassword
    });
  } catch (error) {
    console.error('ログインエラー:', error);
    return c.json({ success: false, error: 'ログインに失敗しました' }, 500);
  }
});

/**
 * POST /api/auth/register
 * 新規スタッフ登録（管理者のみ - 本番では認証ミドルウェアを追加）
 */
auth.post('/register', async (c) => {
  try {
    const { name, email, password, role = 'staff' } = await c.req.json<CreateStaffRequest>();

    if (!name || !email || !password) {
      return c.json({ success: false, error: '名前、メールアドレス、パスワードは必須です' }, 400);
    }

    const db = c.env.DB;

    // 既存ユーザーチェック
    const existing = await db
      .prepare('SELECT id FROM staff WHERE email = ?')
      .bind(email)
      .first();

    if (existing) {
      return c.json({ success: false, error: 'このメールアドレスは既に登録されています' }, 400);
    }

    // パスワードハッシュ化
    const passwordHash = await hashPassword(password);

    // ユーザー作成
    const result = await db
      .prepare('INSERT INTO staff (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .bind(name, email, passwordHash, role)
      .run();

    // 作成されたユーザーを取得
    const newStaff = await db
      .prepare('SELECT id, name, email, role, is_active, created_at, updated_at FROM staff WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first();

    return c.json({ success: true, data: newStaff as StaffWithoutPassword }, 201);
  } catch (error) {
    console.error('登録エラー:', error);
    return c.json({ success: false, error: 'スタッフ登録に失敗しました' }, 500);
  }
});

/**
 * GET /api/auth/me
 * 現在のユーザー情報取得（認証必須 - ミドルウェアで実装）
 */
auth.get('/me', async (c) => {
  try {
    const staffId = c.get('staff_id') as number;
    const db = c.env.DB;

    const staff = await db
      .prepare('SELECT id, name, email, role, is_active, created_at, updated_at FROM staff WHERE id = ?')
      .bind(staffId)
      .first();

    if (!staff) {
      return c.json({ success: false, error: 'ユーザーが見つかりません' }, 404);
    }

    return c.json({ success: true, data: staff as StaffWithoutPassword });
  } catch (error) {
    console.error('ユーザー情報取得エラー:', error);
    return c.json({ success: false, error: 'ユーザー情報の取得に失敗しました' }, 500);
  }
});

export default auth;
