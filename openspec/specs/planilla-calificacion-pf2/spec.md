# planilla-calificacion-pf2 Specification

## Purpose
Permite cargar calificaciones pegando en la planilla del curso el texto copiado de un PDF, con el formato `PF2!`, y conserva PF2, XLSX y PF.

## Requirements

### Requirement: Formato PF2! en la planilla del curso
La pantalla `/cursos/{id}/planilla` MUST ofrecer `PF2!` junto a `PF2`, `XLSX` y `PF`. MUST indicar que `PF2!` acepta el texto copiado directo del PDF. Consultar y Guardar MUST usar el mismo campo de texto y el mismo preview. El formato inicial de la pantalla MUST seguir siendo `PF2`.

#### Scenario: El selector incluye PF2!
- **WHEN** se abre la planilla de un curso
- **THEN** el selector muestra `PF2`, `XLSX`, `PF` y `PF2!`, queda elegido `PF2`, y el texto de ayuda dice que `PF2!` se pega desde el PDF

### Requirement: Texto con o sin encabezado
`PF2!` MUST aceptar el texto con la fila `# DNI Alumno Calificacion Examen Promedio`, sin esa fila, y con esa fila repetida entre páginas. Esas filas de títulos MUST ignorarse y MUST NOT generar error.

#### Scenario: Con encabezado
- **WHEN** se consulta `PF2!` con el encabezado y la fila `1 42321669 ARANDA, Lourdes Marta Elizabeth 10 10`
- **THEN** el preview trae a `ARANDA, Lourdes Marta Elizabeth` con nota 10

#### Scenario: Sin encabezado
- **WHEN** se consulta el mismo texto sin la fila de títulos
- **THEN** el preview trae la misma persona y la misma nota 10

#### Scenario: Encabezado repetido
- **WHEN** el encabezado aparece, siguen alumnos, vuelve a aparecer y siguen otros alumnos
- **THEN** se reconocen los alumnos de los dos tramos y el encabezado no figura como error

### Requirement: Reconocimiento por anclas
`PF2!` MUST armar cada alumno con el número de orden, el DNI, el apellido y los nombres, y las notas finales. MUST NOT depender de una cantidad fija de columnas. MUST aceptar apellidos y nombres de varias palabras, espacios repetidos y espacios duros. Un DNI con puntos MUST equivaler al mismo DNI solo con dígitos. Si el nombre sigue en la línea siguiente, MUST unirse antes de leer la nota. El número de orden MUST NOT guardarse.

#### Scenario: Apellido y nombres de varias palabras
- **WHEN** la fila es `6 47147835 PILINCO ALI, Lihue Santiago 7 7`
- **THEN** el alumno reconocido es `PILINCO ALI, Lihue Santiago`, el documento es `47147835` y la nota es 7

#### Scenario: Nombre partido
- **WHEN** una línea trae orden, DNI y `ARANDA, Lourdes` y la siguiente trae `Marta Elizabeth 10 10`
- **THEN** el alumno es `ARANDA, Lourdes Marta Elizabeth` con nota 10

#### Scenario: DNI con puntos
- **WHEN** la fila trae el documento `42.321.669` y el mismo alumno que con `42321669`
- **THEN** el documento reconocido es `42321669`

### Requirement: Último número como nota final
La nota final MUST ser el último entero de una o dos cifras de la fila, haya uno o varios. Esa nota, el DNI y el alumno MUST entrar a las mismas validaciones y al mismo guardado que PF2. El guardado MUST escribir `calificacion.nota_final` del curso actual y MUST reutilizar la búsqueda de persona, el alta de alumno, el vínculo con la comisión y la calificación existente. MUST NOT crear otra implementación de ese recorrido.

#### Scenario: Dos números iguales
- **WHEN** la fila termina en `10 10`
- **THEN** la nota del preview es 10

#### Scenario: Un solo número
- **WHEN** la fila termina en un único `9`
- **THEN** la nota del preview es 9

#### Scenario: Varios números distintos
- **WHEN** la fila termina en `8 10 9`
- **THEN** la nota del preview es 9

#### Scenario: Segunda carga de la misma nota
- **WHEN** se guarda una nota y se vuelve a guardar el mismo texto para el mismo curso
- **THEN** no se crea otra calificación y el aviso indica que no hay datos nuevos

### Requirement: Ausente omitido
Si el último dato de la fila es `Ausente`, esa fila MUST omitirse. MUST NOT guardarse una calificación, MUST NOT contarse como error y MUST NOT frenar al resto. El resumen del preview MUST decir cuántos ausentes se omitieron.

#### Scenario: Ausente entre notas válidas
- **WHEN** un alumno termina en `Ausente` y el anterior y el siguiente tienen nota numérica
- **THEN** el ausente no se guarda, el resumen cuenta un omitido, y las dos notas numéricas siguen en el preview

#### Scenario: Ausente no cambia una calificación previa
- **WHEN** ese alumno ya tiene nota en el curso y la fila nueva termina en `Ausente`
- **THEN** la nota guardada permanece y la fila no figura como error

### Requirement: Validaciones de PF2 para notas numéricas
Una fila numérica de `PF2!` MUST aplicar las mismas rechazos que PF2. Una nota menor a 7 MUST rechazarse con el mismo aviso de PF2, sin guardarse y sin frenar las demás filas. Un alumno sin coma entre apellido y nombres MUST rechazarse igual que en PF2.

#### Scenario: Nota menor a 7
- **WHEN** el último número de la fila es 6 y otra fila del mismo texto termina en 10
- **THEN** la fila del 6 muestra «Calificación menor a 7.», no se guarda, y la fila del 10 sigue procesándose

#### Scenario: Alumno sin coma
- **WHEN** el nombre no contiene una coma
- **THEN** la fila se rechaza porque se espera `APELLIDO, Nombre` y no se guarda

### Requirement: Líneas que no son alumnos
Una línea que no es encabezado, ni alumno, ni continuación de un nombre abierto, MUST mostrarse en el preview como problema. MUST NOT agregarse al alumno anterior. El resto de los alumnos MUST seguir procesándose.

#### Scenario: Pie de página
- **WHEN** entre dos alumnos aparece una línea de pie o de título de materia
- **THEN** esa línea figura como error, el nombre del alumno anterior no la incluye, y el alumno siguiente se reconoce

### Requirement: Los otros formatos no cambian
Con `PF2`, `XLSX` o `PF`, Consultar y Guardar MUST interpretar el texto como antes. Un pegado del PDF en `PF2` MUST seguir sin reconocer las columnas `DNI`, `Alumno` y `Promedio`.

#### Scenario: PF2 sigue exigiendo tabuladores
- **WHEN** se consulta como `PF2` la línea `1 42321669 ARANDA, Lourdes Marta Elizabeth 10 10`
- **THEN** la fila no se importa como alumno con nota 10

#### Scenario: PF2 tabulado sigue válido
- **WHEN** se consulta como `PF2` una tabla con tabuladores y columnas `DNI`, `Alumno` y `Promedio` de nota 8
- **THEN** el preview trae esa nota 8
