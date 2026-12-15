# Proposal

## Why

Cargar las materias aprobadas de un alumno en el Sistema Provincial de Títulos (ABC) se hace a mano. La extensión de `abc-extension` ya acepta un JSON versión 1, pero la ficha del alumno en `fines-standalone` no lo genera.

El resultado esperado es un botón **Exportar para ABC** en `/personas/{id}/alumno` que arme ese JSON para el alumno abierto, avise si falta un dato obligatorio y lo copie al portapapeles. El clic solo lee y no descarga un archivo.

## What Changes

- Botón en la ficha del alumno, visible para quien ya puede ver esa ficha. No exige permiso de edición.
- Copia al portapapeles el JSON (UTF-8, `version: 1`) con `alumno`, `plan` y las materias aprobadas, y muestra el aviso de pegarlo en la extensión. No descarga un archivo ni lo envía a ningún servidor externo.
- Si faltan DNI, apellido, nombre, plan con código ABC, o el año de cursada de alguna materia exportada, un aviso lista lo que falta y la copia sigue disponible.
- Columna `plan.codigo_abc` con los tres códigos confirmados (723, 724, 4878), para no resolver el plan por el nombre en cada exportación.
- Columnas `disposicion.codigo_abc` y `disposicion.codigo_abc_2`, con el id de cada materia en el ABC. Un script las agrega y carga los pares ya cruzados. No se agrega `plan.codigo_abc_2`: el segundo id es de la disposición, no del plan.
- Nombres de materia del catálogo de `abc-extension/FORMATO_JSON.md` cuando la asignatura coincide, sin reescribir números ni números romanos. Si la disposición tiene código, el nombre sale de ese código.

## Alcance

Dentro:

- La ficha `/personas/{id}/alumno` y la lectura de persona, alumno, plan, planificación, disposición, asignatura y calificación.
- Los tres planes que la extensión soporta hoy.
- Solo materias aprobadas de ese plan, incluidas las equivalencias con el formato indicado.

Fuera:

- Escribir o corregir notas, personas o planes desde el botón.
- Cargar el JSON en el ABC (queda como prueba manual posterior).
- Planes distintos de 723, 724 y 4878.
- Pantalla para editar `codigo_abc` a mano.
- Un campo con varios códigos separados por coma.
- Constancias, ProgramaFines y el resto de la ficha.

## Requisitos confirmados

- El botón no modifica la base.
- `alumno` incluye `tipo_documento`, `dni`, `apellido`, `nombre`, `sexo` (`F`, `M` o `X`), `fecha_nacimiento` (`AAAA-MM-DD`), `nacionalidad`, `ciudad_nacimiento` y `provincia_nacimiento`. Lo que no está cargado va como `""` o `null`, con la clave presente.
- `plan.codigo_abc`: FINES 2 Ciencias Sociales `723`, FINES 2 Gestión y Administración `724`, 01 DEJAyAM Ciencias Sociales `4878`.
- Cada materia del JSON lleva `id_planfines`, `anio`, `modulo` (solo DEJAyAM, M1 a M6), `nombre`, `calificacion`, `condicion`, `mes`, `anio_aprobacion`, `establecimiento` y `codigo_abc` de esa materia.
- Una disposición con un solo código produce una entrada. Una disposición con `codigo_abc` y `codigo_abc_2` produce dos entradas, con la misma calificación.
- `calificacion` es un entero (`7`, `8`) o el texto `APROBADO`. En Fines la nota se carga entera; no se exporta `7.5`.
- Equivalencia: `condicion` `EQUIVALENCIA`, `calificacion` `APROBADO`, `establecimiento` `DISP. N° 21/22`.
- El aviso previo no bloquea la copia. El botón no descarga un archivo. Confirmado el 2026-12-10.

## Decisiones confirmadas

Quedaron confirmadas el 2026-12-02. Ya no están pendientes de revisión.

- **Año de cursada.** `anio` del JSON es `planificacion.anio` (1, 2 o 3). No es `calendario.anio`.
- **Módulo DEJAyAM.** Si la disposición tiene los dos códigos, la primera entrada es el módulo impar del año (`(anio - 1) * 2 + 1`) y la segunda el par (`(anio - 1) * 2 + 2`). El semestre no elige el módulo: año 1 sale M1 y M2, año 2 sale M3 y M4, año 3 sale M5 y M6. En 723 y 724 no se envía `modulo`.
- **Aprobada.** Igual que la ficha: `nota_final >= 7` o `crec >= 4`. Si hay `nota_final` aprobada, se exporta ese valor como entero JSON (`8.00` → `8`). Si el valor guardado tuviera decimales, se redondea al entero más cercano. Si solo aprueba por CREC, `calificacion` es ese CREC como entero (`4.00` → `4`). Confirmado el 2026-12-10. La equivalencia sigue en texto `APROBADO`.
- **Equivalencia.** No hay columna. Los tramos habituales son `1/1`, `1/2`, `2/1`, `2/2`, `3/1` y `3/2`. Es equivalencia la disposición cuyo tramo es anterior al de ingreso. Con `anio_ingreso` 2 y `semestre_ingreso` 1, `1/1` y `1/2` son equivalencia; `2/1` no. Se exporta aunque no tenga nota, y reemplaza la nota si la hubiera.
- **Mes y año de aprobación.** Salen de `calendario.fin` cuando la calificación tiene curso (`calificacion.curso` → `curso.comision` → `comision.calendario`). Si esa fecha no está, salen de `calificacion.fecha`. Si ninguna es válida, van `null`. No se completan con el año del calendario solo ni con un mes fijo.
- **Lugar de nacimiento.** `lugar_nacimiento` va en `ciudad_nacimiento`. `provincia_nacimiento` es el texto guardado en `persona.provincia_nacimiento`, recortado, o `""` si está vacío. No se inventa a partir del lugar. Confirmado el 2026-12-10.
- **Nacionalidad.** Vacío queda `""`. Un texto que es Argentina (sin distinguir mayúsculas ni «argentino/a») va `ARGENTINA`. Cualquier otro texto no vacío va `OTRA`.
- **Sexo.** `1` → `M`, `2` → `F`, `3` → `X`. Otro valor o vacío va `""`. No se usa el default `F` de ProgramaFines.
- **Nombre del plan en el JSON.** El nombre recomendado de `FORMATO_JSON.md` según `codigo_abc`.
- **Nombre de materia.** Si la entrada tiene código, el nombre es el del catálogo para ese código. Si no tiene código, se compara sin mayúsculas ni tildes, exigiendo el mismo número arábigo o romano (`I`, `II`). Si hay una sola materia del catálogo para ese año (y módulo, en DEJAyAM), se exporta el nombre del catálogo. Si no hay coincidencia única, se exporta `asignatura.nombre` sin transformarlo. No se aplican sinónimos de la extensión.
- **Identidad de la materia.** `id_planfines` es `disposicion.id` en cada entrada, también cuando una disposición sale dos veces. `materias[].codigo_abc` es un solo id. Si hay varias calificaciones de la misma disposición, se elige la no archivada, luego la aprobada, luego la mayor `nota_final`, y esa nota se copia en las dos entradas.
- **Códigos de materia.** Confirmado el 2026-12-09. `disposicion.codigo_abc` y `disposicion.codigo_abc_2` son nulos o un id del ABC. En 723 y 724 solo va el primero. En 4878 van los dos, el de menor orden del listado en la primera columna. Las dos materias reciben la misma calificación. Los dos listados cruzados ese día no tienen códigos distintos. El script de carga forma parte de este cambio. No hay `plan.codigo_abc_2`.

## Capabilities

### New Capabilities

- `exportacion-abc`: exportación de solo lectura, desde la ficha del alumno, del JSON versión 1 que consume la extensión del ABC.

### Modified Capabilities

- Ninguna. `openspec/specs/` no tiene capacidades vigentes.

## Impact

- `fines-standalone`: ruta GET nueva, botón en `resources/views/alumnos/show.php`, lectura en repositorio y armado del JSON fuera de la vista.
- Base Fines: columna nullable `plan.codigo_abc` y carga inicial de los tres planes cuando la orientación identifique una sola fila. Columnas nulas `disposicion.codigo_abc` y `disposicion.codigo_abc_2`, con un script que las agrega y carga los 91 id confirmados. El volcado `doc/fines.sql` y los scripts en `fines-standalone/database/` deben coincidir. El cambio en curso `glosario-entidades-esquema` también toca `plan`; no hay que pisar sus claves foráneas ni las de `disposicion`.
- `abc-extension` queda como contrato de formato. No se modifica.
- Datos personales: la respuesta queda en el navegador de un usuario ya autenticado. No hay POST ni llamada a un servicio externo.

## Contexto revisado

`docs/glosario.md` no existe. `doc/glosario.md` está vacío. El vocabulario de alumno, plan, planificación, disposición, asignatura y calificación se tomó de `doc/fines.sql` y de la ficha actual. La planificación es un año y un semestre del plan; el calendario de la comisión es otra fecha. `lugar_nacimiento` y `provincia_nacimiento` son columnas distintas. No hay código ABC en el glosario, ni una marca persistida de equivalencia.
