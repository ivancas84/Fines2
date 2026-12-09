# Design

## Context

Ver `proposal.md` para el motivo. La ficha está en `AlumnoController::show` y `resources/views/alumnos/show.php`. Quien puede verla ya pasó por `requireLogin`. La edición usa otro permiso (`admin` u `operador`).

La ficha ya define dos reglas que esta exportación reutiliza, sin convertirlas en reglas nuevas:

- Aprobada: `nota_final >= 7` o `crec >= 4` (`alumnos/show.php`). La nota de Fines es entera: el JSON manda ese entero, no un decimal.
- Equivalencia confirmada: tramo `planificacion.anio` / `planificacion.semestre` anterior al ingreso. Los tramos habituales son `1/1`, `1/2`, `2/1`, `2/2`, `3/1` y `3/2`. Con ingreso `2/1`, `1/1` y `1/2` son equivalencia. Sin año de ingreso, el tramo de comparación es `11` y no hay equivalencias.

`plan` tiene `orientacion` de 45 caracteres y no tiene código ABC. `persona` guarda sexo 1/2/3, nacimiento en día, mes y año, y un solo `lugar_nacimiento`. `calificacion.fecha` es la única fecha de la nota. No hay suite de tests en `fines-standalone`.

El cambio `glosario-entidades-esquema` agrega claves foráneas de `plan` y no está aplicado. Esta columna no depende de esas claves.

MySQL no estaba levantado al escribir este diseño. Los textos reales de `plan.orientacion` se confirman en la migración, no se adivinan acá.

## Goals / Non-Goals

**Goals:**

- Un solo armado del JSON, sin SQL en la vista y sin escritura al usarlo.
- El aviso de faltantes ocurre antes del archivo y no impide descargarlo.
- El código ABC queda en la fila del plan.

**Non-Goals:**

- Pantalla para editar `codigo_abc`.
- Incorporar PHPUnit.
- Leer `FORMATO_JSON.md` en cada request.
- Entrar al sitio del ABC durante la implementación.

## Decisions

### 1. GET de previsualización y descarga en el navegador

`GET /personas/{id}/alumno/abc.json` exige sesión y responde `application/json` con `Cache-Control: no-store`. El cuerpo es de la aplicación, no el archivo final:

```json
{ "faltantes": ["Apellido"], "nombre_archivo": "abc_41234567.json", "contenido": { "version": 1 } }
```

El botón no envía formulario. El JavaScript pide ese GET, muestra la lista si `faltantes` no está vacío y, al continuar, arma el archivo con `JSON.stringify(contenido, null, 2)` y lo copia al portapapeles. El servidor no recibe otro POST.

Se eligió un GET porque la operación no cambia datos y el aviso necesita el JSON antes de guardar el archivo. Un attachment directo no deja mostrar la lista y seguir. Un POST no aporta CSRF útil y sugeriría una escritura.

### 2. Lectura y armado separados

Una consulta nueva en `CalificacionRepository` (o un repositorio de exportación que la concentre) devuelve las disposiciones del plan del alumno, la planificación y, si existe, la calificación elegida con el mismo orden que la matriz: no archivada, aprobada, mayor `nota_final`, id descendente.

`FinesApp\Support\AbcExport` recibe esos arreglos y devuelve `faltantes`, `nombre_archivo` y `contenido`. No abre la base ni escribe archivos. El catálogo de materias y los tres nombres de plan viven en esa clase, copiados de `abc-extension/FORMATO_JSON.md`.

La vista solo imprime el botón. Así se puede comprobar el JSON con un script PHP que cargue el autoload, sin navegador y sin tocar filas.

### 3. Columna `plan.codigo_abc`

`VARCHAR(4) NULL` después de `pfid`, sin valor por defecto y sin clave foránea. Los valores usados son `723`, `724` y `4878`. Cualquier otro valor se trata como plan no soportado: se exporta `codigo_abc: null` y entra en `faltantes`.

No hay CHECK en la base para no acoplar el rollback a una restricción. La exportación es la que filtra.

Alternativa descartada: resolver el código por `orientacion` en cada clic. El pedido pide guardarlo en el plan, y la orientación es corta y puede repetirse.

### 4. Coincidencia de nombres

Para comparar, se pasa a mayúsculas, se quitan tildes y se colapsan espacios. Los tokens que son un entero o los romanos `I` o `II` tienen que ser iguales. El resto de las palabras también. En DEJAyAM la candidata tiene que ser del mismo módulo. Si queda una sola materia del catálogo, se usa su texto original, con tildes y romanos como en la tabla. Si no, se usa `asignatura.nombre`.

No se reemplaza Inglés por Lengua Adicional ni se convierte `II` en `2`. Eso ya lo intenta la extensión y el pedido pide no cambiar esos números.

### 5. Tramo de equivalencia y nota entera

Se reutiliza la comparación de cadenas de `tramoIngresoShort`, no una comparación numérica nueva. Año 2 y semestre 1 producen tramo `21`, así que `11` y `12` quedan antes y `21` no. Año 2 y semestre vacío también producen `21`. Así la exportación y la matriz no se contradicen.

`nota_final` aprobada se exporta con `round` a entero JSON. `8.00` sale `8`. Un `7.50` guardado sale `8`, porque Fines no carga medios puntos y el ABC no debe recibir `7.5` desde esta exportación. Solo CREC sigue como texto `APROBADO`.

`mes` y `anio_aprobacion` salen de `calendario.fin` de la fila elegida, por `calificacion.curso` → `curso.comision` → `comision.calendario`. Si no hay curso o `fin` no es una fecha válida, se usa `calificacion.fecha`. La equivalencia sin fila deja los dos en `null`. No se arma el mes con `calendario.anio` ni con el semestre. `provincia_nacimiento` queda `""`.

### 6. Dónde va el botón

En el encabezado de la ficha, junto a Volver, solo si hay registro de alumno. No se mezcla con «Sincronizar Calificaciones», que sí escribe.

## Risks / Trade-offs

- [La orientación real no coincide con las etiquetas del pedido] → El script muestra las filas y actualiza solo cuando una etiqueta corresponde a un único código. Si hay dos candidatas, no asigna y el aviso de exportación va a nombrar el plan.
- [`glosario-entidades-esquema` también altera `plan`] → Esta migración solo agrega la columna. No toca índices ni claves foráneas.
- [CREC exportado como `APROBADO` pierde el número] → El CREC no es la nota de 4 a 10 del ABC. Mandarlo como número cargaría una nota equivocada.
- [Provincia de nacimiento siempre vacía] → No hay columna. La extensión la marca; inventar la provincia a partir de `lugar_nacimiento` sería un dato falso.
- [Tramo comparado como texto] → Vale para años 1, 2 y 3, que son los de estos planes. Un año de dos dígitos ordenaría mal, igual que la matriz actual.
- [`ESTE ESTABLECIMIENTO` mide 20 caracteres, el máximo del ABC] → Se envía tal cual, sin agregado.
- [Datos personales en una respuesta JSON] → Solo con sesión, `no-store`, y el archivo queda en el navegador. No se registra el cuerpo.
- [El catálogo copiado puede quedar viejo si cambia `FORMATO_JSON.md`] → El archivo de catálogo cita ese documento. Actualizarlo es parte de tocar los nombres.

## Migration Plan

1. Agregar `codigo_abc` al `CREATE TABLE plan` de `doc/fines.sql`, sin mover las claves del otro cambio.
2. Script nuevo `fines-standalone/database/2026-11-29_plan_codigo_abc.sql`: `ADD COLUMN` si no existe, `SELECT` de `id` y `orientacion`, y `UPDATE` solo de las filas unívocas.
3. Aplicarlo a `planfi10_20204` con el cliente de XAMPP.
4. Rollback: `ALTER TABLE plan DROP COLUMN codigo_abc`. No hay datos de negocio previos en esa columna.

La base de prueba de la columna tiene que ser el `CREATE TABLE plan` del volcado, con sus nulls y el charset de la tabla, no un `CREATE TABLE` reducido.

## Open Questions

Ninguna que cambie la spec o las tareas. Los textos de orientación se leen en el paso 2 de la migración.
