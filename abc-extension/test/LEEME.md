# Pruebas
`mock.html` imita la ventana "Administración del alumno" (#nuevoDialog / abmAlumnoForm) y la pantalla de notas
(abmAlumnoTituloForm / table#table_materias) con carga dinámica, un jQuery falso que registra llamadas y contadores
de clics en Guardar/NUEVA NOTA/Enviar/Anular. No accede al sitio real.

    npm i puppeteer-core     # en cualquier carpeta; usa el Chrome instalado
    NODE_PATH=<esa carpeta>/node_modules node test/run-tests.js

Regenerar mock y ejemplos (desde la carpeta de la extensión): `python3 test/generar_ejemplos.py && python3 test/generar_mock.py`.
