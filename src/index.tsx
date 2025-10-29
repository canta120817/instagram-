// いいね回り管理システム - メインアプリケーション
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serveStatic } from 'hono/cloudflare-workers';
import { Env } from './types';

// ルートのインポート
import auth from './routes/auth';
import accounts from './routes/accounts';
import followers from './routes/followers';
import dashboard from './routes/dashboard';

// ミドルウェア
import { authMiddleware } from './middleware/auth';

const app = new Hono<{ Bindings: Env }>();

// CORS設定
app.use('/api/*', cors({
  origin: '*',
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization']
}));

// 静的ファイル配信
app.use('/static/*', serveStatic({ root: './public' }));

// 公開APIルート（認証不要）
app.route('/api/auth', auth);

// 認証が必要なAPIルート
app.use('/api/*', authMiddleware);
app.route('/api/accounts', accounts);
app.route('/api/followers', followers);
app.route('/api/dashboard', dashboard);

// ルートページ - ダッシュボードHTML
app.get('/', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="ja">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>いいね回り管理システム</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.js"></script>
        <style>
          .status-badge {
            display: inline-block;
            padding: 0.25rem 0.75rem;
            border-radius: 0.375rem;
            font-size: 0.875rem;
            font-weight: 600;
          }
          .status-good { background-color: #10b981; color: white; }
          .status-warning { background-color: #ef4444; color: white; }
          .status-normal { background-color: #6b7280; color: white; }
          .nav-link { cursor: pointer; transition: all 0.2s; }
          .nav-link:hover { background-color: rgba(255, 255, 255, 0.1); }
          .nav-link.active { background-color: rgba(255, 255, 255, 0.2); font-weight: 600; }
        </style>
    </head>
    <body class="bg-gray-50">
        <div id="app">
            <!-- ログインページ -->
            <div id="login-page" class="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
                <div class="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md">
                    <div class="text-center mb-8">
                        <i class="fas fa-heart text-5xl text-pink-500 mb-4"></i>
                        <h1 class="text-3xl font-bold text-gray-800">いいね回り管理システム</h1>
                        <p class="text-gray-600 mt-2">SNSマーケティング支援プラットフォーム</p>
                    </div>
                    
                    <form id="login-form">
                        <div class="mb-4">
                            <label class="block text-gray-700 text-sm font-bold mb-2">
                                <i class="fas fa-envelope mr-2"></i>メールアドレス
                            </label>
                            <input 
                                type="email" 
                                id="email" 
                                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="email@example.com"
                                required
                            >
                        </div>
                        
                        <div class="mb-6">
                            <label class="block text-gray-700 text-sm font-bold mb-2">
                                <i class="fas fa-lock mr-2"></i>パスワード
                            </label>
                            <input 
                                type="password" 
                                id="password" 
                                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="••••••••"
                                required
                            >
                        </div>
                        
                        <button 
                            type="submit" 
                            class="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition duration-200 font-semibold"
                        >
                            <i class="fas fa-sign-in-alt mr-2"></i>ログイン
                        </button>
                    </form>
                    
                    <div id="login-error" class="mt-4 text-red-600 text-sm text-center hidden"></div>
                    
                    <div class="mt-6 text-center text-sm text-gray-600">
                        <p>デモアカウント: admin@example.com / admin123</p>
                    </div>
                </div>
            </div>

            <!-- メインダッシュボード -->
            <div id="dashboard-page" class="hidden">
                <!-- ナビゲーションバー -->
                <nav class="bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg">
                    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div class="flex justify-between items-center h-16">
                            <div class="flex items-center">
                                <i class="fas fa-heart text-2xl mr-3"></i>
                                <span class="text-xl font-bold">いいね回り管理</span>
                            </div>
                            <div class="flex items-center space-x-4">
                                <span id="user-name" class="text-sm"></span>
                                <button id="logout-btn" class="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg transition">
                                    <i class="fas fa-sign-out-alt mr-2"></i>ログアウト
                                </button>
                            </div>
                        </div>
                    </div>
                </nav>

                <!-- サイドメニュー -->
                <div class="flex">
                    <aside class="w-64 bg-gray-800 text-white min-h-screen">
                        <nav class="p-4 space-y-2">
                            <a class="nav-link active flex items-center p-3 rounded-lg" data-page="overview">
                                <i class="fas fa-tachometer-alt w-6"></i>
                                <span>ダッシュボード</span>
                            </a>
                            <a class="nav-link flex items-center p-3 rounded-lg" data-page="accounts">
                                <i class="fas fa-store w-6"></i>
                                <span>担当アカウント</span>
                            </a>
                            <a class="nav-link flex items-center p-3 rounded-lg" data-page="input">
                                <i class="fas fa-edit w-6"></i>
                                <span>データ入力</span>
                            </a>
                            <a class="nav-link flex items-center p-3 rounded-lg" data-page="report">
                                <i class="fas fa-chart-line w-6"></i>
                                <span>レポート</span>
                            </a>
                        </nav>
                    </aside>

                    <!-- メインコンテンツ -->
                    <main class="flex-1 p-8">
                        <div id="content-area"></div>
                    </main>
                </div>
            </div>
        </div>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script src="/static/app.js"></script>
    </body>
    </html>
  `);
});

// ヘルスチェック
app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default app;
