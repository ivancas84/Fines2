# persona-provincia-nacimiento Specification

## Purpose
Permite ver y guardar la provincia de nacimiento de una persona en los formularios que ya editan sus datos.

## Requirements

### Requirement: Campo en los formularios de persona
El alta de persona, la ficha del alumno y la ficha del docente MUST mostrar «Provincia de nacimiento» junto a «Lugar nacimiento». El valor MUST ser el texto guardado. Quien no puede editar MUST ver el campo deshabilitado.

#### Scenario: Alta con provincia
- **WHEN** alguien con permiso crea una persona con provincia `Buenos Aires`
- **THEN** `persona.provincia_nacimiento` queda `Buenos Aires`

#### Scenario: Ficha de alumno
- **WHEN** se abre la ficha de un alumno cuya provincia es `Buenos Aires`
- **THEN** el campo muestra `Buenos Aires`

#### Scenario: Ficha de docente
- **WHEN** se abre la ficha de un docente cuya provincia es `Córdoba`
- **THEN** el campo muestra `Córdoba`

### Requirement: Provincia por defecto
Si no hay provincia guardada, el alta, la ficha del alumno y la ficha del docente MUST mostrar `Buenos Aires`. Un texto ya guardado MUST mostrarse tal cual.

#### Scenario: Alta sin provincia
- **WHEN** se abre el alta
- **THEN** el campo muestra `Buenos Aires`

#### Scenario: Ficha sin provincia
- **WHEN** se abre la ficha de un alumno cuya provincia es nula
- **THEN** el campo muestra `Buenos Aires`

### Requirement: Texto vacío
Un valor vacío o de solo espacios MUST guardarse como `NULL`. El texto MUST guardarse recortado. MUST NOT recortarse a una lista de provincias.

#### Scenario: Borrar la provincia
- **WHEN** se guarda el campo vacío
- **THEN** `persona.provincia_nacimiento` queda `NULL`

#### Scenario: Espacios
- **WHEN** se guarda `  Buenos Aires  `
- **THEN** el valor guardado es `Buenos Aires`
