# Formato JSON de exportación planfines → Sistema Provincial de Títulos (formato versión 1, extensión v3)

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
- `ejemplo.json` / `ejemplo_nombres_distintos.json`: plan FINES 2 Ciencias Sociales (723).
