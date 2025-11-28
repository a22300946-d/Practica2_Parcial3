// server.js
// Requiere: npm install express mysql2 dotenv helmet cors
require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');

const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors()); // en producción restringir orígenes

app.use(express.static(path.join(__dirname, 'public')));

// -------------------- Helpers de validación --------------------
function isValidPhone(phone) {
    return /^[0-9]{7,15}$/.test(phone); // entre 7 y 15 dígitos
}
function isValidDate(dateStr) {
    const d = Date.parse(dateStr);
    return !Number.isNaN(d) && /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}
function isValidTime(timeStr) {
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(timeStr);
}
// ----------------------------------------------------------------

// Obtener lista (buscar y filtrar por estado)
app.get('/api/appointments', async (req, res) => {
    try {
        const search = req.query.search || '';
        const status = req.query.status || '';
        const rows = await db.getAppointments({ search, status });
        res.json({ ok: true, data: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, error: 'Error al obtener citas' });
    }
});

app.get('/api/appointments/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const row = await db.getAppointment(id);
        if (!row) return res.status(404).json({ ok: false, error: 'Cita no encontrada' });
        res.json({ ok: true, data: row });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, error: 'Error al obtener la cita' });
    }
});

// Crear cita
app.post('/api/appointments', async (req, res) => {
    try {
        const { name, phone, date, time, reason, notes } = req.body;

        if (!name || !phone || !date || !time || !reason) {
            return res.status(400).json({ ok: false, error: 'Faltan campos obligatorios' });
        }
        if (!isValidPhone(phone)) {
            return res.status(400).json({ ok: false, error: 'Telefono invalido (solo digitos)' });
        }
        if (!isValidDate(date) || !isValidTime(time)) {
            return res.status(400).json({ ok: false, error: 'Fecha u hora con formato invalido' });
        }

        const exists = await db.appointmentExists({ name, date, time });
        if (exists) {
            return res.status(409).json({ ok: false, error: 'Ya existe una cita con ese nombre, fecha y hora' });
        }

        const id = await db.createAppointment({ name, phone, date, time, reason, notes });
        const newCita = await db.getAppointment(id);
        res.status(201).json({ ok: true, data: newCita });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, error: 'Error al crear la cita' });
    }
});

// Actualizar cita completa
app.put('/api/appointments/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { name, phone, date, time, reason, notes, status } = req.body;
        if (!name || !phone || !date || !time || !reason || !status) {
            return res.status(400).json({ ok: false, error: 'Faltan campos obligatorios' });
        }
        if (!isValidPhone(phone)) {
            return res.status(400).json({ ok: false, error: 'Teléfono inválido (solo dígitos)' });
        }
        if (!isValidDate(date) || !isValidTime(time)) {
            return res.status(400).json({ ok: false, error: 'Fecha u hora con formato inválido' });
        }

        const exists = await db.appointmentExists({ name, date, time, excludeId: id });
        if (exists) {
            return res.status(409).json({ ok: false, error: 'Otra cita con ese nombre, fecha y hora ya existe' });
        }

        const affected = await db.updateAppointment(id, { name, phone, date, time, reason, notes, status });
        if (!affected) return res.status(404).json({ ok: false, error: 'Cita no encontrada' });
        const updated = await db.getAppointment(id);
        res.json({ ok: true, data: updated });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, error: 'Error al actualizar la cita' });
    }
});

// Actualizar solo el estado
app.patch('/api/appointments/:id/status', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { status } = req.body;
        if (!['Pendiente', 'Completada', 'Cancelada'].includes(status)) {
            return res.status(400).json({ ok: false, error: 'Estado inválido' });
        }
        const affected = await db.updateAppointmentStatus(id, status);
        if (!affected) return res.status(404).json({ ok: false, error: 'Cita no encontrada' });
        const updated = await db.getAppointment(id);
        res.json({ ok: true, data: updated });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, error: 'Error al actualizar estado' });
    }
});

// Eliminar cita
app.delete('/api/appointments/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const affected = await db.deleteAppointment(id);
        if (!affected) return res.status(404).json({ ok: false, error: 'Cita no encontrada' });
        res.json({ ok: true, message: 'Cita eliminada correctamente' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, error: 'Error al eliminar la cita' });
    }
});

// catch-all para SPA
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});



app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});
