<?php

declare(strict_types=1);

namespace FinesApp\Repositories;

use FinesApp\Support\LibroFolioNumeracion;
use PDO;
use PDOException;

final class LibroFolioRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /** @return array{ultimo_libro: int, ultimo_folio: int}|null */
    public function actual(): ?array
    {
        $stmt = $this->pdo->query(
            'SELECT ultimo_libro, ultimo_folio FROM configuracion_libro_folio WHERE id = 1'
        );
        $fila = $stmt->fetch();
        if ($fila === false) {
            return null;
        }

        return [
            'ultimo_libro' => (int) $fila['ultimo_libro'],
            'ultimo_folio' => (int) $fila['ultimo_folio'],
        ];
    }

    public function guardar(int $libro, int $folio): void
    {
        if (!LibroFolioNumeracion::valido($libro, $folio)) {
            throw new \InvalidArgumentException('El folio debe estar entre 1 y 200, y el libro debe ser un entero mayor o igual que 1.');
        }

        $this->pdo->beginTransaction();
        try {
            $existe = $this->filaBloqueada() !== null;
            $sql = $existe
                ? 'UPDATE configuracion_libro_folio SET ultimo_libro = :libro, ultimo_folio = :folio WHERE id = 1'
                : 'INSERT INTO configuracion_libro_folio (id, ultimo_libro, ultimo_folio) VALUES (1, :libro, :folio)';
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute(['libro' => $libro, 'folio' => $folio]);
            $this->pdo->commit();
        } catch (\Throwable $exception) {
            $this->revertir();
            throw $exception;
        }
    }

    /**
     * @return array{ok: bool, mensaje: string, libro: string, folio: string}
     */
    public function asignarPorPersona(string $personaId): array
    {
        $this->pdo->beginTransaction();
        try {
            $configuracion = $this->filaBloqueada();
            $alumno = $this->alumnoBloqueado($personaId);
            if ($alumno === null) {
                $this->revertir();

                return $this->rechazo('No hay registro de alumno para esta persona.');
            }

            $libro = trim((string) ($alumno['libro'] ?? ''));
            $folio = trim((string) ($alumno['folio'] ?? ''));
            if ($libro !== '' && $folio !== '') {
                $this->pdo->commit();

                return [
                    'ok' => true,
                    'mensaje' => 'El alumno ya tiene libro y folio.',
                    'libro' => $libro,
                    'folio' => $folio,
                ];
            }
            if ($libro !== '' || $folio !== '') {
                $this->revertir();

                return $this->rechazo('La asignación está incompleta: hay libro o folio, pero no los dos.');
            }
            if ($configuracion === null) {
                $this->revertir();

                return $this->rechazo('Falta cargar el último libro y folio.');
            }

            $base = $this->mayorPar($configuracion['ultimo_libro'], $configuracion['ultimo_folio']);
            $siguiente = LibroFolioNumeracion::siguiente($base['libro'], $base['folio']);
            if ($this->parOcupado($siguiente['libro'], $siguiente['folio'], (string) $alumno['id'])) {
                $this->revertir();

                return $this->rechazo(
                    'El par ' . $siguiente['libro'] . ' / ' . $siguiente['folio'] . ' ya está asignado.'
                );
            }

            $textoLibro = (string) $siguiente['libro'];
            $textoFolio = (string) $siguiente['folio'];
            $guardarAlumno = $this->pdo->prepare(
                'UPDATE alumno SET libro = :libro, folio = :folio WHERE id = :id'
            );
            $guardarAlumno->execute([
                'libro' => $textoLibro,
                'folio' => $textoFolio,
                'id' => $alumno['id'],
            ]);
            $guardarContador = $this->pdo->prepare(
                'UPDATE configuracion_libro_folio SET ultimo_libro = :libro, ultimo_folio = :folio WHERE id = 1'
            );
            $guardarContador->execute([
                'libro' => $siguiente['libro'],
                'folio' => $siguiente['folio'],
            ]);
            $this->pdo->commit();

            return [
                'ok' => true,
                'mensaje' => 'Se asignó libro ' . $textoLibro . ' y folio ' . $textoFolio . '.',
                'libro' => $textoLibro,
                'folio' => $textoFolio,
            ];
        } catch (PDOException $exception) {
            $this->revertir();
            if ($this->faltaLaTabla($exception)) {
                return $this->rechazo('Falta cargar el último libro y folio.');
            }
            throw $exception;
        } catch (\Throwable $exception) {
            $this->revertir();
            throw $exception;
        }
    }

    /** @return array{ultimo_libro: int, ultimo_folio: int}|null */
    private function filaBloqueada(): ?array
    {
        $stmt = $this->pdo->query(
            'SELECT ultimo_libro, ultimo_folio FROM configuracion_libro_folio WHERE id = 1 FOR UPDATE'
        );
        $fila = $stmt->fetch();
        if ($fila === false) {
            return null;
        }

        return [
            'ultimo_libro' => (int) $fila['ultimo_libro'],
            'ultimo_folio' => (int) $fila['ultimo_folio'],
        ];
    }

    /** @return array{id: string, libro: ?string, folio: ?string}|null */
    private function alumnoBloqueado(string $personaId): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, libro, folio FROM alumno WHERE persona = :persona FOR UPDATE'
        );
        $stmt->execute(['persona' => $personaId]);
        $fila = $stmt->fetch();
        if ($fila === false) {
            return null;
        }

        return [
            'id' => (string) $fila['id'],
            'libro' => $fila['libro'] !== null ? (string) $fila['libro'] : null,
            'folio' => $fila['folio'] !== null ? (string) $fila['folio'] : null,
        ];
    }

    /** @return array{libro: int, folio: int} */
    private function mayorPar(int $libro, int $folio): array
    {
        $stmt = $this->pdo->query(
            "SELECT CAST(TRIM(libro) AS UNSIGNED) AS libro_n, CAST(TRIM(folio) AS UNSIGNED) AS folio_n
             FROM alumno
             WHERE TRIM(libro) REGEXP '^[0-9]+$'
               AND TRIM(folio) REGEXP '^[0-9]+$'
               AND CAST(TRIM(libro) AS UNSIGNED) >= 1
               AND CAST(TRIM(folio) AS UNSIGNED) BETWEEN 1 AND 200
             ORDER BY CAST(TRIM(libro) AS UNSIGNED) DESC, CAST(TRIM(folio) AS UNSIGNED) DESC
             LIMIT 1"
        );
        $fila = $stmt->fetch();
        if ($fila === false) {
            return ['libro' => $libro, 'folio' => $folio];
        }
        $otroLibro = (int) $fila['libro_n'];
        $otroFolio = (int) $fila['folio_n'];
        if ($otroLibro > $libro || ($otroLibro === $libro && $otroFolio > $folio)) {
            return ['libro' => $otroLibro, 'folio' => $otroFolio];
        }

        return ['libro' => $libro, 'folio' => $folio];
    }

    private function parOcupado(int $libro, int $folio, string $alumnoId): bool
    {
        $stmt = $this->pdo->prepare(
            "SELECT id
             FROM alumno
             WHERE id <> :id
               AND TRIM(libro) REGEXP '^[0-9]+$'
               AND TRIM(folio) REGEXP '^[0-9]+$'
               AND CAST(TRIM(libro) AS UNSIGNED) = :libro
               AND CAST(TRIM(folio) AS UNSIGNED) = :folio
             LIMIT 1"
        );
        $stmt->execute([
            'id' => $alumnoId,
            'libro' => $libro,
            'folio' => $folio,
        ]);

        return $stmt->fetch() !== false;
    }

    /** @return array{ok: bool, mensaje: string, libro: string, folio: string} */
    private function rechazo(string $mensaje): array
    {
        return [
            'ok' => false,
            'mensaje' => $mensaje,
            'libro' => '',
            'folio' => '',
        ];
    }

    private function revertir(): void
    {
        if ($this->pdo->inTransaction()) {
            $this->pdo->rollBack();
        }
    }

    private function faltaLaTabla(PDOException $exception): bool
    {
        return (string) $exception->getCode() === '42S02';
    }
}
