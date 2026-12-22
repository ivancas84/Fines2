<?php

declare(strict_types=1);

namespace FinesApp\Support;

final class LibroFolioNumeracion
{
    public static function entero(?string $value): ?int
    {
        $texto = trim((string) $value);
        if ($texto === '' || preg_match('/^[0-9]+$/', $texto) !== 1) {
            return null;
        }

        return (int) $texto;
    }

    public static function valido(int $libro, int $folio): bool
    {
        return $libro >= 1 && $folio >= 1 && $folio <= 200;
    }

    /** @return array{libro: int, folio: int} */
    public static function siguiente(int $libro, int $folio): array
    {
        if (!self::valido($libro, $folio)) {
            throw new \InvalidArgumentException('El par de origen no es un libro y folio válidos.');
        }
        if ($folio < 200) {
            return ['libro' => $libro, 'folio' => $folio + 1];
        }

        return ['libro' => $libro + 1, 'folio' => 1];
    }
}
