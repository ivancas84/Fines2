# fecha-aprobacion-calificacion Specification

## Purpose
Permite cargar el mes y el año de aprobación de cada calificación desde la ficha del alumno, y copiarlos a las filas que todavía no tienen fecha.

## Requirements

### Requirement: Mes y año por fila
Cada fila de calificaciones del plan y de otro plan MUST mostrar mes y año. Si `calificacion.fecha` es válida, MUST mostrar su mes y su año. Guardar mes y año válidos MUST escribir el día 1 de ese mes. Los dos vacíos MUST escribir `NULL`.

#### Scenario: Fecha existente
- **WHEN** la calificación tiene fecha `2024-07-15`
- **THEN** la fila muestra mes 7 y año 2024

#### Scenario: Guardar mes y año
- **WHEN** se guarda mes 7 y año 2024
- **THEN** `calificacion.fecha` queda `2024-07-01`

#### Scenario: Borrar la fecha
- **WHEN** se guardan mes y año vacíos
- **THEN** `calificacion.fecha` queda `NULL`

### Requirement: Par incompleto
Si la fila tiene solo mes o solo año, el sistema MUST NOT cambiar `calificacion.fecha` de esa fila y MUST avisar con el nombre de la asignatura. El resto de los campos de la fila MUST guardarse igual.

#### Scenario: Solo el mes
- **WHEN** la fila tiene mes 7, año vacío y nota 8, y la fecha guardada es `2020-03-01`
- **THEN** la nota queda 8, la fecha sigue `2020-03-01` y el aviso nombra esa asignatura

### Requirement: Completar filas vacías
La tabla MUST ofrecer un mes y un año, y una acción que copie esos valores solo en las filas cuyos dos campos están vacíos. MUST NOT escribir la base hasta el guardado existente. MUST NOT pisar una fila que ya muestra mes o año.

#### Scenario: Copiar a vacías
- **WHEN** hay una fila sin mes ni año y otra con mes 3, y se aplica mes 12 y año 2024 a las vacías
- **THEN** la primera fila muestra 12 y 2024, y la segunda sigue en mes 3

### Requirement: Mes y año al asociar curso
Si «Asociar curso» encuentra un curso y `calendario.fin` es válida, esa fila MUST mostrar el mes y el año de esa fecha, aunque ya tuviera otros. MUST NOT escribir `calificacion.fecha` hasta el guardado existente. Si no hay curso, o `fin` es nulo o inválido, el mes y el año de la fila MUST quedar como estaban.

#### Scenario: Curso con fin
- **WHEN** se asocia un curso cuyo `calendario.fin` es `2020-08-19` y la fila muestra mes 3
- **THEN** la fila muestra mes 8 y año 2020, y `calificacion.fecha` no cambia

#### Scenario: Curso sin fin
- **WHEN** se asocia un curso cuyo `calendario.fin` es nulo y la fila muestra mes 3
- **THEN** la fila sigue en mes 3

### Requirement: Valores inválidos
Mes fuera de 1 a 12 o año que no tenga cuatro dígitos MUST tratarse como par incompleto: no se cambia la fecha y el aviso nombra la asignatura.

#### Scenario: Mes 13
- **WHEN** la fila tiene mes 13 y año 2024
- **THEN** `calificacion.fecha` no cambia y el aviso nombra la asignatura
