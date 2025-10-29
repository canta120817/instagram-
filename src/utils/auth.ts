// 認証ユーティリティ - Web Crypto API使用
// Cloudflare Workers環境で動作する認証機能

/**
 * パスワードをハッシュ化（SHA-256）
 * 本番環境ではbcryptなどより強力なハッシュを使用すべきですが、
 * Cloudflare Workers環境ではWeb Crypto APIを使用
 */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * パスワードを検証
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}

/**
 * シンプルなJWT生成（署名なし - デモ用）
 * 本番環境では適切な署名付きJWTライブラリを使用してください
 */
export function createToken(payload: any, expiresIn: number = 24 * 60 * 60 * 1000): string {
  const header = {
    alg: 'none',
    typ: 'JWT'
  };

  const now = Date.now();
  const jwtPayload = {
    ...payload,
    iat: Math.floor(now / 1000),
    exp: Math.floor((now + expiresIn) / 1000)
  };

  const base64Header = btoa(JSON.stringify(header));
  const base64Payload = btoa(JSON.stringify(jwtPayload));
  
  return `${base64Header}.${base64Payload}.unsigned`;
}

/**
 * JWT検証（署名なし - デモ用）
 */
export function verifyToken(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const payload = JSON.parse(atob(parts[1]));
    
    // 有効期限チェック
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null;
    }

    return payload;
  } catch (error) {
    return null;
  }
}

/**
 * セッショントークンのハッシュを生成
 */
export async function hashToken(token: string): Promise<string> {
  return hashPassword(token);
}
