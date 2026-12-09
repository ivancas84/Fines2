# Tasks

## 1. Claves foráneas de plan

- [ ] 1.1 Crear `fines-standalone/database/2026-11-23_plan_fk_resolucion_distribucion_horaria.sql` con los índices y las restricciones `plan_resolucion_FK` y `plan_distribucion_horaria_FK` definidos en `design.md`, y verificar que el archivo no altera otras tablas.
- [ ] 1.2 Incorporar esos índices junto a la clave primaria de `plan` y esas dos restricciones en el bloque de claves foráneas de `doc/fines.sql`, y verificar que el volcado declara `plan.resolucion` → `resolucion.id` y `plan.distribucion_horaria` → `distribucion_horaria.id` sin otros cambios de esquema.
- [ ] 1.3 Antes de ejecutar la migración sobre una base, buscar valores no nulos de `plan.resolucion` y `plan.distribucion_horaria` que no existan en `resolucion.id` o `distribucion_horaria.id`. Verificar que, si aparece alguno, la migración queda sin ejecutar y el valor queda identificado. La base usada para una prueba de migración debe conservar los `DEFAULT`, claves e índices que esas columnas tienen en `doc/fines.sql`.

## 2. Publicar el glosario

- [ ] 2.1 Copiar en `doc/glosario.md` la sección «Glosario de entidades» de `design.md`, desde `# Glosario de entidades` hasta el final, y verificar que el archivo empieza con ese encabezado.
- [ ] 2.2 Verificar que `doc/glosario.md` tiene 30 entradas, en el orden de la spec, sin entradas de `telefono` ni de `email`, y sin menciones de `toma.archivo`.
- [ ] 2.3 Verificar que las claves foráneas citadas son exactamente las 45 de la spec, incluidas `plan.resolucion` y `plan.distribucion_horaria`, y que `distribucion_horaria.dia` y los `pfid` quedan señalados como no declarados.
- [ ] 2.4 Verificar que el resumen informa 30 entidades y 45 claves foráneas documentadas, y que no se modificaron `AGENTS.md`, `openspec/config.yaml` ni código de la aplicación.

## Workflow follow-up

- Archivar el cambio cuando se pida explícitamente, después de revisar el glosario y la migración.
