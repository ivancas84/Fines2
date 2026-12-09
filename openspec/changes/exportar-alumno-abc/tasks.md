# Tasks

## 1. Código ABC en el plan

- [x] 1.1 Agregar `codigo_abc varchar(4) DEFAULT NULL` después de `pfid` en el `CREATE TABLE plan` de `doc/fines.sql`. Verificar que el `CREATE` conserva el resto de las columnas, el charset `utf8mb3` / `utf8mb3_spanish_ci` y que los `ALTER` de índices y claves de `plan` no se modifican.
- [x] 1.2 Crear `fines-standalone/database/2026-11-29_plan_codigo_abc.sql` que agregue la columna si no existe, liste `id` y `orientacion`, y asigne `723`, `724` o `4878` solo cuando una orientación corresponda a un único código. Verificar el script sobre una base desechable creada con el `CREATE TABLE plan` y el `PRIMARY KEY (id)` de `doc/fines.sql`, sin sacar columnas, nulls ni charset: `SHOW COLUMNS` muestra `codigo_abc` nullable y sin default distinto de NULL, y un caso con dos filas de la misma orientación no recibe código.

## 2. Armado del JSON

- [x] 2.1 Crear `FinesApp\Support\AbcExport` con el catálogo de `abc-extension/FORMATO_JSON.md`, los tres nombres de plan y el armado descrito en `design.md`. Verificar con un script PHP que cargue el autoload y falle si alguno de estos casos no coincide con `specs/exportacion-abc/spec.md`: DNI con puntos, sexo 1/2/3/vacío, fecha por partes y fecha inválida, nacionalidad argentina y otra, lugar único con provincia vacía, nota 8.00 exportada como entero 8, nota 7.50 redondeada a 8, solo CREC, equivalencia de ingreso 2/1 (1/1 y 1/2 sí, 2/1 no), sin año de ingreso, módulo 5, plan 723 sin clave `modulo`, «Problemática Social Contemporánea», «Economía Aplicada I», nombre sin coincidencia, mes y año desde `calificacion.fecha`, equivalencia sin fecha, materia de otro plan ausente, nota 6 vigente frente a nota 8 archivada, y `faltantes` de apellido y año.
- [x] 2.2 Agregar la consulta de solo lectura de las disposiciones del plan, con la calificación elegida en el orden de la matriz. Verificar que el SQL no contiene `INSERT`, `UPDATE` ni `DELETE`, y que `AbcExport` recibe `disposicion.id`, año, semestre, nombre de asignatura y `calificacion.fecha`.
- [x] 2.3 Tomar `mes` y `anio_aprobacion` de `calendario.fin` por `calificacion.curso` → `curso.comision` → `comision.calendario`, y usar `calificacion.fecha` cuando esa fecha no existe. Verificar que un fin 2022-08-19 gana sobre una fecha 2022-07-15, que sin calendario se usa la fecha de la calificación, y que sin ninguna de las dos ambos quedan `null`.

## 3. Ficha y descarga

- [x] 3.1 Registrar `GET /personas/{id}/alumno/abc.json` en `fines-standalone/public/index.php`, con sesión obligatoria y `Cache-Control: no-store`. Verificar con una petición sin cookie de sesión que responde redirigiendo a login y que no escribe en la base.
- [ ] 3.2 Mostrar «Exportar para ABC» en el encabezado de `resources/views/alumnos/show.php` solo si hay alumno, y hacer que el JavaScript liste `faltantes` antes de descargar `abc_{DNI}.json` o `abc_sin_dni.json`, copie el mismo texto al portapapeles y avise para pegarlo en la extensión. Verificar en el navegador, con un alumno real: el botón descarga el archivo, el aviso aparece si falta un dato y la descarga sigue, y la petición es un GET.

## 4. Integración

- [x] 4.1 Aplicar `2026-11-29_plan_codigo_abc.sql` en `planfi10_20204` y verificar con `SHOW COLUMNS FROM plan LIKE 'codigo_abc'` y un `SELECT` que los tres planes unívocos tengan `723`, `724` y `4878`.
- [x] 4.2 Exportar un alumno de cada plan que tenga código y guardar los JSON para revisión. Verificar que cada archivo es UTF-8, tiene `version` 1, las claves de `alumno` y `plan`, y una materia por disposición aprobada o equivalencia. No cargarlos en el ABC en esta tarea.

## Workflow follow-up

- Revisar con el desarrollador los JSON del punto 4.2 antes de pegarlos en la extensión del ABC.
- Archivar el cambio cuando se pida explícitamente, después de esa revisión.
