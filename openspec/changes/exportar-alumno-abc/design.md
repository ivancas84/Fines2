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
- El aviso de faltantes ocurre antes de copiar y no impide la copia.
- El botón no descarga un archivo. El JSON queda en el portapapeles.
- El código ABC del plan queda en la fila del plan.
- El id de cada materia del ABC queda en la disposición, en una o dos columnas.

**Non-Goals:**

- Pantalla para editar `codigo_abc`.
- Incorporar PHPUnit.
- Leer `FORMATO_JSON.md` en cada request.
- Entrar al sitio del ABC durante la implementación.

## Decisions

### 1. GET de previsualización y copia en el navegador

`GET /personas/{id}/alumno/abc.json` exige sesión y responde `application/json` con `Cache-Control: no-store`. El cuerpo es de la aplicación, no el archivo final:

```json
{ "faltantes": ["Apellido"], "nombre_archivo": "abc_41234567.json", "contenido": { "version": 1 } }
```

El botón no envía formulario. El JavaScript pide ese GET, muestra la lista si `faltantes` no está vacío y, al continuar, copia `JSON.stringify(contenido, null, 2)` al portapapeles. No crea un `Blob` ni dispara una descarga. `nombre_archivo` sigue en la respuesta y la pantalla no lo usa. El servidor no recibe otro POST.

Se eligió un GET porque la operación no cambia datos y el aviso necesita el JSON antes de copiarlo. Un POST no aporta CSRF útil y sugeriría una escritura.

### 2. Lectura y armado separados

Una consulta nueva en `CalificacionRepository` (o un repositorio de exportación que la concentre) devuelve las disposiciones del plan del alumno, la planificación y, si existe, la calificación elegida con el mismo orden que la matriz: no archivada, aprobada, mayor `nota_final`, id descendente.

`FinesApp\Support\AbcExport` recibe esos arreglos y devuelve `faltantes`, `nombre_archivo` y `contenido`. No abre la base ni escribe archivos. El catálogo de materias y los tres nombres de plan viven en esa clase, copiados de `abc-extension/FORMATO_JSON.md`.

La vista solo imprime el botón. Así se puede comprobar el JSON con un script PHP que cargue el autoload, sin navegador y sin tocar filas.

### 3. Columna `plan.codigo_abc`

`VARCHAR(4) NULL` después de `pfid`, sin valor por defecto y sin clave foránea. Los valores usados son `723`, `724` y `4878`. Cualquier otro valor se trata como plan no soportado: se exporta `codigo_abc: null` y entra en `faltantes`.

No hay CHECK en la base para no acoplar el rollback a una restricción. La exportación es la que filtra.

Alternativa descartada: resolver el código por `orientacion` en cada clic. El pedido pide guardarlo en el plan, y la orientación es corta y puede repetirse.

### 4. Columnas `disposicion.codigo_abc` y `disposicion.codigo_abc_2`

`VARCHAR(6) NULL`, después de `horas_catedra`, sin valor por defecto y sin clave foránea. Cada una guarda un id de materia del ABC o queda vacía. No se guarda una lista separada por coma: la extensión busca `materias[].codigo_abc` como un solo id de fila.

Una disposición de 723 o 724 tiene solo `codigo_abc`. Una de 4878 tiene los dos. El primero es el de menor orden del listado cruzado el 2026-12-09 (M1, M3 o M5). El segundo es el par (M2, M4 o M6).

La exportación arma una entrada de `materias` por columna con valor. Las dos copian la misma calificación, condición, mes, año y establecimiento. `id_planfines` es el id de la disposición en ambas. El módulo de DEJAyAM sale del año y de cuál columna es, no del semestre: primera `(anio - 1) * 2 + 1`, segunda `(anio - 1) * 2 + 2`. El nombre de una entrada con código es el del catálogo para ese código.

No se agrega `plan.codigo_abc_2`. Ese nombre mezclaría el código del plan (723, 724, 4878) con el id de una materia. El segundo id cambia en cada disposición.

Alternativa descartada: una tabla hija. Alcanza con dos columnas porque el máximo confirmado es dos códigos.

### 5. Coincidencia de nombres

Para comparar, se pasa a mayúsculas, se quitan tildes y se colapsan espacios. Los tokens que son un entero o los romanos `I` o `II` tienen que ser iguales. El resto de las palabras también. En DEJAyAM la candidata tiene que ser del mismo módulo. Si queda una sola materia del catálogo, se usa su texto original, con tildes y romanos como en la tabla. Si no, se usa `asignatura.nombre`.

No se reemplaza Inglés por Lengua Adicional ni se convierte `II` en `2`. Eso ya lo intenta la extensión y el pedido pide no cambiar esos números.

### 6. Tramo de equivalencia y nota entera

Se reutiliza la comparación de cadenas de `tramoIngresoShort`, no una comparación numérica nueva. Año 2 y semestre 1 producen tramo `21`, así que `11` y `12` quedan antes y `21` no. Año 2 y semestre vacío también producen `21`. Así la exportación y la matriz no se contradicen.

`nota_final` aprobada se exporta con `round` a entero JSON. `8.00` sale `8`. Un `7.50` guardado sale `8`, porque Fines no carga medios puntos y el ABC no debe recibir `7.5` desde esta exportación. Si solo aprueba por CREC, se exporta ese CREC con el mismo redondeo. La equivalencia sigue como texto `APROBADO`.

`mes` y `anio_aprobacion` salen de `calendario.fin` de la fila elegida, por `calificacion.curso` → `curso.comision` → `comision.calendario`. Si no hay curso o `fin` no es una fecha válida, se usa `calificacion.fecha`. La equivalencia sin fila deja los dos en `null`. No se arma el mes con `calendario.anio` ni con el semestre. `provincia_nacimiento` es el texto guardado, recortado, o `""`.

### 7. Dónde va el botón

En el encabezado de la ficha, junto a Volver, solo si hay registro de alumno. No se mezcla con «Sincronizar Calificaciones», que sí escribe.

## Risks / Trade-offs

- [La orientación real no coincide con las etiquetas del pedido] → El script muestra las filas y actualiza solo cuando una etiqueta corresponde a un único código. Si hay dos candidatas, no asigna y el aviso de exportación va a nombrar el plan.
- [`glosario-entidades-esquema` también altera `plan`] → Esta migración solo agrega la columna. No toca índices ni claves foráneas.
- [CREC exportado como número] → El ABC lo carga en la nota decimal. Es el número guardado en `crec`, redondeado. La equivalencia no usa ese camino y sigue como `APROBADO`.
- [Provincia de nacimiento vacía en la base] → El JSON manda `""`. No se completa con `lugar_nacimiento` ni con `Buenos Aires`: ese texto por defecto es solo de la pantalla.
- [Tramo comparado como texto] → Vale para años 1, 2 y 3, que son los de estos planes. Un año de dos dígitos ordenaría mal, igual que la matriz actual.
- [`ESTE ESTABLECIMIENTO` mide 20 caracteres, el máximo del ABC] → Se envía tal cual, sin agregado.
- [Datos personales en una respuesta JSON] → Solo con sesión y `no-store`. El texto queda en el portapapeles del navegador. No se descarga un archivo ni se registra el cuerpo.
- [El catálogo copiado puede quedar viejo si cambia `FORMATO_JSON.md`] → El archivo de catálogo cita ese documento. Actualizarlo es parte de tocar los nombres.
- [Una nota de DEJAyAM llena dos materias del ABC] → Es la correspondencia confirmada: la disposición representa los dos módulos del año. Las dos entradas llevan la misma calificación.
- [Dos entradas comparten `id_planfines`] → La extensión asocia primero por `codigo_abc`. Las dos entradas tienen códigos distintos, así que no pisan la misma fila.

## Migration Plan

1. Agregar `codigo_abc` al `CREATE TABLE plan` de `doc/fines.sql`, sin mover las claves del otro cambio.
2. Script nuevo `fines-standalone/database/2026-11-29_plan_codigo_abc.sql`: `ADD COLUMN` si no existe, `SELECT` de `id` y `orientacion`, y `UPDATE` solo de las filas unívocas.
3. Aplicarlo a `planfi10_20204` con el cliente de XAMPP.
4. Rollback de esa columna: `ALTER TABLE plan DROP COLUMN codigo_abc`. No hay datos de negocio previos en esa columna.
5. Agregar `codigo_abc` y `codigo_abc_2` al `CREATE TABLE disposicion` de `doc/fines.sql`, sin mover claves ni índices.
6. Script nuevo `fines-standalone/database/2026-12-09_disposicion_codigo_abc.sql`: agrega las dos columnas si no existen y asigna los id de abajo. No toca `plan` y no crea `plan.codigo_abc_2`.
7. Rollback de las columnas de disposición: `ALTER TABLE disposicion DROP COLUMN codigo_abc_2, DROP COLUMN codigo_abc`.

La base de prueba de cada columna tiene que ser el `CREATE TABLE` del volcado, con sus nulls, defaults y el charset de la tabla, no un `CREATE TABLE` reducido.

Pares confirmados, sin diferencia entre los dos listados. `codigo_abc_2` vacío en 723 y 724.

| disposición | codigo_abc | codigo_abc_2 |
|---|---|---|
| 2023031001 | 206350 | 206786 |
| 2023031002 | 206779 | 206789 |
| 2023031003 | 206778 | 206788 |
| 2023031004 | 206780 | 206790 |
| 2023031005 | 206781 | 206791 |
| 202306222017 | 206784 | 206794 |
| 202306222018 | 206351 | 206787 |
| 202306222019 | 206782 | 206792 |
| 202306222020 | 206785 | 206795 |
| 202306222021 | 206783 | 206793 |
| 2024020901 | 206796 | 206807 |
| 2024020902 | 206801 | 206812 |
| 2024020903 | 206798 | 206809 |
| 2024020904 | 206799 | 206810 |
| 2024020905 | 206804 | 206815 |
| 20240812401 | 206806 | 206817 |
| 20240812402 | 206797 | 206808 |
| 20240812403 | 206805 | 206816 |
| 20240812404 | 206800 | 206811 |
| 20240812405 | 206802 | 206813 |
| 20240812406 | 206803 | 206814 |
| 202502115501 | 206818 | 206924 |
| 202502115502 | 206822 | 206928 |
| 202502115503 | 206824 | 206930 |
| 202502115504 | 206821 | 206927 |
| 202502115505 | 206820 | 206926 |
| 202502115506 | 206823 | 206929 |
| 202502115507 | 206825 | 206931 |
| 202502115508 | 206819 | 206925 |
| 202502115509 | 206827 | 206933 |
| 202502115510 | 206826 | 206932 |
| 60b3abb3258d3 | 26709 | |
| 60b3abb326376 | 26693 | |
| 60b3abb326ded | 26717 | |
| 60b3abb327866 | 26715 | |
| 60b3abb3282e2 | 26706 | |
| 60b3abb30f652 | 27003 | |
| 60b3abb310515 | 26702 | |
| 60b3abb3110f8 | 26695 | |
| 60b3abb311ba6 | 26708 | |
| 60b3abb31265f | 26698 | |
| 60b3abb30bd9e | 26694 | |
| 60b3abb30cbb1 | 26701 | |
| 60b3abb30d69b | 26718 | |
| 60b3abb30e11d | 26714 | |
| 60b3abb30ebd9 | 26713 | |
| 60b3abb3130d5 | 26719 | |
| 60b3abb313b43 | 26704 | |
| 60b3abb314979 | 27001 | |
| 60b3abb315454 | 27002 | |
| 60b3abb315edd | 26712 | |
| 60b3abb30881c | 26703 | |
| 60b3abb3092d7 | 26720 | |
| 60b3abb309d4f | 27004 | |
| 60b3abb30a817 | 26707 | |
| 60b3abb30b2a3 | 26727 | |
| 60b3abb32fd53 | 26710 | |
| 60b3abb330847 | 26697 | |
| 60b3abb331690 | 26728 | |
| 60b3abb33219f | 26711 | |
| 60b3abb332c1b | 27000 | |
| 60b3abb321f33 | 26754 | |
| 60b3abb322a26 | 26736 | |
| 60b3abb32351c | 26735 | |
| 60b3abb323fb8 | 26751 | |
| 60b3abb324de5 | 26731 | |
| 60b3abb31e5de | 26746 | |
| 60b3abb31f059 | 26998 | |
| 60b3abb31fac3 | 26997 | |
| 60b3abb3206c3 | 26737 | |
| 60b3abb321441 | 26999 | |
| 60b3abb32c70f | 26742 | |
| 60b3abb32d30e | 26741 | |
| 60b3abb32ddbb | 26738 | |
| 60b3abb32e82c | 26762 | |
| 60b3abb32f29f | 26749 | |
| 60b3abb316ac9 | 26763 | |
| 60b3abb317d7b | 26733 | |
| 60b3abb318d81 | 26753 | |
| 60b3abb319881 | 26752 | |
| 60b3abb31a3f9 | 26732 | |
| 60b3abb2e7e44 | 26745 | |
| 60b3abb2e8e79 | 26739 | |
| 60b3abb2e9aec | 26765 | |
| 60b3abb2ea605 | 26748 | |
| 60b3abb2eb087 | 26740 | |
| 60b3abb31aeb8 | 26743 | |
| 60b3abb31b93a | 26747 | |
| 60b3abb31c5bf | 26744 | |
| 60b3abb31d0d8 | 26764 | |
| 60b3abb31db53 | 26734 | |

## Open Questions

Ninguna que cambie la spec o las tareas. Los textos de orientación se leen en el paso 2 de la migración.
