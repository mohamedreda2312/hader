document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const codeFromUrl = params.get('code');
  const rawStored = sessionStorage.getItem('hader_last_registration');

  let parsed = null;
  if (rawStored) {
    try {
      parsed = JSON.parse(rawStored);
    } catch {
      parsed = null;
    }
  }

  const codeEl = document.getElementById('reg-code');
  const summaryBox = document.getElementById('summary-box');
  const copyBtn = document.getElementById('copy-code-btn');

  let finalCode = '';

  if (parsed && parsed.registration && (!codeFromUrl || parsed.registration.code === codeFromUrl)) {
    finalCode = parsed.registration.code;
    codeEl.textContent = finalCode;
    if (parsed.event) {
      document.getElementById('sum-event').textContent = parsed.event.title;
      document.getElementById('sum-date').textContent = formatArabicDate(parsed.event.date);
      document.getElementById('sum-location').textContent = parsed.event.location;
    }
    document.getElementById('sum-attendee').textContent =
      `${parsed.registration.name} — ${parsed.registration.email}`;
    summaryBox.classList.remove('hidden');
  } else if (codeFromUrl) {
    finalCode = codeFromUrl;
    codeEl.textContent = finalCode;
  } else {
    window.location.replace('/');
    return;
  }

  copyBtn.addEventListener('click', async () => {
    if (!finalCode) return;
    try {
      await navigator.clipboard.writeText(finalCode);
      const label = copyBtn.querySelector('span');
      if (label) {
        label.textContent = 'تم النسخ';
        setTimeout(() => {
          label.textContent = 'نسخ الكود';
        }, 2000);
      }
    } catch {
      // Clipboard fallback ignored silently
    }
  });
});
