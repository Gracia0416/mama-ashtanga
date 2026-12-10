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
    await bookingPage.selectFirstTuesday();

    await expect(bookingPage.submitButton).toBeEnabled();
    await expect(page.locator('#bookingForm')).toHaveAttribute('inert', '');
    await bookingPage.openVerificationFromName();
    await expect(bookingPage.authDialog).toBeVisible();
    await bookingPage.requestOtp(STUDENTS.default.email);
    await expect(page.getByText(`Code sent to ${STUDENTS.default.email}`)).toBeVisible();
    await bookingPage.verifyOtp(OTP_CODE);

    await expect(bookingPage.authDialog).not.toBeVisible();
    await expect(page.locator('#bookingForm')).not.toHaveAttribute('inert', '');
    await expect(page.locator('#name')).toBeFocused();
    await expect(bookingPage.signedInPanel).toContainText(STUDENTS.default.email);
    if ((page.viewportSize()?.width || 0) <= 820) await page.getByRole('button', {name: 'Open navigation menu'}).click();
    await expect(page.getByRole('button', {name: 'Sign out'})).toBeVisible();
    await expect(bookingPage.bookingEmail).toHaveValue(STUDENTS.default.email);
    await expect(bookingPage.submitButton).toBeEnabled();
    expect(calls.otp).toEqual([{email: STUDENTS.default.email, create_user: true}]);
    expect(calls.verify[0]).toMatchObject({email: STUDENTS.default.email, token: OTP_CODE, type: 'email'});
  });

  test('student can dismiss verification and keep the selected class', async ({page}) => {
    await mockAuthApi(page, {email: STUDENTS.default.email});
    const bookingPage = new BookingPage(page);
    await bookingPage.open();
    await bookingPage.selectFirstTuesday();

    await bookingPage.openVerificationFromName();
    await page.getByRole('button', {name: 'Continue browsing'}).click();

    await expect(bookingPage.authDialog).not.toBeVisible();
    await expect(page.locator('#selectedSession')).toContainText('Tuesday');
    await expect(bookingPage.formGate).toBeVisible();
    await expect(page.locator('#bookingForm')).toHaveAttribute('inert', '');
  });

  test('signed-in session and verified email remain after reload', async ({page}) => {
    const calls = await mockAuthApi(page, {email: STUDENTS.default.email});
    await seedAuthSession(page, STUDENTS.default.email);
    const bookingPage = new BookingPage(page);
    await bookingPage.open();
    await bookingPage.selectFirstTuesday();
    await expect(bookingPage.signedInPanel).toContainText(STUDENTS.default.email);

    await page.reload();
    await bookingPage.selectFirstTuesday();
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
    await bookingPage.selectFirstTuesday();
    await bookingPage.signOut();

    await expect(bookingPage.signedOutPanel).toBeVisible();
    await expect(bookingPage.bookingEmail).toHaveValue('');
    await expect(bookingPage.submitButton).toBeEnabled();
    await bookingPage.formGate.click();
    await expect(bookingPage.authDialog).toBeVisible();
    await expect(page.getByText('Verify your email to complete your booking details.')).toBeVisible();
    expect(calls.logout).toBe(1);
    expect(await page.evaluate((key) => localStorage.getItem(key), AUTH_STORAGE_KEY)).toBeNull();
  });
});
