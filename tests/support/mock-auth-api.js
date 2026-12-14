const {ACCESS_TOKEN, OTP_CODE, authSession, authUser} = require('../fixtures/auth-data');

const AUTH_STORAGE_KEY = 'mamaAshtangaAuthSession';
const AUTH_API_PATTERN = '**/auth/v1/**';

async function mockAuthApi(target, {email = 'student@example.com'} = {}) {
  const calls = {otp: [], verify: [], logout: 0, user: 0};

  await target.route(AUTH_API_PATTERN, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.split('/auth/v1')[1];
    const input = request.method() === 'POST' ? request.postDataJSON() : null;

    if (path === '/otp') {
      calls.otp.push(input);
      return route.fulfill({json: {}});
    }
    if (path === '/verify') {
      calls.verify.push(input);
      if (input.email !== email || input.token !== OTP_CODE) {
        return route.fulfill({status: 403, json: {message: 'Code is invalid or expired.'}});
      }
      return route.fulfill({json: authSession(email)});
    }
    if (path === '/user') {
      calls.user += 1;
      if (request.headers().authorization !== `Bearer ${ACCESS_TOKEN}`) {
        return route.fulfill({status: 401, json: {message: 'Invalid token'}});
      }
      return route.fulfill({json: authUser(email)});
    }
    if (path === '/logout') {
      calls.logout += 1;
      return route.fulfill({json: {}});
    }
    if (path.startsWith('/token')) return route.fulfill({json: authSession(email)});
    return route.abort();
  });

  return calls;
}

async function seedAuthSession(target, email = 'student@example.com') {
  const session = authSession(email);
  await target.addInitScript(({key, value}) => localStorage.setItem(key, JSON.stringify(value)), {
    key: AUTH_STORAGE_KEY,
    value: session,
  });
  return session;
}

module.exports = {AUTH_STORAGE_KEY, mockAuthApi, seedAuthSession};
