-- テストデータの投入
-- 作成日: 2025-10-29

-- =====================================
-- 管理者アカウント（デフォルトパスワード: admin123）
-- =====================================
-- パスワード: admin123 (SHA-256ハッシュ)
INSERT INTO staff (name, email, password_hash, role) VALUES 
  ('管理者', 'admin@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin'),
  ('山田太郎', 'yamada@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'staff'),
  ('佐藤花子', 'sato@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'staff'),
  ('鈴木一郎', 'suzuki@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'staff'),
  ('田中次郎', 'tanaka@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'staff'),
  ('伊藤三郎', 'ito@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'staff');

-- =====================================
-- テストアカウント（飲食店）
-- =====================================
INSERT INTO accounts (store_name, sns_account_id, sns_platform, genre, region) VALUES 
  ('カフェ・ド・パリ', 'cafe_de_paris_tokyo', 'instagram', 'カフェ', '東京'),
  ('和食処 桜', 'washoku_sakura', 'instagram', '和食', '大阪'),
  ('イタリアン・トラットリア', 'italian_trattoria', 'instagram', 'イタリアン', '東京'),
  ('居酒屋 たぬき', 'izakaya_tanuki', 'instagram', '居酒屋', '福岡'),
  ('フレンチ ル・シエル', 'french_leciel', 'instagram', 'フレンチ', '東京'),
  ('ラーメン 一番星', 'ramen_ichibanboshi', 'instagram', 'ラーメン', '札幌'),
  ('焼肉 牛角', 'yakiniku_gyukaku', 'instagram', '焼肉', '大阪'),
  ('寿司 まぐろ屋', 'sushi_maguroya', 'instagram', '寿司', '東京'),
  ('中華料理 龍', 'chinese_ryu', 'instagram', '中華', '横浜'),
  ('タイ料理 バンコク', 'thai_bangkok', 'instagram', 'タイ料理', '東京');

-- =====================================
-- 担当割り当て（初期データ）
-- =====================================
INSERT INTO assignment_history (account_id, staff_id, start_date, is_current) VALUES 
  (1, 2, date('now', '-28 days'), 1),
  (2, 2, date('now', '-28 days'), 1),
  (3, 3, date('now', '-28 days'), 1),
  (4, 3, date('now', '-28 days'), 1),
  (5, 4, date('now', '-28 days'), 1),
  (6, 4, date('now', '-28 days'), 1),
  (7, 5, date('now', '-28 days'), 1),
  (8, 5, date('now', '-28 days'), 1),
  (9, 6, date('now', '-28 days'), 1),
  (10, 6, date('now', '-28 days'), 1);

-- =====================================
-- フォロワー履歴（サンプルデータ）
-- =====================================
-- 4週間前のデータ
INSERT INTO follower_history (account_id, staff_id, record_date, follower_count, previous_count, diff, diff_rate, status) VALUES 
  (1, 2, date('now', '-28 days'), 1000, NULL, NULL, NULL, 'normal'),
  (2, 2, date('now', '-28 days'), 1500, NULL, NULL, NULL, 'normal'),
  (3, 3, date('now', '-28 days'), 2000, NULL, NULL, NULL, 'normal'),
  (4, 3, date('now', '-28 days'), 800, NULL, NULL, NULL, 'normal'),
  (5, 4, date('now', '-28 days'), 3000, NULL, NULL, NULL, 'normal');

-- 3週間前のデータ
INSERT INTO follower_history (account_id, staff_id, record_date, follower_count, previous_count, diff, diff_rate, status) VALUES 
  (1, 2, date('now', '-21 days'), 1055, 1000, 55, 5.5, 'good'),
  (2, 2, date('now', '-21 days'), 1525, 1500, 25, 1.67, 'normal'),
  (3, 3, date('now', '-21 days'), 2008, 2000, 8, 0.4, 'warning'),
  (4, 3, date('now', '-21 days'), 795, 800, -5, -0.63, 'warning'),
  (5, 4, date('now', '-21 days'), 3080, 3000, 80, 2.67, 'good');

-- 2週間前のデータ
INSERT INTO follower_history (account_id, staff_id, record_date, follower_count, previous_count, diff, diff_rate, status) VALUES 
  (1, 2, date('now', '-14 days'), 1105, 1055, 50, 4.74, 'good'),
  (2, 2, date('now', '-14 days'), 1560, 1525, 35, 2.3, 'normal'),
  (3, 3, date('now', '-14 days'), 2040, 2008, 32, 1.59, 'normal'),
  (4, 3, date('now', '-14 days'), 800, 795, 5, 0.63, 'warning'),
  (5, 4, date('now', '-14 days'), 3150, 3080, 70, 2.27, 'good');

-- 1週間前のデータ
INSERT INTO follower_history (account_id, staff_id, record_date, follower_count, previous_count, diff, diff_rate, status) VALUES 
  (1, 2, date('now', '-7 days'), 1170, 1105, 65, 5.88, 'good'),
  (2, 2, date('now', '-7 days'), 1585, 1560, 25, 1.6, 'normal'),
  (3, 3, date('now', '-7 days'), 2043, 2040, 3, 0.15, 'warning'),
  (4, 3, date('now', '-7 days'), 798, 800, -2, -0.25, 'warning'),
  (5, 4, date('now', '-7 days'), 3210, 3150, 60, 1.9, 'good');
