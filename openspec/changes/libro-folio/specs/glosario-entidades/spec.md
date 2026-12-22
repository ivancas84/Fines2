# Spec Delta

## MODIFIED Requirements

### Requirement: Cobertura de entidades

El glosario MUST contener una entrada por cada tabla de `doc/fines.sql` excepto `telefono` y `email`, ordenadas por el nombre de tabla.

#### Scenario: Las 30 tablas documentadas tienen entrada

- **WHEN** se compara el glosario con las sentencias `CREATE TABLE` de `doc/fines.sql`
- **THEN** existe una entrada, y solo una, para cada una de estas tablas, en este orden: `alumno`, `alumno_comision`, `asignacion_planilla_docente`, `asignatura`, `calendario`, `calificacion`, `cargo`, `centro_educativo`, `comision`, `comision_relacionada`, `configuracion_libro_folio`, `contralor`, `curso`, `designacion`, `detalle_persona`, `dia`, `disposicion`, `disposicion_pendiente`, `distribucion_horaria`, `domicilio`, `file`, `horario`, `modalidad`, `persona`, `plan`, `planificacion`, `planilla_docente`, `resolucion`, `sede`, `tipo_sede`, `toma`

#### Scenario: Teléfono y email quedan fuera del glosario

- **WHEN** se lee el glosario
- **THEN** no hay entrada de `telefono` ni de `email`, y el texto no describe relaciones con esas tablas

### Requirement: Resumen verificable

El glosario MUST incluir un resumen con la cantidad de entidades documentadas y la cantidad de claves foráneas identificadas.

#### Scenario: El resumen coincide con el alcance confirmado

- **WHEN** se lee el resumen del glosario
- **THEN** informa 31 entidades documentadas, mantiene la cantidad de claves foráneas que el glosario ya informa y remite a `distribucion_horaria.dia` y a los `pfid` como relaciones no determinables
