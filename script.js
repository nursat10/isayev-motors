(() => {
  const WHATSAPP = '77778880096';
  const LANG_KEY = 'isaevmotors-language';
  const LANGS = ['ru', 'kk', 'en'];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);

  root.classList.add('js');
  $('#year').textContent = new Date().getFullYear();

  /* ================= Ролики доставок =================
     Настраивается атрибутами карточек в index.html (см. комментарий там). */
  const player = $('#player');
  const playerVideo = $('video', player);
  const playerInsta = $('.player-insta', player);

  const reels = $$('.reel');
  const teasers = [];
  reels.forEach((card) => {
    const { teaser, poster, full, title } = card.dataset;
    if (title) {
      const t = $('.reel-title', card);
      t.textContent = title;
      t.removeAttribute('data-i18n');
    }
    if (teaser || poster) {
      card.classList.add('has-media');
      const media = document.createElement(teaser ? 'video' : 'img');
      media.className = 'reel-media';
      media.setAttribute('aria-hidden', 'true');
      if (teaser) {
        Object.assign(media, { muted: true, loop: true, playsInline: true, preload: 'none' });
        media.setAttribute('muted', '');
        media.setAttribute('playsinline', '');
        if (poster) media.poster = poster;
        media.dataset.src = teaser;
        teasers.push(media);
      } else {
        media.src = poster;
        media.alt = '';
        media.loading = 'lazy';
      }
      card.prepend(media);
    }
    if (full) {
      card.classList.add('has-full');
      $('.reel-link', card).setAttribute('data-i18n', 'deliveries.watch');
      card.addEventListener('click', (e) => {
        e.preventDefault();
        playerInsta.href = card.href;
        playerInsta.hidden = !/instagram\.com/.test(card.href);
        playerVideo.poster = poster || '';
        playerVideo.src = full;
        player.showModal();
        playerVideo.play().catch(() => {});
      });
    }
  });

  // Тизеры грузятся и играют только когда карточка на экране
  if (teasers.length && 'IntersectionObserver' in window && !reduceMotion && !saveData) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach(({ target: v, isIntersecting }) => {
        if (isIntersecting) {
          if (!v.src) v.src = v.dataset.src;
          v.play().catch(() => {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.35 });
    teasers.forEach((v) => vio.observe(v));
  }

  const closePlayer = () => {
    playerVideo.pause();
    playerVideo.removeAttribute('src');
    playerVideo.load(); // прекращаем скачивание
  };
  player.addEventListener('close', closePlayer);
  $('.player-close', player).addEventListener('click', () => player.close());
  player.addEventListener('click', (e) => { if (e.target === player) player.close(); });

  /* ================= Языки ================= */
  const dict = window.I18N || { ru: {} };
  // Русский текст берём из самой страницы
  const ru = dict.ru;
  $$('[data-i18n]').forEach((el) => {
    const k = el.dataset.i18n;
    if (!(k in ru)) ru[k] = el.tagName === 'TITLE' ? el.textContent : el.innerHTML;
  });
  $$('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, k] = pair.split(':');
      if (!(k in ru)) ru[k] = el.getAttribute(attr) || '';
    });
  });

  let lang = LANGS.includes(root.lang) ? root.lang : 'ru';
  const t = (k) => {
    const v = (dict[lang] && dict[lang][k]) ?? ru[k] ?? k;
    return v;
  };
  const listHtml = (k, v) => {
    const spans = v.map((w) => `<span>${w}</span>`).join('');
    return k === 'ticker' ? spans + spans : spans; // бегущей строке нужна двойная лента
  };

  const burger = $('#burger');
  const menu = $('#menu');

  function applyLang(next, persist) {
    lang = LANGS.includes(next) ? next : 'ru';
    root.lang = lang;
    $$('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      const v = t(k);
      if (el.tagName === 'TITLE') el.textContent = v;
      else el.innerHTML = Array.isArray(v) ? listHtml(k, v) : v;
    });
    $$('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, k] = pair.split(':');
        el.setAttribute(attr, t(k));
      });
    });
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    burger.setAttribute('aria-label', t(menu.hidden ? 'menu.open' : 'menu.close'));
    if (!err.hidden && err.dataset.key) err.textContent = t(err.dataset.key);
    if (persist) {
      try { localStorage.setItem(LANG_KEY, lang); } catch (_) { /* работает и без хранилища */ }
    }
    root.classList.remove('i18n-wait');
  }

  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.lang, true)));

  /* ================= Шапка и меню ================= */
  const top = $('#top');
  const fab = $('.fab');
  const hero = $('#home');
  const onScroll = () => {
    top.classList.toggle('scrolled', window.scrollY > 10);
    fab.classList.toggle('show', window.scrollY > hero.offsetHeight * 0.7);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    burger.setAttribute('aria-label', t(open ? 'menu.close' : 'menu.open'));
    document.body.classList.toggle('menu-open', open);
    top.classList.toggle('menu-on', open);
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
  window.matchMedia('(min-width: 721px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ================= Появление блоков ================= */
  const items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
        el.style.transitionDelay = `${Math.min(sibs.indexOf(el), 5) * 70}ms`;
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('in'));
  }

  /* FAQ: открыт только один ответ */
  const faq = $$('.faq details');
  faq.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faq.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ================= Телефон: маска +7 (XXX) XXX-XX-XX ================= */
  const form = $('#leadForm');
  const err = $('#formErr');
  const nameInput = form.elements.name;
  const phone = form.elements.phone;
  const digitsOf = (v) => {
    const s = v.trim();
    let d = s.replace(/\D/g, '');
    if (s.startsWith('+7')) d = d.slice(1); // «+7» уже в поле
    else if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1); // вставили 8701… или 7701…
    if (d.startsWith('8')) d = d.slice(1); // набрали 8 после «+7 (»
    return d.slice(0, 10);
  };
  const formatPhone = (d) => {
    if (!d) return '';
    let s = '+7 (' + d.slice(0, 3);
    if (d.length >= 3) s += ') ' + d.slice(3, 6);
    if (d.length >= 6) s += '-' + d.slice(6, 8);
    if (d.length >= 8) s += '-' + d.slice(8, 10);
    return s;
  };
  phone.addEventListener('input', () => {
    phone.value = formatPhone(digitsOf(phone.value));
    phone.removeAttribute('aria-invalid');
  });
  phone.addEventListener('focus', () => { if (!phone.value) phone.value = '+7 ('; });
  phone.addEventListener('blur', () => { if (!digitsOf(phone.value)) phone.value = ''; });

  /* ================= Заявка → WhatsApp ================= */
  form.addEventListener('input', (e) => {
    if (e.target === nameInput) nameInput.removeAttribute('aria-invalid');
    err.hidden = true;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const digits = digitsOf(phone.value);
    const badName = !name;
    const badPhone = digits.length !== 10;
    [[nameInput, badName], [phone, badPhone]].forEach(([el, bad]) => (bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid')));
    if (badName || badPhone) {
      err.dataset.key = badName && badPhone ? 'err.both' : badName ? 'err.name' : 'err.phone';
      err.textContent = t(err.dataset.key);
      err.hidden = false;
      (badName ? nameInput : phone).focus();
      return;
    }
    const opt = (sel) => sel.options[sel.selectedIndex].textContent.trim();
    const car = form.elements.car.value.trim();
    const budget = form.elements.budget.value.trim();
    const lines = [
      t('msg.greeting'),
      `${t('msg.name')}: ${name}`,
      `${t('msg.phone')}: ${formatPhone(digits)}`,
      car && `${t('msg.car')}: ${car}`,
      `${t('msg.from')}: ${opt(form.elements.from)}`,
      `${t('msg.to')}: ${opt(form.elements.to)}`,
      budget && `${t('msg.budget')}: ${budget}`,
    ].filter(Boolean);
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });

  applyLang(lang, false);
})();
