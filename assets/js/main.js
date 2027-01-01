/* Keñse — интерактивность статического сайта (безопасные DOM API, без innerHTML) */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;

  function $(sel, ctx) {
    return (ctx || doc).querySelector(sel);
  }

  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel));
  }

  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReducedMotion() {
    return !!(motionQuery && motionQuery.matches);
  }

  function isSafeHttps(url, prefix) {
    return typeof url === 'string' && url.indexOf(prefix || 'https://') === 0;
  }

  function pluralRu(n, one, few, many) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  /* ------------------------- Шапка, бургер и scroll-spy ------------------------- */
  var header = $('.header');
  var burger = $('.burger');
  var mobileMenu = $('.mobile-menu');
  var fab = $('.fab-wa');
  var lightboxEl = $('#lightbox');

  function updateFab() {
    if (!fab) return;
    var hero = $('.hero');
    var heroBottom = hero ? hero.getBoundingClientRect().bottom : 500;
    var menuOpen = mobileMenu && mobileMenu.classList.contains('is-open');
    var lbOpen = lightboxEl && lightboxEl.classList.contains('is-open');
    var show = window.scrollY > Math.min(heroBottom * 0.65, 520) && !menuOpen && !lbOpen;
    fab.classList.toggle('is-visible', show);
  }

  function onScrollHeader() {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    updateFab();
  }

  function closeMobileMenu(returnFocus) {
    if (!burger || !mobileMenu) return;
    var wasOpen = mobileMenu.classList.contains('is-open');
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    mobileMenu.setAttribute('inert', '');
    burger.setAttribute('aria-expanded', 'false');
    body.style.overflow = '';
    if (wasOpen && returnFocus) {
      burger.focus();
    }
    updateFab();
  }

  function openMobileMenu() {
    if (!burger || !mobileMenu) return;
    mobileMenu.classList.add('is-open');
    mobileMenu.removeAttribute('inert');
    mobileMenu.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    body.style.overflow = 'hidden';
    updateFab();
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', function () {
      if (mobileMenu.classList.contains('is-open')) {
        closeMobileMenu(false);
      } else {
        openMobileMenu();
      }
    });
    $$('a', mobileMenu).forEach(function (link) {
      link.addEventListener('click', function () {
        closeMobileMenu(false);
      });
    });
  }

  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024) {
      closeMobileMenu(false);
    }
  }, { passive: true });

  var navLinks = $$('.nav__link');
  var spySections = [];
  navLinks.forEach(function (link) {
    var href = link.getAttribute('href') || '';
    if (href.indexOf('#') === 0 && href.length > 1) {
      var sec = doc.getElementById(href.slice(1));
      if (sec) spySections.push({ id: sec.id, el: sec, link: link });
    }
  });

  var scrollTicking = false;
  function runScrollTasks() {
    scrollTicking = false;
    onScrollHeader();
    if (!spySections.length) return;
    var headerH = header ? header.offsetHeight : 72;
    var line = headerH + 140;
    var currentId = null;
    for (var i = 0; i < spySections.length; i++) {
      if (spySections[i].el.getBoundingClientRect().top <= line) {
        currentId = spySections[i].id;
      }
    }
    if (spySections.length && window.innerHeight + window.scrollY >= root.scrollHeight - 4) {
      currentId = spySections[spySections.length - 1].id;
    }
    spySections.forEach(function (item) {
      var active = item.id === currentId;
      item.link.classList.toggle('is-active', active);
      if (active) {
        item.link.setAttribute('aria-current', 'location');
      } else {
        item.link.removeAttribute('aria-current');
      }
    });
  }

  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(runScrollTasks);
    }
  }, { passive: true });
  runScrollTasks();

  /* ------------------------- Анимации появления ------------------------- */
  var heroFades = $$('.hero-fade');
  heroFades.forEach(function (el, idx) {
    var delay = prefersReducedMotion() ? 0 : idx * 70;
    window.setTimeout(function () {
      el.classList.add('is-inview');
    }, delay);
  });

  var reveals = $$('.reveal');
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) {
      el.classList.add('is-inview');
    });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    reveals.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ------------------------- Рельс кейса MNU ------------------------- */
  var rail = $('#case-rail');
  var railPrev = $('#rail-prev');
  var railNext = $('#rail-next');
  var railBar = $('.rail-progress__bar');

  function railStep() {
    if (!rail) return 300;
    var first = rail.querySelector('.case-card');
    if (!first) return 300;
    return first.getBoundingClientRect().width + 16;
  }

  function updateRailState() {
    if (!rail) return;
    var maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    var left = rail.scrollLeft;
    if (railPrev) railPrev.disabled = left <= 2;
    if (railNext) railNext.disabled = left >= maxScroll - 2;
    if (railBar) {
      var ratio = rail.scrollWidth > 0 ? Math.min(1, rail.clientWidth / rail.scrollWidth) : 1;
      if (ratio >= 0.999 || maxScroll <= 1) {
        railBar.style.width = '100%';
        railBar.style.transform = 'translateX(0%)';
      } else {
        var pos = Math.max(0, Math.min(1, left / maxScroll));
        var tx = pos * ((1 - ratio) / ratio) * 100;
        railBar.style.width = (ratio * 100).toFixed(3) + '%';
        railBar.style.transform = 'translateX(' + tx.toFixed(3) + '%)';
      }
    }
  }

  if (rail) {
    rail.addEventListener('scroll', updateRailState, { passive: true });
    window.addEventListener('resize', updateRailState, { passive: true });
    updateRailState();

    if (railPrev) {
      railPrev.addEventListener('click', function () {
        rail.scrollBy({ left: -railStep(), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      });
    }
    if (railNext) {
      railNext.addEventListener('click', function () {
        rail.scrollBy({ left: railStep(), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      });
    }

    var dragState = null;
    rail.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      dragState = { startX: e.clientX, startScroll: rail.scrollLeft, active: false, id: e.pointerId };
    });
    rail.addEventListener('pointermove', function (e) {
      if (!dragState) return;
      var dx = e.clientX - dragState.startX;
      if (!dragState.active && Math.abs(dx) > 6) {
        dragState.active = true;
        rail.classList.add('is-dragging');
        try {
          rail.setPointerCapture(dragState.id);
        } catch (err) { /* noop */ }
      }
      if (dragState.active) {
        rail.scrollLeft = dragState.startScroll - dx;
      }
    });
    function endDrag(e) {
      if (!dragState) return;
      if (dragState.active) {
        rail.classList.remove('is-dragging');
        var suppress = function (ev) {
          ev.stopPropagation();
          ev.preventDefault();
        };
        rail.addEventListener('click', suppress, { capture: true, once: true });
        window.setTimeout(function () {
          rail.removeEventListener('click', suppress, true);
        }, 60);
      }
      dragState = null;
    }
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
  }

  /* ------------------------- Галерея: фильтры и «Показать ещё» ------------------------- */
  var GALLERY_LIMIT = 12;
  var galleryGrid = $('#gallery-grid');
  var allGCards = galleryGrid ? $$('.g-card', galleryGrid) : [];
  var filterBtns = $$('.filter-btn');
  var filterNote = $('#filter-note');
  var galleryMoreBtn = $('#gallery-more');
  var galleryMoreWrap = $('#gallery-more-wrap');
  var galleryMoreHint = $('#gallery-more-hint');
  var activeFilter = 'all';
  var galleryExpanded = false;

  filterBtns.forEach(function (btn) {
    var f = btn.dataset.filter || 'all';
    var count = f === 'all'
      ? allGCards.length
      : allGCards.filter(function (c) { return c.dataset.cat === f; }).length;
    var countEl = btn.querySelector('.filter-btn__count');
    if (countEl) countEl.textContent = String(count);
  });

  function applyGallery() {
    var matching = allGCards.filter(function (c) {
      return activeFilter === 'all' || c.dataset.cat === activeFilter;
    });
    var limit = galleryExpanded ? matching.length : Math.min(GALLERY_LIMIT, matching.length);
    var visibleSet = new Set(matching.slice(0, limit));
    allGCards.forEach(function (card) {
      card.hidden = !visibleSet.has(card);
    });

    filterBtns.forEach(function (btn) {
      var isActive = (btn.dataset.filter || 'all') === activeFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    if (filterNote) {
      filterNote.textContent = 'Показано ' + limit + ' из ' + matching.length + ' ' +
        pluralRu(matching.length, 'фотографии', 'фотографий', 'фотографий');
    }

    if (galleryMoreWrap && galleryMoreBtn) {
      var needsMoreBtn = matching.length > GALLERY_LIMIT;
      galleryMoreWrap.hidden = !needsMoreBtn;
      if (needsMoreBtn) {
        galleryMoreBtn.setAttribute('aria-expanded', String(galleryExpanded));
        galleryMoreBtn.textContent = galleryExpanded ? 'Показать меньше' : 'Показать ещё';
        if (galleryMoreHint) {
          if (galleryExpanded) {
            galleryMoreHint.textContent = 'Показаны все ' + matching.length + ' фотографий выбранной категории';
          } else {
            var rest = matching.length - GALLERY_LIMIT;
            galleryMoreHint.textContent = 'Ещё ' + rest + ' ' +
              pluralRu(rest, 'фотография скрыта', 'фотографии скрыто', 'фотографий скрыто') +
              ' в выбранной категории';
          }
        }
      }
    }
  }

  function setGalleryFilter(filter) {
    activeFilter = filter || 'all';
    galleryExpanded = false;
    applyGallery();
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setGalleryFilter(btn.dataset.filter || 'all');
    });
  });

  if (galleryMoreBtn) {
    galleryMoreBtn.addEventListener('click', function () {
      galleryExpanded = !galleryExpanded;
      applyGallery();
      if (!galleryExpanded && galleryGrid) {
        var rect = galleryGrid.getBoundingClientRect();
        if (rect.bottom < 0) {
          galleryGrid.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        }
      }
    });
  }

  $$('[data-gallery-jump]').forEach(function (link) {
    link.addEventListener('click', function () {
      setGalleryFilter(link.getAttribute('data-gallery-jump') || 'all');
    });
  });

  applyGallery();

  /* ------------------------- Лайтбокс ------------------------- */
  var lbImg = $('#lb-img');
  var lbCounter = $('#lb-counter');
  var lbCaption = $('#lb-caption');
  var lbSub = $('#lb-sub');
  var lbLink = $('#lb-link');
  var lbLinkText = $('#lb-link-text');
  var lbClose = $('#lb-close');
  var lbPrev = $('#lb-prev');
  var lbNext = $('#lb-next');
  var lbStage = lbImg ? lbImg.parentElement : null;

  var lbItems = [];
  var lbIndex = 0;
  var lbTrigger = null;

  function collectLbItems(trigger) {
    var group;
    if (trigger.classList.contains('case-card')) {
      group = $$('.case-card');
    } else {
      group = allGCards.filter(function (c) { return !c.hidden; });
      if (!group.length) group = [trigger];
    }
    var items = group.map(function (el) {
      return {
        el: el,
        src: el.getAttribute('data-full') || '',
        w: parseInt(el.getAttribute('data-w') || '0', 10) || 0,
        h: parseInt(el.getAttribute('data-h') || '0', 10) || 0,
        caption: el.getAttribute('data-caption') || '',
        alt: el.getAttribute('data-alt') || el.getAttribute('data-caption') || '',
        sub: el.getAttribute('data-sub') || '',
        link: el.getAttribute('data-link') || '',
        linkLabel: el.getAttribute('data-link-label') || 'Источник фото'
      };
    }).filter(function (it) {
      return it.src.length > 0;
    });
    return items;
  }

  function renderLb() {
    if (!lbItems.length) return;
    var it = lbItems[lbIndex];
    if (lbImg) {
      if (it.w > 0 && it.h > 0) {
        lbImg.width = it.w;
        lbImg.height = it.h;
      }
      lbImg.src = it.src;
      lbImg.alt = it.alt;
    }
    if (lbCounter) lbCounter.textContent = (lbIndex + 1) + ' / ' + lbItems.length;
    if (lbCaption) lbCaption.textContent = it.caption;
    if (lbSub) lbSub.textContent = it.sub;
    if (lbLink) {
      if (isSafeHttps(it.link)) {
        lbLink.href = it.link;
        lbLink.style.display = '';
      } else {
        lbLink.style.display = 'none';
      }
    }
    if (lbLinkText) lbLinkText.textContent = it.linkLabel;
    var multiple = lbItems.length > 1;
    if (lbPrev) lbPrev.style.display = multiple ? '' : 'none';
    if (lbNext) lbNext.style.display = multiple ? '' : 'none';
  }

  function openLb(trigger) {
    if (!lightboxEl) return;
    var items = collectLbItems(trigger);
    var idx = items.findIndex(function (it) { return it.el === trigger; });
    lbItems = items;
    lbIndex = idx >= 0 ? idx : 0;
    lbTrigger = trigger;
    renderLb();
    lightboxEl.removeAttribute('inert');
    lightboxEl.classList.add('is-open');
    lightboxEl.setAttribute('aria-hidden', 'false');
    body.classList.add('lb-open');
    if (lbClose) lbClose.focus();
    updateFab();
  }

  function closeLb() {
    if (!lightboxEl || !lightboxEl.classList.contains('is-open')) return;
    lightboxEl.classList.remove('is-open');
    lightboxEl.setAttribute('aria-hidden', 'true');
    lightboxEl.setAttribute('inert', '');
    body.classList.remove('lb-open');
    if (lbTrigger && typeof lbTrigger.focus === 'function') {
      lbTrigger.focus();
    }
    updateFab();
  }

  function stepLb(delta) {
    if (!lbItems.length) return;
    lbIndex = (lbIndex + delta + lbItems.length) % lbItems.length;
    renderLb();
  }

  allGCards.forEach(function (card) {
    card.addEventListener('click', function () {
      openLb(card);
    });
  });
  $$('.case-card').forEach(function (card) {
    card.addEventListener('click', function () {
      openLb(card);
    });
  });

  if (lightboxEl) {
    if (lbClose) lbClose.addEventListener('click', closeLb);
    if (lbPrev) lbPrev.addEventListener('click', function () { stepLb(-1); });
    if (lbNext) lbNext.addEventListener('click', function () { stepLb(1); });

    lightboxEl.addEventListener('click', function (e) {
      if (!e.target.closest('img, button, a')) {
        closeLb();
      }
    });

    var touchStartX = null;
    lightboxEl.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
      }
    }, { passive: true });
    lightboxEl.addEventListener('touchend', function (e) {
      if (touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 45) {
        stepLb(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  /* ------------------------- FAQ-аккордеон ------------------------- */
  var faqBtns = $$('.faq-item__q');
  faqBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      faqBtns.forEach(function (other) {
        other.setAttribute('aria-expanded', 'false');
      });
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    });
  });

  /* ------------------------- Отзывы ------------------------- */
  $$('.review-card__more').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.review-card');
      if (!card) return;
      var textEl = card.querySelector('.review-card__text');
      if (!textEl) return;
      var isClamped = textEl.classList.toggle('is-clamped');
      btn.setAttribute('aria-expanded', String(!isClamped));
      btn.textContent = isClamped ? 'Читать полностью' : 'Свернуть';
    });
  });

  var reviewsMoreBtn = $('#reviews-more');
  var reviewsMoreWrap = $('#reviews-more-wrap');
  if (reviewsMoreBtn) {
    reviewsMoreBtn.addEventListener('click', function () {
      var hiddenCards = $$('.reviews-grid .review-card[hidden]');
      hiddenCards.forEach(function (c) { c.hidden = false; });
      reviewsMoreBtn.setAttribute('aria-expanded', 'true');
      if (reviewsMoreWrap) reviewsMoreWrap.hidden = true;
      else reviewsMoreBtn.hidden = true;
    });
  }

  /* ------------------------- Бриф-конструктор запроса ------------------------- */
  var briefForm = $('#brief-form');
  var briefPreview = $('#brief-preview');
  var briefWa = $('#brief-wa');
  var briefCopyBtn = $('#brief-copy');
  var briefCopyLabel = $('#brief-copy-label');
  var briefCount = $('#brief-count');
  var briefCity = $('#brief-city');
  var briefNote = $('#brief-note');

  function cleanInput(val, maxLen) {
    return String(val || '').replace(/\s+/g, ' ').trim().slice(0, maxLen || 120);
  }

  function getBriefSelection(groupName) {
    var selected = $$('.brief-opt[data-group="' + groupName + '"].is-selected');
    return selected.map(function (b) {
      return b.getAttribute('data-value') || b.textContent.trim();
    });
  }

  function buildBriefText() {
    var objs = getBriefSelection('object');
    var needs = getBriefSelection('need');
    var objText = objs.length ? objs.join(', ') : 'офис или учебное учреждение';
    var needText = needs.length ? needs.join(', ') : 'комплектация по списку заказчика';
    var countVal = briefCount ? cleanInput(briefCount.value, 80) : '';
    var cityVal = briefCity ? cleanInput(briefCity.value, 100) : '';
    var noteVal = briefNote ? cleanInput(briefNote.value, 300) : '';

    var lines = [];
    lines.push('Здравствуйте, Keñse! Запрос на расчёт мебели.');
    lines.push('Тип объекта: ' + objText + '.');
    lines.push('Что нужно: ' + needText + '.');
    if (countVal) lines.push('Ориентировочный объём: ' + countVal + '.');
    if (cityVal) lines.push('Город объекта: ' + cityVal + '.');
    if (noteVal) lines.push('Пожелания: ' + noteVal);
    lines.push('Подскажите, пожалуйста, ориентировочную стоимость и сроки поставки.');
    return lines.join('\n');
  }

  function updateBrief() {
    var text = buildBriefText();
    if (briefPreview) briefPreview.textContent = text;
    if (briefWa) {
      briefWa.href = 'https://wa.me/77019241542?text=' + encodeURIComponent(text);
    }
    return text;
  }

  $$('.brief-opt').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var group = btn.getAttribute('data-group') || '';
      if (group === 'object') {
        $$('.brief-opt[data-group="object"]').forEach(function (b) {
          b.classList.remove('is-selected');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('is-selected');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        var selected = !btn.classList.contains('is-selected');
        btn.classList.toggle('is-selected', selected);
        btn.setAttribute('aria-pressed', String(selected));
      }
      updateBrief();
    });
  });

  [briefCount, briefCity, briefNote].forEach(function (input) {
    if (input) input.addEventListener('input', updateBrief);
  });

  if (briefForm) {
    briefForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = updateBrief();
      var url = 'https://wa.me/77019241542?text=' + encodeURIComponent(text);
      if (isSafeHttps(url, 'https://wa.me/77019241542?text=')) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    });
  }

  function fallbackCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.style.opacity = '0';
    body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try {
      ok = doc.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    body.removeChild(ta);
    return ok;
  }

  var copyTimer = null;
  function confirmCopied(ok) {
    if (!briefCopyBtn || !briefCopyLabel) return;
    if (copyTimer) window.clearTimeout(copyTimer);
    briefCopyLabel.textContent = ok ? 'Скопировано' : 'Выделите текст превью';
    copyTimer = window.setTimeout(function () {
      briefCopyLabel.textContent = 'Скопировать текст';
    }, 2200);
  }

  if (briefCopyBtn) {
    briefCopyBtn.addEventListener('click', function () {
      var text = updateBrief();
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () {
          confirmCopied(true);
        }, function () {
          confirmCopied(fallbackCopy(text));
        });
      } else {
        confirmCopied(fallbackCopy(text));
      }
    });
  }

  if (briefForm) updateBrief();

  /* ------------------------- Интерактивная карта 2ГИС (по клику) ------------------------- */
  var mapIframe = $('#map-iframe');
  var mapModeBtn = $('#map-mode-btn');
  if (mapIframe && mapModeBtn) {
    mapModeBtn.addEventListener('click', function () {
      var active = mapIframe.classList.contains('is-loaded');
      if (active) {
        mapIframe.classList.remove('is-loaded');
        mapModeBtn.textContent = 'Интерактивная карта';
        mapModeBtn.setAttribute('aria-pressed', 'false');
      } else {
        var src = mapIframe.getAttribute('data-src') || '';
        if (isSafeHttps(src, 'https://widgets.2gis.com/')) {
          if (!mapIframe.getAttribute('src')) {
            mapIframe.setAttribute('src', src);
          }
          mapIframe.classList.add('is-loaded');
          mapModeBtn.textContent = 'Статичная схема';
          mapModeBtn.setAttribute('aria-pressed', 'true');
        }
      }
    });
  }

  /* ------------------------- Статус по времени Астаны (UTC+5) ------------------------- */
  var statusBadge = $('#status-badge');
  var statusText = statusBadge ? statusBadge.querySelector('.status-badge__text') : null;

  function getAstanaParts() {
    try {
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Almaty',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      });
      var parts = fmt.formatToParts(new Date());
      var out = {};
      parts.forEach(function (p) {
        out[p.type] = p.value;
      });
      var map = { Sun: 7, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var day = map[out.weekday] || 0;
      var hour = parseInt(out.hour, 10);
      if (hour === 24) hour = 0;
      var minute = parseInt(out.minute, 10) || 0;
      return { day: day, minutes: hour * 60 + minute };
    } catch (err) {
      var d = new Date(Date.now() + 5 * 3600 * 1000);
      var utcDay = d.getUTCDay();
      return { day: utcDay === 0 ? 7 : utcDay, minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
    }
  }

  function updateSchedule() {
    var info = getAstanaParts();
    $$('.schedule-row[data-day]').forEach(function (row) {
      row.classList.toggle('is-today', parseInt(row.getAttribute('data-day'), 10) === info.day);
    });
    if (!statusBadge || !statusText) return;
    statusBadge.classList.remove('is-open', 'is-break');
    var m = info.minutes;
    if (info.day >= 1 && info.day <= 5) {
      if ((m >= 600 && m < 780) || (m >= 840 && m < 1020)) {
        statusBadge.classList.add('is-open');
        statusText.textContent = 'Открыто сейчас';
        return;
      }
      if (m >= 780 && m < 840) {
        statusBadge.classList.add('is-break');
        statusText.textContent = 'Перерыв до 14:00';
        return;
      }
    }
    statusText.textContent = 'Сейчас закрыто';
  }

  updateSchedule();
  window.setInterval(updateSchedule, 60000);

  /* ------------------------- Глобальные клавиши ------------------------- */
  doc.addEventListener('keydown', function (e) {
    var lbOpen = lightboxEl && lightboxEl.classList.contains('is-open');
    if (lbOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLb();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLb(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLb(-1);
      } else if (e.key === 'Tab') {
        var focusables = [lbClose, lbPrev, lbNext, lbLink].filter(function (el) {
          return el && el.style.display !== 'none';
        });
        if (!focusables.length) return;
        var idx = focusables.indexOf(doc.activeElement);
        var nextIdx;
        if (e.shiftKey) {
          nextIdx = idx <= 0 ? focusables.length - 1 : idx - 1;
        } else {
          nextIdx = idx < 0 || idx >= focusables.length - 1 ? 0 : idx + 1;
        }
        e.preventDefault();
        focusables[nextIdx].focus();
      }
      return;
    }

    if (e.key === 'Escape' && mobileMenu && mobileMenu.classList.contains('is-open')) {
      e.preventDefault();
      closeMobileMenu(true);
    }
  });
})();
