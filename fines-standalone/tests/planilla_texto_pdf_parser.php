<?php

declare(strict_types=1);

use FinesApp\Support\ExcelParser;
use FinesApp\Support\PlanillaCalificacionParser;
use FinesApp\Support\PlanillaTextoPdfParser;

require dirname(__DIR__) . '/vendor/autoload.php';

$failed = 0;

function check(bool $condition, string $message): void
{
    global $failed;
    if ($failed > 20) {
        return;
    }
    if (!$condition) {
        $failed++;
        fwrite(STDERR, "FAIL: {$message}\n");
    }
}

/** @return list<array{DNI: string, Alumno: string, Promedio: string}> */
function rows(string $raw): array
{
    $found = [];
    foreach (PlanillaTextoPdfParser::parse($raw) as $entry) {
        if ($entry['kind'] === 'row') {
            $found[] = $entry['row'];
        }
    }

    return $found;
}

/** @return list<string> */
function errors(string $raw): array
{
    $found = [];
    foreach (PlanillaTextoPdfParser::parse($raw) as $entry) {
        if ($entry['kind'] === 'error') {
            $found[] = $entry['line'];
        }
    }

    return $found;
}

function skipped(string $raw): int
{
    $count = 0;
    foreach (PlanillaTextoPdfParser::parse($raw) as $entry) {
        if ($entry['kind'] === 'skip') {
            $count++;
        }
    }

    return $count;
}

$header = "# DNI Alumno Calificacion Examen Promedio\n";
$aranda = '1 42321669 ARANDA, Lourdes Marta Elizabeth 10 10';

$withHeader = rows($header . $aranda);
check(count($withHeader) === 1, 'con encabezado: una fila');
check(($withHeader[0]['Alumno'] ?? '') === 'ARANDA, Lourdes Marta Elizabeth', 'con encabezado: alumno');
check(($withHeader[0]['Promedio'] ?? '') === '10', 'con encabezado: nota 10');
check(errors($header . $aranda) === [], 'con encabezado: sin errores');

$without = rows($aranda);
check($without === $withHeader, 'sin encabezado: misma fila');

$repeated = $header . "2 38848205 CUELLAR, Johanna Teodora 10 10\n" . $header . $aranda;
$repeatedRows = rows($repeated);
check(count($repeatedRows) === 2, 'encabezado repetido: dos alumnos');
check(errors($repeated) === [], 'encabezado repetido: sin error de título');
check($repeatedRows[0]['Alumno'] === 'CUELLAR, Johanna Teodora', 'encabezado repetido: primer alumno');
check($repeatedRows[1]['DNI'] === '42321669', 'encabezado repetido: segundo dni');

$pilinco = rows('6 47147835 PILINCO ALI, Lihue Santiago 7 7');
check(($pilinco[0]['Alumno'] ?? '') === 'PILINCO ALI, Lihue Santiago', 'apellido de varias palabras');
check(($pilinco[0]['DNI'] ?? '') === '47147835', 'dni pilinco');
check(($pilinco[0]['Promedio'] ?? '') === '7', 'nota pilinco');

$split = rows("1 42321669 ARANDA, Lourdes\nMarta Elizabeth 10 10");
check(($split[0]['Alumno'] ?? '') === 'ARANDA, Lourdes Marta Elizabeth', 'nombre partido');
check(($split[0]['Promedio'] ?? '') === '10', 'nombre partido: nota');

$dots = rows('1 42.321.669 ARANDA, Lourdes Marta Elizabeth 10 10');
check(($dots[0]['DNI'] ?? '') === '42321669', 'dni con puntos');

check((rows('1 22001179 CUSIDO, Viviana Karina 9')[0]['Promedio'] ?? '') === '9', 'un solo número');
check((rows('1 22001179 CUSIDO, Viviana Karina 10 10')[0]['Promedio'] ?? '') === '10', 'dos números');
check((rows('1 22001179 CUSIDO, Viviana Karina 8 10 9')[0]['Promedio'] ?? '') === '9', 'tres números');

$ausente = "1 42321669 ARANDA, Lourdes Marta Elizabeth 10 10\n7 36785147 QUEVEDO, Agustina Ausente\n8 26250027 VAZQUEZ, Natalia Lorena 10 10";
check(skipped($ausente) === 1, 'ausente omitido');
check(count(rows($ausente)) === 2, 'ausente fuera de las filas');
foreach (rows($ausente) as $row) {
    check($row['DNI'] !== '36785147', 'ausente no está entre las filas');
}

$footer = "1 42321669 ARANDA, Lourdes Marta Elizabeth 10 10\nPágina 1 de 2\n2 38848205 CUELLAR, Johanna Teodora 9 9";
$footerRows = rows($footer);
check(count($footerRows) === 2, 'pie: dos alumnos');
check(!str_contains($footerRows[0]['Alumno'], 'Página'), 'pie no entra en el nombre anterior');
check(errors($footer) === ['Página 1 de 2'], 'pie como problema');

$nbsp = rows("1\u{00A0}42321669\u{00A0}ARANDA, Lourdes Marta Elizabeth\u{00A0}10\u{00A0}10");
check(($nbsp[0]['DNI'] ?? '') === '42321669' && ($nbsp[0]['Promedio'] ?? '') === '10', 'espacios duros');

$sinComa = rows('1 27624474 MARTINEZ Maria Yanina 9 9');
check(count($sinComa) === 1, 'sin coma: entrega fila');
$rejected = false;
try {
    PlanillaCalificacionParser::parsePf2($sinComa[0]);
} catch (RuntimeException $exception) {
    $rejected = str_contains($exception->getMessage(), 'APELLIDO, Nombre');
}
check($rejected, 'sin coma: parsePf2 rechaza');

check(PlanillaCalificacionParser::FORMATS === ['PF2', 'XLSX', 'PF', 'PF2!'], 'FORMATS conserva PF2, XLSX y PF y agrega PF2! al final');
$tabulado = ExcelParser::parseIgnorePrefix("DNI\tAlumno\tPromedio\n42321669\tARANDA, Lourdes\t8\n");
$notaOcho = PlanillaCalificacionParser::parse($tabulado[0], 'PF2');
check($notaOcho['nota'] === 8 && $notaOcho['numero_documento'] === '42321669', 'PF2 tabulado nota 8');
$espacios = ExcelParser::parseIgnorePrefix("1 42321669 ARANDA, Lourdes Marta Elizabeth 10 10\n");
check(!isset($espacios[0]['DNI']), 'PF2 por espacios no arma la columna DNI');
$menor = false;
try {
    PlanillaCalificacionParser::parsePf2([
        'DNI' => '42321669',
        'Alumno' => 'ARANDA, Lourdes',
        'Promedio' => '6',
    ]);
} catch (RuntimeException $exception) {
    $menor = $exception->getMessage() === 'Calificación menor a 7.';
}
check($menor, 'nota 6 sigue siendo Calificación menor a 7.');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} comprobaciones fallaron\n");
    exit(1);
}

fwrite(STDOUT, "ok\n");
