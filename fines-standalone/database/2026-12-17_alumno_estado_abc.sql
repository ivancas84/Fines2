-- alumno.estado_abc: procesamiento del título en el ABC.
-- Idempotente en MySQL 8.4 y MariaDB 10.6. No usa ADD COLUMN IF NOT EXISTS.
-- Rollback: ALTER TABLE alumno DROP CHECK alumno_estado_abc_ck, DROP COLUMN estado_abc;

SET @estado_abc_columna := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'alumno'
      AND COLUMN_NAME = 'estado_abc'
);

SET @estado_abc_sql := IF(
    @estado_abc_columna = 0,
    'ALTER TABLE `alumno` ADD COLUMN `estado_abc` varchar(32) NOT NULL DEFAULT ''SIN PROCESAR''',
    'SELECT ''alumno.estado_abc ya existe'' AS estado_abc_columna'
);

PREPARE estado_abc_columna_stmt FROM @estado_abc_sql;
EXECUTE estado_abc_columna_stmt;
DEALLOCATE PREPARE estado_abc_columna_stmt;

SET @estado_abc_check := (
    SELECT COUNT(*)
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'alumno'
      AND CONSTRAINT_NAME = 'alumno_estado_abc_ck'
      AND CONSTRAINT_TYPE = 'CHECK'
);

SET @estado_abc_sql := IF(
    @estado_abc_check = 0,
    'ALTER TABLE `alumno` ADD CONSTRAINT `alumno_estado_abc_ck` CHECK (`estado_abc` IN (''SIN PROCESAR'', ''PROCESADO'', ''PROCESAR NUEVAMENTE'', ''REVISAR''))',
    'SELECT ''alumno_estado_abc_ck ya existe'' AS estado_abc_check'
);

PREPARE estado_abc_check_stmt FROM @estado_abc_sql;
EXECUTE estado_abc_check_stmt;
DEALLOCATE PREPARE estado_abc_check_stmt;
