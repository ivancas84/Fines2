# Spec Delta

## Purpose

La planificación guarda el módulo de su año y semestre, si es inicial en la secuencia, y la planificación siguiente del mismo plan cuando esa continuidad se puede determinar sin ambigüedad.

## ADDED Requirements

### Requirement: Módulo almacenado

`planificacion.modulo` MUST ser un entero persistido igual a `(anio - 1) * 2 + semestre` de la misma fila. `anio` y `semestre` MUST conservarse y seguir identificando el período.

#### Scenario: Primer tramo

- **WHEN** una planificación tiene año 1 y semestre 1
- **THEN** `modulo` es 1

#### Scenario: Tramo final

- **WHEN** una planificación tiene año 3 y semestre 2
- **THEN** `modulo` es 6

#### Scenario: Alta o cambio de período

- **WHEN** se crea una planificación o cambian su año o su semestre
- **THEN** `modulo` queda igual a la fórmula, sin depender de calcularlo solo al consultar

### Requirement: Planificación siguiente

`planificacion.planificacion_siguiente` MUST ser una clave foránea opcional a `planificacion.id`. Cada planificación MUST tener como máximo una siguiente, y cada planificación MUST ser la siguiente de como máximo una anterior.

#### Scenario: Tramo 3/2

- **WHEN** la planificación es año 3 y semestre 2
- **THEN** `planificacion_siguiente` es NULL

#### Scenario: Destino único del mismo plan

- **WHEN** el mismo plan tiene una sola planificación cuyo módulo es el actual más uno
- **THEN** `planificacion_siguiente` apunta a esa fila

#### Scenario: Destino ausente o repetido

- **WHEN** no hay una fila de ese módulo, o hay más de una en el origen o en el destino
- **THEN** `planificacion_siguiente` queda NULL y no se elige una fila

#### Scenario: Otro plan o tramo no inmediato

- **WHEN** la candidata es de otro plan o su módulo no es el inmediato siguiente
- **THEN** no se usa como `planificacion_siguiente`

#### Scenario: Propia fila o ciclo

- **WHEN** la siguiente sería la propia planificación o cerraría un ciclo
- **THEN** la asignación no se guarda

### Requirement: Generar la comisión siguiente

Al generar la comisión del tramo siguiente, el sistema MUST usar la planificación indicada por `planificacion_siguiente`. MUST NOT elegir una planificación buscando por año y semestre. Si la referencia es NULL, MUST rechazar la operación y no crear esa comisión.

#### Scenario: Referencia presente

- **WHEN** la planificación de la comisión tiene `planificacion_siguiente`
- **THEN** la comisión generada queda en esa planificación

#### Scenario: Sin referencia

- **WHEN** `planificacion_siguiente` es NULL
- **THEN** no se crea la comisión siguiente

### Requirement: Migración sin sobrescribir

La migración MUST completar `modulo` donde la fórmula tiene año y semestre enteros. MUST completar `planificacion_siguiente` solo en el caso unívoco y solo si el valor actual es NULL. Después MUST calcular `inicial` por referencias entrantes. MUST NOT modificar `anio` ni `semestre`. MUST listar las filas no asignadas y el motivo.

#### Scenario: Segunda corrida

- **WHEN** `planificacion_siguiente` ya tiene un valor
- **THEN** la migración no lo reemplaza y vuelve a calcular `inicial` de todas las filas

#### Scenario: Caso ambiguo visible

- **WHEN** hay más de una candidata o más de un origen para el mismo destino
- **THEN** esas filas siguen con `planificacion_siguiente` NULL y aparecen en el diagnóstico

### Requirement: Planificación inicial

`planificacion.inicial` MUST ser `tinyint(1)` NOT NULL con default 0. MUST valer 1 si ninguna otra fila tiene `planificacion_siguiente` igual a su id, y 0 si alguna la referencia. MUST NOT decidirse con `planificacion_siguiente IS NULL` de la propia fila.

#### Scenario: Sin anterior

- **WHEN** ninguna planificación tiene `planificacion_siguiente` igual al id
- **THEN** `inicial` es 1

#### Scenario: Con anterior

- **WHEN** otra planificación la nombra en `planificacion_siguiente`
- **THEN** `inicial` es 0

#### Scenario: Tramo intermedio

- **WHEN** la planificación tiene anterior y también siguiente
- **THEN** `inicial` es 0

#### Scenario: Última de la secuencia

- **WHEN** tiene anterior y su propia `planificacion_siguiente` es NULL
- **THEN** `inicial` es 0

#### Scenario: Secuencia de una sola planificación

- **WHEN** es la única de su secuencia y nadie la nombra
- **THEN** `inicial` es 1

#### Scenario: Varias secuencias del mismo plan

- **WHEN** el mismo plan tiene varias secuencias independientes
- **THEN** cada planificación sin anterior queda con `inicial` 1

#### Scenario: Relación ambigua no asignada

- **WHEN** la migración deja `planificacion_siguiente` NULL por destino ambiguo u origen compartido
- **THEN** ese NULL no se usa como anterior, e `inicial` sigue solo las referencias que sí quedaron escritas

#### Scenario: Alta

- **WHEN** se inserta una planificación
- **THEN** `inicial` queda en 1, porque su id todavía no puede ser destino

#### Scenario: Cambio manual de la siguiente

- **WHEN** alguien cambia `planificacion_siguiente` por SQL y no recalcula
- **THEN** el esquema no corrige solo el `inicial` de las otras filas; hace falta el `UPDATE` documentado en el script
