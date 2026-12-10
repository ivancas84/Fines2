# Tasks

## 1. Código ABC en el plan

- [x] 1.1 Agregar `codigo_abc varchar(4) DEFAULT NULL` después de `pfid` en el `CREATE TABLE plan` de `doc/fines.sql`. Verificar que el `CREATE` conserva el resto de las columnas, el charset `utf8mb3` / `utf8mb3_spanish_ci` y que los `ALTER` de índices y claves de `plan` no se modifican.
- [x] 1.2 Crear `fines-standalone/database/2026-11-29_plan_codigo_abc.sql` que agregue la columna si no existe, liste `id` y `orientacion`, y asigne `723`, `724` o `4878` solo cuando una orientación corresponda a un único código. Verificar el script sobre una base desechable creada con el `CREATE TABLE plan` y el `PRIMARY KEY (id)` de `doc/fines.sql`, sin sacar columnas, nulls ni charset: `SHOW COLUMNS` muestra `codigo_abc` nullable y sin default distinto de NULL, y un caso con dos filas de la misma orientación no recibe código.

## 2. Armado del JSON

- [x] 2.1 Crear `FinesApp\Support\AbcExport` con el catálogo de `abc-extension/FORMATO_JSON.md`, los tres nombres de plan y el armado descrito en `design.md`. Verificar con un script PHP que cargue el autoload y falle si alguno de estos casos no coincide con `specs/exportacion-abc/spec.md`: DNI con puntos, sexo 1/2/3/vacío, fecha por partes y fecha inválida, nacionalidad argentina y otra, lugar único con provincia vacía, nota 8.00 exportada como entero 8, nota 7.50 redondeada a 8, solo CREC, equivalencia de ingreso 2/1 (1/1 y 1/2 sí, 2/1 no), sin año de ingreso, módulo 5, plan 723 sin clave `modulo`, «Problemática Social Contemporánea», «Economía Aplicada I», nombre sin coincidencia, mes y año desde `calificacion.fecha`, equivalencia sin fecha, materia de otro plan ausente, nota 6 vigente frente a nota 8 archivada, y `faltantes` de apellido y año.
- [x] 2.2 Agregar la consulta de solo lectura de las disposiciones del plan, con la calificación elegida en el orden de la matriz. Verificar que el SQL no contiene `INSERT`, `UPDATE` ni `DELETE`, y que `AbcExport` recibe `disposicion.id`, año, semestre, nombre de asignatura y `calificacion.fecha`.
- [x] 2.3 Tomar `mes` y `anio_aprobacion` de `calendario.fin` por `calificacion.curso` → `curso.comision` → `comision.calendario`, y usar `calificacion.fecha` cuando esa fecha no existe. Verificar que un fin 2022-08-19 gana sobre una fecha 2022-07-15, que sin calendario se usa la fecha de la calificación, y que sin ninguna de las dos ambos quedan `null`.

## 3. Ficha y copia

- [x] 3.1 Registrar `GET /personas/{id}/alumno/abc.json` en `fines-standalone/public/index.php`, con sesión obligatoria y `Cache-Control: no-store`. Verificar con una petición sin cookie de sesión que responde redirigiendo a login y que no escribe en la base.
- [x] 3.2 Mostrar «Exportar para ABC» en el encabezado de `resources/views/alumnos/show.php` solo si hay alumno, y hacer que el JavaScript liste `faltantes` antes de copiar el JSON al portapapeles y avise para pegarlo en la extensión. No descarga un archivo. Verificar: si faltan datos, el aviso deja cancelar o copiar igual; si el portapapeles funciona, queda el JSON y no hay descarga; si falla, se avisa y tampoco hay descarga. La petición es un GET.

## 4. Integración

- [x] 4.1 Aplicar `2026-11-29_plan_codigo_abc.sql` en `planfi10_20204` y verificar con `SHOW COLUMNS FROM plan LIKE 'codigo_abc'` y un `SELECT` que los tres planes unívocos tengan `723`, `724` y `4878`.
- [x] 4.2 Exportar un alumno de cada plan que tenga código y guardar los JSON para revisión. Verificar que cada archivo es UTF-8, tiene `version` 1, las claves de `alumno` y `plan`, y una materia por disposición aprobada o equivalencia. No cargarlos en el ABC en esta tarea.

## 5. Códigos de materia en la disposición

- [x] 5.1 Agregar `codigo_abc varchar(6) DEFAULT NULL` y `codigo_abc_2 varchar(6) DEFAULT NULL` después de `horas_catedra` en el `CREATE TABLE disposicion` de `doc/fines.sql`. Verificar que el `CREATE` conserva el resto de las columnas, el default de `horas_catedra`, el charset `utf8mb3` / `utf8mb3_spanish_ci` y que los `ALTER` de índices y claves de `disposicion` no se modifican. No agregar `plan.codigo_abc_2`.
- [x] 5.2 Crear `fines-standalone/database/2026-12-09_disposicion_codigo_abc.sql` que agregue las dos columnas si no existen y asigne los 91 id de `design.md`. Verificar el script sobre una base desechable creada con el `CREATE TABLE disposicion` y su `PRIMARY KEY` de `doc/fines.sql`, sin sacar columnas, nulls, defaults ni charset: `SHOW COLUMNS` muestra las dos columnas nullable, `2023031001` queda `206350` / `206786` y `60b3abb31c5bf` queda `26744` con `codigo_abc_2` NULL. El script no contiene cambios sobre `plan`.
- [x] 5.3 Aplicar ese script en `planfi10_20204` y verificar con `SHOW COLUMNS FROM disposicion` y un `SELECT` de `2023031001` y `60b3abb31c5bf`.
- [x] 5.4 Hacer que `AbcExport` emita una entrada por código, con la misma calificación en las dos, `codigo_abc` de un solo id, módulo `(anio - 1) * 2 + 1` y `+ 2` en 4878, y el nombre del catálogo de ese código. Actualizar la verificación PHP de 2.1 en lo que esta regla cambia: deja de exigir `codigo_abc` null, una sola materia por disposición y el módulo solo desde el semestre. Verificar el caso `2023031001` con nota 8, el caso `60b3abb327866` con un solo código y una disposición sin códigos.

## Workflow follow-up

- Revisar con el desarrollador los JSON del punto 4.2 antes de pegarlos en la extensión del ABC. Esos JSON son anteriores a los códigos de disposición: 2.1 y 4.2 hay que volver a mirarlos al cerrar 5.4, porque ahora una disposición de 4878 sale como dos materias y `codigo_abc` ya no queda siempre en `null`.
- Archivar el cambio cuando se pida explícitamente, después de esa revisión.
