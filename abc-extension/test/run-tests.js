/* Pruebas automáticas contra test/mock.html (NO toca el sitio real del ABC).
 * Uso: NODE_PATH=<carpeta con puppeteer-core> node test/run-tests.js */
const path = require('path'), fs = require('fs');
const puppeteer = require('puppeteer-core');
const M = require('../src/matcher.js');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'test', 'mock.html');
const EJ = fs.readFileSync(path.join(ROOT, 'ejemplo.json'), 'utf8');
const EJ2 = fs.readFileSync(path.join(ROOT, 'ejemplo_nombres_distintos.json'), 'utf8');
const DJ = fs.readFileSync(path.join(ROOT, 'ejemplo_dejayam.json'), 'utf8');
const DJ2 = fs.readFileSync(path.join(ROOT, 'ejemplo_dejayam_nombres_distintos.json'), 'utf8');
const DJEXP = JSON.parse(fs.readFileSync(path.join(__dirname, 'esperado_dejayam.json'), 'utf8'));
const FG = fs.readFileSync(path.join(ROOT, 'ejemplo_fines2_gestion.json'), 'utf8');
const FG2 = fs.readFileSync(path.join(ROOT, 'ejemplo_fines2_gestion_nombres_distintos.json'), 'utf8');
const FGEXP = JSON.parse(fs.readFileSync(path.join(__dirname, 'esperado_fines2_gestion.json'), 'utf8'));
const ING3 = fs.readFileSync(path.join(ROOT, 'ejemplo_dejayam_ingreso_3.json'), 'utf8');
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; console.log('  ✔ ' + msg); } else { fail++; console.log('  ✖ ' + msg); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function inject(page) {
  for (const f of ['src/page-bridge.js', 'src/matcher.js', 'src/content.js'])
    await page.addScriptTag({ content: fs.readFileSync(path.join(ROOT, f), 'utf8') });
  await page.waitForFunction(() => document.getElementById('abcx-host') && window.__abcx);
}
const P = (page, fn, ...a) => page.evaluate(fn, ...a);
async function btn(page, id) { await P(page, id => document.getElementById('abcx-host').shadowRoot.querySelector(id).click(), id); await sleep(150); }
async function setJson(page, txt) { await P(page, t => { const ta = document.getElementById('abcx-host').shadowRoot.querySelector('#abcx-json'); ta.value = t; ta.dispatchEvent(new Event('input')); }, txt); await sleep(600); }
async function alerts(page) { return P(page, () => [...document.getElementById('abcx-host').shadowRoot.querySelectorAll('#alerts div')].map(d => d.className + ': ' + d.textContent)); }
async function logs(page) { return P(page, () => [...document.getElementById('abcx-host').shadowRoot.querySelectorAll('#abcx-log div')].map(d => d.textContent)); }
async function val(page, id) { return P(page, id => { const e = document.getElementById(id); return e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).text : e.value; }, id); }
async function screen(page) { return P(page, () => document.getElementById('abcx-host').shadowRoot.querySelector('#scr').textContent); }
async function clearMaps(page) {
  await P(page, () => {
    if (window.__abcx) window.__abcx.S.saved = {};
    try { localStorage.removeItem('abcx_mappings'); } catch (e) {}
  });
}

(async () => {
  console.log('== 1. Matcher (Node)');
  const abc = JSON.parse(fs.readFileSync(path.join(__dirname, 'materias_abc_mock.json'), 'utf8'));
  const rows = []; let id = 1;
  [['A1', 1], ['A2', 2], ['A3', 3]].forEach(([k, an]) => abc[k].forEach(n => rows.push({ id: String(id++), anio: an, nombre: n })));
  for (const [file, txt] of [['ejemplo.json', EJ], ['ejemplo_nombres_distintos.json', EJ2]]) {
    const d = JSON.parse(txt);
    const r = M.matchMaterias(d.materias, rows, {}, M.planKey(d.plan));
    let bad = [];
    d.materias.forEach((m, i) => {
      const row = rows.find(x => x.id === r[i].rowId);
      const expected = m.nombre === 'Taller de Ajedrez' ? null : m.anio;
      if (expected === null) { if (row) bad.push(m.nombre + ' -> ' + row.nombre); return; }
      if (!row || row.anio !== m.anio || M.core(row.nombre).slice(0, 5) !== M.core(m.nombre).slice(0, 5)) bad.push(m.nombre + ' -> ' + (row ? row.nombre : 'NADA'));
    });
    ok(bad.length === 0, file + ': ' + d.materias.length + ' materias asociadas correctamente' + (bad.length ? ' — FALLAS: ' + bad.join(', ') : ''));
  }
  ok(M.normalize('Matemática III, (Ciclo)') === 'matematica 3 ciclo', 'normalize: tildes, puntuación y romanos');

  console.log('== 1b. Matcher DEJAyAM (módulos, números, sinónimos)');
  const djRows = []; let did = 206779;
  ['1', '2', '3'].forEach(an => abc.DJ[an].forEach(n => djRows.push({ id: String(did++), anio: +an, nombre: n })));
  const one = j => { const r = M.matchMaterias([j], djRows, {}, 'x')[0]; return { got: (djRows.find(z => z.id === r.rowId) || {}).nombre || null, r }; };
  const cases = [
    [{ anio: 2, nombre: 'Matemática 3' }, 'M3 - MATEMÁTICA 3'], [{ anio: 2, nombre: 'Matemática M3' }, 'M3 - MATEMÁTICA 3'],
    [{ anio: 2, nombre: 'M3 Matemática' }, 'M3 - MATEMÁTICA 3'], [{ anio: 2, nombre: 'Matematica IV' }, 'M4 - MATEMÁTICA 4'],
    [{ anio: 2, nombre: 'Inglés 3' }, 'M3 - LENGUA ADICIONAL 3'], [{ anio: 2, nombre: 'Ingles 4' }, 'M4 - LENGUA ADICIONAL 4'],
    [{ anio: 2, nombre: 'TIC 4' }, 'M4 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 4'], [{ anio: 3, nombre: 'Informática 5' }, 'M5 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 5'],
    [{ anio: 1, nombre: 'Ed. Física 1' }, 'M1 - EDUCACIÓN FÍSICA 1'], [{ anio: 1, nombre: 'Arte 2' }, 'M2 - EDUCACIÓN ARTÍSTICA 2'],
    [{ anio: 1, nombre: 'Ed. Artística 1' }, 'M1 - EDUCACIÓN ARTÍSTICA 1'], [{ anio: 3, nombre: 'Lengua 6' }, 'M6 - PRÁCTICAS DEL LENGUAJE 6'],
    [{ anio: 2, nombre: 'Prácticas del Lenguaje 4' }, 'M4 - PRÁCTICAS DEL LENGUAJE 4'], [{ anio: 2, nombre: 'DDHH 2' }, 'M4 - DERECHOS HUMANOS 2'],
    [{ modulo: 5, nombre: 'Filosofía 1' }, 'M5 - FILOSOFÍA 1'], [{ nombre: 'M6 - QUÍMICA Y SOCIEDAD' }, 'M6 - QUÍMICA Y SOCIEDAD'],
    [{ anio: 2, nombre: 'Física y Fenómenos Naturales' }, 'M3 - FÍSICA Y FENÓMENOS NATURALES'],
    // nunca automáticas: número/módulo distinto o ambiguo
    [{ modulo: 4, nombre: 'Matemática 3' }, null], [{ anio: 3, modulo: 6, nombre: 'Matemática 5' }, null],
    [{ anio: 2, nombre: 'Matemática' }, null], [{ anio: 3, nombre: 'Ed. Artística' }, null], [{ anio: 1, nombre: 'Matemática 3' }, null],
    [{ anio: 2, nombre: 'Derechos Humanos 3' }, null]
  ];
  const cbad = cases.filter(([j, e]) => one(j).got !== e).map(([j, e]) => JSON.stringify(j) + ' -> ' + one(j).got + ' (esperado ' + e + ')');
  ok(cbad.length === 0, cases.length + ' casos de sinónimos / módulo / número' + (cbad.length ? ' — ' + cbad.join('; ') : ''));
  ok(/dudosa/.test(one({ modulo: 4, nombre: 'Matemática 3' }).r.motivo) && one({ modulo: 4, nombre: 'Matemática 3' }).r.suggestion, 'número distinto -> sólo sugerencia "dudosa"');
  ok(/ambigua/.test(one({ anio: 2, nombre: 'Matemática' }).r.motivo), 'sin número ni módulo -> "ambigua"');
  for (const [file, txt, exp] of [['ejemplo_dejayam.json', DJ, null], ['ejemplo_dejayam_nombres_distintos.json', DJ2, DJEXP]]) {
    const d = JSON.parse(txt); const e = exp || d.materias.map(m => m.nombre);
    const r = M.matchMaterias(d.materias, djRows, {}, M.planKey(d.plan));
    const bad = r.map((x, i) => [(djRows.find(z => z.id === x.rowId) || {}).nombre || null, e[i], d.materias[i].nombre]).filter(([g, ex]) => g !== ex);
    ok(bad.length === 0, file + ': ' + d.materias.length + ' materias asociadas como se esperaba' + (bad.length ? ' — ' + bad.map(b => b[2] + '->' + b[0]).join('; ') : ''));
  }
  const PO = [[1156, '014 Sec. Estatal Bachiller Ciencias Naturales, Salud y Ambiente'], [723, 'BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES - RESOLUCIÓN N° 6.321/95'], [724, 'BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN - RESOLUCIÓN N° 6.321/95'], [4929, '02 - DEJAyAM - BACHILLER EN CIENCIAS NATURALES.'], [4878, '01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES.']].map(([value, text]) => ({ value, text }));
  const pv = p => { const r = M.matchPlan(p, PO); return r && r.index >= 0 ? PO[r.index].value : null; };
  const pm = p => (M.matchPlan(p, PO) || {}).metodo;
  ok(pv({ nombre: '01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22' }) === 4878, 'plan DEJAyAM por nombre con resolución -> 4878');
  ok(pv({ nombre: 'DEJAyAM - Bachiller en Ciencias Sociales' }) === 4878, 'plan DEJAyAM por nombre parcial -> 4878');
  ok(pv({ nombre: 'BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES – RES. 6.321/95' }) === 723, 'plan FINES 2 Cs. Sociales con "RES." -> 723');
  ok(pv({ nombre: 'cualquier cosa', codigo_abc: 4878 }) === 4878, 'codigo_abc tiene prioridad');
  ok(pv({ nombre: '02 - DEJAyAM - BACHILLER EN CIENCIAS NATURALES' }) === null && pm({ nombre: '02 - DEJAyAM - BACHILLER EN CIENCIAS NATURALES' }) === 'no-soportado', '02 DEJAyAM Naturales: plan no soportado (no se confunde con 4878 ni se elige 4929)');
  ok(pv({ nombre: 'BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN RESOLUCIÓN N° 6.321/95' }) === 724, 'plan FINES 2 Gestión por nombre con resolución -> 724');
  ok(pv({ nombre: 'Bachiller FinEs 2 orientado en Gestión y Administración' }) === 724, 'plan FINES 2 Gestión por nombre parcial -> 724');
  ok(pv({ codigo_abc: '724' }) === 724, 'plan 724 por codigo_abc');
  ok(pv({ nombre: 'BACHILLER (FINES 2)' }) === null && pm({ nombre: 'BACHILLER (FINES 2)' }) === 'sin-orientacion', 'FINES 2 sin orientación: no elige 723 ni 724 (nunca por prefijo solo)');
  ok(pv({ nombre: '014 Sec. Estatal Bachiller Ciencias Naturales' }) === null && pm({ codigo_abc: 1156 }) === 'no-soportado', 'planes 014 / código 1156: plan no soportado');
  ok(!M.identifyPlan({ nombre: 'DM 003' }).soportado, 'DM 003: plan no soportado');

  console.log('== 1c. Matcher FINES 2 Gestión (año, romanos ECONOMÍA APLICADA I/II)');
  const gRows = [];
  ['1', '2', '3'].forEach(an => abc.G[an].forEach(x => gRows.push({ id: String(x.id), anio: +an, nombre: x.nombre })));
  ok(gRows.length === 30 && gRows[0].id === '26751' && gRows[gRows.length - 1].id === '26764', 'ids reales de plan 724 (26751…26764)');
  const gone = j => { const r = M.matchMaterias([j], gRows, {}, 'x')[0]; return { got: (gRows.find(z => z.id === r.rowId) || {}).nombre || null, anio: (gRows.find(z => z.id === r.rowId) || {}).anio, r }; };
  const gcases = [
    [{ anio: 1, nombre: 'Lengua y Literatura' }, 'LENGUA Y LITERATURA', 1],
    [{ anio: 2, nombre: 'Lengua y Literatura' }, 'LENGUA Y LITERATURA', 2],
    [{ anio: 3, nombre: 'Lengua y Lit.' }, 'LENGUA Y LITERATURA', 3],
    [{ anio: 1, nombre: 'Economía Aplicada I' }, 'ECONOMÍA APLICADA I', 1],
    [{ anio: 2, nombre: 'Economia Aplicada II' }, 'ECONOMÍA APLICADA II', 2],
    [{ anio: 3, nombre: 'Economía' }, 'ECONOMÍA', 3],
    [{ anio: 3, nombre: 'Problemática Social Contemporánea' }, 'PROBLEMÁTICA SOCIAL CONTEMPORANEA', 3],
    [{ anio: 1, nombre: 'Org. y Adm. de Empresas' }, 'ORGANIZACIÓN Y ADMINISTRACIÓN DE EMPRESAS', 1],
    [{ anio: 2, nombre: 'Adm. de Personal' }, 'ADMINISTRACIÓN DE PERSONAL', 2],
    [{ anio: 3, nombre: 'Sist. de Información Contable' }, 'SISTEMA DE INFORMACIÓN CONTABLE', 3],
    [{ anio: 2, nombre: 'Economía Aplicada I' }, null, null],
    [{ anio: 3, nombre: 'Economía Aplicada II' }, null, null],
    [{ anio: 1, nombre: 'Economía' }, null, null],
    [{ anio: 1, nombre: 'Economía Aplicada' }, null, null],
    [{ nombre: 'Lengua y Literatura' }, null, null]
  ];
  const gbad = gcases.filter(([j, e]) => gone(j).got !== e).map(([j, e]) => JSON.stringify(j) + ' -> ' + gone(j).got + ' (esperado ' + e + ')');
  ok(gbad.length === 0, gcases.length + ' casos de año / romanos / abreviaturas' + (gbad.length ? ' — ' + gbad.join('; ') : ''));
  ok(gone({ anio: 2, nombre: 'Lengua y Literatura' }).anio === 2, 'LENGUA Y LITERATURA se asocia al año del JSON, no a otro');
  ok(/dudosa/.test(gone({ anio: 2, nombre: 'Economía Aplicada I' }).r.motivo), 'ECONOMÍA APLICADA I en 2°: no se confunde con la II');
  ok(/ambigua/.test(gone({ nombre: 'Lengua y Literatura' }).r.motivo), 'sin año, nombre repetido en 3 años: ambigua');
  for (const [file, txt, exp] of [['ejemplo_fines2_gestion.json', FG, null], ['ejemplo_fines2_gestion_nombres_distintos.json', FG2, FGEXP]]) {
    const d = JSON.parse(txt); const e = exp || d.materias.map(m => m.nombre);
    const r = M.matchMaterias(d.materias, gRows, {}, M.planKey(d.plan));
    const bad = r.map((x, i) => [(gRows.find(z => z.id === x.rowId) || {}).nombre || null, e[i], d.materias[i].nombre]).filter(([g, ex]) => g !== ex);
    ok(bad.length === 0, file + ': ' + d.materias.length + ' materias asociadas como se esperaba' + (bad.length ? ' — ' + bad.map(b => b[2] + '->' + b[0]).join('; ') : ''));
  }

  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });
  page.on('pageerror', e => { fail++; console.log('  ✖ error JS en la página: ' + e.message); });
  await page.goto(URL); await P(page, () => localStorage.clear()); await page.reload();
  await inject(page);

  console.log('== 2. Panel y validación sin pantalla');
  ok(await screen(page).then(s => s.startsWith('ninguna')), 'sin pantalla detectada al inicio');
  await setJson(page, EJ2); await btn(page, '#b-val');
  let al = await alerts(page);
  ok(al.some(a => /error/.test(a) && /Fecha de nacimiento inválida/.test(a)), 'alerta: fecha inválida');
  ok(al.some(a => /aviso/.test(a) && /Ciudad de nacimiento/.test(a)), 'aviso (no error): ciudad vacía, es opcional');
  ok(al.some(a => /error/.test(a) && /fuera de rango/.test(a)), 'alerta: nota 3 fuera de rango');
  ok(!al.some(a => /Sexo inválido/.test(a)), 'sexo "m" en minúscula se acepta');
  await setJson(page, '{malo'); await btn(page, '#b-val'); al = await alerts(page);
  ok(al.some(a => /no es un JSON válido/.test(a)), 'alerta: JSON mal formado');

  console.log('== 3. Alta de alumno nuevo (ejemplo.json)');
  await setJson(page, EJ);
  await page.click('#m-nuevo'); await sleep(700);
  ok(/Administración del alumno/.test(await screen(page)), 'MutationObserver detecta el diálogo');
  await btn(page, '#b-doc');
  ok(await val(page, 'documentoAbm') === '40123456' && await val(page, 'idTipoDocumentoAbm') === 'DNI', 'DNI y tipo completados');
  await btn(page, '#b-bus'); await page.waitForFunction(() => document.getElementById('alumnoDatos').style.display === '');
  await btn(page, '#b-alu');
  ok(await val(page, 'apellidoAbm') === 'GÓMEZ' && await val(page, 'nombreAbm') === 'LUCÍA BELÉN', 'apellido y nombre');
  ok(await val(page, 'idNacionalidadAbm') === 'ARGENTINA', 'nacionalidad');
  ok(await val(page, 'sexoAbm') === 'F', 'sexo F');
  ok(await val(page, 'fechaNacimientoAbm') === '21/03/1998', 'fecha dd/mm/aaaa');
  ok(await val(page, 'ciudadNacimientoAbm') === 'LA PLATA', 'ciudad');
  ok(await val(page, 'idProvinciaAbm') === 'BUENOS AIRES' && await val(page, 'provinciaNacimientoAbm') === '', 'provincia en la lista (idProvinciaAbm), texto libre sin tocar');
  ok(await P(page, () => document.getElementById('idOfertaAbm').value) === '723', 'plan por código 723');
  ok(await P(page, () => window.__jq.some(c => c[0] === 'datepicker' && c[1] === 'fechaNacimientoAbm' && c[3] === '21/03/1998')), 'puente jQuery: datepicker setDate llamado');
  ok(await P(page, () => (window.__changes['fechaNacimientoAbm'] || 0) > 0 && (window.__changes['sexoAbm'] || 0) > 0), 'eventos change disparados');
  await page.screenshot({ path: path.join(ROOT, 'test', 'captura_alta.png') });

  console.log('== 4. Alta con datos incompletos y plan por nombre (ejemplo_nombres_distintos.json)');
  await page.click('#m-cerrar'); await sleep(500);
  await setJson(page, EJ2);
  await page.click('#m-nuevo'); await sleep(600);
  await btn(page, '#b-doc'); await btn(page, '#b-bus'); await page.waitForFunction(() => document.getElementById('alumnoDatos').style.display === '');
  await btn(page, '#b-alu');
  ok(await val(page, 'apellidoAbm') === 'PÉREZ', 'apellido pasado a mayúsculas');
  ok(await val(page, 'fechaNacimientoAbm') === '' && await P(page, () => document.getElementById('fechaNacimientoAbm').style.backgroundColor) !== '', 'fecha inválida NO se carga y queda marcada');
  ok(await P(page, () => document.getElementById('idOfertaAbm').value) === '723', 'plan elegido por parecido de nombre (723)');
  ok(await val(page, 'sexoAbm') === 'M', 'sexo m -> M');
  ok(await val(page, 'idProvinciaAbm') === 'CABA', '"Capital Federal" -> CABA');
  ok(await val(page, 'ciudadNacimientoAbm') === '' && await P(page, () => document.getElementById('ciudadNacimientoAbm').style.backgroundColor) === '', 'ciudad vacía (opcional) no se marca ni se completa');

  console.log('== 4b. Nacionalidad OTRA: provincia como texto libre');
  await page.click('#m-cerrar'); await sleep(400);
  const ot = JSON.parse(EJ); ot.alumno.nacionalidad = 'OTRA'; ot.alumno.provincia_nacimiento = 'Asunción'; ot.alumno.ciudad_nacimiento = 'Asunción';
  await setJson(page, JSON.stringify(ot));
  await page.click('#m-nuevo'); await sleep(600);
  await btn(page, '#b-doc'); await btn(page, '#b-bus'); await page.waitForFunction(() => document.getElementById('alumnoDatos').style.display === '');
  await btn(page, '#b-alu');
  ok(await val(page, 'idNacionalidadAbm') === 'OTRA', 'nacionalidad OTRA (value 0)');
  ok(await val(page, 'provinciaNacimientoAbm') === 'ASUNCIÓN' && await val(page, 'idProvinciaAbm') === 'Seleccione...', 'lista oculta -> se completa provinciaNacimientoAbm');

  console.log('== 5. Alumno existente (campos bloqueados)');
  await page.click('#m-cerrar'); await sleep(400);
  const ex = JSON.parse(EJ); ex.alumno.dni = '30111222'; ex.alumno.apellido = 'RODRIGUES';
  await setJson(page, JSON.stringify(ex));
  await page.click('#m-nuevo'); await sleep(600);
  await btn(page, '#b-doc'); await btn(page, '#b-bus'); await sleep(400);
  await btn(page, '#b-alu');
  let lg = await logs(page);
  ok(lg.some(l => /YA EXISTE/.test(l)), 'informa que el alumno ya existe');
  ok(lg.some(l => /RODRIGUEZ/.test(l) && /RODRIGUES/.test(l)), 'avisa diferencia de apellido');
  ok(await val(page, 'apellidoAbm') === 'RODRIGUEZ' && await val(page, 'sexoAbm') === 'M' && await val(page, 'fechaNacimientoAbm') === '10/10/1990', 'no modifica campos bloqueados');
  await page.click('#m-cerrar');

  console.log('== 6. Notas: asociación (ejemplo_nombres_distintos.json)');
  await setJson(page, EJ2);
  await page.click('#m-notas'); await sleep(800);
  ok(/Notas del alumno/.test(await screen(page)), 'MutationObserver detecta la tabla de notas');
  const st = await P(page, () => ({ rows: window.__abcx.S.rows.map(r => ({ id: r.id, anio: r.anio, nombre: r.nombre, ya: r.yaCargada })), assign: window.__abcx.S.assign, info: window.__abcx.S.matchInfo }));
  ok(st.rows.length === 30 && [1, 2, 3].every(a => st.rows.filter(r => r.anio === a).length === 10), 'tabla leída: 30 materias, 10 por año');
  ok(st.rows[0].ya === true, 'fila ya cargada detectada');
  const mats = JSON.parse(EJ2).materias;
  const wrong = mats.map((m, i) => [m, st.rows.find(r => r.id === st.assign[i])]).filter(([m, r]) => m.nombre === 'Taller de Ajedrez' ? !!r : !r || r.anio !== m.anio);
  ok(wrong.length === 0, 'todas las materias asociadas al año correcto, "Taller de Ajedrez" sin asociar' + (wrong.length ? ' — ' + wrong.map(w => w[0].nombre).join(',') : ''));
  al = await alerts(page);
  ok(al.some(a => /error/.test(a) && /Taller de Ajedrez/.test(a)), 'alerta: materia del JSON sin asociar');
  ok(al.some(a => /error/.test(a) && /ESTADO Y NUEVOS MOVIMIENTOS SOCIALES/.test(a) && /no hay nota/.test(a)), 'alerta: materia del ABC sin nota en el JSON');
  ok(al.some(a => /error/.test(a) && /RODRIGUEZ/.test(a)), 'alerta: el alumno en pantalla no coincide con el JSON');

  console.log('== 7. Completar notas');
  await btn(page, '#b-fill'); await sleep(300);
  const find = (an, nm) => st.rows.find(r => r.anio === an && r.nombre === nm).id;
  const idMat1 = find(1, 'MATEMÁTICA'), idHis1 = find(1, 'HISTORIA Y GEOGRAFÍA'), idLen1 = find(1, 'LENGUA Y LITERATURA'), idFis2 = find(2, 'FÍSICA'), idPro3 = find(3, 'DISEÑO Y DESARROLLO DE PROYECTOS'), idCom3 = find(3, 'COMUNICACIÓN Y MEDIOS');
  ok(await val(page, 'nuevoDecimal' + idMat1) === '9.00', 'Matemática 1°: nota 9 -> "9.00"');
  ok(await val(page, 'inputMes' + idMat1) === 'MAR.' && await val(page, 'inputAno' + idMat1) === '2023', 'mes y año elegidos por TEXTO (valores desordenados)');
  const LAB = { 1: 'ENERO', 2: 'FEB.', 3: 'MAR.', 4: 'ABR.', 5: 'MAYO', 6: 'JUN.', 7: 'JUL.', 8: 'AGOS.', 9: 'SEPT.', 10: 'OCT.', 11: 'NOV.', 12: 'DIC.' };
  const stF = await P(page, () => window.__abcx.S.assign);
  let mesBad = [];
  for (let i = 0; i < mats.length; i++) {
    const rid = stF[i]; if (!rid || rid === '__skip' || rid === idLen1 || rid === idHis1) continue;
    const got = [await val(page, 'inputMes' + rid), await val(page, 'inputAno' + rid), await val(page, 'nuevoDecimal' + rid)];
    const exp = [LAB[mats[i].mes], String(mats[i].anio_aprobacion), Number(mats[i].calificacion).toFixed(2)];
    if (got.join('|') !== exp.join('|')) mesBad.push(mats[i].nombre + ': ' + got.join('|') + ' ≠ ' + exp.join('|'));
  }
  ok(mesBad.length === 0, 'todas las filas: mes (ENERO, MAYO, AGOS., SEPT.…), año y nota correctos' + (mesBad.length ? ' — ' + mesBad.join('; ') : ''));
  ok(await val(page, 'nuevoDecimal' + idCom3) === '7.50', 'nota 7.5 -> "7.50"');
  ok(await val(page, 'inputCondicion' + idMat1) === 'REGULAR', 'condición REGULAR');
  ok(await val(page, 'inputEstablecimiento' + idMat1) === 'ESTE ESTABLECIMIENTO', 'establecimiento');
  ok(await val(page, 'nuevoDecimal' + idFis2) === '10.00' && await val(page, 'inputMes' + idFis2) === 'SEPT.' && await val(page, 'inputAno' + idFis2) === '2024', 'Física 2°: 10.00 / SEPT. / 2024');
  ok(await val(page, 'nuevoDecimal' + idPro3) === '6.00' && await val(page, 'inputMes' + idPro3) === 'ENERO' && await val(page, 'inputAno' + idPro3) === '2025', 'Diseño de Proyectos 3°: 6.00 / ENERO / 2025');
  ok(await val(page, 'nuevoDecimal' + idHis1) === '', 'nota 3 (fuera de rango) NO se carga');
  ok(await P(page, id => document.getElementById('nuevoDecimal' + id).style.backgroundColor, idHis1) === 'rgb(255, 179, 179)', 'celda con problema marcada en rojo');
  ok(await P(page, id => document.getElementById('nuevoDecimal' + id).style.backgroundColor, idMat1) === 'rgb(185, 246, 176)', 'celda completada marcada en verde');
  ok(await val(page, 'nuevoDecimal' + idLen1) === '10.00', 'fila bloqueada (ya cargada) no se toca');
  ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'NUNCA se pulsó Guardar (#aceptarAbmAlumno / notas) / NUEVA NOTA / Enviar / Anular / reset ni se envió un formulario');
  // checkTextual tildado -> se destilda
  const idIng1 = find(1, 'INGLÉS');
  await P(page, id => { const c = document.getElementById('checkTextual' + id); c.click(); document.getElementById('nuevoDecimal' + id).value = ''; }, idIng1);
  await btn(page, '#b-fill'); await sleep(200);
  ok(await P(page, id => !document.getElementById('checkTextual' + id).checked && document.getElementById('nuevoDecimal' + id).style.display !== 'none', idIng1) && await val(page, 'nuevoDecimal' + idIng1) === '7.00', '"Textual" tildado se destilda y se carga la nota decimal');
  await page.screenshot({ path: path.join(ROOT, 'test', 'captura_notas.png'), fullPage: false });

  console.log('== 8. Corrección manual y asociaciones guardadas');
  const iAj = mats.findIndex(m => m.nombre === 'Taller de Ajedrez');
  const iCom = mats.findIndex(m => m.nombre === 'Comunicacion y Medios');
  const idDer3 = find(3, 'ESTADO Y NUEVOS MOVIMIENTOS SOCIALES');
  await P(page, (iAj, iCom, idDer3) => {
    const sr = document.getElementById('abcx-host').shadowRoot;
    let s = sr.querySelector('select[data-i="' + iAj + '"]'); s.value = '__skip'; s.dispatchEvent(new Event('change', { bubbles: true }));
    s = sr.querySelector('select[data-i="' + iCom + '"]'); s.value = idDer3; s.dispatchEvent(new Event('change', { bubbles: true }));
  }, iAj, iCom, idDer3);
  await btn(page, '#b-save'); await sleep(300);
  await page.reload(); await inject(page); await sleep(500);
  await page.click('#m-notas'); await sleep(900);
  const st2 = await P(page, () => ({ assign: window.__abcx.S.assign, info: window.__abcx.S.matchInfo }));
  ok(st2.assign[iAj] === '__skip' && st2.info[iAj].source === 'no-cargar', 'tras recargar: "no cargar" recordado');
  ok(st2.assign[iCom] === idDer3 && st2.info[iCom].source === 'guardada', 'tras recargar: corrección manual recordada');
  ok(await P(page, () => document.getElementById('abcx-host').shadowRoot.querySelector('#abcx-json').value.length > 100), 'tras recargar: el JSON pegado se conserva');
  // con mismo apellido que la pantalla -> sin alerta de alumno
  const same = JSON.parse(EJ); same.alumno.apellido = 'Rodríguez'; same.alumno.nombre = 'Marcos Esteban';
  await clearMaps(page); await setJson(page, JSON.stringify(same)); await btn(page, '#b-val');
  al = await alerts(page);
  ok(al.some(a => /^ok/.test(a) && /coincide/.test(a)), 'alumno en pantalla coincide (sin tildes/mayúsculas)');
  ok(!al.some(a => /no está asociada/.test(a)), 'ejemplo.json: todas las materias asociadas');

  console.log('== 9. Alta de alumno DEJAyAM: plan por código y por nombre');
  for (const [lab, plan, want] of [['código 4878', JSON.parse(DJ).plan, '4878'],
    ['nombre con resolución', { nombre: '01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22' }, '4878'],
    ['FINES 2 por nombre', { nombre: 'BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES – RES. 6.321/95' }, '723']]) {
    const d = JSON.parse(DJ); d.plan = plan;
    await page.click('#m-cerrar'); await sleep(300);
    await setJson(page, JSON.stringify(d));
    await page.click('#m-nuevo'); await sleep(600);
    await btn(page, '#b-doc'); await btn(page, '#b-bus'); await page.waitForFunction(() => document.getElementById('alumnoDatos').style.display === '');
    await btn(page, '#b-alu');
    ok(await P(page, () => document.getElementById('idOfertaAbm').value) === want, 'plan (' + lab + ') -> ' + want + ' "' + await val(page, 'idOfertaAbm') + '"');
  }
  await page.click('#m-cerrar'); await sleep(300);

  console.log('== 10. Notas DEJAyAM: 62 materias exactas, textuales y numéricas');
  await setJson(page, DJ);
  await page.click('#m-notas-dj'); await sleep(900);
  let sd = await P(page, () => ({ rows: window.__abcx.S.rows.map(r => ({ id: r.id, anio: r.anio, nombre: r.nombre, ya: r.yaCargada })), assign: window.__abcx.S.assign }));
  ok(sd.rows.length === 62 && sd.rows.filter(r => r.anio === 1).length === 20 && sd.rows.filter(r => r.anio === 2).length === 22 && sd.rows.filter(r => r.anio === 3).length === 20, 'tabla DEJAyAM: 62 materias (20/22/20), pestaña Observaciones ignorada');
  ok(sd.rows[0].id === '206779', 'id de materia desde el sufijo (206779)');
  ok(sd.rows.filter(r => r.ya).length === 3, '3 filas ya cargadas detectadas (APROBADO bloqueado)');
  const djm = JSON.parse(DJ).materias;
  ok(djm.every((m, i) => (sd.rows.find(r => r.id === sd.assign[i]) || {}).nombre === m.nombre), 'las 62 materias asociadas a su fila exacta');
  al = await alerts(page);
  ok(al.some(a => /^ok/.test(a) && /coincide/.test(a)) && !al.some(a => /título en pantalla/.test(a)), 'alumno y título/plan en pantalla coinciden');
  await btn(page, '#b-fill'); await sleep(400);
  const dfind = n => sd.rows.find(r => r.nombre === n).id;
  const tx = dfind('M2 - SOCIOLOGÍA 2'), nm = dfind('M5 - MATEMÁTICA 5'), lo = dfind('M1 - CIENCIAS SOCIALES 1');
  ok(await P(page, id => document.getElementById('checkTextual' + id).checked && document.getElementById('nuevoTextual' + id).style.display !== 'none', tx) && await val(page, 'nuevoTextual' + tx) === 'APROBADO', 'textual: "Textual" tildado (onclick disparado) y APROBADO cargado');
  ok(await val(page, 'inputCondicion' + tx) === 'EQUIVALENCIA' && await val(page, 'inputEstablecimiento' + tx) === 'DISP. N°21/22' && await val(page, 'inputMes' + tx) === 'DIC.' && await val(page, 'inputAno' + tx) === '2022', 'equivalencia: EQUIVALENCIA / DISP. N°21/22 / DIC. / 2022');
  ok(await P(page, id => !document.getElementById('checkTextual' + id).checked, nm) && /^\d+\.\d\d$/.test(await val(page, 'nuevoDecimal' + nm)) && await val(page, 'inputEstablecimiento' + nm) === 'ESTE ESTABLECIMIENTO', 'numérica: decimal con 2 decimales, ESTE ESTABLECIMIENTO');
  const LAB2 = { 1: 'ENERO', 2: 'FEB.', 3: 'MAR.', 4: 'ABR.', 5: 'MAYO', 6: 'JUN.', 7: 'JUL.', 8: 'AGOS.', 9: 'SEPT.', 10: 'OCT.', 11: 'NOV.', 12: 'DIC.' };
  let djBad = [];
  for (let i = 0; i < djm.length; i++) {
    const m = djm[i], rid = sd.assign[i]; if ([dfind('M1 - CIENCIAS SOCIALES 1'), dfind('M1 - PRÁCTICAS DEL LENGUAJE 1'), dfind('M1 - BIOLOGÍA Y AMBIENTE')].includes(rid)) continue;
    const textual = typeof m.calificacion === 'string';
    const got = [await val(page, (textual ? 'nuevoTextual' : 'nuevoDecimal') + rid), await val(page, 'inputCondicion' + rid), await val(page, 'inputMes' + rid), await val(page, 'inputAno' + rid), await val(page, 'inputEstablecimiento' + rid), String(await P(page, id => document.getElementById('checkTextual' + id).checked, rid))];
    const exp = [textual ? m.calificacion : Number(m.calificacion).toFixed(2), m.condicion, LAB2[m.mes], String(m.anio_aprobacion), m.establecimiento || 'ESTE ESTABLECIMIENTO', String(textual)];
    if (got.join('|') !== exp.join('|')) djBad.push(m.nombre + ': ' + got.join('|') + ' ≠ ' + exp.join('|'));
  }
  ok(djBad.length === 0, '59 filas completadas con nota/condición/mes/año/establecimiento correctos' + (djBad.length ? ' — ' + djBad.slice(0, 4).join('; ') : ''));
  ok(await val(page, 'nuevoTextual' + lo) === 'APROBADO' && await P(page, id => document.getElementById('nuevoTextual' + id).disabled, lo), 'filas ya cargadas no se tocan');
  ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'NUNCA se pulsó Guardar / NUEVA NOTA / Enviar / Anular');
  await page.screenshot({ path: path.join(ROOT, 'test', 'captura_dejayam.png') });

  console.log('== 11. Notas DEJAyAM con nombres de planfines (sinónimos, "7,5", problemas)');
  await page.click('#m-notas'); await sleep(700); await page.click('#m-notas-dj'); await sleep(900);   // tabla limpia
  await clearMaps(page); await setJson(page, DJ2); await btn(page, '#b-val'); await sleep(300);
  sd = await P(page, () => ({ rows: window.__abcx.S.rows.map(r => ({ id: r.id, nombre: r.nombre })), assign: window.__abcx.S.assign, info: window.__abcx.S.matchInfo }));
  const dj2 = JSON.parse(DJ2).materias;
  const wrong2 = dj2.map((m, i) => [m.nombre, (sd.rows.find(r => r.id === sd.assign[i]) || {}).nombre || null, DJEXP[i]]).filter(x => x[1] !== x[2]);
  ok(wrong2.length === 0, '62 nombres de planfines asociados como se esperaba' + (wrong2.length ? ' — ' + wrong2.map(w => w[0] + '->' + w[1]).join('; ') : ''));
  const iMat = DJEXP.indexOf(null);
  ok(!sd.assign[iMat] && /dudosa/.test(sd.info[iMat].motivo || '') && (sd.rows.find(r => r.id === sd.info[iMat].suggestion) || {}).nombre === 'M6 - MATEMÁTICA 6', '"Matemática 5" con módulo 6: NO se asocia sola; sugerencia dudosa M6 - MATEMÁTICA 6');
  al = await alerts(page);
  ok(al.some(a => /error/.test(a) && /Matemática 5/.test(a) && /Sugerencia/.test(a)), 'alerta roja con la sugerencia para confirmar');
  ok(al.some(a => /aviso/.test(a) && /MUY BUENO/.test(a)), 'aviso amarillo: textual desconocido "MUY BUENO"');
  ok(al.some(a => /error/.test(a) && /más de 20 caracteres/.test(a)), 'alerta roja: establecimiento de más de 20 caracteres');
  ok(al.some(a => /error/.test(a) && /M6 - MATEMÁTICA 6/.test(a) && /no hay nota/.test(a)), 'alerta: M6 - MATEMÁTICA 6 sin nota hasta confirmar');
  await P(page, i => document.getElementById('abcx-host').shadowRoot.querySelector('button[data-use="' + i + '"]').click(), iMat); await sleep(200);
  const asg = await P(page, () => window.__abcx.S.assign);
  ok(asg[iMat] && (sd.rows.find(r => r.id === asg[iMat]) || {}).nombre === 'M6 - MATEMÁTICA 6', 'botón «usar» confirma la sugerencia');
  await btn(page, '#b-fill'); await sleep(400);
  const dn = n => sd.rows.find(r => r.nombre === n).id;
  ok(await val(page, 'nuevoDecimal' + dn('M4 - RELACIONES LABORALES Y ORIENTACIÓN PROFESIONAL')) === '7.50', '"7,5" (texto con coma) -> 7.50');
  ok(await val(page, 'nuevoDecimal' + dn('M6 - MATEMÁTICA 6')) === '10.00', 'materia confirmada a mano se completa');
  ok(await val(page, 'nuevoTextual' + dn('M2 - SOCIOLOGÍA 2')) === 'MUY BUENO', 'textual desconocido se carga igual (marcado amarillo)');
  const fil = dn('M5 - FILOSOFÍA 1');
  ok(await val(page, 'inputEstablecimiento' + fil) === 'ESTE ESTABLECIMIENTO' && await P(page, id => document.getElementById('inputEstablecimiento' + id).style.backgroundColor, fil) === 'rgb(255, 179, 179)', 'establecimiento largo NO se carga y queda en rojo');
  ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'tampoco aquí se pulsó Guardar / NUEVA NOTA / Enviar / Anular');


  console.log('== 12. Alta y notas FINES 2 Gestión y Administración (724)');
  await page.click('#m-cerrar'); await sleep(300);
  for (const [lab, plan, want] of [
    ['código 724', { codigo_abc: '724', nombre: 'BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN RESOLUCIÓN N° 6.321/95' }, '724'],
    ['nombre con resolución', { nombre: 'BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN RESOLUCIÓN N° 6.321/95' }, '724']
  ]) {
    const d = JSON.parse(FG); d.plan = plan;
    await page.click('#m-cerrar'); await sleep(300);
    await setJson(page, JSON.stringify(d));
    await page.click('#m-nuevo'); await sleep(600);
    await btn(page, '#b-doc'); await btn(page, '#b-bus'); await page.waitForFunction(() => document.getElementById('alumnoDatos').style.display === '');
    await btn(page, '#b-alu');
    ok(await P(page, () => document.getElementById('idOfertaAbm').value) === want, 'plan Gestión (' + lab + ') -> ' + want);
  }
  const uns = JSON.parse(FG); uns.plan = { nombre: '02 - DEJAyAM - BACHILLER EN CIENCIAS NATURALES', codigo_abc: '4929' };
  await page.click('#m-cerrar'); await sleep(300);
  await setJson(page, JSON.stringify(uns)); await btn(page, '#b-val');
  al = await alerts(page);
  ok(al.some(a => /error/.test(a) && /plan no soportado/i.test(a)), 'validación: alerta "plan no soportado" para 02 DEJAyAM / 4929');
  await page.click('#m-nuevo'); await sleep(600);
  await btn(page, '#b-doc'); await btn(page, '#b-bus'); await page.waitForFunction(() => document.getElementById('alumnoDatos').style.display === '');
  await btn(page, '#b-alu');
  ok(await P(page, () => document.getElementById('idOfertaAbm').value) === '', 'plan no soportado: no se selecciona ninguna opción');
  await page.click('#m-cerrar'); await sleep(300);
  const noOr = JSON.parse(FG); noOr.plan = { nombre: 'BACHILLER (FINES 2)' };
  await setJson(page, JSON.stringify(noOr)); await btn(page, '#b-val');
  al = await alerts(page);
  ok(al.some(a => /error/.test(a) && (/orientación|orientacion|723 o 724/i.test(a))), 'FINES 2 sin orientación: alerta para distinguir 723 vs 724');

  await clearMaps(page); await setJson(page, FG);
  await page.click('#m-notas-g'); await sleep(900);
  let sg = await P(page, () => ({ rows: window.__abcx.S.rows.map(r => ({ id: r.id, anio: r.anio, nombre: r.nombre, ya: r.yaCargada })), assign: window.__abcx.S.assign }));
  ok(sg.rows.length === 30 && sg.rows.filter(r => r.anio === 1).length === 10 && sg.rows.filter(r => r.anio === 3).length === 10, 'tabla Gestión: 30 materias, 10 por año; pestaña Observaciones ignorada');
  ok(sg.rows[0].id === '26751' && sg.rows.find(r => r.nombre === 'PRÁCTICA CONTABLE LABORAL E IMPOSITIVA').id === '26764', 'ids de materia 26751…26764');
  ok(sg.rows.filter(r => r.ya).length === 10, '10 filas de 1° año ya cargadas (APROBADO / equivalencia)');
  const fgm = JSON.parse(FG).materias;
  ok(fgm.every((m, i) => { const r = sg.rows.find(x => x.id === sg.assign[i]); return r && r.nombre === m.nombre && r.anio === m.anio; }), 'las 30 materias asociadas a su fila exacta (nombre + año)');
  al = await alerts(page);
  ok(al.some(a => /^ok/.test(a) && /coincide/.test(a)) && !al.some(a => /título en pantalla/.test(a) || /plan correcto/.test(a)), 'alumno y título/plan 724 coinciden con el JSON');
  await btn(page, '#b-fill'); await sleep(400);
  ok(await P(page, () => document.getElementById('nuevoTextual26751').disabled && document.getElementById('nuevoTextual26751').value === 'APROBADO'), 'año 1 ya cargado (APROBADO) no se toca');
  ok(await val(page, 'nuevoDecimal26742') === '9.00' && await val(page, 'inputCondicion26742') === 'REGULAR' && await val(page, 'inputEstablecimiento26742') === 'ESTE ESTABLECIMIENTO', '2° LENGUA Y LITERATURA (26742): 9.00 REGULAR, no se confunde con la de 1°');
  ok(await val(page, 'nuevoDecimal26763') === '7.00' && await val(page, 'inputAno26763') === '2023', 'ECONOMÍA APLICADA II (26763) no se confunde con la I ni con ECONOMÍA');
  ok(await val(page, 'nuevoDecimal26747') === '9.00', 'ECONOMÍA de 3° (26747)');
  ok(await val(page, 'nuevoDecimal26739') === '9.00', 'PROBLEMÁTICA SOCIAL CONTEMPORANEA (sin tilde en el ABC)');
  ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'NUNCA se pulsó Guardar / NUEVA NOTA / Enviar / Anular');
  await page.screenshot({ path: path.join(ROOT, 'test', 'captura_fines2_gestion.png') });

  await setJson(page, EJ); await btn(page, '#b-val'); await sleep(200);
  al = await alerts(page);
  ok(al.some(a => /error/.test(a) && (/plan 723|plan correcto|GEST/.test(a))), 'JSON del plan 723 sobre pantalla de Gestión: alerta de plan distinto');

  console.log('== 13. Notas Gestión con nombres de planfines (sinónimos, I/II, sin año)');
  await page.click('#m-notas'); await sleep(500); await page.click('#m-notas-g'); await sleep(900);
  await clearMaps(page); await setJson(page, FG2); await btn(page, '#b-val'); await sleep(300);
  sg = await P(page, () => ({ rows: window.__abcx.S.rows.map(r => ({ id: r.id, anio: r.anio, nombre: r.nombre })), assign: window.__abcx.S.assign, info: window.__abcx.S.matchInfo }));
  const fg2 = JSON.parse(FG2).materias;
  const wrongG = fg2.map((m, i) => [m.nombre, (sg.rows.find(r => r.id === sg.assign[i]) || {}).nombre || null, FGEXP[i]]).filter(x => x[1] !== x[2]);
  ok(wrongG.length === 0, 'nombres de planfines asociados como se esperaba' + (wrongG.length ? ' — ' + wrongG.map(w => w[0] + '->' + w[1]).join('; ') : ''));
  const iLen = FGEXP.findIndex((x, i) => x === null && /Lengua/.test(fg2[i].nombre));
  const iEco = FGEXP.findIndex((x, i) => x === null && /Economia Aplicada I/.test(fg2[i].nombre));
  ok(iLen >= 0 && !sg.assign[iLen] && /ambigua/.test(sg.info[iLen].motivo || ''), 'Lengua y Lit. sin año: no se asocia sola (se repite en 3 años)');
  ok(iEco >= 0 && !sg.assign[iEco] && /dudosa/.test(sg.info[iEco].motivo || ''), 'Economía Aplicada I puesta en 2°: no se asocia sola a la II');
  al = await alerts(page);
  ok(al.some(a => /error/.test(a) && /DERECHO/.test(a) && /no hay nota/.test(a)), 'alerta: DERECHO del ABC sin nota en el JSON');
  await btn(page, '#b-fill'); await sleep(400);
  ok(await val(page, 'nuevoDecimal26747') === '9.00', 'Economia (3°) se completa y no cae en Aplicada');
  ok(await val(page, 'nuevoDecimal26762') !== '' && await val(page, 'nuevoDecimal26733') !== '', 'abreviaturas Planif./Adm. de Personal se completan');
  ok(await P(page, () => !document.getElementById('nuevoDecimal26753').value && !document.getElementById('nuevoTextual26753').value), 'DERECHO no se toca (falta en el JSON)');
  ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'tampoco en Gestión se pulsó Guardar / NUEVA NOTA / Enviar / Anular');


  console.log('== 14. v4: año/semestre de ingreso -> equivalencias (unidad)');
  const djR = []; { let x = 1; ['1', '2', '3'].forEach(a => abc.DJ[a].forEach(n => djR.push({ id: String(x++), anio: +a, nombre: n }))); }
  const f2R = []; { let x = 1; ['A1', 'A2', 'A3'].forEach((k, i) => abc[k].forEach(n => f2R.push({ id: String(x++), anio: i + 1, nombre: n }))); }
  const gR = []; ['1', '2', '3'].forEach(a => abc.G[a].forEach(x => gR.push({ id: String(x.id), anio: +a, nombre: x.nombre })));
  const eqN = (rows, al, matched) => M.filasEquivalencia(rows, matched || {}, M.readIngreso({ alumno: al }));
  ok(eqN(djR, { anio_ingreso: 3, semestre_ingreso: 1 }).ids.length === 42, 'DEJAyAM ingreso 3/1: 42 filas (M1–M4)');
  ok(eqN(djR, { anio_ingreso: 3, semestre_ingreso: 1 }).ids.every(id => /^M[1-4]/.test(djR.find(r => r.id === id).nombre)), 'DEJAyAM ingreso 3/1: sólo M1–M4');
  ok(eqN(djR, { anio_ingreso: 2, semestre_ingreso: 1 }).ids.length === 20, 'DEJAyAM ingreso 2/1: 20 filas (1° año)');
  const m22 = eqN(djR, { anio_ingreso: 2, semestre_ingreso: 2 }).ids.map(id => djR.find(r => r.id === id).nombre);
  ok(m22.length === 31 && m22.filter(n => n.startsWith('M3')).length === 11 && !m22.some(n => n.startsWith('M4')), 'DEJAyAM ingreso 2/2: M1, M2 y M3 (31), no M4');
  ok(eqN(djR, { anio_ingreso: 1, semestre_ingreso: 1 }).ids.length === 0 && eqN(djR, { anio_ingreso: null }).ids.length === 0 && eqN(djR, {}).ids.length === 0, 'ingreso 1/1, null o ausente: sin equivalencias');
  ok(eqN(djR, { anio_ingreso: 1, semestre_ingreso: 2 }).ids.length === 10, 'DEJAyAM ingreso 1/2: M1 (10)');
  ok(eqN(djR, { anio_ingreso: '3' }).ids.length === 42 && M.readIngreso({ alumno: { anio_ingreso: '3' } }).semestre === 1, 'anio_ingreso "3" (texto); semestre omitido -> 1');
  ok(M.readIngreso({ anio_ingreso: 2, semestre_ingreso: 2 }).anio === 2 && M.readIngreso({ anio_ingreso: 2 }).semestre === 2 - 1, 'anio_ingreso en la raíz también se lee');
  ok(eqN(f2R, { anio_ingreso: 2, semestre_ingreso: 1 }).ids.length === 10 && eqN(gR, { anio_ingreso: 2, semestre_ingreso: 1 }).ids.length === 10, 'FINES 2 (723 y 724) ingreso 2/1: 1° año (10)');
  const f22 = eqN(f2R, { anio_ingreso: 2, semestre_ingreso: 2 });
  ok(f22.ids.length === 10 && f22.avisoFinesSemestre, 'FINES 2 ingreso 2/2: sólo años anteriores + aviso de semestre');
  const mOne = {}; mOne[djR[0].id] = 1;
  ok(eqN(djR, { anio_ingreso: 3, semestre_ingreso: 1 }, mOne).ids.length === 41, 'una fila asociada a una nota del JSON no es equivalencia');
  ok(M.readIngreso({ alumno: { anio_ingreso: 5 } }).invalidoAnio && M.readIngreso({ alumno: { anio_ingreso: 2, semestre_ingreso: 3 } }).invalidoSem, 'valores inválidos detectados');

  console.log('== 15. v4: DEJAyAM ingreso 3/1 en el mock (ejemplo_dejayam_ingreso_3.json)');
  const $q = (sel) => P(page, s => { const e = document.getElementById('abcx-host').shadowRoot.querySelector(s); return e.type === 'checkbox' ? e.checked : e.value; }, sel);
  const setCtl = async (sel, v, ev) => { await P(page, (s, v, ev) => { const e = document.getElementById('abcx-host').shadowRoot.querySelector(s); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event(ev || 'change', { bubbles: true })); }, sel, v, ev); await sleep(250); };
  const resetEq = async () => { await P(page, () => document.getElementById('abcx-host').shadowRoot.querySelector('#eq-reset').click()); await sleep(200); };
  const reloadTable = async (link) => { await page.click('#m-notas'); await sleep(400); await page.click(link); await sleep(900); };
  await clearMaps(page);
  await setJson(page, ING3);
  await reloadTable('#m-notas-dj');
  let ing = await P(page, () => ({ rows: window.__abcx.S.rows.map(r => ({ id: r.id, anio: r.anio, nombre: r.nombre, ya: r.yaCargada })), eq: window.__abcx.S.eq }));
  ok(await $q('#eq-anio') === '3' && await $q('#eq-sem') === '1' && await $q('#eq-auto') === true, 'panel: Año ing 3, Sem ing 1, "Completar equivalencias" tildado');
  const resumen = await P(page, () => document.getElementById('abcx-host').shadowRoot.querySelector('#ingreso-txt').textContent);
  ok(/Ingreso: 3° año, 1° cuat\./.test(resumen) && /planificación: Ciencias Sociales - 2993\/22 - 3 - 1/.test(resumen) && /\(M5\)/.test(resumen) && /M1–M4 \(42 materias\)/.test(resumen), 'resumen: "' + resumen + '"');
  al = await alerts(page);
  ok(!al.some(a => /error/.test(a) && /no hay nota en el JSON/.test(a)), 'las filas de equivalencia no se marcan como "sin nota en el JSON"');
  ok(al.filter(a => /por ingreso/.test(a)).length === 42, '42 avisos/ok de equivalencia en el panel');
  await btn(page, '#b-fill'); await sleep(500);
  const rowId = (n) => ing.rows.find(r => r.nombre === n).id;
  const prev = ing.rows.filter(r => /^M[1-4]/.test(r.nombre) && !r.ya);
  let eqBad = [];
  for (const r of prev) {
    const got = [await P(page, id => document.getElementById('checkTextual' + id).checked, r.id), await val(page, 'nuevoTextual' + r.id), await val(page, 'inputCondicion' + r.id), await val(page, 'inputMes' + r.id), await val(page, 'inputAno' + r.id), await val(page, 'inputEstablecimiento' + r.id)];
    const exp = [true, 'APROBADO', 'CORRESPONDENCIA', '--', '--', 'DISP. N°21/22'];
    if (got.join('|') !== exp.join('|')) eqBad.push(r.nombre + ': ' + got.join('|'));
  }
  ok(prev.length === 39 && eqBad.length === 0, '39 filas M1–M4 vacías -> Textual APROBADO, CORRESPONDENCIA, DISP. N°21/22, mes/año vacíos' + (eqBad.length ? ' — ' + eqBad.slice(0, 3).join('; ') : ''));
  ok(await P(page, id => { const c = getComputedStyle(document.getElementById('inputMes' + id)).backgroundColor; return c; }, rowId('M2 - MATEMÁTICA 2')) === 'rgb(255, 243, 176)', 'mes vacío de equivalencia marcado en amarillo');
  const pre3 = ing.rows.filter(r => r.ya);
  ok(pre3.length === 3 && (await Promise.all(pre3.map(r => val(page, 'nuevoTextual' + r.id)))).every(v => v === 'APROBADO'), '3 filas ya cargadas no se tocan');
  const m5 = ing.rows.filter(r => /^M[56]/.test(r.nombre));
  let g3bad = [];
  for (const r of m5) { const v = await val(page, 'nuevoDecimal' + r.id); if (!/^\d+\.\d\d$/.test(v) || await val(page, 'inputCondicion' + r.id) !== 'REGULAR') g3bad.push(r.nombre); }
  ok(m5.length === 20 && g3bad.length === 0, '20 materias de 3° año completadas con las notas del JSON (REGULAR)');
  let lgEq = await logs(page);
  ok(lgEq.some(l => /Notas del JSON: 20 completadas/.test(l) && /Correspondencias automáticas: 39 completadas, 3 omitidas/.test(l)), 'registro: "' + (lgEq.find(l => /^.*Notas del JSON/.test(l)) || '').replace(/^\S+\s+/, '') + '"');
  ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'NUNCA se pulsó Guardar / NUEVA NOTA / Enviar / Anular');
  await page.screenshot({ path: path.join(ROOT, 'test', 'captura_equivalencias.png') });

  console.log('== 16. v4: nota del JSON gana sobre equivalencia; CORRESPONDENCIA; mes/año por defecto');
  await clearMaps(page); await reloadTable('#m-notas-dj');
  const withPrev = JSON.parse(ING3);
  withPrev.materias.push({ id_planfines: 'prev-1', anio: 1, modulo: 2, nombre: 'M2 - MATEMÁTICA 2', calificacion: 8, condicion: 'REGULAR', mes: 12, anio_aprobacion: 2023 });
  await setJson(page, JSON.stringify(withPrev));
  await setCtl('#eq-cond', 'CORRESPONDENCIA');
  await setCtl('#eq-mes', '12');
  await setCtl('#eq-ano', '2022', 'input');
  await btn(page, '#b-fill'); await sleep(500);
  const idM2 = rowId('M2 - MATEMÁTICA 2');
  ok(await val(page, 'nuevoDecimal' + idM2) === '8.00' && await val(page, 'inputCondicion' + idM2) === 'REGULAR' && !(await P(page, id => document.getElementById('checkTextual' + id).checked, idM2)), 'M2 - MATEMÁTICA 2 con nota en el JSON: se carga la nota real (8.00), no la equivalencia');
  const idM1 = rowId('M1 - SOCIOLOGÍA 1');
  ok(await val(page, 'inputCondicion' + idM1) === 'CORRESPONDENCIA' && await val(page, 'inputMes' + idM1) === 'DIC.' && await val(page, 'inputAno' + idM1) === '2022', 'condición CORRESPONDENCIA elegida en el panel; mes DIC. y año 2022 por defecto');

  await resetEq();
  console.log('== 17. v4: DEJAyAM ingreso 2/2 (M1, M2, M3) y control manual sin JSON de ingreso');
  await clearMaps(page); await reloadTable('#m-notas-dj');
  const djFull = JSON.parse(DJ); djFull.alumno.anio_ingreso = 2; djFull.alumno.semestre_ingreso = 2;
  djFull.materias = djFull.materias.filter(m => m.modulo >= 4);
  await setJson(page, JSON.stringify(djFull));
  await btn(page, '#b-fill'); await sleep(500);
  const eqDone = async () => { const out = []; for (const r of ing.rows) { if (await P(page, id => document.getElementById('checkTextual' + id).checked && !document.getElementById('checkTextual' + id).disabled, r.id) && ['EQUIVALENCIA', 'CORRESPONDENCIA'].includes(await val(page, 'inputCondicion' + r.id))) out.push(r.nombre); } return out; };
  let done = await eqDone();
  ok(done.length === 28 && done.some(n => n.startsWith('M3')) && !done.some(n => n.startsWith('M4')), 'ingreso 2/2: ' + done.length + ' equivalencias nuevas (M1, M2, M3; 3 de M1 ya estaban cargadas), ninguna de M4');
  // compatibilidad: JSON v3 sin anio_ingreso
  await clearMaps(page); await reloadTable('#m-notas-dj');
  await setJson(page, DJ);
  ok(await $q('#eq-anio') === '' && await $q('#eq-auto') === false, 'JSON v3 sin anio_ingreso: panel en "Ninguno", equivalencias desactivadas');
  await btn(page, '#b-fill'); await sleep(500);
  lg = await logs(page);
  let lgV3 = await logs(page);
  ok(lgV3.some(l => /(?:Correspondencias|Equivalencias) automáticas: 0 completadas, 0 omitidas/.test(l)), 'JSON v3 sin anio_ingreso: ninguna equivalencia automática (igual que v3)');
  // selección manual en el panel
  await setCtl('#eq-anio', '3');
  ok(await $q('#eq-auto') === true, 'elegir Año ing 3 a mano tilda "Completar equivalencias"');
  await btn(page, '#b-fill'); await sleep(500);
  done = await eqDone();
  ok(done.length === 0 || done.every(n => /^M[1-4]/.test(n)), 'manual Año ing 3: no pisa filas que ya tenían nota');
  await clearMaps(page); await reloadTable('#m-notas-dj');
  const dj3only = JSON.parse(DJ); dj3only.materias = dj3only.materias.filter(m => m.modulo >= 5);
  await setJson(page, JSON.stringify(dj3only));
  await setCtl('#eq-anio', '3');
  await btn(page, '#b-fill'); await sleep(500);
  done = await eqDone();
  ok(done.length === 39 && done.every(n => /^M[1-4]/.test(n)), 'manual Año ing 3 sin anio_ingreso en el JSON: 39 equivalencias M1–M4');
  await setCtl('#eq-auto', false);
  await clearMaps(page); await reloadTable('#m-notas-dj');

  await resetEq();
  console.log('== 18. v4: FINES 2 (723 y 724) ingreso 2/1 y 2/2; APROBADO textual sin mes/año');
  for (const [plan, link] of [['723', '#m-notas'], ['724', '#m-notas-g']]) {
    const base = JSON.parse(plan === '723' ? EJ : FG);
    base.alumno.anio_ingreso = 2; base.alumno.semestre_ingreso = 1;
    base.materias = base.materias.filter(m => m.anio >= 2);
    await clearMaps(page); await setJson(page, JSON.stringify(base)); await reloadTable(link);
    const rowsF = await P(page, () => window.__abcx.S.rows.map(r => ({ id: r.id, anio: r.anio, ya: r.yaCargada })));
    await btn(page, '#b-fill'); await sleep(500);
    let y1 = 0, other = 0;
    for (const r of rowsF) {
      const isEq = await P(page, id => document.getElementById('checkTextual' + id).checked && !document.getElementById('checkTextual' + id).disabled, r.id) && ['EQUIVALENCIA', 'CORRESPONDENCIA'].includes(await val(page, 'inputCondicion' + r.id));
      if (isEq && r.anio === 1) y1++; else if (isEq) other++;
    }
    const y1empty = rowsF.filter(r => r.anio === 1 && !r.ya).length;
    ok(y1 === y1empty && other === 0, 'plan ' + plan + ' ingreso 2/1: ' + y1 + ' equivalencias en 1° año, ninguna en 2°/3°');
  }
  await clearMaps(page);
  const f22j = JSON.parse(EJ); f22j.alumno.anio_ingreso = 2; f22j.alumno.semestre_ingreso = 2; f22j.materias = f22j.materias.filter(m => m.anio >= 2);
  await setJson(page, JSON.stringify(f22j)); await reloadTable('#m-notas'); await btn(page, '#b-val');
  al = await alerts(page);
  ok(al.some(a => /aviso/.test(a) && /FINES 2 las materias no tienen módulo/.test(a)), 'FINES 2 ingreso 2/2: aviso de que el 1° cuatrimestre no se distingue');

  await clearMaps(page);
  const alm = JSON.parse(DJ);
  alm.materias = alm.materias.map(m => m.modulo <= 2 ? Object.assign({}, m, { calificacion: 'APROBADO', condicion: 'EQUIVALENCIA', mes: null, anio_aprobacion: null }) : m);
  await setJson(page, JSON.stringify(alm)); await reloadTable('#m-notas-dj'); await btn(page, '#b-val');
  al = await alerts(page);
  ok(!al.some(a => /error/.test(a) && /mes de aprobación|año de aprobación/.test(a)) && al.some(a => /aviso/.test(a) && /sin mes de aprobación \(textual\)/.test(a)), 'APROBADO textual con mes/año null: aviso amarillo, no error');
  await btn(page, '#b-fill'); await sleep(500);
  const idSoc = rowId('M1 - SOCIOLOGÍA 1');
  ok(await val(page, 'nuevoTextual' + idSoc) === 'APROBADO' && await val(page, 'inputCondicion' + idSoc) === 'EQUIVALENCIA', 'APROBADO textual cargado');
  ok(await P(page, id => getComputedStyle(document.getElementById('inputMes' + id)).backgroundColor, idSoc) === 'rgb(255, 243, 176)' || await P(page, id => document.getElementById('inputMes' + id).style.backgroundColor, idSoc) === 'rgb(255, 243, 176)', 'mes faltante marcado en amarillo para revisión');
  const bad = JSON.parse(DJ); bad.alumno.anio_ingreso = 7;
  await setJson(page, JSON.stringify(bad)); await btn(page, '#b-val'); al = await alerts(page);
  ok(al.some(a => /error/.test(a) && /Año de ingreso inválido/.test(a)), 'anio_ingreso 7: error');
  ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'en todas las pruebas v4 nunca se pulsó Guardar / NUEVA NOTA / Enviar / Anular');

  console.log('== 19. v5: planificacion_ingreso (unidad)');
  {
    const mods = (d, rows = djR) => { const ing = M.readIngreso(d); const r = M.filasEquivalencia(rows, {}, ing); return { n: r.ids.length, alc: M.alcanceEquivalencias(ing, r.conModulos), mods: [...new Set(r.ids.map(id => M.moduloDeFila(rows.find(x => x.id === id).nombre)))].sort(), ing }; };
    let x = mods({ alumno: { planificacion_ingreso: { id: '1', nombre: 'CS 3-1', anio: 3, semestre: 1, modulo: 5, inicial: false } } });
    ok(x.n === 42 && x.mods.join() === '1,2,3,4' && x.alc === 'M1–M4' && x.ing.anio === 3 && x.ing.semestre === 1, 'planificacion modulo 5 -> M1–M4 (42), año/sem derivados 3/1');
    x = mods({ alumno: { planificacion_ingreso: { modulo: 4 } } });
    ok(x.n === 31 && x.mods.join() === '1,2,3' && x.alc === 'M1–M3' && x.ing.anio === 2 && x.ing.semestre === 2, 'planificacion modulo 4 -> M1–M3 (31), derivados 2/2');
    x = mods({ alumno: { planificacion_ingreso: { modulo: 1, inicial: true } } });
    ok(x.n === 0 && x.ing.inicial, 'planificacion inicial -> 0 correspondencias');
    x = mods({ alumno: { planificacion_ingreso: { modulo: 3, inicial: true }, anio_ingreso: 2 } });
    ok(x.n === 0, 'inicial true gana aunque haya anio_ingreso');
    x = mods({ alumno: { planificacion_ingreso: { modulo: 1 } } });
    ok(x.n === 0, 'planificacion modulo 1 -> ninguna');
    x = mods({ alumno: { planificacion_ingreso: { modulo: 2 } } });
    ok(x.n === 10 && x.mods.join() === '1', 'planificacion modulo 2 -> M1 (10)');
    x = mods({ alumno: { planificacion_ingreso: { modulo: '6' } } });
    ok(x.n === 52 && x.mods.join() === '1,2,3,4,5', 'planificacion modulo "6" (texto) -> M1–M5 (52)');
    x = mods({ planificacion_ingreso: { modulo: 5 } });
    ok(x.n === 42, 'planificacion_ingreso en la raíz también se lee');
    x = mods({ alumno: { planificacion_ingreso: { anio: 2, semestre: 2 } } });
    ok(x.n === 31 && x.mods.join() === '1,2,3', 'planificacion sin módulo, año 2 sem 2 -> M1–M3 (regla por año/semestre)');
    x = mods({ alumno: { anio_ingreso: 3, semestre_ingreso: 1 } });
    ok(x.n === 42, 'compatibilidad v4: anio_ingreso 3 -> 42');
    x = mods({ alumno: {} });
    ok(x.n === 0, 'compatibilidad v3: sin ingreso -> 0');
    x = mods({ alumno: { planificacion_ingreso: { modulo: 5 } } }, f2R);
    ok(x.n === 20 && x.ing.anio === 3, 'FINES 2 con módulo 5 (sin prefijos M) -> años anteriores (20), 3° año');
    ok(M.readIngreso({ alumno: { planificacion_ingreso: { modulo: 9 } } }).plan.invalidoModulo, 'módulo 9 marcado inválido');
    ok(M.readIngreso({ alumno: { planificacion_ingreso: 'x' } }).planInvalida, 'planificacion_ingreso no objeto detectada');
  }

  console.log('== 20. v5: DEJAyAM con planificacion_ingreso en el mock');
  {
    const djBase = JSON.parse(DJ); delete djBase.equivalencias;
    djBase.materias = djBase.materias.filter(m => m.modulo >= 5);
    const mk = (pl, extra) => { const j = JSON.parse(JSON.stringify(djBase)); delete j.alumno.anio_ingreso; delete j.alumno.semestre_ingreso; j.version = 5; if (pl) j.alumno.planificacion_ingreso = pl; Object.assign(j, extra || {}); return JSON.stringify(j); };
    const rowsAll = async () => P(page, () => window.__abcx.S.rows.map(r => ({ id: r.id, anio: r.anio, nombre: r.nombre, ya: r.yaCargada })));
    const corrRows = async (rows) => { const out = []; for (const r of rows) { const c = await P(page, id => document.getElementById('checkTextual' + id).checked && !document.getElementById('checkTextual' + id).disabled, r.id); const cond = await val(page, 'inputCondicion' + r.id); if (c && (cond === 'CORRESPONDENCIA' || cond === 'EQUIVALENCIA')) out.push(Object.assign({}, r, { cond })); } return out; };
    const modsOf = rs => [...new Set(rs.map(r => +r.nombre[1]))].sort().join();
    const ingresoTxt = async () => P(page, () => document.getElementById('abcx-host').shadowRoot.querySelector('#ingreso-txt').textContent);

    // módulo 5, sin objeto equivalencias -> nuevos valores por defecto
    await clearMaps(page); await setJson(page, mk({ id: '202502111247', nombre: 'Ciencias Sociales - 2993/22 - 3 - 1', anio: 3, semestre: 1, modulo: 5, inicial: false }));
    await reloadTable('#m-notas-dj');
    let rows = await rowsAll();
    ok(await $q('#eq-anio') === '3' && await $q('#eq-sem') === '1' && await $q('#eq-auto') === true, 'v5 módulo 5: panel Año ing 3, Sem ing 1, completar tildado');
    ok(await $q('#eq-cond') === 'CORRESPONDENCIA' && await $q('#eq-est') === 'DISP. N°21/22' && await $q('#eq-mes') === '' && await $q('#eq-ano') === '', 'v5: valores por defecto CORRESPONDENCIA, DISP. N°21/22, mes/año vacíos');
    let t = await ingresoTxt();
    ok(/Ingreso: 3° año, 1° cuat\. \(M5\)/.test(t) && /Correspondencias: M1–M4 \(42 materias\)/.test(t), 'v5 resumen: "' + t + '"');
    await btn(page, '#b-fill'); await sleep(500);
    let cr = await corrRows(rows);
    const vacias = rows.filter(r => !r.ya);
    ok(cr.length === 39 && modsOf(cr) === '1,2,3,4' && cr.every(r => r.cond === 'CORRESPONDENCIA'), 'v5 módulo 5: ' + cr.length + ' filas M1–M4 como CORRESPONDENCIA (39 vacías + 3 ya cargadas sin tocar)');
    let bad = [];
    for (const r of cr) {
      const got = [await P(page, id => document.getElementById('checkTextual' + id).checked, r.id), await val(page, 'nuevoTextual' + r.id), await val(page, 'inputMes' + r.id), await val(page, 'inputAno' + r.id), await val(page, 'inputEstablecimiento' + r.id)];
      if (got.join('|') !== ['true', 'APROBADO', '--', '--', 'DISP. N°21/22'].join('|')) bad.push(r.nombre + ': ' + got.join('|'));
    }
    const noTextual = [];
    for (const r of rows.filter(r => /^M[1-4]/.test(r.nombre) && !r.ya)) if (!(await P(page, id => document.getElementById('checkTextual' + id).checked, r.id))) noTextual.push(r.nombre);
    ok(bad.length === 0 && noTextual.length === 0, 'v5: TODAS las filas anteriores con Textual tildado + APROBADO, DISP. N°21/22, mes/año vacíos' + (bad.length ? ' — ' + bad.slice(0, 3).join('; ') : '') + (noTextual.length ? ' — sin textual: ' + noTextual.join(', ') : ''));
    ok(await P(page, id => getComputedStyle(document.getElementById('inputMes' + id)).backgroundColor, cr[0].id) === 'rgb(255, 243, 176)', 'v5: mes vacío marcado en amarillo');
    const m56 = rows.filter(r => /^M[56]/.test(r.nombre));
    let g5 = 0; for (const r of m56) if (/^\d+\.\d\d$/.test(await val(page, 'nuevoDecimal' + r.id)) && await val(page, 'inputCondicion' + r.id) === 'REGULAR' && await val(page, 'inputEstablecimiento' + r.id) === 'ESTE ESTABLECIMIENTO') g5++;
    ok(m56.length === 20 && g5 === 20, 'v5: materias de la planificación de ingreso y posteriores con notas del JSON (REGULAR, ESTE ESTABLECIMIENTO)');

    // módulo 4
    await clearMaps(page); await reloadTable('#m-notas-dj');
    const dj4 = JSON.parse(mk({ modulo: 4 })); dj4.materias = JSON.parse(DJ).materias.filter(m => m.modulo >= 4);
    await setJson(page, JSON.stringify(dj4)); await sleep(300);
    rows = await rowsAll();
    await btn(page, '#b-fill'); await sleep(500);
    cr = await corrRows(rows);
    ok(cr.length > 0 && modsOf(cr) === '1,2,3', 'v5 módulo 4: correspondencias sólo en M1–M3 (' + cr.length + ' filas nuevas; módulos ' + modsOf(cr) + ')');
    const m4rows = rows.filter(r => /^M4/.test(r.nombre));
    let m4corr = 0; for (const r of m4rows) if ((await corrRows([r])).length) m4corr++;
    ok(m4corr === 0, 'v5 módulo 4: ninguna fila de M4 como correspondencia');

    // módulo 1
    await clearMaps(page); await reloadTable('#m-notas-dj');
    await setJson(page, mk({ modulo: 1, inicial: false }));
    rows = await rowsAll();
    ok(await $q('#eq-auto') === false, 'v5 módulo 1: completar correspondencias destildado');
    await btn(page, '#b-fill'); await sleep(500);
    ok((await corrRows(rows)).length === 0, 'v5 módulo 1: ninguna correspondencia');

    // inicial
    await clearMaps(page); await reloadTable('#m-notas-dj');
    await setJson(page, mk({ nombre: 'Ciencias Sociales - 2993/22 - 1 - 1', anio: 1, semestre: 1, modulo: 1, inicial: true }));
    rows = await rowsAll();
    t = await ingresoTxt();
    ok(/Ingreso: inicial \(sin correspondencias\)/.test(t), 'v5 inicial: resumen "' + t + '"');
    ok(await $q('#eq-auto') === false, 'v5 inicial: completar correspondencias destildado');
    await btn(page, '#b-fill'); await sleep(500);
    ok((await corrRows(rows)).length === 0, 'v5 inicial: ninguna correspondencia');

    // nota del JSON en un módulo anterior gana
    await clearMaps(page); await reloadTable('#m-notas-dj');
    const djPrev = JSON.parse(mk({ modulo: 5 }));
    const m2 = Object.assign({}, JSON.parse(DJ).materias.find(m => m.modulo === 2), { calificacion: 8, condicion: 'REGULAR', mes: 7, anio_aprobacion: 2025, establecimiento: 'ESTE ESTABLECIMIENTO' });
    djPrev.materias.push(m2);
    await setJson(page, JSON.stringify(djPrev)); await sleep(300);
    rows = await rowsAll();
    await btn(page, '#b-fill'); await sleep(500);
    const rid = await P(page, n => { const r = window.__abcx.S.rows.find(x => window.ABCX_MATCH.normalize(x.nombre) === window.ABCX_MATCH.normalize(n)); return r && r.id; }, m2.nombre);
    ok(rid && /^\d+\.\d\d$/.test(await val(page, 'nuevoDecimal' + rid)) && await val(page, 'inputCondicion' + rid) === 'REGULAR', 'v5: nota del JSON en M2 (' + m2.nombre + ') gana sobre la correspondencia');

    // cambiar condición a EQUIVALENCIA desde el panel
    await clearMaps(page); await reloadTable('#m-notas-dj');
    await setJson(page, mk({ modulo: 5 })); await setCtl('#eq-cond', 'EQUIVALENCIA');
    rows = await rowsAll();
    await btn(page, '#b-fill'); await sleep(500);
    cr = await corrRows(rows);
    ok(cr.length === 39 && cr.every(r => r.cond === 'EQUIVALENCIA'), 'v5: elegir EQUIVALENCIA en el panel sigue funcionando (' + cr.length + ')');
    await resetEq();

    // compatibilidad v4: anio_ingreso sin planificación, sin objeto equivalencias -> nuevos valores por defecto
    await clearMaps(page); await reloadTable('#m-notas-dj');
    const v4 = JSON.parse(JSON.stringify(djBase)); v4.alumno.anio_ingreso = 3; v4.alumno.semestre_ingreso = 1;
    await setJson(page, JSON.stringify(v4)); await sleep(300);
    rows = await rowsAll();
    await btn(page, '#b-fill'); await sleep(500);
    cr = await corrRows(rows);
    ok(cr.length === 39 && cr.every(r => r.cond === 'CORRESPONDENCIA') && await val(page, 'inputEstablecimiento' + cr[0].id) === 'DISP. N°21/22', 'v5 compatibilidad v4 (anio_ingreso 3): 39 filas CORRESPONDENCIA / DISP. N°21/22');

    // JSON v4 con equivalencias explícitas EQUIVALENCIA / DISP. N° 21/22 se respeta
    await clearMaps(page); await reloadTable('#m-notas-dj');
    const v4e = JSON.parse(JSON.stringify(v4)); v4e.equivalencias = { condicion: 'EQUIVALENCIA', establecimiento: 'DISP. N° 21/22' };
    await setJson(page, JSON.stringify(v4e)); await sleep(300);
    rows = await rowsAll();
    await btn(page, '#b-fill'); await sleep(500);
    cr = await corrRows(rows);
    ok(cr.length === 39 && cr.every(r => r.cond === 'EQUIVALENCIA') && await val(page, 'inputEstablecimiento' + cr[0].id) === 'DISP. N° 21/22', 'v5: equivalencias explícitas del JSON (EQUIVALENCIA, DISP. N° 21/22) se respetan');

    // módulo inválido
    await setJson(page, mk({ modulo: 9 })); await btn(page, '#b-val');
    ok((await alerts(page)).some(a => /error/.test(a) && /modulo inválido/.test(a)), 'v5: planificacion_ingreso.modulo 9 -> error');
    ok(await P(page, () => window.__clicks.every(c => c === 'buscarAlumno') && window.__submits === 0), 'en todas las pruebas v5 nunca se pulsó Guardar / NUEVA NOTA / Enviar / Anular');
  }

  await btn(page, '#b-col'); await sleep(100);
  ok(await P(page, () => document.getElementById('abcx-host').shadowRoot.querySelector('#p').classList.contains('col')), 'panel colapsable');
  await browser.close();
  console.log(`\nResultado: ${pass} OK, ${fail} fallidas`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
