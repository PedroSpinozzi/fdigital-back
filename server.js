require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3001;

// =============================================
// DB Connection
// =============================================
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// =============================================
// Middleware
// =============================================
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// =============================================
// CLIENTES
// =============================================
app.get('/api/clientes', async (req, res) => {
  try {
    const { estado } = req.query;
    let query = `
      SELECT c.*,
        COUNT(DISTINCT s.id) as total_servicios,
        COUNT(DISTINCT t.id) FILTER (WHERE t.estado != 'Completada') as tareas_pendientes
      FROM clientes c
      LEFT JOIN servicios s ON s.cliente_id = c.id AND s.estado = 'Activo'
      LEFT JOIN tareas t ON t.cliente_id = c.id
    `;
    const params = [];
    if (estado) { query += ` WHERE c.estado = $1`; params.push(estado); }
    query += ` GROUP BY c.id ORDER BY c.estado ASC, c.nombre ASC`;
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/clientes/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM clientes WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/clientes', async (req, res) => {
  try {
    const { nombre, estado, fecha_ingreso, brand_partner, paid_media_specialist, smm, cm, disenadora, editor, creadores_contenido, link_drive_general, notas } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO clientes (nombre, estado, fecha_ingreso, brand_partner, paid_media_specialist, smm, cm, disenadora, editor, creadores_contenido, link_drive_general, notas)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [nombre, estado || 'Activo', fecha_ingreso, brand_partner, paid_media_specialist, smm, cm, disenadora, editor, creadores_contenido, link_drive_general, notas]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/clientes/:id', async (req, res) => {
  try {
    const { nombre, estado, fecha_ingreso, brand_partner, paid_media_specialist, smm, cm, disenadora, editor, creadores_contenido, link_drive_general, notas } = req.body;
    const { rows } = await pool.query(
      `UPDATE clientes SET nombre=$1, estado=$2, fecha_ingreso=$3, brand_partner=$4, paid_media_specialist=$5, smm=$6, cm=$7, disenadora=$8, editor=$9, creadores_contenido=$10, link_drive_general=$11, notas=$12
       WHERE id=$13 RETURNING *`,
      [nombre, estado, fecha_ingreso, brand_partner, paid_media_specialist, smm, cm, disenadora, editor, creadores_contenido, link_drive_general, notas, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/clientes/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM clientes WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================
// SERVICIOS
// =============================================
app.get('/api/servicios', async (req, res) => {
  try {
    const { cliente_id, estado } = req.query;
    let query = `
      SELECT s.*, c.nombre as cliente_nombre,
        COUNT(t.id) FILTER (WHERE t.estado != 'Completada') as tareas_pendientes
      FROM servicios s
      LEFT JOIN clientes c ON c.id = s.cliente_id
      LEFT JOIN tareas t ON t.servicio_id = s.id
    `;
    const params = [];
    const conditions = [];
    if (cliente_id) { params.push(cliente_id); conditions.push(`s.cliente_id = $${params.length}`); }
    if (estado) { params.push(estado); conditions.push(`s.estado = $${params.length}`); }
    if (conditions.length) query += ` WHERE ${conditions.join(' AND ')}`;
    query += ` GROUP BY s.id, c.nombre ORDER BY c.nombre ASC, s.nombre ASC`;
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/servicios/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, c.nombre as cliente_nombre FROM servicios s LEFT JOIN clientes c ON c.id = s.cliente_id WHERE s.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Servicio no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/servicios', async (req, res) => {
  try {
    const { nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, fecha_fin, frecuencia, descripcion } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO servicios (nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, fecha_fin, frecuencia, descripcion)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [nombre, estado || 'Activo', cliente_id, tipo_servicio, categoria, fecha_inicio, fecha_fin, frecuencia, descripcion]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/servicios/:id', async (req, res) => {
  try {
    const { nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, fecha_fin, frecuencia, descripcion } = req.body;
    const { rows } = await pool.query(
      `UPDATE servicios SET nombre=$1, estado=$2, cliente_id=$3, tipo_servicio=$4, categoria=$5, fecha_inicio=$6, fecha_fin=$7, frecuencia=$8, descripcion=$9
       WHERE id=$10 RETURNING *`,
      [nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, fecha_fin, frecuencia, descripcion, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Servicio no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/servicios/:id/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    const { rows } = await pool.query('UPDATE servicios SET estado=$1 WHERE id=$2 RETURNING *', [estado, req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/servicios/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM servicios WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================
// TAREAS
// =============================================
app.get('/api/tareas', async (req, res) => {
  try {
    const { cliente_id, servicio_id, estado, responsable } = req.query;
    let query = `
      SELECT t.*, c.nombre as cliente_nombre, s.nombre as servicio_nombre, s.categoria as servicio_categoria
      FROM tareas t
      LEFT JOIN clientes c ON c.id = t.cliente_id
      LEFT JOIN servicios s ON s.id = t.servicio_id
    `;
    const params = [];
    const conditions = [];
    if (cliente_id) { params.push(cliente_id); conditions.push(`t.cliente_id = $${params.length}`); }
    if (servicio_id) { params.push(servicio_id); conditions.push(`t.servicio_id = $${params.length}`); }
    if (estado) { params.push(estado); conditions.push(`t.estado = $${params.length}`); }
    if (responsable) { params.push(responsable); conditions.push(`t.responsable = $${params.length}`); }
    if (conditions.length) query += ` WHERE ${conditions.join(' AND ')}`;
    query += ` ORDER BY CASE t.prioridad WHEN 'Alta' THEN 1 WHEN 'Media' THEN 2 WHEN 'Baja' THEN 3 END, t.fecha_limite ASC NULLS LAST`;
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tareas', async (req, res) => {
  try {
    const { nombre, estado, responsable, fecha_limite, cliente_id, servicio_id, brief, alcance, link_manual_marca, prioridad } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO tareas (nombre, estado, responsable, fecha_limite, cliente_id, servicio_id, brief, alcance, link_manual_marca, prioridad)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [nombre, estado || 'Pendiente', responsable, fecha_limite, cliente_id, servicio_id, brief, alcance, link_manual_marca, prioridad || 'Media']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/tareas/:id', async (req, res) => {
  try {
    const { nombre, estado, responsable, fecha_limite, cliente_id, servicio_id, brief, alcance, link_manual_marca, prioridad } = req.body;
    const { rows } = await pool.query(
      `UPDATE tareas SET nombre=$1, estado=$2, responsable=$3, fecha_limite=$4, cliente_id=$5, servicio_id=$6, brief=$7, alcance=$8, link_manual_marca=$9, prioridad=$10
       WHERE id=$11 RETURNING *`,
      [nombre, estado, responsable, fecha_limite, cliente_id, servicio_id, brief, alcance, link_manual_marca, prioridad, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/tareas/:id/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    const { rows } = await pool.query('UPDATE tareas SET estado=$1 WHERE id=$2 RETURNING *', [estado, req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/tareas/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM tareas WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================
// CONTENIDO
// =============================================
app.get('/api/contenido', async (req, res) => {
  try {
    const { cliente_id, estado, mes, anio } = req.query;
    let query = `
      SELECT co.*, c.nombre as cliente_nombre
      FROM contenido co
      LEFT JOIN clientes c ON c.id = co.cliente_id
    `;
    const params = [];
    const conditions = [];
    if (cliente_id) { params.push(cliente_id); conditions.push(`co.cliente_id = $${params.length}`); }
    if (estado) { params.push(estado); conditions.push(`co.estado = $${params.length}`); }
    if (mes && anio) {
      params.push(anio, mes);
      conditions.push(`EXTRACT(YEAR FROM co.fecha_publicacion) = $${params.length - 1} AND EXTRACT(MONTH FROM co.fecha_publicacion) = $${params.length}`);
    }
    if (conditions.length) query += ` WHERE ${conditions.join(' AND ')}`;
    query += ` ORDER BY co.fecha_publicacion ASC NULLS LAST`;
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/contenido', async (req, res) => {
  try {
    const { nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, link_material_crudo, link_material_final, responsable, notas } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO contenido (nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, link_material_crudo, link_material_final, responsable, notas)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [nombre, estado || 'Inbox', cliente_id, tipo_pieza, plataformas, fecha_publicacion, link_material_crudo, link_material_final, responsable, notas]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/contenido/:id', async (req, res) => {
  try {
    const { nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, link_material_crudo, link_material_final, responsable, notas } = req.body;
    const { rows } = await pool.query(
      `UPDATE contenido SET nombre=$1, estado=$2, cliente_id=$3, tipo_pieza=$4, plataformas=$5, fecha_publicacion=$6, link_material_crudo=$7, link_material_final=$8, responsable=$9, notas=$10
       WHERE id=$11 RETURNING *`,
      [nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, link_material_crudo, link_material_final, responsable, notas, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Contenido no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/contenido/:id/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    const { rows } = await pool.query('UPDATE contenido SET estado=$1 WHERE id=$2 RETURNING *', [estado, req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/contenido/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM contenido WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================
// DASHBOARD / ESTADÍSTICAS
// =============================================
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const [clientes, tareas, contenido, servicios] = await Promise.all([
      pool.query(`SELECT estado, COUNT(*) as total FROM clientes GROUP BY estado`),
      pool.query(`SELECT estado, COUNT(*) as total FROM tareas GROUP BY estado`),
      pool.query(`SELECT estado, COUNT(*) as total FROM contenido GROUP BY estado`),
      pool.query(`SELECT estado, COUNT(*) as total FROM servicios GROUP BY estado`)
    ]);

    const tareasVencidas = await pool.query(
      `SELECT COUNT(*) as total FROM tareas WHERE fecha_limite < CURRENT_DATE AND estado != 'Completada'`
    );

    const contenidoProximo = await pool.query(
      `SELECT co.*, c.nombre as cliente_nombre FROM contenido co
       LEFT JOIN clientes c ON c.id = co.cliente_id
       WHERE co.fecha_publicacion BETWEEN CURRENT_DATE AND CURRENT_DATE + 7
       AND co.estado != 'Publicado'
       ORDER BY co.fecha_publicacion ASC LIMIT 5`
    );

    const tareasUrgentes = await pool.query(
      `SELECT t.*, c.nombre as cliente_nombre, s.nombre as servicio_nombre
       FROM tareas t
       LEFT JOIN clientes c ON c.id = t.cliente_id
       LEFT JOIN servicios s ON s.id = t.servicio_id
       WHERE t.estado != 'Completada' AND t.prioridad = 'Alta'
       ORDER BY t.fecha_limite ASC NULLS LAST LIMIT 5`
    );

    res.json({
      clientes: clientes.rows,
      tareas: tareas.rows,
      contenido: contenido.rows,
      servicios: servicios.rows,
      tareas_vencidas: tareasVencidas.rows[0].total,
      contenido_proximo: contenidoProximo.rows,
      tareas_urgentes: tareasUrgentes.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================
// SERVER
// =============================================
app.listen(PORT, () => {
  console.log(`🚀 F Digital API corriendo en puerto ${PORT}`);
});
