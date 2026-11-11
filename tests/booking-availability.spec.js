const {test, expect} = require('@playwright/test');
const {BookingPage} = require('./pages/booking-page');
const {STUDENTS, groupSession} = require('./fixtures/booking-data');
const {json, mockBookingApi} = require('./support/mock-booking-api');
const {mockAuthApi, seedAuthSession} = require('./support/mock-auth-api');

test.describe('booking availability rules', () => {
  test('Tuesday and Thursday group classes show their own bookable dates', async ({page}) => {
    await mockBookingApi(page, {
      '/sessions': ({route}) => json(route, {sessions: [
        groupSession(),
        groupSession({session_id: 'thursday', starts_at: '2027-01-07T11:00:00Z', ends_at: '2027-01-07T12:00:00Z'}),
        groupSession({session_id: 'old-friday', starts_at: '2027-01-08T10:00:00Z', ends_at: '2027-01-08T11:00:00Z'}),
      ]}),
    });

    const bookingPage = new BookingPage(page);
    await bookingPage.open();
    await page.getByRole('button', {name: /Tuesday/}).click();
    await expect(bookingPage.availableDate).toHaveText('5');
    await bookingPage.availableDate.click();
    await expect(page.locator('#selectedSession')).toContainText('10:30 AM to 11:30 AM');

    await page.getByRole('button', {name: /Thursday/}).click();
    await expect(bookingPage.availableDate).toHaveText('7');
    await bookingPage.availableDate.click();
    await expect(page.locator('#selectedSession')).toContainText('7:00 PM to 8:00 PM');
  });

  test('#AVAIL-01 a class that fills while booking refuses the extra booking', async ({page}) => {
    let remainingPlaces = 1;
    await mockAuthApi(page, {email: STUDENTS.default.email});
    await seedAuthSession(page, STUDENTS.default.email);
    await mockBookingApi(page, {
      '/sessions': ({route}) => json(route, {sessions: [groupSession({
        session_id: 'last-place-session',
        booked_places: 6 - remainingPlaces,
        remaining_places: remainingPlaces,
      })]}),
      '/bookings': ({route}) => {
        remainingPlaces = 0;
        return json(route, {error: 'Only 0 places remain for this class.'}, 409);
      },
    });

    const bookingPage = new BookingPage(page);
    await bookingPage.open();
    await bookingPage.selectFirstTuesday();
    await expect(bookingPage.partySize.locator('option')).toHaveCount(1);
    await bookingPage.completeForm(STUDENTS.default);
    await bookingPage.submit();

    await expect(page.getByText('Only 0 places remain for this class.')).toBeVisible();
    await expect(page.locator('.calendar-day.full')).toHaveAttribute('title', 'Fully booked');
    await expect(bookingPage.availableDate).toHaveCount(0);
    await expect(bookingPage.confirmationHeading).toHaveCount(0);
  });

  test('#AVAIL-02 website shows a duplicate-booking rejection returned by the API', async ({page}) => {
    await mockAuthApi(page, {email: STUDENTS.returning.email});
    await seedAuthSession(page, STUDENTS.returning.email);
    await mockBookingApi(page, {
      '/sessions': ({route}) => json(route, {sessions: [groupSession({booked_places: 1, remaining_places: 5})]}),
      '/bookings': ({route}) => json(route, {error: 'You already have an active booking for this class.'}, 409),
    });

    const bookingPage = new BookingPage(page);
    await bookingPage.bookFirstTuesday(STUDENTS.returning);
    await expect(page.getByText('You already have an active booking for this class.')).toBeVisible();
    await expect(bookingPage.confirmationHeading).toHaveCount(0);
  });
});
