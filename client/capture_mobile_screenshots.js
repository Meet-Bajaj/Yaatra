const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:3000';
const API_BASE = 'http://localhost:5001';
const OUT_DIR = path.join(__dirname, 'screenshots_mobile');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

// Fetch auth token directly from NestJS backend
function apiLogin(phone, password) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({ phone, password });
    const req = http.request(
      `${API_BASE}/auth/login`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve(parsed);
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

async function capture() {
  console.log('Launching Chrome for mobile capture...');
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=450,900'],
  });

  const mobileViewport = {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  };

  const page = await browser.newPage();
  await page.setViewport(mobileViewport);
  await page.setUserAgent(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  );

  // 1. Capture Login Page (Mobile)
  console.log('1. Capturing Login interfaces...');
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2', timeout: 15000 });
  await new Promise((r) => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(OUT_DIR, 'mobile_login_default.png') });
  console.log('   ✓ mobile_login_default.png');

  // Switch to Password tab on login
  try {
    const buttons = await page.$$('button');
    for (const b of buttons) {
      const txt = await b.evaluate((el) => el.textContent?.trim());
      if (txt && txt.includes('Password')) {
        await b.click();
        await new Promise((r) => setTimeout(r, 400));
        break;
      }
    }
  } catch (e) {}

  // Fill Rider phone for login preview
  const phoneInput = await page.$('input[type="tel"]');
  if (phoneInput) {
    await phoneInput.click({ clickCount: 3 });
    await phoneInput.type('9000000010', { delay: 20 });
  }
  const pwdInput = await page.$('input[type="password"]');
  if (pwdInput) {
    await pwdInput.click({ clickCount: 3 });
    await pwdInput.type('user123', { delay: 20 });
  }
  await page.screenshot({ path: path.join(OUT_DIR, 'mobile_login_rider.png') });
  console.log('   ✓ mobile_login_rider.png');

  // Fill Driver phone
  if (phoneInput) {
    await phoneInput.click({ clickCount: 3 });
    await phoneInput.type('9000000100', { delay: 20 });
  }
  await page.screenshot({ path: path.join(OUT_DIR, 'mobile_login_driver.png') });
  console.log('   ✓ mobile_login_driver.png');

  // Fill Admin phone
  if (phoneInput) {
    await phoneInput.click({ clickCount: 3 });
    await phoneInput.type('9000000001', { delay: 20 });
  }
  if (pwdInput) {
    await pwdInput.click({ clickCount: 3 });
    await pwdInput.type('admin123', { delay: 20 });
  }
  await page.screenshot({ path: path.join(OUT_DIR, 'mobile_login_admin.png') });
  console.log('   ✓ mobile_login_admin.png');

  // 2. Authenticated Rider Screens
  console.log('\n2. Logging in as Anita Desai (Rider)...');
  const riderAuth = await apiLogin('+919000000020', 'user123');
  console.log('   Rider auth token acquired.');

  await page.evaluate((auth) => {
    localStorage.setItem(
      'yaatra-auth',
      JSON.stringify({
        state: {
          user: auth.user,
          token: auth.access_token,
          onboardingComplete: true,
          _hasHydrated: true,
        },
      })
    );
  }, riderAuth);

  const riderRoutes = [
    { url: '/dashboard', file: 'mobile_rider_dashboard.png' },
    { url: '/ride-now', file: 'mobile_rider_ridenow.png' },
    { url: '/plan-commute', file: 'mobile_rider_plan_commute.png' },
    { url: '/active-trip', file: 'mobile_rider_active_trip.png' },
    { url: '/wallet', file: 'mobile_rider_wallet.png' },
    { url: '/safety', file: 'mobile_rider_safety.png' },
    { url: '/rides', file: 'mobile_rider_rides.png' },
    { url: '/schedules', file: 'mobile_rider_schedules.png' },
    { url: '/profile', file: 'mobile_rider_profile.png' },
  ];

  for (const r of riderRoutes) {
    try {
      await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle2', timeout: 15000 });
      await new Promise((res) => setTimeout(res, 1200));
      await page.screenshot({ path: path.join(OUT_DIR, r.file) });
      console.log(`   ✓ ${r.file}`);
    } catch (e) {
      console.log(`   ✗ ${r.file}: ${e.message}`);
    }
  }

  // 3. Authenticated Driver Screens
  console.log('\n3. Logging in as Suresh Kumar (Driver)...');
  const driverAuth = await apiLogin('+919000000100', 'user123');
  await page.evaluate((auth) => {
    localStorage.setItem(
      'yaatra-auth',
      JSON.stringify({
        state: {
          user: auth.user,
          token: auth.access_token,
          onboardingComplete: true,
          _hasHydrated: true,
        },
      })
    );
  }, driverAuth);

  const driverRoutes = [
    { url: '/driver/online', file: 'mobile_driver_online.png' },
    { url: '/driver/earnings', file: 'mobile_driver_earnings.png' },
    { url: '/driver/requests', file: 'mobile_driver_requests.png' },
    { url: '/driver/vehicles', file: 'mobile_driver_vehicles.png' },
    { url: '/driver/offer-seat', file: 'mobile_driver_offer_seat.png' },
    { url: '/driver/offers', file: 'mobile_driver_offers.png' },
    { url: '/driver/active', file: 'mobile_driver_active.png' },
  ];

  for (const r of driverRoutes) {
    try {
      await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle2', timeout: 15000 });
      await new Promise((res) => setTimeout(res, 1200));
      await page.screenshot({ path: path.join(OUT_DIR, r.file) });
      console.log(`   ✓ ${r.file}`);
    } catch (e) {
      console.log(`   ✗ ${r.file}: ${e.message}`);
    }
  }

  // 4. Authenticated Admin Screens
  console.log('\n4. Logging in as Admin User...');
  const adminAuth = await apiLogin('+919000000001', 'admin123');
  await page.evaluate((auth) => {
    localStorage.setItem(
      'yaatra-auth',
      JSON.stringify({
        state: {
          user: auth.user,
          token: auth.access_token,
          onboardingComplete: true,
          _hasHydrated: true,
        },
      })
    );
  }, adminAuth);

  const adminRoutes = [
    { url: '/admin', file: 'mobile_admin_dashboard.png' },
    { url: '/admin/users', file: 'mobile_admin_users.png' },
    { url: '/admin/verification', file: 'mobile_admin_verification.png' },
    { url: '/admin/disputes', file: 'mobile_admin_disputes.png' },
  ];

  for (const r of adminRoutes) {
    try {
      await page.goto(`${BASE}${r.url}`, { waitUntil: 'networkidle2', timeout: 15000 });
      await new Promise((res) => setTimeout(res, 1200));
      await page.screenshot({ path: path.join(OUT_DIR, r.file) });
      console.log(`   ✓ ${r.file}`);
    } catch (e) {
      console.log(`   ✗ ${r.file}: ${e.message}`);
    }
  }

  await browser.close();
  console.log('\nMobile capture completed successfully! All files in', OUT_DIR);
}

capture().catch((err) => {
  console.error('Capture failed:', err);
  process.exit(1);
});
