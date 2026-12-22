<?php

declare(strict_types=1);

use FinesApp\Support\LibroFolioNumeracion;

require dirname(__DIR__) . '/vendor/autoload.php';

$failed = 0;

function check(bool $condition, string $message): void
{
    global $failed;
    if (!$condition) {
        $failed++;
        fwrite(STDERR, "FAIL: {$message}\n");
    }
}

$casos = [
    [1, 1, 1, 2],
    [1, 199, 1, 200],
    [1, 200, 2, 1],
    [5, 200, 6, 1],
];
foreach ($casos as [$libro, $folio, $esperadoLibro, $esperadoFolio]) {
    $siguiente = LibroFolioNumeracion::siguiente($libro, $folio);
    check(
        $siguiente === ['libro' => $esperadoLibro, 'folio' => $esperadoFolio],
        "{$libro}/{$folio} debe pasar a {$esperadoLibro}/{$esperadoFolio}"
    );
}

check(LibroFolioNumeracion::valido(8, 48), '8/48 es válido');
check(!LibroFolioNumeracion::valido(1, 0), 'folio 0 no es válido');
check(!LibroFolioNumeracion::valido(1, 201), 'folio 201 no es válido');
check(!LibroFolioNumeracion::valido(0, 1), 'libro 0 no es válido');

$repositorio = (string) file_get_contents(dirname(__DIR__) . '/app/Repositories/LibroFolioRepository.php');
check(!str_contains($repositorio, 'AlumnoRepository'), 'la asignación no usa AlumnoRepository');
check(str_contains($repositorio, 'rollBack'), 'un fallo revierte la transacción');
check(str_contains($repositorio, 'FOR UPDATE'), 'la fila de configuración se bloquea');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} checks failed\n");
    exit(1);
}

fwrite(STDOUT, "ok\n");
