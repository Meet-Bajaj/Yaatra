const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:3000';
const OUT = path.join(__dirname, 'screenshots');

const USERS = [
  { name: 'rider', phone: '9000000010', pass: 'user123' },
  { name: 'prodriver', phone: '9000000100', pass: 'user123' },
  { name: 'both', phone: '9000000300', pass: 'user123' },
  { name: 'admin', phone: '9000000001', pass: 'admin123' },
];

const PAGES = {
  rider: ['/dashboard', '/ride-now', '/plan-commute', '/rides', '/wallet', '/active-trip', '/notifications', '/profile', '/safety', '/schedules'],
  prodriver: ['/dashboard', '/ride-now', '/driver/online', '/driver/requests', '/driver/earnings', '/driver/vehicles', '/driver/offer-seat', '/driver/offers', '/driver/active', '/rides', '/notifications', '/profile'],
  both: ['/dashboard', '/ride-now', '/driver/online', '/driver/earnings', '/plan-commute', '/rides', '/wallet', '/notifications', '/profile'],
  admin: ['/dashboard', '/admin', '/admin/users', '/admin/verification', '/admin/disputes', '/notifications', '/profile'],
};

async function login(page, phone, pass) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2', timeout: 20000 });
  await new Promise(r => setTimeout(r, 800));

  // Click "Password" tab if present
  try {
    const tabs = await page.$$('button');
    for (const t of tabs) {
      const txt = await t.evaluate(el => el.textContent?.trim());
      if (txt === 'Password' || txt === 'Password Login') {
        await t.click();
        await new Promise(r => setTimeout(r, 400));
        break;
      }
    }
  } catch {}

  // Fill phone — first visible text/tel input inside the form card
  const phoneInput = await page.$('input[type="tel"]');
  if (phoneInput) {
    await phoneInput.click({ clickCount: 3 });
    await phoneInput.type(phone, { delay: 30 });
  }

  // Fill password
  const pwdInput = await page.$('input[type="password"]');
  if (pwdInput) {
    await pwdInput.click({ clickCount: 3 });
    await pwdInput.type(pass, { delay: 30 });
  }

  // Click submit
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const submit = btns.find(b => /log\s*in|sign\s*in|continue/i.test(b.textContent) && !b.disabled);
    if (submit) submit.click();
  });

  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 1500));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,900'],
    defaultViewport: { width: 1440, height: 900 },
  });

  for (const user of USERS) {
    console.log(`\n=== Logging in as ${user.name} (${user.phone}) ===`);
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    try {
      await login(page, user.phone, user.pass);

      const url = page.url();
      console.log(`  Landed on: ${url}`);
      if (url.includes('/login') || url.includes('/otp')) {
        console.log('  LOGIN FAILED - taking screenshot of login page');
        await page.screenshot({ path: path.join(OUT, `${user.name}-LOGIN-FAILED.png`), fullPage: true });
        await ctx.close();
        continue;
      }

      const routes = PAGES[user.name] || [];
      for (const route of routes) {
        try {
          await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle2', timeout: 15000 });
          await new Promise(r => setTimeout(r, 1200));
          const fname = route.replace(/\//g, '_').replace(/^_/, '') || 'root';
          await page.screenshot({ path: path.join(OUT, `${user.name}${fname}.png`), fullPage: true });
          console.log(`  ✓ ${route}`);
        } catch (e) {
          console.log(`  ✗ ${route}: ${e.message}`);
        }
      }
    } catch (e) {
      console.log(`  ERROR: ${e.message}`);
      try { await page.screenshot({ path: path.join(OUT, `${user.name}-ERROR.png`) }); } catch {}
    }
    await ctx.close();
  }

  await browser.close();
  console.log(`\nDone. Screenshots in ${OUT}`);
}

main().catch(e => { console.error(e); process.exit(1); });

