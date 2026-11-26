import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUTPUT_DIR = path.resolve(__dirname, '../../docs/screenshots');

async function verifyPhase3() {
  console.log('Starting Phase 3 End-to-End Live Browser Verification...');

  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // 1. Visit New Scan page
  console.log('Navigating to /app/new...');
  await page.goto('http://localhost:5173/app/new', { waitUntil: 'networkidle0', timeout: 20000 });
  await new Promise((r) => setTimeout(r, 1000));

  // 2. Trigger Sample Scan
  console.log('Triggering real sample scan for legacy_shop_py...');
  const buttons = await page.$$('button');
  let scanSampleBtn = null;
  for (const b of buttons) {
    const text = await page.evaluate((el) => el.innerText, b);
    if (text.includes('Scan Legacy Shop')) {
      scanSampleBtn = b;
      break;
    }
  }

  if (scanSampleBtn) {
    await scanSampleBtn.click();
    console.log('Clicked "Scan Legacy Shop". Polling live progress...');
    await new Promise((r) => setTimeout(r, 1500));

    // Capture scan progress screen
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase3_scan_progress.png') });
    console.log('Saved: phase3_scan_progress.png');

    // Wait for redirect to /app/runs/...
    await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 35000 }).catch(() => {
      console.log('Navigation wait timed out or completed via client router');
    });

    await new Promise((r) => setTimeout(r, 2000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase3_real_results.png') });
    console.log('Saved: phase3_real_results.png on current URL:', page.url());

    // 3. Switch to Visual Insights Tab
    console.log('Checking Visual Insights tab...');
    const tabs = await page.$$('button[role="tab"]');
    for (const t of tabs) {
      const text = await page.evaluate((el) => el.innerText, t);
      if (text.includes('Visual Insights')) {
        await t.click();
        await new Promise((r) => setTimeout(r, 1000));
        await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase3_visual_insights.png') });
        console.log('Saved: phase3_visual_insights.png');
        break;
      }
    }

    // 4. Switch to Top 5 Quick Wins Tab
    for (const t of tabs) {
      const text = await page.evaluate((el) => el.innerText, t);
      if (text.includes('Quick Wins')) {
        await t.click();
        await new Promise((r) => setTimeout(r, 800));
        await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase3_quick_wins.png') });
        console.log('Saved: phase3_quick_wins.png');
        break;
      }
    }
  }

  // 5. Test Quick Snippet Scan
  console.log('Testing Quick Snippet scan...');
  await page.goto('http://localhost:5173/app/new', { waitUntil: 'networkidle0', timeout: 15000 });
  await new Promise((r) => setTimeout(r, 800));

  const allTabs = await page.$$('button[role="tab"]');
  for (const t of allTabs) {
    const text = await page.evaluate((el) => el.innerText, t);
    if (text.includes('Snippet')) {
      await t.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }

  const analyzeBtn = await page.$('button[type="button"]');
  const btns = await page.$$('button');
  for (const b of btns) {
    const text = await page.evaluate((el) => el.innerText, b);
    if (text.includes('Analyze Snippet Instantly')) {
      await b.click();
      console.log('Clicked "Analyze Snippet Instantly"...');
      await new Promise((r) => setTimeout(r, 2000));
      await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase3_quick_snippet_results.png') });
      console.log('Saved: phase3_quick_snippet_results.png');
      break;
    }
  }

  // 6. Test Suggestion Review Page
  console.log('Testing Suggestion Review page...');
  await page.goto('http://localhost:5173/app/suggestions/find-1', { waitUntil: 'networkidle0', timeout: 15000 });
  await new Promise((r) => setTimeout(r, 1500));

  // Click Validate
  const reviewBtns = await page.$$('button');
  for (const b of reviewBtns) {
    const text = await page.evaluate((el) => el.innerText, b);
    if (text.includes('Run Sandboxed Validation')) {
      await b.click();
      await new Promise((r) => setTimeout(r, 1200));
      break;
    }
  }

  await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase3_diff_review.png') });
  console.log('Saved: phase3_diff_review.png');

  await browser.close();
  console.log('Phase 3 verification complete! All screenshots captured.');
}

verifyPhase3().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});

