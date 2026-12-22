# Proposal

## Why

`alumno.plan`, `alumno.anio_ingreso` y `alumno.semestre_ingreso` repiten el tramo que ya es una fila de `planificacion`. El alta y la ficha piden esas tres piezas por separado, y un año o un semestre vacío no señala una planificación real. El resultado buscado es una sola referencia `alumno.planificacion_ingreso` hacia `planificacion.id`. Los tres campos viejos siguen en la base, pero `fines-standalone` los trata como si no existieran.

## What Changes

- Nueva columna `alumno.planificacion_ingreso`, clave foránea opcional a `planificacion.id`, con su índice.
- `alumno.plan`, `alumno.anio_ingreso`, `alumno.semestre_ingreso`, el índice `alumno_plan_FK` y su clave foránea permanecen. `fines-standalone` no los muestra ni los escribe.
- El formulario de persona (sección Datos de alumno) y la ficha del alumno reemplazan Plan, Año ing y Sem ing por un único selector de planificación.
- Script SQL independiente, para MariaDB 10.6, que diagnostica, copia lo unívoco a `planificacion_ingreso` y no elimina las columnas viejas.
- El glosario documenta `alumno.planificacion_ingreso` y conserva `alumno.plan`. Pasan a ser 46 claves.
- El JSON de «Exportar para ABC» sigue informando año y semestre de ingreso, leídos de la planificación vinculada. Deja de calcularlos en el momento desde los tres campos o desde la comisión más antigua.

## Capabilities

### New Capabilities

- `alumno-planificacion`: el alumno referencia una planificación, el formulario la edita y la migración conserva los casos que no puede resolver.

### Modified Capabilities

- `glosario-entidades`: se agrega `alumno.planificacion_ingreso` → `planificacion.id` y se mantiene `alumno.plan` → `plan.id`. Pasan a ser 46 claves.
- `exportacion-abc`: el año y el semestre de ingreso del JSON salen de la planificación vinculada. Se retira la deducción en línea desde la comisión más antigua.

## Impact

- Esquema de `alumno` en `doc/fines.sql` y en la base de producción (MariaDB 10.6). El entorno local de Laragon es MySQL 8.4; el script se escribe para 10.6 y no se ejecuta en esta propuesta.
- `fines-standalone`: ficha, alta de persona, nómina de la comisión, matriz, importación de alumnos, calificaciones por tramo de ingreso y `AbcExport`.
- `doc/glosario.md`.
- `wp/` y `src/Fines2/` siguen leyendo los tres campos. No se actualizan. Como las columnas permanecen, esos procesos no se rompen por este cambio.

## Alcance

Confirmado:

- `alumno.planificacion_ingreso` es la referencia que usa `fines-standalone` y apunta a `planificacion.id`.
- `alumno.plan`, `alumno.anio_ingreso` y `alumno.semestre_ingreso` no se eliminan. La aplicación no los lee ni los escribe.
- Año o semestre incompleto, al buscar una planificación cuando el plan sí está, se toma como `1`. Incompleto es nulo, vacío, solo espacios o `0`. Un valor presente que no es 1, 2 o 3 no se convierte en 1.
- Si el plan está incompleto (nulo, vacío o solo espacios), no se arma el tramo con el año y el semestre. Se usa `comision.planificacion` de la comisión del calendario más reciente (`calendario.anio`, luego `calendario.semestre`).
- Si en ese calendario más reciente hay más de una `planificacion` distinta, o si hay más de una fila de `planificacion` para el mismo plan, año y semestre, no se elige ninguna.
- Si no hay comisión usable, o no hay fila de `planificacion` que coincida, `planificacion_ingreso` queda nula. Los tres campos viejos siguen guardados en todos los casos.
- El selector nuevo está en la edición de persona para quien es alumno y en la sección Alumno de la ficha.

Fuera de alcance:

- Ejecutar la migración en esta propuesta.
- Elegir una planificación cuando el tramo está repetido en `planificacion`. El glosario ya dice que plan, año y semestre no son únicos.
- Actualizar WordPress ni `src/Fines2/`.
- Cambiar `estado-abc-alumno`, que sigue abierto y toca la misma sección de la ficha sin estos tres campos.
- Hacer obligatoria la planificación: hoy el plan puede ser nulo y `planificacion_ingreso` también puede serlo.
- Borrar `alumno.plan`, `alumno.anio_ingreso` o `alumno.semestre_ingreso`. Queda para otro momento.

Supuesto de lectura, no pedido explícito:

- Si el calendario más reciente solo tiene comisiones sin `planificacion`, no se retrocede a un calendario anterior.
- Un `alumno.plan` con texto que no existe en `plan` no se trata como incompleto: no pasa por las comisiones y queda sin correspondencia.
