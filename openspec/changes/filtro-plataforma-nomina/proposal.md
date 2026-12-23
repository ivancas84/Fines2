# Proposal

## Why

La nómina que se pega en Cargar alumnos a veces trae filas que no hay que dar de alta. Hoy cualquier fila con documento se procesa, y una columna de control se ignora. Hace falta poder marcar, en la misma planilla, cuáles filas entran.

## What Changes

- La nómina acepta una columna opcional de filtro, con encabezado `plataforma`, `confirmado`, `conf` o `pf`.
- Si esa columna está en el encabezado y el valor de la fila es verdadero, la fila se procesa como hasta ahora.
- Si esa columna está y el valor es falso, la fila no se procesa: no se crea ni se actualiza persona, alumno ni vínculo con la comisión.
- Si la columna no está, se procesan todas las filas, igual que hoy.
- La pantalla de Cargar alumnos nombra esa columna entre las opcionales.
- `ingreso` es otro nombre de `anio_ingreso`. Un solo número busca la planificación del plan de la comisión con ese año y semestre 1. Dos números usan el primero como año y el segundo como semestre. `2°1C` es año 2 y semestre 1.
- Si `modulo` trae un entero y el ingreso está vacío, se busca la planificación del mismo plan con `planificacion.modulo` igual a ese entero. No hay un máximo: 7 se compara igual que 5.
- Si ingreso y módulo vienen los dos con valor, no se asigna planificación y no se marca Confirmado dirección.
- Confirmado dirección queda marcado solo cuando esa búsqueda devuelve una única planificación.

## Capabilities

### New Capabilities

- `carga-alumnos-comision`: carga de alumnos en una comisión desde la nómina pegada, incluido el filtro opcional de plataforma y la planificación de ingreso por `ingreso` o por `modulo`.

### Modified Capabilities

- Ninguna. Las specs vigentes no describen esta pantalla.

## Alcance

Confirmado:

- Los encabezados aceptados son `plataforma`, `confirmado`, `conf` y `pf`.
- Un valor verdadero, del estilo `1`, `sí`, `s`, `Si`, `Sí`, `SI` o `true`, habilita la fila.
- Un valor equivalente a falso deja la fila sin procesar.
- Sin la columna, entran todas las filas.
- `ingreso` y `anio_ingreso` son la misma columna. Un número es el año y el semestre 1. Dos números son año y semestre, en ese orden.
- `modulo` con un entero busca `planificacion.modulo` en el plan de la comisión, sin un tope numérico.
- Ingreso y módulo con valor a la vez no asignan planificación.
- Confirmado dirección se marca solo si la búsqueda devuelve una única planificación.

Supuestos de este plan, a revisar al aprobar:

- Celda vacía, `0`, `no`, `falso` y `false` son falso.
- La palabra `verdadero` es verdadero. La lectura booleana que ya usan `tiene_dni` y el resto de las banderas trata una `v` inicial como falso; este filtro no hereda ese caso.
- Un texto que no es verdadero ni uno de esos falsos explícitos también se toma como falso y la fila no entra.
- Esas filas no son un error, no consumen el DNI para el control de duplicados y aparecen en el informe como omitidas.
- La columna de plataforma no escribe `alumno.confirmado_direccion`. Ese campo queda marcado solo cuando la búsqueda de planificación devuelve una única fila.
- `plataforma`, `confirmado`, `conf` y `pf` son nombres de columna de la planilla. No son una entidad nueva ni redefinen planificación, alumno ni comisión.

## Fuera de alcance

- Subir un archivo Excel o leer CSV con comas.
- Cambiar el alta de persona, el estado Ingresante o Incorporado, ni el `activo = 0`.
- Activar alumnos. Sigue siendo el paso Reactivar alumnos.
- Cambiar cómo se leen `tiene_dni`, `tiene_partida`, `tiene_constancia`, `tiene_certificado` y `previas_completas`.
- Guardar el texto de la columna en la base.

## Impact

- `fines-standalone/app/Support/AlumnosComisionParser.php`: reconocer los cuatro encabezados como un mismo campo.
- `fines-standalone/app/Repositories/AlumnosComisionImportRepository.php`: saltear la fila en falso y resolver la planificación por ingreso o por módulo.
- `fines-standalone/app/Repositories/PlanificacionRepository.php`: buscar por `planificacion.modulo` en el plan de la comisión.
- `fines-standalone/resources/views/comisiones/cargar_alumnos.php`: explicar el filtro, el ingreso y el módulo.
- No hay migración ni cambio de esquema.

Una nómina que ya traiga una de esas columnas, hoy ignorada, pasa a filtrar filas. Una nómina sin esa columna no cambia.
