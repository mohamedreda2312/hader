document.addEventListener('DOMContentLoaded', loadUpcomingEvents);

async function loadUpcomingEvents() {
  const loadingEl = document.getElementById('events-loading');
  const emptyEl = document.getElementById('events-empty');
  const gridEl = document.getElementById('events-grid');
  const alertEl = document.getElementById('events-alert');
  const countEl = document.getElementById('upcoming-count');

  try {
    const { ok, data } = await apiRequest('/api/events');
    loadingEl.classList.add('hidden');

    if (!ok) {
      showAlert(alertEl, data.error || 'تعذّر تحميل الفعاليات.');
      return;
    }

    const events = Array.isArray(data.events) ? data.events : [];
    if (events.length === 0) {
      countEl.textContent = 'لا توجد فعاليات متاحة حاليًا';
      emptyEl.classList.remove('hidden');
      return;
    }

    countEl.textContent = `متاح ${events.length} فعالية قادمة للتسجيل`;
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

  const topRow = document.createElement('div');
  topRow.className = 'event-card-top';

  const datePill = document.createElement('span');
  datePill.className = 'date-pill';
  datePill.appendChild(createIcon('calendar', true));
  const dateText = document.createElement('span');
  dateText.textContent = formatShortDate(event.date);
  datePill.appendChild(dateText);

  topRow.appendChild(datePill);
  topRow.appendChild(getAvailabilityBadge(event));

  const title = document.createElement('h3');
  title.className = 'event-card-title';
  title.textContent = event.title;

  const metaList = document.createElement('div');
  metaList.className = 'meta-list';

  const dateItem = document.createElement('div');
  dateItem.className = 'meta-item';
  dateItem.appendChild(createIcon('calendar', true));
  const dateSpan = document.createElement('span');
  dateSpan.textContent = formatArabicDate(event.date);
  dateItem.appendChild(dateSpan);

  const locItem = document.createElement('div');
  locItem.className = 'meta-item';
  locItem.appendChild(createIcon('pin', true));
  const locSpan = document.createElement('span');
  locSpan.textContent = event.location;
  locItem.appendChild(locSpan);

  metaList.appendChild(dateItem);
  metaList.appendChild(locItem);

  body.appendChild(topRow);
  body.appendChild(title);
  body.appendChild(metaList);
  body.appendChild(createCapacityMeter(event));

  const footer = document.createElement('div');
  footer.className = 'event-card-footer';

  const seatsNote = document.createElement('span');
  seatsNote.style.fontSize = '0.84rem';
  seatsNote.style.fontWeight = '700';
  seatsNote.style.color = event.remainingSeats > 0 ? 'var(--primary)' : 'var(--danger)';
  seatsNote.textContent = event.remainingSeats > 0
    ? `${event.remainingSeats} مقعد متاح`
    : 'لا توجد مقاعد متاحة';

  const link = document.createElement('a');
  link.href = `/event.html?id=${encodeURIComponent(event._id)}`;
  link.className = event.remainingSeats > 0 ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
  const linkLabel = document.createElement('span');
  linkLabel.textContent = event.remainingSeats > 0 ? 'التفاصيل والتسجيل' : 'عرض التفاصيل';
  link.appendChild(linkLabel);
  link.appendChild(createIcon('arrowLeft', true));

  footer.appendChild(seatsNote);
  footer.appendChild(link);

  card.appendChild(body);
  card.appendChild(footer);

  return card;
}
