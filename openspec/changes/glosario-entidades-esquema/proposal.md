# Proposal

## Why

El proyecto exige consultar un glosario de dominio antes de implementar, pero `doc/glosario.md` está vacío y la ruta citada en la configuración (`docs/glosario.md`) no existe. Sin una descripción de las entidades y de sus relaciones, cada cambio tiene que reinterpretar `doc/fines.sql`.

El resultado esperado es un glosario en Markdown, ordenado por nombre de tabla, más las dos claves foráneas de `plan` que quedaron confirmadas.

## What Changes

- Publicar el glosario de 30 tablas de `doc/fines.sql`. Se omiten `telefono` y `email`.
- Declarar `plan.resolucion` → `resolucion.id` y `plan.distribucion_horaria` → `distribucion_horaria.id`.
- Agregar esas dos restricciones en `doc/fines.sql` y en un script de `fines-standalone/database/`.
- Documentar las demás claves foráneas ya declaradas, salvo `telefono.persona` y `email.persona`.
- Dejar señaladas solo las columnas que siguen sin clave foránea: `distribucion_horaria.dia` y los `pfid`.
- No documentar `toma.archivo`.
- No hay cambios de comportamiento de la aplicación. No hay cambios **BREAKING**.

### Alcance

- Fuente del glosario: `doc/fines.sql`, después de incorporar las dos claves foráneas.
- Destino documental: `doc/glosario.md`, archivo existente y vacío.
- Script: `fines-standalone/database/2026-11-23_plan_fk_resolucion_distribucion_horaria.sql`.
- Las columnas nuevas siguen anulables y sin unicidad.

### Fuera de alcance

- Borrar o alterar las tablas `telefono` y `email`. Solo se omiten del glosario.
- Interpretar `toma.archivo`, `distribucion_horaria.dia` o los `pfid` como claves foráneas.
- Modificar código, rutas, vistas o configuración de `fines-standalone`.
- Documentar `doc/wordpress.sql`, `doc/cambios_wordpress.sql` ni el resto de los scripts de `fines-standalone/database/`.
- Corregir las citas a `docs/glosario.md` en `AGENTS.md` y en `openspec/config.yaml`.
- Usar `explores/` como fuente de la implementación.

### Requisitos confirmados

- Una entrada por tabla documentada, en orden alfabético del nombre de tabla.
- Cada entrada tiene descripción, relaciones en lenguaje natural y referencia técnica.
- La cardinalidad sale de la nulabilidad y de las restricciones de unicidad.
- `plan.resolucion` y `plan.distribucion_horaria` son claves foráneas opcionales.
- `telefono`, `email` y `toma.archivo` no aparecen en el glosario.

### Decisiones técnicas pendientes

- La corrección de las citas `docs/glosario.md` no está aprobada.
- El registro de `explores/` no sustituye al glosario. La redacción a publicar queda en el diseño.

## Capabilities

### New Capabilities

- `glosario-entidades`: glosario de entidades y relaciones del esquema Fines, con las dos claves foráneas confirmadas de `plan` y sin las tablas `telefono` y `email`.

### Modified Capabilities

- Ninguna. No hay especificaciones vigentes en `openspec/specs/`.

## Impact

- Documentación: `doc/glosario.md`.
- Esquema de referencia: `doc/fines.sql`, solo índices y restricciones de `plan`.
- Migración: `fines-standalone/database/2026-11-23_plan_fk_resolucion_distribucion_horaria.sql`.
- Sin impacto en API ni en código de aplicación.
- La contradicción de rutas `doc/glosario.md` / `docs/glosario.md` queda registrada y no se resuelve en este cambio.
- Si la base en ejecución tiene valores de `plan.resolucion` o `plan.distribucion_horaria` que no existen en la tabla destino, el `ALTER` falla.

## Resumen de la investigación

| Concepto | Cantidad |
| --- | ---: |
| Tablas en `doc/fines.sql` | 32 |
| Entradas del glosario | 30 |
| Claves foráneas del volcado actual | 45 |
| Claves foráneas después de la migración | 47 |
| Claves foráneas documentadas | 45 |
| Tablas documentadas sin clave foránea saliente | 10 |

Las 30 entradas son las tablas del volcado excepto `telefono` y `email`. Las 45 relaciones documentadas son las 47 del esquema actualizado menos `telefono.persona` y `email.persona`.
