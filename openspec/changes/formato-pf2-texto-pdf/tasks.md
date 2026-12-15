# Tasks

## 1. Parser de texto

- [x] 1.1 Crear `fines-standalone/app/Support/PlanillaTextoPdfParser.php`, sin request ni sesión, que normalice el texto y devuelva filas `DNI` / `Alumno` / `Promedio`, líneas con problema y ausentes omitidos, según `design.md`. Verificar que el archivo declara `strict_types` y que no referencia controladores ni vistas.
- [x] 1.2 Agregar `fines-standalone/tests/planilla_texto_pdf_parser.php`, ejecutable con `php tests/planilla_texto_pdf_parser.php` desde `fines-standalone`, sin dependencias nuevas. El script debe fallar si no se cumplen estos casos: con encabezado y sin él; encabezado repetido; `PILINCO ALI, Lihue Santiago`; nombre partido en dos líneas; DNI `42.321.669`; último número con uno, dos y tres valores; `Ausente` omitido y fuera de las filas; línea de pie que no entra en el nombre anterior; alumno sin coma rechazado al pasar la fila por `parsePf2`. Verificar que el script termina en cero.

## 2. Formato en la pantalla

- [x] 2.1 Agregar `PF2!` al final de `PlanillaCalificacionParser::FORMATS` sin modificar el cuerpo de `parsePf2`, `parseXlsx` ni `parsePf`. Verificar con un script PHP que la lista queda `PF2`, `XLSX`, `PF`, `PF2!`, que una fila tabulado `DNI` / `Alumno` / `Promedio` con nota 8 sigue saliendo de `parse` con formato `PF2`, y que una nota 6 en `parsePf2` sigue lanzando «Calificación menor a 7.».
- [x] 2.2 En `planillaConsultar` y `planillaGuardar`, usar el parser de texto solo para `PF2!` y dejar `ExcelParser` para el resto. Pasar cada fila a `parsePf2` y después a `processRow`. Los problemas entran al preview; los ausentes solo suman el contador del resumen. Verificar en el navegador, en un curso de prueba: el texto de los ejemplos con encabezado muestra la nota 10; un `Ausente` figura como omitido y no como error; un 6 muestra «Calificación menor a 7.» y el 10 del mismo pegado sigue; un pie de página queda como problema y no dentro del alumno anterior.
- [x] 2.3 Agregar en `resources/views/cursos/planilla.php` la indicación de pegar el PDF con `PF2!`. Verificar en el navegador que al abrir la planilla el formato elegido sigue siendo `PF2`, que el selector lista `PF2!`, y que Consultar y Guardar conservan el texto pegado.

## 3. Guardado y formatos anteriores

- [x] 3.1 Guardar una planilla `PF2!` de prueba y guardarla otra vez igual. Verificar que la segunda vez avisa que no hay datos nuevos y que no aparece una segunda `calificacion` para ese alumno y esa disposición. Revertir las filas de prueba al terminar.
- [x] 3.2 Verificar en el navegador que `PF2` rechaza la línea separada por espacios, que `PF2` tabulado con nota 8 sigue en el preview, y que una fila mínima de `XLSX` y una de `PF` siguen interpretándose como antes de este cambio.

## Workflow follow-up

- Archivar el cambio cuando se pida explícitamente, después de revisar la planilla en el navegador.
