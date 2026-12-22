# exportacion-abc Specification

## Purpose
Permite copiar, desde la ficha de un alumno, el JSON versión 1 con sus datos y materias aprobadas para pegarlo en la extensión del ABC, sin modificar la base y sin descargar un archivo.

## Requirements

### Requirement: Botón en la ficha del alumno
Un usuario autenticado que abre la ficha de una persona con alumno DEBE ver el botón «Exportar para ABC». El botón MUST NOT aparecer si la persona no tiene alumno. Ver la ficha MUST bastar; el permiso de edición MUST NOT ser necesario.

#### Scenario: Ficha con alumno
- **WHEN** un usuario autenticado abre `/personas/{id}/alumno` y esa persona tiene alumno
- **THEN** la página muestra el botón «Exportar para ABC»

#### Scenario: Persona sin alumno
- **WHEN** un usuario autenticado abre la ficha de una persona sin alumno
- **THEN** el botón no se muestra

#### Scenario: Usuario sin sesión
- **WHEN** alguien sin sesión pide la exportación
- **THEN** el sistema no entrega el JSON y lo envía al login

### Requirement: La exportación solo lee
Generar el JSON MUST NOT insertar, actualizar ni borrar filas. MUST NOT llamar a ProgramaFines ni a otro servicio externo con el contenido. MUST NOT descargar un archivo.

#### Scenario: Exportación repetida
- **WHEN** el usuario exporta dos veces el mismo alumno sin que nadie edite datos
- **THEN** los datos persistidos quedan iguales y los dos JSON coinciden

### Requirement: Portapapeles
La exportación DEBE producir un JSON UTF-8 con `version` igual a 1. Ese texto MUST copiarse al portapapeles y la interfaz MUST avisar que se pegue en el panel de la extensión. MUST NOT crear ni descargar un archivo. Si el portapapeles falla, la interfaz MUST informar que la copia no se pudo hacer.

#### Scenario: Copia con DNI
- **WHEN** el alumno tiene DNI `41234567` y no falta ningún dato obligatorio
- **THEN** el portapapeles queda con ese JSON y el navegador no descarga un archivo

#### Scenario: Portapapeles no disponible
- **WHEN** el navegador rechaza copiar al portapapeles
- **THEN** se informa que la copia no se pudo hacer y no se descarga un archivo

### Requirement: Aviso sin bloquear la copia
Antes de copiar, si falta el DNI, el apellido, el nombre, un plan con código ABC soportado, o el año de cursada de alguna materia incluida, el sistema MUST mostrar la lista de lo que falta. El usuario MUST poder copiar igual.

#### Scenario: Faltan datos y el usuario copia
- **WHEN** falta el apellido y el año de una materia, y el usuario confirma la copia
- **THEN** el aviso nombra el apellido y esa materia, y el JSON se copia al portapapeles

#### Scenario: No falta nada
- **WHEN** DNI, apellido, nombre, código de plan y año de cada materia exportada están presentes
- **THEN** no aparece el aviso de faltantes y la copia sigue

### Requirement: Objeto alumno
El JSON MUST incluir `alumno` con `tipo_documento`, `dni`, `apellido`, `nombre`, `sexo`, `fecha_nacimiento`, `nacionalidad`, `ciudad_nacimiento`, `provincia_nacimiento`, `anio_ingreso`, `semestre_ingreso` y `origen_anio_ingreso`. `tipo_documento` MUST ser `DNI`. `dni` MUST ser solo dígitos o `""`. Apellido y nombre MUST ser el texto guardado, recortado, o `""`. Una clave de identidad o de nacimiento ausente en la base MUST ir como `""` o `null`.

#### Scenario: Persona con documento y sin apellido
- **WHEN** el documento es `41.234.567` y el apellido está vacío
- **THEN** `dni` es `41234567`, `apellido` es `""` y `tipo_documento` es `DNI`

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
- **THEN** `anio_ingreso`, `semestre_ingreso` y `origen_anio_ingreso` son `null`, y `planificacion_ingreso` es `null`

### Requirement: Objeto planificacion_ingreso
Si hay planificación elegida, `alumno.planificacion_ingreso` MUST ser un objeto con `id`, `nombre` igual a la etiqueta del selector, `anio`, `semestre`, `modulo` e `inicial` booleano. Si no hay, MUST ser `null`. `anio_ingreso` y `semestre_ingreso` MUST seguir en `alumno`.

#### Scenario: Planificación elegida
- **WHEN** la planificación es año 2, semestre 1, módulo 3 e `inicial` 0
- **THEN** el objeto trae esos valores, `inicial` es `false` y `anio_ingreso` sigue en 2

#### Scenario: Sin objeto de equivalencias
- **WHEN** se exporta cualquier alumno
- **THEN** el JSON no tiene la clave `equivalencias`

### Requirement: Sexo y fecha de nacimiento
`sexo` MUST ser `M` si el valor guardado es 1, `F` si es 2, `X` si es 3, y `""` en cualquier otro caso. `fecha_nacimiento` MUST ser `AAAA-MM-DD` armada con día, mes y año de nacimiento cuando forman una fecha válida. Si no la forman y `persona.fecha_nacimiento` es una fecha válida, MUST usarse esa. Si ninguna es válida, MUST ser `""`.

#### Scenario: Sexo no binario y fecha por partes
- **WHEN** sexo es 3 y el nacimiento es día 14, mes 8 y año 1999
- **THEN** `sexo` es `X` y `fecha_nacimiento` es `1999-08-14`

#### Scenario: Sexo vacío
- **WHEN** la persona no tiene sexo
- **THEN** `sexo` es `""`

### Requirement: Nacionalidad y lugar de nacimiento
`nacionalidad` MUST ser `ARGENTINA` si el texto, sin distinguir mayúsculas, es Argentina, Argentino o Argentina con variante de género. Otro texto no vacío MUST ser `OTRA`. Vacío MUST ser `""`. `ciudad_nacimiento` MUST ser `lugar_nacimiento` recortado, o `""`. `provincia_nacimiento` MUST ser `persona.provincia_nacimiento` recortado. Si está vacío, MUST ser `Buenos Aires`, el mismo texto que muestra la ficha. No se completa con `lugar_nacimiento`.

#### Scenario: Nacionalidad argentina y un solo lugar
- **WHEN** nacionalidad es `argentina`, lugar de nacimiento es `BERAZATEGUI` y la provincia guardada es `  Buenos Aires  `
- **THEN** `nacionalidad` es `ARGENTINA`, `ciudad_nacimiento` es `BERAZATEGUI` y `provincia_nacimiento` es `Buenos Aires`

#### Scenario: Provincia vacía
- **WHEN** `persona.provincia_nacimiento` es nulo
- **THEN** `provincia_nacimiento` es `Buenos Aires`

#### Scenario: Otra nacionalidad
- **WHEN** nacionalidad es `Paraguaya`
- **THEN** `nacionalidad` es `OTRA`

### Requirement: Plan y código ABC
`plan` MUST incluir `nombre` y `codigo_abc`. El código MUST salir de la columna del plan, no del nombre. Los únicos códigos soportados MUST ser `723`, `724` y `4878`, guardados como texto. El nombre exportado MUST ser el nombre recomendado de `abc-extension/FORMATO_JSON.md` para ese código. Sin código soportado, `codigo_abc` MUST ser `null`, `nombre` MUST ser la orientación guardada o `""`, y el aviso MUST incluir el plan.

#### Scenario: Plan 4878
- **WHEN** el alumno tiene un plan con `codigo_abc` `4878`
- **THEN** `plan.codigo_abc` es `4878` y `plan.nombre` es `01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22`

#### Scenario: Plan sin código
- **WHEN** el alumno tiene plan y `codigo_abc` está vacío
- **THEN** el aviso incluye el plan, `codigo_abc` es `null` y la copia sigue disponible

#### Scenario: Alumno sin plan
- **WHEN** el alumno no tiene plan
- **THEN** el aviso incluye el plan, `materias` es una lista vacía y no se escribe ninguna fila

### Requirement: Código guardado en el plan
Cada plan MUST poder guardar `codigo_abc` nulo o uno de `723`, `724` y `4878`. La carga inicial MUST asignar 723 a la fila cuya orientación identifica solo a FINES 2 Ciencias Sociales, 724 a FINES 2 Gestión y Administración, y 4878 a 01 DEJAyAM Ciencias Sociales. Si más de una fila coincide con el mismo código, esa asignación MUST NOT hacerse.

#### Scenario: Una fila por código
- **WHEN** hay una sola orientación que corresponde a cada uno de los tres planes
- **THEN** esas tres filas quedan con `723`, `724` y `4878`

#### Scenario: Orientación ambigua
- **WHEN** dos planes coinciden con Ciencias Sociales de FINES 2
- **THEN** ninguno de esos dos recibe `723` por la carga automática

### Requirement: Una entrada por código de la disposición
Cada disposición aprobada del plan del alumno cuyo tramo no es anterior al ingreso resuelto MUST producir una entrada por cada código guardado. Dos códigos MUST producir dos entradas con la misma calificación y el mismo `id_planfines`. Cada `codigo_abc` MUST ser un solo id, o `null` si la disposición no tiene códigos. Una materia de otro plan MUST NOT incluirse. Una disposición anterior al ingreso resuelto MUST NOT producir entradas.

#### Scenario: Disposición DEJAyAM con dos códigos
- **WHEN** la disposición `2023031001` está aprobada con nota 8 y tiene `206350` y `206786`
- **THEN** `materias` tiene dos entradas con `id_planfines` `2023031001`, calificación 8, y `codigo_abc` `206350` y `206786`

#### Scenario: Disposición FINES 2 con un código
- **WHEN** la disposición `60b3abb327866` está aprobada y tiene `codigo_abc` `26715` y `codigo_abc_2` vacío
- **THEN** hay una sola entrada y su `codigo_abc` es `26715`

#### Scenario: Disposición sin códigos
- **WHEN** la disposición aprobada no tiene `codigo_abc` ni `codigo_abc_2`
- **THEN** hay una entrada y su `codigo_abc` es `null`

#### Scenario: Nota de otro plan
- **WHEN** el alumno tiene una materia aprobada de un plan distinto del suyo
- **THEN** esa materia no está en `materias`

### Requirement: Códigos guardados en la disposición
`disposicion` MUST poder guardar `codigo_abc` y `codigo_abc_2` nulos. La carga del script MUST asignar los 91 id confirmados el 2026-12-09: 31 disposiciones de 4878 con los dos códigos, en el orden de menor a mayor del listado, y 60 de 723 y 724 solo con `codigo_abc`. MUST NOT crear `plan.codigo_abc_2`.

#### Scenario: Par de DEJAyAM
- **WHEN** se aplica el script de códigos de disposición
- **THEN** `2023031001` queda con `206350` y `206786`, y `60b3abb31c5bf` queda con `26744` y `codigo_abc_2` nulo

### Requirement: Qué calificación se elige
La calificación elegida de una disposición MUST ser la no archivada antes que la archivada, la aprobada antes que la no aprobada, y después la mayor `nota_final`. Está aprobada si `nota_final` es mayor o igual a 7 o `crec` es mayor o igual a 4. Si la elegida no está aprobada, la disposición MUST NOT exportarse.

#### Scenario: Nota vigente desaprobada
- **WHEN** una disposición tiene una nota 6 no archivada y una nota 8 archivada
- **THEN** no se exporta, porque la calificación elegida es la 6

### Requirement: Calificación numérica o textual
Si `nota_final` es mayor o igual a 7, `calificacion` MUST ser un entero JSON, sin parte decimal. `8.00` se exporta como `8`. Si el valor guardado no es entero, MUST redondearse al entero más cercano. Si la materia solo está aprobada por `crec`, `calificacion` MUST ser ese `crec` como entero JSON, con el mismo redondeo. MUST NOT ser el texto `APROBADO`. La condición MUST ser `REGULAR`. El `establecimiento` MUST ser `ESTE ESTABLECIMIENTO`.

#### Scenario: Nota entera
- **WHEN** la nota final aprobada es 8.00
- **THEN** `calificacion` es el número 8, `condicion` es `REGULAR` y `establecimiento` es `ESTE ESTABLECIMIENTO`

#### Scenario: Nota guardada con decimales
- **WHEN** la nota final aprobada es 7.50
- **THEN** `calificacion` es el entero 8

#### Scenario: Solo CREC
- **WHEN** no hay nota final aprobada y `crec` es `4.00`
- **THEN** `calificacion` es el número 4 y `condicion` es `REGULAR`

### Requirement: Equivalencias
Una disposición anterior al ingreso MUST NOT exportarse. Con planificación elegida, solo entran las de esa fila y las que siguen por `planificacion_siguiente`, y solo si están aprobadas. Sin planificación, no se omite una disposición por ser anterior. MUST NOT completar años anteriores con `EQUIVALENCIA` ni con `APROBADO`. La extensión de Chrome completa esas correspondencias.

#### Scenario: Ingreso en 2/1
- **WHEN** el ingreso resuelto es año 2 y semestre 1, `1/1` no tiene nota, `1/2` tiene nota 9 y `2/1` tiene nota 8
- **THEN** `1/1` y `1/2` no están en `materias`, y `2/1` se exporta con `condicion` `REGULAR` y `calificacion` 8

#### Scenario: Sin año de ingreso
- **WHEN** el ingreso resuelto es nulo y no hay notas aprobadas
- **THEN** `materias` queda vacía

#### Scenario: Sin ingreso y con nota anterior
- **WHEN** el ingreso resuelto es nulo y `1/1` está aprobada con nota 8
- **THEN** esa disposición se exporta con `condicion` `REGULAR` y `calificacion` 8

### Requirement: Año de cursada y módulo
`anio` MUST ser el año de la planificación, 1, 2 o 3; si no, `null` y el aviso MUST nombrar la materia. En 4878, la primera entrada MUST usar el módulo `(anio - 1) * 2 + 1` y la segunda, si hay otro código, `(anio - 1) * 2 + 2`. El semestre MUST NOT elegir el módulo. En 723 y 724 la clave `modulo` MUST NOT estar.

#### Scenario: Año 3 con dos códigos
- **WHEN** el plan es 4878, la planificación es año 3 y la disposición tiene dos códigos
- **THEN** las entradas tienen `anio` 3 y `modulo` 5 y 6

#### Scenario: FINES 2 sin módulo
- **WHEN** el plan es 723 y la planificación es año 2 semestre 1
- **THEN** `anio` es 2 y la materia no tiene clave `modulo`

#### Scenario: Año de cursada ausente
- **WHEN** el año de la planificación está vacío
- **THEN** `anio` es `null` y el aviso nombra esa materia

### Requirement: Nombre de materia
Si la entrada tiene `codigo_abc`, el nombre MUST ser el del catálogo de `FORMATO_JSON.md` para ese código. Si no tiene código, el nombre MUST ser el del catálogo para ese plan, año y, en DEJAyAM, módulo, cuando la comparación sin mayúsculas ni tildes deja una sola materia y respeta los números arábigos y los romanos `I` y `II`. Si no hay una sola coincidencia, el nombre MUST ser `asignatura.nombre` sin cambiar números ni romanos. MUST NOT sustituirse por un sinónimo de la extensión.

#### Scenario: Dos nombres de catálogo para una disposición
- **WHEN** la disposición `2023031001` exporta los códigos `206350` y `206786`
- **THEN** los nombres son `M1 - PRÁCTICAS DEL LENGUAJE 1` y `M2 - PRÁCTICAS DEL LENGUAJE 2`

#### Scenario: Coincidencia con tilde
- **WHEN** en el plan 724, año 3, la asignatura es `Problemática Social Contemporánea`
- **THEN** el nombre exportado es `PROBLEMÁTICA SOCIAL CONTEMPORANEA`

#### Scenario: Romano que no hay que unir
- **WHEN** en el plan 724, año 1, la asignatura es `Economía Aplicada I`
- **THEN** el nombre exportado es `ECONOMÍA APLICADA I` y no `ECONOMÍA`

#### Scenario: Sin coincidencia
- **WHEN** el nombre no coincide con una sola materia del catálogo para ese año
- **THEN** se exporta el nombre de la asignatura tal como está guardado

### Requirement: Mes y año de aprobación
`mes` MUST ser el mes de `calificacion.fecha`. Si está vacía, el mes de `calendario.fin` del curso. Si no hay curso o ese fin no es válido, el mes de `calendario.fin` de una comisión del alumno: primero la de la misma planificación y, si no hay, la del mismo año y semestre. `anio_aprobacion` MUST ser el año de `calificacion.fecha` y, si está vacía, `calendario.anio` en ese mismo orden. Sin dato, cada campo MUST ser `null`. MUST NOT usar `calendario.inicio` ni el semestre como mes.

#### Scenario: La fecha de la calificación manda
- **WHEN** `calificacion.fecha` es 2024-03-02 y el fin del curso es 2024-07-05
- **THEN** `mes` es 3 y `anio_aprobacion` es 2024

#### Scenario: Sin fecha y con calendario del curso
- **WHEN** `calificacion.fecha` está vacía, `calendario.fin` del curso es 2024-07-05 y `calendario.anio` es 2023
- **THEN** `mes` es 7 y `anio_aprobacion` es 2023

#### Scenario: Sin curso y sin fin, con año de la comisión
- **WHEN** no hay fecha ni fin, y la comisión del mismo tramo tiene `calendario.anio` 2019
- **THEN** `mes` es `null` y `anio_aprobacion` es 2019
