-- plan.codigo_abc: 723, 724 o 4878.
-- La asignación corre solo cuando una sola fila coincide con el patrón.

-- MySQL 8 no admite ADD COLUMN IF NOT EXISTS. MariaDB también ejecuta este bloque.
SET @codigo_abc_existe := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'plan'
      AND COLUMN_NAME = 'codigo_abc'
);
SET @codigo_abc_sql := IF(
    @codigo_abc_existe = 0,
    'ALTER TABLE `plan` ADD COLUMN `codigo_abc` varchar(4) DEFAULT NULL AFTER `pfid`',
    'SELECT ''codigo_abc ya existe'''
);
PREPARE codigo_abc_stmt FROM @codigo_abc_sql;
EXECUTE codigo_abc_stmt;
DEALLOCATE PREPARE codigo_abc_stmt;

SELECT id, orientacion, codigo_abc
FROM plan
ORDER BY orientacion, id;

UPDATE plan
SET codigo_abc = '4878'
WHERE (
    SELECT n FROM (
        SELECT COUNT(*) AS n
        FROM plan
        WHERE orientacion LIKE '%DEJAyAM%'
          AND orientacion LIKE '%Social%'
          AND orientacion NOT LIKE '%Natural%'
    ) candidatos
) = 1
AND orientacion LIKE '%DEJAyAM%'
AND orientacion LIKE '%Social%'
AND orientacion NOT LIKE '%Natural%';

UPDATE plan
SET codigo_abc = '724'
WHERE (
    SELECT n FROM (
        SELECT COUNT(*) AS n
        FROM plan
        WHERE orientacion LIKE '%Gesti_n%'
          AND orientacion LIKE '%Administraci_n%'
          AND orientacion NOT LIKE '%DEJAyAM%'
    ) candidatos
) = 1
AND orientacion LIKE '%Gesti_n%'
AND orientacion LIKE '%Administraci_n%'
AND orientacion NOT LIKE '%DEJAyAM%';

UPDATE plan
SET codigo_abc = '723'
WHERE (
    SELECT n FROM (
        SELECT COUNT(*) AS n
        FROM plan
        WHERE orientacion LIKE '%Social%'
          AND orientacion LIKE '%FINES%'
          AND orientacion NOT LIKE '%DEJAyAM%'
          AND orientacion NOT LIKE '%Gesti_n%'
    ) candidatos
) = 1
AND orientacion LIKE '%Social%'
AND orientacion LIKE '%FINES%'
AND orientacion NOT LIKE '%DEJAyAM%'
AND orientacion NOT LIKE '%Gesti_n%';

-- Correspondencias confirmadas: la orientación se repite y no identifica sola el código.
UPDATE plan SET codigo_abc = '723' WHERE id = '4';
UPDATE plan SET codigo_abc = '724' WHERE id = '5';
UPDATE plan SET codigo_abc = '4878' WHERE id IN ('202303101', '2026032201');
