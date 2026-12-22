# Tasks

## 1. Script de producción

- [x] 1.1 Conservar `openspec/changes/alumno-planificacion/migracion_alumno_planificacion.sql` como único script de la migración. No crear otro en `fines-standalone/database/` ni ejecutarlo. Verificar, leyéndolo, que un tramo repetido, una comisión ambigua y un plan sin coincidencia quedan en `alumno_planificacion_revision`, que el `UPDATE` no pisa un `planificacion_ingreso` ya cargado, y que el script no elimina `plan`, `anio_ingreso`, `semestre_ingreso` ni `alumno_plan_FK`.

## 2. Esquema documentado

- [x] 2.1 En `doc/fines.sql`, agregar `planificacion_ingreso varchar(45) NULL`, el índice `alumno_planificacion_ingreso_FK` y la clave foránea hacia `planificacion.id`. Conservar `plan`, `anio_ingreso`, `semestre_ingreso` y `alumno_plan_FK`. Verificar que el `CREATE` y los `ALTER` de `alumno` nombran las tres columnas viejas y la nueva.
- [x] 2.2 En `doc/glosario.md`, documentar la referencia opcional `alumno.planificacion_ingreso` y conservar `alumno.plan` en Alumno y en Plan. Agregar la referencia entrante en Planificación. Verificar que el glosario nombra las dos claves y que el total es 46.

## 3. Formulario y lecturas

- [x] 3.1 Reemplazar Plan, Año ing y Sem ing por un selector de planificación en `resources/views/personas/form.php` y en la sección Alumno de `resources/views/alumnos/show.php`. Guardar el id en `AlumnoRepository` y en los controladores de persona y de alumno, sin escribir `plan`, `anio_ingreso` ni `semestre_ingreso`. Un id inexistente no se guarda. Verificar en el navegador, si MySQL está levantado y la columna ya existe: elegir una planificación la vuelve a mostrar, y «Seleccione...» la deja vacía. Si MySQL no escucha, no iniciar Laragon y dejar esa verificación pendiente.
- [x] 3.2 Leer año y semestre desde la planificación vinculada en la nómina de la comisión, la matriz, el tramo de calificaciones y la importación de alumnos. La importación no vuelve a escribir las tres columnas. Verificar con una fila de nómina cuya planificación existe, que el alumno queda apuntando a ese id, y con una que no existe, que no se inventa una planificación.

## 4. Exportación ABC

- [x] 4.1 Hacer que `AbcExport` tome `anio_ingreso` y `semestre_ingreso` de la planificación recibida, con origen `ficha`, o los tres en `null` si no hay planificación. Quitar la deducción por la comisión más antigua. Actualizar `tests/abc_export_ingreso.php` y verificar que el script termina en cero.

## Workflow follow-up

- Correr `migracion_alumno_planificacion.sql` en MariaDB 10.6 solo cuando se pida, con una copia previa de `alumno`.
- Archivar el cambio cuando se pida, después de revisar el selector en el navegador.
