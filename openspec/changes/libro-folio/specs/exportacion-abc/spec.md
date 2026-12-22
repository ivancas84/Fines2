# Spec Delta

## ADDED Requirements

### Requirement: Libro y folio en el JSON
El objeto `alumno` MUST incluir `libro` y `folio`. Cada uno MUST ser el texto guardado, recortado, o `""` si el campo es nulo o está vacío. La exportación MUST NOT asignar un número ni cambiar las demás claves del JSON.

#### Scenario: Par cargado
- **WHEN** el alumno tiene libro `8` y folio `48`
- **THEN** `alumno.libro` es `8` y `alumno.folio` es `48`

#### Scenario: Sin numeración
- **WHEN** libro y folio son nulos
- **THEN** las dos claves son `""` y el alumno sigue sin numeración

#### Scenario: Un solo campo
- **WHEN** libro es `4` y folio es nulo
- **THEN** `alumno.libro` es `4`, `alumno.folio` es `""` y la exportación no completa el folio
