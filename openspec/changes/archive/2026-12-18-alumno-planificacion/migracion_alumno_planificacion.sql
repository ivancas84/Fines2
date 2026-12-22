-- Migración de alumno.plan + anio_ingreso + semestre_ingreso hacia alumno.planificacion_ingreso.
-- MariaDB 10.6. Ejecutar con el cliente mariadb (hace falta DELIMITER).
-- No elimina plan, anio_ingreso, semestre_ingreso ni alumno_plan_FK.
-- Se puede volver a correr: solo asigna planificacion_ingreso cuando está nula.
-- Antes de la primera corrida, copiar la tabla alumno.

DROP PROCEDURE IF EXISTS migrar_alumno_planificacion;

DELIMITER //

CREATE PROCEDURE migrar_alumno_planificacion()
BEGIN
  DECLARE pendientes INT DEFAULT 0;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'alumno'
      AND COLUMN_NAME = 'planificacion_ingreso'
  ) THEN
    ALTER TABLE alumno ADD COLUMN planificacion_ingreso varchar(45) NULL;
  END IF;

  CREATE TABLE IF NOT EXISTS alumno_planificacion_revision (
    alumno_id varchar(45) NOT NULL,
    motivo varchar(40) NOT NULL,
    planificacion_id varchar(45) DEFAULT NULL,
    revisado timestamp NOT NULL DEFAULT current_timestamp(),
    PRIMARY KEY (alumno_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_spanish_ci;

  DROP TEMPORARY TABLE IF EXISTS tmp_alumno_planif;
    CREATE TEMPORARY TABLE tmp_alumno_planif (
      alumno_id varchar(45) NOT NULL PRIMARY KEY,
      motivo varchar(40) NOT NULL,
      planificacion_id varchar(45) DEFAULT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_spanish_ci;

    INSERT INTO tmp_alumno_planif (alumno_id, motivo, planificacion_id)
    SELECT a.id,
           CASE
             WHEN m.cantidad IS NULL THEN 'sin_coincidencia'
             WHEN m.cantidad > 1 THEN 'tramo_ambiguo'
             ELSE 'asignada_tramo'
           END,
           CASE WHEN m.cantidad = 1 THEN m.planificacion_id ELSE NULL END
    FROM alumno a
    LEFT JOIN (
      SELECT a2.id AS alumno_id,
             COUNT(p.id) AS cantidad,
             MIN(p.id) AS planificacion_id
      FROM alumno a2
      INNER JOIN planificacion p
        ON p.plan = a2.plan
       AND TRIM(p.anio) = CASE
             WHEN a2.anio_ingreso IS NULL OR TRIM(a2.anio_ingreso) = '' OR TRIM(a2.anio_ingreso) = '0' THEN '1'
             ELSE TRIM(a2.anio_ingreso)
           END
       AND TRIM(p.semestre) = CAST(CASE
             WHEN a2.semestre_ingreso IS NULL OR a2.semestre_ingreso = 0 THEN 1
             ELSE a2.semestre_ingreso
           END AS CHAR)
      WHERE a2.plan IS NOT NULL AND TRIM(a2.plan) <> ''
      GROUP BY a2.id
    ) m ON m.alumno_id = a.id
    WHERE a.plan IS NOT NULL AND TRIM(a.plan) <> '';

    DROP TEMPORARY TABLE IF EXISTS tmp_comision;
    CREATE TEMPORARY TABLE tmp_comision (
      alumno_id varchar(45) NOT NULL,
      anio year(4) NOT NULL,
      semestre smallint(6) NOT NULL,
      planificacion varchar(45) NULL,
      KEY (alumno_id, anio, semestre)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_spanish_ci;

    INSERT INTO tmp_comision (alumno_id, anio, semestre, planificacion)
    SELECT a.id, ca.anio, ca.semestre, c.planificacion
    FROM alumno a
    INNER JOIN alumno_comision ac ON ac.alumno = a.id
    INNER JOIN comision c ON c.id = ac.comision
    INNER JOIN calendario ca ON ca.id = c.calendario
    WHERE a.plan IS NULL OR TRIM(a.plan) = '';

    DROP TEMPORARY TABLE IF EXISTS tmp_max_anio;
    CREATE TEMPORARY TABLE tmp_max_anio (
      alumno_id varchar(45) NOT NULL PRIMARY KEY,
      anio year(4) NOT NULL
    ) ENGINE=InnoDB;

    INSERT INTO tmp_max_anio (alumno_id, anio)
    SELECT alumno_id, MAX(anio) FROM tmp_comision GROUP BY alumno_id;

    DROP TEMPORARY TABLE IF EXISTS tmp_max_semestre;
    CREATE TEMPORARY TABLE tmp_max_semestre (
      alumno_id varchar(45) NOT NULL PRIMARY KEY,
      anio year(4) NOT NULL,
      semestre smallint(6) NOT NULL
    ) ENGINE=InnoDB;

    INSERT INTO tmp_max_semestre (alumno_id, anio, semestre)
    SELECT t.alumno_id, t.anio, MAX(t.semestre)
    FROM tmp_comision t
    INNER JOIN tmp_max_anio m ON m.alumno_id = t.alumno_id AND m.anio = t.anio
    GROUP BY t.alumno_id, t.anio;

    INSERT INTO tmp_alumno_planif (alumno_id, motivo, planificacion_id)
    SELECT a.id,
           CASE
             WHEN d.distintas IS NULL
              AND (a.anio_ingreso IS NULL OR TRIM(a.anio_ingreso) = '' OR TRIM(a.anio_ingreso) = '0')
              AND (a.semestre_ingreso IS NULL OR a.semestre_ingreso = 0)
               THEN 'vacio'
             WHEN d.distintas IS NULL THEN 'sin_comision'
             WHEN d.distintas > 1 THEN 'comision_ambigua'
             ELSE 'asignada_comision'
           END,
           CASE WHEN d.distintas = 1 THEN d.planificacion_id ELSE NULL END
    FROM alumno a
    LEFT JOIN (
      SELECT t.alumno_id,
             COUNT(DISTINCT t.planificacion) AS distintas,
             MIN(t.planificacion) AS planificacion_id
      FROM tmp_comision t
      INNER JOIN tmp_max_semestre m
        ON m.alumno_id = t.alumno_id
       AND m.anio = t.anio
       AND m.semestre = t.semestre
      WHERE t.planificacion IS NOT NULL AND TRIM(t.planificacion) <> ''
      GROUP BY t.alumno_id
    ) d ON d.alumno_id = a.id
    WHERE a.plan IS NULL OR TRIM(a.plan) = '';

    UPDATE alumno a
    INNER JOIN tmp_alumno_planif t ON t.alumno_id = a.id
    SET a.planificacion_ingreso = t.planificacion_id
    WHERE t.motivo IN ('asignada_tramo', 'asignada_comision')
      AND a.planificacion_ingreso IS NULL
      AND t.planificacion_id IS NOT NULL;

    DELETE FROM alumno_planificacion_revision;
    INSERT INTO alumno_planificacion_revision (alumno_id, motivo, planificacion_id)
    SELECT alumno_id, motivo, planificacion_id FROM tmp_alumno_planif;

    SELECT motivo, COUNT(*) AS alumnos
    FROM alumno_planificacion_revision
    GROUP BY motivo
    ORDER BY motivo;

    SELECT COUNT(*) INTO pendientes
    FROM alumno_planificacion_revision
    WHERE motivo IN ('sin_coincidencia', 'tramo_ambiguo', 'comision_ambigua', 'sin_comision');

    IF pendientes > 0 THEN
      SELECT r.alumno_id, r.motivo, a.plan, a.anio_ingreso, a.semestre_ingreso
      FROM alumno_planificacion_revision r
      INNER JOIN alumno a ON a.id = r.alumno_id
      WHERE r.motivo IN ('sin_coincidencia', 'tramo_ambiguo', 'comision_ambigua', 'sin_comision')
      ORDER BY r.motivo, r.alumno_id;

      SELECT 'con_pendientes' AS resultado, pendientes AS alumnos_sin_resolver;
    ELSE
      SELECT 'migrada' AS resultado, COUNT(*) AS alumnos
      FROM alumno;
    END IF;

    ALTER TABLE alumno ADD INDEX IF NOT EXISTS alumno_planificacion_ingreso_FK (planificacion_ingreso);
    ALTER TABLE alumno
      ADD CONSTRAINT alumno_planificacion_ingreso_FK
      FOREIGN KEY IF NOT EXISTS alumno_planificacion_ingreso_FK (planificacion_ingreso) REFERENCES planificacion (id)
      ON DELETE NO ACTION ON UPDATE NO ACTION;
END //

DELIMITER ;

CALL migrar_alumno_planificacion();
DROP PROCEDURE IF EXISTS migrar_alumno_planificacion;
