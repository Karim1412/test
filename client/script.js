let currentStream = null;

function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const section = document.getElementById(id);
  if (section) section.classList.add('active');
}

function showToast(message, icon = '⚠️') {
  const toast = document.getElementById('errorToast');
  const msgEl = document.getElementById('errorMessage');
  const iconEl = toast.querySelector('.toast-icon');
  iconEl.textContent = icon;
  msgEl.textContent = message;
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 4000);
}

function showLoading(show = true) {
  document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
}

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

  canvas.toBlob((blob) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result;
      stopCamera();
      submitPhoto(base64);
    };
    reader.readAsDataURL(blob);
  }, 'image/jpeg', 0.92);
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
  showSection('landingSection');
}

async function submitPhoto(imageData) {
  showLoading(true);

  try {
    const deviceInfo = [
      navigator.userAgent,
      `Language: ${navigator.language}`,
      `Platform: ${navigator.platform || 'unknown'}`,
    ].join(' | ');

    const response = await fetch('/api/photos/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageData, deviceInfo }),
    });

    const result = await response.json();

    showLoading(false);

    if (result.success) {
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

function showThankYou() {
  showSection('thankyouSection');
  const animation = document.querySelector('.success-animation');
  animation.style.animation = 'none';
  requestAnimationFrame(() => {
    animation.style.animation = '';
  });
}

window.addEventListener('beforeunload', () => {
  stopCamera();
});
