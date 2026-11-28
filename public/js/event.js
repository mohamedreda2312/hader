document.addEventListener('DOMContentLoaded', initEventPage);

async function initEventPage() {
  const params = new URLSearchParams(window.location.search);
  const eventId = params.get('id');

  const loadingEl = document.getElementById('event-loading');
  const pageAlertEl = document.getElementById('page-alert');
  const contentEl = document.getElementById('event-content');

  if (!eventId) {
    loadingEl.classList.add('hidden');
    showAlert(pageAlertEl, 'لم يتم تحديد الفعالية المطلوبة.');
    return;
  }

  try {
    const { ok, data } = await apiRequest(`/api/events/${encodeURIComponent(eventId)}`);
    loadingEl.classList.add('hidden');

    if (!ok || !data.event) {
      showAlert(pageAlertEl, data.error || 'الفعالية غير موجودة.');
      return;
    }

    renderEventDetails(data.event);
    contentEl.classList.remove('hidden');
    setupRegistrationForm(data.event);
  } catch {
    loadingEl.classList.add('hidden');
    showAlert(pageAlertEl, 'حدث خطأ أثناء تحميل بيانات الفعالية.');
  }
}

function renderEventDetails(event) {
  document.title = `${event.title} — حاضر`;

  const badgeWrap = document.getElementById('event-badge-wrap');
  badgeWrap.innerHTML = '';
  badgeWrap.appendChild(getAvailabilityBadge(event));

  document.getElementById('event-title').textContent = event.title;
  document.getElementById('event-date').textContent = formatArabicDate(event.date);
  document.getElementById('event-location').textContent = event.location;
  document.getElementById('event-seats').textContent = `${event.remainingSeats} من أصل ${event.capacity}`;
  document.getElementById('event-description').textContent = event.description;

  const meterWrap = document.getElementById('event-meter-wrap');
  meterWrap.innerHTML = '';
  meterWrap.appendChild(createCapacityMeter(event));
}

function setupRegistrationForm(event) {
  const form = document.getElementById('register-form');
  const submitBtn = document.getElementById('submit-btn');
  const statusAlert = document.getElementById('reg-status-alert');

  if (event.isExpired) {
    showAlert(statusAlert, 'عذرًا، انتهى موعد هذه الفعالية ولا يمكن التسجيل فيها.', 'warning');
    submitBtn.disabled = true;
    submitBtn.textContent = 'انتهى موعد التسجيل';
  } else if (event.remainingSeats <= 0) {
    showAlert(statusAlert, 'عذرًا، اكتملت جميع الأماكن المتاحة في هذه الفعالية.', 'warning');
    submitBtn.disabled = true;
    submitBtn.textContent = 'اكتملت الأماكن';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(statusAlert);

    const payload = {
      name: document.getElementById('name').value,
      email: document.getElementById('email').value,
      phone: document.getElementById('phone').value
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري تأكيد التسجيل...';

    try {
      const { ok, data } = await apiRequest(`/api/events/${encodeURIComponent(event._id)}/register`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (!ok) {
        showAlert(statusAlert, data.error || 'تعذّر إتمام التسجيل.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'تأكيد التسجيل';
        return;
      }

      sessionStorage.setItem('hader_last_registration', JSON.stringify(data));
      window.location.href = `/confirmation.html?code=${encodeURIComponent(data.registration.code)}`;
    } catch {
      showAlert(statusAlert, 'حدث خطأ في الاتصال بالسيرفر. حاول مرة أخرى.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'تأكيد التسجيل';
    }
  });
}
