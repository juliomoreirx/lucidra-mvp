import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '..', 'public');
const svgPath = path.join(publicDir, 'og-default.svg');
const pngPath = path.join(publicDir, 'og-default.png');

const svgContent = fs.readFileSync(svgPath, 'utf8');
const html = `<!doctype html><html><body style="margin:0;padding:0;width:1200px;height:630px;overflow:hidden;">${svgContent}</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.screenshot({ path: pngPath, type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
  const stat = fs.statSync(pngPath);
  console.log(`OG PNG gerado com sucesso: ${pngPath} (${(stat.size / 1024).toFixed(1)} KB, 1200x630)`);
} finally {
  await browser.close();
}
