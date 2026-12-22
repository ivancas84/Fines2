# Design

## Context

Ver `proposal.md`. La ficha guarda el alumno en `AlumnoRepository::save` desde `AlumnoController::saveAlumno`. El combobox va en la sección Alumno de `resources/views/alumnos/show.php`. «Ver alumnos» es `GET /comisiones/{id}/alumnos`: `ComisionRepository::alumnos` y `resources/views/comisiones/alumnos.php`. Esa tabla ya tiene una columna «Estado» con `alumno_comision.activo` o `alumno_comision.estado`. Hay otra tabla para personas que están solo en ProgramaFines.

Otros `INSERT INTO alumno` (planilla, alta desde comisión, importación de nómina) no envían este dato. `alumno.estado_inscripcion` ya existe y no es este estado. El glosario no lo define.

## Goals / Non-Goals

**Goals:**

- Guardar uno de los cuatro textos en el alumno, con `SIN PROCESAR` si nadie elige otro.
- Mostrarlo y filtrarlo en la nómina local sin un pedido nuevo al servidor.

**Non-Goals:**

- Ver `proposal.md`, sección Alcance. El diseño no agrega edición en la nómina ni el estado al JSON.

## Decisions

### Columna `alumno.estado_abc`

`VARCHAR(32) NOT NULL DEFAULT 'SIN PROCESAR'`, con un `CHECK` de los cuatro textos exactos. El más largo es `PROCESAR NUEVAMENTE` (20 caracteres).

Se usa `varchar` porque `estado_inscripcion` y los estados de comisión ya son texto, no un tipo enumerado del motor. El `CHECK` evita un quinto valor aunque un `INSERT` viejo no pase por el controlador. El `DEFAULT` rellena las filas actuales al agregar la columna y cubre los `INSERT` que no nombran la columna.

No se reutiliza `estado_inscripcion`: el volcado ya la tiene y la ficha no la edita.

### Dónde se escribe

Solo `AlumnoRepository::save` incluye la columna en su `INSERT` y su `UPDATE`. El controlador acepta el valor si es uno de los cuatro. Si no lo es, no llama a `save` y el resto del formulario tampoco se escribe: así el estado anterior y los otros campos quedan como estaban. Si el alta de la ficha no trae estado, se usa `SIN PROCESAR`.

Los otros `INSERT` no se tocan. El `DEFAULT` les pone `SIN PROCESAR`.

El combobox se deshabilita cuando `!$auth->canEdit()`, igual que otros campos de la ficha que ya respetan ese permiso. `saveAlumno` sigue exigiendo edición.

### Nómina

`ComisionRepository::alumnos` selecciona `alumno.estado_abc`. La columna nueva va después de «Ingreso» y antes de «Aprobadas», con el título «Estado ABC». La columna «Estado» no se renombra.

El filtro es un `select` encima de la tabla local: «Todos» y los cuatro valores. Un script corto de la vista oculta las filas que no coinciden. No hace falta otro parámetro de ruta: la nómina ya trae a todos los alumnos de la comisión. Junto al filtro se muestra cuántas filas quedan visibles sobre el total, para que un filtro no parezca que borró alumnos. La tabla solo de ProgramaFines no lleva columna ni filtro.

## Risks / Trade-offs

- [Un `INSERT` que liste columnas y omita `estado_abc` sigue bien; uno que arme `INSERT INTO alumno VALUES (...)` posicional se rompe] → En `fines-standalone` los `INSERT` nombran columnas. El script de migración no cambia ese orden.
- [El `CHECK` rechaza un texto distinto aunque el controlador falle] → El mensaje de MySQL no es el de la ficha. El controlador tiene que frenar antes y mostrar el error en la ficha.
- [Filtrar en el navegador no cambia el badge de cantidad de la cabecera] → El texto del filtro dice cuántas filas se ven. El badge sigue siendo el total de la comisión.
- [Dos filas de `alumno_comision` del mismo alumno repiten el mismo estado] → Es el estado del alumno, no de la inscripción. El filtro las trata igual.

## Migration Plan

1. Script en `fines-standalone/database/` que agrega la columna y el `CHECK` si no existen. `ADD COLUMN ... NOT NULL DEFAULT 'SIN PROCESAR'` completa las filas actuales.
2. La misma columna se agrega al `CREATE TABLE alumno` de `doc/fines.sql`.
3. Se aplica el script sobre `planfi10_20204` con el cliente de Laragon. Si MySQL no está escuchando, no se inicia Laragon: se le pide a quien opera que lo inicie.
4. Rollback: `ALTER TABLE alumno DROP CHECK` y `DROP COLUMN estado_abc`. Se pierden solo los estados cargados después de la migración.

## Open Questions

Ninguna. El filtro con «Todos» y los cuatro valores ya está en el alcance del pedido.
