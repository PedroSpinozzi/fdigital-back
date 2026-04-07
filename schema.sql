-- =============================================
-- F Digital - Sistema de Gestión Operativa
-- Schema PostgreSQL para Railway
-- =============================================

-- Extension para UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TABLA: clientes
-- =============================================
CREATE TABLE IF NOT EXISTS clientes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre VARCHAR(255) NOT NULL,
  estado VARCHAR(50) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
  fecha_ingreso DATE DEFAULT CURRENT_DATE,
  brand_partner VARCHAR(255),
  paid_media_specialist VARCHAR(255),
  smm VARCHAR(255),
  cm VARCHAR(255),
  disenadora VARCHAR(255),
  editor VARCHAR(255),
  creadores_contenido TEXT[], -- Array de nombres
  link_drive_general TEXT,
  logo_url TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLA: servicios
-- =============================================
CREATE TABLE IF NOT EXISTS servicios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre VARCHAR(255) NOT NULL,
  estado VARCHAR(50) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Pausado', 'Finalizado')),
  cliente_id UUID REFERENCES clientes(id) ON DELETE CASCADE,
  tipo_servicio VARCHAR(50) CHECK (tipo_servicio IN ('One-shot', 'Always on')),
  categoria VARCHAR(100) CHECK (categoria IN ('Paid Media', 'Social Media', 'Creacion de contenido', 'Edicion y diseno', 'Activaciones', 'Consultoria / Estrategia')),
  fecha_inicio DATE,
  fecha_fin DATE,
  frecuencia VARCHAR(100), -- para always on
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLA: tareas
-- =============================================
CREATE TABLE IF NOT EXISTS tareas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre VARCHAR(255) NOT NULL,
  estado VARCHAR(50) DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'En curso', 'Completada')),
  responsable VARCHAR(255),
  fecha_limite DATE,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  servicio_id UUID REFERENCES servicios(id) ON DELETE SET NULL,
  brief TEXT,
  alcance TEXT,
  link_manual_marca TEXT,
  prioridad VARCHAR(20) DEFAULT 'Media' CHECK (prioridad IN ('Alta', 'Media', 'Baja')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLA: contenido
-- =============================================
CREATE TABLE IF NOT EXISTS contenido (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre VARCHAR(255) NOT NULL,
  estado VARCHAR(50) DEFAULT 'Inbox' CHECK (estado IN ('Inbox', 'Guionado', 'Grabar', 'Editar', 'Listo para publicar', 'Publicado')),
  cliente_id UUID REFERENCES clientes(id) ON DELETE CASCADE,
  tipo_pieza VARCHAR(50) CHECK (tipo_pieza IN ('Reel', 'Post', 'Carrusel', 'Story', 'Video')),
  plataformas TEXT[], -- Array: ['Instagram', 'TikTok', 'YouTube', 'LinkedIn']
  fecha_publicacion DATE,
  link_material_crudo TEXT,
  link_material_final TEXT,
  responsable VARCHAR(255),
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ÍNDICES para performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_servicios_cliente ON servicios(cliente_id);
CREATE INDEX IF NOT EXISTS idx_tareas_cliente ON tareas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_tareas_servicio ON tareas(servicio_id);
CREATE INDEX IF NOT EXISTS idx_tareas_estado ON tareas(estado);
CREATE INDEX IF NOT EXISTS idx_tareas_responsable ON tareas(responsable);
CREATE INDEX IF NOT EXISTS idx_contenido_cliente ON contenido(cliente_id);
CREATE INDEX IF NOT EXISTS idx_contenido_fecha ON contenido(fecha_publicacion);
CREATE INDEX IF NOT EXISTS idx_contenido_estado ON contenido(estado);

-- =============================================
-- FUNCIÓN: actualizar updated_at automáticamente
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_clientes_updated_at BEFORE UPDATE ON clientes FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_servicios_updated_at BEFORE UPDATE ON servicios FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_tareas_updated_at BEFORE UPDATE ON tareas FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_contenido_updated_at BEFORE UPDATE ON contenido FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- =============================================
-- DATOS DE EJEMPLO
-- =============================================
INSERT INTO clientes (nombre, estado, fecha_ingreso, brand_partner, paid_media_specialist, smm, cm, disenadora) VALUES
  ('TechNova AR', 'Activo', '2024-01-15', 'Valentina López', 'Martín Russo', 'Camila Torres', 'Diego Herrera', 'Sofía Martín'),
  ('Café Orgánico', 'Activo', '2024-03-01', 'Valentina López', NULL, 'Camila Torres', 'Ana Gómez', 'Sofía Martín'),
  ('StyleHouse', 'Activo', '2024-05-10', 'Lucía Fernández', 'Martín Russo', NULL, 'Diego Herrera', 'Sofía Martín');

-- Servicios para TechNova
INSERT INTO servicios (nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, frecuencia)
SELECT 'Paid Media Google + Meta', 'Activo', id, 'Always on', 'Paid Media', '2024-01-20', 'Mensual'
FROM clientes WHERE nombre = 'TechNova AR';

INSERT INTO servicios (nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, frecuencia)
SELECT 'Social Media Instagram', 'Activo', id, 'Always on', 'Social Media', '2024-01-20', 'Semanal'
FROM clientes WHERE nombre = 'TechNova AR';

-- Servicios para Café Orgánico
INSERT INTO servicios (nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, frecuencia)
SELECT 'Contenido Orgánico Mensual', 'Activo', id, 'Always on', 'Creacion de contenido', '2024-03-05', 'Mensual'
FROM clientes WHERE nombre = 'Café Orgánico';

-- Servicios para StyleHouse
INSERT INTO servicios (nombre, estado, cliente_id, tipo_servicio, categoria, fecha_inicio, fecha_fin)
SELECT 'Lanzamiento Colección Invierno', 'Activo', id, 'One-shot', 'Activaciones', '2024-06-01', '2024-07-31'
FROM clientes WHERE nombre = 'StyleHouse';

-- Tareas
INSERT INTO tareas (nombre, estado, responsable, fecha_limite, cliente_id, servicio_id, prioridad)
SELECT 'Creación de creativos Junio', 'Pendiente', 'Sofía Martín', CURRENT_DATE + 3, c.id, s.id, 'Alta'
FROM clientes c JOIN servicios s ON s.cliente_id = c.id
WHERE c.nombre = 'TechNova AR' AND s.categoria = 'Paid Media';

INSERT INTO tareas (nombre, estado, responsable, fecha_limite, cliente_id, servicio_id, prioridad)
SELECT 'Aprobación creativos con cliente', 'En curso', 'Valentina López', CURRENT_DATE + 5, c.id, s.id, 'Alta'
FROM clientes c JOIN servicios s ON s.cliente_id = c.id
WHERE c.nombre = 'TechNova AR' AND s.categoria = 'Paid Media';

INSERT INTO tareas (nombre, estado, responsable, fecha_limite, cliente_id, servicio_id, prioridad)
SELECT 'Guionado Reels Junio', 'Pendiente', 'Diego Herrera', CURRENT_DATE + 7, c.id, s.id, 'Media'
FROM clientes c JOIN servicios s ON s.cliente_id = c.id
WHERE c.nombre = 'TechNova AR' AND s.categoria = 'Social Media';

INSERT INTO tareas (nombre, estado, responsable, fecha_limite, cliente_id, prioridad)
SELECT 'Brief colección invierno', 'Completada', 'Lucía Fernández', CURRENT_DATE - 2, id, 'Alta'
FROM clientes WHERE nombre = 'StyleHouse';

-- Contenido
INSERT INTO contenido (nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, responsable)
SELECT 'Reel: Beneficios del producto X', 'Editar', id, 'Reel', ARRAY['Instagram', 'TikTok'], CURRENT_DATE + 4, 'Camila Torres'
FROM clientes WHERE nombre = 'TechNova AR';

INSERT INTO contenido (nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, responsable)
SELECT 'Post: Historia de la marca', 'Guionado', id, 'Post', ARRAY['Instagram'], CURRENT_DATE + 8, 'Diego Herrera'
FROM clientes WHERE nombre = 'Café Orgánico';

INSERT INTO contenido (nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, responsable)
SELECT 'Carrusel: Colección invierno preview', 'Listo para publicar', id, 'Carrusel', ARRAY['Instagram'], CURRENT_DATE + 2, 'Sofía Martín'
FROM clientes WHERE nombre = 'StyleHouse';

INSERT INTO contenido (nombre, estado, cliente_id, tipo_pieza, plataformas, fecha_publicacion, responsable)
SELECT 'Reel: Behind the scenes café', 'Inbox', id, 'Reel', ARRAY['Instagram', 'TikTok'], CURRENT_DATE + 12, 'Camila Torres'
FROM clientes WHERE nombre = 'Café Orgánico';
