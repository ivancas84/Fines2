# Formato JSON de exportación planfines → Sistema Provincial de Títulos (formato versión 1, extensión v5)

> Documento para darle tal cual a la IA que desarrolla **planfines** (fines-standalone), para que implemente
> el botón **"Exportar para ABC"** en la ficha del alumno.

## Qué tiene que hacer el botón
1. Juntar los datos de **un solo alumno** (el de la ficha abierta) y **todas sus materias aprobadas** del plan.
2. Armar un objeto JSON con el formato de abajo (UTF-8).
3. **Copiarlo al portapapeles** (`navigator.clipboard.writeText(JSON.stringify(obj, null, 2))`) y, opcionalmente, ofrecer
   descargarlo como `alumno_<dni>.json`.
4. Avisar: "JSON copiado. Pegalo en el panel de la extensión en el sistema del ABC".
5. Sólo para usuarios autorizados (son datos personales). No enviar el JSON a ningún servidor.

## Planes soportados (los 3 con los que trabaja planfines hoy)
Cualquier otro plan del ABC (DM 003, 014, 022, 02 DEJAyAM Ciencias Naturales, etc.) produce la alerta **«plan no soportado»** y no se completa.

| Plan | `plan.codigo_abc` | Nombre recomendado para exportar | Texto en la lista del ABC |
|---|---|---|---|
| BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES Res. 6.321/95 | `"723"` | `BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES - RESOLUCIÓN N° 6.321/95` | el mismo, con la resolución |
| BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN Res. 6.321/95 | `"724"` | `BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN RESOLUCIÓN N° 6.321/95` | `BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN - RESOLUCIÓN N° 6.321/95` (si el texto de la lista no trae la resolución, igual se reconoce) |
| 01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES Res. 2993/22 - 3463/22 | `"4878"` | `01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22` | `01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES.` |

**Recomendado: mandar siempre `plan.codigo_abc`.** Si no viene, la extensión identifica el plan por la orientación (nunca
por el prefijo "BACHILLER (FINES 2)" solo, para no confundir 723 con 724) y no usa la parte de la resolución, así que
valen el nombre largo o el corto. Si el JSON dice sólo "BACHILLER (FINES 2)" sin orientación, pide `codigo_abc` (723 o 724).

## Planificación de ingreso → correspondencias (extensión v5)

Desde la v5 planfines tiene en la ficha del alumno el campo **planificacion_ingreso**: la planificación en la que ingresó el alumno.
Cada planificación tiene `modulo` (1 a 6 en DEJAyAM), `planificacion_siguiente` e `inicial`.
Si la planificación de ingreso **no es la inicial**, las materias **anteriores** a esa planificación se cargan en el ABC como **correspondencias**.

### Campo `planificacion_ingreso`

| Campo | Dónde | Tipo | Obligatorio |
|---|---|---|---|
| `planificacion_ingreso` | `alumno.planificacion_ingreso` (también se acepta en la raíz) | objeto o `null` | no |

```json
"planificacion_ingreso": {
  "id": "202502111247",
  "nombre": "Ciencias Sociales - 2993/22 - 3 - 1",
  "anio": 3,
  "semestre": 1,
  "modulo": 5,
  "inicial": false
}
```

| Subcampo | Tipo | Uso en la extensión |
|---|---|---|
| `id` | texto | Informativo. |
| `nombre` | texto | Se muestra en el resumen del panel. |
| `anio` | número 1..3 o `null` | Año de ingreso, si no viene `alumno.anio_ingreso`. |
| `semestre` | número 1..2 o `null` | Cuatrimestre de ingreso, si no viene `alumno.semestre_ingreso`. |
| `modulo` | número 1..6 o `null` | **DEJAyAM (4878):** las filas del ABC con módulo **menor** que este se completan como correspondencia. También sirve para deducir año y cuatrimestre (`anio = ceil(modulo/2)`, `semestre = modulo impar ? 1 : 2`). En FINES 2 (sin módulos en la tabla) se usa el año/cuatrimestre. |
| `inicial` | booleano | `true` → planificación inicial: **no** se completa ninguna correspondencia. |

Se aceptan números como texto (`"5"`). `inicial` también acepta `1` / `"true"`.

### Orden de prioridad para decidir las filas anteriores
1. `planificacion_ingreso.inicial === true` → ninguna correspondencia (aunque haya `anio_ingreso`).
2. Si no, `planificacion_ingreso.modulo` válido (1..6) y tabla con módulos (DEJAyAM) → filas con `módulo de la fila < modulo`.
   Ejemplos: módulo 5 → M1–M4; módulo 4 → M1–M3; módulo 2 → M1; módulo 1 → ninguna.
3. Si no, año y cuatrimestre de ingreso: `alumno.anio_ingreso` / `alumno.semestre_ingreso` (compatibilidad v4) o, si faltan,
   `planificacion_ingreso.anio` / `planificacion_ingreso.semestre` (regla por año/semestre de la tabla de abajo).
4. Siempre: una fila asociada a una materia de `materias` **no** se toca como correspondencia (la nota real del JSON gana),
   y las filas ya cargadas o bloqueadas en el ABC no se tocan.
5. Si el usuario cambia Año ing / Sem ing en el panel, se usa la regla por año/semestre.

Si `anio_ingreso` no coincide con el módulo de la planificación, el panel avisa y usa el módulo.

### Cómo se completa cada correspondencia (valores por defecto v5)
| Campo ABC | Valor por defecto v5 |
|---|---|
| Nota | *Textual* tildado + `APROBADO`, en **todas** las filas anteriores (se usa la fila de la materia en el ABC; no se saltea ninguna) |
| Condición | `CORRESPONDENCIA` (se puede cambiar a `EQUIVALENCIA` en el panel) |
| Mes / Año | **vacíos**, marcados en **amarillo** para completarlos a mano (o elegir un mes/año por defecto en el panel) |
| Establecimiento | `DISP. N°21/22` (sin espacio después de °) |

Las materias de la planificación de ingreso y posteriores se completan con las notas de `materias` como siempre
(nota numérica, `REGULAR`, mes/año, `ESTE ESTABLECIMIENTO`).

El objeto opcional `equivalencias` de la raíz sigue funcionando para cambiar estos valores desde el JSON:

```json
"equivalencias": {
  "condicion": "CORRESPONDENCIA",
  "calificacion": "APROBADO",
  "mes": null,
  "anio_aprobacion": null,
  "establecimiento": "DISP. N°21/22"
}
```
Si un JSON viejo trae explícitamente `"condicion": "EQUIVALENCIA"` u otro establecimiento, se respeta ese valor.

### Compatibilidad: año y semestre de ingreso (v4)
Siguen valiendo `alumno.anio_ingreso` (1, 2, 3 o `null`), `alumno.semestre_ingreso` (1, 2 o `null`; si falta se toma 1)
y `alumno.origen_anio_ingreso` (informativo). También se aceptan en la raíz.

### Qué filas se completan por año/semestre (cuando no hay módulo de planificación)
Una fila se completa sólo si **no** está asociada a una materia de `materias`, y
- la fila es de un año anterior (`fila.anio < anio_ingreso`), **o**
- `semestre_ingreso = 2`, la fila es del mismo año de ingreso y es del primer cuatrimestre de ese año
  (DEJAyAM: M1 en 1°, M3 en 2°, M5 en 3°).

| anio_ingreso | semestre_ingreso | DEJAyAM (4878) | FINES 2 (723 / 724) |
|---|---|---|---|
| vacío / null | — | nada | nada |
| 1 | 1 o vacío | nada | nada |
| 1 | 2 | M1 | nada + aviso |
| 2 | 1 o vacío | 1° año (M1–M2) | 1° año |
| 2 | 2 | M1–M2 y M3 | 1° año + aviso |
| 3 | 1 o vacío | 1° y 2° año (M1–M4, 42 materias) | 1° y 2° año |
| 3 | 2 | M1–M4 y M5 | 1° y 2° año + aviso |

En FINES 2 las materias no tienen módulo, así que con semestre 2 el panel avisa que el 1° cuatrimestre del año de ingreso
no se puede distinguir; sólo se completan los años anteriores.

### Materias del JSON con `APROBADO` textual y sin mes/año
Si una materia de `materias` tiene `calificacion: "APROBADO"` (textual) y `mes: null` o `anio_aprobacion: null`,
la extensión lo marca como **aviso** (amarillo), no como error. Al completar, usa el mes/año por defecto del bloque de correspondencias si está definido;
si no, deja el campo vacío y en amarillo para completarlo a mano. Para notas numéricas, mes y año siguen siendo obligatorios.

### Ejemplo (ingreso en 3° año, planificación módulo 5)
```json
{
  "version": 5,
  "alumno": {
    "tipo_documento": "DNI", "dni": "19063769", "apellido": "ALZOLA", "nombre": "MANUELA", "sexo": "F",
    "fecha_nacimiento": "1998-11-15", "nacionalidad": "ARGENTINA", "ciudad_nacimiento": "", "provincia_nacimiento": "BUENOS AIRES",
    "anio_ingreso": 3,
    "semestre_ingreso": 1,
    "origen_anio_ingreso": "ficha",
    "planificacion_ingreso": { "id": "202502111247", "nombre": "Ciencias Sociales - 2993/22 - 3 - 1", "anio": 3, "semestre": 1, "modulo": 5, "inicial": false }
  },
  "plan": { "nombre": "01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22", "codigo_abc": "4878" },
  "equivalencias": { "condicion": "CORRESPONDENCIA", "calificacion": "APROBADO", "mes": null, "anio_aprobacion": null, "establecimiento": "DISP. N°21/22" },
  "materias": [
    { "id_planfines": "…", "anio": 3, "modulo": 5, "nombre": "M5 - MATEMÁTICA 5", "calificacion": 9, "condicion": "REGULAR", "mes": 7, "anio_aprobacion": 2024 }
  ]
}
```
Ver `ejemplo_dejayam_ingreso_3.json` (20 materias de 3° año; M1–M4 quedan como correspondencias).

**Instrucción para exportar:** incluir `alumno.planificacion_ingreso` con la planificación elegida en la ficha
(`id`, `nombre`, `anio`, `semestre`, `modulo`, `inicial`), o `null` si no está elegida. Se pueden seguir mandando
`alumno.anio_ingreso` y `alumno.semestre_ingreso`. No hace falta generar las materias anteriores en `materias`: la extensión las deduce.
En `materias` mandar sólo notas reales de la planificación de ingreso y posteriores (si igual viene una nota real anterior, esa gana).

## Estructura
```json
{
  "version": 1,
  "alumno": {
    "tipo_documento": "DNI",
    "dni": "41234567",
    "apellido": "GARCÍA",
    "nombre": "ANA SOFÍA",
    "sexo": "F",
    "fecha_nacimiento": "1999-08-14",
    "nacionalidad": "ARGENTINA",
    "ciudad_nacimiento": "BERAZATEGUI",
    "provincia_nacimiento": "BUENOS AIRES"
  },
  "plan": {
    "nombre": "01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22",
    "codigo_abc": "4878"
  },
  "materias": [
    { "id_planfines": "uuid-1", "anio": 1, "modulo": 1, "nombre": "M1 - CIENCIAS SOCIALES 1",
      "calificacion": "APROBADO", "condicion": "EQUIVALENCIA", "mes": 12, "anio_aprobacion": 2022,
      "establecimiento": "DISP. N°21/22" },
    { "id_planfines": "uuid-2", "anio": 3, "modulo": 5, "nombre": "M5 - MATEMÁTICA 5",
      "calificacion": 8, "condicion": "REGULAR", "mes": 7, "anio_aprobacion": 2024 }
  ]
}
```

## Campos

### `alumno`
| Campo | Tipo | Obligatorio | Formato / valores |
|---|---|---|---|
| `tipo_documento` | texto | sí | Siempre `"DNI"`. |
| `dni` | texto | sí | Sólo dígitos, sin puntos (máx. 30). Identifica al alumno. |
| `apellido` | texto | sí | Máx. 40 caracteres. La extensión lo pasa a MAYÚSCULAS. |
| `nombre` | texto | sí | Todos los nombres, máx. 40. |
| `sexo` | texto | sí | `"F"`, `"M"` o `"X"` (opciones exactas del ABC). |
| `fecha_nacimiento` | texto | sí | `AAAA-MM-DD`. Se carga como `dd/mm/aaaa`. |
| `nacionalidad` | texto | sí | `"ARGENTINA"` u `"OTRA"`. |
| `ciudad_nacimiento` | texto | no | Máx. 40. Opcional en el ABC (si falta sólo se avisa). |
| `provincia_nacimiento` | texto | sí | Como en la lista del ABC (`"BUENOS AIRES"`, `"CABA"`, `"CÓRDOBA"`…). "Capital Federal" → CABA. Si el ABC muestra el campo de texto libre (nacidos en el exterior), se escribe tal cual. |

Si un dato no está cargado en planfines, mandarlo como `""` o `null` (no omitir la clave): la extensión lo marca en rojo.

### `plan`
| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `nombre` | texto | sí* | Nombre del plan (con o sin la resolución). |
| `codigo_abc` | texto/número | recomendado | `723` (FINES 2 Cs. Sociales), `724` (FINES 2 Gestión y Administración) o `4878` (DEJAyAM Cs. Sociales). Tiene prioridad sobre el nombre. Si el código no es uno de esos tres, se muestra «plan no soportado». |

\* Al menos uno de los dos.

### `materias[]`
| Campo | Tipo | Obligatorio | Formato / valores |
|---|---|---|---|
| `id_planfines` | texto | recomendado | ID interno de la materia en planfines (para recordar asociaciones). |
| `anio` | número | sí* | Año del plan: 1, 2 o 3. |
| `modulo` | número | recomendado en DEJAyAM | Módulo 1 a 6. Si falta `anio`, se deduce: M1–M2 → 1°, M3–M4 → 2°, M5–M6 → 3°. |
| `nombre` | texto | sí | **Ideal: el nombre exacto del ABC** (`"M3 - MATEMÁTICA 3"`). Si no, módulo + nombre (`"M3 Matemática"`) o nombre + número (`"Matemática 3"`). |
| `calificacion` | número o texto | sí | Número de **4 a 10** (`8`, `7.5`, también `"7,5"`) → se carga en la nota decimal con 2 decimales. Texto (`"APROBADO"`) → se tilda **Textual** y se carga en la nota textual. Textos conocidos: APROBADO (otros se cargan con aviso amarillo). |
| `condicion` | texto | no | Por defecto `REGULAR`. Valores del ABC: `REGULAR`, `EQUIVALENCIA`, `LIBRE`, `PPI`, `EXCEPTUADO`, `CORRESPONDENCIA`. |
| `mes` | número | sí | 1 a 12 (se traduce a ENERO, FEB., MAR., ABR., MAYO, JUN., JUL., AGOS., SEPT., OCT., NOV., DIC.). |
| `anio_aprobacion` | número | sí | 4 dígitos. |
| `establecimiento` | texto | no | Por defecto `ESTE ESTABLECIMIENTO`. Para equivalencias, la disposición, p. ej. `"DISP. N°21/22"`. **Máx. 20 caracteres** (si es más largo se marca en rojo y no se carga). |
| `codigo_abc` | texto | no | ID de la materia en el ABC si se conoce (sufijo de los campos, ej. `nuevoDecimal206779` → `206779`). Normalmente `null`. |

\* `anio` o `modulo`.

## Cómo asocia la extensión las materias (importante para DEJAyAM)
- En DEJAyAM hay muchos nombres casi iguales (MATEMÁTICA 1…6, LENGUA ADICIONAL 1…6, DERECHOS HUMANOS 1–2…).
  La extensión separa el **módulo** (`M3 - `) y el **número final** (`… 3`) y **nunca asocia sola** una materia cuyo año,
  módulo o número no coincida: queda como sugerencia "dudosa" que hay que confirmar con «usar» o con la lista.
- Si el nombre no trae ni módulo ni número y hay varias candidatas (ej. "Matemática" en 2° año), queda como "ambigua".
- Sinónimos que entiende: Inglés → Lengua Adicional; TIC / Informática → Tecnología y Prácticas Digitales;
  Lengua / Lengua y Literatura → Prácticas del Lenguaje; Ed. Física; Ed. Artística / Arte → Educación Artística;
  DDHH → Derechos Humanos; Cs. Sociales; números romanos (III → 3).
- Por eso lo más seguro es exportar el **nombre exacto del ABC** (columna de abajo), o al menos `modulo` + nombre con número.

## Materias del plan DEJAyAM Ciencias Sociales (4878) — 62 materias

**1° año (M1–M2)**

- M1 - CIENCIAS SOCIALES 1
- M1 - PRÁCTICAS DEL LENGUAJE 1
- M1 - BIOLOGÍA Y AMBIENTE
- M1 - MATEMÁTICA 1
- M1 - LENGUA ADICIONAL 1
- M1 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 1
- M1 - EDUCACIÓN FÍSICA 1
- M1 - EDUCACIÓN ARTÍSTICA 1
- M1 - SOCIOLOGÍA 1
- M1 - PSICOLOGÍA DEL DESARROLLO
- M2 - CIENCIAS SOCIALES 2
- M2 - PRÁCTICAS DEL LENGUAJE 2
- M2 - BIOLOGÍA Y SALUD
- M2 - MATEMÁTICA 2
- M2 - LENGUA ADICIONAL 2
- M2 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 2
- M2 - EDUCACIÓN FÍSICA 2
- M2 - EDUCACIÓN ARTÍSTICA 2
- M2 - SOCIOLOGÍA 2
- M2 - PSICOLOGÍA SOCIAL E INSTITUCIONAL

**2° año (M3–M4)**

- M3 - CIENCIAS SOCIALES 3
- M3 - PRÁCTICAS DEL LENGUAJE 3
- M3 - FÍSICA Y FENÓMENOS NATURALES
- M3 - MATEMÁTICA 3
- M3 - LENGUA ADICIONAL 3
- M3 - CIUDADANÍA, SOCIEDAD Y CULTURA
- M3 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 3
- M3 - EDUCACIÓN FÍSICA 3
- M3 - EDUCACIÓN ARTÍSTICA 3
- M3 - DERECHOS HUMANOS 1
- M3 - METODOLOGÍA DE LA INVESTIGACIÓN 1
- M4 - CIENCIAS SOCIALES 4
- M4 - PRÁCTICAS DEL LENGUAJE 4
- M4 - FÍSICA Y PROCESOS PRODUCTIVOS
- M4 - MATEMÁTICA 4
- M4 - LENGUA ADICIONAL 4
- M4 - RELACIONES LABORALES Y ORIENTACIÓN PROFESIONAL
- M4 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 4
- M4 - EDUCACIÓN FÍSICA 4
- M4 - EDUCACIÓN ARTÍSTICA 4
- M4 - DERECHOS HUMANOS 2
- M4 - METODOLOGÍA DE LA INVESTIGACIÓN 2

**3° año (M5–M6)**

- M5 - PROBLEMÁTICA SOCIAL ARGENTINA 1
- M5 - PRÁCTICAS DEL LENGUAJE 5
- M5 - QUÍMICA Y TECNOLOGÍAS
- M5 - MATEMÁTICA 5
- M5 - LENGUA ADICIONAL 5
- M5 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 5
- M5 - EDUCACIÓN FÍSICA 5
- M5 - EDUCACIÓN ARTÍSTICA 5
- M5 - FILOSOFÍA 1
- M5 - COMUNICACIÓN Y CULTURA 1
- M6 - PROBLEMÁTICA SOCIAL ARGENTINA 2
- M6 - PRÁCTICAS DEL LENGUAJE 6
- M6 - QUÍMICA Y SOCIEDAD
- M6 - MATEMÁTICA 6
- M6 - LENGUA ADICIONAL 6
- M6 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 6
- M6 - EDUCACIÓN FÍSICA 6
- M6 - EDUCACIÓN ARTÍSTICA 6
- M6 - FILOSOFÍA 2
- M6 - COMUNICACIÓN Y CULTURA 2

## Materias del plan FINES 2 Gestión y Administración (724) — 30 materias
Los nombres LENGUA Y LITERATURA, INGLÉS, MATEMÁTICA, INFORMÁTICA e HISTORIA Y GEOGRAFÍA se repiten en los 3 años:
**siempre hay que mandar `anio`**. "ECONOMÍA APLICADA I", "ECONOMÍA APLICADA II" y "ECONOMÍA" no se deben confundir
(los romanos I/II son parte del nombre). En el ABC, "PROBLEMÁTICA SOCIAL CONTEMPORANEA" va **sin tilde**.

Opcional: `codigo_abc` con el id de la materia en este plan (columna "id" abajo), como pista secundaria; la asociación
principal sigue siendo nombre + año.

| 1° año (id) | 2° año (id) | 3° año (id) |
|---|---|---|
| LENGUA Y LITERATURA (26751) | LENGUA Y LITERATURA (26742) | LENGUA Y LITERATURA (26745) |
| INGLÉS (26731) | INGLÉS (26741) | INGLÉS (26734) |
| MATEMÁTICA (26746) | MATEMÁTICA (26752) | MATEMÁTICA (26744) |
| HISTORIA Y GEOGRAFÍA (26735) | HISTORIA Y GEOGRAFÍA (26749) | PROBLEMÁTICA SOCIAL CONTEMPORANEA (26739) |
| EDUCACIÓN CÍVICA (26737) | FÍSICA (26738) | QUÍMICA (26740) |
| BIOLOGÍA (26736) | INFORMÁTICA (26732) | INFORMÁTICA (26743) |
| INFORMÁTICA (26754) | DERECHO (26753) | LEGISLACIÓN IMPOSITIVA (26748) |
| CONTABILIDAD (26997) | ADMINISTRACIÓN DE PERSONAL (26733) | ECONOMÍA (26747) |
| ORGANIZACIÓN Y ADMINISTRACIÓN DE EMPRESAS (26999) | PLANIFICACIÓN Y GESTIÓN DE EMPRENDIMIENTOS (26762) | SISTEMA DE INFORMACIÓN CONTABLE (26765) |
| ECONOMÍA APLICADA I (26998) | ECONOMÍA APLICADA II (26763) | PRÁCTICA CONTABLE LABORAL E IMPOSITIVA (26764) |

## Materias del plan FINES 2 Ciencias Sociales (723) — 30 materias
| 1° año | 2° año | 3° año |
|---|---|---|
| LENGUA Y LITERATURA | LENGUA Y LITERATURA | LENGUA Y LITERATURA |
| INGLÉS | INGLÉS | INGLÉS |
| MATEMÁTICA | MATEMÁTICA | MATEMÁTICA |
| HISTORIA Y GEOGRAFÍA | HISTORIA Y GEOGRAFÍA | PROBLEMÁTICA SOCIAL CONTEMPORÁNEA |
| EDUCACIÓN CÍVICA | FÍSICA | QUÍMICA |
| BIOLOGÍA | INFORMÁTICA | INFORMÁTICA |
| INFORMÁTICA | CIENCIAS POLÍTICAS | FILOSOFÍA |
| SOCIOLOGÍA | METODOLOGÍA DE LA INVESTIGACIÓN | COMUNICACIÓN Y MEDIOS |
| PSICOLOGÍA | POLÍTICAS PÚBLICAS Y DERECHOS HUMANOS | ESTADO Y NUEVOS MOVIMIENTOS SOCIALES |
| ECONOMÍA SOCIAL | ESTADO Y POLÍTICAS PÚBLICAS | DISEÑO Y DESARROLLO DE PROYECTOS |

En ambos planes FINES 2 no hay módulos: se asocia por **año + nombre**. "Matemática I" en 2° año = MATEMÁTICA de 2°.
Si falta el año y el nombre se repite en más de un año, no se asocia sola (queda como "ambigua" para confirmar).

## Reglas
- Exportar sólo materias aprobadas. Notas numéricas fuera de 4–10 se marcan en rojo y no se cargan.
- No repetir la misma materia. Fechas `AAAA-MM-DD`. UTF-8.
- A futuro conviene guardar en planfines el nombre exacto del ABC (o `codigo_abc`) por materia.

## Archivos de ejemplo
- `ejemplo_dejayam.json`: plan 4878, 62 materias con los nombres exactos del ABC; M1–M3 como equivalencias
  (APROBADO / EQUIVALENCIA / DISP. N°21/22) y M4–M6 numéricas.
- `ejemplo_dejayam_nombres_distintos.json`: los mismos con nombres "de planfines" (Inglés 3, TIC 4, M3 Matemática,
  Matematica IV, Ed. Física 1, Arte 2, Lengua 6, DDHH 2…), algunas sin `anio` o sin `modulo`, notas `"7,5"`,
  un textual desconocido ("MUY BUENO"), un establecimiento demasiado largo y una "Matemática 5" con módulo 6 (no se asocia sola).
- `ejemplo_fines2_gestion.json`: plan 724, 30 materias con los nombres e ids del ABC; 1° año como equivalencias
  (APROBADO / EQUIVALENCIA / DISP. N° 21/22) y 2°–3° numéricas.
- `ejemplo_fines2_gestion_nombres_distintos.json`: los mismos con nombres "de planfines" (Lengua y Lit., Economia Aplicada I/II,
  Problemática Social Contemporánea con tilde, Org. y Adm. de Empresas…), una Lengua sin año (ambigua),
  Economía Aplicada I puesta en 2° (no se asocia sola a la II) y sin la materia Derecho.
- `ejemplo_dejayam_ingreso_3.json`: plan 4878, alumno que ingresó en 3° año (1° cuatrimestre); sólo trae las 20 materias de 3° año.
- `ejemplo.json` / `ejemplo_nombres_distintos.json`: plan FINES 2 Ciencias Sociales (723).
