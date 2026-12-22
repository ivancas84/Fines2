<?php

declare(strict_types=1);

namespace FinesApp\Support;

/**
 * Arma el JSON versión 1 de abc-extension/FORMATO_JSON.md.
 * No lee ni escribe la base.
 */
final class AbcExport
{
    private const ESTABLECIMIENTO = 'ESTE ESTABLECIMIENTO';

    /** @var array<string, string> */
    private const NOMBRES_PLAN = [
        '723' => 'BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES - RESOLUCIÓN N° 6.321/95',
        '724' => 'BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN RESOLUCIÓN N° 6.321/95',
        '4878' => '01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22',
    ];

    /**
     * @param array<string, mixed> $persona
     * @param array<string, mixed> $alumno
     * @param list<array<string, mixed>> $disposiciones
     * @return array{faltantes: list<string>, nombre_archivo: string, contenido: array<string, mixed>}
     */
    public static function build(array $persona, array $alumno, array $disposiciones): array
    {
        $ingreso = self::ingreso($alumno);
        $alumno['anio_ingreso'] = $ingreso['anio_ingreso'] === null ? '' : (string) $ingreso['anio_ingreso'];
        $alumno['semestre_ingreso'] = $ingreso['semestre_ingreso'] === null ? '' : (string) $ingreso['semestre_ingreso'];
        $alumnoJson = self::alumno($persona, $alumno, $ingreso);
        $planJson = self::plan($alumno);
        $codigo = $planJson['codigo_abc'];
        $materias = [];
        $faltantes = [];

        if ($alumnoJson['dni'] === '') {
            $faltantes[] = 'DNI';
        }
        if ($alumnoJson['apellido'] === '') {
            $faltantes[] = 'Apellido';
        }
        if ($alumnoJson['nombre'] === '') {
            $faltantes[] = 'Nombre';
        }
        if (!is_string($codigo)) {
            $faltantes[] = 'Plan';
        }

        $planId = trim((string) ($alumno['plan'] ?? ''));
        if ($planId !== '' && is_string($codigo)) {
            foreach ($disposiciones as $disposicion) {
                if (trim((string) ($disposicion['plan_id'] ?? $planId)) !== $planId) {
                    continue;
                }
                foreach (self::materias($disposicion, $alumno, $codigo) as $materia) {
                    if ($materia['anio'] === null) {
                        $faltantes[] = 'Año de cursada de ' . (string) $materia['nombre'];
                    }
                    $materias[] = $materia;
                }
            }
        }

        $dni = $alumnoJson['dni'];

        return [
            'faltantes' => $faltantes,
            'nombre_archivo' => $dni !== '' ? 'abc_' . $dni . '.json' : 'abc_sin_dni.json',
            'contenido' => [
                'version' => 1,
                'alumno' => $alumnoJson,
                'plan' => $planJson,
                'materias' => $materias,
            ],
        ];
    }

    /**
     * @param list<array<string, mixed>> $calificaciones
     * @return array<string, mixed>|null
     */
    public static function elegirCalificacion(array $calificaciones): ?array
    {
        if ($calificaciones === []) {
            return null;
        }

        usort($calificaciones, static function (array $a, array $b): int {
            $archivado = ((int) ($a['archivado'] ?? 0)) <=> ((int) ($b['archivado'] ?? 0));
            if ($archivado !== 0) {
                return $archivado;
            }
            $aprobada = self::esAprobada($b) <=> self::esAprobada($a);
            if ($aprobada !== 0) {
                return $aprobada;
            }
            $nota = ((float) ($b['nota_final'] ?? 0)) <=> ((float) ($a['nota_final'] ?? 0));
            if ($nota !== 0) {
                return $nota;
            }

            return strcmp((string) ($b['id'] ?? ''), (string) ($a['id'] ?? ''));
        });

        return $calificaciones[0];
    }

    /**
     * Año y semestre de la planificación de ingreso. Sin esa fila, los tres quedan vacíos.
     *
     * @param array<string, mixed> $alumno
     * @return array{anio_ingreso: ?int, semestre_ingreso: ?int, origen_anio_ingreso: ?string}
     */
    private static function ingreso(array $alumno): array
    {
        $anio = self::enteroEn($alumno['planificacion_anio'] ?? null, 1, 3);
        $semestre = self::enteroEn($alumno['planificacion_semestre'] ?? null, 1, 2);
        if ($anio === null || $semestre === null) {
            return [
                'anio_ingreso' => null,
                'semestre_ingreso' => null,
                'origen_anio_ingreso' => null,
            ];
        }

        return [
            'anio_ingreso' => $anio,
            'semestre_ingreso' => $semestre,
            'origen_anio_ingreso' => 'ficha',
        ];
    }

    private static function enteroEn(mixed $valor, int $minimo, int $maximo): ?int
    {
        $texto = trim((string) $valor);
        if ($texto === '' || preg_match('/^\d+$/', $texto) !== 1) {
            return null;
        }
        $numero = (int) $texto;
        if ($numero < $minimo || $numero > $maximo) {
            return null;
        }

        return $numero;
    }

    /**
     * @param array<string, mixed> $persona
     * @param array<string, mixed> $alumno
     * @param array{anio_ingreso: ?int, semestre_ingreso: ?int, origen_anio_ingreso: ?string} $ingreso
     */
    private static function alumno(array $persona, array $alumno, array $ingreso): array
    {
        $dni = preg_replace('/\D+/', '', (string) ($persona['numero_documento'] ?? '')) ?? '';
        $provincia = trim((string) ($persona['provincia_nacimiento'] ?? ''));

        return [
            'tipo_documento' => 'DNI',
            'dni' => $dni,
            'apellido' => trim((string) ($persona['apellidos'] ?? '')),
            'nombre' => trim((string) ($persona['nombres'] ?? '')),
            'sexo' => self::sexo($persona['sexo'] ?? null),
            'fecha_nacimiento' => self::fechaNacimiento($persona),
            'nacionalidad' => self::nacionalidad($persona['nacionalidad'] ?? null),
            'ciudad_nacimiento' => trim((string) ($persona['lugar_nacimiento'] ?? '')),
            'provincia_nacimiento' => $provincia !== '' ? $provincia : 'Buenos Aires',
            'anio_ingreso' => $ingreso['anio_ingreso'],
            'semestre_ingreso' => $ingreso['semestre_ingreso'],
            'origen_anio_ingreso' => $ingreso['origen_anio_ingreso'],
            'planificacion_ingreso' => self::planificacionIngreso($alumno),
            'libro' => trim((string) ($alumno['libro'] ?? '')),
            'folio' => trim((string) ($alumno['folio'] ?? '')),
        ];
    }

    /**
     * @param array<string, mixed> $alumno
     * @return array{id: string, nombre: string, anio: ?int, semestre: ?int, modulo: ?int, inicial: bool}|null
     */
    private static function planificacionIngreso(array $alumno): ?array
    {
        $id = trim((string) ($alumno['planificacion_ingreso'] ?? ''));
        if ($id === '') {
            return null;
        }

        $inicial = $alumno['planificacion_inicial'] ?? 0;

        return [
            'id' => $id,
            'nombre' => trim((string) ($alumno['planificacion_nombre'] ?? '')),
            'anio' => self::enteroEn($alumno['planificacion_anio'] ?? null, 1, 3),
            'semestre' => self::enteroEn($alumno['planificacion_semestre'] ?? null, 1, 2),
            'modulo' => self::enteroEn($alumno['planificacion_modulo'] ?? null, 1, 6),
            'inicial' => $inicial === true || (string) $inicial === '1',
        ];
    }

    /** @param array<string, mixed> $alumno */
    private static function plan(array $alumno): array
    {
        $codigo = trim((string) ($alumno['plan_codigo_abc'] ?? ''));
        if ($codigo !== '' && isset(self::NOMBRES_PLAN[$codigo])) {
            return [
                'nombre' => self::NOMBRES_PLAN[$codigo],
                'codigo_abc' => $codigo,
            ];
        }

        $orientacion = trim((string) ($alumno['plan_orientacion'] ?? ''));

        return [
            'nombre' => $orientacion,
            'codigo_abc' => null,
        ];
    }

    /**
     * @param array<string, mixed> $disposicion
     * @param array<string, mixed> $alumno
     * @return list<array<string, mixed>>
     */
    private static function materias(array $disposicion, array $alumno, string $codigo): array
    {
        $calificaciones = $disposicion['calificaciones'] ?? [];
        if (!is_array($calificaciones)) {
            $calificaciones = [];
        }
        /** @var list<array<string, mixed>> $filas */
        $filas = array_values(array_filter($calificaciones, 'is_array'));
        $elegida = self::elegirCalificacion($filas);
        $anioPlan = trim((string) ($disposicion['anio'] ?? ''));
        $semestre = trim((string) ($disposicion['semestre'] ?? ''));
        if (!self::incluida($alumno, $disposicion) || $elegida === null || !self::esAprobada($elegida)) {
            return [];
        }

        $anio = in_array($anioPlan, ['1', '2', '3'], true) ? (int) $anioPlan : null;
        $asignatura = trim((string) ($disposicion['asignatura'] ?? ''));
        $codigosMateria = [];
        foreach (['codigo_abc', 'codigo_abc_2'] as $campo) {
            $valor = trim((string) ($disposicion[$campo] ?? ''));
            if ($valor !== '') {
                $codigosMateria[] = $valor;
            }
        }
        if ($codigosMateria === []) {
            $codigosMateria[] = null;
        }

        $salida = [];
        foreach ($codigosMateria as $indice => $codigoMateria) {
            $modulo = null;
            if ($codigo === '4878' && $anio !== null) {
                $modulo = ($anio - 1) * 2 + 1 + $indice;
            }
            $nombreCatalogo = $codigoMateria === null ? null : self::nombrePorCodigo($codigoMateria);
            $nombre = $nombreCatalogo ?? self::nombreMateria($codigo, $anio, $modulo, $asignatura);
            $materia = [
                'id_planfines' => (string) ($disposicion['id'] ?? ''),
                'anio' => $anio,
                'nombre' => $nombre,
                'calificacion' => self::calificacion($elegida),
                'condicion' => 'REGULAR',
                'mes' => self::mes($elegida),
                'anio_aprobacion' => self::anioAprobacion($elegida),
                'establecimiento' => self::ESTABLECIMIENTO,
                'codigo_abc' => $codigoMateria,
            ];
            if ($codigo === '4878') {
                $materia = [
                    'id_planfines' => $materia['id_planfines'],
                    'anio' => $materia['anio'],
                    'modulo' => $modulo,
                    'nombre' => $materia['nombre'],
                    'calificacion' => $materia['calificacion'],
                    'condicion' => $materia['condicion'],
                    'mes' => $materia['mes'],
                    'anio_aprobacion' => $materia['anio_aprobacion'],
                    'establecimiento' => $materia['establecimiento'],
                    'codigo_abc' => $codigoMateria,
                ];
            }
            $salida[] = $materia;
        }

        return $salida;
    }

    /** @param array<string, mixed> $calificacion */
    private static function esAprobada(array $calificacion): bool
    {
        if ($calificacion === []) {
            return false;
        }
        $nota = $calificacion['nota_final'] ?? null;
        if ($nota !== null && $nota !== '' && (float) $nota >= 7) {
            return true;
        }
        $crec = $calificacion['crec'] ?? null;

        return $crec !== null && $crec !== '' && (float) $crec >= 4;
    }

    /** @param array<string, mixed> $calificacion */
    private static function calificacion(array $calificacion): int|string
    {
        $nota = $calificacion['nota_final'] ?? null;
        if ($nota !== null && $nota !== '' && (float) $nota >= 7) {
            return (int) round((float) $nota);
        }

        $crec = $calificacion['crec'] ?? null;
        if ($crec !== null && $crec !== '' && (float) $crec >= 4) {
            return (int) round((float) $crec);
        }

        return 'APROBADO';
    }

    /** @param array<string, mixed> $alumno
     *  @param array<string, mixed> $disposicion
     */
    private static function incluida(array $alumno, array $disposicion): bool
    {
        if (!array_key_exists('planificaciones_cadena', $alumno)) {
            return !self::esEquivalencia(
                $alumno,
                trim((string) ($disposicion['anio'] ?? '')),
                trim((string) ($disposicion['semestre'] ?? '')),
            );
        }

        $cadena = $alumno['planificaciones_cadena'];
        if (!is_array($cadena) || $cadena === []) {
            return true;
        }

        $id = trim((string) ($disposicion['planificacion_id'] ?? ''));

        return $id !== '' && in_array($id, array_map(static fn (mixed $item): string => (string) $item, $cadena), true);
    }

    /** @param array<string, mixed> $alumno */
    private static function esEquivalencia(array $alumno, string $anio, string $semestre): bool
    {
        $anioIngreso = trim((string) ($alumno['anio_ingreso'] ?? ''));
        if ($anioIngreso === '' || $anio === '') {
            return false;
        }
        $semestreIngreso = trim((string) ($alumno['semestre_ingreso'] ?? ''));
        $tramoIngreso = $anioIngreso . ($semestreIngreso !== '' ? $semestreIngreso : '1');
        $tramo = $anio . $semestre;

        return $tramo !== '' && $tramo < $tramoIngreso;
    }

    private static function nombreMateria(string $codigo, ?int $anio, ?int $modulo, string $asignatura): string
    {
        if ($anio === null || $asignatura === '' || !isset(self::catalogo()[$codigo][$anio])) {
            return $asignatura;
        }
        $firma = self::firma($asignatura);
        $coincidencias = [];
        foreach (self::catalogo()[$codigo][$anio] as $entrada) {
            if ($codigo === '4878' && $modulo !== $entrada['modulo']) {
                continue;
            }
            if ($firma === $entrada['firma']) {
                $coincidencias[$entrada['nombre']] = true;
            }
        }
        if (count($coincidencias) === 1) {
            return (string) array_key_first($coincidencias);
        }

        return $asignatura;
    }

    /** @return array<string, array<int, list<array{nombre: string, modulo: ?int, firma: string}>>> */
    private static function catalogo(): array
    {
        static $catalogo = null;
        if ($catalogo !== null) {
            return $catalogo;
        }

        $porAnio = static function (array $anios, array $codigos): array {
            $salida = [];
            foreach ($anios as $anio => $nombres) {
                foreach ($nombres as $indice => $nombre) {
                    $salida[$anio][] = [
                        'nombre' => $nombre,
                        'modulo' => null,
                        'firma' => self::firma($nombre),
                        'codigo' => $codigos[$anio][$indice],
                    ];
                }
            }

            return $salida;
        };

        $catalogo = [
            '723' => $porAnio([
                1 => ['LENGUA Y LITERATURA', 'INGLÉS', 'MATEMÁTICA', 'HISTORIA Y GEOGRAFÍA', 'EDUCACIÓN CÍVICA', 'BIOLOGÍA', 'INFORMÁTICA', 'SOCIOLOGÍA', 'PSICOLOGÍA', 'ECONOMÍA SOCIAL'],
                2 => ['LENGUA Y LITERATURA', 'INGLÉS', 'MATEMÁTICA', 'HISTORIA Y GEOGRAFÍA', 'FÍSICA', 'INFORMÁTICA', 'CIENCIAS POLÍTICAS', 'METODOLOGÍA DE LA INVESTIGACIÓN', 'POLÍTICAS PÚBLICAS Y DERECHOS HUMANOS', 'ESTADO Y POLÍTICAS PÚBLICAS'],
                3 => ['LENGUA Y LITERATURA', 'INGLÉS', 'MATEMÁTICA', 'PROBLEMÁTICA SOCIAL CONTEMPORÁNEA', 'QUÍMICA', 'INFORMÁTICA', 'FILOSOFÍA', 'COMUNICACIÓN Y MEDIOS', 'ESTADO Y NUEVOS MOVIMIENTOS SOCIALES', 'DISEÑO Y DESARROLLO DE PROYECTOS'],
            ], [
                1 => ['26709', '26693', '26702', '26706', '26695', '26715', '26717', '26698', '26708', '27003'],
                2 => ['26718', '26714', '26704', '26713', '26694', '26719', '26701', '26712', '27001', '27002'],
                3 => ['26703', '26697', '26710', '26727', '26707', '26720', '26711', '26728', '27000', '27004'],
            ]),
            '724' => $porAnio([
                1 => ['LENGUA Y LITERATURA', 'INGLÉS', 'MATEMÁTICA', 'HISTORIA Y GEOGRAFÍA', 'EDUCACIÓN CÍVICA', 'BIOLOGÍA', 'INFORMÁTICA', 'CONTABILIDAD', 'ORGANIZACIÓN Y ADMINISTRACIÓN DE EMPRESAS', 'ECONOMÍA APLICADA I'],
                2 => ['LENGUA Y LITERATURA', 'INGLÉS', 'MATEMÁTICA', 'HISTORIA Y GEOGRAFÍA', 'FÍSICA', 'INFORMÁTICA', 'DERECHO', 'ADMINISTRACIÓN DE PERSONAL', 'PLANIFICACIÓN Y GESTIÓN DE EMPRENDIMIENTOS', 'ECONOMÍA APLICADA II'],
                3 => ['LENGUA Y LITERATURA', 'INGLÉS', 'MATEMÁTICA', 'PROBLEMÁTICA SOCIAL CONTEMPORANEA', 'QUÍMICA', 'INFORMÁTICA', 'LEGISLACIÓN IMPOSITIVA', 'ECONOMÍA', 'SISTEMA DE INFORMACIÓN CONTABLE', 'PRÁCTICA CONTABLE LABORAL E IMPOSITIVA'],
            ], [
                1 => ['26751', '26731', '26746', '26735', '26737', '26736', '26754', '26997', '26999', '26998'],
                2 => ['26742', '26741', '26752', '26749', '26738', '26732', '26753', '26733', '26762', '26763'],
                3 => ['26745', '26734', '26744', '26739', '26740', '26743', '26748', '26747', '26765', '26764'],
            ]),
            '4878' => [],
        ];

        $codigosDejayam = [
            1 => ['206779', '206350', '206778', '206351', '206783', '206780', '206782', '206781', '206784', '206785', '206789', '206786', '206788', '206787', '206793', '206790', '206792', '206791', '206794', '206795'],
            2 => ['206799', '206796', '206798', '206797', '206803', '206804', '206800', '206802', '206801', '206805', '206806', '206810', '206807', '206809', '206808', '206814', '206815', '206811', '206813', '206812', '206816', '206817'],
            3 => ['206821', '206818', '206820', '206819', '206825', '206822', '206824', '206823', '206826', '206827', '206927', '206924', '206926', '206925', '206931', '206928', '206930', '206929', '206932', '206933'],
        ];
        $dejayam = [
            1 => ['M1 - CIENCIAS SOCIALES 1', 'M1 - PRÁCTICAS DEL LENGUAJE 1', 'M1 - BIOLOGÍA Y AMBIENTE', 'M1 - MATEMÁTICA 1', 'M1 - LENGUA ADICIONAL 1', 'M1 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 1', 'M1 - EDUCACIÓN FÍSICA 1', 'M1 - EDUCACIÓN ARTÍSTICA 1', 'M1 - SOCIOLOGÍA 1', 'M1 - PSICOLOGÍA DEL DESARROLLO', 'M2 - CIENCIAS SOCIALES 2', 'M2 - PRÁCTICAS DEL LENGUAJE 2', 'M2 - BIOLOGÍA Y SALUD', 'M2 - MATEMÁTICA 2', 'M2 - LENGUA ADICIONAL 2', 'M2 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 2', 'M2 - EDUCACIÓN FÍSICA 2', 'M2 - EDUCACIÓN ARTÍSTICA 2', 'M2 - SOCIOLOGÍA 2', 'M2 - PSICOLOGÍA SOCIAL E INSTITUCIONAL'],
            2 => ['M3 - CIENCIAS SOCIALES 3', 'M3 - PRÁCTICAS DEL LENGUAJE 3', 'M3 - FÍSICA Y FENÓMENOS NATURALES', 'M3 - MATEMÁTICA 3', 'M3 - LENGUA ADICIONAL 3', 'M3 - CIUDADANÍA, SOCIEDAD Y CULTURA', 'M3 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 3', 'M3 - EDUCACIÓN FÍSICA 3', 'M3 - EDUCACIÓN ARTÍSTICA 3', 'M3 - DERECHOS HUMANOS 1', 'M3 - METODOLOGÍA DE LA INVESTIGACIÓN 1', 'M4 - CIENCIAS SOCIALES 4', 'M4 - PRÁCTICAS DEL LENGUAJE 4', 'M4 - FÍSICA Y PROCESOS PRODUCTIVOS', 'M4 - MATEMÁTICA 4', 'M4 - LENGUA ADICIONAL 4', 'M4 - RELACIONES LABORALES Y ORIENTACIÓN PROFESIONAL', 'M4 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 4', 'M4 - EDUCACIÓN FÍSICA 4', 'M4 - EDUCACIÓN ARTÍSTICA 4', 'M4 - DERECHOS HUMANOS 2', 'M4 - METODOLOGÍA DE LA INVESTIGACIÓN 2'],
            3 => ['M5 - PROBLEMÁTICA SOCIAL ARGENTINA 1', 'M5 - PRÁCTICAS DEL LENGUAJE 5', 'M5 - QUÍMICA Y TECNOLOGÍAS', 'M5 - MATEMÁTICA 5', 'M5 - LENGUA ADICIONAL 5', 'M5 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 5', 'M5 - EDUCACIÓN FÍSICA 5', 'M5 - EDUCACIÓN ARTÍSTICA 5', 'M5 - FILOSOFÍA 1', 'M5 - COMUNICACIÓN Y CULTURA 1', 'M6 - PROBLEMÁTICA SOCIAL ARGENTINA 2', 'M6 - PRÁCTICAS DEL LENGUAJE 6', 'M6 - QUÍMICA Y SOCIEDAD', 'M6 - MATEMÁTICA 6', 'M6 - LENGUA ADICIONAL 6', 'M6 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 6', 'M6 - EDUCACIÓN FÍSICA 6', 'M6 - EDUCACIÓN ARTÍSTICA 6', 'M6 - FILOSOFÍA 2', 'M6 - COMUNICACIÓN Y CULTURA 2'],
        ];
        foreach ($dejayam as $anio => $nombres) {
            foreach ($nombres as $indice => $nombre) {
                $modulo = null;
                if (preg_match('/^M([1-6])\s-/', $nombre, $coincide) === 1) {
                    $modulo = (int) $coincide[1];
                }
                $catalogo['4878'][$anio][] = [
                    'nombre' => $nombre,
                    'modulo' => $modulo,
                    'firma' => self::firma($nombre),
                    'codigo' => $codigosDejayam[$anio][$indice],
                ];
            }
        }

        return $catalogo;
    }

    private static function nombrePorCodigo(string $codigo): ?string
    {
        foreach (self::catalogo() as $anios) {
            foreach ($anios as $entradas) {
                foreach ($entradas as $entrada) {
                    if ($entrada['codigo'] === $codigo) {
                        return $entrada['nombre'];
                    }
                }
            }
        }

        return null;
    }

    private static function firma(string $nombre): string
    {
        $texto = mb_strtoupper(trim($nombre), 'UTF-8');
        $texto = strtr($texto, ['Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U', 'Ü' => 'U']);
        $texto = preg_replace('/[^A-Z0-9Ñ]+/u', ' ', $texto) ?? '';
        $tokens = preg_split('/\s+/u', trim($texto), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $palabras = [];
        $numeros = [];
        foreach ($tokens as $token) {
            if (preg_match('/^M[1-6]$/', $token) === 1) {
                continue;
            }
            if (preg_match('/^\d+$/', $token) === 1 || $token === 'I' || $token === 'II') {
                $numeros[] = $token;
                continue;
            }
            $palabras[] = $token;
        }
        sort($palabras);
        sort($numeros);

        return implode(' ', $palabras) . '|' . implode(' ', $numeros);
    }

    private static function sexo(mixed $sexo): string
    {
        return match ((string) $sexo) {
            '1' => 'M',
            '2' => 'F',
            '3' => 'X',
            default => '',
        };
    }

    /** @param array<string, mixed> $persona */
    private static function fechaNacimiento(array $persona): string
    {
        $dia = (int) ($persona['dia_nacimiento'] ?? 0);
        $mes = (int) ($persona['mes_nacimiento'] ?? 0);
        $anio = (int) ($persona['anio_nacimiento'] ?? 0);
        if ($dia >= 1 && $mes >= 1 && $anio >= 1 && checkdate($mes, $dia, $anio)) {
            return sprintf('%04d-%02d-%02d', $anio, $mes, $dia);
        }
        $fecha = trim((string) ($persona['fecha_nacimiento'] ?? ''));
        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $fecha, $parte) === 1
            && checkdate((int) $parte[2], (int) $parte[3], (int) $parte[1])) {
            return $fecha;
        }

        return '';
    }

    private static function nacionalidad(mixed $valor): string
    {
        $texto = trim((string) $valor);
        if ($texto === '') {
            return '';
        }
        $normal = mb_strtoupper($texto, 'UTF-8');
        $normal = strtr($normal, ['Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U']);
        if ($normal === 'ARGENTINA' || $normal === 'ARGENTINO') {
            return 'ARGENTINA';
        }

        return 'OTRA';
    }

    /** @param array<string, mixed>|null $calificacion */
    private static function mes(?array $calificacion): ?int
    {
        if ($calificacion === null) {
            return null;
        }
        foreach (['fecha', 'calendario_fin', 'calendario_fin_comision'] as $campo) {
            $fecha = self::fechaTexto($calificacion[$campo] ?? null);
            if ($fecha !== null) {
                return (int) $fecha[2];
            }
        }

        return null;
    }

    /** @param array<string, mixed>|null $calificacion */
    private static function anioAprobacion(?array $calificacion): ?int
    {
        if ($calificacion === null) {
            return null;
        }
        $fecha = self::fechaTexto($calificacion['fecha'] ?? null);
        if ($fecha !== null) {
            return (int) $fecha[1];
        }
        foreach (['calendario_anio', 'calendario_anio_comision'] as $campo) {
            $anio = self::anioCalendario($calificacion[$campo] ?? null);
            if ($anio !== null) {
                return $anio;
            }
        }

        return null;
    }

    private static function anioCalendario(mixed $valor): ?int
    {
        $texto = trim((string) $valor);
        if (preg_match('/^\d{4}$/', $texto) !== 1) {
            return null;
        }
        $anio = (int) $texto;

        return $anio >= 1900 ? $anio : null;
    }

    /** @return array<int, string>|null */
    private static function fechaTexto(mixed $valor): ?array
    {
        $fecha = trim((string) $valor);
        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $fecha, $parte) !== 1) {
            return null;
        }
        if (!checkdate((int) $parte[2], (int) $parte[3], (int) $parte[1])) {
            return null;
        }

        return $parte;
    }
}
