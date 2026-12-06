/**
 * js/analyzer.js
 * Feature 2 (QR Analyzer) + Feature 3 (Rule-based Risk Assessment Engine).
 * Runs rules first, before the AI explanation layer.
 * Never outputs a numeric "safety" percentage or claims "Safe"/"Genuine".
 */
(function (global) {
  'use strict';

  const SHORTENER_HOSTS = [
    'bit.ly',
    'tinyurl.com',
    't.co',
    'goo.gl',
    'ow.ly',
    'rb.gy',
    'cutt.ly',
    'is.gd',
    'shorturl.at',
    'rebrand.ly',
    'tiny.cc',
    'buff.ly',
    'surl.li',
    'v.gd'
  ];

  const ODD_TLDS = [
    'xyz',
    'top',
    'click',
    'tk',
    'ml',
    'ga',
    'cf',
    'gq',
    'work',
    'buzz',
    'loan',
    'win',
    'icu',
    'vip',
    'support',
    'cam',
    'cfd'
  ];

  const REDIRECT_PARAMS = ['redirect', 'redirect_uri', 'url', 'next', 'target', 'dest', 'destination', 'return', 'redir', 'goto'];

  const BRAND_KEYWORDS = [
    { brand: 'paytm', official: ['paytm.com', 'paytmbank.com'] },
    { brand: 'phonepe', official: ['phonepe.com'] },
    { brand: 'gpay', official: ['pay.google.com', 'google.com'] },
    { brand: 'googlepay', official: ['pay.google.com', 'google.com'] },
    { brand: 'bhim', official: ['bhimupi.org.in', 'npci.org.in'] },
    { brand: 'npci', official: ['npci.org.in'] },
    { brand: 'sbi', official: ['onlinesbi.sbi', 'sbi.co.in'] },
    { brand: 'hdfc', official: ['hdfcbank.com'] },
    { brand: 'icici', official: ['icicibank.com'] },
    { brand: 'axis', official: ['axisbank.com'] },
    { brand: 'amazon', official: ['amazon.in', 'amazon.com'] },
    { brand: 'flipkart', official: ['flipkart.com'] }
  ];

  const RECEIVE_OR_PIN_PATTERNS = [
    /\benter\s*(your\s*)?(upi\s*)?pin\b/i,
    /\bupi\s*pin\b/i,
    /\bmpin\b/i,
    /\botp\b/i,
    /\bto\s*receive\b/i,
    /\breceive\s*(money|payment|refund|cashback|prize|amount)\b/i,
    /\bclaim\s*(refund|prize|reward|cashback|lottery)\b/i,
    /\bcollect\s*request\b/i,
    /\bkyc\s*(update|verify|expired|suspended)\b/i
  ];

  const BUSINESS_NAME_WORDS = [
    'cafe',
    'store',
    'mart',
    'shop',
    'restaurant',
    'hotel',
    'pharmacy',
    'medplus',
    'traders',
    'enterprises',
    'bakery',
    'kitchen',
    'salon',
    'clinic',
    'hospital',
    'motors',
    'services',
    'pvt',
    'ltd',
    'llp',
    'tea',
    'stall',
    'grocery',
    'organics',
    'depot',
    'electronics',
    'studio',
    'jewellers',
    'aroma'
  ];

  const HIGH_AMOUNT_THRESHOLD = 10000;
  const ELEVATED_AMOUNT_THRESHOLD = 5000;

  function safeDecode(val) {
    if (!val) return '';
    try {
      return decodeURIComponent(String(val).replace(/\+/g, ' ')).trim();
    } catch (_err) {
      return String(val).trim();
    }
  }

  function extractUrlFromText(text) {
    const match = String(text || '').match(/https?:\/\/[^\s"'<>]+/i);
    return match ? match[0] : '';
  }

  /**
   * Parse decoded QR text into structured fields.
   */
  function parseQRPayload(rawText) {
    const raw = String(rawText || '').trim();
    const lower = raw.toLowerCase();

    const parsed = {
      raw,
      type: 'text', // 'upi' | 'upi-collect' | 'url' | 'text'
      scheme: '',
      pa: '',
      pn: '',
      am: '',
      cu: '',
      tn: '',
      urlHost: '',
      urlFull: '',
      urlProtocol: '',
      hasInvalidUrl: false,
      extraParams: {}
    };

    if (!raw) return parsed;

    // 1. UPI URI (upi://pay?... or upi://collect?...)
    if (lower.startsWith('upi://')) {
      const afterScheme = raw.slice(6);
      const qIndex = afterScheme.indexOf('?');
      const action = (qIndex >= 0 ? afterScheme.slice(0, qIndex) : afterScheme).toLowerCase();
      parsed.scheme = action;
      parsed.type = action === 'collect' ? 'upi-collect' : 'upi';

      const queryStr = qIndex >= 0 ? afterScheme.slice(qIndex + 1) : '';
      const params = new URLSearchParams(queryStr);

      parsed.pa = safeDecode(params.get('pa') || '');
      parsed.pn = safeDecode(params.get('pn') || '');
      parsed.am = safeDecode(params.get('am') || '');
      parsed.cu = safeDecode(params.get('cu') || '');
      parsed.tn = safeDecode(params.get('tn') || '');

      params.forEach((value, key) => {
        parsed.extraParams[key.toLowerCase()] = safeDecode(value);
      });

      // Check if a URL is embedded in 'url' param or 'tn'
      const embeddedUrl = parsed.extraParams.url || extractUrlFromText(parsed.tn);
      if (embeddedUrl) {
        try {
          const u = new URL(embeddedUrl);
          parsed.urlFull = u.href;
          parsed.urlHost = u.hostname.toLowerCase();
          parsed.urlProtocol = u.protocol.replace(':', '').toLowerCase();
        } catch (_err) {
          parsed.urlFull = embeddedUrl;
          parsed.hasInvalidUrl = true;
        }
      }
      return parsed;
    }

    // 2. Web URL (http://, https://, or domain-like string starting with www.)
    if (lower.startsWith('http://') || lower.startsWith('https://') || /^www\.[a-z0-9.-]+\.[a-z]{2,}/i.test(raw)) {
      parsed.type = 'url';
      const normalizedUrl = lower.startsWith('www.') ? `https://${raw}` : raw;
      try {
        const u = new URL(normalizedUrl);
        parsed.urlFull = u.href;
        parsed.urlHost = u.hostname.toLowerCase();
        parsed.urlProtocol = u.protocol.replace(':', '').toLowerCase();
        u.searchParams.forEach((value, key) => {
          parsed.extraParams[key.toLowerCase()] = safeDecode(value);
        });
      } catch (_err) {
        parsed.urlFull = raw;
        parsed.hasInvalidUrl = true;
      }
      return parsed;
    }

    // 3. Plain text (check if a URL is embedded inside text)
    parsed.type = 'text';
    const textUrl = extractUrlFromText(raw);
    if (textUrl) {
      try {
        const u = new URL(textUrl);
        parsed.urlFull = u.href;
        parsed.urlHost = u.hostname.toLowerCase();
        parsed.urlProtocol = u.protocol.replace(':', '').toLowerCase();
      } catch (_err) {
        parsed.hasInvalidUrl = true;
      }
    }

    return parsed;
  }

  function isIpAddressHost(host) {
    if (!host) return false;
    const clean = host.replace(/^\[|\]$/g, '');
    const ipv4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
    const ipv6 = /^[0-9a-f:]+$/i;
    return ipv4.test(clean) || (clean.includes(':') && ipv6.test(clean));
  }

  function hasLookalikeBrand(host) {
    if (!host) return null;
    for (let i = 0; i < BRAND_KEYWORDS.length; i += 1) {
      const entry = BRAND_KEYWORDS[i];
      if (host.includes(entry.brand)) {
        const isOfficial = entry.official.some(
          (dom) => host === dom || host.endsWith('.' + dom)
        );
        if (!isOfficial) {
          return entry.brand;
        }
      }
    }
    // Common visual typosquatting substitutions
    if (/payt[mn]m|ph0nepe|g00gle|g-?pay-|upi-?verify|kyc-?update/i.test(host)) {
      return 'payment-brand';
    }
    return null;
  }

  function looksLikePersonalVpaForBusiness(pn, pa) {
    if (!pn || !pa) return false;
    const pnLower = pn.toLowerCase();
    const localPart = pa.split('@')[0].toLowerCase();

    const isBusinessName = BUSINESS_NAME_WORDS.some((w) => pnLower.includes(w));
    if (!isBusinessName) return false;

    // Mobile number VPA
    if (/^\d{10}$/.test(localPart)) {
      return true;
    }

    // Extract meaningful tokens from business name (length >= 3)
    const tokens = pnLower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !['the', 'and', 'pvt', 'ltd'].includes(t));

    const hasTokenOverlap = tokens.some((t) => localPart.includes(t));

    // If VPA has trailing digits or personal-looking pattern and shares ZERO tokens with business name
    const hasDigits = /\d{2,}/.test(localPart);
    if (!hasTokenOverlap && (hasDigits || localPart.length >= 4)) {
      return true;
    }
    return false;
  }

  function inspectUrlSignals(parsed, signals) {
    const host = parsed.urlHost;
    if (!host && parsed.hasInvalidUrl) {
      signals.push({
        id: 'malformed_url',
        severity: 'high',
        titleEn: 'Malformed URL',
        titleHi: 'खराब या अमान्य URL',
        reasonEn: 'The QR contains a broken or malformed web link that cannot be parsed safely.',
        reasonHi: 'इस QR में टूटा हुआ या अमान्य वेब लिंक है।'
      });
      return;
    }
    if (!host) return;

    // Shortener check
    const isShortener = SHORTENER_HOSTS.some((s) => host === s || host.endsWith('.' + s));
    if (isShortener) {
      signals.push({
        id: 'url_shortener',
        severity: 'high',
        titleEn: 'Shortened URL hides real destination',
        titleHi: 'छोटा URL असली वेबसाइट छुपाता है',
        reasonEn: `Link uses a URL shortener (${host}), hiding where it actually redirects.`,
        reasonHi: `यह लिंक URL शॉर्टनर (${host}) का उपयोग करता है, जिससे असली पता छुप जाता है।`
      });
    }

    // Redirect parameters
    const foundRedirectParam = REDIRECT_PARAMS.find((p) =>
      Object.prototype.hasOwnProperty.call(parsed.extraParams, p)
    );
    if (foundRedirectParam) {
      signals.push({
        id: 'unexpected_redirect',
        severity: 'medium',
        titleEn: 'Redirect parameter detected',
        titleHi: 'रीडायरेक्ट पैरामीटर मिला',
        reasonEn: `URL includes a "${foundRedirectParam}=" redirect parameter that may send you to another site.`,
        reasonHi: `URL में "${foundRedirectParam}=" रीडायरेक्ट पैरामीटर है जो किसी अन्य साइट पर भेज सकता है।`
      });
    }

    // Non-HTTPS
    if (parsed.urlProtocol === 'http') {
      signals.push({
        id: 'non_https',
        severity: 'high',
        titleEn: 'Unencrypted HTTP link',
        titleHi: 'असुरक्षित HTTP लिंक (HTTPS नहीं)',
        reasonEn: 'Link uses plain HTTP instead of HTTPS. Legitimate payment sites use HTTPS.',
        reasonHi: 'लिंक HTTPS के बजाय सामान्य HTTP का उपयोग करता है।'
      });
    }

    // IP address URL
    if (isIpAddressHost(host)) {
      signals.push({
        id: 'ip_address_url',
        severity: 'high',
        titleEn: 'Raw IP address instead of domain',
        titleHi: 'डोमेन नाम के बजाय IP पता',
        reasonEn: `Link points directly to an IP address (${host}), a common phishing pattern.`,
        reasonHi: `लिंक सीधे IP पते (${host}) पर जाता है, जो फ़िशिंग का आम संकेत है।`
      });
    }

    // Punycode / lookalike domain
    if (host.includes('xn--')) {
      signals.push({
        id: 'punycode_domain',
        severity: 'high',
        titleEn: 'Lookalike internationalized domain (Punycode)',
        titleHi: 'मिलता-जुलता नकली डोमेन (Punycode)',
        reasonEn: `Domain (${host}) uses punycode encoding, often used to imitate trusted websites.`,
        reasonHi: `डोमेन (${host}) में पनीकोड एन्कोडिंग है, जिसका उपयोग नकली साइट बनाने में होता है।`
      });
    }

    const lookalikeBrand = hasLookalikeBrand(host);
    if (lookalikeBrand) {
      signals.push({
        id: 'lookalike_domain',
        severity: 'high',
        titleEn: 'Possible lookalike brand domain',
        titleHi: 'नकली मिलता-जुलता ब्रांड डोमेन',
        reasonEn: `Domain "${host}" mentions "${lookalikeBrand}" but is not its official domain.`,
        reasonHi: `डोमेन "${host}" में "${lookalikeBrand}" का नाम है पर यह आधिकारिक डोमेन नहीं है।`
      });
    }

    // Odd TLD
    const tld = host.split('.').pop();
    if (tld && ODD_TLDS.includes(tld)) {
      signals.push({
        id: 'odd_tld',
        severity: 'medium',
        titleEn: 'Unusual domain extension',
        titleHi: 'असामान्य डोमेन एक्सटेंशन',
        reasonEn: `Domain ends in ".${tld}", which is frequently abused in phishing campaigns.`,
        reasonHi: `डोमेन ".${tld}" पर समाप्त होता है, जिसका दुरुपयोग फ़िशिंग में अधिक होता है।`
      });
    }
  }

  /**
   * Run all rule-based checks and combine with merchant check into a verdict.
   */
  function assessRisk(rawText) {
    const parsed = parseQRPayload(rawText);
    const signals = [];

    // 1. URL checks (for URLs or embedded URLs)
    inspectUrlSignals(parsed, signals);

    // 2. UPI-specific structural & fraud checks
    if (parsed.type === 'upi' || parsed.type === 'upi-collect') {
      if (parsed.type === 'upi-collect' || parsed.scheme !== 'pay') {
        signals.push({
          id: 'upi_not_pay',
          severity: 'high',
          titleEn: 'Non-standard UPI action (Collect / Unknown)',
          titleHi: 'असामान्य UPI अनुरोध (Collect / अज्ञात)',
          reasonEn: `QR uses "upi://${parsed.scheme || '?'}" instead of standard "upi://pay". Be extra careful of collect/request traps.`,
          reasonHi: `QR सामान्य "upi://pay" के बजाय "upi://${parsed.scheme || '?'}" का उपयोग करता है।`
        });
      }

      if (!parsed.pa) {
        signals.push({
          id: 'missing_pa',
          severity: 'high',
          titleEn: 'Missing Payee ID (pa)',
          titleHi: 'प्राप्तकर्ता ID (pa) गायब है',
          reasonEn: 'Payment QR is missing a Payee VPA address (pa), making the link malformed.',
          reasonHi: 'भुगतान QR में Payee ID (pa) नहीं है, जो अमान्य प्रारूप है।'
        });
      } else if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(parsed.pa)) {
        signals.push({
          id: 'malformed_pa',
          severity: 'high',
          titleEn: 'Malformed Payee ID (pa)',
          titleHi: 'अमान्य Payee ID (pa)',
          reasonEn: `Payee ID "${parsed.pa}" does not match a valid UPI ID format (name@bank).`,
          reasonHi: `Payee ID "${parsed.pa}" सही UPI प्रारूप (name@bank) में नहीं है।`
        });
      }

      if (!parsed.pn) {
        signals.push({
          id: 'missing_pn',
          severity: 'medium',
          titleEn: 'Missing Payee Name (pn)',
          titleHi: 'प्राप्तकर्ता नाम (pn) गायब है',
          reasonEn: 'No payee display name is included in the QR, so it is harder to verify who receives the money.',
          reasonHi: 'QR में प्राप्तकर्ता का नाम नहीं है, जिससे असली प्राप्तकर्ता की पहचान कठिन है।'
        });
      }

      // Amount checks
      if (parsed.am !== '') {
        const amt = Number(parsed.am);
        if (!Number.isFinite(amt) || amt <= 0) {
          signals.push({
            id: 'invalid_amount',
            severity: 'high',
            titleEn: 'Invalid pre-filled amount',
            titleHi: 'अमान्य पूर्व-भरी राशि',
            reasonEn: `Pre-filled amount "${parsed.am}" is invalid.`,
            reasonHi: `पूर्व-भरी राशि "${parsed.am}" अमान्य है।`
          });
        } else if (amt >= HIGH_AMOUNT_THRESHOLD) {
          signals.push({
            id: 'high_amount',
            severity: 'high',
            titleEn: 'Unusually high pre-filled amount',
            titleHi: 'असामान्य रूप से बड़ी पूर्व-भरी राशि',
            reasonEn: `QR pre-fills a large amount (${parsed.cu || 'INR'} ${amt.toLocaleString('en-IN')}). Scammers lock high amounts hoping users do not check.`,
            reasonHi: `QR में बड़ी राशि (${parsed.cu || 'INR'} ${amt.toLocaleString('en-IN')}) पहले से भरी है। भुगतान से पहले इसे ध्यान से जांचें।`
          });
        } else if (amt >= ELEVATED_AMOUNT_THRESHOLD) {
          signals.push({
            id: 'elevated_amount',
            severity: 'medium',
            titleEn: 'Elevated pre-filled amount',
            titleHi: 'अधिक पूर्व-भरी राशि',
            reasonEn: `QR includes a pre-filled amount of ${parsed.cu || 'INR'} ${amt.toLocaleString('en-IN')}. Confirm this exact amount before paying.`,
            reasonHi: `QR में ${parsed.cu || 'INR'} ${amt.toLocaleString('en-IN')} की राशि पहले से भरी है। पुष्टि के बाद ही भुगतान करें।`
          });
        }
      }

      // Personal VPA vs Business Name mismatch
      if (looksLikePersonalVpaForBusiness(parsed.pn, parsed.pa)) {
        signals.push({
          id: 'personal_vpa_mismatch',
          severity: 'high',
          titleEn: 'Business name paired with personal-looking Payee ID',
          titleHi: 'दुकान के नाम पर व्यक्तिगत जैसा Payee ID',
          reasonEn: `Display name "${parsed.pn}" looks like a business, while Payee ID "${parsed.pa}" looks like an unrelated personal account.`,
          reasonHi: `प्रदर्शित नाम "${parsed.pn}" किसी दुकान जैसा है, लेकिन Payee ID "${parsed.pa}" किसी व्यक्तिगत खाते जैसी लगती है।`
        });
      }
    }

    // 3. Receive money / PIN scam language check across full payload & note
    const textToInspect = `${parsed.tn} ${parsed.pn} ${parsed.raw}`;
    const hasReceiveOrPinTrap = RECEIVE_OR_PIN_PATTERNS.some((rx) => rx.test(textToInspect));
    if (hasReceiveOrPinTrap) {
      signals.push({
        id: 'receive_or_pin_trap',
        severity: 'high',
        titleEn: 'Asks to "receive" money or enter PIN/OTP',
        titleHi: '"पैसे पाने" या PIN/OTP दर्ज करने का झांसा',
        reasonEn: 'QR mentions receiving money, refund/prize claims, or entering a PIN/OTP. You never scan a QR or enter a PIN to receive money.',
        reasonHi: 'QR में पैसे पाने, रिफंड/इनाम या PIN/OTP का उल्लेख है। पैसे प्राप्त करने के लिए कभी QR स्कैन या PIN दर्ज नहीं करना होता।'
      });
    }

    // 4. Merchant Verification (Feature 4)
    const merchantCheck = global.QRShieldMerchants
      ? global.QRShieldMerchants.compareMerchant(parsed)
      : { status: 'not_found', matchedRecord: null, messageEn: '', messageHi: '' };

    if (merchantCheck.status === 'mismatch') {
      signals.push({
        id: 'merchant_reference_mismatch',
        severity: 'high',
        titleEn: 'Merchant reference mismatch',
        titleHi: 'व्यापारी संदर्भ डेटा से बेमेल',
        reasonEn: merchantCheck.messageEn,
        reasonHi: merchantCheck.messageHi
      });
    } else if (merchantCheck.status === 'match') {
      signals.push({
        id: 'merchant_reference_match',
        severity: 'info',
        titleEn: 'Matched in reference data',
        titleHi: 'संदर्भ डेटा में मिलान मिला',
        reasonEn: merchantCheck.messageEn,
        reasonHi: merchantCheck.messageHi
      });
    }

    // 5. Verdict combination (NO numeric safety percentage, NO "Safe"/"Genuine")
    const hasHigh = signals.some((s) => s.severity === 'high');
    const hasMedium = signals.some((s) => s.severity === 'medium');

    let verdict = 'unverified';
    if (hasHigh || hasMedium || merchantCheck.status === 'mismatch') {
      verdict = 'suspicious';
    } else if (
      (parsed.type === 'upi' || parsed.type === 'upi-collect') &&
      merchantCheck.status === 'match'
    ) {
      verdict = 'no-obvious-risk';
    } else if (parsed.type === 'url' && parsed.urlProtocol === 'https' && signals.length === 0) {
      // Plain HTTPS URL not in merchant registry: neutral unverified state
      verdict = 'unverified';
    } else {
      verdict = 'unverified';
    }

    return {
      parsed,
      signals,
      merchantCheck,
      verdict
    };
  }

  global.QRShieldAnalyzer = {
    parseQRPayload,
    assessRisk
  };
})(window);
