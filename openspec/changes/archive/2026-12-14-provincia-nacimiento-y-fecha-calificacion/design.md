# Design

## Context

Ver `proposal.md`. La columna `persona.provincia_nacimiento` ya está en `planfi10_20204` y en el `CREATE TABLE persona` de `doc/fines.sql`. `PersonaRepository::find` no la selecciona, y `create` / `update` no la escriben. El mismo bloque de datos de persona está en tres vistas: `personas/form.php`, `alumnos/show.php` y `docentes/show.php`. Los tres controladores arman el arreglo a mano.

`calificacion.fecha` es `date NULL`. La tabla de la ficha lee `fetchByAlumno` y guarda con `updateEditableFields`, que hoy escribe nota, CREC, curso y observaciones. Las dos tablas, del plan y de otro plan, comparten un solo formulario.

`docs/glosario.md` no existe y `doc/glosario.md` está vacío. Lugar de nacimiento y provincia de nacimiento son columnas distintas.

## Goals / Non-Goals

**Goals:**

- Un campo de texto más, al lado de lugar de nacimiento, en los tres formularios.
- Mes y año numéricos en cada fila, más un copiado a filas vacías que no guarda solo.
- Completar ese mes y año al asociar un curso cuando `calendario.fin` es válido.
- Mostrar `Buenos Aires` cuando la provincia guardada está vacía.

**Non-Goals:**

- No se cambia el JSON de la exportación ABC.
- No se agrega una pantalla nueva ni una columna nueva.

## Decisions

### 1. Tres formularios, un campo

El alta y las dos fichas ya guardan `lugar_nacimiento` con el mismo nombre de input. La provincia usa `name="provincia_nacimiento"` en los tres. Si solo se agrega al alta, la ficha que se usa para corregir una persona no la muestra.

Alternativa descartada: un desplegable de provincias. El pedido es un texto, la columna es `varchar(255)` y no hay catálogo.

### 2. Día 1

Mes 7 y año 2024 se guardan como `2024-07-01`. El ABC toma mes y año de esa fecha. Al volver a abrir, se muestran 7 y 2024 aunque el día guardado antes fuera otro. Guardar de nuevo deja el día en 1.

Alternativa descartada: conservar el día si el mes y el año no cambian. Obliga a comparar el valor anterior en cada fila y no cambia lo que ve el ABC.

### 3. Copiar en el navegador

Arriba de las dos tablas, dentro del mismo formulario, hay mes, año y un botón «Completar vacías». El script copia esos números a los inputs de las filas que tienen los dos vacíos. No hay POST propio. El usuario revisa la tabla y usa «Guardar calificaciones».

Alternativa descartada: aplicar el par en el servidor a todas las filas sin fecha. No se ve el resultado antes de guardar y pisa menos claro una fila que el usuario acaba de completar.

### 4. Par incompleto

Mes o año vacío, mes fuera de 1–12, o año que no sea un entero de cuatro dígitos: esa fila no entra en el `SET fecha`. Nota, CREC, curso y observaciones sí se guardan. El aviso junta los nombres de asignatura de esas filas. Una fecha inválida de calendario, como mes 2 con el día 1, no ocurre: el día fijo es 1 y el mes ya está entre 1 y 12.

### 5. Mes y año al asociar curso

«Asociar curso» ya busca el curso de la comisión del alumno para esa disposición. La respuesta incluye el mes y el año de `calendario.fin` solo si esa fecha es válida. El script de la fila escribe esos dos números en los inputs, aunque ya hubiera otros. No hay POST: el guardado sigue en «Guardar calificaciones». Si no hay curso, o `fin` es nulo o inválido, la respuesta no trae mes ni año y los inputs quedan como estaban.

Alternativa descartada: usar el año y el semestre del calendario. El semestre no es un mes, y los calendarios de 2018 suelen tener `fin` nulo.

### 6. Provincia por defecto en pantalla

Los tres formularios muestran `Buenos Aires` cuando `provincia_nacimiento` es nulo o vacío. El valor guardado, si existe, se muestra tal cual. Guardar el formulario con el texto visible lo persiste. Borrar el campo y guardar sigue escribiendo `NULL`. El repositorio no rellena el nulo por su cuenta.

## Risks / Trade-offs

- [Guardar la ficha pasa cualquier fecha previa al día 1] → El mes y el año no cambian. El ABC no usa el día.
- [Completar vacías no distingue una fila borrada a propósito en esa misma edición] → Si el usuario vació mes y año y después aprieta el botón, esa fila recibe el par. El botón dice que copia solo lo que está vacío en pantalla.
- [La exportación ABC sigue con provincia vacía] → Queda fuera de este cambio. Hay que pedirlo aparte si el JSON tiene que llevar el valor nuevo.
- [El aviso de filas incompletas puede ser largo] → Se listan los nombres, no un error genérico.
- [Asociar un curso pisa un mes y año ya escritos] → El curso encontrado pasa a ser la fecha visible. Sin `calendario.fin` no se borra lo que ya estaba.
- [Abrir una ficha con provincia nula y guardar la persona escribe Buenos Aires] → El campo muestra ese texto antes de guardar. Borrarlo deja `NULL`.

## Migration Plan

No hay script. La columna ya existe. Rollback de aplicación: quitar el campo y dejar de escribir `fecha`; los valores ya guardados permanecen.

## Open Questions

Ninguna que cambie la spec o las tareas.
