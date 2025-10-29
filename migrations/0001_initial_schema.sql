-- いいね回り管理システム - 初期データベーススキーマ
-- 作成日: 2025-10-29

-- =====================================
-- 担当者（スタッフ）テーブル
-- =====================================
CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff', -- 'admin', 'staff', 'viewer'
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_staff_email ON staff(email);
CREATE INDEX idx_staff_role ON staff(role);
CREATE INDEX idx_staff_is_active ON staff(is_active);

-- =====================================
-- アカウント（飲食店）テーブル
-- =====================================
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_name TEXT NOT NULL,
  sns_account_id TEXT NOT NULL,
  sns_platform TEXT NOT NULL DEFAULT 'instagram', -- 'instagram', 'twitter', 'facebook'
  genre TEXT, -- ジャンル（和食、洋食、カフェ等）
  region TEXT, -- 地域
  is_active INTEGER NOT NULL DEFAULT 1,
  notes TEXT, -- 備考
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_accounts_store_name ON accounts(store_name);
CREATE INDEX idx_accounts_sns_account_id ON accounts(sns_account_id);
CREATE INDEX idx_accounts_genre ON accounts(genre);
CREATE INDEX idx_accounts_region ON accounts(region);
CREATE INDEX idx_accounts_is_active ON accounts(is_active);

-- =====================================
-- 担当履歴テーブル
-- =====================================
CREATE TABLE IF NOT EXISTS assignment_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  staff_id INTEGER NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current INTEGER NOT NULL DEFAULT 1, -- 現在の担当か
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
);

CREATE INDEX idx_assignment_account_id ON assignment_history(account_id);
CREATE INDEX idx_assignment_staff_id ON assignment_history(staff_id);
CREATE INDEX idx_assignment_is_current ON assignment_history(is_current);
CREATE INDEX idx_assignment_start_date ON assignment_history(start_date);

-- =====================================
-- フォロワー履歴テーブル
-- =====================================
CREATE TABLE IF NOT EXISTS follower_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  staff_id INTEGER NOT NULL, -- 記録した担当者
  record_date DATE NOT NULL, -- 記録日（毎週金曜日）
  follower_count INTEGER NOT NULL,
  previous_count INTEGER, -- 前週のフォロワー数
  diff INTEGER, -- 増減数（自動計算）
  diff_rate REAL, -- 増減率（％）
  status TEXT, -- 'good', 'warning', 'normal'
  notes TEXT, -- メモ
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX idx_follower_account_date ON follower_history(account_id, record_date);
CREATE INDEX idx_follower_account_id ON follower_history(account_id);
CREATE INDEX idx_follower_staff_id ON follower_history(staff_id);
CREATE INDEX idx_follower_record_date ON follower_history(record_date);
CREATE INDEX idx_follower_status ON follower_history(status);

-- =====================================
-- ローテーション設定テーブル
-- =====================================
CREATE TABLE IF NOT EXISTS rotation_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  interval_weeks INTEGER NOT NULL DEFAULT 2, -- ローテーション間隔（週）
  last_rotation_date DATE, -- 最後のローテーション実施日
  next_rotation_date DATE, -- 次回のローテーション予定日
  is_auto_rotation INTEGER NOT NULL DEFAULT 0, -- 自動ローテーションON/OFF
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- デフォルトのローテーション設定を挿入
INSERT INTO rotation_settings (interval_weeks, is_auto_rotation) 
VALUES (2, 0);

-- =====================================
-- 固定担当設定テーブル
-- =====================================
CREATE TABLE IF NOT EXISTS fixed_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  staff_id INTEGER NOT NULL,
  reason TEXT, -- 固定する理由
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
  UNIQUE(account_id)
);

-- =====================================
-- アラート通知テーブル
-- =====================================
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  staff_id INTEGER NOT NULL,
  alert_type TEXT NOT NULL, -- 'low_growth', 'negative_growth', 'no_input'
  message TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
);

CREATE INDEX idx_alerts_staff_id ON alerts(staff_id);
CREATE INDEX idx_alerts_is_read ON alerts(is_read);
CREATE INDEX idx_alerts_created_at ON alerts(created_at);

-- =====================================
-- セッションテーブル（JWT用）
-- =====================================
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX idx_sessions_staff_id ON sessions(staff_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
