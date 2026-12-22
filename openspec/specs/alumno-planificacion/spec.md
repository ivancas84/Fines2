# alumno-planificacion Specification

## Purpose
El alumno queda asociado a una planificación, que ya reúne el plan, el año y el semestre. Los tres campos anteriores permanecen en la base y la aplicación no los usa.

## Requirements

### Requirement: Una planificación en el alumno
`alumno` MUST guardar `planificacion_ingreso`, opcional, como clave foránea a `planificacion.id`, con un índice que la respalde. `plan`, `anio_ingreso`, `semestre_ingreso` y `alumno_plan_FK` MUST permanecer. La aplicación MUST NOT leer ni escribir esos tres campos.

#### Scenario: Alumno con planificación
- **WHEN** el alumno queda asociado a una planificación existente
- **THEN** `alumno.planificacion_ingreso` es el id de esa fila y la base rechaza un id que no existe

#### Scenario: Alumno sin planificación
- **WHEN** el alumno no tiene planificación
- **THEN** `alumno.planificacion_ingreso` es nulo y la fila sigue existiendo

### Requirement: Selector en la edición del alumno
El alta de una persona marcada como alumno y la sección Alumno de la ficha MUST reemplazar Plan, Año ing y Sem ing por un solo selector de planificación. La opción vacía MUST estar permitida. Guardar MUST persistir el id elegido y MUST NOT escribir `plan`, `anio_ingreso` ni `semestre_ingreso`. Un id inexistente MUST NOT guardarse y el valor anterior de `planificacion_ingreso` MUST permanecer.

#### Scenario: Elegir una planificación
- **WHEN** quien edita elige una planificación y guarda
- **THEN** la ficha vuelve a mostrar esa planificación y ya no ofrece Año ing ni Sem ing

#### Scenario: Dejarla vacía
- **WHEN** quien edita deja el selector en «Seleccione...» y guarda
- **THEN** `alumno.planificacion_ingreso` queda nulo

### Requirement: Búsqueda por plan, año y semestre
Si el plan está presente, la migración MUST buscar una planificación de ese plan, con el año y el semestre del alumno. Un año o semestre incompleto MUST contarse como `1` solo en esa búsqueda. Incompleto es nulo, vacío, solo espacios o `0`. Un valor presente distinto MUST NOT pasar a `1`. Si no hay una sola fila, MUST NOT asignar planificación.

#### Scenario: Año vacío con plan único
- **WHEN** el plan está cargado, el año está vacío, el semestre es 2 y existe una sola planificación de ese plan para año 1 y semestre 2
- **THEN** `alumno.planificacion_ingreso` apunta a esa fila

#### Scenario: Tramo repetido
- **WHEN** dos planificaciones tienen el mismo plan, año y semestre que le corresponden al alumno
- **THEN** `alumno.planificacion_ingreso` sigue nulo y los tres campos anteriores siguen guardados

### Requirement: Plan vacío y comisión más reciente
Si el plan está incompleto, la migración MUST usar `comision.planificacion` del mayor `calendario.anio` y, en ese año, del mayor `calendario.semestre`. MUST NOT armar el tramo con el año ni con el semestre del alumno. Si ese grupo tiene más de una planificación distinta, o ninguna, MUST NOT asignar otra. Un plan con texto, aunque no exista en `plan`, MUST NOT entrar por esta vía.

#### Scenario: Una comisión reciente
- **WHEN** el plan está vacío y una sola planificación aparece en el calendario más reciente del alumno
- **THEN** `alumno.planificacion_ingreso` es esa planificación, aunque el año de ingreso diga otra cosa

#### Scenario: Dos planificaciones en el mismo calendario
- **WHEN** el plan está vacío y el calendario más reciente tiene dos `comision.planificacion` distintas
- **THEN** no se asigna planificación y los tres campos anteriores siguen guardados

### Requirement: Los campos viejos permanecen
`plan`, `anio_ingreso`, `semestre_ingreso` y `alumno_plan_FK` MUST permanecer. El script MUST NOT eliminarlos, haya o no una planificación resuelta. Un alumno sin asignación MUST quedar con `planificacion_ingreso` nula. La aplicación MUST NOT usar esos tres campos para mostrar ni para guardar el ingreso.

#### Scenario: Sin planificación única
- **WHEN** queda al menos un alumno con plan cargado y sin una planificación única
- **THEN** los tres campos siguen en la tabla y `alumno.planificacion_ingreso` de ese alumno queda nulo

#### Scenario: Alta vacía
- **WHEN** el alumno no tiene plan, ni año, ni semestre, ni una comisión con planificación
- **THEN** `alumno.planificacion_ingreso` queda nulo y los tres campos siguen en la tabla
