/**
 * 复现脚本 v2：多场景点保存，捕获控制台错误。
 * 场景A：今日页 QuickAdd 建任务 → 点任务进编辑器 → 保存
 * 场景B：习惯页 → 新建习惯 → 保存
 */
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:8081';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu'],
});

async function newPage() {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[console.error] ${msg.text().slice(0, 400)}`);
  });
  return { page, errors };
}

const typeInto = async (page, text) => {
  const inputs = await page.$$('input, textarea');
  if (!inputs.length) return false;
  await inputs[0].click();
  await inputs[0].type(text);
  return true;
};

const clickText = async (page, label) =>
  page.evaluate((lbl) => {
    const els = Array.from(document.querySelectorAll('*'));
    const el = els.find((n) => n.children.length === 0 && n.textContent?.trim() === lbl);
    if (!el) return false;
    const clickable = el.closest('[role="button"], [role="link"], a') ?? el.parentElement ?? el;
    clickable.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return true;
  }, label);

// ---------- 场景 A：新建任务 → 编辑器 → 保存 ----------
{
  const { page, errors } = await newPage();
  try {
    console.log('== 场景A：QuickAdd 建任务 ==');
    await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 120000 });
    await page.waitForSelector('input', { timeout: 30000 });
    await sleep(2000);
    console.log('  输入任务名');
    await typeInto(page, '复现A任务');
    await page.keyboard.press('Enter');
    await sleep(2500);

    console.log('  点击任务行进入编辑器');
    const ok = await clickText(page, '复现A任务');
    console.log('  进入编辑器:', ok);
    await sleep(2500);

    console.log('  点击保存');
    await clickText(page, '保存');
    await sleep(3500);

    console.log('  错误数:', errors.length);
    if (errors.length) console.log(errors.join('\n'));
  } catch (e) {
    console.log('  [异常]', e.message);
  }
  await page.close();
}

// ---------- 场景 B：习惯编辑器保存 ----------
{
  const { page, errors } = await newPage();
  try {
    console.log('== 场景B：新建习惯 ==');
    await page.goto(BASE + '/habits', { waitUntil: 'networkidle2', timeout: 120000 });
    await sleep(3000);

    // 点右上角 + 按钮（Ionicons 图标是字体，找 font-family 含 Ionicons 的单字符元素）
    const opened = await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll('*'));
      const icon = all.find(
        (n) =>
          n.children.length === 0 &&
          n.textContent &&
          n.textContent.length === 1 &&
          (getComputedStyle(n).fontFamily || '').includes('Ionicons')
      );
      if (!icon) return false;
      let cur = icon;
      for (let i = 0; i < 8 && cur; i++) {
        if (cur.getAttribute && (cur.getAttribute('role') === 'button' || cur.getAttribute('role') === 'link')) {
          cur.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return true;
        }
        cur = cur.parentElement;
      }
      icon.parentElement?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    });
    console.log('  打开新建习惯:', opened);
    await sleep(2000);

    if (opened) {
      console.log('  输入习惯名');
      await typeInto(page, '复现习惯');
      await sleep(500);
      console.log('  点击保存');
      await clickText(page, '保存');
      await sleep(3500);
    }
    console.log('  错误数:', errors.length);
    if (errors.length) console.log(errors.join('\n'));
  } catch (e) {
    console.log('  [异常]', e.message);
  }
  await page.close();
}

await browser.close();
console.log('\n完成');
