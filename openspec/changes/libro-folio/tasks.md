# Tasks

## 1. Esquema y glosario

- [x] 1.1 Crear `openspec/changes/libro-folio/migracion_configuracion_libro_folio.sql` con `configuracion_libro_folio` (`id` 1, `ultimo_libro` mayor o igual que 1, `ultimo_folio` de 1 a 200), sin fila inicial, y el índice no único `alumno_libro_folio_idx`. Verificar que el archivo no contiene `DELIMITER`, que cada sentencia termina en `;` y que no se ejecutó en ninguna base.
- [x] 1.2 Agregar la misma tabla y el mismo índice en `doc/fines.sql`. Verificar que el `CREATE TABLE` coincide con el script y que no se modifica `alumno.libro`, `alumno.folio` ni `alumno.libro_folio`.
- [x] 1.3 Documentar `configuracion_libro_folio` en `doc/glosario.md`, entre `comision_relacionada` y `contralor`, sin claves foráneas. Sumar una entidad y una tabla sin clave saliente en el resumen. Verificar que el número de claves foráneas del archivo queda igual y que el título «Las 45 claves foráneas documentadas están presentes» no se renombra.

## 2. Contador y asignación

- [x] 2.1 Extraer el paso de un par al siguiente y cubrir 1/1 → 1/2, 1/199 → 1/200, 1/200 → 2/1 y 5/200 → 6/1 con un test de `fines-standalone` que termine en éxito.
- [x] 2.2 Implementar en un repositorio la transacción de `specs/libro-folio/spec.md`: bloqueo de la fila `id = 1`, bloqueo del alumno, par ya cargado, un solo campo, fila ausente, colisión y escritura del texto sin ceros. Verificar que el método no llama a `AlumnoRepository::save` y que un fallo revierte alumno y contador.
- [x] 2.3 Agregar `GET` y `POST /herramientas/libro-folio` y la tarjeta en Herramientas, con `requireEdit` y CSRF. Verificar que un folio fuera de 1–200 no se guarda y que la primera vez inserta `id = 1` y la segunda actualiza esa misma fila.
- [x] 2.4 Agregar `POST /personas/{id}/alumno/asignar-libro-folio` y el botón «Asignar Libro y Folio» en un formulario propio de `resources/views/alumnos/show.php`. Verificar que no aparece sin alumno o sin permiso de edición, que redirige a la ficha y que no envía los demás campos del alumno.

## 3. Exportación ABC

- [x] 3.1 Agregar `libro` y `folio` al objeto `alumno` de `AbcExport`, con `""` si el campo es nulo o vacío. Verificar en `fines-standalone/tests/abc_export_ingreso.php` el par cargado, los dos vacíos y un solo campo, y que el resto de las claves del JSON de ese test no cambia.

## 4. Cierre de la implementación

- [x] 4.1 Ejecutar `php -l` sobre los PHP nuevos o modificados y `openspec validate --change libro-folio --strict`. Verificar que ambos terminan sin error. No correr la migración: ni en producción, ni sobre un `CREATE TABLE` reducido de `alumno`.
