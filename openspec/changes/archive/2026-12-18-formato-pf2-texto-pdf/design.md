# Design

## Context

Ver `proposal.md`. Hoy Consultar y Guardar pasan siempre el texto por `ExcelParser::parseIgnorePrefix` y después por `PlanillaCalificacionParser::parse`. Ese parser solo parte por tabulador. `FORMATS` es `PF2`, `XLSX`, `PF`. El controlador hace `strtoupper` del formato; `PF2!` queda igual. `parsePf2` exige las claves `DNI`, `Alumno` y `Promedio`, coma en el alumno y nota entera mayor o igual a 7. `processRow` busca la persona, crea alumno si falta, vincula la comisión y escribe o actualiza una `calificacion` de esa disposición (`LIMIT 1`). Si la nota y el curso ya coinciden, la fila no tiene cambios. No hay suite de tests en `fines-standalone`.

## Goals / Non-Goals

**Goals:**

- Separar la lectura del texto PDF del guardado.
- Entregar a `parsePf2` solo filas `DNI`, `Alumno` y `Promedio`.
- Dejar el recorrido de `processRow` intacto.

**Non-Goals:**

- Un cliente HTTP, un token o la lectura del archivo PDF.
- Cambiar el cuerpo de `parsePf2`, `parseXlsx` o `parsePf`.

## Decisions

### Parser aparte, y después PF2

`PlanillaTextoPdfParser` recibe el texto y no conoce el request, la sesión ni la vista. Devuelve tres clases de entrada: fila normalizada, línea con problema, y ausente omitido. El controlador, solo si el formato es `PF2!`, usa ese resultado. Cada fila normalizada entra en `PlanillaCalificacionParser::parsePf2`. Cada problema entra al preview como fila con error, con el texto de la línea. Cada ausente suma un contador y no entra a `processRow`.

Alternativa: enseñar a PF2 a leer espacios. Se descarta porque mezcla el pegado tabulado, que hoy funciona, con el pegado del PDF. Alternativa: cortar por cantidad de columnas. Se descarta porque el apellido y los nombres tienen cantidad variable de palabras.

### Anclas

1. Unificar saltos de línea, pasar espacios duros a espacio común y colapsar espacios repetidos.
2. Ignorar la línea vacía y la línea cuyos tokens, sin `#` y sin tildes, son solo `dni`, `alumno`, `calificacion`, `examen` y `promedio`.
3. Abrir un alumno cuando la línea empieza con un orden de hasta 4 dígitos y un DNI. El DNI se limpia con `ExcelParser::cleanDigits` y tiene que quedar con al menos 7 dígitos.
4. El alumno es el texto entre el DNI y los tokens finales, y tiene que conservar la coma. Esos tokens finales son enteros de una o dos cifras, o la palabra `Ausente`.
5. Si el último token final es `Ausente`, la entrada es un omitido. Si es numérico, ese número es `Promedio`, aunque haya otros números antes.
6. Una línea siguiente se une solo si hay un alumno abierto sin notas finales, la línea no abre otro alumno ni es encabezado, y al quitar las notas del final queda un nombre (letras, espacios, coma o guion) o nada, porque la línea solo traía esas notas. Así `Marta Elizabeth 10 10` completa el nombre. Una línea cuyo resto todavía tiene dígitos, como un pie `Página 1 de 2`, no se une: cierra el alumno abierto y entra al preview como problema.

Alternativa: unir cualquier línea que no empiece con orden y DNI. Se descarta porque un pie de página quedaría dentro del nombre. El caso de la coma perdida no se adivina: lo rechaza `parsePf2`.

### El controlador elige el lector

`planillaConsultar` y `planillaGuardar` comparten el mismo desvío. Con `PF2`, `XLSX` y `PF` siguen en `ExcelParser`. `processRow` no se toca. El resumen del preview suma los omitidos al arreglo que ya muestra total, cambios y errores. Guardar sigue contando guardados y errores como ahora; un ausente no incrementa ninguno. `PF2!` se agrega al final de `FORMATS`, así el selector y el valor oculto del formulario lo toman solos. La ayuda de `cursos/planilla.php` gana una línea para el pegado desde PDF.

### Prueba del parser sin framework

No se agrega PHPUnit. Un script PHP del standalone ejecuta el parser con los casos del spec y falla si un resultado no coincide. La pantalla se verifica en el navegador.

## Risks / Trade-offs

- [Una planilla en la que el promedio no sea el último número] -> se guardaría ese último número. El pedido confirma que en estas planillas coinciden. No se intenta adivinar columnas vacías.
- [Un título de solo letras se une a un nombre que todavía no tiene nota] -> la continuación acepta el resto del nombre y las notas del final, y rechaza un resto que todavía tiene dígitos, como `Página 1 de 2`. Un título largo de solo letras puede colarse; el preview muestra el nombre resultante y Consultar permite verlo antes de guardar.
- [Hay más de una `calificacion` para el mismo alumno y la misma disposición] -> `processRow` ya actualiza una sola. Este cambio no elige otra fila.
- [`Ausente` escrito con otra palabra, como `AUS.` o `ausente.`] -> no se omite y cae en la validación de PF2. Se reconoce la palabra exacta `Ausente`, sin distinguir mayúsculas.

## Migration Plan

No hay migración ni cambio de datos. Para volver atrás se quita `PF2!` del selector y el desvío del controlador. Las calificaciones ya guardadas quedan, porque usan el mismo `nota_final` que PF2.

## Open Questions

Ninguna. El comportamiento que podía cambiar el spec quedó confirmado en la propuesta.
