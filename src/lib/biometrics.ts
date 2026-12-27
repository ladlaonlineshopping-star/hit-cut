const USER_BIO_ENABLED_KEY = 'hitcut_bio_user_enabled_v1';
const USER_BIO_CRED_KEY = 'hitcut_bio_user_cred_v1';

function toBase64Url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

function randomChallenge(): Uint8Array {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return arr;
}

export function isBiometricSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials?.create) &&
    Boolean(navigator.credentials?.get)
  );
}

export function getUserBiometricEnabled(): boolean {
  try {
    return localStorage.getItem(USER_BIO_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setUserBiometricEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(USER_BIO_ENABLED_KEY, enabled ? 'true' : 'false');
    if (!enabled) {
      localStorage.removeItem(USER_BIO_CRED_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getSavedUserCredentialId(): string | null {
  try {
    return localStorage.getItem(USER_BIO_CRED_KEY);
  } catch {
    return null;
  }
}

export async function enrollBiometric(userLabel: string, scope: 'user' | 'admin'): Promise<string> {
  if (!isBiometricSupported()) {
    throw new Error('Is device/browser me Fingerprint support available nahi hai.');
  }
  const userIdBytes = new TextEncoder().encode(`${scope}:${userLabel}`);
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: randomChallenge() as BufferSource,
      rp: {
        name: 'HIT CUT',
        id: window.location.hostname,
      },
      user: {
        id: userIdBytes as BufferSource,
        name: userLabel,
        displayName: userLabel,
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;

  if (!cred) {
    throw new Error('Fingerprint setup cancel ho gaya.');
  }
  const credId = toBase64Url(cred.rawId);
  if (scope === 'user') {
    localStorage.setItem(USER_BIO_CRED_KEY, credId);
    localStorage.setItem(USER_BIO_ENABLED_KEY, 'true');
  }
  return credId;
}

export async function verifyBiometric(expectedCredId?: string | null): Promise<string> {
  if (!isBiometricSupported()) {
    throw new Error('Is device/browser me Fingerprint support available nahi hai.');
  }
  const allowCredentials: PublicKeyCredentialDescriptor[] | undefined = expectedCredId
    ? [
        {
          type: 'public-key',
          id: fromBase64Url(expectedCredId) as BufferSource,
        },
      ]
    : undefined;

  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: randomChallenge() as BufferSource,
      rpId: window.location.hostname,
      userVerification: 'required',
      allowCredentials,
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;

  if (!assertion) {
    throw new Error('Fingerprint verify cancel ho gaya.');
  }
  return toBase64Url(assertion.rawId);
}
