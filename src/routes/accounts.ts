// アカウント管理APIルート
import { Hono } from 'hono';
import { Env, Account, CreateAccountRequest, UpdateAccountRequest } from '../types';

const accounts = new Hono<{ Bindings: Env }>();

/**
 * GET /api/accounts
 * アカウント一覧取得
 */
accounts.get('/', async (c) => {
  try {
    const db = c.env.DB;
    const staffId = c.get('staff_id') as number;
    const role = c.get('staff_role') as string;

    let query = 'SELECT * FROM accounts WHERE is_active = 1 ORDER BY store_name';
    
    // スタッフは自分の担当アカウントのみ表示（オプション）
    // if (role === 'staff') {
    //   query = 'SELECT a.* FROM accounts a INNER JOIN assignment_history ah ON a.id = ah.account_id WHERE ah.staff_id = ? AND ah.is_current = 1 AND a.is_active = 1 ORDER BY a.store_name';
    // }

    const result = await db.prepare(query).all();

    return c.json({ success: true, data: result.results as Account[] });
  } catch (error) {
    console.error('アカウント一覧取得エラー:', error);
    return c.json({ success: false, error: 'アカウント一覧の取得に失敗しました' }, 500);
  }
});

/**
 * GET /api/accounts/:id
 * アカウント詳細取得
 */
accounts.get('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const db = c.env.DB;

    const account = await db
      .prepare('SELECT * FROM accounts WHERE id = ?')
      .bind(id)
      .first();

    if (!account) {
      return c.json({ success: false, error: 'アカウントが見つかりません' }, 404);
    }

    return c.json({ success: true, data: account as Account });
  } catch (error) {
    console.error('アカウント詳細取得エラー:', error);
    return c.json({ success: false, error: 'アカウント詳細の取得に失敗しました' }, 500);
  }
});

/**
 * POST /api/accounts
 * アカウント作成（管理者のみ）
 */
accounts.post('/', async (c) => {
  try {
    const role = c.get('staff_role') as string;
    if (role !== 'admin') {
      return c.json({ success: false, error: '管理者権限が必要です' }, 403);
    }

    const { store_name, sns_account_id, sns_platform = 'instagram', genre, region, notes } = 
      await c.req.json<CreateAccountRequest>();

    if (!store_name || !sns_account_id) {
      return c.json({ success: false, error: '店舗名とSNSアカウントIDは必須です' }, 400);
    }

    const db = c.env.DB;

    const result = await db
      .prepare('INSERT INTO accounts (store_name, sns_account_id, sns_platform, genre, region, notes) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(store_name, sns_account_id, sns_platform, genre, region, notes)
      .run();

    const newAccount = await db
      .prepare('SELECT * FROM accounts WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first();

    return c.json({ success: true, data: newAccount as Account }, 201);
  } catch (error) {
    console.error('アカウント作成エラー:', error);
    return c.json({ success: false, error: 'アカウントの作成に失敗しました' }, 500);
  }
});

/**
 * PUT /api/accounts/:id
 * アカウント更新（管理者のみ）
 */
accounts.put('/:id', async (c) => {
  try {
    const role = c.get('staff_role') as string;
    if (role !== 'admin') {
      return c.json({ success: false, error: '管理者権限が必要です' }, 403);
    }

    const id = c.req.param('id');
    const updates = await c.req.json<UpdateAccountRequest>();

    const db = c.env.DB;

    // 既存チェック
    const existing = await db
      .prepare('SELECT id FROM accounts WHERE id = ?')
      .bind(id)
      .first();

    if (!existing) {
      return c.json({ success: false, error: 'アカウントが見つかりません' }, 404);
    }

    // 更新クエリ構築
    const fields = [];
    const values = [];
    
    if (updates.store_name !== undefined) {
      fields.push('store_name = ?');
      values.push(updates.store_name);
    }
    if (updates.sns_account_id !== undefined) {
      fields.push('sns_account_id = ?');
      values.push(updates.sns_account_id);
    }
    if (updates.sns_platform !== undefined) {
      fields.push('sns_platform = ?');
      values.push(updates.sns_platform);
    }
    if (updates.genre !== undefined) {
      fields.push('genre = ?');
      values.push(updates.genre);
    }
    if (updates.region !== undefined) {
      fields.push('region = ?');
      values.push(updates.region);
    }
    if (updates.is_active !== undefined) {
      fields.push('is_active = ?');
      values.push(updates.is_active);
    }
    if (updates.notes !== undefined) {
      fields.push('notes = ?');
      values.push(updates.notes);
    }

    if (fields.length === 0) {
      return c.json({ success: false, error: '更新する項目がありません' }, 400);
    }

    fields.push('updated_at = datetime("now")');
    values.push(id);

    const query = `UPDATE accounts SET ${fields.join(', ')} WHERE id = ?`;
    await db.prepare(query).bind(...values).run();

    const updatedAccount = await db
      .prepare('SELECT * FROM accounts WHERE id = ?')
      .bind(id)
      .first();

    return c.json({ success: true, data: updatedAccount as Account });
  } catch (error) {
    console.error('アカウント更新エラー:', error);
    return c.json({ success: false, error: 'アカウントの更新に失敗しました' }, 500);
  }
});

/**
 * DELETE /api/accounts/:id
 * アカウント削除（管理者のみ - 論理削除）
 */
accounts.delete('/:id', async (c) => {
  try {
    const role = c.get('staff_role') as string;
    if (role !== 'admin') {
      return c.json({ success: false, error: '管理者権限が必要です' }, 403);
    }

    const id = c.req.param('id');
    const db = c.env.DB;

    await db
      .prepare('UPDATE accounts SET is_active = 0, updated_at = datetime("now") WHERE id = ?')
      .bind(id)
      .run();

    return c.json({ success: true, message: 'アカウントを削除しました' });
  } catch (error) {
    console.error('アカウント削除エラー:', error);
    return c.json({ success: false, error: 'アカウントの削除に失敗しました' }, 500);
  }
});

export default accounts;
