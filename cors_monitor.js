const {
  secureCorsMiddleware,
  simulateCrossOriginRequest,
  handleRequestWithReflectedOrigin,
} = require('./cors_server');

async function runCorsMonitor() {
  const lines = [
    '🔍 CORS Credential Leak Monitor',
    '',
    '🔴 ORIGIN REFLECTION (any site trusted with credentials):',
  ];

  const broken = await simulateCrossOriginRequest(
    'https://evil-phishing.com',
    handleRequestWithReflectedOrigin,
  );

  lines.push('   Origin: https://evil-phishing.com');
  lines.push(`   Status: ${broken.status}`);
  lines.push(`   Message: ${broken.message}`);

  if (broken.status === 'STOLEN') {
    lines.push(`   Stolen: ${JSON.stringify(broken.data)}`);
    lines.push('   ❌ CORS MISCONFIGURATION — server reflected malicious Origin');
  }

  lines.push('');
  lines.push('🟢 STRICT ALLOWLIST (TRUSTED_ORIGINS only):');

  const usesAllowlist = secureCorsMiddleware.toString().includes('TRUSTED_ORIGINS')
    && secureCorsMiddleware.toString().includes('includes');

  if (!usesAllowlist) {
    lines.push('   ❌ Fix secureCorsMiddleware() in cors_server.js');
    return lines.join('\n');
  }

  const malicious = await simulateCrossOriginRequest('https://evil-phishing.com');
  const trusted = await simulateCrossOriginRequest('https://myapp.com');

  lines.push(`   evil-phishing.com → ${malicious.status}`);
  lines.push(`   myapp.com → ${trusted.status}`);

  if (malicious.status === 'BLOCKED' && trusted.status === 'STOLEN') {
    lines.push('');
    lines.push('✅ CORS SECURED:');
    lines.push('   Malicious origins blocked · trusted origins allowed');
    lines.push('   Never reflect Origin with Access-Control-Allow-Credentials: true');
  } else {
    lines.push('');
    lines.push('❌ ALLOWLIST FAILED — use TRUSTED_ORIGINS.includes(origin)');
  }

  return lines.join('\n');
}

if (require.main === module) {
  runCorsMonitor().then((report) => {
    console.log(report);
  });
}

module.exports = { runCorsMonitor };
