document.addEventListener('DOMContentLoaded', async () => {
  try {
    const { ok } = await apiRequest('/api/admin/session');
    if (ok) {
      window.location.replace('/admin.html');
      return;
    }
  } catch {
    // Stay on login page
  }

  const form = document.getElementById('login-form');
  const alertEl = document.getElementById('login-alert');
  const loginBtn = document.getElementById('login-btn');
  const passwordInput = document.getElementById('password');
  const togglePwBtn = document.getElementById('toggle-pw');

  togglePwBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    togglePwBtn.textContent = isPassword ? 'إخفاء' : 'إظهار';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(alertEl);

    const password = passwordInput.value;
    loginBtn.disabled = true;
    loginBtn.textContent = 'جاري التحقق...';

    try {
      const { ok, data } = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password })
      });

      if (!ok) {
        showAlert(alertEl, data.error || 'فشل تسجيل الدخول.');
        loginBtn.disabled = false;
        loginBtn.textContent = 'تسجيل الدخول';
        return;
      }

      window.location.href = '/admin.html';
    } catch {
      showAlert(alertEl, 'حدث خطأ في الاتصال بالسيرفر.');
      loginBtn.disabled = false;
      loginBtn.textContent = 'تسجيل الدخول';
    }
  });
});
