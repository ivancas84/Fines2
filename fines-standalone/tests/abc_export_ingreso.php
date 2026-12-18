<?php

declare(strict_types=1);

use FinesApp\Support\AbcExport;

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

/** @param array<string, mixed> $alumno */
function exportar(array $alumno, array $disposiciones = []): array
{
    return AbcExport::build([
        'numero_documento' => '19.063.769',
        'apellidos' => 'ALZOLA',
        'nombres' => 'MANUELA',
        'sexo' => '2',
        'dia_nacimiento' => 15,
        'mes_nacimiento' => 11,
        'anio_nacimiento' => 1998,
        'nacionalidad' => 'Argentina',
        'lugar_nacimiento' => '',
        'provincia_nacimiento' => 'Buenos Aires',
    ], $alumno, $disposiciones)['contenido'];
}

function calificacion(string $id, float $nota): array
{
    return [[
        'id' => $id,
        'archivado' => 0,
        'nota_final' => $nota,
        'crec' => null,
        'fecha' => '2024-07-15',
        'calendario_fin' => null,
    ]];
}

function disposicion(string $id, string $anio, string $semestre, array $calificaciones): array
{
    return [
        'id' => $id,
        'plan_id' => '4',
        'anio' => $anio,
        'semestre' => $semestre,
        'asignatura' => 'MATEMATICA',
        'codigo_abc' => '26702',
        'codigo_abc_2' => null,
        'calificaciones' => $calificaciones,
    ];
}

$ficha = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'plan_orientacion' => 'Ciencias Sociales',
    'planificacion_anio' => '3',
    'planificacion_semestre' => '1',
    'primera_comision_anio' => '1',
    'primera_comision_semestre' => '2',
]);
check($ficha['alumno']['anio_ingreso'] === 3, 'planificación año 3');
check($ficha['alumno']['semestre_ingreso'] === 1, 'planificación semestre 1');
check($ficha['alumno']['origen_anio_ingreso'] === 'ficha', 'origen ficha');
check(!array_key_exists('equivalencias', $ficha), 'sin objeto equivalencias');

$semestreInvalido = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_anio' => '3',
    'planificacion_semestre' => '4',
    'primera_comision_anio' => '1',
    'primera_comision_semestre' => '2',
]);
check($semestreInvalido['alumno']['anio_ingreso'] === null, 'semestre distinto de 1 o 2 anula el año');
check($semestreInvalido['alumno']['semestre_ingreso'] === null, 'semestre distinto de 1 o 2 queda null');
check($semestreInvalido['alumno']['origen_anio_ingreso'] === null, 'semestre distinto de 1 o 2 anula el origen');

$vacio = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_anio' => '',
    'planificacion_semestre' => '',
    'primera_comision_anio' => '2',
    'primera_comision_semestre' => '1',
]);
check($vacio['alumno']['anio_ingreso'] === null, 'sin planificación año null');
check($vacio['alumno']['semestre_ingreso'] === null, 'sin planificación semestre null');
check($vacio['alumno']['origen_anio_ingreso'] === null, 'sin planificación origen null');

$materias = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_anio' => '2',
    'planificacion_semestre' => '1',
], [
    disposicion('d11', '1', '1', []),
    disposicion('d12', '1', '2', calificacion('c12', 9)),
    disposicion('d21', '2', '1', calificacion('c21', 8)),
]);
$ids = array_column($materias['materias'], 'id_planfines');
check($ids === ['d21'], 'no exporta tramos anteriores al ingreso: ' . json_encode($ids));
check(($materias['materias'][0]['condicion'] ?? '') === 'REGULAR', 'la materia cargada queda REGULAR');
check(($materias['materias'][0]['calificacion'] ?? null) === 8, 'conserva la nota cargada');
check(($materias['materias'][0]['codigo_abc'] ?? null) === '26702', 'conserva codigo_abc');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} checks failed\n");
    exit(1);
}

fwrite(STDOUT, "ok\n");
