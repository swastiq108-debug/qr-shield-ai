/**
 * js/merchants.js
 * Mock trusted reference merchant JSON dataset + localStorage user-saved merchants.
 * Clearly labeled as demo/reference data; production systems would use official
 * bank or payment-network merchant registries.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'qr_shield_saved_merchants_v1';

  // Built-in demo/reference dataset (mock JSON)
  const REFERENCE_MERCHANTS = [
    {
      name: 'FreshMart Grocery',
      payeeId: 'freshmart.grocer@okicici',
      category: 'Grocery & Essentials',
      source: 'reference'
    },
    {
      name: 'Cafe Aroma',
      payeeId: 'cafearoma.official@okicici',
      category: 'Cafe & Bakery',
      source: 'reference'
    },
    {
      name: 'Metro MedPlus Pharmacy',
      payeeId: 'metromedplus@hdfcbank',
      category: 'Pharmacy',
      source: 'reference'
    },
    {
      name: 'City Book Depot',
      payeeId: 'citybooks.store@sbi',
      category: 'Books & Stationery',
      source: 'reference'
    },
    {
      name: 'GreenLeaf Organics',
      payeeId: 'greenleaf.pay@axisbank',
      category: 'Organic Store',
      source: 'reference'
    }
  ];

  function normalize(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function getSavedMerchants() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function persistSavedMerchants(list) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_err) {
      // Ignore storage quota errors gracefully
    }
  }

  function saveMerchant(name, payeeId) {
    const cleanPa = String(payeeId || '').trim();
    if (!cleanPa) {
      return { ok: false, reason: 'missing_pa' };
    }
    const cleanPn = String(name || cleanPa).trim();
    const saved = getSavedMerchants();
    const exists = saved.some((m) => normalize(m.payeeId) === normalize(cleanPa));
    if (exists) {
      return { ok: false, reason: 'duplicate' };
    }
    saved.unshift({
      name: cleanPn,
      payeeId: cleanPa,
      category: 'Saved Merchant',
      source: 'user',
      savedAt: new Date().toISOString()
    });
    persistSavedMerchants(saved);
    return { ok: true };
  }

  function removeSavedMerchant(payeeId) {
    const target = normalize(payeeId);
    const updated = getSavedMerchants().filter((m) => normalize(m.payeeId) !== target);
    persistSavedMerchants(updated);
  }

  function getAllMerchants() {
    return [...getSavedMerchants(), ...REFERENCE_MERCHANTS];
  }

  /**
   * Compare decoded payee (pa, pn) against reference + user-saved merchants.
   * Returns:
   * - status: 'match' | 'mismatch' | 'not_found' | 'not_applicable'
   * - matchedRecord, mismatchReason, source
   */
  function compareMerchant(parsed) {
    if (!parsed || parsed.type === 'url' || parsed.type === 'text') {
      return {
        status: 'not_applicable',
        matchedRecord: null,
        messageEn: 'Merchant reference check applies to UPI payment QR codes.',
        messageHi: 'व्यापारी संदर्भ जांच UPI भुगतान QR कोड पर लागू होती है।'
      };
    }

    const pa = normalize(parsed.pa);
    const pn = normalize(parsed.pn);

    if (!pa) {
      return {
        status: 'not_found',
        matchedRecord: null,
        messageEn: 'No Payee ID (pa) present to compare against reference data.',
        messageHi: 'संदर्भ डेटा से मिलान करने के लिए कोई Payee ID (pa) मौजूद नहीं है।'
      };
    }

    const catalog = getAllMerchants();

    // 1. Check exact Payee ID match
    const byPa = catalog.find((m) => normalize(m.payeeId) === pa);
    if (byPa) {
      const refName = normalize(byPa.name);
      // Allow match if pn is absent or reasonably matches reference name
      const namesCompatible =
        !pn || refName === pn || refName.includes(pn) || pn.includes(refName);

      if (namesCompatible) {
        const originEn = byPa.source === 'user' ? 'your saved merchants' : 'demo reference data';
        const originHi = byPa.source === 'user' ? 'आपके सहेजे गए व्यापारियों' : 'डेमो संदर्भ डेटा';
        return {
          status: 'match',
          source: byPa.source,
          matchedRecord: byPa,
          messageEn: `Payee "${byPa.name}" (${byPa.payeeId}) matches ${originEn}. Still confirm with the merchant before paying.`,
          messageHi: `प्राप्तकर्ता "${byPa.name}" (${byPa.payeeId}) ${originHi} से मेल खाता है। भुगतान से पहले व्यापारी से पुष्टि जरूर करें।`
        };
      }

      return {
        status: 'mismatch',
        source: byPa.source,
        matchedRecord: byPa,
        messageEn: `Payee ID "${parsed.pa}" belongs to "${byPa.name}" in reference data, but QR displays "${parsed.pn}".`,
        messageHi: `Payee ID "${parsed.pa}" संदर्भ डेटा में "${byPa.name}" की है, लेकिन QR पर नाम "${parsed.pn}" दिख रहा है।`
      };
    }

    // 2. Check if Payee Name matches a known reference merchant but with a DIFFERENT Payee ID
    if (pn) {
      const byPn = catalog.find((m) => {
        const refName = normalize(m.name);
        return refName === pn || (pn.length >= 5 && (refName.includes(pn) || pn.includes(refName)));
      });
      if (byPn) {
        return {
          status: 'mismatch',
          source: byPn.source,
          matchedRecord: byPn,
          messageEn: `QR shows "${parsed.pn}", but reference data lists "${byPn.name}" under "${byPn.payeeId}", not "${parsed.pa}".`,
          messageHi: `QR "${parsed.pn}" दिखाता है, लेकिन संदर्भ डेटा में "${byPn.name}" की ID "${byPn.payeeId}" दर्ज है, "${parsed.pa}" नहीं।`
        };
      }
    }

    return {
      status: 'not_found',
      matchedRecord: null,
      messageEn: 'Payee not found in demo reference data or your saved merchants. Treated as Unverified.',
      messageHi: 'प्राप्तकर्ता डेमो संदर्भ डेटा या आपके सहेजे गए व्यापारियों में नहीं मिला। इसे असत्यापित माना गया है।'
    };
  }

  global.QRShieldMerchants = {
    REFERENCE_MERCHANTS,
    getSavedMerchants,
    saveMerchant,
    removeSavedMerchant,
    compareMerchant
  };
})(window);
