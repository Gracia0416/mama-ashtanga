class BookingPage {
  constructor(page) {
    this.page = page;
    this.availableDate = page.locator('.calendar-day.available');
    this.confirmationHeading = page.getByRole('heading', {name: 'Your mat is reserved.'});
    this.partySize = page.locator('#partySize');
    this.authEmail = page.locator('#authEmail');
    this.authCode = page.locator('#authCode');
    this.authDialog = page.locator('#authDialog');
    this.formGate = page.locator('#authFormGate');
    this.bookingEmail = page.locator('#email');
    this.signedInPanel = page.locator('#signedInPanel');
    this.signedOutPanel = page.locator('#signedOutPanel');
    this.submitButton = page.getByRole('button', {name: 'Confirm booking'});
  }

  async open() { await this.page.goto('/book.html'); }

  async selectFirstTuesday() {
    await this.page.getByRole('button', {name: /Tuesday/}).click();
    await this.availableDate.click();
  }

  async completeForm(student, {partySize = '1', paymentMethod = 'cash'} = {}) {
    await this.page.locator('#name').fill(student.name);
    await this.page.locator('#phone').fill(student.phone);
    await this.partySize.selectOption(partySize);
    await this.page.getByLabel(paymentMethod === 'duitnow_qr' ? 'DuitNow QR' : 'Cash').check();
  }

  async requestOtp(email) {
    if (!await this.authDialog.isVisible()) await this.page.getByRole('button', {name: 'Verify your email'}).click();
    await this.authEmail.fill(email);
    await this.page.getByRole('button', {name: 'Send my code'}).click();
  }

  async openVerificationFromName() {
    await this.formGate.click({position: {x: 40, y: 40}});
  }

  async verifyOtp(code) {
    await this.authCode.fill(code);
    await this.page.getByRole('button', {name: 'Verify and continue'}).click();
  }

  async signOut() {
    const button = this.page.getByRole('button', {name: 'Sign out'});
    if (!await button.isVisible()) await this.page.getByRole('button', {name: 'Open navigation menu'}).click();
    await button.click();
  }

  async submit() { await this.page.getByRole('button', {name: 'Confirm booking'}).click(); }

  async bookFirstTuesday(student, options) {
    await this.open();
    await this.selectFirstTuesday();
    await this.completeForm(student, options);
    await this.submit();
  }

  async openConfirmedBooking() { await this.page.getByRole('link', {name: 'View booking'}).click(); }
}

module.exports = {BookingPage};
