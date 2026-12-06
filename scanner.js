/**
 * js/scanner.js
 * Feature 1: Client-side QR Scanner using jsQR (camera + image upload + drag & drop)
 * plus 3 Sample QR demo payloads (clean, suspicious, unverified).
 */
(function (global) {
  'use strict';

  const SAMPLE_PAYLOADS = {
    clean: 'upi://pay?pa=freshmart.grocer@okicici&pn=FreshMart%20Grocery&am=245.00&cu=INR&tn=Groceries%20Bill',
    suspicious:
      'upi://pay?pa=ramesh9821@okaxis&pn=Cafe%20Aroma&am=14500&cu=INR&tn=Claim%20refund%20enter%20PIN%20to%20receive',
    unverified: 'upi://pay?pa=sharmateastall@okhdfcbank&pn=Sharma%20Tea%20Stall&am=40&cu=INR&tn=Evening%20Chai'
  };

  let mediaStream = null;
  let rafId = null;
  let onDecodeCallback = null;
  let getLangFn = () => 'en';
  let sampleCycleIndex = 0;

  function t(key) {
    return global.QRShieldI18n.get(getLangFn(), key) || key;
  }

  function showStatus(message, isInfo) {
    const el = document.getElementById('scanner-status');
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      el.classList.remove('info');
      return;
    }
    el.hidden = false;
    el.textContent = message;
    el.classList.toggle('info', Boolean(isInfo));
  }

  function decodeImageData(imageData) {
    if (typeof global.jsQR !== 'function') {
      showStatus(t('scanner.libMissing'), false);
      return null;
    }
    const code = global.jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth'
    });
    return code ? code.data : null;
  }

  function handleImageFile(file) {
    if (!file) return;
    showStatus('');

    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const previewWrap = document.getElementById('uploaded-preview-wrap');
        const previewImg = document.getElementById('uploaded-preview-img');
        if (previewWrap && previewImg) {
          previewImg.src = ev.target.result;
          previewWrap.hidden = false;
        }

        const canvas = document.getElementById('qr-canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        // Scale down very large images for fast mobile decoding while keeping crispness
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = decodeImageData(imageData);

        if (!decoded) {
          if (typeof global.jsQR === 'function') {
            showStatus(t('scanner.noQrFound'), false);
          }
          return;
        }

        if (typeof onDecodeCallback === 'function') {
          onDecodeCallback(decoded, { source: 'upload' });
        }
      };
      img.onerror = function () {
        showStatus(t('scanner.noQrFound'), false);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function stopCamera() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
    const video = document.getElementById('camera-video');
    const placeholder = document.getElementById('camera-placeholder');
    const startBtn = document.getElementById('start-camera-btn');
    const stopBtn = document.getElementById('stop-camera-btn');

    if (video) video.srcObject = null;
    if (placeholder) placeholder.hidden = false;
    if (startBtn) startBtn.hidden = false;
    if (stopBtn) stopBtn.hidden = true;
  }

  function scanCameraFrame() {
    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('qr-canvas');
    if (!video || !canvas || !mediaStream) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      if (typeof global.jsQR === 'function') {
        const code = global.jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert'
        });
        if (code && code.data) {
          stopCamera();
          showStatus('');
          if (typeof onDecodeCallback === 'function') {
            onDecodeCallback(code.data, { source: 'camera' });
          }
          return;
        }
      }
    }

    rafId = requestAnimationFrame(scanCameraFrame);
  }

  async function startCamera() {
    showStatus('');
    if (typeof global.jsQR !== 'function') {
      showStatus(t('scanner.libMissing'), false);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showStatus(t('scanner.cameraDenied'), false);
      return;
    }

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });

      const video = document.getElementById('camera-video');
      const placeholder = document.getElementById('camera-placeholder');
      const startBtn = document.getElementById('start-camera-btn');
      const stopBtn = document.getElementById('stop-camera-btn');

      if (video) {
        video.srcObject = mediaStream;
        await video.play();
      }
      if (placeholder) placeholder.hidden = true;
      if (startBtn) startBtn.hidden = true;
      if (stopBtn) stopBtn.hidden = false;

      showStatus(t('scanner.cameraScanning'), true);
      rafId = requestAnimationFrame(scanCameraFrame);
    } catch (_err) {
      stopCamera();
      showStatus(t('scanner.cameraDenied'), false);
    }
  }

  /**
   * Render small visual QR thumbnails for the 3 sample QR buttons.
   */
  function renderSampleThumbnails() {
    Object.keys(SAMPLE_PAYLOADS).forEach((key) => {
      const container = document.getElementById(`thumb-${key}`);
      if (!container) return;

      if (typeof global.qrcode === 'function') {
        try {
          const qr = global.qrcode(0, 'L');
          qr.addData(SAMPLE_PAYLOADS[key]);
          qr.make();
          container.innerHTML = qr.createSvgTag({ cellSize: 2, margin: 0 });
          return;
        } catch (_err) {
          // Fallback to static SVG below
        }
      }

      container.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="#0f172a" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zm4 4h3v3h-3z"/></svg>';
    });
  }

  function init(options) {
    onDecodeCallback = options.onDecode;
    if (options.getLang) getLangFn = options.getLang;

    const tabUpload = document.getElementById('tab-upload');
    const tabCamera = document.getElementById('tab-camera');
    const panelUpload = document.getElementById('panel-upload');
    const panelCamera = document.getElementById('panel-camera');

    function switchTab(mode) {
      const isUpload = mode === 'upload';
      tabUpload.classList.toggle('active', isUpload);
      tabCamera.classList.toggle('active', !isUpload);
      tabUpload.setAttribute('aria-selected', String(isUpload));
      tabCamera.setAttribute('aria-selected', String(!isUpload));
      panelUpload.hidden = !isUpload;
      panelCamera.hidden = isUpload;
      if (isUpload) {
        stopCamera();
      }
      showStatus('');
    }

    tabUpload.addEventListener('click', () => switchTab('upload'));
    tabCamera.addEventListener('click', () => switchTab('camera'));

    // File upload + drag & drop
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('qr-file-input');

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        fileInput.click();
      }
    });

    fileInput.addEventListener('change', (ev) => {
      if (ev.target.files && ev.target.files[0]) {
        handleImageFile(ev.target.files[0]);
      }
    });

    dropZone.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      dropZone.classList.add('drag-over');
    });
    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('drag-over');
    });
    dropZone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropZone.classList.remove('drag-over');
      if (ev.dataTransfer.files && ev.dataTransfer.files[0]) {
        handleImageFile(ev.dataTransfer.files[0]);
      }
    });

    // Camera buttons
    document.getElementById('start-camera-btn').addEventListener('click', startCamera);
    document.getElementById('stop-camera-btn').addEventListener('click', () => {
      stopCamera();
      showStatus('');
    });

    // Manual text inspection form
    document.getElementById('manual-qr-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const input = document.getElementById('manual-qr-input');
      const val = input.value.trim();
      if (!val) {
        showStatus(t('scanner.emptyManual'), false);
        return;
      }
      showStatus('');
      if (typeof onDecodeCallback === 'function') {
        onDecodeCallback(val, { source: 'manual' });
      }
    });

    // Sample QR buttons
    document.querySelectorAll('.sample-btn[data-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sample');
        const payload = SAMPLE_PAYLOADS[key];
        if (payload && typeof onDecodeCallback === 'function') {
          showStatus('');
          onDecodeCallback(payload, { source: 'sample', sampleKey: key });
        }
      });
    });

    const quickSampleBtn = document.getElementById('try-sample-random-btn');
    if (quickSampleBtn) {
      const order = ['suspicious', 'clean', 'unverified'];
      quickSampleBtn.addEventListener('click', () => {
        const key = order[sampleCycleIndex % order.length];
        sampleCycleIndex += 1;
        if (typeof onDecodeCallback === 'function') {
          showStatus('');
          onDecodeCallback(SAMPLE_PAYLOADS[key], { source: 'sample', sampleKey: key });
        }
      });
    }

    renderSampleThumbnails();
  }

  global.QRShieldScanner = {
    SAMPLE_PAYLOADS,
    init,
    stopCamera
  };
})(window);
