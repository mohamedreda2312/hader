function formatArabicDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'تاريخ غير محدد';
  }
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function getAvailabilityBadge(event) {
  const span = document.createElement('span');
  span.className = 'badge';

  if (event.isExpired) {
    span.classList.add('badge-muted');
    span.textContent = 'انتهى الموعد';
    return span;
  }

  if (event.remainingSeats <= 0) {
    span.classList.add('badge-danger');
    span.textContent = 'مكتملة العدد';
    return span;
  }

  if (event.remainingSeats <= 3) {
    span.classList.add('badge-warning');
    span.textContent = `متاح ${event.remainingSeats} أماكن فقط`;
    return span;
  }

  span.classList.add('badge-available');
  span.textContent = `متاح ${event.remainingSeats} مكان`;
  return span;
}

function showAlert(container, message, type = 'error') {
  if (!container) return;
  container.className = `alert alert-${type}`;
  container.textContent = message;
  container.classList.remove('hidden');
}

function clearAlert(container) {
  if (!container) return;
  container.textContent = '';
  container.classList.add('hidden');
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}
