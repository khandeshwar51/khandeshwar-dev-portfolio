/**
 * Live Production SEO & Security Header Monitor
 * Khandeshwar Suryavanshi — Portfolio & Local Service Hubs
 *
 * Probes live Netlify endpoints to verify HTTP 200 status, canonical tags,
 * XML sitemap availability, robots.txt rules, and CSP header integrity.
 */

const ALLOWED_ORIGIN = 'https://khandeshwar51.netlify.app';
const REQUEST_TIMEOUT_MS = 10000;

const TARGETS = [
  { path: '/', type: 'html', checkCsp: true },
  { path: '/services/ai-automation-mumbai/', type: 'html' },
  { path: '/services/web-development-mumbai/', type: 'html' },
  { path: '/locations/web-developer-andheri/', type: 'html' },
  { path: '/locations/web-developer-bkc/', type: 'html' },
  { path: '/sitemap.xml', type: 'xml' },
  { path: '/robots.txt', type: 'text' }
];

async function probeUrl(target) {
  const fullUrl = new URL(target.path, ALLOWED_ORIGIN);
  if (fullUrl.origin !== ALLOWED_ORIGIN) {
    throw new Error(`Blocked unexpected origin: ${fullUrl.origin}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(fullUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'KS-SEO-Monitor/1.0'
      }
    });

    const body = await res.text();
    const issues = [];

    if (res.status !== 200) {
      issues.push(`Expected HTTP 200, got ${res.status}`);
    }

    if (target.type === 'html') {
      if (!body.includes('G-GVJYSBV60H')) issues.push('Missing GA4 ID G-GVJYSBV60H');
      if (!body.includes('rel="canonical"')) issues.push('Missing canonical link');
    }

    if (target.type === 'xml') {
      if (!body.includes('<urlset') || !body.includes('khandeshwar51.netlify.app')) {
        issues.push('Invalid sitemap XML payload');
      }
    }

    if (target.type === 'text') {
      if (!body.toLowerCase().includes('sitemap:')) {
        issues.push('robots.txt missing Sitemap directive');
      }
    }

    if (target.checkCsp) {
      const csp = res.headers.get('content-security-policy') || '';
      if (!csp.includes('googletagmanager.com') || !csp.includes('google-analytics.com')) {
        issues.push('CSP missing Google Analytics whitelist');
      }
    }

    return {
      path: target.path,
      status: res.status,
      ok: issues.length === 0,
      issues
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runLiveCheck() {
  console.log('====================================================');
  console.log(`🌐 PROBING LIVE PRODUCTION SITE: ${ALLOWED_ORIGIN}`);
  console.log('====================================================\n');

  let allOk = true;

  for (const target of TARGETS) {
    try {
      const result = await probeUrl(target);
      if (result.ok) {
        console.log(`✅ [HTTP ${result.status}] ${result.path}`);
      } else {
        allOk = false;
        console.error(`❌ [HTTP ${result.status}] ${result.path} -> ${result.issues.join('; ')}`);
      }
    } catch (err) {
      allOk = false;
      console.error(`❌ [ERROR] ${target.path} -> ${err.message}`);
    }
  }

  console.log('\n====================================================');
  console.log(allOk ? '🟢 LIVE PRODUCTION CHECK: 100% HEALTHY' : '🔴 LIVE PRODUCTION CHECK: ISSUES DETECTED');
  console.log('====================================================\n');

  if (!allOk) {
    process.exitCode = 1;
  }
  return allOk;
}

if (require.main === module) {
  runLiveCheck();
}

module.exports = { runLiveCheck, TARGETS };
