# Proposal

## Why

El procesamiento de títulos en el ABC se sigue de memoria o en Observaciones. Hace falta un estado propio del alumno, visible al revisar la nómina de una comisión, para distinguir quién falta procesar, quién ya se procesó y quién hay que volver a mirar.

## What Changes

- Combobox «Estado ABC» en la sección Alumno de la ficha, guardado con el resto de los datos del alumno.
- Valores permitidos: `SIN PROCESAR`, `PROCESADO`, `PROCESAR NUEVAMENTE` y `REVISAR`. El valor por defecto de los alumnos actuales y de los nuevos es `SIN PROCESAR`.
- Columna «Estado ABC» en «Ver alumnos» de cada comisión (`/comisiones/{id}/alumnos`), con un filtro por ese estado.
- Las notas siguen en el campo Observaciones que ya existe. No se agrega otro campo de notas.

## Capabilities

### New Capabilities

- `estado-abc-alumno`: estado de procesamiento de títulos en el ABC, en la ficha del alumno y en la nómina de la comisión.

### Modified Capabilities

- Ninguna. `exportacion-abc` no cambia: el JSON de «Exportar para ABC» no incluye este estado.

## Impact

- Tabla `alumno` en `planfi10_20204`, la ficha `/personas/{id}/alumno` y la pantalla «Ver alumnos».
- Los altas de alumno que no envían el estado quedan en `SIN PROCESAR` por el valor por defecto.
- La columna «Estado» que ya muestra la nómina es la de `alumno_comision` (activo o el estado de la inscripción en la comisión). No es este campo.
- `doc/glosario.md` no define «Estado ABC» ni lista las columnas de `alumno`. `alumno.estado_inscripcion` es otra columna y no se reutiliza.

## Alcance

Confirmado:

- El nombre visible es «Estado ABC».
- Los cuatro textos de arriba son los únicos valores, con `SIN PROCESAR` por defecto para filas actuales y nuevas.
- Se guarda con «Guardar alumno». Quien no puede editar no cambia el valor.
- En «Ver alumnos» se ve el estado de cada alumno de la comisión.
- Hay un filtro rápido. Incluye «Todos» y los cuatro estados, para poder dejar a la vista `SIN PROCESAR` o `PROCESAR NUEVAMENTE` sin ocultar la posibilidad de filtrar `PROCESADO` y `REVISAR`. «Todos» es el valor inicial.

Fuera de alcance:

- Editar el estado desde la nómina.
- Cambiar el estado al exportar el JSON o al sincronizar ProgramaFines.
- Un campo nuevo de observaciones.
- La tabla de alumnos que están solo en ProgramaFines.
- Otras pantallas de listado (comisiones, cursos, rindex).

Decisiones técnicas que cierra el diseño, no este pedido:

- Nombre y tipo de la columna, y cómo se rechaza un valor que no está en la lista.
- Si el filtro recarga la página o solo oculta filas ya cargadas.
