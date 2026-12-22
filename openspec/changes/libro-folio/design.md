# Design

## Context

Ver `proposal.md`. `alumno.libro` y `alumno.folio` ya se editan en la ficha y se guardan en `AlumnoRepository::save`. No hay servicios aparte de controladores, repositorios y `AbcExport`. Los POST de la ficha redirigen con mensaje de sesión. La base de producción es MariaDB 10.6 y el único acceso operativo es phpMyAdmin.

El volcado de producción tiene 54 pares numéricos válidos, máximo 8 / 48, y el par 5 / 15 repetido. `alumno.libro_folio` es otra columna y no la usa la ficha.

## Goals / Non-Goals

**Goals:**

- Un solo lugar para el último número usado y una asignación que no repita un par ni pise uno ya cargado.
- El script de alta de la tabla se puede pegar en phpMyAdmin sin `DELIMITER`.

**Non-Goals:**

- Cambiar el guardado manual de la ficha o del alta de persona.
- Rellenar huecos de numeración o migrar el texto de `libro_folio`.

## Decisions

1. La tabla se llama `configuracion_libro_folio` y vive en la base Fines, sin prefijo `fines_app_`, porque numera alumnos y no usuarios de la aplicación. La fila única es `id TINYINT PRIMARY KEY` con `CHECK (id = 1)`. `ultimo_libro >= 1` y `ultimo_folio BETWEEN 1 AND 200` van en otro `CHECK`. No se inserta una fila en la migración: la pantalla hace el `INSERT` de `id = 1` la primera vez y `UPDATE` las siguientes. Una segunda fila no entra por la clave y por el `CHECK`.

   Alternativa descartada: sembrar 0 / 0. El pedido limita el folio a 1–200, y un cero obligaría a un valor fuera de esa regla.

2. No hay `UNIQUE (libro, folio)`. En el volcado 5 / 15 está en dos alumnos (`60a50f68e9410` y `64108f82ee958`); esa restricción haría fallar el `ALTER` en producción. Se agrega un índice no único `alumno_libro_folio_idx (libro, folio)` para la búsqueda del par. La unicidad de lo nuevo la controla la asignación, no el esquema.

   Alternativa descartada: limpiar el duplicado dentro de esta migración. No hay criterio para elegir cuál de las dos fichas conserva el 5 / 15.

3. El cálculo y la escritura viven en un repositorio, en una transacción. Primero `SELECT ... FOR UPDATE` de `configuracion_libro_folio` donde `id = 1`. Si no hay fila, se revierte. Después `SELECT ... FOR UPDATE` del alumno de esa persona. El orden es siempre contador y después alumno. Si los dos campos tienen texto, se confirma la transacción sin escribir. Si hay uno solo, se revierte con error. Si están vacíos, se calcula el mayor par dentro de la misma transacción, se busca otro alumno con ese entero y, si existe, se revierte. Si no existe, se actualizan `alumno.libro`, `alumno.folio` y el contador, y se confirma.

   El máximo y la colisión solo miran valores que, recortados, son dígitos. Se comparan como enteros, así `05` y `5` son el mismo folio. Lo guardado nuevo es el texto del entero, sin ceros. `libro_folio` no se lee ni se escribe.

   Si el siguiente par ya existe, no se salta al próximo libre. El editor corrige el contador o el dato repetido y vuelve a pedir.

4. El botón es un formulario aparte, hermano del formulario de alumno, con su propio CSRF. Así no guarda planificación, estado ABC ni observaciones junto con el número. La respuesta es una redirección a la ficha, igual que `saveAlumno`. Los valores quedan visibles en los campos. No se agrega un endpoint JSON.

5. La pantalla cuelga de Herramientas, en `GET` y `POST /herramientas/libro-folio`. `requireEdit` en esa pantalla y en la asignación. La exportación sigue disponible para cualquier sesión. El texto de la pantalla dice que el número cargado es el último ya usado, no el próximo.

6. `AbcExport::alumno` agrega las dos claves al final del objeto, con `trim` o `""`. El test existente de exportación se extiende con esos casos. La función que pasa de un par al siguiente puede probarse sin base.

7. El glosario gana la entrada de `configuracion_libro_folio` entre `comision_relacionada` y `contralor`. No declara claves foráneas. El resumen suma una entidad y una tabla sin clave saliente. El número de claves foráneas del archivo no se toca. El escenario «Las 45 claves foráneas documentadas están presentes» no se renombra. El cambio abierto `planificacion-siguiente` también edita el glosario: al aplicar, se parte del texto que haya en ese momento.

## Risks / Trade-offs

- [El Drive está más adelante que el 8 / 48 de la base] → La pantalla pide el último usado antes de asignar. Si no se carga y los alumnos no lo tienen, el siguiente sale de 8 / 48 y puede repetir un número que solo está en el Drive.
- [Guardar la ficha a mano no toma el bloqueo del contador] → Dos asignaciones automáticas no comparten número. Un guardado manual simultáneo todavía puede repetir un par, igual que hoy. Sin `UNIQUE`, la base no lo impide.
- [5 / 15 sigue duplicado] → La asignación nueva no lo reescribe. Si en el futuro el mayor par cayera en un número ya repetido, el pedido falla y no avanza el contador.
- [phpMyAdmin ejecuta contra la base seleccionada] → El script no lleva nombre de base. Hay que tener `planfi10_20204` elegida antes de pegarlo.
- [El `CHECK` de folio rechaza datos viejos solo en la tabla nueva] → No se aplica a `alumno`, donde los 54 pares actuales ya entran en 1–200.

## Migration Plan

El script queda en `openspec/changes/libro-folio/migracion_configuracion_libro_folio.sql` y el `CREATE TABLE` equivalente en `doc/fines.sql`. No se ejecuta durante la implementación. Lo corre quien administra producción, en phpMyAdmin, con sentencias separadas por `;` y sin `DELIMITER`.

Orden sugerido: aplicar el código, correr el script, abrir Herramientas y guardar el último libro y folio del Drive. Recién después usar el botón.

Rollback: `DROP TABLE configuracion_libro_folio` y `ALTER TABLE alumno DROP INDEX alumno_libro_folio_idx`. No se borran `alumno.libro` ni `alumno.folio`. Los pares ya asignados por el botón quedan en el alumno.

## Open Questions

Ninguna que cambie el comportamiento definido. Corregir el 5 / 15 duplicado queda para un pedido aparte.
