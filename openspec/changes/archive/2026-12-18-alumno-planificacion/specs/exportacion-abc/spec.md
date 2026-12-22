# Spec Delta

## MODIFIED Requirements

### Requirement: Año y semestre de ingreso
`anio_ingreso` MUST ser 1, 2 o 3, o `null`. `semestre_ingreso` MUST ser 1, 2 o `null`. Los dos MUST salir de `planificacion.anio` y `planificacion.semestre` de `alumno.planificacion_ingreso`. Si esa planificación existe, `origen_anio_ingreso` MUST ser `ficha`. Si no existe, los tres MUST ser `null`. Un semestre de planificación distinto de 1 o 2 MUST exportarse como `null` junto con el año y el origen. El JSON MUST NOT incluir un objeto raíz `equivalencias`.

#### Scenario: Año de ficha sin semestre
- **WHEN** la planificación del alumno es año 3 y semestre 1, y la comisión más antigua es del tramo 1/2
- **THEN** `anio_ingreso` es 3, `semestre_ingreso` es 1 y `origen_anio_ingreso` es `ficha`

#### Scenario: Planificación de tercer año
- **WHEN** la planificación del alumno es año 3 y semestre 1
- **THEN** `anio_ingreso` es 3, `semestre_ingreso` es 1 y `origen_anio_ingreso` es `ficha`

#### Scenario: Sin planificación
- **WHEN** `alumno.planificacion_ingreso` es nulo
- **THEN** `anio_ingreso`, `semestre_ingreso` y `origen_anio_ingreso` son `null`

#### Scenario: Sin objeto de equivalencias
- **WHEN** se exporta cualquier alumno
- **THEN** el JSON no tiene la clave `equivalencias`

## REMOVED Requirements

### Requirement: Ingreso derivado de la primera comisión
**Reason**: El año y el semestre dejan de deducirse al exportar. Quedan guardados en la planificación del alumno. La migración, no la exportación, resuelve los tramos incompletos.
**Migration**: Leer `anio_ingreso` y `semestre_ingreso` desde la planificación vinculada. Si el alumno no tiene planificación, exportar los tres campos en `null`.
