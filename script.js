// script.js - lógica cliente para CRUD de citas (versión SIN búsqueda ni filtro)
const $ = id => document.getElementById(id);
const formTitle = $('form-title');
const msgEl = $('message');
const form = $('appointment-form');
const saveBtn = $('save-btn');
const cancelBtn = $('cancel-btn');
const idInput = $('id');
const nameInput = $('name');
const phoneInput = $('phone');
const dateInput = $('date');
const timeInput = $('time');
const reasonInput = $('reason');
const notesInput = $('notes');
const statusSelect = $('status');
const statusLabel = $('status-label');

const refreshBtn = $('btn-refresh');
const tbody = $('appointments-body');

function showMessage(text, type = 'error') {
    msgEl.textContent = text;
    msgEl.className = 'msg ' + (type === 'ok' ? 'ok' : 'error');
    msgEl.classList.remove('hidden');
    setTimeout(() => { msgEl.classList.add('hidden'); }, 5000);
}

function clearForm() {
    idInput.value = '';
    nameInput.value = '';
    phoneInput.value = '';
    dateInput.value = '';
    timeInput.value = '';
    reasonInput.value = '';
    notesInput.value = '';
    statusSelect.value = 'Pendiente';
    statusLabel.classList.add('hidden');
    formTitle.textContent = 'Agregar cita';
}

function validateForm() {
    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const date = dateInput.value;
    const time = timeInput.value;
    const reason = reasonInput.value.trim();
    if (!name || !phone || !date || !time || !reason) {
        showMessage('Rellena todos los campos obligatorios.', 'error');
        return false;
    }
    if (!/^[0-9]{7,15}$/.test(phone)) {
        showMessage('El teléfono debe contener solo dígitos (7-15).', 'error');
        return false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        showMessage('Formato de fecha inválido.', 'error');
        return false;
    }
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)) {
        showMessage('Formato de hora inválido.', 'error');
        return false;
    }
    return true;
}

async function fetchAppointments() {
    tbody.innerHTML = '<tr><td colspan="8">Cargando...</td></tr>';
    const url = `/api/appointments`;
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Error');
        renderAppointments(data.data);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="8">Error cargando citas.</td></tr>`;
        console.error(err);
    }
}

function renderAppointments(list) {
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8">No hay citas registradas.</td></tr>';
        return;
    }
    tbody.innerHTML = '';
    list.forEach(a => {
        const tr = document.createElement('tr');

        const notesCell = a.notes ? `<span class="notes-ind">Sí</span>` : `<span class="small">—</span>`;
        tr.innerHTML = `
      <td>${escapeHtml(a.name)}</td>
      <td>${escapeHtml(a.phone)}</td>
      <td>${escapeHtml(a.date)}</td>
      <td>${escapeHtml(a.time)}</td>
      <td>${escapeHtml(a.reason)}</td>
      <td style="text-align:center">${notesCell}</td>
      <td>
        <select data-id="${a.id}" class="status-select">
          <option ${a.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
          <option ${a.status === 'Completada' ? 'selected' : ''}>Completada</option>
          <option ${a.status === 'Cancelada' ? 'selected' : ''}>Cancelada</option>
        </select>
      </td>
      <td class="actions">
        <button data-id="${a.id}" class="btn-edit">Editar</button>
        <button data-id="${a.id}" class="btn-delete">Eliminar</button>
      </td>
    `;
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-edit').forEach(b => b.addEventListener('click', onEdit));
    document.querySelectorAll('.btn-delete').forEach(b => b.addEventListener('click', onDelete));
    document.querySelectorAll('.status-select').forEach(s => s.addEventListener('change', onStatusChange));
}

function escapeHtml(str) {
    if (!str && str !== 0) return '';
    return String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

async function onEdit(e) {
    const id = e.currentTarget.dataset.id;
    try {
        const res = await fetch(`/api/appointments/${id}`);
        const data = await res.json();
        if (!data.ok) { showMessage('Error al cargar la cita', 'error'); return; }
        const a = data.data;
        idInput.value = a.id;
        nameInput.value = a.name;
        phoneInput.value = a.phone;
        dateInput.value = a.date;
        timeInput.value = a.time;
        reasonInput.value = a.reason;
        notesInput.value = a.notes || '';
        statusSelect.value = a.status || 'Pendiente';
        statusLabel.classList.remove('hidden');
        formTitle.textContent = 'Editar cita';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
        showMessage('Error al obtener la cita', 'error');
        console.error(err);
    }
}

async function onDelete(e) {
    const id = e.currentTarget.dataset.id;
    if (!confirm('Confirmas eliminar esta cita?')) return;
    try {
        const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!data.ok) { showMessage(data.error || 'Error al eliminar', 'error'); return; }
        showMessage('Cita eliminada correctamente', 'ok');
        clearForm();
        await fetchAppointments();
    } catch (err) {
        showMessage('Error al eliminar', 'error');
        console.error(err);
    }
}

async function onStatusChange(e) {
    const id = e.currentTarget.dataset.id;
    const status = e.currentTarget.value;
    try {
        const res = await fetch(`/api/appointments/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        const data = await res.json();
        if (!data.ok) { showMessage(data.error || 'Error al actualizar estado', 'error'); await fetchAppointments(); return; }
        showMessage('Estado actualizado', 'ok');
        await fetchAppointments();
    } catch (err) {
        showMessage('Error al actualizar estado', 'error');
        console.error(err);
    }
}

form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!validateForm()) return;

    const payload = {
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        date: dateInput.value,
        time: timeInput.value,
        reason: reasonInput.value.trim(),
        notes: notesInput.value.trim()
    };

    const editingId = idInput.value;
    try {
        if (editingId) {
            payload.status = statusSelect.value;
            const res = await fetch(`/api/appointments/${editingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!data.ok) {
                showMessage(data.error || 'Error al actualizar', 'error');
                return;
            }
            showMessage('Cita actualizada correctamente', 'ok');
        } else {
            const res = await fetch('/api/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!data.ok) {
                showMessage(data.error || 'Error al crear cita', 'error');
                return;
            }
            showMessage('Cita creada correctamente', 'ok');
        }
        clearForm();
        await fetchAppointments();
    } catch (err) {
        showMessage('Error al guardar cita', 'error');
        console.error(err);
    }
});

cancelBtn.addEventListener('click', (e) => {
    e.preventDefault();
    clearForm();
});

refreshBtn.addEventListener('click', fetchAppointments);

clearForm();
fetchAppointments();
