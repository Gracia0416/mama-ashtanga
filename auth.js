const AUTH_STORAGE_KEY = 'mamaAshtangaAuthSession';
const config = window.MAMA_AUTH_CONFIG;

function readStoredSession() {
  try { return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)); } catch { return null; }
}

function storeSession(session) {
  if (session) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(AUTH_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('mama-auth-changed', {detail: {session}}));
}

async function authRequest(path, {method = 'GET', body, accessToken} = {}) {
  const response = await fetch(`${config.url}/auth/v1${path}`, {
    method,
    headers: {
      apikey: config.publishableKey,
      'Content-Type': 'application/json',
      ...(accessToken ? {Authorization: `Bearer ${accessToken}`} : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || 'Authentication failed. Please try again.');
  return data;
}

async function refreshSession(session) {
  if (!session?.refresh_token) return null;
  try {
    const refreshed = await authRequest('/token?grant_type=refresh_token', {
      method: 'POST', body: {refresh_token: session.refresh_token},
    });
    const next = {...refreshed, expires_at: Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600)};
    storeSession(next);
    return next;
  } catch {
    storeSession(null);
    return null;
  }
}

async function getSession() {
  let session = readStoredSession();
  if (!session) return null;
  if (Number(session.expires_at || 0) <= Math.floor(Date.now() / 1000) + 30) session = await refreshSession(session);
  if (!session?.access_token) return null;
  try {
    const user = await authRequest('/user', {accessToken: session.access_token});
    const verified = {...session, user};
    storeSession(verified);
    return verified;
  } catch {
    return refreshSession(session);
  }
}

async function sendOtp(email) {
  await authRequest('/otp', {method: 'POST', body: {email: email.trim().toLowerCase(), create_user: true}});
}

async function verifyOtp(email, token) {
  const response = await authRequest('/verify', {
    method: 'POST',
    body: {email: email.trim().toLowerCase(), token: token.trim(), type: 'email'},
  });
  const session = {...response, expires_at: Math.floor(Date.now() / 1000) + Number(response.expires_in || 3600)};
  storeSession(session);
  return session;
}

async function signOut() {
  const session = readStoredSession();
  try {
    if (session?.access_token) await authRequest('/logout', {method: 'POST', accessToken: session.access_token});
  } finally {
    storeSession(null);
  }
}

window.MamaAuth = {environment: config.environment, getSession, sendOtp, signOut, verifyOtp};
