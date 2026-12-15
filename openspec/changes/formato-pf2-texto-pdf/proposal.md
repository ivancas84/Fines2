# Proposal

## Why

Cargar una planilla de calificaciones en `/cursos/{id}/planilla` con el formato PF2 exige abrir el PDF en Word, esperar el OCR, borrar columnas y volver a copiar una tabla con tabuladores. El texto copiado directo del PDF pierde las celdas vacías y separa los campos con espacios, así que PF2, XLSX y PF lo rechazan. El resultado esperado es pegar ese texto, elegir `PF2!` y reutilizar el guardado que ya existe.

## What Changes

- Nuevo formato `PF2!` en el selector de `/cursos/{id}/planilla`.
- Un parser de texto, independiente de la vista y de la sesión, que reconoce cada alumno por anclas y entrega `DNI`, `Alumno` y `Promedio` al procesamiento de PF2.
- Los alumnos marcados como `Ausente` se omiten: no se guardan y no cuentan como error.
- Una indicación en la pantalla de que `PF2!` acepta el texto copiado del PDF.
- PF2, XLSX y PF siguen interpretando el texto como hasta ahora.

## Alcance

Dentro:

- Parser de `PF2!`, su conexión con `parsePf2` y con `PlanillaCalificacionRepository::processRow`, el selector, el texto de ayuda y la verificación de los casos de aceptación.
- Consultar y Guardar sobre el mismo campo de texto y el mismo preview.

Fuera:

- Leer el PDF, autenticar un agente o exponer un endpoint. El parser queda reusable para eso, sin implementar la integración.
- Cambiar la nota mínima de 7, el modelo de calificación o el esquema de la base.
- Alterar la interpretación de PF2, XLSX o PF.
- Tratar el ausente como una calificación guardada. El glosario no define un estado «ausente» en `calificacion`.

## Decisiones

Confirmado:

- El formato se llama `PF2!`.
- Acepta el texto con encabezado, sin encabezado y con el encabezado repetido entre páginas.
- Cada alumno se reconoce por número de orden, DNI, apellido y nombres, y las notas del final de la fila. No se usan posiciones fijas de columna.
- La nota final es el último valor numérico de la fila, haya uno o varios. En estas planillas ese valor coincide con el promedio.
- `Ausente` no se importa, no se guarda y no interrumpe ni marca error al resto.
- Una nota numérica sigue las validaciones de PF2, incluida la mínima de 7.
- Persona, alumno, comisión y calificación los resuelve `processRow`. No se reimplementa esa lógica.
- Una línea que no es un alumno no se pega al registro anterior y se ve en el preview.
- No hay migración.

La exploración de planillas PDF es el antecedente de este cambio. Queda reemplazada en dos puntos: el formato no se llama `PDF`, y `Ausente` no se muestra como error de fila.

Elegido para el diseño, sin contradecir lo confirmado:

- Una línea partida se une solo cuando el registro abierto todavía no cerró el nombre y la línea parece continuación del nombre. Cualquier otro texto suelto es un problema del preview.

No quedan decisiones de comportamiento pendientes. El esquema permite varias filas de `calificacion` para el mismo alumno y la misma disposición; `processRow` ya toma una sola con `LIMIT 1` y la actualiza si la nota o el curso cambian. Este cambio no altera esa regla.

## Capabilities

### New Capabilities

- `planilla-calificacion-pf2`: cargar calificaciones pegando el texto de la planilla PDF con el formato `PF2!`, y dejar PF2, XLSX y PF como están.

### Modified Capabilities

- Ninguna. `exportacion-abc`, `fecha-aprobacion-calificacion`, `glosario-entidades` y `persona-provincia-nacimiento` no describen esta carga.

## Impact

- `fines-standalone/app/Support/PlanillaCalificacionParser.php`: agregar `PF2!` a `FORMATS` y reutilizar `parsePf2`.
- Un parser nuevo en `fines-standalone/app/Support/`, sin request ni sesión.
- `CursoController::planillaConsultar` y `planillaGuardar`: si el formato es `PF2!`, no pasar el texto por `ExcelParser`.
- `resources/views/cursos/planilla.php`: la opción sale de `FORMATS`; hace falta el texto de ayuda.
- `PlanillaCalificacionRepository::processRow` no se modifica.
- Sin tablas ni columnas nuevas. La nota sigue en `calificacion.nota_final`.
