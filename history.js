/**
 * js/history.js
 * Feature 6: On-device Scan History & Bookmarks stored ONLY in localStorage.
 * Also maintains local Impact counters (scans checked, suspicious QRs flagged).
 * Never stores payment credentials, PINs, OTPs, or passwords.
 */
(function (global) {
  'use strict';

  const HISTORY_KEY = 'qr_shield_scan_history_v1';
  const STATS_KEY = 'qr_shield_impact_stats_v1';
  const MAX_HISTORY_ITEMS = 60;

  function sanitizeSensitiveText(raw) {
    return String(raw || '').replace(
      /([?&](?:pin|mpin|upi_pin|otp|password|pass|cvv|secret|token)=)[^&]*/gi,
      '$1[REDACTED]'
    );
  }

  function loadHistory() {
    try {
      const raw = global.localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      global.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
    } catch (_err) {
      // Ignore storage quota errors gracefully
    }
  }

  function loadStats() {
    try {
      const raw = global.localStorage.getItem(STATS_KEY);
      if (!raw) return { scansChecked: 0, suspiciousFlagged: 0 };
      const parsed = JSON.parse(raw);
      return {
        scansChecked: Number(parsed.scansChecked) || 0,
        suspiciousFlagged: Number(parsed.suspiciousFlagged) || 0
      };
    } catch (_err) {
      return { scansChecked: 0, suspiciousFlagged: 0 };
    }
  }

  function saveStats(stats) {
    try {
      global.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch (_err) {
      // Ignore storage quota errors gracefully
    }
  }

  function recordScan(assessment) {
    const { parsed, signals, verdict } = assessment;
    const entry = {
      id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      verdict,
      type: parsed.type,
      pa: parsed.pa || '',
      pn: parsed.pn || '',
      am: parsed.am || '',
      cu: parsed.cu || '',
      urlHost: parsed.urlHost || '',
      raw: sanitizeSensitiveText(parsed.raw),
      signalsCount: signals.filter((s) => s.severity !== 'info').length,
      bookmarked: false
    };

    const items = loadHistory();
    items.unshift(entry);
    saveHistory(items);

    // Update local impact counters
    const stats = loadStats();
    stats.scansChecked += 1;
    if (verdict === 'suspicious') {
      stats.suspiciousFlagged += 1;
    }
    saveStats(stats);

    return entry;
  }

  function toggleBookmark(id) {
    const items = loadHistory();
    let updatedState = false;
    const next = items.map((item) => {
      if (item.id === id) {
        updatedState = !item.bookmarked;
        return { ...item, bookmarked: updatedState };
      }
      return item;
    });
    saveHistory(next);
    return updatedState;
  }

  function deleteItem(id) {
    const next = loadHistory().filter((item) => item.id !== id);
    saveHistory(next);
  }

  function clearAll() {
    saveHistory([]);
  }

  function getById(id) {
    return loadHistory().find((item) => item.id === id) || null;
  }

  global.QRShieldHistory = {
    loadHistory,
    loadStats,
    recordScan,
    toggleBookmark,
    deleteItem,
    clearAll,
    getById
  };
})(window);
