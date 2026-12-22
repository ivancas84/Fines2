# Spec Delta

## Purpose

Permite cargar el último libro y folio ya usados y asignar el siguiente par a un alumno, sin pisar una numeración existente y sin repetir el mismo par.

## ADDED Requirements

### Requirement: Pantalla del último número
Un usuario con permiso de edición MUST poder abrir, desde Herramientas, una pantalla que muestre el último libro y el último folio. Guardar MUST crear la única fila si no existe y MUST actualizarla si ya existe. Libro MUST ser un entero mayor o igual que 1 y folio MUST estar entre 1 y 200. Un valor fuera de ese rango MUST rechazarse sin escribir. Quien no tenga permiso de edición MUST NOT guardar.

#### Scenario: Primera carga
- **WHEN** no hay fila de configuración y un editor guarda libro 8 y folio 48
- **THEN** queda una sola fila con ese par y la pantalla lo vuelve a mostrar

#### Scenario: Corrección
- **WHEN** la fila ya tiene 8 / 48 y un editor guarda 8 / 50
- **THEN** la misma fila pasa a 8 / 50 y no aparece una segunda fila

#### Scenario: Folio fuera de rango
- **WHEN** un editor intenta guardar folio 0 o folio 201
- **THEN** la configuración no cambia y la pantalla informa que el folio debe estar entre 1 y 200

#### Scenario: Usuario sin permiso de edición
- **WHEN** un usuario autenticado sin permiso de edición abre la pantalla o envía el guardado
- **THEN** el sistema no graba el contador

### Requirement: Botón en la ficha
La ficha `/personas/{id}/alumno` MUST mostrar el botón «Asignar Libro y Folio» junto a los campos libro y folio cuando la persona ya tiene alumno y el usuario puede editar. El botón MUST enviar `POST /personas/{id}/alumno/asignar-libro-folio` con la protección CSRF de los demás formularios. MUST NOT enviar el resto de los campos de la ficha. Sin alumno, o sin permiso de edición, el botón MUST NOT mostrarse.

#### Scenario: Ficha con alumno
- **WHEN** un editor abre la ficha de una persona que ya tiene alumno
- **THEN** ve el botón junto a libro y folio

#### Scenario: Persona sin alumno
- **WHEN** un editor abre la ficha de una persona sin alumno
- **THEN** el botón no se muestra

### Requirement: No pisar un par cargado
Si libro y folio, recortados, tienen texto, la asignación MUST devolver esos valores, MUST NOT cambiarlos y MUST NOT avanzar el contador. Esto vale también cuando el texto no es numérico.

#### Scenario: Par numérico ya cargado
- **WHEN** el alumno tiene libro 5 y folio 15 y se pide asignar
- **THEN** sigue en 5 / 15, el contador no cambia y no se crea otro número

#### Scenario: Texto no numérico
- **WHEN** el alumno tiene libro «A» y folio «3» y se pide asignar
- **THEN** esos textos siguen igual y el contador no cambia

### Requirement: Campo incompleto
Si solo uno de los dos campos tiene texto, la asignación MUST rechazarse. MUST NOT completar el campo vacío ni borrar el que tiene valor. El contador MUST NOT cambiar.

#### Scenario: Solo libro
- **WHEN** el alumno tiene libro 4 y folio vacío y se pide asignar
- **THEN** los dos campos siguen como estaban, el contador no cambia y se informa que la asignación está incompleta

### Requirement: Siguiente número
Con los dos campos vacíos y con fila de configuración, el sistema MUST asignar el par que sigue al mayor entre el contador y los pares numéricos válidos de `alumno`. Un par válido tiene libro y folio enteros, libro desde 1 y folio de 1 a 200. El orden MUST ser libro y después folio. Con folio menor que 200 se suma uno; con folio 200, el libro suma uno y el folio vuelve a 1. El valor guardado MUST ser el entero en texto, sin ceros. `alumno.libro_folio` MUST NOT participar.

#### Scenario: Folio intermedio
- **WHEN** el mayor par válido es 1 / 1 y el alumno no tiene libro ni folio
- **THEN** el alumno queda en 1 / 2 y el contador queda en 1 / 2

#### Scenario: Último folio del libro
- **WHEN** el mayor par válido es 1 / 200
- **THEN** el alumno queda en 2 / 1 y el contador queda en 2 / 1

#### Scenario: El alumno supera al contador
- **WHEN** el contador está en 1 / 1 y otro alumno ya tiene 8 / 48
- **THEN** la asignación nueva queda en 8 / 49 y el contador queda en 8 / 49

#### Scenario: El contador supera a los alumnos
- **WHEN** el mayor par de alumnos es 8 / 48 y el contador está en 9 / 10
- **THEN** la asignación nueva queda en 9 / 11 y el contador queda en 9 / 11

### Requirement: Asignación segura
La asignación MUST hacerse en una transacción que bloquee la fila de configuración. Dos asignaciones simultáneas MUST NOT recibir el mismo par. Antes de guardar, el par calculado MUST NOT estar ya usado por otro alumno, comparando los enteros. Si ya está usado, si no hay fila de configuración, o si no existe el alumno, la operación MUST revertirse, MUST NOT modificar datos y MUST informar el motivo.

#### Scenario: Par ya usado
- **WHEN** el siguiente número calculado ya está en otro alumno
- **THEN** no se escribe el alumno ni el contador y se informa que ese par ya está asignado

#### Scenario: Sin configuración
- **WHEN** no existe la fila de configuración y el alumno no tiene libro ni folio
- **THEN** el alumno sigue vacío y se informa que falta cargar el último libro y folio

#### Scenario: Dos pedidos a la vez
- **WHEN** dos editores piden un número al mismo tiempo para dos alumnos sin libro ni folio
- **THEN** cada alumno recibe un par distinto y el contador queda en el par más alto de los dos
