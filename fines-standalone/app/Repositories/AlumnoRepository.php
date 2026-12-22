<?php

declare(strict_types=1);

namespace FinesApp\Repositories;

use FinesApp\Support\TablaColumnas;
use PDO;

final class AlumnoRepository
{
    /** @var list<string> */
    public const ESTADOS_ABC = [
        'SIN PROCESAR',
        'PROCESADO',
        'PROCESAR NUEVAMENTE',
        'REVISAR',
    ];

    public function __construct(private readonly PDO $pdo)
    {
    }

    public function byPersona(string $personaId): ?array
    {
        $columnas = new TablaColumnas($this->pdo);
        $modulo = $columnas->modulo() . ' AS planificacion_modulo';
        $inicial = $columnas->tiene('planificacion', 'inicial')
            ? 'planificacion.inicial AS planificacion_inicial'
            : '0 AS planificacion_inicial';
        $stmt = $this->pdo->prepare("
            SELECT alumno.*,
                   planificacion.anio AS planificacion_anio,
                   planificacion.semestre AS planificacion_semestre,
                   {$modulo},
                   {$inicial},
                   planificacion.plan AS planificacion_plan,
                   plan.orientacion AS plan_orientacion,
                   plan.resolucion AS plan_resolucion
            FROM alumno
            LEFT JOIN planificacion ON planificacion.id = alumno.planificacion_ingreso
            LEFT JOIN plan ON plan.id = planificacion.plan
            WHERE alumno.persona = :persona_id
        ");
        $stmt->execute(['persona_id' => $personaId]);
        $row = $stmt->fetch();

        return $row ?: null;
    }

    public function save(string $personaId, ?string $alumnoId, array $data): string
    {
        $estadoAbc = self::estadoAbc($data);

        if ($alumnoId === null || $alumnoId === '') {
            $alumnoId = uniqid();
            $sql = "
                INSERT INTO alumno (id, persona, planificacion_ingreso, fecha_titulacion, libro, folio, observaciones, confirmado_direccion, estado_abc)
                VALUES (:id, :persona, :planificacion_ingreso, :fecha_titulacion, :libro, :folio, :observaciones, :confirmado_direccion, :estado_abc)
            ";
        } else {
            $sql = "
                UPDATE alumno
                SET planificacion_ingreso = :planificacion_ingreso,
                    fecha_titulacion = :fecha_titulacion,
                    libro = :libro,
                    folio = :folio,
                    observaciones = :observaciones,
                    confirmado_direccion = :confirmado_direccion,
                    estado_abc = :estado_abc
                WHERE id = :id AND persona = :persona
            ";
        }

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute(array_merge($data, [
            'id' => $alumnoId,
            'persona' => $personaId,
            'estado_abc' => $estadoAbc,
        ]));

        return $alumnoId;
    }

    /** @param array<string, mixed> $data */
    private static function estadoAbc(array $data): string
    {
        $estado = $data['estado_abc'] ?? null;
        if (!is_string($estado) || $estado === '') {
            return 'SIN PROCESAR';
        }

        return $estado;
    }
}
