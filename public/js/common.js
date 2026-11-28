const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  calendar: [
    'M8 2v4',
    'M16 2v4',
    'M3 10h18',
    'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'
  ],
  pin: [
    'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z',
    'M12 10m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'
  ],
  users: [
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
    'M22 21v-2a4 4 0 0 0-3-3.87',
    'M16 3.13a4 4 0 0 1 0 7.75'
  ],
  arrowLeft: ['M19 12H5', 'M12 19l-7-7 7-7'],
  copy: [
    'M8 8m0 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z',
    'M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2'
  ],
  check: ['M20 6L9 17l-5-5'],
  plus: ['M12 5v14', 'M5 12h14'],
  edit: [
    'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7',
    'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z'
  ],
  trash: [
    'M3 6h18',
    'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
    'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'
  ],
  lock: [
    'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z',
    'M7 11V7a5 5 0 0 1 10 0v4'
  ]
};

function createIcon(name, small = false) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', small ? 'icon icon-sm' : 'icon');

  const paths = ICON_PATHS[name] || [];
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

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

function formatShortDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'تاريخ غير محدد';
  }
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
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

function createCapacityMeter(event) {
  const wrap = document.createElement('div');
  wrap.className = 'capacity-meter';

  const registered = Number(event.registeredCount) || 0;
  const capacity = Math.max(1, Number(event.capacity) || 1);
  const ratio = Math.min(100, Math.round((registered / capacity) * 100));

  const header = document.createElement('div');
  header.className = 'capacity-meter-header';

  const left = document.createElement('span');
  left.textContent = `المسجّلون: ${registered} من ${capacity}`;

  const right = document.createElement('span');
  right.textContent = `${ratio}%`;

  header.appendChild(left);
  header.appendChild(right);

  const track = document.createElement('div');
  track.className = 'capacity-track';

  const fill = document.createElement('div');
  fill.className = 'capacity-fill';
  if (event.remainingSeats <= 0) {
    fill.classList.add('is-full');
  } else if (event.remainingSeats <= 3) {
    fill.classList.add('is-warning');
  }
  fill.style.width = `${ratio}%`;

  track.appendChild(fill);
  wrap.appendChild(header);
  wrap.appendChild(track);
  return wrap;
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
