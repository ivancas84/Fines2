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

function disposicion(string $id, string $anio, string $semestre, array $calificaciones, string $planificacionId = ''): array
{
    return [
        'id' => $id,
        'planificacion_id' => $planificacionId,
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
check($ficha['alumno']['planificacion_ingreso'] === null, 'sin id la planificación es null');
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

$conPlan = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_ingreso' => 'p21',
    'planificacion_nombre' => 'Ciencias Sociales - 6321/95 - 713/17 - 2 - 1',
    'planificacion_anio' => '2',
    'planificacion_semestre' => '1',
    'planificacion_modulo' => 3,
    'planificacion_inicial' => 0,
    'planificaciones_cadena' => ['p21', 'p22'],
], [
    disposicion('otra', '2', '1', calificacion('c-otra', 9), 'otra-planificacion'),
    disposicion('en-cadena', '2', '2', calificacion('c-cadena', 8), 'p22'),
]);
check($conPlan['alumno']['planificacion_ingreso'] === [
    'id' => 'p21',
    'nombre' => 'Ciencias Sociales - 6321/95 - 713/17 - 2 - 1',
    'anio' => 2,
    'semestre' => 1,
    'modulo' => 3,
    'inicial' => false,
], 'exporta el objeto de la planificación');
check(array_column($conPlan['materias'], 'id_planfines') === ['en-cadena'], 'solo la cadena de planificacion_siguiente');

$fecha = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_anio' => '1',
    'planificacion_semestre' => '1',
], [
    disposicion('d-fecha', '1', '1', [[
        'id' => 'c-fecha',
        'archivado' => 0,
        'nota_final' => 8,
        'crec' => null,
        'fecha' => '2024-03-02',
        'calendario_fin' => '2024-07-05',
        'calendario_anio' => 2023,
    ]]),
]);
check(($fecha['materias'][0]['mes'] ?? null) === 3, 'el mes sale de calificacion.fecha');
check(($fecha['materias'][0]['anio_aprobacion'] ?? null) === 2024, 'el año sale de calificacion.fecha');

$comision = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_anio' => '1',
    'planificacion_semestre' => '1',
], [
    disposicion('d-com', '1', '1', [[
        'id' => 'c-com',
        'archivado' => 0,
        'nota_final' => 8,
        'crec' => null,
        'fecha' => null,
        'calendario_fin' => null,
        'calendario_anio' => null,
        'calendario_fin_comision' => null,
        'calendario_anio_comision' => 2019,
    ]]),
]);
check(array_key_exists('mes', $comision['materias'][0]) && $comision['materias'][0]['mes'] === null, 'sin fin de calendario el mes queda null');
check(($comision['materias'][0]['anio_aprobacion'] ?? null) === 2019, 'el año sale del calendario de la comisión');

$provinciaVacia = AbcExport::build([
    'numero_documento' => '19063769',
    'apellidos' => 'Alzola',
    'nombres' => 'Manuela',
    'provincia_nacimiento' => null,
], [
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_anio' => '',
    'planificacion_semestre' => '',
], [])['contenido'];
check($provinciaVacia['alumno']['provincia_nacimiento'] === 'Buenos Aires', 'provincia vacía usa el mismo texto que la ficha');

$clavesAlumno = [
    'tipo_documento', 'dni', 'apellido', 'nombre', 'sexo', 'fecha_nacimiento', 'nacionalidad',
    'ciudad_nacimiento', 'provincia_nacimiento', 'anio_ingreso', 'semestre_ingreso',
    'origen_anio_ingreso', 'planificacion_ingreso', 'libro', 'folio',
];
check(array_keys($ficha['alumno']) === $clavesAlumno, 'las claves de alumno conservan el orden y suman libro y folio');
check($ficha['alumno']['libro'] === '' && $ficha['alumno']['folio'] === '', 'sin numeración exporta cadenas vacías');

$conPar = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'planificacion_anio' => '3',
    'planificacion_semestre' => '1',
    'libro' => ' 8 ',
    'folio' => '48',
]);
check($conPar['alumno']['libro'] === '8' && $conPar['alumno']['folio'] === '48', 'par cargado');
check($conPar['alumno']['anio_ingreso'] === 3, 'el par no cambia el año de ingreso');
check($conPar['plan'] === $ficha['plan'], 'el par no cambia el plan');

$soloLibro = exportar([
    'plan' => '4',
    'plan_codigo_abc' => '723',
    'libro' => '4',
    'folio' => null,
]);
check($soloLibro['alumno']['libro'] === '4' && $soloLibro['alumno']['folio'] === '', 'un solo campo no se completa');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} checks failed\n");
    exit(1);
}

fwrite(STDOUT, "ok\n");
