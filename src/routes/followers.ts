// フォロワー管理APIルート
import { Hono } from 'hono';
import { Env, CreateFollowerRecordRequest, BulkCreateFollowerRequest, FollowerHistoryWithDetails } from '../types';

const followers = new Hono<{ Bindings: Env }>();

/**
 * GET /api/followers
 * フォロワー履歴一覧取得
 */
followers.get('/', async (c) => {
  try {
    const db = c.env.DB;
    const accountId = c.req.query('account_id');
    const staffId = c.req.query('staff_id');
    const limit = parseInt(c.req.query('limit') || '100');

    let query = `
      SELECT 
        fh.*,
        a.store_name as account_store_name,
        s.name as staff_name
      FROM follower_history fh
      LEFT JOIN accounts a ON fh.account_id = a.id
      LEFT JOIN staff s ON fh.staff_id = s.id
      WHERE 1=1
    `;
    const bindings: any[] = [];

    if (accountId) {
      query += ' AND fh.account_id = ?';
      bindings.push(accountId);
    }

    if (staffId) {
      query += ' AND fh.staff_id = ?';
      bindings.push(staffId);
    }

    query += ' ORDER BY fh.record_date DESC LIMIT ?';
    bindings.push(limit);

    const result = await db.prepare(query).bind(...bindings).all();

    return c.json({ success: true, data: result.results as FollowerHistoryWithDetails[] });
  } catch (error) {
    console.error('フォロワー履歴取得エラー:', error);
    return c.json({ success: false, error: 'フォロワー履歴の取得に失敗しました' }, 500);
  }
});

/**
 * POST /api/followers
 * フォロワー数記録
 */
followers.post('/', async (c) => {
  try {
    const staffId = c.get('staff_id') as number;
    const { account_id, follower_count, record_date, notes } = 
      await c.req.json<CreateFollowerRecordRequest>();

    if (!account_id || follower_count === undefined) {
      return c.json({ success: false, error: 'アカウントIDとフォロワー数は必須です' }, 400);
    }

    const db = c.env.DB;
    const date = record_date || new Date().toISOString().split('T')[0];

    // 前週のデータ取得
    const previousRecord = await db
      .prepare(`
        SELECT follower_count 
        FROM follower_history 
        WHERE account_id = ? 
        AND record_date < ? 
        ORDER BY record_date DESC 
        LIMIT 1
      `)
      .bind(account_id, date)
      .first();

    let previousCount = null;
    let diff = null;
    let diffRate = null;
    let status = 'normal';

    if (previousRecord) {
      previousCount = previousRecord.follower_count as number;
      diff = follower_count - previousCount;
      diffRate = previousCount > 0 ? (diff / previousCount) * 100 : 0;

      // ステータス判定
      if (diff >= 50) {
        status = 'good';
      } else if (diff < 10 && diff >= 0) {
        status = 'warning';
      } else if (diff < 0) {
        status = 'warning';
      }
    }

    // 既存レコードチェック（同じ日付の更新）
    const existing = await db
      .prepare('SELECT id FROM follower_history WHERE account_id = ? AND record_date = ?')
      .bind(account_id, date)
      .first();

    if (existing) {
      // 更新
      await db
        .prepare(`
          UPDATE follower_history 
          SET follower_count = ?, previous_count = ?, diff = ?, diff_rate = ?, status = ?, notes = ?
          WHERE id = ?
        `)
        .bind(follower_count, previousCount, diff, diffRate, status, notes, existing.id)
        .run();

      const updated = await db
        .prepare('SELECT * FROM follower_history WHERE id = ?')
        .bind(existing.id)
        .first();

      // 警告ステータスの場合はアラート作成
      if (status === 'warning') {
        const alertType = diff < 0 ? 'negative_growth' : 'low_growth';
        const message = diff < 0 
          ? `フォロワーが${Math.abs(diff)}減少しました`
          : `フォロワー増加が${diff}と低調です`;

        await db
          .prepare('INSERT INTO alerts (account_id, staff_id, alert_type, message) VALUES (?, ?, ?, ?)')
          .bind(account_id, staffId, alertType, message)
          .run();
      }

      return c.json({ success: true, data: updated });
    } else {
      // 新規作成
      const result = await db
        .prepare(`
          INSERT INTO follower_history 
          (account_id, staff_id, record_date, follower_count, previous_count, diff, diff_rate, status, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(account_id, staffId, date, follower_count, previousCount, diff, diffRate, status, notes)
        .run();

      const newRecord = await db
        .prepare('SELECT * FROM follower_history WHERE id = ?')
        .bind(result.meta.last_row_id)
        .first();

      // 警告ステータスの場合はアラート作成
      if (status === 'warning') {
        const alertType = diff < 0 ? 'negative_growth' : 'low_growth';
        const message = diff < 0 
          ? `フォロワーが${Math.abs(diff)}減少しました`
          : `フォロワー増加が${diff}と低調です`;

        await db
          .prepare('INSERT INTO alerts (account_id, staff_id, alert_type, message) VALUES (?, ?, ?, ?)')
          .bind(account_id, staffId, alertType, message)
          .run();
      }

      return c.json({ success: true, data: newRecord }, 201);
    }
  } catch (error) {
    console.error('フォロワー記録エラー:', error);
    return c.json({ success: false, error: 'フォロワー数の記録に失敗しました' }, 500);
  }
});

/**
 * POST /api/followers/bulk
 * 一括フォロワー数記録
 */
followers.post('/bulk', async (c) => {
  try {
    const staffId = c.get('staff_id') as number;
    const { records } = await c.req.json<BulkCreateFollowerRequest>();

    if (!records || records.length === 0) {
      return c.json({ success: false, error: '記録データが必要です' }, 400);
    }

    const db = c.env.DB;
    const results = [];

    for (const record of records) {
      try {
        const { account_id, follower_count, record_date, notes } = record;
        const date = record_date || new Date().toISOString().split('T')[0];

        // 前週のデータ取得
        const previousRecord = await db
          .prepare(`
            SELECT follower_count 
            FROM follower_history 
            WHERE account_id = ? 
            AND record_date < ? 
            ORDER BY record_date DESC 
            LIMIT 1
          `)
          .bind(account_id, date)
          .first();

        let previousCount = null;
        let diff = null;
        let diffRate = null;
        let status = 'normal';

        if (previousRecord) {
          previousCount = previousRecord.follower_count as number;
          diff = follower_count - previousCount;
          diffRate = previousCount > 0 ? (diff / previousCount) * 100 : 0;

          if (diff >= 50) {
            status = 'good';
          } else if (diff < 10 && diff >= 0) {
            status = 'warning';
          } else if (diff < 0) {
            status = 'warning';
          }
        }

        // データ挿入または更新
        const existing = await db
          .prepare('SELECT id FROM follower_history WHERE account_id = ? AND record_date = ?')
          .bind(account_id, date)
          .first();

        if (existing) {
          await db
            .prepare(`
              UPDATE follower_history 
              SET follower_count = ?, previous_count = ?, diff = ?, diff_rate = ?, status = ?, notes = ?
              WHERE id = ?
            `)
            .bind(follower_count, previousCount, diff, diffRate, status, notes, existing.id)
            .run();
        } else {
          await db
            .prepare(`
              INSERT INTO follower_history 
              (account_id, staff_id, record_date, follower_count, previous_count, diff, diff_rate, status, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)
            .bind(account_id, staffId, date, follower_count, previousCount, diff, diffRate, status, notes)
            .run();
        }

        results.push({ account_id, success: true, status });
      } catch (error) {
        results.push({ account_id: record.account_id, success: false, error: String(error) });
      }
    }

    return c.json({ success: true, data: results });
  } catch (error) {
    console.error('一括フォロワー記録エラー:', error);
    return c.json({ success: false, error: '一括記録に失敗しました' }, 500);
  }
});

/**
 * GET /api/followers/status
 * 要チェックアカウント取得
 */
followers.get('/status/warning', async (c) => {
  try {
    const db = c.env.DB;

    const result = await db
      .prepare(`
        SELECT 
          fh.*,
          a.store_name as account_store_name,
          s.name as staff_name
        FROM follower_history fh
        LEFT JOIN accounts a ON fh.account_id = a.id
        LEFT JOIN staff s ON fh.staff_id = s.id
        WHERE fh.status = 'warning'
        AND fh.record_date >= date('now', '-7 days')
        ORDER BY fh.record_date DESC
      `)
      .all();

    return c.json({ success: true, data: result.results as FollowerHistoryWithDetails[] });
  } catch (error) {
    console.error('要チェックアカウント取得エラー:', error);
    return c.json({ success: false, error: '要チェックアカウントの取得に失敗しました' }, 500);
  }
});

export default followers;
