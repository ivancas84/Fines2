# Tasks

## 1. Script de producción

- [x] 1.1 Conservar `openspec/changes/planificacion-siguiente/migracion_planificacion_siguiente.sql` como único script. No copiarlo a `fines-standalone/database/` ni ejecutarlo. Verificar, leyéndolo, que no modifica `anio` ni `semestre`, que no pisa una `planificacion_siguiente` ya cargada, que el tramo 3/2 queda sin siguiente, y que un destino repetido o dos orígenes para el mismo destino no se asignan. Verificar que `inicial` se calcula después de esas relaciones, con referencias entrantes y no con el NULL de la propia siguiente, y que las consultas `con_anterior_marcadas_inicial` y `sin_anterior_marcadas_no_inicial` están en el script. El bloque A es de solo lectura y el procedimiento hace `SIGNAL` si `modulo` no se puede completar.

## 2. Esquema y glosario

- [x] 2.1 Actualizar `doc/fines.sql` con `modulo INT NOT NULL`, `planificacion_siguiente VARCHAR(45) NULL`, `inicial TINYINT(1) NOT NULL DEFAULT 0`, el índice único y la clave `planificacion_siguiente_FK`, los `CHECK` `planificacion_modulo_ck` y `planificacion_siguiente_distinta_ck`, y los triggers `planificacion_bi_modulo` y `planificacion_bu_modulo`. El alta del trigger deja `inicial` en 1. Conservar `anio` y `semestre`. Verificar que el `CREATE TABLE` y las restricciones coinciden con el bloque de esquema del script, sin `IF NOT EXISTS` ni `DELIMITER`.

- [x] 2.2 Actualizar la entrada de Planificación en `doc/glosario.md`: `planificacion_siguiente` opcional, como máximo una planificación nombra a cada destino, año y semestre siguen identificando el período, e `inicial` es 1 cuando ninguna otra fila la nombra como siguiente. `inicial` no suma una clave. Sumar uno al número de claves que el archivo tenga en ese momento por `planificacion_siguiente`. Si `alumno.planificacion_ingreso` ya está escrito, conservarlo. No renombrar el escenario «Las 45 claves foráneas documentadas están presentes».

## 3. Aplicación

- [x] 3.1 Hacer que `ComisionRepository::generarSiguiente` use `planificacion.planificacion_siguiente` y deje de buscar una planificación por año y semestre. Si la referencia es NULL en el tramo 3/2, mantener el aviso de que no hay tramo siguiente. Si es NULL por otra causa, no crear la comisión e informar que no hay una planificación siguiente asignada. Quitar `tramoSiguiente` si ya no tiene usos. Verificar con `php -l` sobre ese archivo, desde `fines-standalone`. No iniciar Laragon. Si MySQL ya escucha y las columnas existen, probar en el navegador una comisión con siguiente y una de 3/2. Si no, dejar esa prueba pendiente y no marcar la tarea completa.

- [x] 3.2 Ordenar y comparar períodos de `planificacion` con `modulo` en `PlanificacionRepository::opciones`, en los `ORDER BY` de `CalificacionRepository` y `ComisionRepository` que usan `planificacion.anio` y `planificacion.semestre`, y en el filtro `CONCAT(planificacion.anio, planificacion.semestre) >= tramo`. Un año de ingreso vacío sigue incluyendo desde el primer tramo. Los rótulos siguen mostrando año y semestre. No cambiar el orden de `calendario`, el módulo de materia de ABC ni la columna `modulo` del archivo de alumnos. Verificar con `php -l` de los archivos tocados.

## Workflow follow-up

- Correr `migracion_planificacion_siguiente.sql` en MariaDB 10.6 solo cuando se pida, con el cliente `mariadb` y después de copiar `planificacion`.
- Archivar el cambio solo cuando se pida, después de revisar que el glosario no pisa las claves de `alumno-planificacion`.
