-- Planificacion: modulo persistido, planificacion_siguiente e inicial.
-- MariaDB 10.6. No sirve en MySQL 8.4.
-- Ejecutar con el cliente mariadb, sin --force, sobre la base correcta:
--   mariadb -u USUARIO -p NOMBRE_BASE < openspec/changes/planificacion-siguiente/migracion_planificacion_siguiente.sql
-- No pegar este archivo en DBeaver: DELIMITER no es SQL y el servidor lo rechaza.
--
-- No modifica anio ni semestre. No borra filas.
-- planificacion_siguiente queda NULL cuando no hay un unico destino del mismo plan
-- con modulo + 1, cuando el tramo es 3/2, o cuando esa columna ya tenia un valor.
-- Una segunda corrida no pisa una siguiente ya cargada.
-- inicial se calcula despues de esas relaciones, por referencias entrantes:
-- 1 si ninguna otra fila tiene planificacion_siguiente = id, si no 0.
-- No se usa el NULL de la propia planificacion_siguiente.
--
-- ALTER, CREATE TRIGGER y DROP TRIGGER confirman la transaccion implicita de MariaDB.
-- Si el procedimiento se detiene, esas columnas ya agregadas quedan. Se puede volver a correr.
-- Antes del bloque B, copiar la tabla:
--   CREATE TABLE planificacion_bak_modulo AS SELECT * FROM planificacion;

-- ---------------------------------------------------------------------------
-- Bloque A. Solo lectura. Leer esto antes de seguir.
-- Si la primera consulta devuelve filas, no ejecutar el bloque B:
-- hay anio o semestre que no son enteros y el modulo no se puede guardar.
-- La segunda consulta lista tramos repetidos. Esos no reciben siguiente.
-- ---------------------------------------------------------------------------

SELECT id, plan, anio, semestre, 'anio_o_semestre_no_entero' AS motivo
FROM planificacion
WHERE anio IS NULL
   OR semestre IS NULL
   OR TRIM(anio) NOT REGEXP '^[0-9]+$'
   OR TRIM(semestre) NOT REGEXP '^[0-9]+$';

SELECT plan, TRIM(anio) AS anio, TRIM(semestre) AS semestre, COUNT(*) AS filas
FROM planificacion
GROUP BY plan, TRIM(anio), TRIM(semestre)
HAVING COUNT(*) > 1;

-- ---------------------------------------------------------------------------
-- Bloque B. Escribe columnas, modulo, la siguiente univoca e inicial.
-- Detenerse si el cliente muestra el error 45000.
-- Despues de CALL, leer el detalle por motivo:
--   fin_de_secuencia     tramo 3/2, sin siguiente, resultado valido
--   sin_siguiente        no hay modulo + 1 en el mismo plan
--   destino_ambiguo      hay mas de una fila destino
--   origen_compartido    mas de un origen para el mismo destino
--   asignada             se completo en esta corrida o ya coincidia
--   ya_asignada_revisar  ya tenia un valor y no coincide con la regla
-- modulo NULL no es un resultado valido: el procedimiento no sigue.
-- ---------------------------------------------------------------------------

DROP PROCEDURE IF EXISTS migrar_planificacion_siguiente;

DELIMITER //

CREATE PROCEDURE migrar_planificacion_siguiente()
BEGIN
  DECLARE invalidos INT DEFAULT 0;
  DECLARE sin_modulo INT DEFAULT 0;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND COLUMN_NAME = 'modulo'
  ) THEN
    ALTER TABLE planificacion ADD COLUMN modulo INT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND COLUMN_NAME = 'planificacion_siguiente'
  ) THEN
    ALTER TABLE planificacion ADD COLUMN planificacion_siguiente VARCHAR(45) NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND COLUMN_NAME = 'inicial'
  ) THEN
    ALTER TABLE planificacion ADD COLUMN inicial TINYINT(1) NOT NULL DEFAULT 0;
  END IF;

  SELECT COUNT(*) INTO invalidos
  FROM planificacion
  WHERE anio IS NULL
     OR semestre IS NULL
     OR TRIM(anio) NOT REGEXP '^[0-9]+$'
     OR TRIM(semestre) NOT REGEXP '^[0-9]+$';

  IF invalidos > 0 THEN
    SELECT id, plan, anio, semestre, 'anio_o_semestre_no_entero' AS motivo
    FROM planificacion
    WHERE anio IS NULL
       OR semestre IS NULL
       OR TRIM(anio) NOT REGEXP '^[0-9]+$'
       OR TRIM(semestre) NOT REGEXP '^[0-9]+$';

    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Hay anio o semestre no enteros. No se completa modulo ni planificacion_siguiente.';
  END IF;

  UPDATE planificacion
  SET modulo = (CAST(TRIM(anio) AS UNSIGNED) - 1) * 2 + CAST(TRIM(semestre) AS UNSIGNED)
  WHERE TRIM(anio) REGEXP '^[0-9]+$'
    AND TRIM(semestre) REGEXP '^[0-9]+$';

  SELECT COUNT(*) INTO sin_modulo
  FROM planificacion
  WHERE modulo IS NULL;

  IF sin_modulo > 0 THEN
    SELECT id, plan, anio, semestre, modulo, 'modulo_nulo' AS motivo
    FROM planificacion
    WHERE modulo IS NULL;

    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Quedaron modulos nulos. No se asigna la siguiente ni se cierran las restricciones.';
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_par;
  CREATE TEMPORARY TABLE tmp_par (
    origen_id VARCHAR(45) NOT NULL,
    destino_id VARCHAR(45) NOT NULL,
    PRIMARY KEY (origen_id, destino_id)
  ) ENGINE=InnoDB;

  INSERT INTO tmp_par (origen_id, destino_id)
  SELECT o.id, d.id
  FROM planificacion o
  INNER JOIN planificacion d
    ON d.plan = o.plan
   AND d.modulo = o.modulo + 1
  WHERE NOT (
      CAST(TRIM(o.anio) AS UNSIGNED) = 3
      AND CAST(TRIM(o.semestre) AS UNSIGNED) = 2
    )
    AND o.id <> d.id;

  DROP TEMPORARY TABLE IF EXISTS tmp_origen_cuenta;
  CREATE TEMPORARY TABLE tmp_origen_cuenta (
    origen_id VARCHAR(45) NOT NULL PRIMARY KEY,
    destinos INT NOT NULL,
    destino_id VARCHAR(45) NOT NULL
  ) ENGINE=InnoDB;

  INSERT INTO tmp_origen_cuenta (origen_id, destinos, destino_id)
  SELECT origen_id, COUNT(*), MIN(destino_id)
  FROM tmp_par
  GROUP BY origen_id;

  DROP TEMPORARY TABLE IF EXISTS tmp_destino_cuenta;
  CREATE TEMPORARY TABLE tmp_destino_cuenta (
    destino_id VARCHAR(45) NOT NULL PRIMARY KEY,
    origenes INT NOT NULL
  ) ENGINE=InnoDB;

  INSERT INTO tmp_destino_cuenta (destino_id, origenes)
  SELECT destino_id, COUNT(*)
  FROM tmp_par
  GROUP BY destino_id;

  UPDATE planificacion p
  INNER JOIN tmp_origen_cuenta o ON o.origen_id = p.id
  INNER JOIN tmp_destino_cuenta d ON d.destino_id = o.destino_id
  SET p.planificacion_siguiente = o.destino_id
  WHERE o.destinos = 1
    AND d.origenes = 1
    AND p.planificacion_siguiente IS NULL;

  DROP TEMPORARY TABLE IF EXISTS tmp_tiene_anterior;
  CREATE TEMPORARY TABLE tmp_tiene_anterior (
    id VARCHAR(45) NOT NULL PRIMARY KEY
  ) ENGINE=InnoDB;

  INSERT INTO tmp_tiene_anterior (id)
  SELECT DISTINCT planificacion_siguiente
  FROM planificacion
  WHERE planificacion_siguiente IS NOT NULL;

  UPDATE planificacion p
  LEFT JOIN tmp_tiene_anterior a ON a.id = p.id
  SET p.inicial = IF(a.id IS NULL, 1, 0);

  SELECT
    SUM(CASE WHEN inicial = 1 THEN 1 ELSE 0 END) AS iniciales,
    SUM(CASE WHEN inicial = 0 THEN 1 ELSE 0 END) AS no_iniciales
  FROM planificacion;

  SELECT COUNT(*) AS con_anterior_marcadas_inicial
  FROM planificacion p
  WHERE p.inicial = 1
    AND EXISTS (
      SELECT 1 FROM planificacion a
      WHERE a.planificacion_siguiente = p.id
    );

  SELECT COUNT(*) AS sin_anterior_marcadas_no_inicial
  FROM planificacion p
  WHERE p.inicial = 0
    AND NOT EXISTS (
      SELECT 1 FROM planificacion a
      WHERE a.planificacion_siguiente = p.id
    );

  SELECT p.id, p.plan, p.anio, p.semestre, p.modulo, p.planificacion_siguiente, p.inicial,
         CASE
           WHEN p.planificacion_siguiente IS NOT NULL
            AND (
              o.origen_id IS NULL
              OR o.destinos <> 1
              OR d.origenes <> 1
              OR o.destino_id <> p.planificacion_siguiente
            )
             THEN 'ya_asignada_revisar'
           WHEN CAST(TRIM(p.anio) AS UNSIGNED) = 3
            AND CAST(TRIM(p.semestre) AS UNSIGNED) = 2
             THEN 'fin_de_secuencia'
           WHEN p.planificacion_siguiente IS NOT NULL THEN 'asignada'
           WHEN o.destinos > 1 THEN 'destino_ambiguo'
           WHEN o.destinos = 1 AND d.origenes > 1 THEN 'origen_compartido'
           ELSE 'sin_siguiente'
         END AS motivo
  FROM planificacion p
  LEFT JOIN tmp_origen_cuenta o ON o.origen_id = p.id
  LEFT JOIN tmp_destino_cuenta d ON d.destino_id = o.destino_id
  ORDER BY p.plan, p.modulo, p.id;

  SELECT CASE
           WHEN p.planificacion_siguiente IS NOT NULL
            AND (
              o.origen_id IS NULL
              OR o.destinos <> 1
              OR d.origenes <> 1
              OR o.destino_id <> p.planificacion_siguiente
            )
             THEN 'ya_asignada_revisar'
           WHEN CAST(TRIM(p.anio) AS UNSIGNED) = 3
            AND CAST(TRIM(p.semestre) AS UNSIGNED) = 2
             THEN 'fin_de_secuencia'
           WHEN p.planificacion_siguiente IS NOT NULL THEN 'asignada'
           WHEN o.destinos > 1 THEN 'destino_ambiguo'
           WHEN o.destinos = 1 AND d.origenes > 1 THEN 'origen_compartido'
           ELSE 'sin_siguiente'
         END AS motivo,
         COUNT(*) AS filas
  FROM planificacion p
  LEFT JOIN tmp_origen_cuenta o ON o.origen_id = p.id
  LEFT JOIN tmp_destino_cuenta d ON d.destino_id = o.destino_id
  GROUP BY motivo
  ORDER BY motivo;

  IF EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND COLUMN_NAME = 'modulo'
      AND IS_NULLABLE = 'YES'
  ) THEN
    ALTER TABLE planificacion MODIFY modulo INT NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND INDEX_NAME = 'planificacion_siguiente_FK'
  ) THEN
    ALTER TABLE planificacion
      ADD UNIQUE INDEX planificacion_siguiente_FK (planificacion_siguiente);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND CONSTRAINT_NAME = 'planificacion_siguiente_FK'
      AND CONSTRAINT_TYPE = 'FOREIGN KEY'
  ) THEN
    ALTER TABLE planificacion
      ADD CONSTRAINT planificacion_siguiente_FK
      FOREIGN KEY (planificacion_siguiente) REFERENCES planificacion (id)
      ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND CONSTRAINT_NAME = 'planificacion_modulo_ck'
  ) THEN
    ALTER TABLE planificacion
      ADD CONSTRAINT planificacion_modulo_ck CHECK (
        modulo = (CAST(TRIM(anio) AS UNSIGNED) - 1) * 2 + CAST(TRIM(semestre) AS UNSIGNED)
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'planificacion'
      AND CONSTRAINT_NAME = 'planificacion_siguiente_distinta_ck'
  ) THEN
    ALTER TABLE planificacion
      ADD CONSTRAINT planificacion_siguiente_distinta_ck CHECK (
        planificacion_siguiente IS NULL OR planificacion_siguiente <> id
      );
  END IF;

  SELECT 'migracion_planificacion_ok' AS resultado;
END //

DELIMITER ;

CALL migrar_planificacion_siguiente();
DROP PROCEDURE IF EXISTS migrar_planificacion_siguiente;

-- ---------------------------------------------------------------------------
-- Bloque C. Triggers. Solo se ejecuta si CALL termino sin error.
-- Mantienen modulo al insertar o al cambiar anio o semestre.
-- El alta pone inicial = 1: todavia nadie puede referenciar ese id.
-- No leen ni actualizan otras filas: MariaDB no permite eso dentro del trigger (1442).
-- Un cambio manual de planificacion_siguiente no refresca el inicial de la
-- fila que deja de ser destino ni el de la que pasa a serlo. Para recalcular:
--   DROP TEMPORARY TABLE IF EXISTS tmp_tiene_anterior;
--   CREATE TEMPORARY TABLE tmp_tiene_anterior (
--     id VARCHAR(45) NOT NULL PRIMARY KEY
--   ) ENGINE=InnoDB;
--   INSERT INTO tmp_tiene_anterior (id)
--   SELECT DISTINCT planificacion_siguiente
--   FROM planificacion
--   WHERE planificacion_siguiente IS NOT NULL;
--   UPDATE planificacion p
--   LEFT JOIN tmp_tiene_anterior a ON a.id = p.id
--   SET p.inicial = IF(a.id IS NULL, 1, 0);
-- Es el equivalente de NOT EXISTS sobre referencias entrantes.
-- No usar planificacion_siguiente IS NULL de la propia fila.
-- El mismo plan, el modulo inmediato y los ciclos quedan a cargo de la
-- migracion y de las consultas de abajo, no de un CHECK.
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS planificacion_bi_modulo;
DROP TRIGGER IF EXISTS planificacion_bu_modulo;

DELIMITER //

CREATE TRIGGER planificacion_bi_modulo
BEFORE INSERT ON planificacion
FOR EACH ROW
BEGIN
  IF NEW.anio IS NULL OR TRIM(NEW.anio) NOT REGEXP '^[0-9]+$'
     OR NEW.semestre IS NULL OR TRIM(NEW.semestre) NOT REGEXP '^[0-9]+$' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'anio y semestre deben ser enteros para calcular modulo';
  END IF;
  SET NEW.modulo = (CAST(TRIM(NEW.anio) AS UNSIGNED) - 1) * 2 + CAST(TRIM(NEW.semestre) AS UNSIGNED);
  SET NEW.inicial = 1;
END //

CREATE TRIGGER planificacion_bu_modulo
BEFORE UPDATE ON planificacion
FOR EACH ROW
BEGIN
  IF NEW.anio IS NULL OR TRIM(NEW.anio) NOT REGEXP '^[0-9]+$'
     OR NEW.semestre IS NULL OR TRIM(NEW.semestre) NOT REGEXP '^[0-9]+$' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'anio y semestre deben ser enteros para calcular modulo';
  END IF;
  SET NEW.modulo = (CAST(TRIM(NEW.anio) AS UNSIGNED) - 1) * 2 + CAST(TRIM(NEW.semestre) AS UNSIGNED);
END //

DELIMITER ;

-- ---------------------------------------------------------------------------
-- Bloque D. Diagnostico para volver a correr cuando haga falta. No escribe.
-- La primera consulta debe devolver cero filas.
-- La segunda lista siguiente de otro plan, modulo que no es el inmediato,
-- tramo 3/2 con siguiente, o una fila que se apunta a si misma.
-- Un ciclo mas largo tambien cae ahi: el modulo tendria que bajar.
-- iniciales y no_iniciales informan el reparto.
-- con_anterior_marcadas_inicial y sin_anterior_marcadas_no_inicial deben ser 0.
-- ---------------------------------------------------------------------------

SELECT id, plan, anio, semestre, modulo, 'modulo_no_coincide' AS motivo
FROM planificacion
WHERE modulo <> (CAST(TRIM(anio) AS UNSIGNED) - 1) * 2 + CAST(TRIM(semestre) AS UNSIGNED);

SELECT o.id AS origen_id, o.plan AS plan_origen, o.modulo AS modulo_origen,
       d.id AS destino_id, d.plan AS plan_destino, d.modulo AS modulo_destino,
       'siguiente_fuera_de_regla' AS motivo
FROM planificacion o
INNER JOIN planificacion d ON d.id = o.planificacion_siguiente
WHERE o.planificacion_siguiente = o.id
   OR d.plan <> o.plan
   OR d.modulo <> o.modulo + 1
   OR (CAST(TRIM(o.anio) AS UNSIGNED) = 3 AND CAST(TRIM(o.semestre) AS UNSIGNED) = 2);

SELECT
  SUM(CASE WHEN inicial = 1 THEN 1 ELSE 0 END) AS iniciales,
  SUM(CASE WHEN inicial = 0 THEN 1 ELSE 0 END) AS no_iniciales
FROM planificacion;

SELECT COUNT(*) AS con_anterior_marcadas_inicial
FROM planificacion p
WHERE p.inicial = 1
  AND EXISTS (
    SELECT 1 FROM planificacion a
    WHERE a.planificacion_siguiente = p.id
  );

SELECT COUNT(*) AS sin_anterior_marcadas_no_inicial
FROM planificacion p
WHERE p.inicial = 0
  AND NOT EXISTS (
    SELECT 1 FROM planificacion a
    WHERE a.planificacion_siguiente = p.id
  );
