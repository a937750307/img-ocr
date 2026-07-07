/**
 * OCR图片识别 / OCR Image Recognition
 * Powered by PaddleOCR.js (PP-OCRv5) + ONNX Runtime Web
 * 全部推理在浏览器本地完成，图片不离开设备
 */

import { PaddleOCR } from '@paddleocr/paddleocr-js';

// ===== DOM =====
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const previewSection = document.getElementById('preview-section');
const previewImage = document.getElementById('preview-image');
const clearBtn = document.getElementById('clear-btn');
const progressSection = document.getElementById('progress-section');
const statusText = document.getElementById('status-text');
const statusPercent = document.getElementById('status-percent');
const progressBar = document.getElementById('progress-bar');
const cacheHint = document.getElementById('cache-hint');
const resultSection = document.getElementById('result-section');
const resultText = document.getElementById('result-text');
const copyBtn = document.getElementById('copy-btn');
const downloadBtn = document.getElementById('download-btn');
const copyFeedback = document.getElementById('copy-feedback');
const errorSection = document.getElementById('error-section');
const errorMessage = document.getElementById('error-message');
const retryBtn = document.getElementById('retry-btn');
const libStatus = document.getElementById('lib-status');

// ===== 状态 =====
let ocrInstance = null;
let ocrReady = false;
let ocrInitPromise = null;
let currentFile = null;
let isProcessing = false;
let isModelCached = localStorage.getItem('ocr_paddle_cached_v1');

// ===== 工具 =====
function show(el) { el.classList.remove('hidden'); }
function hide(el) { el.classList.add('hidden'); }
function hideAll() {
  hide(previewSection); hide(progressSection); hide(resultSection);
  hide(errorSection); hide(cacheHint);
}
function setProgress(text, indeterminate) {
  statusText.textContent = text;
  statusPercent.textContent = '';
  if (indeterminate) {
    progressBar.classList.add('progress-bar-indeterminate');
  } else {
    progressBar.classList.remove('progress-bar-indeterminate');
  }
}

function isValidImage(file) {
  const types = ['image/jpeg','image/png','image/webp','image/bmp','image/tiff','image/gif'];
  if (types.includes(file.type)) return true;
  const ext = file.name.split('.').pop().toLowerCase();
  return ['jpg','jpeg','png','webp','bmp','tiff','tif','gif'].includes(ext);
}

// ===== 初始化 OCR 引擎 =====
async function initOCR() {
  if (ocrReady) return;
  if (ocrInitPromise) return ocrInitPromise;

  ocrInitPromise = (async () => {
    setProgress('正在初始化 OCR 引擎... / Initializing OCR engine...', true);
    show(progressSection);
    hideAll();

    const startTime = Date.now();

    ocrInstance = await PaddleOCR.create({
      lang: 'ch',
      ocrVersion: 'PP-OCRv6',
      worker: false,
      ortOptions: {
        backend: 'wasm',
        wasmPaths: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/',
        numThreads: 0
      }
    });

    ocrReady = true;

    // 检测是否从缓存加载（< 3 秒说明模型已在缓存中）
    if (Date.now() - startTime < 3000) {
      if (!isModelCached) {
        localStorage.setItem('ocr_paddle_cached_v1', '1');
        isModelCached = true;
      }
    } else {
      localStorage.setItem('ocr_paddle_cached_v1', '1');
      isModelCached = true;
    }

    hide(progressSection);
    libStatus.textContent = '';
  })();

  return ocrInitPromise;
}

// ===== 识别 =====
async function runOCR(file) {
  if (isProcessing) return;

  isProcessing = true;
  hideAll();
  show(progressSection);

  try {
    // 等待模型就绪
    if (!ocrReady) {
      setProgress('正在加载 OCR 模型... / Loading OCR model...', true);
      await initOCR();
    }

    // 显示预览
    const previewUrl = URL.createObjectURL(file);
    previewImage.src = previewUrl;
    show(previewSection);

    // 开始识别
    setProgress('正在识别文字... / Recognizing text...', true);

    const [result] = await ocrInstance.predict(file);

    // 清理预览 URL
    URL.revokeObjectURL(previewUrl);

    // 处理结果
    hide(progressSection);
    show(resultSection);

    if (result && result.items && result.items.length > 0) {
      // 按行拼接文本（PaddleOCR 已经按行组织了）
      const lines = result.items.map(item => item.text);
      resultText.textContent = lines.join('\n');
    } else {
      resultText.textContent = '(未识别到文字内容 / No text detected)';
    }

    if (isModelCached) show(cacheHint);

    isProcessing = false;
  } catch (err) {
    hide(progressSection);
    show(errorSection);
    errorMessage.textContent = err.message || '未知错误 / Unknown error';
    isProcessing = false;
  }
}

// ===== 事件 =====
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  if (isProcessing) return;
  const f = e.dataTransfer.files;
  if (f.length > 0) handleFile(f[0]);
});

fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) {
    handleFile(fileInput.files[0]);
    fileInput.value = '';
  }
});

function handleFile(file) {
  if (isProcessing) return;
  if (!isValidImage(file)) {
    hideAll(); show(errorSection);
    errorMessage.textContent = '不支持的图片格式，请上传 JPG / PNG / WebP / BMP / TIFF 等格式';
    return;
  }
  currentFile = file;
  hide(errorSection);
  runOCR(file);
}

clearBtn.addEventListener('click', () => {
  isProcessing = false;
  hideAll();
  currentFile = null;
  previewImage.src = '';
  resultText.textContent = '';
});

copyBtn.addEventListener('click', () => {
  const t = resultText.textContent;
  if (!t || t.startsWith('(未识别到')) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(flashCopyOk).catch(fallbackCopy);
  } else { fallbackCopy(); }
  function fallbackCopy() {
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
    flashCopyOk();
  }
  function flashCopyOk() {
    copyFeedback.classList.remove('hidden');
    setTimeout(() => copyFeedback.classList.add('hidden'), 2000);
  }
});

downloadBtn.addEventListener('click', () => {
  const t = resultText.textContent;
  if (!t || t.startsWith('(未识别到')) return;
  const blob = new Blob([t], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'ocr-result-' + Date.now() + '.txt';
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
});

retryBtn.addEventListener('click', () => {
  if (currentFile) { hide(errorSection); runOCR(currentFile); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !errorSection.classList.contains('hidden') && currentFile) {
    e.preventDefault(); hide(errorSection); runOCR(currentFile);
  }
  if (e.key === 'Escape' && isProcessing) {
    isProcessing = false; hideAll(); currentFile = null; previewImage.src = '';
  }
});

// ===== 启动：延迟预加载模型 =====
setTimeout(initOCR, 800);

// 标记引擎类型，方便排查
libStatus.textContent = '';
