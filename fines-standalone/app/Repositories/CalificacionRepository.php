<?php

declare(strict_types=1);

namespace FinesApp\Repositories;

use PDO;

final class CalificacionRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * Disposiciones del plan con todas las calificaciones del alumno.
     * AbcExport elige la fila. Esta consulta no escribe.
     *
     * @return array{plan_codigo_abc: ?string, plan_orientacion: string, disposiciones: list<array<string, mixed>>}
     */
    public function disposicionesParaAbc(string $alumnoId, string $planId): array
    {
        $planStmt = $this->pdo->prepare('
            SELECT codigo_abc, orientacion
            FROM plan
            WHERE id = :plan_id
        ');
        $planStmt->execute(['plan_id' => $planId]);
        $plan = $planStmt->fetch();
        if ($plan === false) {
            return [
                'plan_codigo_abc' => null,
                'plan_orientacion' => '',
                'disposiciones' => [],
            ];
        }

        $stmt = $this->pdo->prepare('
            SELECT disposicion.id AS disposicion_id,
                   disposicion.codigo_abc,
                   disposicion.codigo_abc_2,
                   planificacion.plan AS plan_id,
                   planificacion.anio,
                   planificacion.semestre,
                   asignatura.nombre AS asignatura,
                   calificacion.id AS calificacion_id,
                   calificacion.archivado,
                   calificacion.nota_final,
                   calificacion.crec,
                   calificacion.fecha,
                   calendario.fin AS calendario_fin
            FROM disposicion
            INNER JOIN planificacion ON planificacion.id = disposicion.planificacion
            INNER JOIN asignatura ON asignatura.id = disposicion.asignatura
            LEFT JOIN calificacion
                ON calificacion.disposicion = disposicion.id
               AND calificacion.alumno = :alumno_id
            LEFT JOIN curso ON curso.id = calificacion.curso
            LEFT JOIN comision ON comision.id = curso.comision
            LEFT JOIN calendario ON calendario.id = comision.calendario
            WHERE planificacion.plan = :plan_id
            ORDER BY CAST(planificacion.anio AS UNSIGNED) ASC,
                     CAST(planificacion.semestre AS UNSIGNED) ASC,
                     asignatura.nombre ASC,
                     disposicion.id ASC,
                     calificacion.id ASC
        ');
        $stmt->execute([
            'alumno_id' => $alumnoId,
            'plan_id' => $planId,
        ]);

        $disposiciones = [];
        foreach ($stmt->fetchAll() as $row) {
            $id = (string) $row['disposicion_id'];
            if (!isset($disposiciones[$id])) {
                $disposiciones[$id] = [
                    'id' => $id,
                    'plan_id' => (string) $row['plan_id'],
                    'anio' => (string) ($row['anio'] ?? ''),
                    'semestre' => (string) ($row['semestre'] ?? ''),
                    'asignatura' => (string) ($row['asignatura'] ?? ''),
                    'codigo_abc' => $row['codigo_abc'],
                    'codigo_abc_2' => $row['codigo_abc_2'],
                    'calificaciones' => [],
                ];
            }
            if ($row['calificacion_id'] !== null) {
                $disposiciones[$id]['calificaciones'][] = [
                    'id' => (string) $row['calificacion_id'],
                    'archivado' => (int) $row['archivado'],
                    'nota_final' => $row['nota_final'],
                    'crec' => $row['crec'],
                    'fecha' => $row['fecha'],
                    'calendario_fin' => $row['calendario_fin'],
                ];
            }
        }

        $codigo = trim((string) ($plan['codigo_abc'] ?? ''));

        return [
            'plan_codigo_abc' => $codigo !== '' ? $codigo : null,
            'plan_orientacion' => (string) ($plan['orientacion'] ?? ''),
            'disposiciones' => array_values($disposiciones),
        ];
    }

    public function byAlumnoPlanTramo(string $alumnoId, string $planId, string $tramoIngreso): array
    {
        return $this->fetchByAlumno("
            calificacion.alumno = :alumno_id
            AND plan.id = :plan_id
            AND CONCAT(planificacion.anio, planificacion.semestre) >= :tramo_ingreso
        ", [
            'alumno_id' => $alumnoId,
            'plan_id' => $planId,
            'tramo_ingreso' => $tramoIngreso,
        ]);
    }

    public function aprobadasByAlumnoNotInPlan(string $alumnoId, string $planId): array
    {
        return $this->fetchByAlumno("
            calificacion.alumno = :alumno_id
            AND plan.id != :plan_id
            AND (calificacion.nota_final >= 7 OR calificacion.crec >= 4)
        ", [
            'alumno_id' => $alumnoId,
            'plan_id' => $planId,
        ]);
    }

    public function sincronizarByAlumno(array $alumno): array
    {
        $alumnoId = (string) ($alumno['id'] ?? '');
        $planId = (string) ($alumno['planificacion_plan'] ?? '');
        if ($alumnoId === '' || $planId === '') {
            throw new \InvalidArgumentException('El alumno debe tener un plan para sincronizar calificaciones.');
        }

        $tramoIngreso = $this->tramoIngresoShort($alumno);

        $this->pdo->beginTransaction();
        try {
            $deleteStmt = $this->pdo->prepare("
                DELETE FROM calificacion
                WHERE alumno = :alumno_id
                  AND (nota_final < 7 OR nota_final IS NULL)
                  AND (crec < 4 OR crec IS NULL)
            ");
            $deleteStmt->execute(['alumno_id' => $alumnoId]);
            $deleted = $deleteStmt->rowCount();

            $disposicionesStmt = $this->pdo->prepare("
                SELECT disposicion.id
                FROM disposicion
                INNER JOIN planificacion ON planificacion.id = disposicion.planificacion
                WHERE planificacion.plan = :plan_id
                  AND CONCAT(planificacion.anio, planificacion.semestre) >= :tramo_ingreso
                ORDER BY CAST(planificacion.anio AS UNSIGNED) ASC,
                         CAST(planificacion.semestre AS UNSIGNED) ASC,
                         disposicion.orden_informe_coordinacion_distrital ASC,
                         disposicion.id ASC
            ");
            $disposicionesStmt->execute([
                'plan_id' => $planId,
                'tramo_ingreso' => $tramoIngreso,
            ]);
            $disposicionIds = array_map('strval', $disposicionesStmt->fetchAll(PDO::FETCH_COLUMN));

            $aprobadasStmt = $this->pdo->prepare("
                SELECT DISTINCT calificacion.disposicion
                FROM calificacion
                INNER JOIN disposicion ON disposicion.id = calificacion.disposicion
                INNER JOIN planificacion ON planificacion.id = disposicion.planificacion
                WHERE calificacion.alumno = :alumno_id
                  AND planificacion.plan = :plan_id
                  AND CONCAT(planificacion.anio, planificacion.semestre) >= :tramo_ingreso
                  AND (calificacion.nota_final >= 7 OR calificacion.crec >= 4)
            ");
            $aprobadasStmt->execute([
                'alumno_id' => $alumnoId,
                'plan_id' => $planId,
                'tramo_ingreso' => $tramoIngreso,
            ]);
            $aprobadas = array_flip(array_map('strval', $aprobadasStmt->fetchAll(PDO::FETCH_COLUMN)));

            $insertStmt = $this->pdo->prepare("
                INSERT INTO calificacion (id, alumno, disposicion, archivado, nota_final, crec)
                VALUES (:id, :alumno_id, :disposicion_id, 0, 0, 0)
            ");

            $inserted = 0;
            foreach ($disposicionIds as $disposicionId) {
                if (isset($aprobadas[$disposicionId])) {
                    continue;
                }

                $insertStmt->execute([
                    'id' => uniqid(),
                    'alumno_id' => $alumnoId,
                    'disposicion_id' => $disposicionId,
                ]);
                $inserted++;
            }

            $this->pdo->commit();

            return [
                'deleted' => $deleted,
                'inserted' => $inserted,
            ];
        } catch (\Throwable $throwable) {
            $this->pdo->rollBack();
            throw $throwable;
        }
    }

    /** @return list<string> nombres de asignatura cuya fecha no se escribió */
    public function updateEditableFields(string $alumnoId, array $rows): array
    {
        $sinFecha = $this->pdo->prepare("
            UPDATE calificacion
            SET nota_final = :nota_final,
                crec = :crec,
                curso = :curso,
                observaciones = :observaciones
            WHERE id = :id AND alumno = :alumno_id
        ");
        $conFecha = $this->pdo->prepare("
            UPDATE calificacion
            SET nota_final = :nota_final,
                crec = :crec,
                curso = :curso,
                observaciones = :observaciones,
                fecha = :fecha
            WHERE id = :id AND alumno = :alumno_id
        ");
        $asignatura = $this->pdo->prepare("
            SELECT asignatura.nombre
            FROM calificacion
            INNER JOIN disposicion ON disposicion.id = calificacion.disposicion
            INNER JOIN asignatura ON asignatura.id = disposicion.asignatura
            WHERE calificacion.id = :id AND calificacion.alumno = :alumno_id
        ");

        $omitidas = [];
        foreach ($rows as $row) {
            $id = (string) ($row['id'] ?? '');
            if ($id === '') {
                continue;
            }

            $comun = [
                'id' => $id,
                'alumno_id' => $alumnoId,
                'nota_final' => $this->nullableDecimal($row['nota_final'] ?? null),
                'crec' => $this->nullableDecimal($row['crec'] ?? null),
                'curso' => $this->validCursoId($alumnoId, $id, $row['curso'] ?? null),
                'observaciones' => $this->nullableText($row['observaciones'] ?? null),
            ];
            $fecha = $this->fechaAprobacion($row['mes'] ?? null, $row['anio'] ?? null);
            if ($fecha['modo'] === 'skip') {
                $sinFecha->execute($comun);
                $asignatura->execute(['id' => $id, 'alumno_id' => $alumnoId]);
                $nombre = $asignatura->fetchColumn();
                $omitidas[] = is_string($nombre) && $nombre !== '' ? $nombre : $id;
                continue;
            }

            $conFecha->execute($comun + ['fecha' => $fecha['valor']]);
        }

        return $omitidas;
    }

    public function findCursoByAlumnoDisposicion(string $alumnoId, string $disposicionId): ?array
    {
        $alumnoId = trim($alumnoId);
        $disposicionId = trim($disposicionId);
        if ($alumnoId === '' || $disposicionId === '') {
            return null;
        }

        $stmt = $this->pdo->prepare("
            SELECT curso.id,
                   comision.pfid,
                   TRIM(CONCAT_WS('-', NULLIF(calendario.anio, ''), NULLIF(calendario.semestre, ''))) AS calendario_label,
                   calendario.fin AS calendario_fin,
                   asignatura.nombre AS asignatura_label,
                   TRIM(CONCAT_WS('-', NULLIF(planificacion.anio, ''), NULLIF(planificacion.semestre, ''))) AS tramo_label,
                   COALESCE(toma_activa.docente_label, '') AS docente_label
            FROM alumno_comision
            INNER JOIN comision ON comision.id = alumno_comision.comision
            INNER JOIN curso ON curso.comision = comision.id
            INNER JOIN disposicion ON disposicion.id = curso.disposicion
                AND disposicion.planificacion = comision.planificacion
            INNER JOIN asignatura ON asignatura.id = disposicion.asignatura
            INNER JOIN planificacion ON planificacion.id = disposicion.planificacion
            LEFT JOIN calendario ON calendario.id = comision.calendario
            LEFT JOIN (
                SELECT toma.curso,
                       GROUP_CONCAT(NULLIF(TRIM(CONCAT_WS(' ', persona.apellidos, persona.nombres)), '') ORDER BY persona.apellidos, persona.nombres SEPARATOR ', ') AS docente_label
                FROM toma
                LEFT JOIN persona ON persona.id = toma.docente
                WHERE toma.estado = 'Aprobada' AND toma.estado_contralor = 'Pasar'
                GROUP BY toma.curso
            ) toma_activa ON toma_activa.curso = curso.id
            WHERE alumno_comision.alumno = :alumno_id
              AND curso.disposicion = :disposicion_id
            ORDER BY alumno_comision.activo DESC,
                     alumno_comision.id DESC,
                     curso.id ASC
            LIMIT 1
        ");
        $stmt->execute([
            'alumno_id' => $alumnoId,
            'disposicion_id' => $disposicionId,
        ]);
        $row = $stmt->fetch();

        return $row === false ? null : $this->cursoSearchRow($row);
    }

    /**
     * Todas las disposiciones del plan del alumno, para la matriz.
     * Las anteriores al ingreso van como equivalencia (nota E).
     *
     * @return list<array{
     *   asignatura_label: string,
     *   nota: string,
     *   observaciones: string
     * }>
     */
    public function matrizByAlumnoPlan(array $alumno): array
    {
        $alumnoId = trim((string) ($alumno['id'] ?? ''));
        $planId = trim((string) ($alumno['planificacion_plan'] ?? ''));
        if ($alumnoId === '' || $planId === '') {
            return [];
        }

        $anioIngreso = trim((string) ($alumno['planificacion_anio'] ?? ''));
        $tramoIngreso = $anioIngreso === '' ? '' : $this->tramoIngresoShort($alumno);

        $stmt = $this->pdo->prepare("
            SELECT asignatura.nombre AS asignatura_label,
                   planificacion.anio AS planificacion_anio,
                   planificacion.semestre AS planificacion_semestre,
                   calificacion.nota_final,
                   calificacion.crec,
                   calificacion.observaciones,
                   calificacion.curso,
                   COALESCE(toma_activa.docente_label, '') AS docente_label,
                   COALESCE(toma_activa.calendario_label, '') AS calendario_label
            FROM disposicion
            INNER JOIN asignatura ON asignatura.id = disposicion.asignatura
            INNER JOIN planificacion ON planificacion.id = disposicion.planificacion
            LEFT JOIN calificacion ON calificacion.id = (
                SELECT c2.id
                FROM calificacion c2
                WHERE c2.alumno = :alumno_id
                  AND c2.disposicion = disposicion.id
                ORDER BY c2.archivado ASC,
                         CASE WHEN c2.nota_final >= 7 OR c2.crec >= 4 THEN 1 ELSE 0 END DESC,
                         c2.nota_final DESC,
                         c2.id DESC
                LIMIT 1
            )
            LEFT JOIN curso ON curso.id = calificacion.curso
            LEFT JOIN (
                SELECT toma.curso,
                       GROUP_CONCAT(
                           NULLIF(TRIM(CONCAT_WS(', ', NULLIF(TRIM(persona.apellidos), ''), NULLIF(TRIM(persona.nombres), ''))), '')
                           ORDER BY persona.apellidos, persona.nombres
                           SEPARATOR ', '
                       ) AS docente_label,
                       TRIM(CONCAT_WS('-', NULLIF(MAX(calendario.anio), ''), NULLIF(MAX(calendario.semestre), ''))) AS calendario_label
                FROM toma
                LEFT JOIN persona ON persona.id = toma.docente
                LEFT JOIN curso curso_toma ON curso_toma.id = toma.curso
                LEFT JOIN comision ON comision.id = curso_toma.comision
                LEFT JOIN calendario ON calendario.id = comision.calendario
                WHERE toma.estado = 'Aprobada' AND toma.estado_contralor = 'Pasar'
                GROUP BY toma.curso
            ) toma_activa ON toma_activa.curso = curso.id
            WHERE planificacion.plan = :plan_id
            ORDER BY CAST(planificacion.anio AS UNSIGNED) ASC,
                     CAST(planificacion.semestre AS UNSIGNED) ASC,
                     disposicion.orden_informe_coordinacion_distrital ASC,
                     asignatura.nombre ASC
        ");
        $stmt->execute([
            'alumno_id' => $alumnoId,
            'plan_id' => $planId,
        ]);

        $rows = [];
        foreach ($stmt->fetchAll() as $row) {
            $anio = trim((string) ($row['planificacion_anio'] ?? ''));
            $semestre = trim((string) ($row['planificacion_semestre'] ?? ''));
            $tramoDisposicion = $anio . $semestre;
            $equivalencia = $tramoIngreso !== '' && $tramoDisposicion !== '' && $tramoDisposicion < $tramoIngreso;

            $observaciones = trim((string) ($row['observaciones'] ?? ''));
            $docente = trim((string) ($row['curso'] ?? '')) !== ''
                ? trim((string) ($row['docente_label'] ?? ''))
                : '';
            $calendario = trim((string) ($row['calendario_label'] ?? ''));
            if ($docente !== '' && $calendario !== '') {
                $docente .= ' (' . $calendario . ')';
            }
            $observacionesCelda = trim(implode(' — ', array_filter([$observaciones, $docente], static fn (string $part): bool => $part !== '')));
            $tramo = trim(implode('/', array_filter([$anio, $semestre], static fn (string $part): bool => $part !== '')));
            $asignatura = trim((string) ($row['asignatura_label'] ?? ''));
            if ($asignatura !== '' && $tramo !== '') {
                $asignatura .= ' (' . $tramo . ')';
            }

            $rows[] = [
                'asignatura_label' => $asignatura,
                'nota' => $this->notaMatriz($row, $equivalencia),
                'observaciones' => $observacionesCelda,
            ];
        }

        return $rows;
    }

    public function tramoIngresoShort(array $alumno): string
    {
        $anioIngreso = (string) ($alumno['planificacion_anio'] ?? '');
        if ($anioIngreso === '') {
            return '11';
        }

        $semestreIngreso = (string) ($alumno['planificacion_semestre'] ?? '');

        return $anioIngreso . ($semestreIngreso !== '' ? $semestreIngreso : '1');
    }

    /** @param array<string, mixed> $row */
    private function notaMatriz(array $row, bool $equivalencia): string
    {
        if ($equivalencia) {
            return 'E';
        }

        if ((float) ($row['nota_final'] ?? 0) >= 7) {
            return (string) round((float) $row['nota_final']);
        }

        if ((float) ($row['crec'] ?? 0) >= 4) {
            return (string) round((float) $row['crec']) . 'c';
        }

        return '';
    }

    private function fetchByAlumno(string $whereSql, array $params): array
    {
        $stmt = $this->pdo->prepare("
            SELECT calificacion.id,
                   asignatura.nombre AS asignatura_label,
                   TRIM(CONCAT_WS('-', NULLIF(planificacion.anio, ''), NULLIF(planificacion.semestre, ''))) AS tramo_label,
                   plan.orientacion AS plan_orientacion,
                   plan.resolucion AS plan_resolucion,
                   calificacion.nota_final,
                   calificacion.crec,
                   calificacion.fecha,
                   calificacion.observaciones,
                   calificacion.curso,
                   calificacion.disposicion,
                   comision.pfid,
                   TRIM(CONCAT_WS('-', NULLIF(calendario.anio, ''), NULLIF(calendario.semestre, ''))) AS calendario_label,
                   COALESCE(toma_activa.docente_label, '') AS docente_label
            FROM calificacion
            INNER JOIN disposicion ON disposicion.id = calificacion.disposicion
            INNER JOIN asignatura ON asignatura.id = disposicion.asignatura
            INNER JOIN planificacion ON planificacion.id = disposicion.planificacion
            INNER JOIN plan ON plan.id = planificacion.plan
            LEFT JOIN curso ON curso.id = calificacion.curso
            LEFT JOIN comision ON comision.id = curso.comision
            LEFT JOIN calendario ON calendario.id = comision.calendario
            LEFT JOIN (
                SELECT toma.curso,
                       GROUP_CONCAT(NULLIF(TRIM(CONCAT_WS(' ', persona.apellidos, persona.nombres)), '') ORDER BY persona.apellidos, persona.nombres SEPARATOR ', ') AS docente_label
                FROM toma
                LEFT JOIN persona ON persona.id = toma.docente
                WHERE toma.estado = 'Aprobada' AND toma.estado_contralor = 'Pasar'
                GROUP BY toma.curso
            ) toma_activa ON toma_activa.curso = curso.id
            WHERE {$whereSql}
            ORDER BY CAST(planificacion.anio AS UNSIGNED) ASC,
                     CAST(planificacion.semestre AS UNSIGNED) ASC,
                     asignatura.nombre ASC
        ");
        $stmt->execute($params);

        return $stmt->fetchAll();
    }

    /** @return array{modo: 'set'|'clear'|'skip', valor: ?string} */
    private function fechaAprobacion(mixed $mes, mixed $anio): array
    {
        $mesTexto = trim((string) ($mes ?? ''));
        $anioTexto = trim((string) ($anio ?? ''));
        if ($mesTexto === '' && $anioTexto === '') {
            return ['modo' => 'clear', 'valor' => null];
        }

        if (!preg_match('/^\d{1,2}$/', $mesTexto) || !preg_match('/^\d{4}$/', $anioTexto)) {
            return ['modo' => 'skip', 'valor' => null];
        }

        $mesNumero = (int) $mesTexto;
        if ($mesNumero < 1 || $mesNumero > 12) {
            return ['modo' => 'skip', 'valor' => null];
        }

        return [
            'modo' => 'set',
            'valor' => sprintf('%s-%02d-01', $anioTexto, $mesNumero),
        ];
    }

    private function nullableDecimal(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return number_format((float) str_replace(',', '.', (string) $value), 2, '.', '');
    }

    private function nullableText(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return (string) $value;
    }

    private function cursoSearchRow(array $row): array
    {
        $label = trim(implode(' | ', array_filter([
            ($row['pfid'] ?? '') !== '' ? 'PFID ' . $row['pfid'] : '',
            $row['calendario_label'] ?? '',
            $row['docente_label'] ?? '',
            trim(implode(' ', array_filter([
                $row['asignatura_label'] ?? '',
                $row['tramo_label'] ?? '',
            ]))),
        ])));

        $fecha = $this->mesAnioDeFecha($row['calendario_fin'] ?? null);

        return [
            'id' => (string) ($row['id'] ?? ''),
            'pfid' => (string) ($row['pfid'] ?? ''),
            'label' => $label,
            'mes' => $fecha['mes'],
            'anio' => $fecha['anio'],
        ];
    }

    /** @return array{mes: ?int, anio: ?int} */
    private function mesAnioDeFecha(mixed $fecha): array
    {
        $texto = (string) ($fecha ?? '');
        if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $texto, $partes)) {
            return ['mes' => null, 'anio' => null];
        }
        $anio = (int) $partes[1];
        $mes = (int) $partes[2];
        $dia = (int) $partes[3];
        if (!checkdate($mes, $dia, $anio)) {
            return ['mes' => null, 'anio' => null];
        }

        return ['mes' => $mes, 'anio' => $anio];
    }

    private function validCursoId(string $alumnoId, string $calificacionId, mixed $cursoId): ?string
    {
        if ($cursoId === null || $cursoId === '') {
            return null;
        }

        $cursoId = (string) $cursoId;
        $stmt = $this->pdo->prepare("
            SELECT curso.id
            FROM calificacion
            INNER JOIN curso ON curso.id = :curso_id AND curso.disposicion = calificacion.disposicion
            WHERE calificacion.id = :calificacion_id AND calificacion.alumno = :alumno_id
            LIMIT 1
        ");
        $stmt->execute([
            'curso_id' => $cursoId,
            'calificacion_id' => $calificacionId,
            'alumno_id' => $alumnoId,
        ]);
        $validCursoId = $stmt->fetchColumn();

        if ($validCursoId === false) {
            throw new \RuntimeException('El curso seleccionado no corresponde a la disposicion de la calificacion.');
        }

        return (string) $validCursoId;
    }
}
