let cachedEvents = [];

document.addEventListener('DOMContentLoaded', initAdminDashboard);

async function initAdminDashboard() {
  const sessionOk = await verifyAdminSession();
  if (!sessionOk) return;

  setupEventForm();
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('cancel-edit-btn').addEventListener('click', resetFormToCreate);
  document.getElementById('close-reg-btn').addEventListener('click', () => {
    document.getElementById('registrations-panel').classList.add('hidden');
  });

  await loadAdminEvents();
}

async function verifyAdminSession() {
  try {
    const { ok } = await apiRequest('/api/admin/session');
    if (!ok) {
      window.location.replace('/admin-login.html');
      return false;
    }
    return true;
  } catch {
    window.location.replace('/admin-login.html');
    return false;
  }
}

async function handleLogout() {
  await apiRequest('/api/admin/logout', { method: 'POST' }).catch(() => {});
  window.location.replace('/admin-login.html');
}

async function loadAdminEvents() {
  const loadingEl = document.getElementById('admin-events-loading');
  const emptyEl = document.getElementById('admin-events-empty');
  const listEl = document.getElementById('admin-events-list');
  const adminAlert = document.getElementById('admin-alert');

  try {
    const { ok, status, data } = await apiRequest('/api/admin/events');
    loadingEl.classList.add('hidden');

    if (status === 401) {
      window.location.replace('/admin-login.html');
      return;
    }

    if (!ok) {
      showAlert(adminAlert, data.error || 'تعذّر تحميل الفعاليات.');
      return;
    }

    cachedEvents = Array.isArray(data.events) ? data.events : [];
    updateStats(cachedEvents);

    if (cachedEvents.length === 0) {
      listEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.innerHTML = '';
    for (const event of cachedEvents) {
      listEl.appendChild(createAdminEventItem(event));
    }
    listEl.classList.remove('hidden');
  } catch {
    loadingEl.classList.add('hidden');
    showAlert(adminAlert, 'حدث خطأ في الاتصال بالسيرفر.');
  }
}

function updateStats(events) {
  document.getElementById('stat-events').textContent = String(events.length);
  const totalRegs = events.reduce((sum, ev) => sum + (Number(ev.registeredCount) || 0), 0);
  document.getElementById('stat-registrations').textContent = String(totalRegs);
}

function createAdminEventItem(event) {
  const card = document.createElement('article');
  card.className = 'card admin-event-item';

  const info = document.createElement('div');
  info.style.flex = '1 1 260px';

  const titleRow = document.createElement('div');
  titleRow.style.display = 'flex';
  titleRow.style.alignItems = 'center';
  titleRow.style.gap = '10px';
  titleRow.style.flexWrap = 'wrap';
  titleRow.style.marginBottom = '8px';

  const title = document.createElement('h3');
  title.style.margin = '0';
  title.style.fontSize = '1.08rem';
  title.style.fontWeight = '800';
  title.textContent = event.title;

  titleRow.appendChild(title);
  titleRow.appendChild(getAvailabilityBadge(event));

  const meta = document.createElement('div');
  meta.className = 'meta-list';

  const dateLine = document.createElement('div');
  dateLine.textContent = `التاريخ: ${formatArabicDate(event.date)}`;

  const locLine = document.createElement('div');
  locLine.textContent = `المكان: ${event.location}`;

  const seatsLine = document.createElement('div');
  seatsLine.textContent = `المسجّلون: ${event.registeredCount} / ${event.capacity} (المتاح: ${event.remainingSeats})`;

  meta.appendChild(dateLine);
  meta.appendChild(locLine);
  meta.appendChild(seatsLine);

  info.appendChild(titleRow);
  info.appendChild(meta);

  const actions = document.createElement('div');
  actions.className = 'admin-event-actions';

  const viewBtn = document.createElement('button');
  viewBtn.type = 'button';
  viewBtn.className = 'btn btn-primary btn-sm';
  viewBtn.textContent = `عرض المسجّلين (${event.registeredCount})`;
  viewBtn.addEventListener('click', () => loadEventRegistrations(event._id));

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-outline btn-sm';
  editBtn.textContent = 'تعديل';
  editBtn.addEventListener('click', () => populateFormForEdit(event));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-danger btn-sm';
  deleteBtn.textContent = 'حذف';
  deleteBtn.addEventListener('click', () => handleDeleteEvent(event));

  actions.appendChild(viewBtn);
  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  card.appendChild(info);
  card.appendChild(actions);
  return card;
}

function toLocalDateTimeInputValue(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function populateFormForEdit(event) {
  document.getElementById('event-id').value = event._id;
  document.getElementById('title').value = event.title;
  document.getElementById('location').value = event.location;
  document.getElementById('date').value = toLocalDateTimeInputValue(event.date);
  document.getElementById('capacity').value = String(event.capacity);
  document.getElementById('description').value = event.description;

  document.getElementById('form-heading').textContent = 'تعديل الفعالية';
  document.getElementById('save-event-btn').textContent = 'حفظ التعديلات';
  document.getElementById('cancel-edit-btn').classList.remove('hidden');
  clearAlert(document.getElementById('form-alert'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetFormToCreate() {
  document.getElementById('event-form').reset();
  document.getElementById('event-id').value = '';
  document.getElementById('form-heading').textContent = 'إضافة فعالية جديدة';
  document.getElementById('save-event-btn').textContent = 'إضافة الفعالية';
  document.getElementById('cancel-edit-btn').classList.add('hidden');
  clearAlert(document.getElementById('form-alert'));
}

function setupEventForm() {
  const form = document.getElementById('event-form');
  const formAlert = document.getElementById('form-alert');
  const saveBtn = document.getElementById('save-event-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(formAlert);

    const eventId = document.getElementById('event-id').value.trim();
    const dateInput = document.getElementById('date').value;
    const payload = {
      title: document.getElementById('title').value,
      location: document.getElementById('location').value,
      date: dateInput ? new Date(dateInput).toISOString() : '',
      capacity: Number(document.getElementById('capacity').value),
      description: document.getElementById('description').value
    };

    const isEditing = Boolean(eventId);
    saveBtn.disabled = true;
    saveBtn.textContent = isEditing ? 'جاري الحفظ...' : 'جاري الإضافة...';

    try {
      const url = isEditing
        ? `/api/admin/events/${encodeURIComponent(eventId)}`
        : '/api/admin/events';
      const method = isEditing ? 'PUT' : 'POST';

      const { ok, status, data } = await apiRequest(url, {
        method,
        body: JSON.stringify(payload)
      });

      if (status === 401) {
        window.location.replace('/admin-login.html');
        return;
      }

      if (!ok) {
        showAlert(formAlert, data.error || 'تعذّر حفظ الفعالية.');
        saveBtn.disabled = false;
        saveBtn.textContent = isEditing ? 'حفظ التعديلات' : 'إضافة الفعالية';
        return;
      }

      resetFormToCreate();
      showAlert(formAlert, data.message || 'تم الحفظ بنجاح.', 'success');
      saveBtn.disabled = false;
      await loadAdminEvents();
    } catch {
      showAlert(formAlert, 'حدث خطأ في الاتصال بالسيرفر.');
      saveBtn.disabled = false;
      saveBtn.textContent = isEditing ? 'حفظ التعديلات' : 'إضافة الفعالية';
    }
  });
}

async function handleDeleteEvent(event) {
  const confirmed = window.confirm(`هل أنت متأكد من حذف فعالية "${event.title}" وجميع تسجيلاتها؟`);
  if (!confirmed) return;

  const adminAlert = document.getElementById('admin-alert');
  clearAlert(adminAlert);

  try {
    const { ok, status, data } = await apiRequest(`/api/admin/events/${encodeURIComponent(event._id)}`, {
      method: 'DELETE'
    });

    if (status === 401) {
      window.location.replace('/admin-login.html');
      return;
    }

    if (!ok) {
      showAlert(adminAlert, data.error || 'تعذّر حذف الفعالية.');
      return;
    }

    const regPanel = document.getElementById('registrations-panel');
    if (regPanel.dataset.eventId === event._id) {
      regPanel.classList.add('hidden');
    }

    showAlert(adminAlert, data.message || 'تم حذف الفعالية بنجاح.', 'success');
    await loadAdminEvents();
  } catch {
    showAlert(adminAlert, 'حدث خطأ أثناء الحذف.');
  }
}

async function loadEventRegistrations(eventId) {
  const panel = document.getElementById('registrations-panel');
  const titleEl = document.getElementById('reg-panel-title');
  const emptyEl = document.getElementById('reg-empty');
  const tableWrap = document.getElementById('reg-table-wrap');
  const tbody = document.getElementById('reg-tbody');
  const adminAlert = document.getElementById('admin-alert');

  clearAlert(adminAlert);

  try {
    const { ok, status, data } = await apiRequest(
      `/api/admin/events/${encodeURIComponent(eventId)}/registrations`
    );

    if (status === 401) {
      window.location.replace('/admin-login.html');
      return;
    }

    if (!ok) {
      showAlert(adminAlert, data.error || 'تعذّر جلب المسجّلين.');
      return;
    }

    panel.dataset.eventId = eventId;
    titleEl.textContent = `المسجّلون في: ${data.event.title}`;

    const registrations = Array.isArray(data.registrations) ? data.registrations : [];
    tbody.innerHTML = '';

    if (registrations.length === 0) {
      tableWrap.classList.add('hidden');
      emptyEl.classList.remove('hidden');
    } else {
      emptyEl.classList.add('hidden');
      for (const reg of registrations) {
        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.textContent = reg.name;

        const tdEmail = document.createElement('td');
        tdEmail.dir = 'ltr';
        tdEmail.style.textAlign = 'right';
        tdEmail.textContent = reg.email;

        const tdPhone = document.createElement('td');
        tdPhone.dir = 'ltr';
        tdPhone.style.textAlign = 'right';
        tdPhone.textContent = reg.phone;

        const tdCode = document.createElement('td');
        tdCode.dir = 'ltr';
        tdCode.style.textAlign = 'right';
        tdCode.style.fontWeight = '700';
        tdCode.style.color = 'var(--primary)';
        tdCode.textContent = reg.code;

        const tdCreated = document.createElement('td');
        tdCreated.textContent = formatArabicDate(reg.createdAt);

        tr.appendChild(tdName);
        tr.appendChild(tdEmail);
        tr.appendChild(tdPhone);
        tr.appendChild(tdCode);
        tr.appendChild(tdCreated);
        tbody.appendChild(tr);
      }
      tableWrap.classList.remove('hidden');
    }

    panel.classList.remove('hidden');
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch {
    showAlert(adminAlert, 'حدث خطأ أثناء تحميل المسجّلين.');
  }
}
