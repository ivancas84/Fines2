# Design

## Context

Ver `proposal.md`. En `doc/fines.sql`, `alumno.plan` es `varchar(45)` nulo, con índice y clave foránea `alumno_plan_FK` hacia `plan.id`. `anio_ingreso` es `varchar(45)` nulo. `semestre_ingreso` es `smallint` nulo. No hay otro índice sobre esos dos.

`planificacion` tiene `id`, `anio` y `semestre` como `varchar(45)` obligatorios, y `plan` obligatorio hacia `plan.id`. No hay índice único de plan + año + semestre. `comision.planificacion` es opcional. `comision.calendario` es obligatorio. `alumno_comision.comision` es opcional. El par año-semestre de `calendario` no es único.

Esos tres campos se editan en `resources/views/personas/form.php` y en `resources/views/alumnos/show.php`. También los usan la nómina, la matriz, el tramo de ingreso de calificaciones, la importación de alumnos a una comisión y `AbcExport`.

El cambio abierto `estado-abc-alumno` toca la misma sección de la ficha y no estos campos.

## Goals / Non-Goals

**Goals:**

- Dejar un script MariaDB 10.6 que se pueda correr en producción, más de una vez, y que agregue `planificacion_ingreso` sin borrar las columnas viejas.
- Encadenar el formulario y el resto de `fines-standalone` a `alumno.planificacion_ingreso`.

**Non-Goals:**

- Elegir entre planificaciones duplicadas, actualizar `wp/` o `src/Fines2/`, borrar los tres campos viejos, ni ejecutar el script como parte de esta propuesta.

## Decisions

### Columna y restricciones

`alumno.planificacion_ingreso varchar(45) NULL`. Índice `alumno_planificacion_ingreso_FK (planificacion_ingreso)`. Clave foránea del mismo nombre hacia `planificacion.id`, `ON DELETE NO ACTION` y `ON UPDATE NO ACTION`, igual que `planificacion.plan`. Sigue siendo nula porque hoy el plan puede no estar.

`plan`, `anio_ingreso`, `semestre_ingreso` y `alumno_plan_FK` no se tocan. El script no tiene `DROP` de esas columnas, de ese índice ni de esa clave. La clave nueva se agrega aunque queden alumnos sin planificación: `NULL` es un valor válido.

MariaDB 10.6 acepta `ADD INDEX IF NOT EXISTS` y `ADD FOREIGN KEY IF NOT EXISTS`. Una cláusula `REFERENCES` suelta, sin `FOREIGN KEY`, no crea la clave. El `IF NOT EXISTS` de la clave foránea compara el nombre de la restricción, así que el índice del mismo nombre, creado antes, no la saltea.

### Qué es incompleto

Solo para la búsqueda, sin reescribir las columnas viejas:

- Plan incompleto: nulo, `''` o solo espacios.
- Año incompleto: nulo, `''`, solo espacios o `'0'`.
- Semestre incompleto: nulo o `0`.

Un año `'4'` o un semestre `3` se buscan tal cual. Si no hay fila, el caso queda pendiente. Un plan con texto que no existe en `plan` no se considera incompleto y no se reemplaza por una comisión.

### Cómo se asigna

Con plan presente: se busca una fila cuyo plan sea el del alumno, cuyo `anio` recortado sea el año normalizado y cuyo `semestre` numérico sea el semestre normalizado. Si hay una sola, se asigna. Si hay cero o más de una, no.

Con plan incompleto: entre las comisiones del alumno con calendario, se toma el mayor `calendario.anio` y, dentro de ese año, el mayor `calendario.semestre`. Si en ese grupo hay una sola `comision.planificacion` no nula, se usa esa y se ignoran el año y el semestre del alumno. Si hay varias distintas, es ambiguo. Si no hay ninguna, no se retrocede a un calendario anterior. Si no hay una sola planificación usable, `planificacion_ingreso` queda nula. Los tres campos viejos siguen en la fila igual.

La tabla `alumno_planificacion_revision` guarda el motivo por alumno. No forma parte del esquema de negocio. Queda después de la corrida para poder revisarla.

### Formulario y lecturas

El selector lista cada planificación con orientación, resolución, año y semestre. Si el tramo está repetido, el texto incluye el `id`. La opción vacía guarda `NULL`.

La nómina, la matriz y el tramo de calificaciones leen año y semestre de la planificación vinculada. La importación resuelve una planificación existente y no escribe las tres columnas. `AbcExport` arma el año, el semestre y el origen desde esa fila: origen `ficha` si hay planificación y `null` si no. No consulta la comisión más antigua ni los tres campos viejos.

Guardar el alumno escribe `planificacion_ingreso` y no actualiza `plan`, `anio_ingreso` ni `semestre_ingreso`. Una segunda corrida del script solo llena `planificacion_ingreso` cuando está nula, para no pisar lo que la aplicación ya guardó.

`doc/glosario.md` conserva `alumno.plan` → `plan.id` y agrega `alumno.planificacion_ingreso` → `planificacion.id`. La entrada de Planificación gana esa referencia entrante. El conteo de claves pasa a 46.

## Risks / Trade-offs

- [La aplicación y el código histórico pueden divergir] → `fines-standalone` ignora los tres campos. `wp/` y `src/Fines2/` siguen escribiéndolos y no ven `planificacion_ingreso`. Los dos juegos de datos pueden dejar de coincidir.
- [Una segunda corrida no corrige una planificación ya cargada] → El `UPDATE` solo asigna si `planificacion_ingreso` es nula. Para rehacer un caso hay que vaciar esa columna y volver a correr.
- [MariaDB 10.6 y el MySQL 8.4 de Laragon no aceptan el mismo DDL condicional] → El script de producción no se adapta a 8.4 ni se ejecuta en esta propuesta. Probar la pantalla en local exige agregar la columna con sentencias que 8.4 acepte, aparte de ese archivo.
- [El JSON deja de deducir el ingreso desde la comisión más antigua] → Esa deducción contradice la regla de migración, que usa `1` o la comisión más reciente. La exportación lee solo la planificación guardada.

## Migration Plan

1. El archivo `openspec/changes/alumno-planificacion/migracion_alumno_planificacion.sql` es el script. Se corre con el cliente `mariadb`, que entiende `DELIMITER`. No se corre al escribir esta propuesta.
2. El procedimiento llena `alumno.planificacion_ingreso` solo en los casos unívocos y solo si esa columna está nula. Reescribe `alumno_planificacion_revision`.
3. Agrega el índice y la clave foránea aunque queden pendientes. No borra `plan`, `anio_ingreso`, `semestre_ingreso` ni `alumno_plan_FK`.
4. Los pendientes quedan listados. Corregirlos y volver a correr asigna los que sigan con `planificacion_ingreso` nula.
5. No hay `DOWN` automático. Antes de la primera corrida conviene una copia de `alumno`.

## Open Questions

Ninguna que cambie el esquema ni las tareas. El calendario más reciente sin planificación no se reemplaza por uno anterior: es el supuesto registrado en `proposal.md`.
