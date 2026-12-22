# Spec Delta

## MODIFIED Requirements

### Requirement: Fidelidad a las claves foráneas

El glosario MUST documentar las claves foráneas de `doc/fines.sql` que no salen de `telefono` ni de `email`, incluidas las dos de `plan`, y MUST NOT presentar otra relación como declarada.

#### Scenario: Las 45 claves foráneas documentadas están presentes

- **WHEN** se contrastan las relaciones declaradas del glosario con el esquema actualizado
- **THEN** el glosario menciona exactamente estas 46 referencias y ninguna otra como clave foránea: `alumno.persona` → `persona.id`; `alumno.plan` → `plan.id`; `alumno.resolucion_inscripcion` → `resolucion.id`; `alumno_comision.comision` → `comision.id`; `alumno_comision.alumno` → `alumno.id`; `asignacion_planilla_docente.planilla_docente` → `planilla_docente.id`; `asignacion_planilla_docente.toma` → `toma.id`; `calificacion.alumno` → `alumno.id`; `calificacion.curso` → `curso.id`; `calificacion.disposicion` → `disposicion.id`; `centro_educativo.domicilio` → `domicilio.id`; `comision.calendario` → `calendario.id`; `comision.comision_siguiente` → `comision.id`; `comision.modalidad` → `modalidad.id`; `comision.planificacion` → `planificacion.id`; `comision.sede` → `sede.id`; `comision_relacionada.comision` → `comision.id`; `comision_relacionada.relacion` → `comision.id`; `contralor.planilla_docente` → `planilla_docente.id`; `curso.comision` → `comision.id`; `curso.disposicion` → `disposicion.id`; `designacion.cargo` → `cargo.id`; `designacion.persona` → `persona.id`; `designacion.sede` → `sede.id`; `detalle_persona.persona` → `persona.id`; `detalle_persona.archivo` → `file.id`; `disposicion.asignatura` → `asignatura.id`; `disposicion.planificacion` → `planificacion.id`; `disposicion_pendiente.alumno` → `alumno.id`; `disposicion_pendiente.disposicion` → `disposicion.id`; `distribucion_horaria.disposicion` → `disposicion.id`; `horario.curso` → `curso.id`; `horario.dia` → `dia.id`; `persona.domicilio` → `domicilio.id`; `plan.resolucion` → `resolucion.id`; `plan.distribucion_horaria` → `distribucion_horaria.id`; `planificacion.plan` → `plan.id`; `planificacion.planificacion_siguiente` → `planificacion.id`; `sede.centro_educativo` → `centro_educativo.id`; `sede.domicilio` → `domicilio.id`; `sede.organizacion` → `sede.id`; `sede.tipo_sede` → `tipo_sede.id`; `toma.curso` → `curso.id`; `toma.docente` → `persona.id`; `toma.reemplazo` → `persona.id`; `toma.planilla_docente` → `planilla_docente.id`

### Requirement: Cardinalidad según el esquema

Para cada clave foránea, el glosario MUST indicar si la columna es obligatoria u opcional y si la unicidad limita a un registro relacionado.

#### Scenario: Alumno y persona son uno a uno del lado alumno

- **WHEN** se lee la relación entre `alumno` y `persona`
- **THEN** el texto dice que cada alumno referencia una persona obligatoria, que `alumno.persona` es única y que una persona tiene como máximo un alumno

#### Scenario: La ausencia de unicidad permite varios registros

- **WHEN** una clave foránea no tiene restricción `UNIQUE` sobre esa columna o sobre el par de columnas
- **THEN** el glosario dice que la entidad referenciada puede tener varios registros en la tabla que la apunta, y no afirma que el par sea irrepetible

#### Scenario: Comisión de alumno comisión es opcional

- **WHEN** se lee la entrada de `alumno_comision`
- **THEN** el texto dice que `alumno` es obligatorio y que `comision` puede ser nula, y no trata esa tabla como una asociación que siempre une ambas entidades

#### Scenario: Las claves de plan son opcionales

- **WHEN** se lee la entrada de `plan`
- **THEN** el texto dice que `resolucion` y `distribucion_horaria` pueden ser nulas, que no son únicas y que varios planes pueden compartir la misma resolución o la misma distribución horaria

#### Scenario: La planificación siguiente es opcional y única

- **WHEN** se lee la entrada de `planificacion`
- **THEN** el texto dice que `planificacion_siguiente` puede ser nula, que apunta a otra planificación y que como máximo una planificación nombra a cada destino

### Requirement: Asociaciones y auto-referencias

El glosario MUST identificar las tablas que vinculan dos entidades y MUST describir las claves foráneas hacia la misma tabla como relaciones distintas cuando usan columnas distintas.

#### Scenario: Comisión relacionada une dos comisiones

- **WHEN** se lee la entrada de `comision_relacionada`
- **THEN** el texto explica que cada registro apunta a dos comisiones, mediante `comision` y `relacion`, y que el esquema no declara unicidad del par ni simetría entre ambas columnas

#### Scenario: Toma y planilla docente tienen dos caminos

- **WHEN** se leen las entradas de `toma` y de `asignacion_planilla_docente`
- **THEN** el glosario conserva las dos relaciones declaradas: `toma.planilla_docente` opcional y el par obligatorio de `asignacion_planilla_docente`, sin afirmar que representen el mismo vínculo

#### Scenario: Auto-referencias de comisión y sede

- **WHEN** se leen las entradas de `comision` y de `sede`
- **THEN** el texto distingue `comision.comision_siguiente`, el par `comision_relacionada`, y `sede.organizacion` como relaciones declaradas hacia la misma entidad, cada una con su columna y su nulabilidad

#### Scenario: Auto-referencia de planificación

- **WHEN** se lee la entrada de `planificacion`
- **THEN** el texto distingue `planificacion.planificacion_siguiente` de `planificacion.plan`, indica que la primera es opcional, que el año y el semestre siguen identificando el período, y que `inicial` es 1 cuando ninguna otra planificación la nombra como siguiente

### Requirement: Resumen verificable

El glosario MUST incluir un resumen con la cantidad de entidades documentadas y la cantidad de claves foráneas identificadas.

#### Scenario: El resumen coincide con el alcance confirmado

- **WHEN** se lee el resumen del glosario
- **THEN** informa 30 entidades y 46 claves foráneas documentadas, y remite a `distribucion_horaria.dia` y a los `pfid` como relaciones no determinables
