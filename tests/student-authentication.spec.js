const {test, expect} = require('@playwright/test');
const {BookingPage} = require('./pages/booking-page');
const {OTP_CODE} = require('./fixtures/auth-data');
const {STUDENTS, groupSession} = require('./fixtures/booking-data');
const {AUTH_STORAGE_KEY, mockAuthApi, seedAuthSession} = require('./support/mock-auth-api');
const {json, mockBookingApi} = require('./support/mock-booking-api');

test.describe('student email OTP authentication', () => {
  test.beforeEach(async ({page}) => {
    await mockBookingApi(page, {
      '/sessions': ({route}) => json(route, {sessions: [groupSession()]}),
    });
  });

  test('student requests a code and signs in successfully', async ({page}) => {
    const calls = await mockAuthApi(page, {email: STUDENTS.default.email});
    const bookingPage = new BookingPage(page);
    await bookingPage.open();
    await bookingPage.selectFirstFriday();

    await expect(bookingPage.submitButton).toBeEnabled();
    await bookingPage.requestOtp(STUDENTS.default.email);
    await expect(bookingPage.authDialog).toBeVisible();
    await expect(page.getByText(`Code sent to ${STUDENTS.default.email}`)).toBeVisible();
    await bookingPage.verifyOtp(OTP_CODE);

    await expect(bookingPage.authDialog).not.toBeVisible();
    await expect(bookingPage.signedInPanel).toContainText(STUDENTS.default.email);
    await expect(bookingPage.bookingEmail).toHaveValue(STUDENTS.default.email);
    await expect(bookingPage.submitButton).toBeEnabled();
    expect(calls.otp).toEqual([{email: STUDENTS.default.email, create_user: true}]);
    expect(calls.verify[0]).toMatchObject({email: STUDENTS.default.email, token: OTP_CODE, type: 'email'});
  });

  test('signed-in session and verified email remain after reload', async ({page}) => {
    const calls = await mockAuthApi(page, {email: STUDENTS.default.email});
    await seedAuthSession(page, STUDENTS.default.email);
    const bookingPage = new BookingPage(page);
    await bookingPage.open();
    await bookingPage.selectFirstFriday();
    await expect(bookingPage.signedInPanel).toContainText(STUDENTS.default.email);

    await page.reload();
    await bookingPage.selectFirstFriday();
    await expect(bookingPage.signedInPanel).toContainText(STUDENTS.default.email);
    await expect(bookingPage.bookingEmail).toHaveValue(STUDENTS.default.email);
    await expect(bookingPage.submitButton).toBeEnabled();
    expect(calls.user).toBeGreaterThanOrEqual(2);
  });

  test('student signs out and is prompted to verify before booking again', async ({page}) => {
    const calls = await mockAuthApi(page, {email: STUDENTS.default.email});
    await seedAuthSession(page, STUDENTS.default.email);
    const bookingPage = new BookingPage(page);
    await bookingPage.open();
    await bookingPage.selectFirstFriday();
    await bookingPage.signOut();

    await expect(bookingPage.signedOutPanel).toBeVisible();
    await expect(bookingPage.bookingEmail).toHaveValue('');
    await expect(bookingPage.submitButton).toBeEnabled();
    await bookingPage.submitButton.click();
    await expect(bookingPage.authDialog).toBeVisible();
    await expect(page.getByText('Verify your email before confirming this booking.')).toBeVisible();
    expect(calls.logout).toBe(1);
    expect(await page.evaluate((key) => localStorage.getItem(key), AUTH_STORAGE_KEY)).toBeNull();
  });
});
