# Tasks

## 1. Columna en alumno

- [x] 1.1 Agregar `fines-standalone/database/2026-12-17_alumno_estado_abc.sql` que cree `alumno.estado_abc` `VARCHAR(32) NOT NULL DEFAULT 'SIN PROCESAR'` y un `CHECK` con `SIN PROCESAR`, `PROCESADO`, `PROCESAR NUEVAMENTE` y `REVISAR`, solo si la columna no existe. Copiar esa columna al `CREATE TABLE alumno` de `doc/fines.sql`. Verificar que el script nombra el `DEFAULT` y los cuatro textos, y que `doc/fines.sql` queda con la misma definición.
- [x] 1.2 Aplicar el script en `planfi10_20204` con el cliente MySQL de Laragon. Si el puerto 3306 no escucha, no iniciar Laragon: pedirle a quien opera que lo inicie y seguir cuando responda. Verificar en `information_schema` que la columna es `NOT NULL`, que el default es `SIN PROCESAR` y que el `CHECK` existe, y que ninguna fila quedó en `NULL` o en un valor fuera de la lista. No usar un `CREATE TABLE` reducido.

## 2. Ficha del alumno

- [x] 2.1 En la sección Alumno de `resources/views/alumnos/show.php`, agregar el combobox «Estado ABC» con los cuatro valores y el guardado seleccionado. Deshabilitarlo si no hay permiso de edición. Incluir el valor en `AlumnoController::saveAlumno` y en el `INSERT` y el `UPDATE` de `AlumnoRepository::save`. Si el valor no es uno de los cuatro, no guardar nada y avisar. Verificar en el navegador, con un alumno de prueba: la ficha abre en el valor guardado; elegir `PROCESADO` y guardar lo deja elegido y no cambia Observaciones; un POST con otro texto no cambia el estado ni el resto de los campos.
- [x] 2.2 Verificar que un alta que no envía `estado_abc` queda en `SIN PROCESAR` y que «Exportar para ABC» de un alumno `PROCESADO` no incluye ese texto en el JSON. Revertir el alumno de prueba a `SIN PROCESAR` al terminar.

## 3. Ver alumnos

- [x] 3.1 Seleccionar `alumno.estado_abc` en `ComisionRepository::alumnos` y mostrar la columna «Estado ABC» en la tabla local de `resources/views/comisiones/alumnos.php`, después de «Ingreso». No renombrar la columna «Estado» ni agregar la columna a la tabla de personas que están solo en ProgramaFines. Verificar en el navegador que un alumno `PROCESAR NUEVAMENTE` se lee en «Estado ABC» y que «Estado» sigue mostrando activo o el estado de la comisión.
- [x] 3.2 Agregar el filtro «Todos» más los cuatro estados, con «Todos» al abrir. Al elegir un estado, ocultar las filas locales que no coinciden y mostrar cuántas filas quedan sobre el total. Verificar en el navegador: al entrar se ven todos; con `SIN PROCESAR` se ocultan los `PROCESADO`; volver a «Todos» los muestra de nuevo.

## Workflow follow-up

- Archivar el cambio cuando se pida explícitamente, después de revisar la ficha y «Ver alumnos» en el navegador.
