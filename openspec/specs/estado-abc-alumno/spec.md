# estado-abc-alumno Specification

## Purpose
Registra en el alumno el estado de procesamiento de su título en el ABC y lo muestra en la ficha y en la nómina de cada comisión.

## Requirements

### Requirement: Combobox en la ficha
La sección Alumno de `/personas/{id}/alumno` MUST mostrar un combobox con el nombre visible «Estado ABC». MUST listar solo `SIN PROCESAR`, `PROCESADO`, `PROCESAR NUEVAMENTE` y `REVISAR`. Al abrir la ficha MUST quedar elegido el valor guardado.

#### Scenario: Ficha con estado guardado
- **WHEN** un usuario abre la ficha de un alumno cuyo estado es `REVISAR`
- **THEN** el combobox «Estado ABC» muestra `REVISAR` y ofrece los cuatro valores

### Requirement: Valor por defecto
Todo alumno que no tenga otro valor guardado MUST tener `SIN PROCESAR`. Eso incluye a los alumnos ya existentes al agregar el campo y a un alumno nuevo al que no se le elige estado.

#### Scenario: Alumno existente sin estado previo
- **WHEN** se agrega el campo y el alumno no tenía estado ABC
- **THEN** su ficha muestra `SIN PROCESAR`

#### Scenario: Alta sin elegir estado
- **WHEN** se crea un alumno sin enviar un estado ABC
- **THEN** el valor guardado es `SIN PROCESAR`

### Requirement: Guardado junto con el alumno
«Guardar alumno» MUST persistir el estado elegido junto con los demás datos del alumno. MUST NOT crear ni exigir un campo de notas distinto de Observaciones. Un valor que no sea uno de los cuatro MUST NOT guardarse y el valor anterior MUST permanecer. Quien no tiene permiso de edición MUST NOT cambiar el estado.

#### Scenario: Guardar PROCESADO
- **WHEN** un usuario con permiso de edición elige `PROCESADO` y guarda el alumno
- **THEN** al volver a abrir la ficha el combobox muestra `PROCESADO` y Observaciones queda como estaba

#### Scenario: Valor no permitido
- **WHEN** el guardado recibe un estado que no está en la lista
- **THEN** el estado guardado no cambia y se informa el error

#### Scenario: Usuario sin edición
- **WHEN** un usuario sin permiso de edición intenta guardar otro estado
- **THEN** el estado guardado no cambia

### Requirement: Columna en Ver alumnos
La pantalla «Ver alumnos» de una comisión (`/comisiones/{id}/alumnos`) MUST mostrar una columna «Estado ABC» con el estado de cada alumno de esa comisión. La columna «Estado» que ya existe MUST seguir mostrando el estado de la inscripción en la comisión. La lista de personas que están solo en ProgramaFines MUST NOT mostrar «Estado ABC».

#### Scenario: Nómina local
- **WHEN** se abre «Ver alumnos» y un alumno de la comisión tiene `PROCESAR NUEVAMENTE`
- **THEN** su fila muestra `PROCESAR NUEVAMENTE` en «Estado ABC» y la columna «Estado» sigue indicando si está activo o su estado en la comisión

#### Scenario: Solo en ProgramaFines
- **WHEN** la comparación lista una persona que no está en la base local
- **THEN** esa fila no tiene «Estado ABC»

### Requirement: Filtro por estado
«Ver alumnos» MUST ofrecer un filtro por «Estado ABC» con «Todos» y los cuatro valores. «Todos» MUST ser el valor inicial y MUST mostrar todas las filas locales. Elegir un estado MUST dejar visibles solo las filas locales con ese estado. MUST poder elegirse `SIN PROCESAR` y `PROCESAR NUEVAMENTE`.

#### Scenario: Filtro inicial
- **WHEN** se abre «Ver alumnos» sin elegir filtro
- **THEN** se ven los alumnos de la comisión sea cual sea su estado ABC

#### Scenario: Solo sin procesar
- **WHEN** el filtro es `SIN PROCESAR` y la comisión tiene alumnos en `SIN PROCESAR` y en `PROCESADO`
- **THEN** se ven los de `SIN PROCESAR` y no los de `PROCESADO`

### Requirement: Fuera de la exportación ABC
El JSON de «Exportar para ABC» MUST NOT incluir el estado ABC.

#### Scenario: Exportar un alumno procesado
- **WHEN** el alumno tiene estado `PROCESADO` y se exporta para ABC
- **THEN** el JSON no contiene ese estado
