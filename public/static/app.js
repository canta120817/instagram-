// いいね回り管理システム - フロントエンドアプリケーション

// グローバル状態
const state = {
  token: localStorage.getItem('auth_token') || null,
  user: null,
  stats: null,
  accounts: [],
  myAccounts: []
};

// APIベースURL
const API_BASE = '/api';

// Axiosのデフォルト設定
axios.defaults.baseURL = API_BASE;
axios.interceptors.request.use(config => {
  if (state.token) {
    config.headers.Authorization = `Bearer ${state.token}`;
  }
  return config;
});

// =====================================
// ユーティリティ関数
// =====================================

function showError(message) {
  alert(message);
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('ja-JP');
}

function formatNumber(num) {
  if (num === null || num === undefined) return '-';
  return num.toLocaleString('ja-JP');
}

function getStatusBadge(status) {
  const badges = {
    good: '<span class="status-badge status-good">🟢 良好</span>',
    warning: '<span class="status-badge status-warning">🔴 要チェック</span>',
    normal: '<span class="status-badge status-normal">🟡 普通</span>'
  };
  return badges[status] || '<span class="status-badge">-</span>';
}

// =====================================
// 認証関連
// =====================================

document.getElementById('login-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const errorDiv = document.getElementById('login-error');
  
  try {
    const response = await axios.post('/auth/login', { email, password });
    
    if (response.data.token) {
      state.token = response.data.token;
      state.user = response.data.staff;
      localStorage.setItem('auth_token', state.token);
      
      showDashboard();
    }
  } catch (error) {
    errorDiv.textContent = error.response?.data?.error || 'ログインに失敗しました';
    errorDiv.classList.remove('hidden');
  }
});

document.getElementById('logout-btn')?.addEventListener('click', () => {
  state.token = null;
  state.user = null;
  localStorage.removeItem('auth_token');
  showLogin();
});

function showLogin() {
  document.getElementById('login-page').classList.remove('hidden');
  document.getElementById('dashboard-page').classList.add('hidden');
}

function showDashboard() {
  document.getElementById('login-page').classList.add('hidden');
  document.getElementById('dashboard-page').classList.remove('hidden');
  
  if (state.user) {
    document.getElementById('user-name').textContent = state.user.name;
  }
  
  loadOverview();
}

// =====================================
// ナビゲーション
// =====================================

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const page = link.dataset.page;
    
    // アクティブ状態更新
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    link.classList.add('active');
    
    // ページ切り替え
    switch (page) {
      case 'overview':
        loadOverview();
        break;
      case 'accounts':
        loadMyAccounts();
        break;
      case 'input':
        loadInputPage();
        break;
      case 'report':
        loadReportPage();
        break;
    }
  });
});

// =====================================
// ダッシュボード概要
// =====================================

async function loadOverview() {
  try {
    const [statsRes, accountStatusRes] = await Promise.all([
      axios.get('/dashboard/stats'),
      axios.get('/dashboard/account-status')
    ]);
    
    state.stats = statsRes.data.data;
    const accountStatus = accountStatusRes.data.data;
    
    renderOverview(state.stats, accountStatus);
  } catch (error) {
    console.error('概要取得エラー:', error);
    showError('データの取得に失敗しました');
  }
}

function renderOverview(stats, accountStatus) {
  const html = `
    <h1 class="text-3xl font-bold text-gray-800 mb-6">
      <i class="fas fa-tachometer-alt mr-3"></i>ダッシュボード
    </h1>
    
    <!-- 統計カード -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div class="bg-white p-6 rounded-lg shadow-md">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-600 text-sm">総アカウント数</p>
            <p class="text-3xl font-bold text-gray-800 mt-2">${stats.total_accounts}</p>
          </div>
          <div class="bg-blue-100 p-4 rounded-full">
            <i class="fas fa-store text-2xl text-blue-600"></i>
          </div>
        </div>
      </div>
      
      <div class="bg-white p-6 rounded-lg shadow-md">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-600 text-sm">🟢 良好</p>
            <p class="text-3xl font-bold text-green-600 mt-2">${stats.good_accounts}</p>
          </div>
          <div class="bg-green-100 p-4 rounded-full">
            <i class="fas fa-arrow-up text-2xl text-green-600"></i>
          </div>
        </div>
      </div>
      
      <div class="bg-white p-6 rounded-lg shadow-md">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-600 text-sm">🔴 要チェック</p>
            <p class="text-3xl font-bold text-red-600 mt-2">${stats.warning_accounts}</p>
          </div>
          <div class="bg-red-100 p-4 rounded-full">
            <i class="fas fa-exclamation-triangle text-2xl text-red-600"></i>
          </div>
        </div>
      </div>
      
      <div class="bg-white p-6 rounded-lg shadow-md">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-600 text-sm">今週の記録数</p>
            <p class="text-3xl font-bold text-gray-800 mt-2">${stats.this_week_records}</p>
          </div>
          <div class="bg-purple-100 p-4 rounded-full">
            <i class="fas fa-edit text-2xl text-purple-600"></i>
          </div>
        </div>
      </div>
    </div>
    
    <!-- アカウント状態一覧 -->
    <div class="bg-white p-6 rounded-lg shadow-md">
      <h2 class="text-2xl font-bold text-gray-800 mb-4">
        <i class="fas fa-list mr-2"></i>アカウント状態
      </h2>
      
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="border-b border-gray-200">
              <th class="text-left py-3 px-4">店舗名</th>
              <th class="text-left py-3 px-4">SNS ID</th>
              <th class="text-left py-3 px-4">担当者</th>
              <th class="text-right py-3 px-4">フォロワー数</th>
              <th class="text-right py-3 px-4">増減</th>
              <th class="text-center py-3 px-4">ステータス</th>
              <th class="text-left py-3 px-4">最終記録日</th>
            </tr>
          </thead>
          <tbody>
            ${accountStatus.map(account => `
              <tr class="border-b border-gray-100 hover:bg-gray-50">
                <td class="py-3 px-4 font-medium">${account.store_name}</td>
                <td class="py-3 px-4 text-gray-600">@${account.sns_account_id}</td>
                <td class="py-3 px-4 text-gray-600">${account.current_staff_name || '-'}</td>
                <td class="py-3 px-4 text-right font-semibold">${formatNumber(account.latest_follower_count)}</td>
                <td class="py-3 px-4 text-right ${account.latest_diff > 0 ? 'text-green-600' : account.latest_diff < 0 ? 'text-red-600' : 'text-gray-600'}">
                  ${account.latest_diff > 0 ? '+' : ''}${formatNumber(account.latest_diff)}
                </td>
                <td class="py-3 px-4 text-center">${getStatusBadge(account.latest_status)}</td>
                <td class="py-3 px-4 text-gray-600">${formatDate(account.last_record_date)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  
  document.getElementById('content-area').innerHTML = html;
}

// =====================================
// 担当アカウント
// =====================================

async function loadMyAccounts() {
  try {
    const response = await axios.get('/dashboard/my-accounts');
    state.myAccounts = response.data.data;
    renderMyAccounts(state.myAccounts);
  } catch (error) {
    console.error('担当アカウント取得エラー:', error);
    showError('担当アカウントの取得に失敗しました');
  }
}

function renderMyAccounts(accounts) {
  const html = `
    <h1 class="text-3xl font-bold text-gray-800 mb-6">
      <i class="fas fa-store mr-3"></i>担当アカウント
    </h1>
    
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${accounts.map(account => `
        <div class="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition">
          <div class="flex justify-between items-start mb-4">
            <h3 class="text-xl font-bold text-gray-800">${account.store_name}</h3>
            ${getStatusBadge(account.latest_status)}
          </div>
          
          <div class="space-y-2 text-sm">
            <p class="text-gray-600">
              <i class="fas fa-at w-6"></i>
              <span>@${account.sns_account_id}</span>
            </p>
            <p class="text-gray-600">
              <i class="fas fa-utensils w-6"></i>
              <span>${account.genre || '-'}</span>
            </p>
            <p class="text-gray-600">
              <i class="fas fa-map-marker-alt w-6"></i>
              <span>${account.region || '-'}</span>
            </p>
          </div>
          
          <div class="mt-4 pt-4 border-t border-gray-200">
            <div class="flex justify-between items-center">
              <span class="text-gray-600">フォロワー</span>
              <span class="text-2xl font-bold text-gray-800">${formatNumber(account.latest_follower_count)}</span>
            </div>
            <div class="flex justify-between items-center mt-2">
              <span class="text-gray-600">増減</span>
              <span class="text-lg font-semibold ${account.latest_diff > 0 ? 'text-green-600' : account.latest_diff < 0 ? 'text-red-600' : 'text-gray-600'}">
                ${account.latest_diff > 0 ? '+' : ''}${formatNumber(account.latest_diff)}
              </span>
            </div>
            <div class="mt-2 text-xs text-gray-500">
              最終記録: ${formatDate(account.last_record_date)}
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  
  document.getElementById('content-area').innerHTML = html;
}

// =====================================
// データ入力
// =====================================

async function loadInputPage() {
  try {
    const response = await axios.get('/dashboard/my-accounts');
    state.myAccounts = response.data.data;
    renderInputPage(state.myAccounts);
  } catch (error) {
    console.error('データ取得エラー:', error);
    showError('データの取得に失敗しました');
  }
}

function renderInputPage(accounts) {
  const today = new Date().toISOString().split('T')[0];
  
  const html = `
    <h1 class="text-3xl font-bold text-gray-800 mb-6">
      <i class="fas fa-edit mr-3"></i>フォロワー数入力
    </h1>
    
    <div class="bg-white p-6 rounded-lg shadow-md">
      <form id="follower-input-form">
        <div class="mb-4">
          <label class="block text-gray-700 font-bold mb-2">記録日</label>
          <input 
            type="date" 
            id="record-date" 
            value="${today}"
            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
        </div>
        
        <div class="space-y-4">
          ${accounts.map(account => `
            <div class="border border-gray-200 p-4 rounded-lg">
              <div class="flex justify-between items-center mb-2">
                <h3 class="font-bold text-gray-800">${account.store_name}</h3>
                <span class="text-sm text-gray-600">前回: ${formatNumber(account.latest_follower_count)}</span>
              </div>
              
              <input 
                type="number" 
                data-account-id="${account.account_id}"
                placeholder="フォロワー数を入力"
                class="follower-input w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
            </div>
          `).join('')}
        </div>
        
        <button 
          type="submit" 
          class="mt-6 w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
        >
          <i class="fas fa-save mr-2"></i>一括保存
        </button>
      </form>
    </div>
  `;
  
  document.getElementById('content-area').innerHTML = html;
  
  // フォーム送信処理
  document.getElementById('follower-input-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const recordDate = document.getElementById('record-date').value;
    const inputs = document.querySelectorAll('.follower-input');
    
    const records = [];
    inputs.forEach(input => {
      const value = input.value;
      if (value) {
        records.push({
          account_id: parseInt(input.dataset.accountId),
          follower_count: parseInt(value),
          record_date: recordDate
        });
      }
    });
    
    if (records.length === 0) {
      showError('入力データがありません');
      return;
    }
    
    try {
      await axios.post('/followers/bulk', { records });
      alert('フォロワー数を保存しました');
      loadInputPage(); // リロード
    } catch (error) {
      console.error('保存エラー:', error);
      showError('保存に失敗しました');
    }
  });
}

// =====================================
// レポート
// =====================================

async function loadReportPage() {
  try {
    const response = await axios.get('/dashboard/staff-performance');
    const performance = response.data.data;
    renderReportPage(performance);
  } catch (error) {
    console.error('レポート取得エラー:', error);
    showError('レポートの取得に失敗しました');
  }
}

function renderReportPage(performance) {
  const html = `
    <h1 class="text-3xl font-bold text-gray-800 mb-6">
      <i class="fas fa-chart-line mr-3"></i>パフォーマンスレポート
    </h1>
    
    <div class="bg-white p-6 rounded-lg shadow-md">
      <h2 class="text-2xl font-bold text-gray-800 mb-4">スタッフ別パフォーマンス</h2>
      
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="border-b border-gray-200">
              <th class="text-left py-3 px-4">スタッフ名</th>
              <th class="text-right py-3 px-4">担当数</th>
              <th class="text-right py-3 px-4">総増加数</th>
              <th class="text-right py-3 px-4">平均成長率</th>
              <th class="text-center py-3 px-4">🟢</th>
              <th class="text-center py-3 px-4">🔴</th>
              <th class="text-center py-3 px-4">🟡</th>
            </tr>
          </thead>
          <tbody>
            ${performance.map(staff => `
              <tr class="border-b border-gray-100 hover:bg-gray-50">
                <td class="py-3 px-4 font-medium">${staff.staff_name}</td>
                <td class="py-3 px-4 text-right">${staff.account_count}</td>
                <td class="py-3 px-4 text-right font-semibold ${staff.total_follower_growth > 0 ? 'text-green-600' : 'text-gray-600'}">
                  ${staff.total_follower_growth > 0 ? '+' : ''}${formatNumber(staff.total_follower_growth)}
                </td>
                <td class="py-3 px-4 text-right">${staff.average_growth_rate.toFixed(2)}%</td>
                <td class="py-3 px-4 text-center">${staff.good_count}</td>
                <td class="py-3 px-4 text-center">${staff.warning_count}</td>
                <td class="py-3 px-4 text-center">${staff.normal_count}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  
  document.getElementById('content-area').innerHTML = html;
}

// =====================================
// 初期化
// =====================================

if (state.token) {
  showDashboard();
} else {
  showLogin();
}
