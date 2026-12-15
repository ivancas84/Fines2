# Exploración: texto copiado de planilla PDF

Fecha: 2026-12-14

Sesión: procesamiento de planillas de calificaciones. No se implementó código. Este archivo es el registro histórico de esa exploración.

## Pedido

Incorporar un formato de entrada que acepte el texto copiado desde la planilla PDF, sin abrir el PDF en Microsoft Word, aplicar OCR, borrar columnas y volver a copiar.

La planilla tiene seis columnas: `#`, `DNI`, `Alumno`, `Calificacion`, `Examen` y `Promedio`. El procesamiento debe tomar DNI, alumno y promedio como nota final, e ignorar `#`, `Calificacion` y `Examen`. El texto puede traer encabezado o no, porque el encabezado puede estar en otra hoja. `Ausente` debe respetar el comportamiento actual. El uso inicial es copiar y pegar, y la interpretación debe poder reutilizarse después desde un agente, sin quedar atada a la pantalla.

## Resultado

El texto copiado del PDF no entra en PF2, XLSX ni PF. Esos tres formatos parten de una tabla con encabezados y columnas separadas por tabulador. El PDF, al copiarlo, pierde las celdas vacías y separa todo con espacios. Conviene un cuarto formato que reconozca cada alumno por anclas (número de orden, DNI, apellido con coma y notas al final) y después reutilice las reglas que PF2 ya aplica sobre DNI, alumno y promedio.

## Cómo funciona hoy

La pantalla está en `/cursos/{id}/planilla`. El selector ofrece `PF2`, `XLSX` y `PF`. Consultar y Guardar hacen el mismo recorrido:

```text
textarea
   |
   v
ExcelParser::parseIgnorePrefix     separa por tabulador
   |                                 la primera fila es encabezado
   v
PlanillaCalificacionParser::parse   segun el formato
   |
   v
PlanillaCalificacionRepository::processRow
   persona -> alumno -> alumno_comision -> calificacion.nota_final
```

`ExcelParser` no entiende espacios. Una línea como `1 42321669 ARANDA, Lourdes Marta Elizabeth 10 10` queda en una sola celda. PF2 busca las claves `DNI`, `Alumno` y `Promedio`, no las encuentra y rechaza la fila.

Cada formato exige algo distinto:

| Formato | Qué lee | Nota que guarda |
|---|---|---|
| PF2 | Columnas llamadas `DNI`, `Alumno` y `Promedio`. El alumno tiene que venir como `APELLIDO, Nombres`. | `Promedio`, entera, mayor o igual a 7 |
| XLSX | Cualquier encabezado que contenga nom, ape, dni/doc y final/nota/calif | La columna de nota |
| PF | Una columna `Nombre` con el DNI adentro del texto, más una columna `Final` | `Final` |

El paso por Word existe porque el OCR de Word rearma la tabla y, al copiar, conserva los tabuladores. Después se borran `#`, `Calificacion` y `Examen` para dejarle a PF2 exactamente tres columnas.

Lo que sigue al parser no depende del formato. `processRow` busca la persona por DNI, compara el nombre con los primeros cinco caracteres de cada parte, crea persona o alumno si no existen, vincula la comisión y graba `calificacion.nota_final` para esa disposición. Si la nota y el curso ya coinciden, la fila queda como «sin cambios». Por eso dos pegados seguidos, uno con encabezado y otro sin él, ya se pueden guardar por separado: el segundo no pisa una nota igual.

`Ausente` no tiene un tratamiento propio. PF2 hace `(int) "Ausente"`, eso da `0`, y `0 < 7` dispara el error «Calificación menor a 7.». La fila queda en el preview como error y no se escribe nada. El resto de las filas sigue. No hace falta una columna ni un valor nuevo en la base.

La calificación, en el glosario, es la nota de un alumno respecto de una disposición. El curso es opcional. Esta pantalla siempre escribe `nota_final` y el curso actual. No hay un estado «ausente» en ese modelo.

## Por qué el texto del PDF pide otro lector

En los ejemplos la columna `Calificacion` no aparece: estaba vacía y el copiado la eliminó. La fila queda así:

```text
[orden] [DNI] [APELLIDO, nombres variables] [notas...]
1       42321669  ARANDA, Lourdes Marta Elizabeth  10  10
7       36785147  QUEVEDO, Agustina                Ausente
```

El apellido puede tener varias palabras (`PILINCO ALI`) y los nombres también. No hay una posición fija para la nota. El encabezado puede venir en otra hoja, o repetirse en cada página.

La lectura que aguanta eso es por anclas, no por número de columna:

1. Normalizar saltos de línea, espacios de más y espacios duros que suele insertar el PDF.
2. Descartar la línea de títulos si aparece (`#`, `DNI`, `Alumno`, `Calificacion`, `Examen`, `Promedio`), también si se repite a mitad del texto.
3. Abrir un registro nuevo cuando una línea empieza con un número de orden y un DNI. Si el nombre se parte, la línea siguiente se agrega a ese registro.
4. El DNI es el primer grupo largo de dígitos. `42.321.669` se limpia con `ExcelParser::cleanDigits`, que ya existe.
5. El alumno es el texto que queda entre el DNI y las notas, y tiene que incluir la coma. Si el PDF se come la coma, la fila falla con el mismo mensaje que PF2: se espera `APELLIDO, Nombre`.
6. Las notas son los tokens finales: un entero de 1 o 2 cifras, o la palabra `Ausente`. El último de esos tokens es el promedio. Los anteriores (`Calificacion`, `Examen`) se ignoran.
7. Esa fila se entrega como `DNI`, `Alumno` y `Promedio`, y entra en `parsePf2` sin tocarlo.

Con las nueve filas de ejemplo, el resultado sería siete promedios (`10`, `10`, `10`, `9`, `9`, `7`, `10`) y dos filas `Ausente` rechazadas, sin guardar.

## Alternativas

**A. Cuarto formato, parser de texto y después PF2.** Es la opción recomendada. PF2, XLSX y PF siguen pasando por `ExcelParser`. El formato nuevo no lo usa. La regla de nota mayor o igual a 7, el alta de persona y el guardado quedan donde están.

**B. Enseñar a PF2 a leer espacios.** Un solo formato para la tabla de Word y para el PDF. El riesgo es cambiar un formato que hoy funciona y mezclar dos formas de pegar muy distintas.

**C. Mapear por los títulos de las seis columnas.** Sirve solo cuando el encabezado viene y las celdas vacías se conservan. Los ejemplos no cumplen ninguna de las dos cosas.

**D. Partir la línea por cantidad de columnas.** Se rompe en cuanto el apellido o el nombre tiene más de una palabra.

La opción A deja la puerta abierta a un agente. El parser sería una clase sin request, sesión ni vista. Un endpoint posterior puede recibir el mismo texto y llamar a `processRow`. La API, el token del agente y la lectura del PDF quedan fuera de este paso: el formulario sigue siendo copiar y pegar.

## Ausente y casos frágiles del PDF

Se mantiene el resultado actual: no se guarda, la fila figura como error y las demás continúan. El mensaje puede decir «Ausente: no se importa» en lugar de «Calificación menor a 7.», que para este caso confunde. El efecto sobre la base es el mismo.

| Situación | Tratamiento |
|---|---|
| Encabezado en otra hoja, o repetido en cada página | Se ignora. El registro no depende de él. |
| Nombre cortado en dos líneas | Se une a la línea anterior si no empieza con orden + DNI. |
| Espacios dobles o espacios duros | Se normalizan antes de separar tokens. |
| DNI con puntos | Se dejan solo los dígitos. |
| `Ausente` solo, sin nota numérica | Error de fila, sin escritura. |
| Dos números al final (`10 10`, `9 9`) | Se usa el último. |
| Un solo número al final | Se toma como promedio. En los ejemplos la celda vacía es `Calificacion`, así que el número que sobrevive es el promedio. Si en alguna planilla el promedio viniera vacío y quedara solo el examen, ese examen se guardaría como nota final. |
| Tres números (`8 10 9`) | También se usa el último. |
| Texto de página, pie o título de materia | Línea no reconocida: error visible, no se mezcla con el alumno anterior. |
| Coma perdida en el apellido | Error de PF2, sin adivinar el corte. |

La fila de un solo número es la decisión que conviene confirmar con una planilla real donde `Calificacion`, `Examen` y `Promedio` no coincidan.

No hace falta migración. `nota_final` ya existe y el ausente no se persiste.

## Qué se tocaría después

- `fines-standalone/app/Support/PlanillaTextoPdfParser.php`, nuevo. Solo texto hacia filas `DNI` / `Alumno` / `Promedio`.
- `PlanillaCalificacionParser.php`: sumar el formato a `FORMATS`. `parsePf2` queda igual.
- `CursoController.php`: si el formato es el nuevo, usar el parser de texto; si no, `ExcelParser` como ahora. `processRow` no se modifica.
- `resources/views/cursos/planilla.php`: una opción más en el selector y una línea de ayuda. El preview y el botón Guardar sirven sin cambios.

El nombre de formato propuesto es `PDF`. PF2 sigue siendo la tabla que sale de Word.

La verificación mínima es una prueba del parser con los dos ejemplos, más una línea partida, un encabezado repetido, un DNI con puntos y una línea que no es un alumno. Después, en el navegador, Consultar y Guardar sobre un curso de prueba, y confirmar que PF2, XLSX y PF responden como antes.

Queda afuera de este diseño leer el PDF, armar la API del agente y cambiar la regla de nota mínima.

## Pendiente de confirmación

- Si un solo número al final debe tomarse siempre como promedio.
- Si el mensaje de `Ausente` pasa a «Ausente: no se importa».
- Si el criterio se captura como cambio de OpenSpec. No se creó ese cambio.
