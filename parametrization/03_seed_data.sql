-- Datos de ejemplo ficticios para personal_management
-- Ejecutar despues de 02_personal_management.sql

INSERT INTO personal_management.red_social (id, nombre, url_base)
VALUES
  (1, 'LinkedIn', 'https://www.linkedin.com'),
  (2, 'GitHub', 'https://github.com'),
  (3, 'Instagram', 'https://www.instagram.com'),
  (4, 'Facebook', 'https://www.facebook.com')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO personal_management.usuario (
  id, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, fecha_nacimiento, ciudad, estado
)
VALUES
  (1, 'Sofía', 'Alejandra', 'Peña', 'Castañeda', '1995-04-18', 'Bogotá', 1),
  (2, 'Andrés', 'Felipe', 'Muñoz', 'Giraldo', '1991-09-07', 'Medellín', 1),
  (3, 'María', 'José', 'Núñez', 'Ortega', '1998-11-23', 'Cali', 1),
  (4, 'Carlos', NULL, 'Ramírez', 'Salazar', '1988-02-14', 'Barranquilla', 1),
  (5, 'Valentina', NULL, 'Gómez', 'Patiño', '2000-07-30', 'Bucaramanga', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
VALUES
  (1, '+573001112233', 'Celular', TRUE),
  (1, '6014445566', 'Trabajo', TRUE),
  (2, '+573109998877', 'Celular', TRUE),
  (2, '6042223344', 'Fijo', FALSE),
  (3, '+573205556677', 'Celular', TRUE),
  (5, '+573157778899', 'Otro', TRUE);
-- Nota: la persona 4 (Carlos Ramírez) se deja intencionalmente sin teléfonos para validar "Sin registros".

INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
VALUES
  (1, 1, 'https://www.linkedin.com/in/sofia-pena-ejemplo'),
  (2, 1, 'https://github.com/sofiapena-ejemplo'),
  (1, 2, 'https://www.linkedin.com/in/andres-munoz-ejemplo'),
  (3, 2, 'https://www.instagram.com/andresmunoz.ejemplo'),
  (4, 4, 'https://www.facebook.com/carlos.ramirez.ejemplo'),
  (1, 5, 'https://www.linkedin.com/in/valentina-gomez-ejemplo')
ON CONFLICT (red_social_id, usuario_id) DO NOTHING;
-- Nota: la persona 3 (María José Núñez) se deja intencionalmente sin perfiles sociales para validar "Sin registros".

-- Sincronizar secuencias de identidad despues de inserciones con ID explicito
SELECT setval(
  pg_get_serial_sequence('personal_management.red_social', 'id'),
  COALESCE((SELECT MAX(id) FROM personal_management.red_social), 1),
  TRUE
);

SELECT setval(
  pg_get_serial_sequence('personal_management.usuario', 'id'),
  COALESCE((SELECT MAX(id) FROM personal_management.usuario), 1),
  TRUE
);

SELECT setval(
  pg_get_serial_sequence('personal_management.telefono', 'id'),
  COALESCE((SELECT MAX(id) FROM personal_management.telefono), 1),
  TRUE
);
