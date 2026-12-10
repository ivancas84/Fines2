# Proposal

## Why

`persona.provincia_nacimiento` ya existe en la base y el formulario de persona no lo muestra ni lo guarda. En la ficha del alumno, la carga de calificaciones tampoco escribe `calificacion.fecha`, y el ABC necesita el mes y el año de aprobación.

## What Changes

- Campo Provincia de nacimiento junto a Lugar nacimiento, en los formularios que ya editan la persona.
- En la tabla de calificaciones de la ficha del alumno, mes y año por fila, guardados en `calificacion.fecha`.
- Un control arriba de esa tabla para copiar un mes y un año a las filas que todavía no tienen fecha, antes de guardar.
- Al asociar un curso, completar el mes y el año de esa fila con `calendario.fin` cuando esa fecha existe.
- Si la provincia guardada está vacía, los tres formularios muestran `Buenos Aires`.

## Alcance

Dentro:

- Alta de persona y edición de persona en la ficha de alumno y en la ficha de docente.
- Lectura y escritura de `persona.provincia_nacimiento`.
- Lectura y escritura de `calificacion.fecha` desde la tabla de calificaciones del plan y de otro plan.
- Mes y año visibles al asociar un curso, tomados de `calendario.fin`.
- Provincia `Buenos Aires` cuando el valor guardado está vacío.

Fuera:

- Crear o alterar la columna. Ya está en `planfi10_20204` y en `doc/fines.sql`: `varchar(255) NULL`.
- La exportación ABC quedó fuera de este cambio. Desde el 2026-12-10 manda el texto guardado en `persona.provincia_nacimiento`, recortado, o `""`.
- Cargar el día. El ABC usa mes y año.
- Editar fechas de comisión, calendario o equivalencia. Solo se lee `calendario.fin` del curso asociado.
- Importaciones de ProgramaFines y planillas.
- Inventar el mes a partir del semestre cuando `calendario.fin` es nulo.

## Decisiones

Confirmado:

- El texto de la provincia se guarda tal cual, recortado. Vacío queda `NULL`.
- Si no hay provincia guardada, el campo muestra `Buenos Aires`. Borrarlo y guardar sigue dejando `NULL`.
- Solo hacen falta mes y año, y hay que poder completar muchas filas rápido.
- Asociar un curso con `calendario.fin` válido completa el mes y el año de esa fila, aunque ya tuvieran valor. No guarda solo. Sin curso o sin fin, esos campos no cambian.

Elegido como la forma más simple:

- Cada fila tiene dos números, mes (1 a 12) y año (cuatro dígitos). Se guardan como el día 1 de ese mes (`AAAA-MM-01`).
- Arriba de la tabla, un mes y un año con un botón que copia esos valores solo en las filas vacías. El guardado sigue siendo el botón que ya existe.
- Si una fila tiene solo mes o solo año, esa fecha no se escribe y el aviso nombra la asignatura.

Descartado: un `input type="date"` por fila, porque pide el día y es más lento. Descartado: un solo mes y año para todas las filas en el servidor, porque pisa fechas distintas sin que se vea en la tabla.

## Capabilities

### New Capabilities

- `persona-provincia-nacimiento`: mostrar y guardar la provincia de nacimiento en los formularios de persona.
- `fecha-aprobacion-calificacion`: cargar mes y año de `calificacion.fecha` desde la tabla de calificaciones.

### Modified Capabilities

- Ninguna. `openspec/specs/` no tiene capacidades vigentes.

## Impact

- `PersonaRepository::find`, `create` y `update`.
- `PersonaController`, `AlumnoController::updatePersona` y `DocenteController::updatePersona`.
- Vistas `resources/views/personas/form.php`, `alumnos/show.php` y `docentes/show.php`.
- `CalificacionRepository::fetchByAlumno` y `updateEditableFields`, y `AlumnoController::calificacionRows`.
- `CalificacionRepository::findCursoByAlumnoDisposicion` y el botón «Asociar curso» en `public/assets/app.js`.
- La tabla de calificaciones en `alumnos/show.php`.
