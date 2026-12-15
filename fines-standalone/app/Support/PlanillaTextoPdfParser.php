<?php

declare(strict_types=1);

namespace FinesApp\Support;

final class PlanillaTextoPdfParser
{
    private const HEADER_TOKENS = ['dni', 'alumno', 'calificacion', 'examen', 'promedio'];

    /**
     * @return list<array{kind: 'row', row: array{DNI: string, Alumno: string, Promedio: string}}|array{kind: 'error', line: string}|array{kind: 'skip'}>
     */
    public static function parse(string $raw): array
    {
        $raw = str_replace(["\u{00A0}", "\u{202F}", "\u{2007}", "\u{2009}", "\u{FEFF}", "\t"], ' ', $raw);
        $lines = preg_split("/\r\n|\n|\r/", $raw) ?: [];
        $entries = [];
        $open = null;

        foreach ($lines as $line) {
            $line = self::normalizeLine($line);
            if ($line === '' || self::isHeader($line)) {
                continue;
            }

            $started = self::matchStart($line);
            if ($started !== null) {
                if ($open !== null) {
                    $entries[] = self::close($open);
                }
                $open = $started;
                if (self::trailingGrades($open['buffer']) !== []) {
                    $entries[] = self::close($open);
                    $open = null;
                }
                continue;
            }

            if ($open !== null && self::trailingGrades($open['buffer']) === [] && self::isContinuation($line)) {
                $open['buffer'] = trim($open['buffer'] . ' ' . $line);
                if (self::trailingGrades($open['buffer']) !== []) {
                    $entries[] = self::close($open);
                    $open = null;
                }
                continue;
            }

            if ($open !== null) {
                $entries[] = self::close($open);
                $open = null;
            }
            $entries[] = ['kind' => 'error', 'line' => $line];
        }

        if ($open !== null) {
            $entries[] = self::close($open);
        }

        return $entries;
    }

    private static function normalizeLine(string $line): string
    {
        $line = str_replace(["\u{00A0}", "\u{202F}", "\u{2007}", "\u{2009}", "\u{FEFF}"], ' ', $line);
        $line = preg_replace('/\s+/u', ' ', $line) ?? '';

        return trim($line);
    }

    private static function isHeader(string $line): bool
    {
        $line = str_replace('#', ' ', $line);
        $line = preg_replace('/[^\p{L}\p{N}\s]/u', ' ', $line) ?? '';
        $tokens = preg_split('/\s+/u', self::fold(trim($line))) ?: [];
        $tokens = array_values(array_filter($tokens, static fn (string $token): bool => $token !== ''));
        if ($tokens === []) {
            return false;
        }

        foreach ($tokens as $token) {
            if (!in_array($token, self::HEADER_TOKENS, true)) {
                return false;
            }
        }

        return true;
    }

    /**
     * @return array{dni: string, buffer: string}|null
     */
    private static function matchStart(string $line): ?array
    {
        if (preg_match('/^(?<order>\d{1,4})\s+(?<dni>\d{1,3}(?:\.\d{3})+|\d{7,})\s*(?<rest>.*)$/u', $line, $matches) !== 1) {
            return null;
        }

        $dni = ExcelParser::cleanDigits($matches['dni']);
        if (strlen($dni) < 7) {
            return null;
        }

        return [
            'dni' => $dni,
            'buffer' => trim($matches['rest']),
        ];
    }

    private static function isContinuation(string $line): bool
    {
        $grades = self::trailingGrades($line);
        $name = self::withoutTrailingGrades($line);
        if ($grades === [] && $name === '') {
            return false;
        }
        if ($name === '') {
            return $grades !== [];
        }

        return preg_match("/^[\\p{L}][\\p{L}\\s,'.-]*$/u", $name) === 1;
    }

    /**
     * @param array{dni: string, buffer: string} $open
     * @return array{kind: 'row', row: array{DNI: string, Alumno: string, Promedio: string}}|array{kind: 'skip'}
     */
    private static function close(array $open): array
    {
        $grades = self::trailingGrades($open['buffer']);
        $alumno = self::withoutTrailingGrades($open['buffer']);
        $last = $grades === [] ? '' : $grades[array_key_last($grades)];
        if ($last !== '' && strcasecmp($last, 'Ausente') === 0) {
            return ['kind' => 'skip'];
        }

        return [
            'kind' => 'row',
            'row' => [
                'DNI' => $open['dni'],
                'Alumno' => $alumno,
                'Promedio' => $last,
            ],
        ];
    }

    /** @return list<string> */
    private static function trailingGrades(string $text): array
    {
        $tokens = self::tokens($text);
        $grades = [];
        while ($tokens !== []) {
            $last = $tokens[array_key_last($tokens)];
            if (preg_match('/^(?:\d{1,2}|ausente)$/i', $last) !== 1) {
                break;
            }
            array_unshift($grades, (string) array_pop($tokens));
        }

        return $grades;
    }

    private static function withoutTrailingGrades(string $text): string
    {
        $tokens = self::tokens($text);
        while ($tokens !== []) {
            $last = $tokens[array_key_last($tokens)];
            if (preg_match('/^(?:\d{1,2}|ausente)$/i', $last) !== 1) {
                break;
            }
            array_pop($tokens);
        }

        return trim(implode(' ', $tokens));
    }

    /** @return list<string> */
    private static function tokens(string $text): array
    {
        $text = trim($text);
        if ($text === '') {
            return [];
        }
        $tokens = preg_split('/\s+/u', $text) ?: [];

        return array_values(array_filter($tokens, static fn (string $token): bool => $token !== ''));
    }

    private static function fold(string $value): string
    {
        $value = mb_strtolower($value);

        return strtr($value, [
            'á' => 'a',
            'é' => 'e',
            'í' => 'i',
            'ó' => 'o',
            'ú' => 'u',
            'ü' => 'u',
            'ñ' => 'n',
        ]);
    }
}
