/**
 * End-to-end smoke test for the Prompt Composer extension.
 *
 * Loads dist/ as an unpacked extension in a real Chromium instance, serves
 * test/fixture.html over HTTP (content scripts do not run on file:// pages)
 * and exercises the whole feature set:
 *
 *   1. suggestions box appears and inserts a function (plain textarea)
 *   2. insertion reaches React-style controlled inputs (value tracker)
 *   3. execute-prompt (Alt+P) expands template calls
 *   4. use-input-text (Alt+O) quotes the selection (plain + React-style)
 *   5. contenteditable: suggestion insertion without duplicated prefix
 *   6. contenteditable: execute-prompt expansion
 *   7. no console errors along the way
 *
 * Run:  npm run test:e2e        (requires: npm run build first)
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright-core');

const PORT = 8931;
const PAGE_URL = `http://127.0.0.1:${PORT}/test/fixture.html`;
const EXTENSION_PATH = path.resolve(__dirname, '..', 'dist');
const SCREENSHOT_DIR = process.env.PC_SCREENSHOT_DIR || os.tmpdir();

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function startServer() {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'ignore',
  });
  return server;
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(PAGE_URL);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Fixture server did not start on port ${PORT}`);
}

function waitForServiceWorker(ctx, timeoutMs) {
  return new Promise((resolve) => {
    const existing = ctx.serviceWorkers();
    if (existing.length) return resolve(existing[0]);
    const onWorker = (worker) => {
      clearTimeout(timer);
      resolve(worker);
    };
    const timer = setTimeout(() => {
      ctx.off('serviceworker', onWorker);
      resolve(null);
    }, timeoutMs);
    ctx.on('serviceworker', onWorker);
  });
}

async function launch() {
  // chrome-headless-shell has no extension support, so the headless attempt
  // uses the full Chromium build ("channel: chromium", new headless mode).
  const attempts = [
    { mode: 'headless', headless: true, channel: 'chromium' },
    { mode: 'headed', headless: false, channel: undefined },
  ];
  let lastError = null;
  for (const attempt of attempts) {
    // A fresh profile per attempt: a failed launch leaves the old one locked.
    const userDataDir = fs.mkdtempSync(path.join('/tmp/opencode', 'pc-ext-profile-'));
    const args = [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
    ];
    let ctx = null;
    try {
      ctx = await chromium.launchPersistentContext(userDataDir, {
        headless: attempt.headless,
        ...(attempt.channel ? { channel: attempt.channel } : {}),
        args,
      });
      const sw = await waitForServiceWorker(ctx, 20000);
      if (sw) return { ctx, sw, mode: attempt.mode };
      lastError = new Error(`${attempt.mode}: service worker never started`);
      await ctx.close().catch(() => {});
    } catch (error) {
      lastError = error;
      console.log(`(${attempt.mode} launch failed: ${String(error.message).split('\n')[0]})`);
      if (ctx) await ctx.close().catch(() => {});
    }
  }
  throw lastError ?? new Error('could not launch Chromium with the extension');
}

/** Fires a command action in the background, the same way the keyboard commands do. */
async function sendAction(sw, action) {
  await sw.evaluate(async (a) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id == null) throw new Error('no active tab');
    try {
      await chrome.tabs.sendMessage(tab.id, { action: a });
    } catch {
      // The content script does its async work without answering; that is fine.
    }
  }, action);
}

async function main() {
  if (!fs.existsSync(path.join(EXTENSION_PATH, 'content.js'))) {
    throw new Error('dist/ is not built — run `npm run build` first.');
  }

  const server = startServer();
  let ctx;
  try {
    await waitForServer();
    const launched = await launch();
    ctx = launched.ctx;
    const { sw } = launched;
    console.log(`Extension loaded (${launched.mode} mode), service worker: ${sw.url()}`);

    // Commands registered by the manifest.
    const commands = await sw.evaluate(() => chrome.commands.getAll());
    const commandIds = commands.map((c) => c.name);
    check('manifest: comandos registrados',
      commandIds.includes('execute-prompt') && commandIds.includes('use-input-text'),
      commandIds.join(', '));

    // Context menus rebuilt by the service worker on wake.
    const menuInfo = await sw.evaluate(async () => {
      if (typeof chrome.contextMenus.getAll !== 'function') return null;
      const items = await chrome.contextMenus.getAll();
      return items.map((item) => String(item.id));
    });
    if (menuInfo === null) {
      check('menús contextuales: getAll no expuesto (se omite)', true);
    } else {
      check('menús contextuales creados',
        menuInfo.includes('pc-quote') && menuInfo.some((id) => id.startsWith('pc-fn:')),
        menuInfo.join(', '));
    }

    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (req) => {
      const url = req.url();
      if (!url.includes('favicon')) {
        consoleErrors.push(`requestfailed: ${url} (${req.failure()?.errorText})`);
      }
    });
    page.on('response', (res) => {
      if (res.status() === 404 && !res.url().includes('favicon')) {
        consoleErrors.push(`404: ${res.url()}`);
      }
    });
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      // Resource loads are already covered (with URLs) by the handlers above.
      if (text.includes('favicon') || text.includes('Failed to load resource')) return;
      consoleErrors.push(`console: ${text} @ ${msg.location()?.url || '?'}`);
    });

    await page.goto(PAGE_URL);
    // The manifest content script injects a style element on load. The very
    // first navigation can race extension installation — reload once.
    try {
      await page.waitForSelector('#pc-command-styles', { state: 'attached', timeout: 5000 });
    } catch {
      await page.reload();
      await page.waitForSelector('#pc-command-styles', { state: 'attached', timeout: 10000 });
    }
    check('content script inyectado por el manifest', true);

    // --- toolbar popup (one-click insertion, field research N1) --------
    const popupFiles = ['popup.html', 'popup.css', 'popup.js'].every((file) =>
      fs.existsSync(path.join(EXTENSION_PATH, file)));
    check('popup de toolbar empaquetado', popupFiles);
    const distManifest = JSON.parse(fs.readFileSync(path.join(EXTENSION_PATH, 'manifest.json'), 'utf8'));
    check('manifest: action con popup + permiso contextMenus',
      distManifest.action?.default_popup === 'popup.html' &&
      (distManifest.permissions || []).includes('contextMenus'),
      `popup=${distManifest.action?.default_popup} perms=${(distManifest.permissions || []).join(',')}`);

    const extId = new URL(sw.url()).host;
    const popupPage = await ctx.newPage();
    await popupPage.goto(`chrome-extension://${extId}/popup.html`);
    await popupPage.waitForSelector('.row', { timeout: 5000 });
    const rowCount = await popupPage.locator('.row').count();
    check('popup lista funciones', rowCount > 0, `${rowCount} funciones`);
    await popupPage.fill('#search', 'withRole');
    const filtered = await popupPage.locator('.row').count();
    const firstName = await popupPage.locator('.row .name').first().innerText();
    check('popup filtra la búsqueda', filtered >= 1 && firstName.includes('withRole'),
      `${filtered} resultados, primero=${firstName}`);
    await popupPage.close();

    const optionsPage = await ctx.newPage();
    await optionsPage.goto(`chrome-extension://${extId}/options.html`);
    const practice = optionsPage.locator('#practiceInput');
    const optionsContextActive = await sw.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const contexts = await chrome.runtime.getContexts({
        contextTypes: ['TAB'],
        documentUrls: [chrome.runtime.getURL('options.html')],
      });
      return contexts.some((context) => context.tabId === tab?.id);
    });
    check('atajos globales detectan la página de opciones activa', optionsContextActive);

    await practice.fill('$$withRole(a helpful expert)');
    await practice.focus();
    await optionsPage.keyboard.press('Alt+P');
    await optionsPage.waitForFunction(
      () => document.querySelector('#practiceInput')?.value === 'Actúa como a helpful expert.',
    );
    check('práctica ejecuta Alt+P con el motor real',
      await practice.inputValue() === 'Actúa como a helpful expert.');
    await practice.fill('$$withRole(routed command)');
    await sw.evaluate(() =>
      chrome.runtime.sendMessage({ action: 'practice-command', command: 'execute-prompt' })
    );
    await optionsPage.waitForFunction(
      () => document.querySelector('#practiceInput')?.value === 'Actúa como routed command.',
    );
    check('la página de práctica recibe comandos globales',
      await practice.inputValue() === 'Actúa como routed command.');
    check('práctica no ofrece un botón Execute',
      await optionsPage.locator('#practiceRunBtn').count() === 0);

    await practice.fill('$$withRole(a helpful expert)');
    await practice.evaluate((input) => {
      const start = input.value.indexOf('(') + 1;
      input.setSelectionRange(start, input.value.lastIndexOf(')'));
    });
    await optionsPage.keyboard.press('Alt+O');
    check('práctica convierte la selección con Alt+O',
      await practice.inputValue() === "$$withRole('a helpful expert')",
      await practice.inputValue());

    await practice.fill('$$withRole(');
    await optionsPage.waitForSelector('#pcv2-param-hint', { state: 'visible' });
    const hintCoversField = await optionsPage.evaluate(() => {
      const field = document.querySelector('#practiceInput').getBoundingClientRect();
      const hint = document.querySelector('#pcv2-param-hint').getBoundingClientRect();
      return hint.top < field.bottom && hint.bottom > field.top;
    });
    check('ayuda de parámetros no tapa el campo de práctica', !hintCoversField);

    await practice.fill('$$withR');
    await practice.focus();
    await optionsPage.keyboard.press('Control+Space');
    await optionsPage.waitForSelector('#pcv2-suggestions .pc-command-item', { state: 'visible' });
    await optionsPage.keyboard.press('Enter');
    await optionsPage.waitForSelector('.pc-parameter-form');
    await optionsPage.locator('.pc-parameter-form [data-param="0"]').fill('real helper');
    await optionsPage.locator('.pc-parameter-form button[type="submit"]').click();
    check('práctica usa sugerencias y formulario de parámetros',
      await practice.inputValue() === "$$withRole('real helper')",
      await practice.inputValue());
    await optionsPage.keyboard.press('Alt+P');
    await optionsPage.waitForFunction(
      () => document.querySelector('#practiceInput')?.value === 'Actúa como real helper.',
    );
    await optionsPage.close();

    // insert-function: the message the popup and the context menus send.
    await page.click('#plain');
    await sw.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || tab.id == null) return;
      try {
        await chrome.tabs.sendMessage(tab.id, { action: 'insert-function', name: 'withRole' });
      } catch {
        // A listener that never answers is fine; the insertion already ran.
      }
    });
    await page.waitForSelector('.pc-parameter-form', { timeout: 3000 });
    await page.locator('.pc-parameter-form [data-param="0"]').fill('an expert');
    await page.locator('.pc-parameter-form button[type="submit"]').click();
    const viaMessage = await page.inputValue('#plain');
    check('mensaje insert-function inserta en el campo activo',
      viaMessage === "$$withRole('an expert')", JSON.stringify(viaMessage));
    await page.fill('#plain', '');

    // --- 1. suggestions in a plain textarea -----------------------------
    await page.click('#plain');
    await page.keyboard.type('$$withRole', { delay: 25 });
    await page.waitForSelector('#pcv2-suggestions .pc-command-item', { state: 'visible', timeout: 5000 });
    const itemText = await page.locator('#pcv2-suggestions .pc-command-item').first().innerText();
    check('sugerencias visibles', itemText.includes('withRole'), itemText.split('\n')[0]);
    await page.keyboard.press('Enter');
    await page.waitForSelector('.pc-parameter-form');
    await page.locator('.pc-parameter-form [data-param="0"]').fill('un experto');
    await page.locator('.pc-parameter-form button[type="submit"]').click();
    const plainValue = await page.inputValue('#plain');
    check('formulario inserta argumentos en $$withRole()', plainValue === "$$withRole('un experto')", JSON.stringify(plainValue));
    const caret = await page.$eval('#plain', (el) => el.selectionStart);
    check('cursor dentro de los paréntesis', caret === plainValue.length - 1, `caret=${caret}`);

    // --- 2. insertion reaches a React-style controlled input ------------
    await page.click('#reactish');
    await page.keyboard.type('$$withTone', { delay: 25 });
    await page.waitForSelector('#pcv2-suggestions .pc-command-item', { state: 'visible', timeout: 5000 });
    await page.keyboard.press('Enter');
    await page.waitForSelector('.pc-parameter-form');
    await page.locator('.pc-parameter-form [data-param="0"]').fill('amigable');
    await page.locator('.pc-parameter-form button[type="submit"]').click();
    const reactState = await page.evaluate(() => window.__getReactState());
    check('input controlado (React) recibe la función con parámetros',
      reactState === "$$withTone('amigable')", JSON.stringify(reactState));

    // --- 3. execute-prompt expands templates ----------------------------
    await page.fill('#plain', `$$withRole('un experto') $$withTask('resumir esto')`);
    await page.click('#plain');
    await sendAction(sw, 'execute-prompt');
    await page.waitForFunction(
      () => {
        const v = document.getElementById('plain').value;
        return v.includes('Actúa como un experto.') && v.includes('Tu tarea principal es resumir esto.');
      },
      undefined,
      { timeout: 5000 },
    ).catch(() => {});
    const expanded = await page.inputValue('#plain');
    check('execute-prompt expande las plantillas',
      expanded.includes('Actúa como un experto.') && expanded.includes('Tu tarea principal es resumir esto.'),
      JSON.stringify(expanded));

    // --- 4a. use-input-text quotes the selection (plain) ---------------
    await page.evaluate(() => {
      const el = document.getElementById('plain');
      el.focus();
      el.value = "it's a test";
      el.setSelectionRange(0, el.value.length);
    });
    await page.keyboard.press('Alt+O');
    await page.waitForFunction(
      (expected) => document.getElementById('plain').value === expected,
      "'it\\'s a test'",
      { timeout: 5000 },
    ).catch(() => {});
    const quoted = await page.inputValue('#plain');
    check('use-input-text cita la selección con escapes', quoted === "'it\\'s a test'", JSON.stringify(quoted));

    // --- 4b. use-input-text reaches a React-style controlled input ------
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      const el = document.getElementById('reactish');
      el.focus();
      el.value = "it's react";
      el.setSelectionRange(0, el.value.length);
    });
    await page.keyboard.press('Alt+O');
    await page.waitForFunction(
      (expected) => window.__getReactState() === expected,
      "'it\\'s react'",
      { timeout: 5000 },
    ).catch(() => {});
    const reactQuoted = await page.evaluate(() => window.__getReactState());
    check('use-input-text llega al input controlado (React)',
      reactQuoted === "'it\\'s react'", JSON.stringify(reactQuoted));

    // --- 5. contenteditable: no duplicated prefix -----------------------
    await page.click('#editor');
    await page.keyboard.type('$$withRole', { delay: 25 });
    await page.waitForSelector('#pcv2-suggestions .pc-command-item', { state: 'visible', timeout: 5000 });
    await page.keyboard.press('Enter');
    await page.waitForSelector('.pc-parameter-form');
    await page.locator('.pc-parameter-form [data-param="0"]').fill('un experto');
    await page.locator('.pc-parameter-form button[type="submit"]').click();
    const editorText = await page.$eval('#editor', (el) => el.textContent);
    check('contenteditable: formulario reemplaza el prefijo', editorText === "$$withRole('un experto')", JSON.stringify(editorText));

    // --- 6. contenteditable: execute-prompt -----------------------------
    await page.evaluate(() => {
      const editor = document.getElementById('editor');
      editor.focus();
      editor.textContent = '$$getDate()';
    });
    await sendAction(sw, 'execute-prompt');
    await page.waitForFunction(
      () => /^\d{2}\/\d{2}\/\d{4}$/.test(document.getElementById('editor').textContent || ''),
      undefined,
      { timeout: 5000 },
    ).catch(() => {});
    const editorExpanded = await page.$eval('#editor', (el) => el.textContent);
    check('contenteditable: execute-prompt expande',
      /^\d{2}\/\d{2}\/\d{4}$/.test(editorExpanded), JSON.stringify(editorExpanded));

    // --- 7. visual: suggestions box screenshot --------------------------
    try {
      await page.click('#plain');
      await page.evaluate(() => { document.getElementById('plain').value = ''; });
      await page.keyboard.type('$$with', { delay: 25 });
      await page.waitForSelector('#pcv2-suggestions .pc-command-item', { state: 'visible', timeout: 5000 });
      const shot = path.join(SCREENSHOT_DIR, 'pc-suggestions.png');
      await page.locator('#pcv2-suggestions').screenshot({ path: shot });
      console.log(`INFO  screenshot de sugerencias → ${shot}`);
    } catch (error) {
      console.log(`INFO  screenshot omitido: ${error.message.split('\n')[0]}`);
    }

    // --- 8. no console errors ------------------------------------------
    check('sin errores de consola', consoleErrors.length === 0, consoleErrors.join(' | '));
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    server.kill();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} comprobaciones correctas`);
  if (failed.length) {
    console.log('Fallos:\n' + failed.map((f) => `  - ${f.name}`).join('\n'));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('ERROR', error);
  process.exitCode = 1;
});
