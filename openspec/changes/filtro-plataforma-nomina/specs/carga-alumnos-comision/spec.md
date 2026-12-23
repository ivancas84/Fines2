# Spec Delta

## Purpose

Permite cargar en una comisión solo las filas de la nómina pegada que la planilla marca para entrar, y deja el alta igual cuando esa marca no viene.

## ADDED Requirements

### Requirement: Encabezados del filtro
La nómina MUST aceptar una columna opcional de filtro con encabezado `plataforma`, `confirmado`, `conf` o `pf`. MUST usar la misma normalización que el resto de los encabezados. Esas columnas MUST nombrar el mismo dato. Si hay más de una, un valor no vacío MUST pisar a uno vacío y, si ambos tienen texto, MUST ganar el de la derecha.

#### Scenario: Alias en cualquier orden
- **WHEN** el encabezado trae `PF` o `Confirmado` junto con el documento
- **THEN** esa columna filtra las filas y el documento sigue siendo obligatorio

#### Scenario: Dos alias a la vez
- **WHEN** la misma nómina trae `plataforma` vacía y `pf` con `si`
- **THEN** la fila se considera marcada para entrar

### Requirement: Sin la columna se procesa todo
Si el encabezado no incluye ninguno de esos nombres, cada fila MUST procesarse con las reglas actuales de la nómina.

#### Scenario: Nómina anterior
- **WHEN** se pega una nómina que solo trae documento, nombres y el resto de las columnas ya aceptadas
- **THEN** ninguna fila se omite por filtro

### Requirement: Valor que habilita la fila
Con la columna presente, la fila MUST procesarse solo si el valor es verdadero. MUST ser verdadero un número distinto de cero, la palabra `verdadero`, o un texto cuya primera letra sea `t`, `1`, `s`, `y` u `o`. La comparación MUST ignorar mayúsculas y espacios de los extremos.

#### Scenario: Variantes afirmativas
- **WHEN** la celda es `1`, `s`, `Si`, `Sí`, `SI`, `true` o `verdadero`
- **THEN** la fila se procesa con las reglas actuales de la nómina

### Requirement: Valor que omite la fila
Con la columna presente, un valor que no es verdadero MUST omitir la fila. La celda vacía, `0`, `no`, `falso` y `false` MUST ser falso. Una fila omitida MUST NOT crear ni actualizar persona, alumno ni su vínculo con la comisión, MUST NOT contarse como error y MUST NOT reservar el documento para el control de duplicados.

#### Scenario: Fila en falso
- **WHEN** la celda es vacía, `0`, `no` o `falso`
- **THEN** esa fila no se graba y el informe no la cuenta como error

#### Scenario: El mismo documento vuelve marcado
- **WHEN** una fila en falso y otra posterior en verdadero repiten el mismo documento
- **THEN** solo se procesa la fila verdadera

#### Scenario: Fila en falso con dato inválido
- **WHEN** la fila está en falso y además tiene la fecha vacía o un documento que no sirve
- **THEN** no se informa error de esa fila

### Requirement: El filtro no es la confirmación de dirección
Marcar la fila para entrar MUST NOT escribir por sí solo la confirmación de dirección del alumno. Ese dato MUST quedar marcado solo cuando la búsqueda de planificación de ingreso devuelve una única fila.

#### Scenario: Fila afirmativa sin año ni módulo
- **WHEN** la fila está en verdadero y no trae ingreso ni módulo
- **THEN** se procesa y no queda confirmada la dirección por causa de esta columna

### Requirement: Ingreso define año y semestre
`ingreso` y `anio_ingreso` MUST nombrar el mismo dato. Un solo número MUST buscar, en el plan de la comisión, ese año y el semestre 1. Dos números, en el orden en que aparecen, MUST usar el primero como año y el segundo como semestre. `2°1C` MUST ser año 2 y semestre 1. Ningún número, o más de dos, MUST NOT asignar planificación ni marcar Confirmado dirección.

#### Scenario: Un número
- **WHEN** la celda de ingreso es `1` o `1°` y el módulo está vacío
- **THEN** se busca la planificación de año 1 y semestre 1 del plan de la comisión

#### Scenario: Dos números
- **WHEN** la celda de ingreso es `2°1C` y el módulo está vacío
- **THEN** se busca la planificación de año 2 y semestre 1 del plan de la comisión

### Requirement: Módulo compara planificacion.modulo
Si la celda `modulo` tiene un entero y la celda de ingreso está vacía, la búsqueda MUST usar el plan de la comisión y `planificacion.modulo` igual a ese entero. MUST NOT imponer un máximo. Un texto que no empieza con dígito MUST NOT buscar.

#### Scenario: Módulo mayor que 6
- **WHEN** la celda de módulo es `7` y el ingreso está vacío
- **THEN** se busca la planificación del plan de la comisión cuyo módulo es 7

#### Scenario: Módulo que no es un número
- **WHEN** la celda de módulo es `modulo 1` y el ingreso está vacío
- **THEN** no se asigna planificación ni se marca Confirmado dirección

### Requirement: Ingreso y módulo no van juntos
Si la celda de ingreso y la celda de módulo tienen valor, MUST NOT asignar planificación ni marcar Confirmado dirección, y MUST informar el conflicto.

#### Scenario: Las dos celdas completas
- **WHEN** el ingreso es `1` y el módulo es `2`
- **THEN** no se asigna planificación y el informe avisa el conflicto

### Requirement: Una sola planificación marca la dirección
Confirmado dirección MUST quedar marcado cuando la búsqueda devuelve una única planificación, también si el alumno ya tenía esa misma. Cero filas o más de una MUST NOT elegir una, MUST NOT marcar la dirección de un alumno nuevo y MUST NOT apagar una marca ya guardada.

#### Scenario: Una sola fila
- **WHEN** el plan de la comisión tiene una sola planificación para el año y el semestre, o para el módulo, buscados
- **THEN** esa planificación queda como ingreso y Confirmado dirección queda marcado

#### Scenario: Ninguna o varias
- **WHEN** la búsqueda no devuelve filas, o devuelve más de una
- **THEN** no se asigna planificación y un alumno nuevo queda sin la dirección marcada

### Requirement: Informe y ayuda
El informe MUST mostrar cuántas filas omitió el filtro, separadas de las procesadas y de los errores. La pantalla MUST explicar que la columna es opcional y que, si no está, entran todas las filas.

#### Scenario: Resumen con omitidas
- **WHEN** de tres filas una está en falso, una se procesa y una falla por documento vacío estando en verdadero
- **THEN** el informe muestra 3 filas, 1 procesada, 1 error y 1 omitida
