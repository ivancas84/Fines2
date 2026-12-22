# glosario-entidades Specification

## Purpose
Define el glosario de entidades y relaciones del esquema Fines, e incorpora en ese esquema las claves foráneas confirmadas de `plan` hacia `resolucion` y `distribucion_horaria`.

## Requirements

### Requirement: Cobertura de entidades

El glosario MUST contener una entrada por cada tabla de `doc/fines.sql` excepto `telefono` y `email`, ordenadas por el nombre de tabla.

#### Scenario: Las 30 tablas documentadas tienen entrada

- **WHEN** se compara el glosario con las sentencias `CREATE TABLE` de `doc/fines.sql`
- **THEN** existe una entrada, y solo una, para cada una de estas tablas, en este orden: `alumno`, `alumno_comision`, `asignacion_planilla_docente`, `asignatura`, `calendario`, `calificacion`, `cargo`, `centro_educativo`, `comision`, `comision_relacionada`, `contralor`, `curso`, `designacion`, `detalle_persona`, `dia`, `disposicion`, `disposicion_pendiente`, `distribucion_horaria`, `domicilio`, `file`, `horario`, `modalidad`, `persona`, `plan`, `planificacion`, `planilla_docente`, `resolucion`, `sede`, `tipo_sede`, `toma`

#### Scenario: Teléfono y email quedan fuera del glosario

- **WHEN** se lee el glosario
- **THEN** no hay entrada de `telefono` ni de `email`, y el texto no describe relaciones con esas tablas

### Requirement: Formato homogéneo de cada entrada

Cada entrada MUST incluir descripción, relaciones en lenguaje natural y una referencia técnica con el nombre exacto de la tabla.

#### Scenario: Una entrada se entiende sin leer el SQL

- **WHEN** se lee una entrada del glosario
- **THEN** la entrada indica qué representa la tabla cuando el esquema lo permite, describe sus relaciones con cardinalidad cuando puede determinarse, y cierra con la referencia técnica de la tabla y de las columnas de sus claves foráneas

#### Scenario: Tabla sin claves foráneas salientes

- **WHEN** la entrada corresponde a una tabla sin `FOREIGN KEY` saliente
- **THEN** la referencia técnica lo indica y la entrada igual describe las relaciones entrantes que otras tablas declaran hacia ella

### Requirement: Fidelidad a las claves foráneas

El glosario MUST documentar las claves foráneas de `doc/fines.sql` que no salen de `telefono` ni de `email`, incluidas las dos de `plan`, y MUST NOT presentar otra relación como declarada.

#### Scenario: Las 45 claves foráneas documentadas están presentes

- **WHEN** se contrastan las relaciones declaradas del glosario con el esquema actualizado
- **THEN** el glosario menciona exactamente estas 46 referencias y ninguna otra como clave foránea: `alumno.persona` → `persona.id`; `alumno.plan` → `plan.id`; `alumno.planificacion_ingreso` → `planificacion.id`; `alumno.resolucion_inscripcion` → `resolucion.id`; `alumno_comision.comision` → `comision.id`; `alumno_comision.alumno` → `alumno.id`; `asignacion_planilla_docente.planilla_docente` → `planilla_docente.id`; `asignacion_planilla_docente.toma` → `toma.id`; `calificacion.alumno` → `alumno.id`; `calificacion.curso` → `curso.id`; `calificacion.disposicion` → `disposicion.id`; `centro_educativo.domicilio` → `domicilio.id`; `comision.calendario` → `calendario.id`; `comision.comision_siguiente` → `comision.id`; `comision.modalidad` → `modalidad.id`; `comision.planificacion` → `planificacion.id`; `comision.sede` → `sede.id`; `comision_relacionada.comision` → `comision.id`; `comision_relacionada.relacion` → `comision.id`; `contralor.planilla_docente` → `planilla_docente.id`; `curso.comision` → `comision.id`; `curso.disposicion` → `disposicion.id`; `designacion.cargo` → `cargo.id`; `designacion.persona` → `persona.id`; `designacion.sede` → `sede.id`; `detalle_persona.persona` → `persona.id`; `detalle_persona.archivo` → `file.id`; `disposicion.asignatura` → `asignatura.id`; `disposicion.planificacion` → `planificacion.id`; `disposicion_pendiente.alumno` → `alumno.id`; `disposicion_pendiente.disposicion` → `disposicion.id`; `distribucion_horaria.disposicion` → `disposicion.id`; `horario.curso` → `curso.id`; `horario.dia` → `dia.id`; `persona.domicilio` → `domicilio.id`; `plan.resolucion` → `resolucion.id`; `plan.distribucion_horaria` → `distribucion_horaria.id`; `planificacion.plan` → `plan.id`; `sede.centro_educativo` → `centro_educativo.id`; `sede.domicilio` → `domicilio.id`; `sede.organizacion` → `sede.id`; `sede.tipo_sede` → `tipo_sede.id`; `toma.curso` → `curso.id`; `toma.docente` → `persona.id`; `toma.reemplazo` → `persona.id`; `toma.planilla_docente` → `planilla_docente.id`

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

### Requirement: Relaciones no declaradas

El glosario MUST señalar `distribucion_horaria.dia` y las columnas `pfid` como vínculos no declarados, y MUST NOT documentar `toma.archivo`.

#### Scenario: Día de distribución horaria sigue sin clave foránea

- **WHEN** se lee la entrada de `distribucion_horaria` o la de `dia`
- **THEN** el texto dice que `distribucion_horaria.dia` no tiene clave foránea y que su tipo no coincide con `dia.id`

#### Scenario: Identificadores pfid sin destino

- **WHEN** se documentan las columnas `pfid` o `pfid_organizacion`
- **THEN** el glosario dice que el esquema no declara una tabla destino para esas columnas

#### Scenario: Toma archivo no se documenta

- **WHEN** se lee la entrada de `toma` o la de `file`
- **THEN** el texto no menciona `toma.archivo`

### Requirement: Límite de interpretación

El glosario MUST NOT atribuir un significado funcional que no pueda deducirse del nombre de la tabla, de sus columnas o de sus restricciones.

#### Scenario: Catálogos sin relaciones salientes

- **WHEN** se lee la entrada de `asignatura`, `calendario`, `cargo`, `dia`, `domicilio`, `file`, `modalidad`, `planilla_docente`, `resolucion` o `tipo_sede`
- **THEN** la descripción se mantiene en lo que muestran las columnas y las relaciones entrantes, y no agrega reglas de negocio ausentes en el esquema

### Requirement: Resumen verificable

El glosario MUST incluir un resumen con la cantidad de entidades documentadas y la cantidad de claves foráneas identificadas.

#### Scenario: El resumen coincide con el alcance confirmado

- **WHEN** se lee el resumen del glosario
- **THEN** informa 30 entidades y 45 claves foráneas documentadas, y remite a `distribucion_horaria.dia` y a los `pfid` como relaciones no determinables

### Requirement: Dos claves foráneas de plan

El cambio MUST agregar en `doc/fines.sql` y en `fines-standalone/database/2026-11-23_plan_fk_resolucion_distribucion_horaria.sql` las restricciones `plan.resolucion` → `resolucion.id` y `plan.distribucion_horaria` → `distribucion_horaria.id`, sin otra modificación de esquema.

#### Scenario: El volcado y la migración declaran las mismas restricciones

- **WHEN** se revisan `doc/fines.sql` y el script de migración
- **THEN** ambos definen esas dos claves foráneas sobre las columnas anulables existentes, con índices, y no agregan, eliminan ni modifican otras tablas, columnas o restricciones

#### Scenario: Valores huérfanos impiden la migración

- **WHEN** `plan.resolucion` o `plan.distribucion_horaria` contiene un valor no nulo ausente en la tabla referenciada
- **THEN** la migración no se da por aplicada y el valor huérfano queda identificado
