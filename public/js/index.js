document.addEventListener('DOMContentLoaded', loadUpcomingEvents);

async function loadUpcomingEvents() {
  const loadingEl = document.getElementById('events-loading');
  const emptyEl = document.getElementById('events-empty');
  const gridEl = document.getElementById('events-grid');
  const alertEl = document.getElementById('events-alert');

  try {
    const { ok, data } = await apiRequest('/api/events');
    loadingEl.classList.add('hidden');

    if (!ok) {
      showAlert(alertEl, data.error || 'تعذّر تحميل الفعاليات.');
      return;
    }

    const events = Array.isArray(data.events) ? data.events : [];
    if (events.length === 0) {
      emptyEl.classList.remove('hidden');
      return;
    }

    gridEl.innerHTML = '';
    for (const event of events) {
      gridEl.appendChild(createEventCard(event));
    }
    gridEl.classList.remove('hidden');
  } catch {
    loadingEl.classList.add('hidden');
    showAlert(alertEl, 'حدث خطأ في الاتصال بالسيرفر.');
  }
}

function createEventCard(event) {
  const card = document.createElement('article');
  card.className = 'card event-card';

  const body = document.createElement('div');
  const title = document.createElement('h3');
  title.className = 'event-card-title';
  title.textContent = event.title;

  const metaList = document.createElement('div');
  metaList.className = 'meta-list';

  const dateItem = document.createElement('div');
  dateItem.className = 'meta-item';
  dateItem.textContent = `التاريخ: ${formatArabicDate(event.date)}`;

  const locItem = document.createElement('div');
  locItem.className = 'meta-item';
  locItem.textContent = `المكان: ${event.location}`;

  metaList.appendChild(dateItem);
  metaList.appendChild(locItem);

  body.appendChild(title);
  body.appendChild(metaList);

  const footer = document.createElement('div');
  footer.className = 'event-card-footer';

  const badge = getAvailabilityBadge(event);
  const link = document.createElement('a');
  link.href = `/event.html?id=${encodeURIComponent(event._id)}`;
  link.className = event.remainingSeats > 0 ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
  link.textContent = event.remainingSeats > 0 ? 'التفاصيل والتسجيل' : 'عرض التفاصيل';

  footer.appendChild(badge);
  footer.appendChild(link);

  card.appendChild(body);
  card.appendChild(footer);

  return card;
}
