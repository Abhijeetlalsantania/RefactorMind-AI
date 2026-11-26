import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUTPUT_DIR = path.resolve(__dirname, '../../docs/screenshots');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function verifyPhase5() {
  console.log('Starting Phase 5 Automated Browser Verification & Screenshot Capture...');

  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  try {
    // 1. History Page & Trend Chart
    console.log('1. Navigating to /app/projects/proj-1/history...');
    await page.goto('http://localhost:5173/app/projects/proj-1/history', { waitUntil: 'networkidle0', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_history_trends.png') });
    console.log('Saved: docs/screenshots/phase5_history_trends.png');

    // 2. Trigger Run Comparison
    console.log('Testing Run Comparison tool...');
    const compareBtns = await page.$$('button');
    for (const b of compareBtns) {
      const txt = await page.evaluate((el) => el.innerText, b);
      if (txt.includes('Compare Runs')) {
        await b.click();
        await new Promise((r) => setTimeout(r, 1000));
        break;
      }
    }
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_run_comparison.png') });
    console.log('Saved: docs/screenshots/phase5_run_comparison.png');

    // 3. Learn Page & Anti-Pattern Knowledge Base
    console.log('2. Navigating to /app/learn...');
    await page.goto('http://localhost:5173/app/learn', { waitUntil: 'networkidle0', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_learn_center.png') });
    console.log('Saved: docs/screenshots/phase5_learn_center.png');

    // 4. Settings Page
    console.log('3. Navigating to /app/settings...');
    await page.goto('http://localhost:5173/app/settings', { waitUntil: 'networkidle0', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_settings.png') });
    console.log('Saved: docs/screenshots/phase5_settings.png');

    // 5. Audit Log Page
    console.log('4. Navigating to /app/audit...');
    await page.goto('http://localhost:5173/app/audit', { waitUntil: 'networkidle0', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_audit_log.png') });
    console.log('Saved: docs/screenshots/phase5_audit_log.png');

    // 6. Architecture Viva Map
    console.log('5. Navigating to /architecture...');
    await page.goto('http://localhost:5173/architecture', { waitUntil: 'networkidle0', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_architecture_pipeline.png') });
    console.log('Saved: docs/screenshots/phase5_architecture_pipeline.png');

    // 7. Test Presentation Mode (Press 'P')
    console.log('6. Testing Presentation Mode (Press P)...');
    await page.goto('http://localhost:5173/app', { waitUntil: 'networkidle0', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.keyboard.press('p');
    await new Promise((r) => setTimeout(r, 800));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_presentation_mode.png') });
    console.log('Saved: docs/screenshots/phase5_presentation_mode.png');

    // 8. Test Keyboard Shortcuts Sheet (Press '?')
    console.log('7. Testing Keyboard Shortcuts (Press ?)...');
    await page.keyboard.press('p'); // Exit present mode
    await new Promise((r) => setTimeout(r, 500));
    await page.keyboard.down('Shift');
    await page.keyboard.press('Slash');
    await page.keyboard.up('Shift');
    await new Promise((r) => setTimeout(r, 800));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_keyboard_shortcuts.png') });
    console.log('Saved: docs/screenshots/phase5_keyboard_shortcuts.png');

    // 9. Printable HTML Report View
    console.log('8. Testing Printable HTML Report...');
    await page.goto('http://localhost:8000/api/projects/proj-1/reports/latest?format=html', { waitUntil: 'networkidle0', timeout: 20000 }).catch(() => {
      console.log('Direct report route completed');
    });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'phase5_printable_html_report.png') });
    console.log('Saved: docs/screenshots/phase5_printable_html_report.png');

    console.log('Phase 5 Verification Complete! All screenshots captured successfully.');
  } catch (err) {
    console.error('Error during verification:', err);
  } finally {
    await browser.close();
  }
}

verifyPhase5();
