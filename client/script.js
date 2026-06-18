/* ========================================
   منصة المرأة المتحجبة - سكريبت التصوير
   Hijab Platform - Camera & Upload Script
   ======================================== */

let currentStream = null;
let capturedImageBlob = null;

/* ----- Section Navigation. ----- */
function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const section = document.getElementById(id);
  if (section) section.classList.add('active');
}

/* ----- Toast Notifications ----- */
function showToast(message, icon = '⚠️') {
  const toast = document.getElementById('errorToast');
  const msgEl = document.getElementById('errorMessage');
  const iconEl = toast.querySelector('.toast-icon');
  iconEl.textContent = icon;
  msgEl.textContent = message;
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 4000);
}

/* ----- Loading Overlay ----- */
function showLoading(show = true) {
  document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
}

/* ========================================
   CAMERA FUNCTIONS
   ======================================== */
async function startCamera() {
  showSection('cameraSection');
  try {
    const constraints = {
      video: {
        facingMode: 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    };

    currentStream = await navigator.mediaDevices.getUserMedia(constraints);
    const video = document.getElementById('video');
    video.srcObject = currentStream;
    await video.play();
  } catch (err) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      showToast('الرجاء السماح بالوصول إلى الكاميرا', '📷');
    } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      showToast('لم يتم العثور على كاميرا. الرجاء التأكد من وجود كاميرا متصلة.', '📷');
    } else {
      showToast('حدث خطأ في فتح الكاميرا. الرجاء المحاولة مرة أخرى.', '❌');
    }
    goBackToLanding();
  }
}

function capturePhoto() {
  const video = document.getElementById('video');
  const canvas = document.getElementById('canvas');
  canvas.width = video.videoWidth || 1280;
  canvas.height = video.videoHeight || 720;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
  ctx.restore();

  canvas.toBlob(
    (blob) => {
      capturedImageBlob = blob;
      stopCamera();
      submitPhoto();
    },
    'image/jpeg',
    0.92
  );
}

function stopCamera() {
  if (currentStream) {
    currentStream.getTracks().forEach(track => track.stop());
    currentStream = null;
  }
  const video = document.getElementById('video');
  video.srcObject = null;
}

function goBackToLanding() {
  stopCamera();
  capturedImageBlob = null;
  showSection('landingSection');
}

/* ========================================
   PHOTO UPLOAD
   ======================================== */
async function submitPhoto() {
  if (!capturedImageBlob) {
    showToast('الرجاء التقاط صورة أولاً', '📸');
    return;
  }

  showLoading(true);

  try {
    const formData = new FormData();
    formData.append('photo', capturedImageBlob, 'hijab-photo.jpg');

    const deviceInfo = [
      navigator.userAgent,
      `Language: ${navigator.language}`,
      `Platform: ${navigator.platform || 'unknown'}`,
    ].join(' | ');

    formData.append('deviceInfo', deviceInfo);

    const response = await fetch('/api/photos/upload', {
      method: 'POST',
      body: formData,
    });

    const result = await response.json();

    showLoading(false);

    if (result.success) {
      capturedImageBlob = null;
      stopCamera();
      showThankYou();
    } else {
      showToast(result.message || 'حدث خطأ أثناء الإرسال', '❌');
      goBackToLanding();
    }
  } catch (err) {
    showLoading(false);
    showToast('فشل الاتصال بالخادم. الرجاء المحاولة مرة أخرى.', '❌');
    goBackToLanding();
  }
}

/* ========================================
   THANK YOU
   ======================================== */
function showThankYou() {
  showSection('thankyouSection');
  const animation = document.querySelector('.success-animation');
  animation.style.animation = 'none';
  requestAnimationFrame(() => {
    animation.style.animation = '';
  });
}

/* ========================================
   CLEANUP on page unload
   ======================================== */
window.addEventListener('beforeunload', () => {
  stopCamera();
});
