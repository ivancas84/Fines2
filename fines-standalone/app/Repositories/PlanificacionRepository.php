<?php

declare(strict_types=1);

namespace FinesApp\Repositories;

use FinesApp\Support\TablaColumnas;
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
        $modulo = (new TablaColumnas($this->pdo))->modulo();
        $rows = $this->pdo->query("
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
                     {$modulo} ASC,
                     planificacion.id ASC
        ")->fetchAll();

        $repetidos = [];
        foreach ($rows as $row) {
            $clave = $this->etiqueta($row);
            $repetidos[$clave] = ($repetidos[$clave] ?? 0) + 1;
        }

        foreach ($rows as &$row) {
            $label = $this->etiqueta($row);
            if ($label !== '' && ($repetidos[$label] ?? 0) > 1) {
                $label .= ' (' . $row['id'] . ')';
            }
            $row['label'] = $label !== '' ? $label : (string) $row['id'];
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

    /**
     * @return list<string>
     */
    public function idsPorModulo(string $planId, int $modulo): array
    {
        $stmt = $this->pdo->prepare('
            SELECT id
            FROM planificacion
            WHERE plan = :plan
              AND modulo = :modulo
            ORDER BY id ASC
        ');
        $stmt->bindValue('plan', $planId);
        $stmt->bindValue('modulo', $modulo, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(static fn (mixed $id): string => (string) $id, $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    /**
     * La planificación indicada y las que siguen por planificacion_siguiente.
     *
     * @return list<string>
     */
    public function cadenaDesde(string $planificacionId): array
    {
        $actual = trim($planificacionId);
        if ($actual === '' || !(new TablaColumnas($this->pdo))->tiene('planificacion', 'planificacion_siguiente')) {
            return [];
        }

        $ids = [];
        $stmt = $this->pdo->prepare('SELECT planificacion_siguiente FROM planificacion WHERE id = :id LIMIT 1');
        for ($paso = 0; $paso < 12 && $actual !== ''; $paso++) {
            if (isset($ids[$actual])) {
                break;
            }
            $ids[$actual] = true;
            $stmt->execute(['id' => $actual]);
            $siguiente = $stmt->fetchColumn();
            $actual = $siguiente === false ? '' : trim((string) $siguiente);
        }

        return array_keys($ids);
    }

    /** @param array<string, mixed> $row */
    private function etiqueta(array $row): string
    {
        $partes = array_filter([
            trim((string) ($row['orientacion'] ?? '')),
            trim((string) ($row['resolucion'] ?? '')),
            trim((string) ($row['anio'] ?? '')),
            trim((string) ($row['semestre'] ?? '')),
        ], static fn (string $parte): bool => $parte !== '');

        return implode(' - ', $partes);
    }
}
