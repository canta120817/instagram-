# いいね回り管理システム

飲食店向けSNSマーケティング支援のためのフォロワー管理システム

## プロジェクト概要

- **目的**: 70の顧客アカウント（飲食店）を20名の担当者で効率的に管理し、フォロワー増加の成果を可視化・分析
- **主な機能**: 
  - アカウント・担当者管理
  - 週次フォロワー数記録
  - 自動ステータス判定（良好/要チェック/普通）
  - パフォーマンスレポート
  - ダッシュボード可視化

## アクセスURL

- **開発環境**: https://3000-i0qhyq9ofuxqk28at3sji-02b9cc79.sandbox.novita.ai
- **GitHub**: （未設定）
- **本番環境**: （未デプロイ）

## デモアカウント

```
メールアドレス: admin@example.com
パスワード: admin123
```

**テストスタッフアカウント**:
- yamada@example.com / admin123
- sato@example.com / admin123
- suzuki@example.com / admin123

## 完成済み機能

### ✅ フェーズ1: 基本機能
- [x] スタッフ認証システム（JWT）
- [x] アカウント（飲食店）管理
- [x] 担当者割り当て機能
- [x] フォロワー数データ入力

### ✅ フェーズ2: データ管理
- [x] 週次フォロワー数記録
- [x] 前週比増減の自動計算
- [x] ステータス自動判定
  - 🟢 良好: 50以上の増加
  - 🔴 要チェック: 1桁増加またはマイナス
  - 🟡 普通: 10-49の増加
- [x] 一括データ入力機能

### ✅ フェーズ3: 可視化・レポート
- [x] ダッシュボード統計表示
- [x] 担当アカウント一覧
- [x] スタッフ別パフォーマンスレポート
- [x] アカウント状態一覧
- [x] リアルタイムステータス表示

### ✅ フェーズ4: UI/UX
- [x] レスポンシブデザイン
- [x] 直感的なナビゲーション
- [x] ステータスバッジ表示
- [x] カラーコーディング

## データアーキテクチャ

### データベース（Cloudflare D1 SQLite）

**主要テーブル**:
1. **staff** - スタッフ（担当者）情報
2. **accounts** - アカウント（飲食店）情報
3. **follower_history** - フォロワー数履歴
4. **assignment_history** - 担当割り当て履歴
5. **rotation_settings** - ローテーション設定
6. **fixed_assignments** - 固定担当設定
7. **alerts** - アラート通知
8. **sessions** - セッション管理

### データフロー
```
スタッフ → ログイン → ダッシュボード
         ↓
    担当アカウント表示
         ↓
    フォロワー数入力
         ↓
    自動計算（増減・率・ステータス）
         ↓
    データベース保存
         ↓
    レポート・可視化
```

## 技術スタック

- **フロントエンド**: Vanilla JavaScript + TailwindCSS
- **バックエンド**: Hono Framework (TypeScript)
- **データベース**: Cloudflare D1 (SQLite)
- **認証**: JWT（Web Crypto API）
- **デプロイ**: Cloudflare Pages/Workers
- **チャート**: Chart.js
- **開発環境**: PM2 + Wrangler

## 主要機能URI

### 認証API
- `POST /api/auth/login` - ログイン
- `POST /api/auth/register` - スタッフ登録
- `GET /api/auth/me` - 現在のユーザー情報

### アカウント管理API
- `GET /api/accounts` - アカウント一覧
- `GET /api/accounts/:id` - アカウント詳細
- `POST /api/accounts` - アカウント作成（管理者のみ）
- `PUT /api/accounts/:id` - アカウント更新（管理者のみ）
- `DELETE /api/accounts/:id` - アカウント削除（管理者のみ）

### フォロワー管理API
- `GET /api/followers` - フォロワー履歴一覧
- `POST /api/followers` - フォロワー数記録
- `POST /api/followers/bulk` - 一括フォロワー数記録
- `GET /api/followers/status/warning` - 要チェックアカウント取得

### ダッシュボードAPI
- `GET /api/dashboard/stats` - ダッシュボード統計
- `GET /api/dashboard/staff-performance` - スタッフ別パフォーマンス
- `GET /api/dashboard/account-status` - アカウント状態一覧
- `GET /api/dashboard/my-accounts` - 担当アカウント一覧

## 使い方

### 管理者
1. 管理者アカウントでログイン
2. アカウント（飲食店）を登録
3. スタッフを登録
4. アカウントをスタッフに割り当て
5. レポートで全体の進捗を確認

### スタッフ
1. スタッフアカウントでログイン
2. 「担当アカウント」から自分の担当を確認
3. 毎週金曜日に「データ入力」からフォロワー数を入力
4. ダッシュボードで成績を確認
5. 要チェック（🔴）のアカウントを重点的にフォロー

### フォロワー数入力の流れ
1. 「データ入力」ページを開く
2. 記録日を選択（デフォルトは今日）
3. 各担当アカウントのフォロワー数を入力
4. 「一括保存」ボタンをクリック
5. システムが自動的に増減を計算しステータスを判定

## 未実装機能

### Phase 5（将来実装予定）
- [ ] ローテーション機能の実装
  - 2週間に1回の自動担当変更
  - 手動再割り当て
  - 固定担当設定
- [ ] アラート通知機能
  - メール通知
  - プッシュ通知
  - 週次レポート自動配信
- [ ] CSVエクスポート機能
- [ ] グラフ・チャート拡張
  - フォロワー推移の折れ線グラフ
  - 担当者別比較グラフ
- [ ] モバイルアプリ対応

## 推奨される次のステップ

1. **本番デプロイ**
   - Cloudflare Pagesへのデプロイ
   - 本番D1データベースの作成
   - 環境変数の設定

2. **セキュリティ強化**
   - より強力なパスワードハッシュ（bcrypt等）
   - セッション管理の改善
   - CSRF対策

3. **ローテーション機能の実装**
   - 自動ローテーションロジック
   - 固定担当設定UI
   - ローテーション履歴表示

4. **通知機能の追加**
   - 入力期限リマインダー
   - 要チェックアラート
   - 週次レポート配信

5. **データ分析の拡張**
   - 長期トレンド分析
   - 地域別・ジャンル別分析
   - 担当者別成長率ランキング

## 開発環境セットアップ

```bash
# 依存関係インストール
npm install

# ローカルD1データベース初期化
npm run db:migrate:local
npm run db:seed

# 開発サーバー起動（PM2使用）
npm run build
pm2 start ecosystem.config.cjs

# または直接起動
npm run dev:sandbox
```

## デプロイ

```bash
# ビルド
npm run build

# 本番D1データベース作成
npx wrangler d1 create webapp-production

# マイグレーション実行
npm run db:migrate:prod

# デプロイ
npm run deploy:prod
```

## プロジェクト構造

```
webapp/
├── src/
│   ├── index.tsx              # メインアプリケーション
│   ├── types/
│   │   └── index.ts           # TypeScript型定義
│   ├── utils/
│   │   └── auth.ts            # 認証ユーティリティ
│   ├── middleware/
│   │   └── auth.ts            # 認証ミドルウェア
│   └── routes/
│       ├── auth.ts            # 認証API
│       ├── accounts.ts        # アカウント管理API
│       ├── followers.ts       # フォロワー管理API
│       └── dashboard.ts       # ダッシュボードAPI
├── public/
│   └── static/
│       └── app.js             # フロントエンドJS
├── migrations/
│   └── 0001_initial_schema.sql # データベーススキーマ
├── seed.sql                   # テストデータ
├── wrangler.toml              # Cloudflare設定
├── ecosystem.config.cjs       # PM2設定
└── package.json               # 依存関係
```

## ライセンス

MIT

## 作成日

2025-10-29

## 最終更新日

2025-10-29
