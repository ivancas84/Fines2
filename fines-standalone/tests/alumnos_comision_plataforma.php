<?php

declare(strict_types=1);

use FinesApp\Repositories\AlumnosComisionImportRepository;
use FinesApp\Support\AlumnosComisionParser;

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

function fila(string $raw, int $index = 0): array
{
    $rows = AlumnosComisionParser::parse($raw);

    return $rows[$index];
}

foreach (['PF', 'Confirmado', 'conf', 'plataforma'] as $header) {
    $row = fila("nombres\t{$header}\tcuil_dni\nAna\tsi\t30123456");
    check(array_key_exists('plataforma', $row), "falta plataforma para {$header}");
    check(array_key_exists('documento', $row), "falta documento para {$header}");
    check(AlumnosComisionImportRepository::filaSeProcesa($row), "{$header}=si debe procesarse");
}

$vaciaYPf = fila("plataforma\tpf\tcuil_dni\n\tsi\t30123456");
check(($vaciaYPf['plataforma'] ?? '') === 'si', 'pf con texto pisa plataforma vacía');
check(AlumnosComisionImportRepository::filaSeProcesa($vaciaYPf), 'alias no vacío habilita la fila');

$sinColumna = fila("nombres\tcuil_dni\nAna\t30123456");
check(!array_key_exists('plataforma', $sinColumna), 'sin columna no aparece el campo');
check(AlumnosComisionImportRepository::filaSeProcesa($sinColumna), 'sin columna se procesa');

foreach (['1', 's', 'Si', 'Sí', 'SI', 'true', 'verdadero', '  Verdadero  '] as $valor) {
    check(
        AlumnosComisionImportRepository::filaSeProcesa(['plataforma' => $valor, 'documento' => '30123456']),
        "verdadero: {$valor}",
    );
}
foreach (['', '0', 'no', 'falso', 'false', '  NO  '] as $valor) {
    check(
        !AlumnosComisionImportRepository::filaSeProcesa(['plataforma' => $valor]),
        "falso: {$valor}",
    );
}

check(AlumnosComisionImportRepository::toBool('verdadero') === false, 'tiene_dni no trata verdadero como verdadero');
check(AlumnosComisionImportRepository::toBool('si') === true, 'tiene_dni sigue aceptando si');
check(AlumnosComisionImportRepository::toBool('1') === true, 'tiene_dni sigue aceptando 1');
check(AlumnosComisionImportRepository::toBool('') === false, 'tiene_dni vacío sigue en falso');

$repo = file_get_contents(dirname(__DIR__) . '/app/Repositories/AlumnosComisionImportRepository.php');
check(is_string($repo), 'no se lee el repositorio');
$repo = (string) $repo;
$corte = strpos($repo, "no se procesa porque la columna de plataforma está en falso");
$transaccion = strpos($repo, '$this->pdo->beginTransaction()');
check($corte !== false && $transaccion !== false && $corte < $transaccion, 'la omisión está antes de la transacción');
check(str_contains($repo, "'omitidas' => 0"), 'el informe inicia omitidas');
check(
    str_contains($repo, '$confirmado = $planificacionIngreso !== null ? 1 : 0'),
    'confirmado_direccion sigue atado a la planificación',
);
check(!str_contains($repo, "plataforma'] = 1") && !str_contains($repo, 'confirmado_direccion\'] = $row'), 'la columna no escribe confirmado_direccion');

$vista = (string) file_get_contents(dirname(__DIR__) . '/resources/views/comisiones/cargar_alumnos.php');
foreach (['plataforma', 'confirmado', 'conf', 'pf', 'Omitidas', 'Si no está, entran todas las filas', 'una celda en falso no se carga'] as $texto) {
    check(str_contains($vista, $texto), "la vista no contiene {$texto}");
}
check(!str_contains($vista, 'confirma la dirección'), 'la ayuda no dice que la columna confirma la dirección');

$controller = (string) file_get_contents(dirname(__DIR__) . '/app/Controllers/ComisionController.php');
check(str_contains($controller, '%d omitidas'), 'el aviso final cuenta omitidas');

$ingreso = fila("ingreso\tcuil_dni\n2°1C\t30123456");
check(($ingreso['anio_ingreso'] ?? '') === '2°1C', 'ingreso se lee como anio_ingreso');
$tramo = AlumnosComisionParser::tramo($ingreso);
check($tramo['tipo'] === 'anio' && $tramo['anio'] === '2' && $tramo['semestre'] === '1', '2°1C es año 2 semestre 1');
check(AlumnosComisionParser::tramo(['anio_ingreso' => '1°']) === ['tipo' => 'anio', 'anio' => '1', 'semestre' => '1', 'modulo' => 0], 'un número es semestre 1');
check(AlumnosComisionParser::tramo(['anio_ingreso' => '123'])['tipo'] === 'invalido', 'tres números no arman tramo');
check(AlumnosComisionParser::tramo(['anio_ingreso' => 'abc'])['tipo'] === 'invalido', 'sin números no arma tramo');
check(AlumnosComisionParser::tramo([])['tipo'] === 'vacio', 'sin columnas el tramo está vacío');
check(AlumnosComisionParser::tramo(['modulo' => '7']) === ['tipo' => 'modulo', 'anio' => '', 'semestre' => '', 'modulo' => 7], 'módulo 7 se compara tal cual');
check(AlumnosComisionParser::tramo(['modulo' => '5°'])['modulo'] === 5, '5° es el entero 5');
check(AlumnosComisionParser::tramo(['modulo' => 'modulo 1'])['tipo'] === 'invalido', 'módulo que no empieza con dígito no busca');
check(AlumnosComisionParser::tramo(['anio_ingreso' => '1', 'modulo' => '2'])['tipo'] === 'conflicto', 'ingreso y módulo juntos son conflicto');

check(!str_contains($repo, '% 2'), 'el módulo ya no define el semestre por paridad');
check(str_contains($repo, 'idsPorModulo'), 'la búsqueda de módulo usa planificacion.modulo');
check(str_contains($repo, 'La fila trae ingreso y módulo'), 'el conflicto avisa y no asigna');
$planRepo = (string) file_get_contents(dirname(__DIR__) . '/app/Repositories/PlanificacionRepository.php');
check(str_contains($planRepo, 'AND modulo = :modulo'), 'idsPorModulo compara planificacion.modulo');
check(str_contains($vista, 'Si las dos columnas tienen valor, no se asigna'), 'la ayuda dice que ingreso y módulo no van juntos');
check(str_contains($vista, '2°1C'), 'la ayuda explica el ingreso con dos números');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} comprobaciones fallaron\n");
    exit(1);
}

fwrite(STDOUT, "ok\n");
