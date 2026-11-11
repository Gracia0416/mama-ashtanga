import { authenticateBookingRequest, BookingAuthError } from '../supabase/functions/booking-api/auth.ts'

const request = (token?: string) => new Request('https://example.test/bookings', {
  headers: token ? { Authorization: `Bearer ${token}` } : {},
})

const auth = (email: string | null, error: unknown = null) => ({
  getUser: async (_token: string) => ({data: {user: email ? {email} : null}, error}),
})

async function expectAuthError(promise: Promise<unknown>, status: number, message: string) {
  try {
    await promise
    throw new Error('Expected authentication to fail')
  } catch (error) {
    if (!(error instanceof BookingAuthError)) throw error
    if (error.status !== status || error.message !== message) {
      throw new Error(`Expected ${status} ${message}, received ${error.status} ${error.message}`)
    }
  }
}

Deno.test('booking requires a bearer token', async () => {
  await expectAuthError(
    authenticateBookingRequest(request(), auth('student@example.com'), 'student@example.com'),
    401,
    'Verify your email before booking',
  )
})

Deno.test('booking rejects an invalid or expired token', async () => {
  await expectAuthError(
    authenticateBookingRequest(request('invalid'), auth(null, new Error('invalid')), 'student@example.com'),
    401,
    'Your sign-in is invalid or expired',
  )
})

Deno.test('booking rejects an email that differs from the verified account', async () => {
  await expectAuthError(
    authenticateBookingRequest(request('valid'), auth('owner@example.com'), 'other@example.com'),
    403,
    'Booking email must match the verified account',
  )
})

Deno.test('booking accepts the matching verified account', async () => {
  const user = await authenticateBookingRequest(
    request('valid'),
    auth('Student@Example.com'),
    ' student@example.com ',
  )
  if (user.email !== 'Student@Example.com') throw new Error('Expected the verified user')
})
