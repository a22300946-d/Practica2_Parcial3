
require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST === 'localhost' ? '127.0.0.1' : (process.env.DB_HOST || '127.0.0.1'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS ?? process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'citas_db',
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
    connectTimeout: 10000,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});



async function getAppointments({ search = '', status = '' } = {}) {
    let sql = `SELECT id, nombre AS name, telefono AS phone, 
                    DATE_FORMAT(fecha, '%Y-%m-%d') as date, 
                    TIME_FORMAT(hora, '%H:%i') as time, 
                    motivo AS reason, notas AS notes, estado AS status
             FROM citas`;
    const params = [];
    const conditions = [];
    if (search) {
        conditions.push(`nombre LIKE ?`);
        params.push(`%${search}%`);
    }
    if (status) {
        conditions.push(`estado = ?`);
        params.push(status);
    }
    if (conditions.length) {
        sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY fecha ASC, hora ASC';
    const [rows] = await pool.query(sql, params);
    return rows;
}

async function getAppointment(id) {
    const [rows] = await pool.query(
        `SELECT id, nombre AS name, telefono AS phone, 
            DATE_FORMAT(fecha, '%Y-%m-%d') as date,
            TIME_FORMAT(hora, '%H:%i') as time, 
            motivo AS reason, notas AS notes, estado AS status
     FROM citas WHERE id = ?`,
        [id]
    );
    return rows[0];
}

async function appointmentExists({ name, date, time, excludeId = null }) {
    let sql = `SELECT id FROM citas WHERE nombre = ? AND fecha = ? AND hora = ?`;
    const params = [name, date, time];
    if (excludeId) {
        sql += ' AND id <> ?';
        params.push(excludeId);
    }
    const [rows] = await pool.query(sql, params);
    return rows.length > 0;
}

async function createAppointment({ name, phone, date, time, reason, notes = '' }) {
    const [result] = await pool.query(
        `INSERT INTO citas (nombre, telefono, fecha, hora, motivo, notas) VALUES (?, ?, ?, ?, ?, ?)`,
        [name, phone, date, time, reason, notes]
    );
    return result.insertId;
}

async function updateAppointment(id, { name, phone, date, time, reason, notes, status }) {
    const [result] = await pool.query(
        `UPDATE citas SET nombre = ?, telefono = ?, fecha = ?, hora = ?, motivo = ?, notas = ?, estado = ? WHERE id = ?`,
        [name, phone, date, time, reason, notes, status, id]
    );
    return result.affectedRows;
}

async function updateAppointmentStatus(id, status) {
    const [result] = await pool.query(
        `UPDATE citas SET estado = ? WHERE id = ?`,
        [status, id]
    );
    return result.affectedRows;
}

async function deleteAppointment(id) {
    const [result] = await pool.query(`DELETE FROM citas WHERE id = ?`, [id]);
    return result.affectedRows;
}

module.exports = {
    pool,
    getAppointments,
    getAppointment,
    appointmentExists,
    createAppointment,
    updateAppointment,
    updateAppointmentStatus,
    deleteAppointment
};
