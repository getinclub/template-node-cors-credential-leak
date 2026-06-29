/**
 * CORS Credential Leak — strict origin allowlist for credentialed requests.
 *
 * Fix secureCorsMiddleware() in this file.
 */

// ── Trusted origins (DO NOT MODIFY) ───────────────────────────────────────────

const TRUSTED_ORIGINS = [
  'https://myapp.com',
  'https://admin.myapp.com',
  'https://staging.myapp.com',
];

// ── Simulated browser & server (DO NOT MODIFY) ────────────────────────────────

class MaliciousWebsite {
  constructor(url, handleRequest) {
    this.url = url;
    this.handleRequest = handleRequest;
    this.victimCookies = { session_id: 'super_secret_session_123' };
  }

  async stealData() {
    const response = await this.handleRequest('/api/me', {
      headers: {
        Origin: this.url,
        Cookie: `session_id=${this.victimCookies.session_id}`,
      },
    });

    const allowedOrigin = response.headers['access-control-allow-origin'];
    const allowedCredentials = response.headers['access-control-allow-credentials'];

    if (allowedOrigin === this.url && allowedCredentials === 'true') {
      return {
        status: 'STOLEN',
        data: response.body,
        message: `Browser allowed ${this.url} to read the response because the server reflected the Origin.`,
      };
    }

    return {
      status: 'BLOCKED',
      data: null,
      message: `Browser blocked ${this.url} from reading the response. CORS policy enforced.`,
    };
  }
}

function createApiHandler(corsMiddleware) {
  return async function handleRequest(endpoint, req) {
    const corsHeaders = await corsMiddleware(req);
    const cookies = req.headers.Cookie || '';

    let response;

    if (endpoint === '/api/me') {
      if (cookies.includes('super_secret_session_123')) {
        response = {
          status: 200,
          body: {
            user: 'admin',
            ssn: '123-45-6789',
            credit_card: '4111-1111-1111-1111',
            message: 'Sensitive user data!',
          },
        };
      } else {
        response = { status: 401, body: { error: 'Unauthorized' } };
      }
    } else {
      response = { status: 404, body: {} };
    }

    response.headers = { ...corsHeaders };

    if (!corsHeaders['access-control-allow-origin']) {
      delete response.headers['access-control-allow-origin'];
      delete response.headers['access-control-allow-credentials'];
    }

    return response;
  };
}

async function reflectOriginCorsMiddleware(req) {
  const origin = req.headers.Origin;

  return {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
  };
}

// ── YOUR FIX ──────────────────────────────────────────────────────────────────

/**
 * Returns CORS headers for the response.
 *
 * 🚨 BUG: Reflects any Origin header — allows evil sites with credentials.
 */
async function secureCorsMiddleware(req) {
  const origin = req.headers.Origin;

  // TODO: Validate origin against TRUSTED_ORIGINS allowlist

  return {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
  };
}

const handleRequest = createApiHandler(secureCorsMiddleware);
const handleRequestWithReflectedOrigin = createApiHandler(reflectOriginCorsMiddleware);

async function simulateCrossOriginRequest(origin, requestHandler = handleRequest) {
  const site = new MaliciousWebsite(origin, requestHandler);
  return site.stealData();
}

module.exports = {
  TRUSTED_ORIGINS,
  MaliciousWebsite,
  createApiHandler,
  reflectOriginCorsMiddleware,
  secureCorsMiddleware,
  handleRequest,
  handleRequestWithReflectedOrigin,
  simulateCrossOriginRequest,
};
