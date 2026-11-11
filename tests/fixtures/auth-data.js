const OTP_CODE = '123456';
const ACCESS_TOKEN = 'test-access-token';
const REFRESH_TOKEN = 'test-refresh-token';

function authUser(email = 'student@example.com') {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    email,
    email_confirmed_at: '2026-11-11T00:00:00Z',
  };
}

function authSession(email = 'student@example.com') {
  return {
    access_token: ACCESS_TOKEN,
    refresh_token: REFRESH_TOKEN,
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: 'bearer',
    user: authUser(email),
  };
}

module.exports = {ACCESS_TOKEN, OTP_CODE, authSession, authUser};
