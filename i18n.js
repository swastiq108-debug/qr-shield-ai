/**
 * js/i18n.js
 * Bilingual dictionary (English & Hindi) for QR Shield AI.
 * Follows the Critical Honesty Rule: never claims "Safe", "Genuine",
 * "Verified safe", or "100% secure" in either language.
 */
(function (global) {
  'use strict';

  const DICT = {
    en: {
      a11y: {
        skipToScanner: 'Skip to QR scanner'
      },
      nav: {
        howItWorks: 'How It Works',
        scanner: 'Scanner',
        awareness: 'Fraud Tips',
        history: 'History',
        impact: 'Impact',
        about: 'About'
      },
      hero: {
        tag: 'AI Innovation',
        privacyPill: '100% On-Device Processing',
        headline: 'Check the QR before you pay.',
        subheadline: 'AI-powered fake QR code detection',
        description:
          'Inspect payment QR codes for tampered links, personal-account mismatches, and common scam patterns before sending money — directly in your browser.',
        primaryBtn: 'Scan a QR code',
        secondaryBtn: 'How it works'
      },
      disclaimer: {
        standing:
          'A valid payment address can still belong to a fraudster. Always confirm the payee name with the merchant.'
      },
      badges: {
        noObviousRisk: 'No obvious risk',
        unverified: 'Unverified',
        suspicious: 'Suspicious'
      },
      verdicts: {
        'no-obvious-risk': {
          title: 'No obvious risk detected',
          subtext: 'Proceed only after verifying the payment details.',
          action: 'Confirm the payee name and amount with the merchant before paying.'
        },
        unverified: {
          title: 'Unverified merchant',
          subtext: 'Not found in trusted reference data. Proceed only after verifying the payment details.',
          action: 'Confirm the payee name directly with the merchant before paying.'
        },
        suspicious: {
          title: 'Suspicious',
          subtext: 'Stop and verify before paying.',
          action: 'Do not pay right away. Stop and verify the payment details directly with the shopkeeper or official source.'
        }
      },
      howItWorks: {
        title: 'How It Works',
        subtitle: 'Three quick steps on your device before you confirm a payment',
        step1Title: 'Scan QR code',
        step1Desc:
          'Upload a QR image from your gallery or scan directly with your camera. Nothing is uploaded to any server.',
        step2Title: 'QR analysis',
        step2Desc:
          'Decode contents, extract payment fields, check for suspicious links or unusual content, and compare merchant details against available reference data.',
        step3Title: 'Security assessment',
        step3Desc:
          'Evaluate available security signals and show "No obvious risk detected", "Unverified merchant", or "Suspicious".'
      },
      scanner: {
        title: 'QR Code Scanner',
        subtitle: 'Scan with your camera, upload an image, or try a sample QR payload',
        tabUpload: 'Upload Image',
        tabCamera: 'Use Camera',
        dropTitle: 'Tap to upload or drag & drop a QR image',
        dropHint: 'PNG, JPG, WebP — decoded locally with jsQR',
        chooseFile: 'Choose Image',
        cameraReady: 'Camera is off. Tap Start Camera to scan a QR code.',
        startCamera: 'Start Camera',
        stopCamera: 'Stop Camera',
        manualToggle: 'Or paste a QR link / text directly to inspect',
        manualLabel: 'QR payload text',
        inspectBtn: 'Inspect',
        noQrFound: 'No QR code was found in that image. Please try a clearer, well-lit photo.',
        libMissing: 'QR decoder library (jsQR) could not load. Check your internet connection or use Sample QRs / paste text below.',
        cameraDenied: 'Camera access was denied or unavailable. Please allow camera permission or upload a QR image instead.',
        cameraScanning: 'Point your camera at a QR code…',
        emptyManual: 'Please enter a QR link or text first.'
      },
      samples: {
        title: 'Try sample QR',
        subtitle: 'Test 3 realistic scenarios in one click — no camera needed',
        quickBtn: 'Try sample QR',
        cleanTitle: 'FreshMart Grocery',
        cleanDesc: 'Matches trusted reference merchant, ₹245 bill, valid UPI format.',
        suspiciousTitle: 'Cafe Aroma (Tampered QR)',
        suspiciousDesc: 'Personal account mismatch, high pre-filled ₹14,500, and fake refund/PIN text.',
        unverifiedTitle: 'Sharma Tea Stall',
        unverifiedDesc: 'Valid UPI format with no red flags, but not found in reference merchant data.'
      },
      ai: {
        hookToggle: 'Optional: Connect LLM API for richer explanations (Offline by default)',
        hookNote:
          'Core detection runs 100% locally using rules. By default, explanations use an offline template AI engine. Optionally provide an OpenAI-compatible endpoint if you want live LLM phrasing (with automatic offline fallback).',
        endpointLabel: 'Endpoint URL (optional)',
        keyLabel: 'API Key (kept in memory only)',
        modelLabel: 'Model',
        saveHook: 'Apply AI Settings',
        offlineMode: 'On-device AI',
        apiMode: 'AI + Fallback Ready',
        hookSaved: 'AI settings updated.',
        hookCleared: 'Using on-device offline AI explanations.'
      },
      analyzer: {
        confirmPrompt: 'Does this match who you are paying?',
        rawPayload: 'View raw decoded QR text',
        typeUpi: 'UPI Payment Link',
        typeUpiCollect: 'UPI Collect / Request Link',
        typeUrl: 'Web URL',
        typeText: 'Plain Text',
        fieldType: 'Detected Type',
        fieldPa: 'Payee ID (pa)',
        fieldPn: 'Payee Name (pn)',
        fieldAm: 'Amount (am)',
        fieldCu: 'Currency',
        fieldTn: 'Note / Message',
        fieldHost: 'URL Host',
        fieldContent: 'Decoded Text',
        notProvided: 'Not specified'
      },
      result: {
        emptyTitle: 'No QR scanned yet',
        emptyDesc:
          'Scan a QR code, upload an image, or pick a sample QR above to inspect its payment fields, risk signals, and merchant status.',
        emptyCta: 'Go to Scanner',
        scanAnother: 'Scan another',
        saveMerchant: 'Save merchant',
        merchantSaved: 'Merchant saved',
        bookmark: 'Bookmark',
        bookmarked: 'Bookmarked',
        aiTitle: 'AI Security Explanation',
        parsedTitle: 'Decoded Payment Details',
        signalsTitle: 'Risk Signals',
        merchantTitle: 'Merchant Reference Check',
        recommendedTitle: 'Recommended Action',
        noSignals: 'No suspicious rule triggers detected in the QR payload.'
      },
      merchant: {
        matchBadge: 'Matched',
        mismatchBadge: 'Mismatch',
        notFoundBadge: 'Not found',
        savedLabel: 'Saved by you',
        demoNote:
          'Demo/reference dataset + your on-device saved merchants. Production systems would query official bank or payment-network registries.',
        savedTitle: 'Manage your saved merchants (on-device)',
        noSaved: 'No merchants saved yet. Scan a UPI QR and tap "Save merchant" to remember it on this device.',
        remove: 'Remove'
      },
      awareness: {
        title: 'Fraud Awareness',
        subtitle: 'Learn common QR payment scams so you can spot them before paying',
        cards: [
          {
            tag: 'Physical Tampering',
            title: 'Sticker Overlay on Shop QR',
            desc: 'Fraudsters paste their own QR sticker on top of a shopkeeper’s standee so payments silently go to the scammer.',
            tip: 'Tip: Check if the QR looks like a pasted sticker and verify the payee name shown after scanning with the shopkeeper.'
          },
          {
            tag: 'Social Engineering',
            title: '"Scan to Receive Money" Trap',
            desc: 'Scammers send a QR claiming you will receive a prize, cashback, or buyer payment. Scanning a payment QR only sends money out.',
            tip: 'Tip: You never need to scan a QR or enter your UPI PIN to receive money.'
          },
          {
            tag: 'Phishing Links',
            title: 'Fake Refund & KYC Links',
            desc: 'QR codes containing shortened URLs (bit.ly) or misspelled domains open fake bank/wallet pages to steal logins or OTPs.',
            tip: 'Tip: Avoid scanning QRs that open unknown websites or ask for PINs, OTPs, or card details.'
          },
          {
            tag: 'Amount Tampering',
            title: 'High Pre-Filled Amount',
            desc: 'A tampered QR may lock in a large pre-filled amount (e.g. ₹14,500 instead of ₹145) hoping you tap Pay without checking.',
            tip: 'Tip: Always double-check the exact amount and currency before entering your UPI PIN.'
          },
          {
            tag: 'Identity Mismatch',
            title: 'Personal VPA on Business Sign',
            desc: 'The display name says a cafe or store name, but the Payee ID (pa) is an unrelated personal handle or random phone number.',
            tip: 'Tip: Ask the merchant if that exact person’s name or ID belongs to their shop.'
          },
          {
            tag: 'Fake Support',
            title: 'Customer Care QR Scams',
            desc: 'Fake helplines found via search ads ask victims to scan a "verification QR" to reverse a failed transaction.',
            tip: 'Tip: Only use official support inside your bank or UPI app — never scan support QRs.'
          }
        ]
      },
      history: {
        title: 'Scan History',
        privacyNote: 'Your scan history never leaves this device.',
        tabScanned: 'Scanned',
        tabBookmarked: 'Bookmarked',
        searchLabel: 'Search scan history',
        searchPlaceholder: 'Search payee, ID, or host...',
        clearAll: 'Clear all history',
        emptyScanned: 'No scans recorded on this device yet.',
        emptyBookmarked: 'No bookmarked scans yet.',
        deleteBtn: 'Delete',
        viewBtn: 'View',
        clearedToast: 'Scan history cleared from this device.'
      },
      impact: {
        title: 'Why QR Shield AI Matters',
        subtitle: 'Built for real-world digital payment safety and everyday accessibility',
        scansChecked: 'QR scans checked on this device',
        suspiciousFlagged: 'Suspicious QRs flagged',
        card1Title: 'Improves awareness of QR fraud',
        card1Desc: 'Teaches users what to look for — from sticker overlays to fake "receive money" traps.',
        card2Title: 'Helps identify suspicious QR codes',
        card2Desc: 'Flags shortened links, high pre-filled amounts, and payee mismatches in seconds.',
        card3Title: 'Encourages safer digital payments',
        card3Desc: 'Prompts users to verbally confirm the payee name with the merchant before paying.',
        card4Title: 'Accessible QR security for everyone',
        card4Desc: 'Mobile-first design in plain English and हिंदी with zero sign-up or server tracking.'
      },
      about: {
        title: 'About & Important Limitations',
        honestyTitle: 'Why we never say "Safe" or "100% Secure"',
        honestyText:
          'No automated tool can prove a payment QR is genuine just by reading its pixels. A fraudster can generate a valid UPI QR code pointing to a real bank account they control. QR Shield AI flags visible risk signals and compares payees against reference data, so you can make an informed check before paying.',
        privacyTitle: 'Privacy & Demo Data Notice',
        privacyText:
          'All QR decoding, rule checks, and history storage happen locally in your browser. Reference merchant matching uses a small built-in demo JSON list plus merchants you save locally. Production deployment would connect to verified bank or payment-network merchant registries.'
      },
      footer: {
        hackathon: 'AI Innovation Hackathon Project',
        note: 'Client-side QR inspection • English & हिंदी • Never stores payment credentials or PINs.'
      },
      toasts: {
        merchantSaved: 'Merchant saved on this device.',
        merchantAlreadySaved: 'This merchant is already saved.',
        cannotSaveNonUpi: 'Only UPI QR codes with a Payee ID can be saved as merchants.',
        bookmarkAdded: 'Added to Bookmarked scans.',
        bookmarkRemoved: 'Removed from Bookmarked scans.'
      }
    },

    hi: {
      a11y: {
        skipToScanner: 'QR स्कैनर पर जाएं'
      },
      nav: {
        howItWorks: 'कैसे काम करता है',
        scanner: 'स्कैनर',
        awareness: 'धोखाधड़ी से बचाव',
        history: 'इतिहास',
        impact: 'प्रभाव',
        about: 'जानकारी'
      },
      hero: {
        tag: 'AI Innovation',
        privacyPill: '100% डिवाइस पर प्रोसेसिंग',
        headline: 'भुगतान से पहले QR जांचें।',
        subheadline: 'AI-आधारित नकली QR कोड पहचान प्रणाली',
        description:
          'पैसे भेजने से पहले छेड़छाड़ किए गए लिंक, नाम-खाता बेमेल और आम धोखाधड़ी संकेतों के लिए पेमेंट QR कोड की जांच सीधे अपने ब्राउज़र में करें।',
        primaryBtn: 'QR कोड स्कैन करें',
        secondaryBtn: 'यह कैसे काम करता है'
      },
      disclaimer: {
        standing:
          'एक वैध भुगतान पता भी किसी धोखेबाज़ का हो सकता है। हमेशा व्यापारी से प्राप्तकर्ता का नाम कन्फर्म करें।'
      },
      badges: {
        noObviousRisk: 'कोई स्पष्ट जोखिम नहीं',
        unverified: 'असत्यापित',
        suspicious: 'संदिग्ध'
      },
      verdicts: {
        'no-obvious-risk': {
          title: 'कोई स्पष्ट जोखिम नहीं मिला',
          subtext: 'भुगतान विवरण की पुष्टि करने के बाद ही आगे बढ़ें।',
          action: 'भुगतान करने से पहले व्यापारी से प्राप्तकर्ता का नाम और राशि कन्फर्म करें।'
        },
        unverified: {
          title: 'असत्यापित व्यापारी',
          subtext: 'संदर्भ डेटा में नहीं मिला। भुगतान विवरण की पुष्टि करने के बाद ही आगे बढ़ें।',
          action: 'भुगतान से पहले सीधे व्यापारी से प्राप्तकर्ता के नाम की पुष्टि करें।'
        },
        suspicious: {
          title: 'संदिग्ध',
          subtext: 'रुकें और भुगतान से पहले जांच करें।',
          action: 'तुरंत भुगतान न करें। रुकें और दुकानदार या आधिकारिक स्रोत से सीधे विवरण सत्यापित करें।'
        }
      },
      howItWorks: {
        title: 'यह कैसे काम करता है',
        subtitle: 'भुगतान की पुष्टि करने से पहले आपके डिवाइस पर तीन आसान चरण',
        step1Title: 'QR कोड स्कैन करें',
        step1Desc:
          'अपनी गैलरी से QR इमेज अपलोड करें या कैमरे से सीधे स्कैन करें। कोई भी डेटा सर्वर पर नहीं भेजा जाता।',
        step2Title: 'QR विश्लेषण',
        step2Desc:
          'सामग्री डिकोड करें, भुगतान जानकारी निकालें, संदिग्ध लिंक या असामान्य सामग्री जांचें और उपलब्ध संदर्भ डेटा से व्यापारी विवरण मिलाएं।',
        step3Title: 'सुरक्षा मूल्यांकन',
        step3Desc:
          'उपलब्ध सुरक्षा संकेतों के आधार पर "कोई स्पष्ट जोखिम नहीं मिला", "असत्यापित व्यापारी" या "संदिग्ध" दिखाया जाता है।'
      },
      scanner: {
        title: 'QR कोड स्कैनर',
        subtitle: 'कैमरे से स्कैन करें, इमेज अपलोड करें, या सैंपल QR आज़माएं',
        tabUpload: 'इमेज अपलोड करें',
        tabCamera: 'कैमरा उपयोग करें',
        dropTitle: 'QR इमेज अपलोड करने के लिए टैप करें या यहां खींचें',
        dropHint: 'PNG, JPG, WebP — jsQR से लोकल डिकोडिंग',
        chooseFile: 'इमेज चुनें',
        cameraReady: 'कैमरा बंद है। QR कोड स्कैन करने के लिए कैमरा शुरू करें।',
        startCamera: 'कैमरा शुरू करें',
        stopCamera: 'कैमरा बंद करें',
        manualToggle: 'या जांचने के लिए QR लिंक / टेक्स्ट सीधे पेस्ट करें',
        manualLabel: 'QR टेक्स्ट',
        inspectBtn: 'जांचें',
        noQrFound: 'इस इमेज में कोई QR कोड नहीं मिला। कृपया साफ और रोशनी वाली फोटो आज़माएं।',
        libMissing: 'QR डिकोडर (jsQR) लोड नहीं हो सका। इंटरनेट जांचें या नीचे सैंपल QR / टेक्स्ट पेस्ट का उपयोग करें।',
        cameraDenied: 'कैमरा अनुमति नहीं मिली या उपलब्ध नहीं है। कृपया अनुमति दें या QR इमेज अपलोड करें।',
        cameraScanning: 'कैमरे को QR कोड के सामने रखें…',
        emptyManual: 'कृपया पहले कोई QR लिंक या टेक्स्ट दर्ज करें।'
      },
      samples: {
        title: 'सैंपल QR आज़माएं',
        subtitle: 'बिना कैमरे के 1 क्लिक में 3 वास्तविक स्थितियां जांचें',
        quickBtn: 'सैंपल QR आज़माएं',
        cleanTitle: 'FreshMart Grocery',
        cleanDesc: 'विश्वसनीय संदर्भ व्यापारी से मेल, ₹245 बिल, सही UPI प्रारूप।',
        suspiciousTitle: 'Cafe Aroma (छेड़छाड़ वाला QR)',
        suspiciousDesc: 'व्यक्तिगत खाते से बेमेल, ₹14,500 की बड़ी राशि और नकली रिफंड/पिन टेक्स्ट।',
        unverifiedTitle: 'Sharma Tea Stall',
        unverifiedDesc: 'सही UPI प्रारूप और कोई बड़ा खतरा नहीं, पर संदर्भ सूची में मौजूद नहीं।'
      },
      ai: {
        hookToggle: 'वैकल्पिक: बेहतर व्याख्या के लिए LLM API जोड़ें (डिफ़ॉल्ट ऑफ़लाइन)',
        hookNote:
          'मुख्य जांच 100% लोकल नियमों से होती है। डिफ़ॉल्ट रूप से ऑफ़लाइन AI टेम्पलेट इंजन व्याख्या देता है। चाहें तो लाइव LLM एंडपॉइंट जोड़ सकते हैं (असफल होने पर ऑफ़लाइन फ़ॉलबैक रहेगा)।',
        endpointLabel: 'एंडपॉइंट URL (वैकल्पिक)',
        keyLabel: 'API कुंजी (केवल मेमोरी में)',
        modelLabel: 'मॉडल',
        saveHook: 'AI सेटिंग्स लागू करें',
        offlineMode: 'ऑन-डिवाइस AI',
        apiMode: 'AI + फ़ॉलबैक तैयार',
        hookSaved: 'AI सेटिंग्स अपडेट हो गईं।',
        hookCleared: 'ऑन-डिवाइस ऑफ़लाइन AI व्याख्या सक्रिय है।'
      },
      analyzer: {
        confirmPrompt: 'क्या यह उसी व्यक्ति/दुकान से मेल खाता है जिसे आप भुगतान कर रहे हैं?',
        rawPayload: 'कच्चा डिकोड किया गया QR टेक्स्ट देखें',
        typeUpi: 'UPI भुगतान लिंक',
        typeUpiCollect: 'UPI कलेक्ट / रिक्वेस्ट लिंक',
        typeUrl: 'वेब URL',
        typeText: 'सामान्य टेक्स्ट',
        fieldType: 'पहचाना गया प्रकार',
        fieldPa: 'प्राप्तकर्ता ID (pa)',
        fieldPn: 'प्राप्तकर्ता नाम (pn)',
        fieldAm: 'राशि (am)',
        fieldCu: 'मुद्रा',
        fieldTn: 'नोट / संदेश',
        fieldHost: 'URL होस्ट',
        fieldContent: 'डिकोड किया गया टेक्स्ट',
        notProvided: 'उल्लेखित नहीं'
      },
      result: {
        emptyTitle: 'अभी कोई QR स्कैन नहीं हुआ',
        emptyDesc:
          'भुगतान विवरण, जोखिम संकेत और व्यापारी स्थिति देखने के लिए ऊपर QR स्कैन करें, इमेज अपलोड करें या सैंपल चुनें।',
        emptyCta: 'स्कैनर पर जाएं',
        scanAnother: 'दूसरा स्कैन करें',
        saveMerchant: 'व्यापारी सहेजें',
        merchantSaved: 'व्यापारी सहेजा गया',
        bookmark: 'बुकमार्क करें',
        bookmarked: 'बुकमार्क किया गया',
        aiTitle: 'AI सुरक्षा व्याख्या',
        parsedTitle: 'डिकोड किया गया भुगतान विवरण',
        signalsTitle: 'जोखिम संकेत',
        merchantTitle: 'व्यापारी संदर्भ जांच',
        recommendedTitle: 'सुझावित कार्रवाई',
        noSignals: 'QR डेटा में कोई संदिग्ध नियम संकेत नहीं मिला।'
      },
      merchant: {
        matchBadge: 'मिलान हुआ',
        mismatchBadge: 'बेमेल',
        notFoundBadge: 'नहीं मिला',
        savedLabel: 'आपके द्वारा सहेजा गया',
        demoNote:
          'डेमो/संदर्भ डेटासेट + आपके डिवाइस पर सहेजे गए व्यापारी। वास्तविक उत्पादन प्रणाली बैंक या भुगतान नेटवर्क रजिस्ट्री का उपयोग करेगी।',
        savedTitle: 'अपने सहेजे गए व्यापारी प्रबंधित करें (ऑन-डिवाइस)',
        noSaved: 'अभी कोई व्यापारी सहेजा नहीं गया है। UPI QR स्कैन करके "व्यापारी सहेजें" दबाएं।',
        remove: 'हटाएं'
      },
      awareness: {
        title: 'धोखाधड़ी से बचाव',
        subtitle: 'आम QR भुगतान घोटालों को जानें ताकि भुगतान से पहले उन्हें पहचान सकें',
        cards: [
          {
            tag: 'भौतिक छेड़छाड़',
            title: 'दुकान के QR पर नकली स्टिकर',
            desc: 'धोखेबाज़ दुकानदार के QR स्टैंड पर अपना स्टिकर चिपका देते हैं, जिससे पैसे सीधे ठग के खाते में चले जाते हैं।',
            tip: 'सुझाव: जांचें कि QR पर ऊपर से कोई स्टिकर तो नहीं चिपका है और स्कैन के बाद दिखने वाला नाम दुकानदार से पूछें।'
          },
          {
            tag: 'सोशल इंजीनियरिंग',
            title: '"पैसे पाने के लिए स्कैन करें" जाल',
            desc: 'ठग इनाम, कैशबैक या खरीदार भुगतान का झांसा देकर QR भेजते हैं। पेमेंट QR स्कैन करने से पैसे आते नहीं, बल्कि कटते हैं।',
            tip: 'सुझाव: पैसे प्राप्त करने के लिए कभी भी QR स्कैन या UPI PIN दर्ज करने की जरूरत नहीं होती।'
          },
          {
            tag: 'फ़िशिंग लिंक',
            title: 'नकली रिफंड और KYC लिंक',
            desc: 'छोटे लिंक (bit.ly) या मिलते-जुलते नकली डोमेन वाले QR नकली बैंक पेज खोलकर OTP और लॉगिन चुराते हैं।',
            tip: 'सुझाव: अनजान वेबसाइट खोलने वाले या PIN/OTP मांगने वाले QR से बचें।'
          },
          {
            tag: 'राशि में हेरफेर',
            title: 'पहले से भरी बड़ी राशि',
            desc: 'छेड़छाड़ किए गए QR में पहले से बड़ी राशि (जैसे ₹145 की जगह ₹14,500) सेट हो सकती है ताकि आप बिना देखे पेमेंट कर दें।',
            tip: 'सुझाव: UPI PIN डालने से पहले हमेशा सटीक राशि और मुद्रा ध्यान से देखें।'
          },
          {
            tag: 'पहचान बेमेल',
            title: 'दुकान के नाम पर व्यक्तिगत VPA',
            desc: 'डिस्प्ले नाम किसी कैफ़े या स्टोर का दिखता है, लेकिन Payee ID (pa) किसी अनजान व्यक्ति के नाम या मोबाइल नंबर जैसी होती है।',
            tip: 'सुझाव: भुगतान से पहले दुकानदार से पूछें कि क्या वह व्यक्तिगत नाम या ID उनकी दुकान का ही है।'
          },
          {
            tag: 'नकली सहायता',
            title: 'कस्टमर केयर QR घोटाला',
            desc: 'सर्च विज्ञापनों से मिले नकली हेल्पलाइन नंबर असफल भुगतान वापस करने के नाम पर "वेरिफिकेशन QR" स्कैन करवाते हैं।',
            tip: 'सुझाव: सहायता के लिए केवल अपने बैंक या UPI ऐप के अंदर दिए आधिकारिक विकल्प का ही उपयोग करें।'
          }
        ]
      },
      history: {
        title: 'स्कैन इतिहास',
        privacyNote: 'आपका स्कैन इतिहास कभी इस डिवाइस से बाहर नहीं जाता।',
        tabScanned: 'स्कैन किए गए',
        tabBookmarked: 'बुकमार्क किए गए',
        searchLabel: 'स्कैन इतिहास खोजें',
        searchPlaceholder: 'नाम, ID या होस्ट खोजें...',
        clearAll: 'सारा इतिहास साफ़ करें',
        emptyScanned: 'इस डिवाइस पर अभी कोई स्कैन दर्ज नहीं है।',
        emptyBookmarked: 'अभी कोई बुकमार्क किया गया स्कैन नहीं है।',
        deleteBtn: 'हटाएं',
        viewBtn: 'देखें',
        clearedToast: 'इस डिवाइस से स्कैन इतिहास साफ़ कर दिया गया।'
      },
      impact: {
        title: 'QR Shield AI क्यों महत्वपूर्ण है',
        subtitle: 'रोज़मर्रा के डिजिटल भुगतान में जागरूकता और आसान जांच के लिए निर्मित',
        scansChecked: 'इस डिवाइस पर जांचे गए QR स्कैन',
        suspiciousFlagged: 'संदिग्ध QR चिह्नित किए गए',
        card1Title: 'QR धोखाधड़ी के प्रति जागरूकता बढ़ाता है',
        card1Desc: 'उपयोगकर्ताओं को नकली स्टिकर और "पैसे पाने के लिए स्कैन" जैसे जाल पहचानना सिखाता है।',
        card2Title: 'संदिग्ध QR कोड पहचानने में मदद करता है',
        card2Desc: 'छोटे लिंक, बड़ी पूर्व-भरी राशि और प्राप्तकर्ता बेमेल को सेकंडों में चिह्नित करता है।',
        card3Title: 'सुरक्षित भुगतान आदतों को प्रोत्साहित करता है',
        card3Desc: 'भुगतान से पहले दुकानदार से नाम कन्फर्म करने की आदत डालता है।',
        card4Title: 'सभी के लिए सुलभ QR जांच',
        card4Desc: 'बिना लॉगिन या सर्वर ट्रैकिंग के सरल हिंदी और अंग्रेज़ी में मोबाइल-प्रथम डिज़ाइन।'
      },
      about: {
        title: 'जानकारी और महत्वपूर्ण सीमाएं',
        honestyTitle: 'हम कभी "100% सुरक्षित" या "असली" क्यों नहीं कहते',
        honestyText:
          'कोई भी स्वचालित टूल केवल QR कोड देखकर यह साबित नहीं कर सकता कि वह असली है। एक धोखेबाज़ भी अपने वास्तविक बैंक खाते का वैध UPI QR बना सकता है। QR Shield AI केवल दिखने वाले जोखिम संकेतों को चिह्नित करता है और संदर्भ डेटा से मिलान करता है।',
        privacyTitle: 'गोपनीयता और डेमो डेटा सूचना',
        privacyText:
          'सभी QR डिकोडिंग, नियम जांच और इतिहास भंडारण केवल आपके ब्राउज़र में होता है। व्यापारी मिलान के लिए एक छोटा अंतर्निर्मित डेमो JSON डेटासेट और आपके द्वारा लोकल सहेजे गए व्यापारी उपयोग होते हैं।'
      },
      footer: {
        hackathon: 'AI Innovation हैकाथॉन प्रोजेक्ट',
        note: 'क्लाइंट-साइड QR जांच • English & हिंदी • भुगतान क्रेडेंशियल या PIN कभी सहेजे नहीं जाते।'
      },
      toasts: {
        merchantSaved: 'व्यापारी इस डिवाइस पर सहेजा गया।',
        merchantAlreadySaved: 'यह व्यापारी पहले से सहेजा हुआ है।',
        cannotSaveNonUpi: 'केवल Payee ID वाले UPI QR कोड ही व्यापारी के रूप में सहेजे जा सकते हैं।',
        bookmarkAdded: 'बुकमार्क सूची में जोड़ा गया।',
        bookmarkRemoved: 'बुकमार्क सूची से हटाया गया।'
      }
    }
  };

  function get(lang, path) {
    const root = DICT[lang] || DICT.en;
    const parts = path.split('.');
    let cur = root;
    for (let i = 0; i < parts.length; i += 1) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, parts[i])) {
        cur = cur[parts[i]];
      } else {
        return null;
      }
    }
    return cur;
  }

  global.QRShieldI18n = { DICT, get };
})(window);
