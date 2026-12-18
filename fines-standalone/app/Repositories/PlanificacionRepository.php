<?php

declare(strict_types=1);

namespace FinesApp\Repositories;

use PDO;

final class PlanificacionRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function opciones(): array
    {
        $rows = $this->pdo->query('
            SELECT planificacion.id,
                   planificacion.plan,
                   planificacion.anio,
                   planificacion.semestre,
                   plan.orientacion,
                   plan.resolucion
            FROM planificacion
            INNER JOIN plan ON plan.id = planificacion.plan
            ORDER BY plan.orientacion ASC,
                     plan.resolucion ASC,
                     CAST(planificacion.anio AS UNSIGNED) ASC,
                     CAST(planificacion.semestre AS UNSIGNED) ASC,
                     planificacion.id ASC
        ')->fetchAll();

        $repetidos = [];
        foreach ($rows as $row) {
            $clave = $this->tramo($row);
            $repetidos[$clave] = ($repetidos[$clave] ?? 0) + 1;
        }

        foreach ($rows as &$row) {
            $partes = array_filter([
                trim((string) ($row['orientacion'] ?? '')),
                trim((string) ($row['resolucion'] ?? '')),
                trim((string) ($row['anio'] ?? '')),
                trim((string) ($row['semestre'] ?? '')),
            ], static fn (string $parte): bool => $parte !== '');
            $label = implode(' - ', $partes);
            if (($repetidos[$this->tramo($row)] ?? 0) > 1) {
                $label .= ' (' . $row['id'] . ')';
            }
            $row['label'] = $label;
        }
        unset($row);

        return $rows;
    }

    public function exists(string $id): bool
    {
        $stmt = $this->pdo->prepare('SELECT 1 FROM planificacion WHERE id = :id LIMIT 1');
        $stmt->execute(['id' => $id]);

        return $stmt->fetchColumn() !== false;
    }

    /**
     * @return list<string>
     */
    public function idsPorTramo(string $planId, string $anio, string $semestre): array
    {
        $stmt = $this->pdo->prepare('
            SELECT id
            FROM planificacion
            WHERE plan = :plan
              AND TRIM(anio) = :anio
              AND TRIM(semestre) = :semestre
            ORDER BY id ASC
        ');
        $stmt->execute([
            'plan' => $planId,
            'anio' => $anio,
            'semestre' => $semestre,
        ]);

        return array_map(static fn (mixed $id): string => (string) $id, $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    /** @param array<string, mixed> $row */
    private function tramo(array $row): string
    {
        return trim((string) ($row['plan'] ?? ''))
            . '|' . trim((string) ($row['anio'] ?? ''))
            . '|' . trim((string) ($row['semestre'] ?? ''));
    }
}
