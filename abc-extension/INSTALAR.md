# Cargador de Títulos ABC ⇄ planfines v5 — Instalación y uso

Versión 4.0.0: los 3 planes con los que trabaja planfines: **FINES 2 Ciencias Sociales** (723), **FINES 2 Gestión y Administración** (724) y **01 - DEJAyAM - Bachiller en Ciencias Sociales** (4878). Cualquier otro plan se marca como «plan no soportado».

Extensión de Chrome que completa, **alumno por alumno**, la ventana "Administración del alumno" y la
tabla de notas del **Sistema Provincial de Títulos** (misaplicaciones5.abc.gob.ar) con el JSON que exporta planfines.

> **Importante:** la extensión **nunca** presiona *Guardar*, *NUEVA NOTA*, *Enviar* ni *Anular*, ni envía formularios.
> Sólo completa campos y los marca en color. **Vos revisás y guardás.** El único botón que puede tocar es la lupa
> de búsqueda del alumno, y sólo cuando vos se lo pedís.

## Instalación (una sola vez)
1. Descomprimí `abc-extension.zip` en una carpeta fija (por ejemplo `Documentos\abc-extension`). No la borres después.
2. En Chrome abrí `chrome://extensions`.
3. Activá **Modo de desarrollador** (interruptor arriba a la derecha).
4. Tocá **Cargar descomprimida** y elegí la carpeta `abc-extension` (la que contiene `manifest.json`).
5. Aparece "Cargador de Títulos ABC ⇄ planfines". Opcional: fijala con el ícono del rompecabezas.
6. Si la pestaña del ABC ya estaba abierta, **recargala** (F5).

## Actualizar a una versión nueva (por ejemplo de v4 a v5)
1. Descomprimí el zip nuevo y **reemplazá el contenido de la misma carpeta** donde estaba la extensión
   (borrá los archivos viejos y copiá los nuevos; la carpeta debe seguir conteniendo `manifest.json`).
2. En `chrome://extensions` tocá el botón **↻ (Volver a cargar)** de "Cargador de Títulos ABC ⇄ planfines".
   Debe decir **Versión 5.0.0**.
3. **Recargá (F5) la pestaña del ABC.**
4. Las asociaciones de materias que guardaste se conservan (están en Chrome, no en la carpeta). Si cargaste la
   extensión desde otra carpeta, Chrome la toma como otra extensión: exportá las asociaciones antes y luego importalas.

## Uso paso a paso

### 0. Exportar el alumno desde planfines
En la ficha del alumno en planfines tocá el botón de exportación (ver `FORMATO_JSON.md`); el JSON queda copiado.

### 1. Pegar y validar
1. Entrá al Sistema de Títulos. Arriba a la derecha aparece el panel verde **ABC ⇄ planfines**
   (— lo minimiza, ⇆ lo pasa al otro lado de la pantalla).
2. Tocá **Pegar del portapapeles** (la primera vez Chrome pide permiso) o hacé clic en el cuadro y **Ctrl+V**.
3. Tocá **Validar**. Se muestran en **rojo** los errores (datos vacíos, sexo o fecha inválidos, notas fuera de 4–10,
   materias sin asociar, materias del ABC sin nota en el JSON, alumno o **plan** en pantalla distinto del JSON, o «plan no soportado») y en amarillo los avisos.
   En FINES 2, 723 y 724 se distinguen por la orientación (Ciencias Sociales vs Gestión y Administración), nunca por el prefijo solo.
   Corregí en planfines lo que haga falta y volvé a exportar, o completalo a mano en el ABC.

### 2. Alta del alumno (si todavía no existe)
1. En *Administración → Títulos* tocá **Nuevo**. Se abre "Administración del alumno"; el panel lo detecta solo.
2. **Completar DNI** → pone tipo DNI y el número.
3. **Buscar alumno (lupa)** (o tocá la lupa vos).
4. Cuando aparecen los campos: **Completar datos del alumno** → plan de estudio (FINES 2 Cs. Sociales 723, FINES 2 Gestión 724 o DEJAyAM 4878), apellidos, nombre, nacionalidad,
   sexo, fecha de nacimiento (dd/mm/aaaa), ciudad (opcional) y provincia (de la lista, o en el campo de texto libre
   si el ABC muestra ese en lugar de la lista).
   - Si el alumno **ya existe** (campos bloqueados y mensaje "No podrá modificar sus datos personales…") la extensión lo avisa y no toca nada; si el apellido o nombre del ABC
     no coincide con el JSON, también lo avisa.
   - Verde = completado; rojo = problema (completalo a mano); amarillo = bloqueado/omitido.
5. Revisá y presioná **Guardar** vos.

### 3. Notas
1. Entrá a las notas del alumno. El panel detecta la tabla, la lee (año + materia) y propone la asociación con las
   materias del JSON. Si no aparece, tocá **Analizar tabla y asociar**.
2. Revisá la tabla de asociaciones del panel:
   - % = parecido del nombre. Filas **amarillas** = revisar, **rojas** = sin asociar.
   - En DEJAyAM, si el módulo o el número no coincide (ej. "Matemática 5" vs "M6 - MATEMÁTICA 6") o el nombre es
     ambiguo ("Matemática" sin número), la materia **no se asocia sola**: aparece «¿sugerencia?» con el motivo y un
     botón **usar** para confirmarla.
   - Corregí con la lista desplegable; elegí **✖ no cargar** si una materia no va.
   - 💾 = asociación recordada de una vez anterior; ✋ = elegida a mano.
3. Tocá **Completar notas**: si la calificación es un número la carga con 2 decimales (8 → 8.00, "7,5" → 7.50) y destilda
   "Textual"; si es texto (APROBADO) tilda **Textual** y la escribe en la nota textual. También condición (REGULAR por
   defecto, o EQUIVALENCIA, etc.), mes y año, y establecimiento ("ESTE ESTABLECIMIENTO" o la disposición, ej. "DISP. N°21/22"). Las filas ya cargadas/bloqueadas no se tocan; las notas que ya
   tienen un valor no se reemplazan salvo que tildes **Sobrescribir notas que ya tienen valor**.
4. Las asociaciones usadas se guardan solas en esta computadora (también con **Guardar asociaciones**).
   **Exportar / Importar asociaciones** sirve para pasarlas a otra PC.
5. Revisá la tabla en pantalla (verde = completado, rojo = problema) y presioná **Guardar** vos.

### Opciones
- **Disparar también eventos jQuery del sitio**: activalo sólo si al guardar el sistema no "ve" lo que completó la extensión.

### Privacidad
El JSON pegado se guarda localmente (para no perderlo si la página se recarga) hasta que toques **Limpiar**.
Nada se envía a ningún servidor: la extensión no tiene acceso a internet fuera de las páginas del ABC.

## Correspondencias por planificación de ingreso (v5)
Si el JSON trae `alumno.planificacion_ingreso`, el resumen muestra por ejemplo
**Ingreso: 3° año, 1° cuat. (M5) · planificación: Ciencias Sociales - 2993/22 - 3 - 1 → Correspondencias: M1–M4 (42 materias)**,
o **Ingreso: inicial (sin correspondencias)** si la planificación es inicial.
Si no trae planificación, sigue valiendo `alumno.anio_ingreso` / `alumno.semestre_ingreso` (como en v4).

Las filas anteriores a la planificación de ingreso se completan así: *Textual* tildado + `APROBADO`, condición **CORRESPONDENCIA**,
establecimiento **DISP. N°21/22**, mes y año **vacíos y en amarillo** para completarlos a mano.

En la sección de notas aparece el bloque **Correspondencias / equivalencias por ingreso**, donde podés:
- ver o cambiar **Año ing** (Ninguno / 1 / 2 / 3) y **Sem ing** (1 / 2), aunque el JSON no los traiga (al cambiarlos a mano se usa la regla por año/semestre);
- elegir la **Condición** (CORRESPONDENCIA o EQUIVALENCIA), un **Mes** y **Año** por defecto (opcionales) y el **Establecimiento**;
- destildar **Completar correspondencias** para no hacerlas.

Al tocar **Completar notas** se cargan las notas del JSON y, además, las correspondencias anteriores al ingreso.
Las notas del JSON siempre tienen prioridad y las filas ya cargadas o bloqueadas no se tocan. Antes de guardar, completá los mes/año en amarillo.
El registro indica cuántas notas del JSON y cuántas correspondencias se completaron.
La extensión nunca presiona Guardar, NUEVA NOTA, Enviar ni Anular.

## Archivos
- `manifest.json` — configuración (Manifest V3, sólo actúa en `misaplicaciones5.abc.gob.ar/SistemaProvincialTitulos/*`).
- `src/content.js` — panel, detección de pantallas y completado.
- `src/matcher.js` — normalización y asociación de nombres de materias.
- `src/page-bridge.js` — puente al jQuery del sitio (datepicker / eventos).
- `FORMATO_JSON.md`, `ejemplo_fines2_gestion.json`, `ejemplo_fines2_gestion_nombres_distintos.json`, `ejemplo_dejayam.json`, `ejemplo_dejayam_ingreso_3.json`, `ejemplo_dejayam_nombres_distintos.json`, `ejemplo.json`, `ejemplo_nombres_distintos.json` — formato de exportación y ejemplos de los 3 planes.
- `test/` — página de prueba (`mock.html`) y pruebas automáticas (`run-tests.js`).

## Si algo no coincide con el sitio real
Los nombres de los campos están al principio de `src/content.js` (bloque `CFG`). Si el ABC cambia un id,
se ajusta ahí. El panel avisa en el registro cuando no encuentra un campo.
