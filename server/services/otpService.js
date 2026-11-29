/**
 * Service module for Express communication with the Go TOTP OTP service
 * React never calls the Go service directly; Express mediates all OTP actions.
 */

const getOtpServiceUrl = () => {
  return (process.env.OTP_SERVICE_URL || 'http://localhost:8081').replace(/\/+$/, '');
};

const getOtpServiceToken = () => {
  return process.env.OTP_SERVICE_TOKEN || '';
};

/**
 * Helper to build standard headers including service authentication token
 */
const getHeaders = () => {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const token = getOtpServiceToken();
  if (token) {
    headers['X-Service-Token'] = token;
  }
  return headers;
};

/**
 * Check health of the Go OTP service
 * @returns {Promise<{ ok: boolean, status: string, service?: string }>}
 */
async function checkHealth() {
  const url = `${getOtpServiceUrl()}/health`;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(url, {
      method: 'GET',
      headers: getHeaders(),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return { ok: false, status: `HTTP ${res.status}` };
    }

    const data = await res.json().catch(() => ({}));
    return { ok: true, status: 'ok', service: data.service || 'sukham-otp-service' };
  } catch (error) {
    return { ok: false, status: error.name === 'AbortError' ? 'timeout' : error.message };
  }
}

/**
 * Request Go OTP service to generate a new TOTP secret and QR code
 * @param {Object} params
 * @param {string} params.accountName - User email or account identifier
 * @param {string} [params.issuer] - Organization name (defaults to 'Sukham')
 * @returns {Promise<{ secret: string, url: string, qrCodeDataUri: string, issuer: string, accountName: string }>}
 */
async function generateSetup({ accountName, issuer = 'Sukham' }) {
  const url = `${getOtpServiceUrl()}/setup`;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        account_name: accountName,
        issuer,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const msg = data.error || `Go OTP service returned status ${res.status}`;
      throw new Error(msg);
    }

    return {
      secret: data.secret,
      url: data.url,
      qrCodeDataUri: data.qr_code_data_uri,
      issuer: data.issuer || issuer,
      accountName: data.account_name || accountName,
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Connection to Go OTP service timed out. Please try again.');
    }
    if (error.code === 'ECONNREFUSED' || error.message.includes('fetch failed')) {
      throw new Error(`Go OTP service is unreachable at ${getOtpServiceUrl()}. Please verify the service is running and OTP_SERVICE_URL is set.`);
    }
    throw error;
  }
}

/**
 * Request Go OTP service to verify a submitted TOTP passcode against a secret
 * @param {Object} params
 * @param {string} params.secret - Plaintext Base32 TOTP secret
 * @param {string} params.code - 6-digit passcode submitted by user
 * @returns {Promise<{ valid: boolean }>}
 */
async function verifyOTP({ secret, code }) {
  const url = `${getOtpServiceUrl()}/verify`;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        secret,
        code: (code || '').trim(),
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const msg = data.error || `Go OTP service returned status ${res.status}`;
      throw new Error(msg);
    }

    return {
      valid: Boolean(data.valid),
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Connection to Go OTP service timed out during verification.');
    }
    if (error.code === 'ECONNREFUSED' || error.message.includes('fetch failed')) {
      throw new Error(`Go OTP service is unreachable at ${getOtpServiceUrl()}. Please verify the service is running and OTP_SERVICE_URL is set.`);
    }
    throw error;
  }
}

module.exports = {
  checkHealth,
  generateSetup,
  verifyOTP,
  getOtpServiceUrl,
};
