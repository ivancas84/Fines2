<?php

declare(strict_types=1);

namespace FinesApp\Support;

use PDO;

/**
 * Consulta information_schema con SQL literal.
 * En MariaDB un prepared statement sobre esa vista puede no devolver filas.
 */
final class TablaColumnas
{
    /** @var array<string, bool> */
    private array $cache = [];

    public function __construct(private readonly PDO $pdo)
    {
    }

    public function tiene(string $tabla, string $columna): bool
    {
        $clave = $tabla . '.' . $columna;
        if (array_key_exists($clave, $this->cache)) {
            return $this->cache[$clave];
        }

        $this->identificador($tabla);
        $this->identificador($columna);
        $sql = "
            SELECT 1
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = '{$tabla}'
              AND COLUMN_NAME = '{$columna}'
            LIMIT 1
        ";
        $existe = $this->pdo->query($sql)->fetchColumn() !== false;

        return $this->cache[$clave] = $existe;
    }

    public function modulo(string $alias = 'planificacion'): string
    {
        $this->identificador($alias);
        if ($this->tiene('planificacion', 'modulo')) {
            return $alias . '.modulo';
        }

        return "((CAST(TRIM({$alias}.anio) AS UNSIGNED) - 1) * 2 + CAST(TRIM({$alias}.semestre) AS UNSIGNED))";
    }

    private function identificador(string $nombre): void
    {
        if (preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $nombre) !== 1) {
            throw new \InvalidArgumentException('Identificador SQL no permitido.');
        }
    }
}
