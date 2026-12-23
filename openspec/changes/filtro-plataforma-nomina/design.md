# Design

## Context

Ver proposal.md. El filtro de plataforma ya está en el parser y en `AlumnosComisionImportRepository::import`. La planificación de ingreso sigue pidiendo año y módulo juntos: el año es el primer carácter y la paridad del módulo define el semestre. `confirmado_direccion` queda en 1 solo cuando esa búsqueda devuelve un id.

## Goals / Non-Goals

**Goals:**

- Reconocer los cuatro encabezados como un solo campo de filtro.
- Omitir la fila antes de validar el documento y antes de abrir la transacción.
- Contar las omitidas en el informe, aparte de procesadas y errores.
- Poder probar la lectura del valor y el tramo sin base de datos.
- Resolver la planificación con `ingreso` o con `modulo`, y marcar Confirmado dirección solo si hay una única fila.

**Non-Goals:**

- Cambiar `toBool` para las banderas que se guardan en el alumno.
- Persistir el texto de la columna de plataforma.
- Hacer que la columna de plataforma marque Confirmado dirección.
- Imponer un máximo al módulo.

## Decisions

1. **Un solo campo interno.** Los cuatro encabezados se agregan al mapa del parser y apuntan al mismo campo. La normalización y la regla de columnas repetidas ya existen: no hace falta otro camino. Alternativa descartada: inspeccionar el encabezado crudo otra vez en el repositorio.

2. **La fila se decide al empezar `import`, antes del DNI.** Si el campo está en la fila y no es verdadero, se suma una omitida, se escribe un mensaje informativo y se sigue con la próxima fila. No se llama a `cuilDni` para decidir el duplicado, no se abre transacción y no se toca la base. Así una fila en falso con fecha inválida o documento vacío no aparece como error, y un mismo documento puede procesarse en una fila posterior en verdadero. Alternativa descartada: tratarla como error. Haría fallar una planilla filtrada a propósito.

3. **Verdadero es `toBool` o la palabra `verdadero`.** Se reutiliza `toBool` y, además, se acepta la palabra completa `verdadero` luego de recortar y pasar a minúsculas. No se modifica `toBool`, para no cambiar `tiene_dni` y el resto. Alternativa descartada: una lista cerrada solo con `1`, `si`, `sí`, `s` y `true`. Dejaría afuera `yes`, `ok` y `2`, que la misma nómina ya trata como verdadero en las otras columnas.

4. **El informe suma `omitidas`.** `rows_total` sigue siendo la cantidad de filas con algún dato. Procesadas y errores no incluyen las omitidas. La vista muestra el cuarto número y el aviso final lo nombra. El mensaje de cada fila omitida es informativo, no un error.

5. **La ayuda nombra la columna.** En la lista de la pantalla se agrega que `plataforma`, `confirmado`, `conf` o `pf` son opcionales, que un falso no se carga y que sin la columna entran todas. También nombra `ingreso` y `modulo`.

6. **El tramo sale de una función pura.** `ingreso` y `anio_ingreso` apuntan al mismo campo. Se leen los dígitos en orden. Un dígito arma año y semestre `1`. Dos dígitos arman año y semestre. `2°1C` es año `2` y semestre `1`. Cero dígitos o más de dos no arman tramo. La búsqueda sigue siendo `idsPorTramo` del plan de la comisión. No hay una lista cerrada de años o semestres: si no existe esa fila, no se asigna. Alternativa descartada: seguir usando solo el primer carácter y exigir el módulo para el semestre.

7. **El módulo se compara, no se traduce.** Si el ingreso está vacío y la celda de módulo, recortada, empieza con dígito, el entero de esa celda se busca en `planificacion.modulo` del plan de la comisión. `5°` es 5 y `12` es 12. No hay tope. Un texto que no empieza con dígito no busca. Cero filas o más de una no eligen id. Alternativa descartada: convertir 1..6 en año y semestre. Obliga a tocar el código cada vez que aparezca un módulo nuevo.

8. **Las dos celdas con valor no se resuelven.** Si ingreso y módulo tienen texto, se avisa y no se asigna. Una nómina que hoy manda año y módulo juntos deja de resolver el tramo hasta que deje una sola de las dos columnas. Alternativa descartada: dar prioridad al módulo. El usuario pidió que no vayan juntas.

9. **Confirmado dirección acompaña a la única fila.** Alumno nuevo: 1 si hay un id, 0 si no. Alumno existente: se pone 1 cuando hay un id, aunque sea el que ya tenía. Si no hay un id, no se apaga un 1 ya guardado. La columna de plataforma no entra en esta cuenta.

## Risks / Trade-offs

- [Una nómina que ya tenía `pf`, `conf`, `plataforma` o `confirmado` como nota pasa a filtrar] → Quedó explícito en el alcance. Sin la columna, el comportamiento actual se mantiene.
- [Una columna presente y toda vacía omite todas las filas] → Es el falso definido para la celda vacía. La ayuda tiene que decirlo para que no se lea como un fallo silencioso.
- [`ok`, `otro` o `tal` quedan en verdadero por la primera letra] → Es la misma lectura que las banderas de la nómina, más la palabra `verdadero`. Evita dos criterios distintos en la misma planilla.
- [El nombre `confirmado` se confunde con `confirmado_direccion`] → El filtro no escribe ese campo. Lo marca la planificación encontrada.
- [Una nómina con `anio_ingreso` y `modulo` a la vez deja de asignar] → Hay que dejar una sola columna. La ayuda tiene que decirlo.
- [Dos planificaciones del mismo plan comparten módulo] → No se elige ninguna y no se marca la dirección.

## Migration Plan

No hay SQL. El cambio sale con el código de `fines-standalone`. Volver atrás es revertir el parser, el repositorio y la vista. Las nóminas sin la columna no dependen del despliegue para seguir cargando.

## Open Questions

Ninguna. Los supuestos del proposal quedan cerrados en la spec de este cambio.
