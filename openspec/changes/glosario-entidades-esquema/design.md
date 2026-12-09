# Design

## Context

`doc/fines.sql` es un volcado MariaDB de la base `planfi10_20204`. Define 32 tablas y 45 claves foráneas, sin vistas ni triggers. `plan.resolucion` y `plan.distribucion_horaria` son `varchar(45)` anulables y todavía no tienen restricción. `doc/glosario.md` existe y está vacío. `AGENTS.md` y `openspec/config.yaml` citan `docs/glosario.md`, ruta que no existe. Ver `proposal.md` para el motivo y el alcance.

La cardinalidad se lee así: una columna de clave foránea apunta como máximo a un registro; si es `NOT NULL`, ese registro es obligatorio; si es `NULL`, puede faltar. Si la columna o el par no tienen `UNIQUE`, el registro apuntado puede aparecer en varias filas. En columnas `UNIQUE` anulables, el volcado no impide varios nulos. Esa regla no se repite en cada entrada.

## Goals / Non-Goals

**Goals:**

- Fijar el texto del glosario que se publicará en `doc/glosario.md`.
- Declarar las dos claves foráneas confirmadas de `plan` en el volcado y en un script de migración.
- Dejar cerrada la lista de vínculos que siguen sin declararse.

**Non-Goals:**

- Regenerar el glosario desde código o desde la base en ejecución.
- Unificar las citas `docs/glosario.md`.
- Usar `explores/` como fuente de la implementación.
- Borrar o modificar las tablas `telefono` y `email`.
- Documentar `toma.archivo`.

## Decisions

### El texto normativo vive en este diseño

La sección «Glosario de entidades» es el documento a copiar. La implementación no consulta `explores/`: ese directorio queda como registro de la investigación y la configuración del proyecto impide usarlo como antecedente.

Alternativa considerada: redactar el glosario solo durante la aplicación, releyendo el SQL. Se descarta porque las formulaciones de los casos dudosos ya quedaron cerradas en esta investigación. La aplicación igual vuelve a contar tablas y claves foráneas contra el archivo.

### Destino `doc/glosario.md`

Se completa el archivo existente. Crear `docs/glosario.md` alinearía la cita de `AGENTS.md`, pero introduciría un segundo glosario o dejaría vacío el archivo que ya está junto al esquema. Corregir `AGENTS.md` y `openspec/config.yaml` queda fuera de este cambio.

### Fuente limitada a `doc/fines.sql`

El glosario sale de `doc/fines.sql`. `doc/wordpress.sql` y los scripts previos de `fines-standalone/database/` describen otros objetos. Este cambio solo agrega allí la migración de las dos claves foráneas de `plan`.

### Las asociaciones no se declaran únicas si el índice no existe

`alumno_comision`, `asignacion_planilla_docente`, `comision_relacionada`, `disposicion`, `disposicion_pendiente` y `horario` vinculan entidades sin `UNIQUE` del par. El glosario las describe como asociaciones que admiten filas repetidas. `alumno_comision.comision` además es anulable, así que no toda fila une las dos entidades.

### Dos caminos entre toma y planilla docente

Se documentan por separado `toma.planilla_docente` y `asignacion_planilla_docente`. El esquema no exige que coincidan.

### Claves foráneas confirmadas de plan

`plan.resolucion` referencia `resolucion.id` y `plan.distribucion_horaria` referencia `distribucion_horaria.id`. Las dos columnas siguen anulables y sin `UNIQUE`. El nombre de cada restricción y de su índice es `plan_resolucion_FK` y `plan_distribucion_horaria_FK`.

Alternativa considerada: dejarlas como columnas homónimas sin restricción. Quedó descartada porque la revisión las confirmó como claves foráneas.

### Tablas omitidas del glosario

`telefono` y `email` permanecen en el esquema y no tienen entrada. `toma.archivo` no se menciona. `distribucion_horaria.dia` y los `pfid` siguen señalados como no declarados.

### Script de migración

El archivo es `fines-standalone/database/2026-11-23_plan_fk_resolucion_distribucion_horaria.sql`. En el volcado, los índices se agregan al `ALTER TABLE` de índices de `plan` y las restricciones forman un `ALTER TABLE` nuevo en el bloque de claves foráneas, antes del de `planificacion`. La migración de una base existente usa un solo `ALTER TABLE`:

```sql
-- plan.resolucion y plan.distribucion_horaria siguen siendo anulables.
-- Reverso:
-- ALTER TABLE `plan`
--   DROP FOREIGN KEY `plan_resolucion_FK`,
--   DROP FOREIGN KEY `plan_distribucion_horaria_FK`,
--   DROP INDEX `plan_resolucion_FK`,
--   DROP INDEX `plan_distribucion_horaria_FK`;

ALTER TABLE `plan`
  ADD INDEX `plan_resolucion_FK` (`resolucion`),
  ADD INDEX `plan_distribucion_horaria_FK` (`distribucion_horaria`),
  ADD CONSTRAINT `plan_resolucion_FK`
    FOREIGN KEY (`resolucion`) REFERENCES `resolucion` (`id`),
  ADD CONSTRAINT `plan_distribucion_horaria_FK`
    FOREIGN KEY (`distribucion_horaria`) REFERENCES `distribucion_horaria` (`id`);
```

## Risks / Trade-offs

- [Valores huérfanos en `plan.resolucion` o `plan.distribucion_horaria`] → La tarea busca esos valores antes de ejecutar el `ALTER`. Si existe alguno, la migración no se aplica.
- [El glosario se publica antes de actualizar el volcado] → Las tareas de esquema preceden a las del glosario.
- [Una columna homónima se lee como relación] → Solo `distribucion_horaria.dia` y los `pfid` quedan en la lista de no declarados.
- [Quien siga `docs/glosario.md` no encuentra el texto] → La contradicción queda registrada. Este cambio no la corrige.
- [El registro en `explores/` y esta sección divergen] → La implementación copia solo esta sección.

## Migration Plan

1. Comprobar que no hay valores huérfanos en `plan.resolucion` ni en `plan.distribucion_horaria`.
2. Crear el script y reflejar las dos restricciones en `doc/fines.sql`.
3. Reemplazar el contenido de `doc/glosario.md` por la sección «Glosario de entidades».
4. Rollback del esquema: ejecutar el reverso comentado en el script y quitar del volcado los índices y las dos restricciones. Rollback del glosario: dejar `doc/glosario.md` vacío.

## Open Questions

- Si en otro cambio se unifican las citas hacia `doc/glosario.md`, el texto de esta sección no necesita reescritura.

## Verificación de la investigación

| Control | Resultado |
| --- | --- |
| `CREATE TABLE` en `doc/fines.sql` | 32 |
| Entradas de la sección siguiente | 30 |
| `FOREIGN KEY` del volcado actual | 45 |
| `FOREIGN KEY` después de la migración | 47 |
| FK citadas en las entradas | 45 |
| Tablas documentadas sin FK saliente | 10: `asignatura`, `calendario`, `cargo`, `dia`, `domicilio`, `file`, `modalidad`, `planilla_docente`, `resolucion`, `tipo_sede` |

# Glosario de entidades

Glosario de las tablas definidas en `doc/fines.sql` (base `planfi10_20204`), con las claves foráneas confirmadas de `plan`. El orden es el del nombre de tabla. No incluye `telefono` ni `email`. La cardinalidad sale de la nulabilidad y de las restricciones de unicidad.

## Alumno

Representa a un alumno, distinto de la persona a la que referencia.

Cada alumno referencia una persona y esa referencia es obligatoria y única. Una persona tiene como máximo un alumno y puede no tener ninguno.

Un alumno puede no tener plan. Varios alumnos pueden referenciar el mismo plan. Un alumno puede no tener resolución de inscripción. Varios alumnos pueden referenciar la misma resolución.

Un alumno puede tener varios registros en `alumno_comision`, en `calificacion` y en `disposicion_pendiente`.

**Referencia técnica:** `alumno`. FK: `alumno.persona` → `persona.id` (NOT NULL, UNIQUE `alumno_persona_un`); `alumno.plan` → `plan.id` (NULL); `alumno.resolucion_inscripcion` → `resolucion.id` (NULL).

## Alumno comisión

Representa un registro de alumno asociado a una comisión cuando la comisión está informada.

El alumno es obligatorio. La comisión puede ser nula, de modo que un registro puede no unir las dos entidades. No hay unicidad del par: el mismo alumno y la misma comisión pueden repetirse. Un alumno puede tener varios registros. Una comisión puede tener varios registros.

`alumno_comision.pfid` no tiene tabla destino declarada.

**Referencia técnica:** `alumno_comision`. FK: `alumno_comision.alumno` → `alumno.id` (NOT NULL); `alumno_comision.comision` → `comision.id` (NULL).

## Asignación planilla docente

Representa la asociación entre una planilla docente y una toma. Las dos referencias son obligatorias. No hay unicidad del par: la misma planilla y la misma toma pueden repetirse.

Una planilla docente puede tener varias asignaciones. Una toma puede tener varias asignaciones.

Esta asociación convive con la referencia opcional `toma.planilla_docente`. El esquema no indica que ambos vínculos representen lo mismo ni que deban coincidir.

**Referencia técnica:** `asignacion_planilla_docente`. FK: `asignacion_planilla_docente.planilla_docente` → `planilla_docente.id` (NOT NULL); `asignacion_planilla_docente.toma` → `toma.id` (NOT NULL).

## Asignatura

Representa una asignatura. El nombre es obligatorio y único. No declara claves foráneas.

Una asignatura puede estar referenciada por varias disposiciones.

**Referencia técnica:** `asignatura`. Sin claves foráneas salientes. Entrante: `disposicion.asignatura` → `asignatura.id`.

## Calendario

Representa un calendario con año y semestre obligatorios e inicio y fin opcionales. El par año-semestre no es único: pueden existir varios calendarios con el mismo año y el mismo semestre. No declara claves foráneas.

Un calendario puede estar referenciado por varias comisiones. Cada comisión exige un calendario.

**Referencia técnica:** `calendario`. Sin claves foráneas salientes. Entrante: `comision.calendario` → `calendario.id`.

## Calificación

Representa una calificación de un alumno respecto de una disposición. El alumno y la disposición son obligatorios. El curso es opcional. No hay unicidad sobre esas columnas: un alumno puede tener varias calificaciones para la misma disposición o el mismo curso.

Una disposición puede tener varias calificaciones. Un curso puede tener varias calificaciones.

**Referencia técnica:** `calificacion`. FK: `calificacion.alumno` → `alumno.id` (NOT NULL); `calificacion.disposicion` → `disposicion.id` (NOT NULL); `calificacion.curso` → `curso.id` (NULL).

## Cargo

Representa un cargo. La descripción es obligatoria y única. No declara claves foráneas.

Un cargo puede estar referenciado por varias designaciones.

**Referencia técnica:** `cargo`. Sin claves foráneas salientes. Entrante: `designacion.cargo` → `cargo.id`.

## Centro educativo

Representa un centro educativo. El nombre es obligatorio. Puede no tener domicilio. Varios centros pueden referenciar el mismo domicilio.

Un centro puede estar referenciado por varias sedes. La referencia desde la sede es opcional.

**Referencia técnica:** `centro_educativo`. FK: `centro_educativo.domicilio` → `domicilio.id` (NULL).

## Comisión

Representa una comisión. Exige una sede, una modalidad y un calendario. La planificación es opcional. La división es obligatoria y no es clave foránea.

Puede indicar como máximo una comisión siguiente. Varias comisiones pueden apuntar a la misma siguiente. El esquema no impide ciclos en `comision_siguiente`.

Puede tener varios cursos y varios registros de `alumno_comision`. También puede aparecer varias veces en `comision_relacionada`, en la columna `comision` o en la columna `relacion`.

`comision.pfid` no tiene tabla destino declarada.

**Referencia técnica:** `comision`. FK: `comision.sede` → `sede.id` (NOT NULL); `comision.modalidad` → `modalidad.id` (NOT NULL); `comision.calendario` → `calendario.id` (NOT NULL); `comision.planificacion` → `planificacion.id` (NULL); `comision.comision_siguiente` → `comision.id` (NULL).

## Comisión relacionada

Representa una asociación dirigida entre dos comisiones. `comision` y `relacion` son obligatorias y las dos apuntan a `comision`. No hay unicidad del par ni una restricción que haga simétrico el vínculo. La misma pareja puede repetirse. Una comisión puede tener varios registros en cada columna.

**Referencia técnica:** `comision_relacionada`. FK: `comision_relacionada.comision` → `comision.id` (NOT NULL); `comision_relacionada.relacion` → `comision.id` (NOT NULL).

## Contralor

Representa un contralor de una planilla docente. La planilla es obligatoria. No hay unicidad sobre esa columna: una planilla puede tener varios contralores.

La planilla también tiene columnas `fecha_contralor` y `fecha_consejo`. Esta tabla repite esos nombres. El esquema no indica cuál de los dos conjuntos prevalece.

**Referencia técnica:** `contralor`. FK: `contralor.planilla_docente` → `planilla_docente.id` (NOT NULL).

## Curso

Representa un curso de una comisión. La comisión es obligatoria y la disposición es opcional. Las horas cátedra son obligatorias. No hay unicidad de comisión ni de disposición.

Una comisión puede tener varios cursos. Una disposición puede estar referenciada por varios cursos. Un curso puede tener varios horarios, varias tomas y varias calificaciones.

**Referencia técnica:** `curso`. FK: `curso.comision` → `comision.id` (NOT NULL); `curso.disposicion` → `disposicion.id` (NULL).

## Designación

Representa una designación que exige una persona, un cargo y una sede. No hay unicidad de esa combinación. Una persona, un cargo o una sede pueden tener varias designaciones.

`designacion.pfid` no tiene tabla destino declarada.

**Referencia técnica:** `designacion`. FK: `designacion.persona` → `persona.id` (NOT NULL); `designacion.cargo` → `cargo.id` (NOT NULL); `designacion.sede` → `sede.id` (NOT NULL).

## Detalle persona

Representa un detalle de una persona. La persona es obligatoria. El archivo es opcional. Una persona puede tener varios detalles. Un archivo puede estar referenciado por varios detalles.

**Referencia técnica:** `detalle_persona`. FK: `detalle_persona.persona` → `persona.id` (NOT NULL); `detalle_persona.archivo` → `file.id` (NULL).

## Día

Representa un día. El número y el nombre son obligatorios y cada uno es único. No declara claves foráneas.

Un día puede estar referenciado por varios horarios.

`distribucion_horaria.dia` no es una clave foránea hacia esta tabla. Es `int(11)`, mientras `dia.id` es `varchar(45)` y `dia.numero` es `smallint`. El esquema no establece esa relación.

**Referencia técnica:** `dia`. Sin claves foráneas salientes. Entrante declarada: `horario.dia` → `dia.id`.

## Disposición

Representa una disposición que exige una asignatura y una planificación, y registra horas cátedra. No hay unicidad del par: la misma asignatura y la misma planificación pueden repetirse.

Una asignatura puede tener varias disposiciones. Una planificación puede tener varias disposiciones. Una disposición puede estar referenciada por varios cursos, varias calificaciones, varias disposiciones pendientes y varias distribuciones horarias.

**Referencia técnica:** `disposicion`. FK: `disposicion.asignatura` → `asignatura.id` (NOT NULL); `disposicion.planificacion` → `planificacion.id` (NOT NULL).

## Disposición pendiente

Representa la asociación entre un alumno y una disposición. Las dos referencias son obligatorias. No hay unicidad del par. Un alumno puede tener varias disposiciones pendientes y una disposición puede estar pendiente para varios alumnos. `modo` no referencia otra tabla.

**Referencia técnica:** `disposicion_pendiente`. FK: `disposicion_pendiente.alumno` → `alumno.id` (NOT NULL); `disposicion_pendiente.disposicion` → `disposicion.id` (NOT NULL).

## Distribución horaria

Representa una cantidad de horas cátedra asociada de forma opcional a una disposición. Varias distribuciones pueden compartir una disposición y una distribución puede no tener disposición.

`distribucion_horaria.dia` es un entero obligatorio. El esquema no declara clave foránea hacia `dia` ni hacia otra tabla.

Un plan puede referenciar esta distribución mediante `plan.distribucion_horaria`. Esa referencia es opcional y no es única: varios planes pueden compartir la misma distribución y un plan puede no tenerla.

**Referencia técnica:** `distribucion_horaria`. FK: `distribucion_horaria.disposicion` → `disposicion.id` (NULL). Entrante: `plan.distribucion_horaria` → `distribucion_horaria.id` (NULL).

## Domicilio

Representa un domicilio. Calle, número y localidad son obligatorios. No declara claves foráneas.

Puede ser referenciado por varias personas, varios centros educativos y varias sedes. Cada una de esas tablas tiene una sola columna de domicilio, opcional y no única: cada uno de sus registros tiene como máximo un domicilio, y un mismo domicilio puede compartirse.

**Referencia técnica:** `domicilio`. Sin claves foráneas salientes. Entrantes: `persona.domicilio`, `centro_educativo.domicilio` y `sede.domicilio` → `domicilio.id` (NULL).

## File

Representa un archivo con nombre, tipo, contenido y tamaño obligatorios. No declara claves foráneas.

Puede estar referenciado por varios detalles de persona.

**Referencia técnica:** `file`. Sin claves foráneas salientes. Entrante declarada: `detalle_persona.archivo` → `file.id`.

## Horario

Representa el horario de un curso en un día, con hora de inicio y hora de fin obligatorias. El curso y el día son obligatorios. No hay unicidad del par. Un curso puede tener varios horarios y un día puede aparecer en varios horarios.

**Referencia técnica:** `horario`. FK: `horario.curso` → `curso.id` (NOT NULL); `horario.dia` → `dia.id` (NOT NULL).

## Modalidad

Representa una modalidad. El nombre es obligatorio y único. No declara claves foráneas.

Una modalidad puede estar referenciada por varias comisiones. Cada comisión exige una modalidad.

`modalidad.pfid` no tiene tabla destino declarada.

**Referencia técnica:** `modalidad`. Sin claves foráneas salientes. Entrante: `comision.modalidad` → `modalidad.id`.

## Persona

Representa a una persona. Nombres y número de documento son obligatorios. El número de documento es único.

Tiene como máximo un domicilio, y puede no tenerlo. Varias personas pueden compartir el mismo domicilio.

Puede tener como máximo un alumno. Puede tener varios detalles y varias designaciones. Puede aparecer en varias tomas como docente y en varias tomas como reemplazo.

**Referencia técnica:** `persona`. FK: `persona.domicilio` → `domicilio.id` (NULL).

## Plan

Representa un plan. La orientación es obligatoria. Puede no tener resolución y puede no tener distribución horaria. Esas dos referencias no son únicas: varios planes pueden compartir la misma resolución o la misma distribución horaria.

Puede tener varias planificaciones. Puede estar referenciado por varios alumnos; esa referencia es opcional en el alumno.

`plan.pfid` no tiene tabla destino declarada.

**Referencia técnica:** `plan`. FK: `plan.resolucion` → `resolucion.id` (NULL); `plan.distribucion_horaria` → `distribucion_horaria.id` (NULL). Entrantes: `planificacion.plan` → `plan.id`; `alumno.plan` → `plan.id`.

## Planificación

Representa la planificación de un plan en un año y un semestre. El plan, el año y el semestre son obligatorios. No hay unicidad de esa combinación: pueden existir varias planificaciones con el mismo plan, año y semestre.

Una planificación puede tener varias disposiciones. Puede estar referenciada por varias comisiones; esa referencia es opcional en la comisión.

`planificacion.pfid` no tiene tabla destino declarada.

**Referencia técnica:** `planificacion`. FK: `planificacion.plan` → `plan.id` (NOT NULL).

## Planilla docente

Representa una planilla docente. El número es obligatorio y el esquema no lo declara único. No declara claves foráneas.

Puede tener varios contralores y varias asignaciones. Puede estar referenciada por varias tomas; esa referencia es opcional en la toma. Las referencias desde `contralor` y desde `asignacion_planilla_docente` son obligatorias en esas tablas.

Guarda `fecha_contralor` y `fecha_consejo` además de las columnas homónimas de `contralor`. El esquema no relaciona ambos conjuntos.

**Referencia técnica:** `planilla_docente`. Sin claves foráneas salientes. Entrantes: `contralor.planilla_docente` → `planilla_docente.id`; `toma.planilla_docente` → `planilla_docente.id`; `asignacion_planilla_docente.planilla_docente` → `planilla_docente.id`.

## Resolución

Representa una resolución. El número es obligatorio y el esquema no lo declara único. El año y el tipo son opcionales. No declara claves foráneas.

Puede estar referenciada por varios alumnos mediante `alumno.resolucion_inscripcion` y por varios planes mediante `plan.resolucion`. Las dos referencias son opcionales en esas tablas.

**Referencia técnica:** `resolucion`. Sin claves foráneas salientes. Entrantes: `alumno.resolucion_inscripcion` → `resolucion.id` (NULL); `plan.resolucion` → `resolucion.id` (NULL).

## Sede

Representa una sede. El número y el nombre son obligatorios. El nombre es único.

Puede no tener domicilio, tipo de sede ni centro educativo. Esas columnas no son únicas: varias sedes pueden compartir el mismo domicilio, el mismo tipo o el mismo centro.

Puede indicar como máximo una sede en `organizacion`. Varias sedes pueden apuntar a la misma organización. El esquema no impide ciclos.

Puede tener varias comisiones y varias designaciones.

`sede.pfid` y `sede.pfid_organizacion` no tienen tabla destino declarada. `pfid_organizacion` es otra columna, distinta de la clave foránea `organizacion`.

**Referencia técnica:** `sede`. FK: `sede.domicilio` → `domicilio.id` (NULL); `sede.tipo_sede` → `tipo_sede.id` (NULL); `sede.centro_educativo` → `centro_educativo.id` (NULL); `sede.organizacion` → `sede.id` (NULL).

## Tipo de sede

Representa un tipo de sede. La descripción es obligatoria y única. No declara claves foráneas.

Puede estar referenciado por varias sedes. La referencia desde la sede es opcional.

**Referencia técnica:** `tipo_sede`. Sin claves foráneas salientes. Entrante: `sede.tipo_sede` → `tipo_sede.id`.

## Toma

Representa una toma de un curso. El curso y el tipo de movimiento son obligatorios. El docente, el reemplazo y la planilla docente son opcionales. Docente y reemplazo apuntan a `persona`. No hay unicidad de esas columnas.

Un curso puede tener varias tomas. Una persona puede aparecer en varias tomas como docente y en varias como reemplazo. El esquema no impide que, en un mismo registro, docente y reemplazo sean la misma persona.

Puede tener varias filas en `asignacion_planilla_docente`. Esa asociación es independiente de `toma.planilla_docente`.

**Referencia técnica:** `toma`. FK: `toma.curso` → `curso.id` (NOT NULL); `toma.docente` → `persona.id` (NULL); `toma.reemplazo` → `persona.id` (NULL); `toma.planilla_docente` → `planilla_docente.id` (NULL).

## Relaciones que el esquema no determina

Estas columnas sugieren otra entidad y no tienen `FOREIGN KEY`. El glosario no las trata como relaciones declaradas.

| Columna | Límite observado |
| --- | --- |
| `distribucion_horaria.dia` | Entero obligatorio. `dia.id` es `varchar(45)` y `dia.numero` es `smallint`. Sin FK. |
| `pfid` en `alumno_comision`, `comision`, `designacion`, `modalidad`, `plan`, `planificacion` y `sede`; `sede.pfid_organizacion` | Sin tabla destino en el esquema. `alumno_comision.pfid` es `int`; el resto de los `pfid` citados es `varchar(45)`. |

Tampoco queda determinada la equivalencia entre `toma.planilla_docente` y `asignacion_planilla_docente`, ni entre las fechas de contralor guardadas en `planilla_docente` y las guardadas en `contralor`.

## Resumen

| Concepto | Cantidad |
| --- | ---: |
| Entidades documentadas | 30 |
| Claves foráneas documentadas | 45 |
| Tablas documentadas sin clave foránea saliente | 10 |
| Grupos de columnas con nombre sugerido y sin FK | 2, listados arriba |

Tablas que vinculan entidades, sin unicidad declarada del par o de la combinación: `alumno_comision` (comisión anulable), `asignacion_planilla_docente`, `comision_relacionada`, `disposicion`, `disposicion_pendiente`, `horario`, `designacion` (persona, cargo y sede) y `calificacion` (alumno, disposición y curso opcional).
