# Proposal

## Why

Generar la comisión siguiente busca la planificación del tramo que sigue calculando año y semestre, y si hay más de una fila se queda con una cualquiera (`LIMIT 1` sin orden). Hace falta una referencia explícita a la planificación siguiente y un `modulo` guardado, para no repetir esa cuenta cada vez.

## What Changes

- Nueva columna `planificacion.planificacion_siguiente`, clave foránea opcional y única hacia `planificacion.id`. Cada planificación tiene como máximo una siguiente, y cada planificación es la siguiente de como máximo una anterior. La última de la secuencia queda en NULL.
- Nueva columna `planificacion.modulo`, entero guardado, calculado con `(anio - 1) * 2 + semestre`. Con los valores reales de la tabla (año 1, 2 o 3 y semestre 1 o 2) da 1, 2, 3, 4, 5 y 6. `anio` y `semestre` se conservan y siguen identificando el período.
- La continuidad la define `planificacion_siguiente`. `modulo` sirve para ordenar, comparar y medir la distancia entre períodos.
- Nueva columna `planificacion.inicial`, `tinyint(1)` NOT NULL con default 0. Vale 1 cuando ninguna otra fila la nombra en `planificacion_siguiente`, y 0 cuando alguna la nombra. No se deduce de que su propia siguiente sea NULL.
- Generar la comisión siguiente deja de buscar el tramo por año y semestre y usa la planificación siguiente ya guardada.
- Script SQL autónomo para MariaDB 10.6, en este cambio, que agrega las columnas, completa `modulo`, completa la siguiente solo cuando no hay ambigüedad y deja consultas de diagnóstico. No se ejecuta en esta propuesta.
- El glosario documenta la auto-referencia. `anio` y `semestre` no se eliminan ni se reescriben.

## Capabilities

### New Capabilities

- `planificacion-siguiente`: la planificación guarda su módulo, si es inicial en la secuencia y, cuando corresponde, la planificación siguiente del mismo plan.

### Modified Capabilities

- `glosario-entidades`: se agrega `planificacion.planificacion_siguiente` → `planificacion.id`. El escenario vigente se llama «Las 45 claves foráneas documentadas están presentes» y debe conservar ese título.

## Impact

- `doc/fines.sql` y la base de producción MariaDB 10.6. El MySQL 8.4 local no acepta el mismo DDL condicional; el script no se adapta a 8.4 ni se ejecuta aquí.
- `fines-standalone`: `ComisionRepository::generarSiguiente` y `tramoSiguiente`. El período siguiente del calendario (`calendario.anio` / `calendario.semestre`) no cambia.
- Orden y comparación de tramos de planificación en `PlanificacionRepository` y `CalificacionRepository`, donde hoy se repite el orden por año y semestre.
- `doc/glosario.md`.
- No hay pantalla que cree o edite planificaciones. `wp/` y `src/Fines2/` no se actualizan.
- El cambio abierto `alumno-planificacion` también modifica el mismo escenario del glosario. Al aplicar este cambio hay que conservar las claves que ese otro cambio ya haya dejado en `doc/glosario.md`.

## Alcance

Confirmado:

- `modulo = (anio - 1) * 2 + semestre`, usando `planificacion.anio` y `planificacion.semestre`. Los ejemplos 4049 ilustran la misma fórmula con un año calendario; esta tabla no guarda ese año.
- La siguiente, si existe, es la del mismo plan y del módulo inmediato (`modulo + 1`). El tramo 3/2 no tiene siguiente aunque exista un módulo posterior.
- Si el tramo destino no existe, o hay más de una planificación en el origen o en el destino, `planificacion_siguiente` queda NULL. No se elige una fila entre varias.
- Una planificación no puede ser su propia siguiente ni formar un ciclo.
- `anio` y `semestre` permanecen. El módulo se almacena; no se calcula solo al consultar.
- `inicial` es 1 solo si no hay una planificación anterior según `planificacion_siguiente`. La última de una secuencia puede tener siguiente NULL y, si alguien la nombra, `inicial` queda en 0.
- `comision.comision_siguiente` sigue siendo la cadena de comisiones. No se reemplaza por esta relación.
- El `modulo` del JSON de ABC y la columna `modulo` del archivo de importación de alumnos nombran otra cosa. No se sustituyen por `planificacion.modulo`.

Fuera de este cambio:

- No se crea una pantalla de administración de planificaciones.
- No se ejecuta el SQL ni se modifica la base durante la propuesta.
- No se alteran `wp/`, `src/Fines2/` ni el cálculo del calendario destino.
- No se implementa `estado-abc-alumno` ni se retoma `alumno-planificacion`.

Decisiones técnicas que el diseño cierra: tipo entero, índice único, `CHECK`, triggers para mantener `modulo`, el alta con `inicial` en 1, el recálculo manual de `inicial` sin un trigger que toque otras filas, y el orden del script. No quedan decisiones funcionales pendientes.
