# Cargar alumnos: nómina pegada desde Excel

Exploración del flujo actual de `fines-standalone`, pantalla Comisión → Cargar alumnos (`GET`/`POST /comisiones/{id}/cargar-alumnos`). No propone un cambio.

Fecha: 2026-12-19.

## Qué hace la pantalla

No se sube un `.xlsx`. Se copian celdas en Excel y se pegan en el textarea `data`. Excel copia las celdas separadas por tabulador. Un CSV con comas, o un archivo guardado, no entra por esta pantalla.

La comisión tiene que existir y su planificación tiene que tener plan. Si el plan está vacío, el proceso entero se rechaza con «La comisión no tiene plan. No se pueden cargar alumnos.»

Cada fila de datos es una transacción propia. Una fila con error no deshace las anteriores.

```text
Excel (celdas) --copiar--> textarea (TSV)
        |
        v
AlumnosComisionParser
        |
        v
por fila: persona -> alumno -> alumno_comision
        |
        v
activo = 0
Reactivar alumnos es otro paso
```

Quien no puede editar ve el formulario deshabilitado. El POST exige permiso de edición y CSRF.

## Encabezados

La primera línea no vacía es el encabezado. El orden de las columnas no importa.

Normalización de cada encabezado:

- se quita el BOM UTF-8
- se recortan espacios
- se quita un asterisco final (`nombres*` queda `nombres`)
- se pasa a minúsculas
- espacios y guiones pasan a guion bajo (`CUIL DNI` y `cuil-dni` quedan `cuil_dni`)

Después de eso:

- un encabezado vacío se salta
- un encabezado que empieza con `_` se ignora (`_telefono`, `_obs`)
- un encabezado que no está en la tabla de abajo se ignora, sin aviso
- si dos columnas normalizan al mismo campo, gana el valor no vacío; si las dos tienen texto, gana la de más a la derecha

La única columna obligatoria del encabezado es el documento. Si falta, no se procesa ninguna fila: «Falta la columna cuil_dni (o dni_cuil).»

## Columnas que procesa

| Encabezado aceptado | Campo interno | Obligatoria |
| --- | --- | --- |
| `cuil_dni`, `dni_cuil`, `cuil`, `dni`, `numero_documento` | documento | Sí, una de estas |
| `nombres` | nombres | Sí solo si la persona no existe |
| `apellidos` | apellidos | No |
| `fecha_nacimiento` | fecha de nacimiento | No |
| `anio_ingreso` | año de la planificación de ingreso | No; sin ella no se asigna planificación |
| `modulo` | solo para deducir el semestre | No; sin él no se asigna planificación |
| `observaciones` | observaciones del alumno | No |
| `tiene_dni` | flag del alumno | No |
| `tiene_partida` | flag del alumno | No |
| `tiene_constancia` | flag del alumno | No |
| `tiene_certificado` | flag del alumno | No |
| `previas_completas` | flag del alumno | No |

Nada más se lee. Teléfono, email, domicilio, sexo, plan, sede, estado, activo, libro, folio y estado ABC no tienen columna en este pegado.

Mínimo que Excel tiene que incluir: una fila de encabezado con alguna columna de documento, y filas de datos. Para una persona que todavía no está en la base, además hace falta `nombres`.

Recomendado, el que muestra la pantalla:

```text
nombres    apellidos    cuil_dni    fecha_nacimiento    anio_ingreso    modulo    observaciones    tiene_dni    tiene_partida    tiene_constancia    tiene_certificado    previas_completas
Ana        Pérez        30123456    1990-03-15          1               1         viene de otra sede    si    si
```

En Excel eso son columnas, no texto con espacios. Al copiar, el tabulador lo pone Excel.

## Valores

### Documento

Se descartan todos los caracteres que no son dígitos. `30.123.456` y `30 123 456` valen como DNI.

| Dígitos que quedan | Qué se guarda |
| --- | --- |
| 7 u 8 | DNI en `persona.numero_documento`. No se guarda CUIL. |
| 11 | CUIL completo. `cuil1` = 2 primeros, DNI = 8 del medio, `cuil2` = último. |
| cualquier otro largo | DNI vacío. La fila se salta: «DNI vacío, no se procesará el alumno.» |

Un mismo DNI repetido más abajo en el mismo pegado se salta: «DNI ya procesado». El primero sí se procesa.

La búsqueda es por `numero_documento` y, si vino un CUIL de 11, también por `persona.cuil`. Si aparecen dos personas distintas, la fila se revierte: «Hay más de una persona con ese DNI o CUIL.»

### Nombres y apellidos

Persona nueva:

- `nombres` vacío: la fila se revierte, «Falta el nombre. No se puede crear la persona.»
- `apellidos` puede ir vacío; se guarda NULL
- `nacionalidad` se carga `Argentina`

Persona ya existente:

- la fila tiene que traer un nombre o apellido parecido al guardado, aunque el documento coincida
- se consideran parecidos si alguna palabra guardada, en minúsculas, comparte sus primeros 5 caracteres con el inicio de alguna palabra de la planilla (nombre o apellido, da igual cuál)
- una palabra guardada de menos de 5 letras exige que la planilla empiece por esa palabra entera
- no se pliegan acentos: `María` guardado no matchea `Maria` de la planilla
- si no hay parecido, la fila se revierte y no se toca nada: «Los nombres no son parecidos al registro almacenado»
- si hay parecido y el texto de la planilla es distinto y no está vacío, se pisa el valor guardado de nombres y de apellidos
- un apellido vacío en la planilla no borra el apellido guardado
- si el DNI de la planilla difiere del guardado (típico cuando se encontró por CUIL), se actualiza `numero_documento`
- un CUIL de 11 distinto del guardado actualiza `cuil`, `cuil1` y `cuil2`
- si `nacionalidad` está vacía, se completa con `Argentina`; si ya tiene valor, no se toca

### Fecha de nacimiento

Vacía: no se carga y, en una persona existente, no se borra la fecha.

Formatos aceptados, sin hora:

- `aaaa-mm-dd` (el que nombra la pantalla)
- `dd/mm/aaaa`
- `dd-mm-aaaa`

Una fecha imposible (`31/02/2000`) o un serial de Excel (`44927`) revierte esa fila: «Fecha de nacimiento inválida. Usá aaaa-mm-dd.»

Si es válida se guardan `fecha_nacimiento` y también día, mes y año por separado. En una persona existente, una fecha distinta pisa la anterior.

### Año y módulo

No se guarda el texto de `modulo` como módulo de la planificación. Sirve solo para el semestre:

- módulo impar (`1`, `3`, `5`, también `5°`) → semestre `1`
- módulo par (`2`, `4`, `6`) → semestre `2`
- un texto que no empieza con dígito (`modulo 1`) cuenta como `0`, o sea semestre `2`

De `anio_ingreso` se usa solo el primer carácter, después de recortar. `1`, `1°` y `1ro` valen año `1`. `01` empieza con `0` y no se asigna. Tiene que ser `1`, `2` o `3`.

Con plan de la comisión, año y módulo, se buscan planificaciones de ese plan con `TRIM(anio)` y `TRIM(semestre)` iguales. El módulo de la fila de `planificacion` no entra en el filtro.

- una sola coincidencia: se asigna `alumno.planificacion_ingreso` y `confirmado_direccion = 1`
- cero coincidencias, o más de una: no se elige ninguna y no se crea una planificación
- si falta año o módulo: no se asigna, con un aviso informativo, y el resto de la fila sigue
- si el alumno ya tenía otra planificación y esta búsqueda da una distinta, se pisa y queda un warning

Este flujo no escribe `alumno.plan`.

### Flags

`tiene_dni`, `tiene_partida`, `tiene_constancia`, `tiene_certificado`, `previas_completas`.

| Valor de la celda | Resultado |
| --- | --- |
| vacío | falso |
| número distinto de cero (`1`, `2`, `0.5`) | verdadero |
| `0` o `0.0` | falso |
| cualquier otro texto cuya primera letra, en minúscula, sea `t`, `1`, `s`, `y` u `o` | verdadero |

Eso cubre `si`, `sí`, `true`, `ok`, `1`. `no`, `falso` y `verdadero` quedan en falso (`v` no está en la lista). `ok` queda en verdadero por la `o`.

Si la columna no está en el encabezado, esa bandera no se evalúa.

Alumno nuevo: solo se guarda `1` cuando la celda es verdadera. El resto queda `0`.

Alumno existente:

- de falso a verdadero: se pone `1`
- de verdadero a falso: no se apaga; queda un warning «ERROR: En el sistema tiene … pero en la hoja de cálculo no.»
- igual: no se toca

### Observaciones del alumno

Se comparan palabras, en minúsculas, sin acentos y sin signos. Si la planilla no aporta ninguna palabra nueva, no se actualiza.

Si aporta palabras nuevas:

- alumno sin observaciones: se guarda el texto de la planilla
- alumno con observaciones: se agrega ` - ` y el texto nuevo; no se reemplaza lo anterior

No es la observación del vínculo con la comisión. Esa otra sale fija, ver abajo.

## Qué queda grabado en la comisión

Si ya hay una fila de `alumno_comision` para ese alumno y esa comisión, no se inserta otra. Cuenta como «ya estaban». No cambia estado ni `activo`.

Si no hay vínculo:

| Situación | `alumno_comision.estado` | `activo` | `observaciones` del vínculo |
| --- | --- | --- | --- |
| El alumno se acaba de crear en esta fila | `Ingresante` | `0` | `Importado de lista de alumnos` |
| La persona ya tenía alumno, aunque fuera de otra comisión | `Incorporado` | `0` | NULL |

Nadie queda activo. La activación es el paso aparte Reactivar alumnos.

El informe de la pantalla cuenta filas, procesadas, errores, ingresantes, incorporados y los que ya estaban, más el detalle por fila.

## Límites que conviene tener presentes

- Copiar desde Excel con formato de fecha local `dd/mm/aaaa` funciona. Copiar el número serial no.
- Un nombre existente con tilde y una planilla sin tilde puede rechazar la fila entera.
- El parecido es débil: alcanza con que una palabra coincida en el prefijo. Si coincide, un nombre distinto de la planilla pisa el guardado.
- `modulo` no selecciona `planificacion.modulo`. Dos planificaciones del mismo plan, año y semestre hacen que no se asigne ninguna.
- Una celda de bandera en falso no borra un `1` ya guardado.
- Columnas de más no avisan. Un encabezado mal escrito (`documento`, `apellido`, `año_ingreso`) se ignora. `apellido` no es `apellidos`. `año_ingreso` no es `anio_ingreso`.
