-- Ultimo libro y folio ya utilizados.
-- MariaDB 10.6. Pegar en phpMyAdmin con la base planfi10_20204 seleccionada.
-- No inserta la fila: la pantalla de Herramientas la graba la primera vez.
-- Rollback:
--   ALTER TABLE alumno DROP INDEX alumno_libro_folio_idx;
--   DROP TABLE configuracion_libro_folio;

CREATE TABLE IF NOT EXISTS `configuracion_libro_folio` (
  `id` tinyint(4) NOT NULL,
  `ultimo_libro` int(11) NOT NULL,
  `ultimo_folio` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `configuracion_libro_folio_id_ck` CHECK (`id` = 1),
  CONSTRAINT `configuracion_libro_folio_valores_ck` CHECK (
    `ultimo_libro` >= 1 AND `ultimo_folio` BETWEEN 1 AND 200
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_spanish_ci;

SET @alumno_libro_folio_idx := (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'alumno'
      AND INDEX_NAME = 'alumno_libro_folio_idx'
);

SET @alumno_libro_folio_sql := IF(
    @alumno_libro_folio_idx = 0,
    'ALTER TABLE `alumno` ADD KEY `alumno_libro_folio_idx` (`libro`, `folio`)',
    'SELECT ''alumno_libro_folio_idx ya existe'' AS alumno_libro_folio_idx'
);

PREPARE alumno_libro_folio_stmt FROM @alumno_libro_folio_sql;
EXECUTE alumno_libro_folio_stmt;
DEALLOCATE PREPARE alumno_libro_folio_stmt;
