/**
 * Verifies a Google Identity Services ID token using Google's tokeninfo endpoint.
 * The Client ID is public; the token signature and claims are validated by Google.
 */
const verifyGoogleIdToken = async (credential) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('Google Sign-In is not configured on this server');
  }
  if (typeof credential !== 'string' || !credential.trim()) {
    throw new Error('Google credential is required');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let response;
  try {
    response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        credential
      )}`,
      { signal: controller.signal }
    );
  } catch {
    throw new Error('Unable to verify Google sign-in right now. Please try again.');
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error('Invalid or expired Google credential. Please try again.');
  }

  const payload = await response.json();

  if (payload.aud !== clientId) {
    throw new Error('Google credential was not issued for this application');
  }
  if (
    payload.iss !== 'accounts.google.com' &&
    payload.iss !== 'https://accounts.google.com'
  ) {
    throw new Error('Invalid Google credential issuer');
  }
  if (!payload.exp || Number(payload.exp) * 1000 <= Date.now()) {
    throw new Error('Google credential has expired. Please try again.');
  }
  if (
    payload.email_verified !== true &&
    payload.email_verified !== 'true'
  ) {
    throw new Error('Google account email is not verified');
  }

  return payload;
};

module.exports = { verifyGoogleIdToken };
