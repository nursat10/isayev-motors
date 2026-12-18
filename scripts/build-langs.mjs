// Собирает страницы /kk/ и /en/ из index.html (русский) и переводов i18n.js.
// Запуск после любой правки index.html или i18n.js:  npm run build
// У каждого языка свой адрес — так поисковики индексируют все три версии.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://isaevmotors.com';
const LOCALES = { kk: 'kk_KZ', en: 'en_US' };

const source = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8'), sandbox);
const I18N = sandbox.window.I18N;

// Относительные пути (assets/…, videos/…) на странице /kk/ должны смотреть на уровень выше
const isRelative = (v) => v && !/^(\/|#|[a-z]+:|\/\/)/i.test(v);
const URL_ATTRS = ['src', 'href', 'poster', 'data-teaser', 'data-poster', 'data-full'];

const listHtml = (key, words) => {
  const spans = words.map((w) => `<span>${w}</span>`).join('');
  return key === 'ticker' ? spans + spans : spans; // бегущей строке нужна двойная лента
};

for (const [lang, locale] of Object.entries(LOCALES)) {
  const dict = I18N[lang];
  const { document } = parseHTML(source);
  const missing = new Set();
  const tr = (k) => {
    if (!(k in dict)) { missing.add(k); return null; }
    return dict[k];
  };

  document.documentElement.setAttribute('lang', lang);

  for (const el of document.querySelectorAll('[data-i18n]')) {
    const k = el.getAttribute('data-i18n');
    const v = tr(k);
    if (v == null) continue;
    if (el.tagName === 'TITLE') el.textContent = v;
    else el.innerHTML = Array.isArray(v) ? listHtml(k, v) : v;
  }
  for (const el of document.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of el.getAttribute('data-i18n-attr').split(';')) {
      const [attr, k] = pair.split(':');
      const v = tr(k);
      if (v != null) el.setAttribute(attr, v);
    }
  }

  for (const el of document.querySelectorAll('[data-page="url"]')) {
    el.setAttribute(el.tagName === 'LINK' ? 'href' : 'content', `${SITE}/${lang}/`);
  }
  for (const el of document.querySelectorAll('[data-page="locale"]')) el.setAttribute('content', locale);

  for (const attr of URL_ATTRS) {
    for (const el of document.querySelectorAll(`[${attr}]`)) {
      const v = el.getAttribute(attr);
      if (isRelative(v)) el.setAttribute(attr, '../' + v);
    }
  }
  for (const el of document.querySelectorAll('[onerror]')) {
    el.setAttribute('onerror', el.getAttribute('onerror').replace(/'(assets\/)/g, "'../$1"));
  }

  const html = document.toString()
    .replace(/^<!DOCTYPE html>/i, '<!DOCTYPE html>\n<!-- Сгенерировано scripts/build-langs.mjs из index.html и i18n.js. Не редактируйте вручную: npm run build -->');
  fs.mkdirSync(path.join(ROOT, lang), { recursive: true });
  fs.writeFileSync(path.join(ROOT, lang, 'index.html'), html);
  console.log(`${lang}/index.html` + (missing.size ? `  — нет перевода, оставлен русский: ${[...missing].join(', ')}` : ''));
}
