/**
 * js/app.js
 * Main controller for QR Shield AI:
 * - Language switching (English / Hindi)
 * - Result rendering (verdict, parsed fields, signals, AI explanation, merchant check)
 * - Fraud awareness cards
 * - On-device history, bookmarks, saved merchants, and impact counters
 */
(function (global) {
  'use strict';

  const LANG_KEY = 'qr_shield_lang_v1';

  let currentLang = 'en';
  let currentAssessment = null;
  let currentHistoryId = null;
  let currentHistoryTab = 'scanned';
  let toastTimer = null;

  function t(key) {
    return global.QRShieldI18n.get(currentLang, key) || key;
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function getVerdictBadgeLabel(verdict) {
    if (verdict === 'no-obvious-risk') return t('badges.noObviousRisk');
    if (verdict === 'suspicious') return t('badges.suspicious');
    return t('badges.unverified');
  }

  function getVerdictBadgeClass(verdict) {
    if (verdict === 'no-obvious-risk') return 'verdict-no-obvious-risk';
    if (verdict === 'suspicious') return 'verdict-suspicious';
    return 'verdict-unverified';
  }

  function getTypeLabel(type) {
    if (type === 'upi') return t('analyzer.typeUpi');
    if (type === 'upi-collect') return t('analyzer.typeUpiCollect');
    if (type === 'url') return t('analyzer.typeUrl');
    return t('analyzer.typeText');
  }

  function renderVerdictIcon(verdict) {
    if (verdict === 'no-obvious-risk') {
      return '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>';
    }
    if (verdict === 'suspicious') {
      return '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  }

  function createFieldEl(label, value) {
    const wrap = document.createElement('div');
    wrap.className = 'parsed-field';
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value || t('analyzer.notProvided');
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    return wrap;
  }

  async function renderResult(assessment, historyId) {
    currentAssessment = assessment;
    currentHistoryId = historyId;

    const emptyEl = document.getElementById('result-empty');
    const contentEl = document.getElementById('result-content');
    emptyEl.hidden = true;
    contentEl.hidden = false;

    const { parsed, signals, merchantCheck, verdict } = assessment;

    // 1. Verdict Banner
    const banner = document.getElementById('verdict-banner');
    banner.className = `card verdict-banner verdict-state-${verdict}`;

    document.getElementById('verdict-icon-wrap').innerHTML = renderVerdictIcon(verdict);

    const badge = document.getElementById('verdict-badge');
    badge.className = `verdict-pill ${getVerdictBadgeClass(verdict)}`;
    badge.textContent = getVerdictBadgeLabel(verdict);

    document.getElementById('payload-type-pill').textContent = getTypeLabel(parsed.type);
    document.getElementById('verdict-title').textContent = t(`verdicts.${verdict}.title`);
    document.getElementById('verdict-subtext').textContent = t(`verdicts.${verdict}.subtext`);
    document.getElementById('recommended-action-text').textContent = t(`verdicts.${verdict}.action`);

    // Bookmark button state
    const bookmarkBtn = document.getElementById('btn-bookmark');
    const histItem = historyId ? global.QRShieldHistory.getById(historyId) : null;
    const isBookmarked = Boolean(histItem && histItem.bookmarked);
    bookmarkBtn.setAttribute('aria-pressed', String(isBookmarked));
    bookmarkBtn.textContent = isBookmarked ? t('result.bookmarked') : t('result.bookmark');

    // Save merchant button state
    const saveBtn = document.getElementById('btn-save-merchant');
    saveBtn.disabled = !parsed.pa;
    saveBtn.textContent = t('result.saveMerchant');

    // 2. Parsed Fields
    const fieldsList = document.getElementById('parsed-fields-list');
    fieldsList.innerHTML = '';
    fieldsList.appendChild(createFieldEl(t('analyzer.fieldType'), getTypeLabel(parsed.type)));

    if (parsed.type === 'upi' || parsed.type === 'upi-collect') {
      fieldsList.appendChild(createFieldEl(t('analyzer.fieldPn'), parsed.pn));
      fieldsList.appendChild(createFieldEl(t('analyzer.fieldPa'), parsed.pa));
      fieldsList.appendChild(
        createFieldEl(
          t('analyzer.fieldAm'),
          parsed.am ? `${parsed.cu || 'INR'} ${parsed.am}` : t('analyzer.notProvided')
        )
      );
      fieldsList.appendChild(createFieldEl(t('analyzer.fieldCu'), parsed.cu || 'INR'));
      fieldsList.appendChild(createFieldEl(t('analyzer.fieldTn'), parsed.tn));
      if (parsed.urlHost) {
        fieldsList.appendChild(createFieldEl(t('analyzer.fieldHost'), parsed.urlHost));
      }
    } else if (parsed.type === 'url') {
      fieldsList.appendChild(createFieldEl(t('analyzer.fieldHost'), parsed.urlHost || parsed.raw));
      fieldsList.appendChild(createFieldEl(t('analyzer.fieldContent'), parsed.urlFull || parsed.raw));
    } else {
      fieldsList.appendChild(createFieldEl(t('analyzer.fieldContent'), parsed.raw));
      if (parsed.urlHost) {
        fieldsList.appendChild(createFieldEl(t('analyzer.fieldHost'), parsed.urlHost));
      }
    }

    document.getElementById('raw-payload-code').textContent = parsed.raw;

    // 3. Signals List
    const signalsList = document.getElementById('signals-list');
    signalsList.innerHTML = '';
    const nonInfoCount = signals.filter((s) => s.severity !== 'info').length;
    document.getElementById('signals-count-badge').textContent = String(nonInfoCount);

    if (signals.length === 0) {
      const li = document.createElement('li');
      li.className = 'signal-item sev-info';
      li.textContent = t('result.noSignals');
      signalsList.appendChild(li);
    } else {
      signals.forEach((sig) => {
        const li = document.createElement('li');
        li.className = `signal-item sev-${sig.severity}`;

        const top = document.createElement('div');
        top.className = 'signal-top';
        const title = document.createElement('strong');
        title.textContent = currentLang === 'hi' ? sig.titleHi : sig.titleEn;
        const sev = document.createElement('span');
        sev.className = 'signal-sev';
        sev.textContent = sig.severity;
        top.appendChild(title);
        top.appendChild(sev);

        const reason = document.createElement('p');
        reason.className = 'signal-reason';
        reason.textContent = currentLang === 'hi' ? sig.reasonHi : sig.reasonEn;

        li.appendChild(top);
        li.appendChild(reason);
        signalsList.appendChild(li);
      });
    }

    // 4. Merchant Reference Check
    const merchantBadge = document.getElementById('merchant-status-badge');
    const merchantMsg = document.getElementById('merchant-check-message');
    if (merchantCheck.status === 'match') {
      merchantBadge.className = 'verdict-pill verdict-no-obvious-risk';
      merchantBadge.textContent = t('merchant.matchBadge');
    } else if (merchantCheck.status === 'mismatch') {
      merchantBadge.className = 'verdict-pill verdict-suspicious';
      merchantBadge.textContent = t('merchant.mismatchBadge');
    } else {
      merchantBadge.className = 'verdict-pill verdict-unverified';
      merchantBadge.textContent = t('merchant.notFoundBadge');
    }
    merchantMsg.textContent = currentLang === 'hi' ? merchantCheck.messageHi : merchantCheck.messageEn;

    // 5. AI Explanation (offline first, optional LLM hook with fallback)
    const aiTextEl = document.getElementById('ai-explanation-text');
    const aiUrlEl = document.getElementById('ai-url-classification');
    const aiModeBadge = document.getElementById('ai-mode-badge');

    const offlineFirst = global.QRShieldAI.generateOfflineExplanation(assessment, currentLang);
    aiTextEl.textContent = offlineFirst.text;
    if (offlineFirst.urlClassification) {
      aiUrlEl.hidden = false;
      aiUrlEl.textContent = offlineFirst.urlClassification;
    } else {
      aiUrlEl.hidden = true;
      aiUrlEl.textContent = '';
    }
    aiModeBadge.textContent = t('ai.offlineMode');

    if (global.QRShieldAI.hasLlmHook()) {
      const enhanced = await global.QRShieldAI.generateExplanation(assessment, currentLang);
      // Only update if user is still viewing the same scan
      if (currentHistoryId === historyId) {
        aiTextEl.textContent = enhanced.text;
        aiModeBadge.textContent =
          enhanced.source === 'api' ? 'LLM API' : t('ai.offlineMode');
      }
    }
  }

  function processDecodedPayload(rawText, options) {
    const assessment = global.QRShieldAnalyzer.assessRisk(rawText);
    const record =
      options && options.existingHistoryId
        ? global.QRShieldHistory.getById(options.existingHistoryId)
        : global.QRShieldHistory.recordScan(assessment);

    const histId = record ? record.id : null;
    renderResult(assessment, histId);
    renderHistory();
    renderImpactStats();

    if (!options || !options.skipScroll) {
      const resultSection = document.getElementById('result');
      if (resultSection) {
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function renderAwarenessCards() {
    const grid = document.getElementById('awareness-grid');
    if (!grid) return;
    const cards = t('awareness.cards') || [];
    grid.innerHTML = '';

    cards.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'awareness-card';

      const tag = document.createElement('span');
      tag.className = 'awareness-tag';
      tag.textContent = item.tag;

      const h3 = document.createElement('h3');
      h3.textContent = item.title;

      const p = document.createElement('p');
      p.textContent = item.desc;

      const tip = document.createElement('div');
      tip.className = 'awareness-tip';
      tip.textContent = item.tip;

      card.appendChild(tag);
      card.appendChild(h3);
      card.appendChild(p);
      card.appendChild(tip);
      grid.appendChild(card);
    });
  }

  function formatTimestamp(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString(currentLang === 'hi' ? 'hi-IN' : 'en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });
    } catch (_err) {
      return iso;
    }
  }

  function renderHistory() {
    const listEl = document.getElementById('history-list');
    const searchInput = document.getElementById('history-search');
    if (!listEl) return;

    const query = String(searchInput ? searchInput.value : '').trim().toLowerCase();
    const allItems = global.QRShieldHistory.loadHistory();

    const filtered = allItems.filter((item) => {
      if (currentHistoryTab === 'bookmarked' && !item.bookmarked) return false;
      if (!query) return true;
      const hay = `${item.pn} ${item.pa} ${item.urlHost} ${item.raw}`.toLowerCase();
      return hay.includes(query);
    });

    listEl.innerHTML = '';
    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'history-empty';
      empty.textContent =
        currentHistoryTab === 'bookmarked'
          ? t('history.emptyBookmarked')
          : t('history.emptyScanned');
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'history-item';

      const main = document.createElement('div');
      main.className = 'history-item-main';
      main.setAttribute('role', 'button');
      main.setAttribute('tabindex', '0');

      const top = document.createElement('div');
      top.className = 'history-item-top';

      const badge = document.createElement('span');
      badge.className = `verdict-pill ${getVerdictBadgeClass(item.verdict)}`;
      badge.textContent = getVerdictBadgeLabel(item.verdict);

      const title = document.createElement('span');
      title.className = 'history-payee';
      title.textContent = item.pn || item.urlHost || getTypeLabel(item.type);

      top.appendChild(badge);
      top.appendChild(title);

      const meta = document.createElement('div');
      meta.className = 'history-meta';
      const idOrHost = item.pa || item.urlHost || item.raw.slice(0, 48);
      const amtPart = item.am ? ` • ${item.cu || 'INR'} ${item.am}` : '';
      meta.textContent = `${idOrHost}${amtPart} • ${formatTimestamp(item.timestamp)}`;

      main.appendChild(top);
      main.appendChild(meta);

      const openEntry = () => {
        processDecodedPayload(item.raw, { existingHistoryId: item.id });
      };
      main.addEventListener('click', openEntry);
      main.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openEntry();
        }
      });

      const actions = document.createElement('div');
      actions.className = 'history-item-actions';

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn btn-secondary btn-sm';
      viewBtn.textContent = t('history.viewBtn');
      viewBtn.addEventListener('click', openEntry);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger-outline btn-sm';
      delBtn.textContent = t('history.deleteBtn');
      delBtn.setAttribute('aria-label', `${t('history.deleteBtn')} ${title.textContent}`);
      delBtn.addEventListener('click', () => {
        global.QRShieldHistory.deleteItem(item.id);
        renderHistory();
      });

      actions.appendChild(viewBtn);
      actions.appendChild(delBtn);

      row.appendChild(main);
      row.appendChild(actions);
      listEl.appendChild(row);
    });
  }

  function renderSavedMerchants() {
    const container = document.getElementById('saved-merchants-list');
    if (!container) return;
    const saved = global.QRShieldMerchants.getSavedMerchants();
    container.innerHTML = '';

    if (saved.length === 0) {
      const p = document.createElement('p');
      p.className = 'muted-small';
      p.textContent = t('merchant.noSaved');
      container.appendChild(p);
      return;
    }

    saved.forEach((m) => {
      const chip = document.createElement('div');
      chip.className = 'saved-merchant-chip';

      const label = document.createElement('span');
      label.textContent = `${m.name} (${m.payeeId})`;

      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'chip-remove';
      rmBtn.textContent = '×';
      rmBtn.setAttribute('aria-label', `${t('merchant.remove')} ${m.name}`);
      rmBtn.addEventListener('click', () => {
        global.QRShieldMerchants.removeSavedMerchant(m.payeeId);
        renderSavedMerchants();
        if (currentAssessment) {
          processDecodedPayload(currentAssessment.parsed.raw, {
            existingHistoryId: currentHistoryId,
            skipScroll: true
          });
        }
      });

      chip.appendChild(label);
      chip.appendChild(rmBtn);
      container.appendChild(chip);
    });
  }

  function renderImpactStats() {
    const stats = global.QRShieldHistory.loadStats();
    const scansEl = document.getElementById('stat-scans-checked');
    const suspEl = document.getElementById('stat-suspicious-flagged');
    if (scansEl) scansEl.textContent = String(stats.scansChecked);
    if (suspEl) suspEl.textContent = String(stats.suspiciousFlagged);
  }

  function applyLanguage(lang) {
    currentLang = lang === 'hi' ? 'hi' : 'en';
    document.documentElement.lang = currentLang;
    try {
      global.localStorage.setItem(LANG_KEY, currentLang);
    } catch (_err) {
      // Ignore
    }

    const btnEn = document.getElementById('lang-en');
    const btnHi = document.getElementById('lang-hi');
    btnEn.classList.toggle('active', currentLang === 'en');
    btnHi.classList.toggle('active', currentLang === 'hi');
    btnEn.setAttribute('aria-pressed', String(currentLang === 'en'));
    btnHi.setAttribute('aria-pressed', String(currentLang === 'hi'));

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = global.QRShieldI18n.get(currentLang, key);
      if (typeof val === 'string') {
        el.textContent = val;
      }
    });

    const searchInput = document.getElementById('history-search');
    if (searchInput) {
      searchInput.placeholder = t('history.searchPlaceholder');
    }

    renderAwarenessCards();
    renderHistory();
    renderSavedMerchants();

    if (currentAssessment) {
      renderResult(currentAssessment, currentHistoryId);
    }
  }

  function bindEvents() {
    // Language buttons
    document.getElementById('lang-en').addEventListener('click', () => applyLanguage('en'));
    document.getElementById('lang-hi').addEventListener('click', () => applyLanguage('hi'));

    // Mobile nav toggle
    const menuBtn = document.getElementById('mobile-menu-btn');
    const mobileNav = document.getElementById('mobile-nav');
    menuBtn.addEventListener('click', () => {
      const isHidden = mobileNav.hidden;
      mobileNav.hidden = !isHidden;
      menuBtn.setAttribute('aria-expanded', String(isHidden));
    });
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.hidden = true;
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    // Result buttons
    document.getElementById('btn-scan-another').addEventListener('click', () => {
      document.getElementById('scanner').scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('btn-save-merchant').addEventListener('click', () => {
      if (!currentAssessment || !currentAssessment.parsed.pa) {
        showToast(t('toasts.cannotSaveNonUpi'));
        return;
      }
      const res = global.QRShieldMerchants.saveMerchant(
        currentAssessment.parsed.pn || currentAssessment.parsed.pa,
        currentAssessment.parsed.pa
      );
      if (res.ok) {
        showToast(t('toasts.merchantSaved'));
        renderSavedMerchants();
        processDecodedPayload(currentAssessment.parsed.raw, {
          existingHistoryId: currentHistoryId,
          skipScroll: true
        });
      } else if (res.reason === 'duplicate') {
        showToast(t('toasts.merchantAlreadySaved'));
      }
    });

    document.getElementById('btn-bookmark').addEventListener('click', () => {
      if (!currentHistoryId) return;
      const isNowBookmarked = global.QRShieldHistory.toggleBookmark(currentHistoryId);
      const btn = document.getElementById('btn-bookmark');
      btn.setAttribute('aria-pressed', String(isNowBookmarked));
      btn.textContent = isNowBookmarked ? t('result.bookmarked') : t('result.bookmark');
      showToast(isNowBookmarked ? t('toasts.bookmarkAdded') : t('toasts.bookmarkRemoved'));
      renderHistory();
    });

    // History tabs & search & clear
    document.querySelectorAll('[data-hist-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        currentHistoryTab = tab.getAttribute('data-hist-tab');
        document.querySelectorAll('[data-hist-tab]').forEach((el) => {
          const active = el === tab;
          el.classList.toggle('active', active);
          el.setAttribute('aria-selected', String(active));
        });
        renderHistory();
      });
    });

    document.getElementById('history-search').addEventListener('input', renderHistory);

    document.getElementById('clear-history-btn').addEventListener('click', () => {
      global.QRShieldHistory.clearAll();
      renderHistory();
      showToast(t('history.clearedToast'));
    });

    // Optional AI API Hook settings
    document.getElementById('ai-save-btn').addEventListener('click', () => {
      const endpoint = document.getElementById('ai-endpoint-input').value;
      const apiKey = document.getElementById('ai-key-input').value;
      const model = document.getElementById('ai-model-input').value;
      global.QRShieldAI.setLlmConfig({ endpoint, apiKey, model });
      const statusEl = document.getElementById('ai-hook-status');
      statusEl.textContent = global.QRShieldAI.hasLlmHook()
        ? t('ai.hookSaved')
        : t('ai.hookCleared');
    });
  }

  function init() {
    let savedLang = 'en';
    try {
      const stored = global.localStorage.getItem(LANG_KEY);
      if (stored === 'hi' || stored === 'en') savedLang = stored;
    } catch (_err) {
      // Ignore
    }

    global.QRShieldScanner.init({
      getLang: () => currentLang,
      onDecode: (rawText, meta) => {
        processDecodedPayload(rawText, meta);
      }
    });

    bindEvents();
    applyLanguage(savedLang);
    renderImpactStats();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
