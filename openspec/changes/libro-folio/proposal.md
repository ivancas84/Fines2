# Proposal

## Why

El libro y el folio del título se anotan hoy en un documento de Google Drive y, a veces, a mano en la ficha. `alumno.libro` y `alumno.folio` ya existen, pero no hay un contador ni una forma de tomar el siguiente número sin pisar una asignación ya cargada. El JSON del ABC tampoco los exporta.

## What Changes

- Una tabla `configuracion_libro_folio`, de una sola fila, con el último libro y el último folio ya utilizados.
- Una pantalla en Herramientas para ver y grabar ese último número, una sola vez al empezar y cuando haga falta corregirlo.
- En `/personas/{id}/alumno`, un botón «Asignar Libro y Folio» que llama a `POST /personas/{id}/alumno/asignar-libro-folio`.
- La asignación toma el mayor par numérico entre el contador y `alumno`, avanza el folio hasta 200 y pasa al libro siguiente. Es transaccional y no pisa un par ya cargado.
- `abc.json` agrega `alumno.libro` y `alumno.folio`. Si no hay valor, exporta `""`.
- Script de migración para MariaDB 10.6, ejecutable en phpMyAdmin, y la tabla documentada en `doc/fines.sql` y en el glosario.

## Capabilities

### New Capabilities

- `libro-folio`: contador de una fila, pantalla de administración y asignación del siguiente libro y folio en la ficha del alumno.

### Modified Capabilities

- `exportacion-abc`: el objeto `alumno` del JSON incluye `libro` y `folio`.
- `glosario-entidades`: el glosario incorpora la tabla `configuracion_libro_folio`. No agrega claves foráneas.

## Impact

- `fines-standalone`: ruta en `public/index.php`, `AlumnoController`, `HerramientasController`, un repositorio nuevo para el contador y la asignación, `resources/views/alumnos/show.php`, `resources/views/herramientas/index.php`, una vista nueva y `AbcExport`.
- `doc/fines.sql`, `doc/glosario.md` y el script de este cambio.
- El volcado de producción `temp/planfi10_20204.sql` se usó solo para mirar los datos. No se importa ni se modifica.
- `wp/` y `src/Fines2/` quedan fuera. La extensión de Chrome no se modifica: solo recibe las dos claves nuevas.

## Alcance

Confirmado por el pedido y por el código actual:

- `alumno.libro` y `alumno.folio` ya existen. Son `varchar(45)` NULL. El formulario de `/personas/{id}/alumno` ya los edita y `AlumnoRepository::save` ya los guarda. No hay tabla de configuración de este contador. El menú de administración existente es Herramientas, visible para quien inició sesión. Guardar la ficha exige `canEdit` (`admin` u `operador`) y CSRF.
- `AbcExport::alumno` no emite libro ni folio. El glosario no define esos campos.
- En el volcado hay 7776 alumnos. 7722 tienen libro y folio vacíos. 54 tienen los dos campos con enteros, folio entre 1 y 200, sin ceros a la izquierda. Ninguno tiene solo uno de los dos campos. El mayor par es 8 / 48, en el alumno `688c360b37bee`. El par 5 / 15 está repetido en `60a50f68e9410` y `64108f82ee958`.
- También existe `alumno.libro_folio` (`varchar(255)`). Tres filas tienen texto ahí y libro y folio vacíos: `606f2e8458675` («libro 3 folio 3»), `60a50f68eb9d5` («2 33») y `60dde81b0cecc` («2 5»). El formulario de la ficha no edita esa columna.
- Si los dos campos ya tienen texto, se devuelven y no se consume un número. El siguiente par sale del mayor entre el contador y los pares numéricos de `alumno`, comparando primero libro y después folio. Con folio menor que 200 se suma uno. Con folio 200 se pasa al libro siguiente y folio 1. Los ejemplos 1/1 → 1/2, 1/199 → 1/200, 1/200 → 2/1 y 5/200 → 6/1 quedan fijos.
- La operación es una transacción con `SELECT ... FOR UPDATE` sobre la fila de configuración. Si el par calculado ya está en otro alumno, o si no se puede asignar con seguridad, se revierte y se muestra un error. No se borran ni se reescriben asignaciones manuales.
- Sin valores, el JSON exporta `""` en las dos claves. El resto del JSON no cambia.

Decisiones de esta propuesta, todavía no confirmadas por un pedido aparte:

- La migración crea la tabla vacía. La fila única la graba la pantalla la primera vez, con `id = 1`. Hasta ese momento la asignación responde que falta cargar el último número y no toca alumnos. Así se respeta `ultimo_folio` entre 1 y 200 y el caso de fila ausente, sin inventar un 0.
- No se agrega `UNIQUE (libro, folio)`. El duplicado histórico 5 / 15 haría fallar esa migración. La asignación igual rechaza un par que ya existe.
- Si el número calculado ya existe, no se busca el siguiente hueco libre. Se informa el conflicto y no se escribe nada.
- Un solo campo cargado es un error: no se completa el que falta ni se pisa el que está.
- Los dos campos con texto, aunque no sean numéricos, cuentan como asignación existente.
- El contador y el máximo de alumnos solo consideran pares en los que libro y folio son enteros, libro mayor o igual que 1 y folio entre 1 y 200. `libro_folio` no entra en la cuenta ni se rellena.
- El botón es un formulario propio, con CSRF, al lado de los dos campos. Lee y escribe la fila ya guardada. La respuesta es la misma ficha recargada, con mensaje, como el resto de los POST de esa pantalla.
- El botón y la pantalla del contador exigen `canEdit`. Quien no edita sigue pudiendo exportar el JSON.
- Los valores nuevos se guardan como texto del entero, sin ceros a la izquierda.

Fuera de alcance:

- Corregir el duplicado 5 / 15 o copiar `libro_folio` hacia `libro` y `folio`.
- Validar o impedir duplicados en el guardado manual de la ficha y del alta de persona.
- Ejecutar la migración en producción o en la base local.
- Cambiar la extensión, ProgramaFines, `wp/` o `src/Fines2/`.
