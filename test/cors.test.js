const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  TRUSTED_ORIGINS,
  secureCorsMiddleware,
  simulateCrossOriginRequest,
  handleRequestWithReflectedOrigin,
} = require('../cors_server');

describe('cors credential leak allowlist', () => {
  it('blocks malicious origin from reading credentialed response', async () => {
    const result = await simulateCrossOriginRequest('https://evil-phishing.com');

    assert.equal(result.status, 'BLOCKED');
    assert.equal(result.data, null);
  });

  it('allows trusted origin to read credentialed response', async () => {
    const result = await simulateCrossOriginRequest('https://myapp.com');

    assert.equal(result.status, 'STOLEN');
    assert.equal(result.data.user, 'admin');
  });

  it('secureCorsMiddleware uses TRUSTED_ORIGINS allowlist', () => {
    const source = secureCorsMiddleware.toString();

    assert.equal(source.includes('TRUSTED_ORIGINS'), true);
    assert.equal(source.includes('includes'), true);
  });

  it('blocks untrusted origin even when subdomain looks similar', async () => {
    const result = await simulateCrossOriginRequest('https://evil-myapp.com');

    assert.equal(result.status, 'BLOCKED');
  });

  it('allows all configured trusted origins', async () => {
    for (const origin of TRUSTED_ORIGINS) {
      const result = await simulateCrossOriginRequest(origin);
      assert.equal(result.status, 'STOLEN', `Expected ${origin} to be allowed`);
    }
  });

  it('reflected origin middleware is exploitable by malicious site', async () => {
    const result = await simulateCrossOriginRequest(
      'https://evil-phishing.com',
      handleRequestWithReflectedOrigin,
    );

    assert.equal(result.status, 'STOLEN');
    assert.ok(result.data.credit_card);
  });
});
