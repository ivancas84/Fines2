# Design

## Context

`planificacion.anio` y `planificacion.semestre` son `varchar(45)` NOT NULL. En la base local hay 39 filas: el año es 1, 2 o 3 y el semestre es 1 o 2. No hay unicidad de `(plan, anio, semestre)`. El glosario ya lo dice. En esa copia local ningún tramo está repetido, pero el esquema sí lo permite.

La única búsqueda de la planificación siguiente está en `ComisionRepository::generarSiguiente`. Calcula el tramo con `tramoSiguiente`: semestre 2 pasa al año siguiente semestre 1, cualquier otro semestre pasa a semestre 2 del mismo año, y año 3 semestre 2 no tiene siguiente. Después hace `SELECT id FROM planificacion WHERE plan = :plan AND anio = :anio AND semestre = :semestre LIMIT 1`, sin `ORDER BY`. Si hay dos filas, se queda con una cualquiera.

Esa acción se dispara en `POST /comisiones/{id}/generar-siguiente`. La comisión guarda su propia cadena en `comision.comision_siguiente`. El calendario destino se calcula aparte, con `calendario.anio` y `calendario.semestre`, en `resolveCalendarioDestino`.

No hay `INSERT` ni `UPDATE` de `planificacion` en el repositorio. No hay pantalla para crearlas o editarlas. Los scripts históricos `script/generar_comision_siguiente.php` y `script/generar_comisiones_siguientes.php` repiten el cálculo viejo; este cambio no los toca.

Otros usos de año y semestre de la planificación no buscan la fila siguiente: rótulos, el tramo final 3/2 en las vistas, el orden de listas, el filtro de calificaciones `CONCAT(anio, semestre) >= tramo`, el ingreso de ABC y la importación de alumnos. El `modulo` del JSON de ABC y la columna `modulo` del archivo de alumnos son otra cuenta.

## Goals / Non-Goals

**Goals:**

- Guardar `modulo` y mantenerlo igual a la fórmula aunque el alta o el cambio lleguen por SQL.
- Guardar `planificacion_siguiente` solo cuando el destino es único, del mismo plan y del módulo inmediato.
- Guardar `inicial` según las referencias entrantes, después de escribir esas relaciones.
- Hacer que generar la comisión siguiente lea esa columna.
- Dejar un script MariaDB 10.6 que se puede correr a mano y que muestra lo que no asignó.

**Non-Goals:**

- Una pantalla de planificaciones.
- Cambiar `comision.comision_siguiente` o el calendario destino.
- Cambiar el módulo de materia de ABC ni la columna `modulo` del archivo de importación.
- Adaptar `wp/` o `src/Fines2/`.
- Ejecutar el script contra la base local o la de producción durante la propuesta o el apply, salvo que después se pida aparte.

## Decisions

1. **`modulo` es `INT NOT NULL`, calculado con los valores ya guardados.** `(anio - 1) * 2 + semestre` sobre año 1 semestre 1 da 1, y sobre año 3 semestre 2 da 6. `INT` admite un año más grande si más adelante aparece, sin cambiar el tipo. Alternativa descartada: calcularlo solo en las consultas. No cumpliría el pedido de persistirlo. Alternativa descartada: usar el año de `calendario`. El usuario confirmó que el año es el de `planificacion`.

2. **La siguiente es `modulo + 1` del mismo `plan`, con la excepción año 3 semestre 2.** Esa excepción coincide con `tramoSiguiente` para los semestres 1 y 2. No se copia el comportamiento viejo de “cualquier semestre distinto de 2 pasa a semestre 2”: con semestres fuera de 1 y 2 la fila queda diagnosticada y sin siguiente. Un hueco (hay módulo 1 y módulo 3, no hay módulo 2) no se salta.

3. **Índice `UNIQUE` sobre `planificacion_siguiente`.** El usuario lo confirmó: como máximo una anterior. En MariaDB ese índice admite muchos NULL, así que varias filas pueden no tener siguiente. El índice y la clave foránea se llaman `planificacion_siguiente_FK`, igual que el par índice/clave de `alumno_plan_FK`. `ON DELETE NO ACTION` y `ON UPDATE NO ACTION`.

4. **El trigger recalcula `modulo` y no lee la tabla.** `BEFORE INSERT` y `BEFORE UPDATE` hacen `NEW.modulo = (anio - 1) * 2 + semestre` si año y semestre, ya recortados, son enteros; si no, `SIGNAL`. No lee otras filas. El alta además pone `inicial` en 1, como dice la decisión 9. Un trigger de `planificacion` que haga `SELECT` sobre `planificacion` choca con el error 1442 de MariaDB. Un `CHECK` no puede consultar otra fila. Por eso el mismo plan, el módulo inmediato y el ciclo no se imponen con trigger ni con `CHECK`. Se imponen en la migración, en las consultas de diagnóstico reejecutables y en `generarSiguiente`, que solo lee la columna. `CHECK planificacion_modulo_ck` iguala `modulo` a la fórmula con `TRIM` y `CAST`. `CHECK planificacion_siguiente_distinta_ck` exige NULL o un id distinto del propio.

5. **La migración no pisa una siguiente ya cargada y no elige entre repetidos.** Arma los pares mismo plan y `modulo + 1`, salvo el tramo 3/2. Asigna solo si el origen tiene un destino y ese destino tiene un solo origen, y solo si `planificacion_siguiente` es NULL. El resto queda NULL y sale en un `SELECT` con motivo: `fin_de_secuencia`, `sin_siguiente`, `destino_ambiguo`, `origen_compartido`, `ya_asignada`. Después de ese `UPDATE` completa `inicial` para todas las filas. No se crea una tabla permanente de revisión: no está en el glosario y el diagnóstico es una consulta.

6. **Generar la comisión siguiente deja de buscar por año y semestre.** Lee `planificacion.planificacion_siguiente`. Si es NULL y el tramo es 3/2, conserva el mensaje de que no hay tramo siguiente. Si es NULL por otra causa, informa que no hay una planificación siguiente asignada y no crea la comisión. Si el id no existe, la clave foránea ya lo impide; igual se comprueba por si el dato es viejo. `resolveCalendarioDestino` sigue igual. `tramoSiguiente` se elimina cuando ya no lo use ese método.

7. **El orden y la comparación de períodos de planificación pasan a `modulo`.** En `PlanificacionRepository::opciones` y en los `ORDER BY` de `CalificacionRepository` y de `ComisionRepository` que ordenan `planificacion.anio` y `planificacion.semestre`. El filtro `CONCAT(planificacion.anio, planificacion.semestre) >= tramo` pasa a comparar `modulo`. Con años 1 a 3 el orden visible no cambia. Los rótulos siguen mostrando año y semestre. El orden de `calendario` no se toca.

8. **`inicial` es `TINYINT(1) NOT NULL DEFAULT 0` y mira hacia atrás.** Es 1 cuando no existe otra fila con `planificacion_siguiente` igual al `id`, y 0 cuando existe al menos una. No se calcula con `planificacion_siguiente IS NULL` de la propia fila: eso solo dice que no tiene siguiente. La migración lo completa después de asignar las relaciones, con una tabla temporal de ids referenciados. Esa tabla equivale a `NOT EXISTS`: MariaDB 10.6 no deja un `UPDATE` con `NOT EXISTS` sobre la misma tabla. Una segunda corrida vuelve a calcular todas las filas y no pisa una siguiente ya cargada. Las relaciones que quedan NULL por ambigüedad no inventan una anterior: solo cuentan los enlaces escritos.

9. **Ningún trigger mantiene `inicial` de otras filas.** Un trigger de `planificacion` que lea o actualice `planificacion` obtiene el error 1442. No hay pantalla donde recalcularlo. El `BEFORE INSERT` pone `NEW.inicial = 1` sin leer la tabla, porque un id nuevo todavía no puede ser destino. El `BEFORE UPDATE` no toca `inicial`: cambiar la siguiente de una fila no cambia si esa fila es inicial, y no puede corregir el destino anterior ni el nuevo. Después de un cambio manual se corre el `UPDATE` comentado en el bloque C del script. No queda un procedimiento permanente.

10. **El volcado y el script de producción no son el mismo archivo.** `doc/fines.sql` describe el esquema final, con sintaxis estándar, sin `IF NOT EXISTS` ni `DELIMITER`. El script autónomo está en `openspec/changes/planificacion-siguiente/migracion_planificacion_siguiente.sql`, es idempotente y es el que se corre en MariaDB 10.6. No se copia a `fines-standalone/database/`.

11. **Glosario.** La entrada de Planificación dice que `planificacion_siguiente` es opcional, que como máximo una fila nombra a cada destino, que año y semestre siguen siendo el período, y que `inicial` es 1 cuando ninguna otra fila la nombra como siguiente. `inicial` no suma una clave foránea. El resumen de `doc/glosario.md` suma una clave. El cambio abierto `alumno-planificacion` también edita el escenario «Las 45 claves foráneas documentadas están presentes» y el resumen. El título de ese escenario no se renombra. Al editar el glosario se conservan las claves que ese otro cambio ya haya escrito; no se las borra para dejar el texto de esta delta.

## Risks / Trade-offs

- [Un `ALTER` confirma solo y no vuelve atrás con el resto del script] → El archivo lo dice al inicio. Antes del bloque que escribe, hay que copiar `planificacion`. Si el procedimiento hace `SIGNAL`, las columnas ya agregadas quedan; una segunda corrida las reutiliza.
- [MariaDB no puede prohibir un ciclo ni un salto de plan mientras se actualiza la misma tabla] → La migración no escribe esos casos. El diagnóstico los vuelve a listar. Una edición manual posterior puede romper la regla hasta que alguien corrija la fila. No hay pantalla que la escriba.
- [Un cambio manual de `planificacion_siguiente` deja `inicial` viejo en el destino anterior y en el nuevo] → No hay trigger que lo corrija: sería 1442. El bloque C deja el `UPDATE` para recalcular todas las filas por referencias entrantes. Volver a correr el script también lo recalcula, sin pisar una siguiente ya cargada.
- [Dos cambios abiertos reescriben el mismo escenario del glosario] → Archivar uno después del otro puede pisar la clave del que archivó primero. La tarea de glosario edita el archivo real y suma esta clave a lo que ya esté.
- [Los scripts históricos siguen calculando el tramo] → Quedan como están. Pueden divergir de `fines-standalone`.
- [El índice único impide que dos tramos repetidos apunten a la misma siguiente] → Es la decisión confirmada. La migración no asigna a ninguno de los dos y los muestra como `origen_compartido`.
- [MySQL 8.4 no corre el script] → No se reescribe para 8.4. Probar la pantalla en local, más adelante, exige un `ALTER` distinto. No forma parte de este archivo.

## Migration Plan

1. Copiar `planificacion` en la base de destino.
2. Correr el bloque A del script y leer los diagnósticos. Si hay año o semestre no enteros, no seguir.
3. Correr el resto con el cliente `mariadb`, sobre la base correcta. No pegarlo en DBeaver: `DELIMITER` no es SQL.
4. Leer los `SELECT` de motivos y los de `inicial`. `fin_de_secuencia` y los NULL por hueco o ambigüedad son un resultado válido. `con_anterior_marcadas_inicial` y `sin_anterior_marcadas_no_inicial` tienen que ser 0. `modulo` NULL no lo es: el procedimiento se detiene antes de `NOT NULL`, el índice, la clave, los `CHECK` y los triggers.
5. `doc/fines.sql` ya describe el esquema final, con `modulo`, `planificacion_siguiente` e `inicial`. El apply de la aplicación actualiza el glosario y `generarSiguiente`. No ejecuta este SQL.

Para deshacer el esquema, en orden: quitar los triggers, los `CHECK`, la clave foránea, el índice único y las columnas `modulo`, `planificacion_siguiente` e `inicial`. Eso borra los enlaces cargados. La copia del paso 1 es la vía para recuperarlos. No hay que tocar `anio` ni `semestre`.

Cómo ejecutarlo:

```text
mariadb -u USUARIO -p NOMBRE_BASE < openspec/changes/planificacion-siguiente/migracion_planificacion_siguiente.sql
```

El archivo explica cada bloque y qué resultado hay que mirar antes del siguiente.

## Open Questions

Ninguna. El módulo 1 a 6, la unicidad de la siguiente y la regla «mismo plan y módulo inmediato» quedaron confirmados.
