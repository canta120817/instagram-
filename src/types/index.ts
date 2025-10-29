// いいね回り管理システム - 型定義
// 作成日: 2025-10-29

// Cloudflare D1 Database型
export interface Env {
  DB: D1Database;
}

// =====================================
// スタッフ（担当者）関連の型
// =====================================
export interface Staff {
  id: number;
  name: string;
  email: string;
  password_hash?: string; // フロントエンドには返さない
  role: 'admin' | 'staff' | 'viewer';
  is_active: number; // SQLiteはbooleanをintで保存
  created_at: string;
  updated_at: string;
}

export interface StaffWithoutPassword extends Omit<Staff, 'password_hash'> {}

export interface CreateStaffRequest {
  name: string;
  email: string;
  password: string;
  role?: 'admin' | 'staff' | 'viewer';
}

export interface UpdateStaffRequest {
  name?: string;
  email?: string;
  password?: string;
  role?: 'admin' | 'staff' | 'viewer';
  is_active?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  staff: StaffWithoutPassword;
}

// =====================================
// アカウント（飲食店）関連の型
// =====================================
export interface Account {
  id: number;
  store_name: string;
  sns_account_id: string;
  sns_platform: string;
  genre: string | null;
  region: string | null;
  is_active: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAccountRequest {
  store_name: string;
  sns_account_id: string;
  sns_platform?: string;
  genre?: string;
  region?: string;
  notes?: string;
}

export interface UpdateAccountRequest {
  store_name?: string;
  sns_account_id?: string;
  sns_platform?: string;
  genre?: string;
  region?: string;
  is_active?: number;
  notes?: string;
}

// =====================================
// 担当履歴関連の型
// =====================================
export interface AssignmentHistory {
  id: number;
  account_id: number;
  staff_id: number;
  start_date: string;
  end_date: string | null;
  is_current: number;
  created_at: string;
}

export interface AssignmentWithDetails extends AssignmentHistory {
  account_store_name?: string;
  staff_name?: string;
}

export interface CreateAssignmentRequest {
  account_id: number;
  staff_id: number;
  start_date?: string; // デフォルトは今日
}

// =====================================
// フォロワー履歴関連の型
// =====================================
export interface FollowerHistory {
  id: number;
  account_id: number;
  staff_id: number;
  record_date: string;
  follower_count: number;
  previous_count: number | null;
  diff: number | null;
  diff_rate: number | null;
  status: 'good' | 'warning' | 'normal' | null;
  notes: string | null;
  created_at: string;
}

export interface FollowerHistoryWithDetails extends FollowerHistory {
  account_store_name?: string;
  staff_name?: string;
}

export interface CreateFollowerRecordRequest {
  account_id: number;
  follower_count: number;
  record_date?: string; // デフォルトは今日
  notes?: string;
}

export interface BulkCreateFollowerRequest {
  records: CreateFollowerRecordRequest[];
}

// =====================================
// ローテーション関連の型
// =====================================
export interface RotationSettings {
  id: number;
  interval_weeks: number;
  last_rotation_date: string | null;
  next_rotation_date: string | null;
  is_auto_rotation: number;
  created_at: string;
  updated_at: string;
}

export interface FixedAssignment {
  id: number;
  account_id: number;
  staff_id: number;
  reason: string | null;
  created_at: string;
}

export interface ExecuteRotationRequest {
  exclude_fixed?: boolean; // 固定担当を除外するか
}

// =====================================
// アラート関連の型
// =====================================
export interface Alert {
  id: number;
  account_id: number;
  staff_id: number;
  alert_type: 'low_growth' | 'negative_growth' | 'no_input';
  message: string;
  is_read: number;
  created_at: string;
}

export interface AlertWithDetails extends Alert {
  account_store_name?: string;
  staff_name?: string;
}

// =====================================
// ダッシュボード・レポート関連の型
// =====================================
export interface DashboardStats {
  total_accounts: number;
  active_accounts: number;
  total_staff: number;
  active_staff: number;
  this_week_records: number;
  good_accounts: number;
  warning_accounts: number;
  normal_accounts: number;
  unread_alerts: number;
}

export interface StaffPerformance {
  staff_id: number;
  staff_name: string;
  account_count: number;
  total_follower_growth: number;
  average_growth_rate: number;
  good_count: number;
  warning_count: number;
  normal_count: number;
}

export interface AccountStatus {
  account_id: number;
  store_name: string;
  sns_account_id: string;
  current_staff_name: string;
  latest_follower_count: number;
  latest_diff: number | null;
  latest_status: string | null;
  last_record_date: string | null;
}

// =====================================
// APIレスポンスの共通型
// =====================================
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

// =====================================
// JWT Payload型
// =====================================
export interface JWTPayload {
  staff_id: number;
  email: string;
  role: string;
  iat: number;
  exp: number;
}
