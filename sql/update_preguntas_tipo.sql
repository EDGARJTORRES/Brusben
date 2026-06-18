-- Actualización de la base de datos para tipos de preguntas (PostgreSQL)

-- Agregar columnas a la tabla de preguntas
ALTER TABLE sc_sistema.preguntas ADD COLUMN tipo_pregunta VARCHAR(50) DEFAULT 'marcar';
ALTER TABLE sc_sistema.preguntas ADD COLUMN imagen_url TEXT;

-- Agregar columna a la tabla de opciones para unir conceptos
ALTER TABLE sc_sistema.opciones ADD COLUMN texto_unir TEXT;
