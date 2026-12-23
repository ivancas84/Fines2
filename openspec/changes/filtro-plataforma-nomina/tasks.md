# Tasks

## 1. Lectura de la columna

- [x] 1.1 Mapear `plataforma`, `confirmado`, `conf` y `pf` al mismo campo en `AlumnosComisionParser`, y exponer una función pura que diga si la fila se procesa: sin el campo, sí; con el campo, sí solo si `toBool` es verdadero o el texto recortado en minúsculas es `verdadero`. Verificar con un script en `fines-standalone/tests/` que cubra los alias, la columna repetida, la ausencia de columna, `1`, `s`, `Si`, `Sí`, `true`, `verdadero`, vacío, `0`, `no`, `falso` y `false`, sin abrir una base.
- [x] 1.2 Dejar `toBool` de las banderas del alumno como está. Verificar en el mismo script que `verdadero` no cambia el resultado de esa lectura para `tiene_dni`.

## 2. Omisión y pantalla

- [x] 2.1 En `AlumnosComisionImportRepository::import`, omitir la fila antes de validar el documento, de reservarlo como duplicado y de abrir la transacción. Sumar `omitidas`, no sumar error ni procesada, y registrar un mensaje informativo. Verificar con el script que el corte está antes de `beginTransaction` y que el informe nuevo tiene la clave `omitidas`.
- [x] 2.2 Mostrar las omitidas en `cargar_alumnos.php`, incluirlas en el aviso final y explicar en la ayuda que la columna es opcional, que un falso no se carga y que sin la columna entran todas. La ayuda no debe decir que esa columna confirma la dirección. Verificar que el HTML de la vista contiene esos cuatro encabezados y la aclaración, y que `confirmado_direccion` sigue asignándose solo junto con la planificación de ingreso.
- [x] 2.3 Correr `php -l` sobre los PHP tocados y el script de prueba, y `openspec validate filtro-plataforma-nomina --type change --strict`. Verificar que ambos terminan sin error.

## 3. Planificación de ingreso

- [x] 3.1 Mapear `ingreso` al mismo campo que `anio_ingreso` y exponer una función pura del tramo: un dígito es año y semestre 1, dos dígitos son año y semestre, `2°1C` es año 2 y semestre 1, y cero o más de dos dígitos no arman tramo. Si el ingreso está vacío y `modulo` empieza con dígito, el tramo es ese entero contra `planificacion.modulo`, incluido un valor mayor que 6. Si las dos celdas tienen valor, el resultado es conflicto. Verificarlo en `fines-standalone/tests/` sin base.
- [x] 3.2 En el repositorio, buscar por `idsPorTramo` cuando el tramo es año y semestre, y por plan más `planificacion.modulo` cuando el tramo es módulo. Asignar y marcar `confirmado_direccion` solo si hay un id. Con cero o varias, no elegir, no marcar un alumno nuevo y no apagar la marca de uno existente. Un conflicto avisa y no asigna. Verificar que el código ya no traduce el módulo a semestre por paridad.
- [x] 3.3 Explicar en la ayuda de `cargar_alumnos.php` el ingreso, el módulo y que las dos columnas no van juntas. Correr `php -l` sobre los PHP tocados y el script, y `openspec validate filtro-plataforma-nomina --type change --strict`.
