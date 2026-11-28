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

  if (parsed && parsed.registration && (!codeFromUrl || parsed.registration.code === codeFromUrl)) {
    codeEl.textContent = parsed.registration.code;
    if (parsed.event) {
      document.getElementById('sum-event').textContent = `الفعالية: ${parsed.event.title}`;
      document.getElementById('sum-date').textContent = `التاريخ: ${formatArabicDate(parsed.event.date)}`;
      document.getElementById('sum-location').textContent = `المكان: ${parsed.event.location}`;
    }
    document.getElementById('sum-attendee').textContent =
      `المشارك: ${parsed.registration.name} (${parsed.registration.email})`;
    summaryBox.classList.remove('hidden');
    return;
  }

  if (codeFromUrl) {
    codeEl.textContent = codeFromUrl;
    return;
  }

  window.location.replace('/');
});
