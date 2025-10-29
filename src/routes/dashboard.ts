// ダッシュボードAPIルート
import { Hono } from 'hono';
import { Env, DashboardStats, StaffPerformance, AccountStatus } from '../types';

const dashboard = new Hono<{ Bindings: Env }>();

/**
 * GET /api/dashboard/stats
 * ダッシュボード統計情報取得
 */
dashboard.get('/stats', async (c) => {
  try {
    const db = c.env.DB;
    const staffId = c.get('staff_id') as number;

    // 基本統計
    const totalAccounts = await db.prepare('SELECT COUNT(*) as count FROM accounts WHERE is_active = 1').first();
    const totalStaff = await db.prepare('SELECT COUNT(*) as count FROM staff WHERE is_active = 1').first();
    
    // 今週の記録数
    const thisWeekRecords = await db
      .prepare('SELECT COUNT(*) as count FROM follower_history WHERE record_date >= date("now", "-7 days")')
      .first();

    // ステータス別カウント
    const goodAccounts = await db
      .prepare('SELECT COUNT(DISTINCT account_id) as count FROM follower_history WHERE status = "good" AND record_date >= date("now", "-7 days")')
      .first();
    
    const warningAccounts = await db
      .prepare('SELECT COUNT(DISTINCT account_id) as count FROM follower_history WHERE status = "warning" AND record_date >= date("now", "-7 days")')
      .first();

    const normalAccounts = await db
      .prepare('SELECT COUNT(DISTINCT account_id) as count FROM follower_history WHERE status = "normal" AND record_date >= date("now", "-7 days")')
      .first();

    // 未読アラート数
    const unreadAlerts = await db
      .prepare('SELECT COUNT(*) as count FROM alerts WHERE staff_id = ? AND is_read = 0')
      .bind(staffId)
      .first();

    const stats: DashboardStats = {
      total_accounts: (totalAccounts as any).count,
      active_accounts: (totalAccounts as any).count,
      total_staff: (totalStaff as any).count,
      active_staff: (totalStaff as any).count,
      this_week_records: (thisWeekRecords as any).count,
      good_accounts: (goodAccounts as any).count,
      warning_accounts: (warningAccounts as any).count,
      normal_accounts: (normalAccounts as any).count,
      unread_alerts: (unreadAlerts as any).count
    };

    return c.json({ success: true, data: stats });
  } catch (error) {
    console.error('ダッシュボード統計エラー:', error);
    return c.json({ success: false, error: 'ダッシュボード統計の取得に失敗しました' }, 500);
  }
});

/**
 * GET /api/dashboard/staff-performance
 * スタッフ別パフォーマンス
 */
dashboard.get('/staff-performance', async (c) => {
  try {
    const db = c.env.DB;

    const result = await db
      .prepare(`
        SELECT 
          s.id as staff_id,
          s.name as staff_name,
          COUNT(DISTINCT ah.account_id) as account_count,
          COALESCE(SUM(fh.diff), 0) as total_follower_growth,
          COALESCE(AVG(fh.diff_rate), 0) as average_growth_rate,
          SUM(CASE WHEN fh.status = 'good' THEN 1 ELSE 0 END) as good_count,
          SUM(CASE WHEN fh.status = 'warning' THEN 1 ELSE 0 END) as warning_count,
          SUM(CASE WHEN fh.status = 'normal' THEN 1 ELSE 0 END) as normal_count
        FROM staff s
        LEFT JOIN assignment_history ah ON s.id = ah.staff_id AND ah.is_current = 1
        LEFT JOIN follower_history fh ON ah.account_id = fh.account_id AND fh.record_date >= date('now', '-30 days')
        WHERE s.is_active = 1
        GROUP BY s.id, s.name
        ORDER BY total_follower_growth DESC
      `)
      .all();

    return c.json({ success: true, data: result.results as StaffPerformance[] });
  } catch (error) {
    console.error('スタッフパフォーマンス取得エラー:', error);
    return c.json({ success: false, error: 'スタッフパフォーマンスの取得に失敗しました' }, 500);
  }
});

/**
 * GET /api/dashboard/account-status
 * アカウントステータス一覧
 */
dashboard.get('/account-status', async (c) => {
  try {
    const db = c.env.DB;

    const result = await db
      .prepare(`
        SELECT 
          a.id as account_id,
          a.store_name,
          a.sns_account_id,
          s.name as current_staff_name,
          fh.follower_count as latest_follower_count,
          fh.diff as latest_diff,
          fh.status as latest_status,
          fh.record_date as last_record_date
        FROM accounts a
        LEFT JOIN assignment_history ah ON a.id = ah.account_id AND ah.is_current = 1
        LEFT JOIN staff s ON ah.staff_id = s.id
        LEFT JOIN (
          SELECT account_id, follower_count, diff, status, record_date
          FROM follower_history fh1
          WHERE record_date = (
            SELECT MAX(record_date) 
            FROM follower_history fh2 
            WHERE fh2.account_id = fh1.account_id
          )
        ) fh ON a.id = fh.account_id
        WHERE a.is_active = 1
        ORDER BY 
          CASE 
            WHEN fh.status = 'warning' THEN 1
            WHEN fh.status = 'normal' THEN 2
            WHEN fh.status = 'good' THEN 3
            ELSE 4
          END,
          a.store_name
      `)
      .all();

    return c.json({ success: true, data: result.results as AccountStatus[] });
  } catch (error) {
    console.error('アカウントステータス取得エラー:', error);
    return c.json({ success: false, error: 'アカウントステータスの取得に失敗しました' }, 500);
  }
});

/**
 * GET /api/dashboard/my-accounts
 * 担当アカウント一覧（現在のスタッフ）
 */
dashboard.get('/my-accounts', async (c) => {
  try {
    const db = c.env.DB;
    const staffId = c.get('staff_id') as number;

    const result = await db
      .prepare(`
        SELECT 
          a.id as account_id,
          a.store_name,
          a.sns_account_id,
          a.genre,
          a.region,
          fh.follower_count as latest_follower_count,
          fh.diff as latest_diff,
          fh.status as latest_status,
          fh.record_date as last_record_date
        FROM accounts a
        INNER JOIN assignment_history ah ON a.id = ah.account_id AND ah.is_current = 1 AND ah.staff_id = ?
        LEFT JOIN (
          SELECT account_id, follower_count, diff, status, record_date
          FROM follower_history fh1
          WHERE record_date = (
            SELECT MAX(record_date) 
            FROM follower_history fh2 
            WHERE fh2.account_id = fh1.account_id
          )
        ) fh ON a.id = fh.account_id
        WHERE a.is_active = 1
        ORDER BY a.store_name
      `)
      .bind(staffId)
      .all();

    return c.json({ success: true, data: result.results });
  } catch (error) {
    console.error('担当アカウント取得エラー:', error);
    return c.json({ success: false, error: '担当アカウントの取得に失敗しました' }, 500);
  }
});

export default dashboard;
