/**
 * Biometrics & Device Screen Lock Utility
 * Leverages the Web Authentication API (WebAuthn / Passkeys)
 * Supports mobile Face Recognition (Face ID / Android Face Unlock),
 * Fingerprint (Touch ID / In-display sensor), and Device Lock Pattern / PIN.
 */

// Convert a string to an ArrayBuffer
function stringToBuffer(str) {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

// Convert ArrayBuffer to base64url string
function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// Convert base64url string to Uint8Array
function base64UrlToBuffer(base64url) {
  let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Check if the current browser and device support platform biometrics / screen lock
 */
export async function isBiometricsSupported() {
  try {
    if (!window.PublicKeyCredential) return false;
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
      return false;
    }
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch (e) {
    console.warn('Biometrics check error:', e);
    return false;
  }
}

/**
 * Prompt device biometric verification (Face Recognition, Fingerprint, or Device Pattern)
 * If no credential has been registered yet, this automatically registers a local platform credential
 * with userVerification='required', which immediately triggers the native Face/Pattern/Fingerprint prompt.
 */
export async function verifyDeviceBiometrics({ promptMessage = 'Verify Identity' } = {}) {
  if (!window.PublicKeyCredential) {
    throw new Error('Biometric authentication is not supported on this device/browser.');
  }

  const existingCredId = localStorage.getItem('classico_biometric_cred_id');

  // If a credential was already created, try getting assertion
  if (existingCredId) {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const credential = await navigator.credentials.get({
        publicKey: {
          challenge,
          timeout: 60000,
          rpId: window.location.hostname,
          allowCredentials: [
            {
              id: base64UrlToBuffer(existingCredId),
              type: 'public-key',
              transports: ['internal']
            }
          ],
          userVerification: 'required'
        }
      });

      if (credential) {
        return { success: true, method: 'existing_credential' };
      }
    } catch (err) {
      console.warn('Biometric get failed, attempting re-registration:', err);
      // Fall through to register step if get failed or expired
    }
  }

  // Register a new local credential (triggers native Face ID / Fingerprint / Pattern prompt)
  try {
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);
    const userId = stringToBuffer('santhoshthiruganasekaran@gmail.com');

    const newCredential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'Classico Secure Notes',
          id: window.location.hostname
        },
        user: {
          id: userId,
          name: 'santhoshthiruganasekaran@gmail.com',
          displayName: 'Santo'
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },  // ES256
          { alg: -257, type: 'public-key' } // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred'
        },
        timeout: 60000,
        attestation: 'none'
      }
    });

    if (newCredential && newCredential.rawId) {
      const credIdBase64 = bufferToBase64Url(newCredential.rawId);
      localStorage.setItem('classico_biometric_cred_id', credIdBase64);
      return { success: true, method: 'created_credential' };
    }

    throw new Error('Failed to verify identity with device biometrics.');
  } catch (err) {
    console.error('Device biometric verification error:', err);
    throw new Error(err.message || 'Biometric authentication cancelled or failed.');
  }
}
