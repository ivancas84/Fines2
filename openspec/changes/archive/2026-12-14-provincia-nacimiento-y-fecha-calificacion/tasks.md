# Tasks

## 1. Provincia de nacimiento

- [x] 1.1 Incluir `provincia_nacimiento` en `PersonaRepository::find`, `create` y `update`, y en los arreglos de `PersonaController`, `AlumnoController::updatePersona` y `DocenteController::updatePersona`. Verificar con un `UPDATE` de prueba, revertido al terminar, que un texto con espacios queda recortado y que vacío queda `NULL`.
- [x] 1.2 Agregar el campo «Provincia de nacimiento» junto a «Lugar nacimiento» en `personas/form.php`, `alumnos/show.php` y `docentes/show.php`, deshabilitado si no hay permiso de edición. Verificar en el navegador: el alta guarda `Buenos Aires`, la ficha del alumno y la del docente muestran ese valor, y vaciarlo lo deja en `NULL`.

## 2. Mes y año de la calificación

- [x] 2.1 Hacer que `fetchByAlumno` traiga `calificacion.fecha` y que `updateEditableFields` escriba el día 1 cuando mes y año son válidos, `NULL` cuando los dos vienen vacíos, y no cambie `fecha` cuando el par está incompleto o es inválido. Verificar con filas de prueba, revertidas al terminar: `7` y `2024` quedan `2024-07-01`, vacíos quedan `NULL`, y mes `13` deja la fecha anterior.
- [x] 2.2 Mostrar mes y año en cada fila de las dos tablas de `alumnos/show.php`, y arriba un mes, un año y «Completar vacías» que copie solo en filas con los dos campos vacíos. Verificar en el navegador: una fecha `2024-07-15` se ve como 7 y 2024; completar vacías no pisa una fila con mes; guardar escribe `2024-07-01`; un mes solo no cambia la fecha, guarda la nota y el aviso nombra la asignatura.

## 3. Curso asociado y provincia por defecto

- [x] 3.1 Hacer que «Asociar curso» devuelva el mes y el año de `calendario.fin` cuando esa fecha es válida, y que el botón los escriba en la fila aunque ya hubiera otros. Si no hay curso o no hay fin, no cambia esos inputs ni escribe `calificacion.fecha`. Verificar con un curso de fin `2020-08-19` que la fila pasa a 8 y 2020 sin cambiar la fecha guardada, y con un fin nulo que el mes anterior queda.
- [x] 3.2 Mostrar `Buenos Aires` en el alta y en las fichas de alumno y de docente cuando `provincia_nacimiento` está vacía, sin pisar un texto ya guardado. Verificar que el alta muestra ese texto, que una ficha con provincia nula lo muestra, y que un valor guardado como `Córdoba` sigue viéndose.

## Workflow follow-up

- Archivar el cambio cuando se pida explícitamente, después de revisar las dos pantallas.
