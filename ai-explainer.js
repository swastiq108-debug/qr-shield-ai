/**
 * js/ai-explainer.js
 * Feature 5: AI explanation layer.
 * Rules do core detection first; AI explains findings in 1-3 simple sentences
 * in English or Hindi. Works 100% offline with a template generator, plus an
 * optional hook to call an OpenAI-compatible LLM API with automatic fallback.
 */
(function (global) {
  'use strict';

  const llmConfig = {
    endpoint: '',
    apiKey: '',
    model: 'gpt-4o-mini'
  };

  function setLlmConfig(cfg) {
    if (!cfg) return;
    llmConfig.endpoint = String(cfg.endpoint || '').trim();
    llmConfig.apiKey = String(cfg.apiKey || '').trim();
    llmConfig.model = String(cfg.model || 'gpt-4o-mini').trim() || 'gpt-4o-mini';
  }

  function hasLlmHook() {
    return Boolean(llmConfig.endpoint && llmConfig.apiKey);
  }

  function classifyUrlPattern(parsed, signals, lang) {
    if (!parsed.urlHost && !parsed.hasInvalidUrl) return '';
    const ids = new Set(signals.map((s) => s.id));

    if (lang === 'hi') {
      if (ids.has('url_shortener')) {
        return `URL वर्गीकरण: छोटा किया गया रीडायरेक्ट लिंक (${parsed.urlHost}) — असली गंतव्य छिपा है।`;
      }
      if (ids.has('lookalike_domain') || ids.has('punycode_domain')) {
        return `URL वर्गीकरण: संभावित नकली/मिलता-जुलता डोमेन (${parsed.urlHost})।`;
      }
      if (ids.has('ip_address_url')) {
        return `URL वर्गीकरण: सीधा IP पता लिंक (${parsed.urlHost}) — अनौपचारिक और उच्च जोखिम पैटर्न।`;
      }
      if (ids.has('non_https')) {
        return `URL वर्गीकरण: बिना एन्क्रिप्शन वाला HTTP वेब लिंक (${parsed.urlHost})।`;
      }
      if (ids.has('odd_tld')) {
        return `URL वर्गीकरण: असामान्य डोमेन एक्सटेंशन वाला वेब लिंक (${parsed.urlHost})।`;
      }
      return `URL वर्गीकरण: HTTPS वेब लिंक (${parsed.urlHost}) — खोलने से पहले डोमेन की जांच करें।`;
    }

    if (ids.has('url_shortener')) {
      return `URL classification: Shortened redirect link (${parsed.urlHost}) — real destination is hidden.`;
    }
    if (ids.has('lookalike_domain') || ids.has('punycode_domain')) {
      return `URL classification: Possible brand-impersonation or lookalike domain (${parsed.urlHost}).`;
    }
    if (ids.has('ip_address_url')) {
      return `URL classification: Direct IP-address host (${parsed.urlHost}) — common phishing pattern.`;
    }
    if (ids.has('non_https')) {
      return `URL classification: Unencrypted HTTP link (${parsed.urlHost}) — not suitable for payments.`;
    }
    if (ids.has('odd_tld')) {
      return `URL classification: Unusual top-level domain (${parsed.urlHost}) — treat with caution.`;
    }
    return `URL classification: Standard HTTPS web link (${parsed.urlHost}) — confirm the domain matches the sender.`;
  }

  /**
   * Offline template-based AI explanation generator (1-3 simple sentences).
   */
  function generateOfflineExplanation(assessment, lang) {
    const { parsed, signals, merchantCheck, verdict } = assessment;
    const ids = new Set(signals.map((s) => s.id));
    const displayPn = parsed.pn || (lang === 'hi' ? 'यह व्यापारी' : 'the merchant');
    const urlNote = classifyUrlPattern(parsed, signals, lang);

    if (lang === 'hi') {
      if (verdict === 'suspicious') {
        const parts = [];
        if (ids.has('personal_vpa_mismatch') || ids.has('merchant_reference_mismatch')) {
          parts.push(
            `यह QR किसी व्यक्तिगत खाते में भुगतान करता है, '${displayPn}' को नहीं। भुगतान से पहले दुकानदार से पुष्टि करें।`
          );
        }
        if (ids.has('receive_or_pin_trap')) {
          parts.push(
            'इसमें पैसे पाने, रिफंड या PIN दर्ज करने जैसी भाषा है — पैसे प्राप्त करने के लिए कभी QR स्कैन नहीं करना होता।'
          );
        }
        if (ids.has('high_amount')) {
          parts.push(
            `QR में ${parsed.cu || 'INR'} ${Number(parsed.am).toLocaleString('en-IN')} की बड़ी राशि पहले से भरी हुई है।`
          );
        }
        if (ids.has('url_shortener') || ids.has('lookalike_domain') || ids.has('non_https') || ids.has('ip_address_url')) {
          parts.push(
            `यह QR एक संदिग्ध वेब लिंक (${parsed.urlHost || 'अज्ञात पता'}) खोलता है जो नकली भुगतान पेज हो सकता है।`
          );
        }
        if (parts.length === 0) {
          const first = signals.find((s) => s.severity !== 'info');
          parts.push(first ? first.reasonHi : 'इस QR कोड में संदिग्ध संकेत मिले हैं।');
          parts.push('रुकें और भुगतान से पहले दुकानदार से सीधे विवरण कन्फर्म करें।');
        }
        return {
          text: parts.slice(0, 3).join(' '),
          urlClassification: urlNote,
          source: 'offline'
        };
      }

      if (verdict === 'no-obvious-risk') {
        return {
          text: `इस QR का प्रारूप सही है और यह संदर्भ डेटा में '${displayPn}' (${parsed.pa}) से मेल खाता है। फिर भी भुगतान करने से पहले दुकानदार से नाम कन्फर्म करें।`,
          urlClassification: urlNote,
          source: 'offline'
        };
      }

      // Unverified
      if (parsed.type === 'upi' || parsed.type === 'upi-collect') {
        return {
          text: `इस QR का UPI प्रारूप सामान्य दिखता है, लेकिन '${displayPn}' संदर्भ डेटा में नहीं मिला। भुगतान से पहले प्राप्तकर्ता का नाम दुकानदार से कन्फर्म करें।`,
          urlClassification: urlNote,
          source: 'offline'
        };
      }
      return {
        text: 'यह कोई सत्यापित भुगतान QR नहीं है। किसी भी लिंक पर जाने या जानकारी साझा करने से पहले स्रोत की जांच करें।',
        urlClassification: urlNote,
        source: 'offline'
      };
    }

    // English
    if (verdict === 'suspicious') {
      const parts = [];
      if (ids.has('personal_vpa_mismatch') || ids.has('merchant_reference_mismatch')) {
        parts.push(
          `This QR pays a personal account, not '${displayPn}'. Confirm with the shopkeeper before paying.`
        );
      }
      if (ids.has('receive_or_pin_trap')) {
        parts.push(
          'It uses wording about receiving money, refunds, or entering a PIN — you never need to scan a QR to receive money.'
        );
      }
      if (ids.has('high_amount')) {
        parts.push(
          `It also pre-fills a large amount of ${parsed.cu || 'INR'} ${Number(parsed.am).toLocaleString('en-IN')}.`
        );
      }
      if (ids.has('url_shortener') || ids.has('lookalike_domain') || ids.has('non_https') || ids.has('ip_address_url')) {
        parts.push(
          `This QR points to a suspicious web link (${parsed.urlHost || 'unknown host'}) that could be a phishing page.`
        );
      }
      if (parts.length === 0) {
        const first = signals.find((s) => s.severity !== 'info');
        parts.push(first ? first.reasonEn : 'Suspicious signals were detected in this QR code.');
        parts.push('Stop and verify the payee details directly before sending money.');
      }
      return {
        text: parts.slice(0, 3).join(' '),
        urlClassification: urlNote,
        source: 'offline'
      };
    }

    if (verdict === 'no-obvious-risk') {
      return {
        text: `The QR format looks consistent and matches '${displayPn}' (${parsed.pa}) in reference data. Still confirm the payee name with the merchant before paying.`,
        urlClassification: urlNote,
        source: 'offline'
      };
    }

    if (parsed.type === 'upi' || parsed.type === 'upi-collect') {
      return {
        text: `The UPI format shows no obvious red flags, but '${displayPn}' was not found in reference merchant data. Confirm the payee name directly with the merchant before paying.`,
        urlClassification: urlNote,
        source: 'offline'
      };
    }

    return {
      text: 'This QR is not a verified payment merchant record. Check where the content came from before opening links or acting on it.',
      urlClassification: urlNote,
      source: 'offline'
    };
  }

  /**
   * Sanitize external LLM text so it never violates the Critical Honesty Rule.
   */
  function enforceHonestyRules(text) {
    return String(text || '')
      .replace(/\b100%\s*secure\b/gi, 'free of obvious red flags')
      .replace(/\bverified\s*safe\b/gi, 'matched in reference data')
      .replace(/\bgenuine\b/gi, 'consistent with reference data')
      .replace(/\bsafe\b/gi, 'no obvious risk detected');
  }

  /**
   * Generate explanation asynchronously: uses optional LLM API if configured,
   * otherwise falls back immediately to the offline template engine.
   */
  async function generateExplanation(assessment, lang) {
    const offline = generateOfflineExplanation(assessment, lang);
    if (!hasLlmHook()) {
      return offline;
    }

    try {
      const targetLang = lang === 'hi' ? 'Hindi (Devanagari)' : 'simple English';
      const prompt = [
        `You are QR Shield AI. Explain these QR check findings in 1 to 3 very short, clear sentences in ${targetLang}.`,
        'CRITICAL RULE: NEVER say "Safe", "Genuine", "Verified safe", or "100% secure". Always advise confirming the payee name with the merchant.',
        `Verdict: ${assessment.verdict}`,
        `Type: ${assessment.parsed.type}, Payee Name: ${assessment.parsed.pn || 'N/A'}, Payee ID: ${assessment.parsed.pa || 'N/A'}, Amount: ${assessment.parsed.am || 'N/A'}, Host: ${assessment.parsed.urlHost || 'N/A'}`,
        `Signals: ${assessment.signals.map((s) => `${s.severity}: ${s.titleEn}`).join('; ') || 'none'}`
      ].join('\n');

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(llmConfig.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${llmConfig.apiKey}`
        },
        body: JSON.stringify({
          model: llmConfig.model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          max_tokens: 140
        }),
        signal: controller.signal
      });

      clearTimeout(timer);

      if (!response.ok) {
        return offline;
      }

      const data = await response.json();
      const content =
        data &&
        data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content;

      if (!content || !content.trim()) {
        return offline;
      }

      return {
        text: enforceHonestyRules(content.trim()),
        urlClassification: offline.urlClassification,
        source: 'api'
      };
    } catch (_err) {
      // Automatic fallback to offline template engine if API fails
      return offline;
    }
  }

  global.QRShieldAI = {
    setLlmConfig,
    hasLlmHook,
    generateOfflineExplanation,
    generateExplanation
  };
})(window);
