type AuthUser = { email?: string | null }

type AuthClient = {
  getUser: (token: string) => Promise<{
    data: { user: AuthUser | null }
    error: unknown
  }>
}

export class BookingAuthError extends Error {
  constructor(message: string, public status: number) {
    super(message)
    this.name = 'BookingAuthError'
  }
}

export async function authenticateBookingRequest(
  request: Request,
  auth: AuthClient,
  claimedEmail: unknown,
) {
  const authorization = request.headers.get('Authorization') || ''
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!accessToken) throw new BookingAuthError('Verify your email before booking', 401)

  const { data, error } = await auth.getUser(accessToken)
  const user = data.user
  if (error || !user?.email) throw new BookingAuthError('Your sign-in is invalid or expired', 401)

  if (String(claimedEmail || '').trim().toLowerCase() !== user.email.trim().toLowerCase()) {
    throw new BookingAuthError('Booking email must match the verified account', 403)
  }

  return user
}
