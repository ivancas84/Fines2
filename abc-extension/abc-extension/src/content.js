/* Cargador de Títulos ABC ⇄ planfines — script de contenido.
 * REGLA DE ORO: esta extensión NUNCA hace clic en Guardar, NUEVA NOTA, Enviar, Anular
 * ni envía formularios. Sólo completa campos; el usuario revisa y guarda a mano.
 * El único botón que puede pulsar es la lupa de búsqueda del alumno (#buscarAlumno). */
(function () {
  'use strict';
  if (window.top !== window) return;           // panel sólo en la ventana principal
  if (window.__abcxLoaded) return;
  window.__abcxLoaded = true;

  var M = window.ABCX_MATCH || (typeof globalThis !== 'undefined' && globalThis.ABCX_MATCH);

  /* ------------------------------------------------------------------ config */
  var CFG = {
    dialogSel: '#nuevoDialog',
    abmFormSel: '#abmAlumnoForm, form[name="abmAlumnoForm"]',
    buscarSel: '#buscarAlumno',
    notasFormSel: '#abmAlumnoTituloForm, form[name="abmAlumnoTituloForm"]',
    tablaSel: '#table_materias',
    // ids explícitos (si existen se usan primero); si no, se detecta por palabras clave en id/name terminados en "Abm"
    // ids y names relevados del ABM real (form abmAlumnoForm, POST abmAlumno.do). Se prueba primero el id, después el name.
    abmIds: {
      tipoDoc: ['idTipoDocumentoAbm', 'idTipoDocumento'],
      documento: ['documentoAbm', 'documento'],
      plan: ['idOfertaAbm', 'idOferta'],
      apellido: ['apellidoAbm', 'apellido'],
      nombre: ['nombreAbm', 'nombre'],
      nacionalidad: ['idNacionalidadAbm', 'idNacionalidad'],
      sexo: ['sexoAbm', 'sexo'],
      fecha: ['fechaNacimientoAbm', 'fechaNacimiento'],
      ciudad: ['ciudadNacimientoAbm', 'ciudadNacimiento'],
      provincia: ['idProvinciaAbm', 'idProvincia'],                 // lista de provincias argentinas
      provinciaTexto: ['provinciaNacimientoAbm', 'provinciaNacimiento'] // texto libre que aparece en otros casos
    },
    datosSel: '#alumnoDatos',
    guardarAlumnoSel: '#aceptarAbmAlumno',   // NUNCA se pulsa
    msgExistente: /no podra modificar sus datos personales/,
    rowPrefixes: {
      nota: 'nuevoDecimal', checkTextual: 'checkTextual', textual: 'nuevoTextual',
      condicion: 'inputCondicion', mes: 'inputMes', ano: 'inputAno', establecimiento: 'inputEstablecimiento'
    },
    umbral: 0.6,          // por debajo: sin asociar
    umbralSeguro: 0.9,    // por debajo: "revisar"
    notaMin: 4, notaMax: 10,
    textualesConocidos: ['APROBADO', 'APROBADA', 'ACREDITADO', 'ACREDITADA'],
    maxEstablecimiento: 20
  };
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var K_MAP = 'abcx_mappings', K_JSON = 'abcx_lastJson', K_UI = 'abcx_ui';

  /* ----------------------------------------------------------------- storage */
  var store = {
    get: function (k) {
      return new Promise(function (res) {
        try { chrome.storage.local.get(k, function (o) { res(o ? o[k] : undefined); }); }
        catch (e) { try { res(JSON.parse(localStorage.getItem(k))); } catch (e2) { res(undefined); } }
      });
    },
    set: function (k, v) {
      return new Promise(function (res) {
        var o = {}; o[k] = v;
        try { chrome.storage.local.set(o, function () { res(); }); }
        catch (e) { localStorage.setItem(k, JSON.stringify(v)); res(); }
      });
    },
    remove: function (k) {
      return new Promise(function (res) {
        try { chrome.storage.local.remove(k, function () { res(); }); }
        catch (e) { localStorage.removeItem(k); res(); }
      });
    }
  };

  /* ------------------------------------------------------------------- state */
  var S = {
    data: null, parseError: null,
    rows: [], groups: [], assign: [], matchInfo: [],
    saved: {}, screen: { abm: null, notas: null },
    overwrite: false, jqEvents: false
  };

  /* ------------------------------------------------------------------- utils */
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function txt(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function isBlank(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function visible(el) { return !!el && !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }

  function docs() {
    var out = [document];
    var frames = document.querySelectorAll('iframe, frame');
    for (var i = 0; i < frames.length; i++) {
      try { var d = frames[i].contentDocument; if (d && d.documentElement) out.push(d); } catch (e) { /* otro origen */ }
    }
    return out;
  }
  function q(sel) { var D = docs(); for (var i = 0; i < D.length; i++) { var e = D[i].querySelector(sel); if (e) return e; } return null; }
  function byId(id, root) {
    if (root) { var r = root.querySelector('#' + cssEsc(id)); if (r) return r; }
    var D = docs(); for (var i = 0; i < D.length; i++) { var e = D[i].getElementById(id); if (e) return e; } return null;
  }
  function cssEsc(s) { return (window.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/([^a-zA-Z0-9_-])/g, '\\$1'); }

  function fire(el, names) {
    var win = (el.ownerDocument && el.ownerDocument.defaultView) || window;
    names.forEach(function (n) {
      var ev = (n === 'input' || n === 'change') ? new win.Event(n, { bubbles: true }) : new win.FocusEvent(n, { bubbles: n !== 'blur' });
      el.dispatchEvent(ev);
    });
  }
  function bridge(el, action, value) {
    if (!el.id) return;
    var d = el.ownerDocument;
    var detail = JSON.stringify({ action: action, id: el.id, value: value, events: S.jqEvents ? ['change'] : [] });
    d.dispatchEvent(new CustomEvent('abcx-bridge', { detail: detail }));
  }
  function setInput(el, value) {
    el.focus && el.focus();
    el.value = value;
    fire(el, ['input', 'change', 'blur']);
    if (S.jqEvents) bridge(el, 'trigger');
  }
  /** elige opción de un <select>; matcher(opt) -> bool. Devuelve el texto elegido o null */
  function setSelect(el, matcher) {
    for (var i = 0; i < el.options.length; i++) {
      var o = el.options[i];
      if (matcher(o)) {
        el.selectedIndex = i;
        fire(el, ['input', 'change', 'blur']);
        if (S.jqEvents) bridge(el, 'trigger');
        return txt(o) || o.value;
      }
    }
    return null;
  }
  function optTextIs(want) { var w = M.normalize(want); return function (o) { return M.normalize(o.text) === w; }; }
  function mark(el, kind) {
    if (!el) return;
    var c = { ok: '#b9f6b0', mal: '#ffb3b3', omit: '#fff3b0' }[kind];
    el.style.backgroundColor = c;
    el.style.outline = '2px solid ' + { ok: '#2e9e2e', mal: '#d00', omit: '#c9a400' }[kind];
    var td = el.closest && el.closest('td');
    if (td) td.style.backgroundColor = c;
  }

  function fmtFecha(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    return m ? m[3] + '/' + m[2] + '/' + m[1] : null;
  }
  function validIsoDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    if (!m) return false;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  }
  function parseNota(v) {
    if (typeof v === 'number') return v;
    if (isBlank(v)) return NaN;
    var t = String(v).trim();
    return /^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : NaN;
  }
  /** {tipo:'num', n} | {tipo:'texto', t} | {tipo:'vacio'} — "7,5" -> 7.5; "APROBADO" -> texto */
  function gradeInfo(v) {
    if (isBlank(v)) return { tipo: 'vacio' };
    if (typeof v === 'number') return { tipo: 'num', n: v };
    var n = parseNota(v);
    if (!isNaN(n)) return { tipo: 'num', n: n };
    return { tipo: 'texto', t: String(v).trim().toUpperCase() };
  }
  function anioDe(m) {
    if (!isBlank(m.anio)) return +m.anio;
    var mod = !isBlank(m.modulo) ? +m.modulo : M.parseMateria(m.nombre || '').modulo;
    return M.anioDeModulo(mod);
  }

  /* -------------------------------------------------------------- validation */
  function parseJson(text) {
    S.data = null; S.parseError = null;
    if (isBlank(text)) { S.parseError = 'No hay JSON pegado.'; return; }
    try { S.data = JSON.parse(text); }
    catch (e) { S.parseError = 'El texto no es un JSON válido: ' + e.message; }
    if (S.data && !Array.isArray(S.data.materias)) S.data.materias = [];
  }

  function validateJson() {
    var a = []; // {nivel:'error'|'aviso'|'ok', msg}
    function err(m) { a.push({ nivel: 'error', msg: m }); }
    function warn(m) { a.push({ nivel: 'aviso', msg: m }); }
    if (S.parseError) { err(S.parseError); return a; }
    var d = S.data;
    if (d.version !== 1 && d.version !== 2 && d.version !== 3) warn('El campo "version" no es 1 (vino: ' + esc(d.version) + ').');
    var al = d.alumno || {};
    if (!d.alumno) err('Falta el bloque "alumno".');
    var req = { dni: 'DNI', apellido: 'Apellido', nombre: 'Nombre', sexo: 'Sexo', fecha_nacimiento: 'Fecha de nacimiento', nacionalidad: 'Nacionalidad', provincia_nacimiento: 'Provincia de nacimiento' };
    Object.keys(req).forEach(function (k) { if (isBlank(al[k])) err('Alumno: falta o está vacío "' + req[k] + '" (' + k + ').'); });
    ['apellido', 'nombre', 'ciudad_nacimiento', 'provincia_nacimiento'].forEach(function (k) { if (!isBlank(al[k]) && String(al[k]).length > 40) err('Alumno: "' + k + '" tiene más de 40 caracteres (máximo del ABC).'); });
    if (String(al.dni || '').length > 30) err('Documento: más de 30 caracteres.');
    if (isBlank(al.ciudad_nacimiento)) warn('Alumno: "Ciudad de nacimiento" vacía (en el ABC es opcional).');
    if (!isBlank(al.tipo_documento) && M.normalize(al.tipo_documento) !== 'dni') warn('tipo_documento es "' + esc(al.tipo_documento) + '"; la extensión sólo maneja DNI.');
    if (!isBlank(al.dni) && !/^\d{6,9}$/.test(String(al.dni).replace(/\./g, '').trim())) err('DNI inválido: "' + esc(al.dni) + '" (deben ser 6 a 9 dígitos, sin puntos).');
    if (!isBlank(al.sexo) && ['F', 'M', 'X'].indexOf(String(al.sexo).trim().toUpperCase()) < 0) err('Sexo inválido: "' + esc(al.sexo) + '" (usar F, M o X).');
    if (!isBlank(al.fecha_nacimiento)) {
      if (!validIsoDate(al.fecha_nacimiento)) err('Fecha de nacimiento inválida: "' + esc(al.fecha_nacimiento) + '" (formato AAAA-MM-DD).');
      else {
        var y = +String(al.fecha_nacimiento).slice(0, 4), now = new Date().getFullYear();
        if (y < 1900 || y > now - 14) warn('Fecha de nacimiento poco probable: ' + esc(al.fecha_nacimiento) + '.');
      }
    }
    if (!isBlank(al.nacionalidad) && ['ARGENTINA', 'OTRA'].indexOf(String(al.nacionalidad).trim().toUpperCase()) < 0) warn('Nacionalidad "' + esc(al.nacionalidad) + '": se esperaba ARGENTINA u OTRA.');
    var plan = d.plan || {};
    if (isBlank(plan.nombre) && isBlank(plan.codigo_abc)) err('Plan: falta "plan.nombre" o "plan.codigo_abc".');
    else {
      var idp = M.identifyPlan(plan);
      if (idp && !idp.soportado) {
        if (idp.ambiguo) err('Plan: ' + idp.motivo);
        else err('Plan no soportado: "' + esc(plan.nombre || plan.codigo_abc) + '". Esta extensión sólo trabaja con BACHILLER (FINES 2) Ciencias Sociales (723), BACHILLER (FINES 2) Gestión y Administración (724) y 01 - DEJAyAM Bachiller en Ciencias Sociales (4878).');
      }
    }

    var mats = d.materias || [];
    if (!mats.length) err('No hay materias en el JSON.');
    var seen = {};
    mats.forEach(function (m, i) {
      var an = anioDe(m);
      var lab = 'Materia #' + (i + 1) + ' "' + esc(m.nombre || '?') + '" (' + esc(an || '?') + '° año' + (m.modulo ? ', M' + esc(m.modulo) : '') + ')';
      if (isBlank(m.nombre)) err('Materia #' + (i + 1) + ': falta el nombre.');
      if (!isBlank(m.modulo) && !(+m.modulo >= 1 && +m.modulo <= 6)) err(lab + ': "modulo" debe ser de 1 a 6.');
      if (isBlank(m.anio) && !an) err(lab + ': falta "anio" (o "modulo" para deducirlo).');
      else if (!(an >= 1 && an <= 3)) err(lab + ': "anio" debe ser 1, 2 o 3.');
      if (!isBlank(m.anio) && !isBlank(m.modulo) && M.anioDeModulo(+m.modulo) !== +m.anio) err(lab + ': el módulo M' + esc(m.modulo) + ' no corresponde al ' + esc(m.anio) + '° año (M1-2 = 1°, M3-4 = 2°, M5-6 = 3°).');
      var g = gradeInfo(m.calificacion);
      if (g.tipo === 'vacio') err(lab + ': sin calificación.');
      else if (g.tipo === 'num' && (g.n < CFG.notaMin || g.n > CFG.notaMax)) err(lab + ': calificación ' + esc(m.calificacion) + ' fuera de rango (' + CFG.notaMin + ' a ' + CFG.notaMax + ').');
      else if (g.tipo === 'texto' && CFG.textualesConocidos.indexOf(g.t) < 0) warn(lab + ': calificación textual desconocida "' + esc(g.t) + '" (se esperaba APROBADO). Se cargará igual como textual.');
      if (!isBlank(m.establecimiento) && String(m.establecimiento).trim().length > CFG.maxEstablecimiento) err(lab + ': establecimiento "' + esc(m.establecimiento) + '" tiene más de ' + CFG.maxEstablecimiento + ' caracteres.');
      if (isBlank(m.mes)) err(lab + ': falta el mes de aprobación.');
      else if (!(+m.mes >= 1 && +m.mes <= 12)) err(lab + ': mes inválido "' + esc(m.mes) + '".');
      if (isBlank(m.anio_aprobacion)) err(lab + ': falta el año de aprobación.');
      else if (!/^\d{4}$/.test(String(m.anio_aprobacion)) || +m.anio_aprobacion < 1990 || +m.anio_aprobacion > new Date().getFullYear()) err(lab + ': año de aprobación inválido "' + esc(m.anio_aprobacion) + '".');
      var key = (an || '?') + '|' + (m.modulo || '') + '|' + M.normalize(m.nombre);
      if (seen[key]) warn(lab + ': está repetida en el JSON.');
      seen[key] = 1;
    });
    return a;
  }

  function validateAgainstScreen() {
    var a = [];
    if (!S.data || !S.rows.length) return a;
    var mats = S.data.materias;
    mats.forEach(function (m, i) {
      var info = S.matchInfo[i] || {};
      var lab = '"' + esc(m.nombre) + '" (' + esc(anioDe(m) || '?') + '° año)';
      if (info.source === 'no-cargar' || S.assign[i] === '__skip') a.push({ nivel: 'aviso', msg: 'Materia ' + lab + ': marcada para NO cargar.' });
      else if (!S.assign[i]) {
        var sug = info.suggestion ? rowById(info.suggestion) : null;
        a.push({ nivel: 'error', msg: 'Materia ' + lab + ': no está asociada a ninguna materia del ABC.' + (sug ? ' Sugerencia: "' + esc(sug.nombre) + '"' + (info.motivo ? ' — ' + esc(info.motivo) : '') + '. Confirmala con «usar» o elegí en la lista.' : '') });
      }
      else if (info.source === 'automatica' && info.score < CFG.umbralSeguro) a.push({ nivel: 'aviso', msg: 'Materia ' + lab + ': asociación dudosa con "' + esc(rowById(S.assign[i]).nombre) + '" (' + Math.round(info.score * 100) + '%). Revisala.' });
    });
    var usados = {};
    S.assign.forEach(function (r) { if (r && r !== '__skip') usados[r] = 1; });
    S.rows.forEach(function (r) {
      if (!usados[r.id] && !r.yaCargada) a.push({ nivel: 'error', msg: 'El ABC tiene "' + esc(r.nombre) + '" (' + r.anio + '° año) y no hay nota en el JSON.' });
    });
    var h = readHeader();
    if (h && S.data.alumno) {
      var ja = M.normalize(S.data.alumno.apellido), jn = M.normalize(S.data.alumno.nombre);
      if ((h.apellido && ja && M.normalize(h.apellido) !== ja) || (h.nombre && jn && M.normalize(h.nombre) !== jn)) {
        a.push({ nivel: 'error', msg: 'El alumno en pantalla es "' + esc(h.apellido + ', ' + h.nombre) + '" pero el JSON es de "' + esc(S.data.alumno.apellido + ', ' + S.data.alumno.nombre) + '". ¿Es el alumno correcto?' });
      } else if (h.apellido || h.nombre) {
        a.push({ nivel: 'ok', msg: 'El alumno en pantalla coincide con el JSON (' + esc(h.apellido + ', ' + h.nombre) + ').' });
      }
      if (h.titulo && S.data.plan) {
        var jp = M.identifyPlan(S.data.plan), hp = M.identifyPlan({ nombre: h.titulo });
        if (jp && jp.soportado && hp && hp.soportado && jp.codigo !== hp.codigo) {
          a.push({ nivel: 'error', msg: 'El título en pantalla es "' + esc(h.titulo) + '" (plan ' + hp.codigo + ') y el JSON es del plan ' + jp.codigo + ' ("' + esc(S.data.plan.nombre || jp.codigo) + '"). ¿Es el plan correcto?' });
        } else if (jp && jp.soportado && hp && !hp.soportado) {
          a.push({ nivel: 'error', msg: 'El título en pantalla es "' + esc(h.titulo) + '" y no coincide con el plan del JSON ("' + esc(S.data.plan.nombre || S.data.plan.codigo_abc) + '"). ¿Es el plan correcto?' });
        }
      }
    }
    return a;
  }

  /* ----------------------------------------------------------- screen detect */
  function findAbm() {
    var form = q(CFG.abmFormSel);
    var dlg = q(CFG.dialogSel);
    var root = form || dlg;
    if (!root) return null;
    if (dlg && !visible(dlg) && !(form && visible(form))) return null;
    return { root: root, form: form, dialog: dlg };
  }
  function findNotas() {
    var table = q(CFG.tablaSel);
    if (!table) return null;
    return { table: table, form: q(CFG.notasFormSel) };
  }

  function abmField(root, kind) {
    var ids = CFG.abmIds[kind];
    for (var i = 0; i < ids.length; i++) { var e = byId(ids[i], root); if (e) return e; }
    for (i = 0; i < ids.length; i++) { e = root.querySelector('[name="' + ids[i] + '"]'); if (e) return e; }
    if (kind === 'provinciaTexto') return null;
    // detección por palabra clave en id/name que terminan en "Abm"
    var els = root.querySelectorAll('input, select, textarea');
    var rules = [
      ['tipoDoc', /tipo/], ['provincia', /provincia/], ['ciudad', /ciudad|localidad|lugar/],
      ['fecha', /fecha|nacimiento/], ['documento', /documento|nrodoc|numerodoc|^doc/], ['apellido', /apellido/],
      ['nacionalidad', /nacionalidad|pais/], ['sexo', /sexo|genero/], ['plan', /oferta|plan/], ['nombre', /nombre/]
    ];
    for (var j = 0; j < els.length; j++) {
      var key = (els[j].id || els[j].name || '');
      if (!/abm$/i.test(key)) continue;
      var low = key.toLowerCase().replace(/abm$/, '');
      for (var r = 0; r < rules.length; r++) {
        if (rules[r][1].test(low)) { if (rules[r][0] === kind) return els[j]; break; }
      }
    }
    return null;
  }

  function parseAnioHeader(t) {
    var n = M.normalize(t);
    var m = /^(\d)\s/.exec(n) || /\((\d)\)/.exec(t) || /(\d)\s*(?:°|º)?\s*ano/.exec(n);
    if (m) return +m[1];
    if (/primer/.test(n)) return 1; if (/segund/.test(n)) return 2; if (/tercer/.test(n)) return 3;
    return null;
  }

  function scanTable(table) {
    var rows = [], groups = [], anio = null, groupText = '';
    var trs = table.querySelectorAll('tr');
    var P = CFG.rowPrefixes;
    for (var i = 0; i < trs.length; i++) {
      var tr = trs[i];
      var inp = tr.querySelector('[id^="' + P.nota + '"]');
      if (!inp) {
        var t = txt(tr);
        if (/a(ñ|n)o/i.test(t) && !tr.querySelector('th')) {
          var an = parseAnioHeader(t);
          if (an) { anio = an; groupText = t; groups.push({ anio: an, texto: t }); }
        }
        continue;
      }
      var id = inp.id.slice(P.nota.length);
      var tds = tr.querySelectorAll('td');
      var nombre = '';
      if (tds.length > 1 && !tds[1].querySelector('input,select')) nombre = txt(tds[1]);
      if (!nombre) {
        for (var c = 0; c < tds.length; c++) {
          var tt = txt(tds[c]);
          if (!tds[c].querySelector('input,select') && tt && !/^\d+$/.test(tt) && tt.length > nombre.length) nombre = tt;
        }
      }
      var nota = byId(P.nota + id, tr), chk = byId(P.checkTextual + id, tr), tx = byId(P.textual + id, tr);
      var textual = !!(chk && chk.checked);
      var actual = textual ? (tx ? tx.value : '') : (nota ? nota.value : '');
      var bloq = (nota && (nota.disabled || nota.readOnly)) || (chk && chk.disabled) || (tx && (tx.disabled || tx.readOnly));
      rows.push({
        id: id, anio: anio, grupo: groupText, nombre: nombre, tr: tr,
        yaCargada: !!(bloq && !isBlank(actual)),
        valorActual: actual
      });
    }
    return { rows: rows, groups: groups };
  }

  function readHeader() {
    var D = docs(), out = { apellido: '', nombre: '', titulo: '' }, found = false;
    for (var d = 0; d < D.length; d++) {
      var cells = D[d].querySelectorAll('td, th, label, span, b, strong, div, dt');
      for (var i = 0; i < cells.length; i++) {
        var c = cells[i];
        if (c.children.length > 2) continue;
        var t = M.normalize(txt(c));
        var key = t === 'apellidos' || t === 'apellido' ? 'apellido' : (t === 'nombre' || t === 'nombres' ? 'nombre' : (/^titulo( y orientacion)?$/.test(t) ? 'titulo' : null));
        if (!key || out[key]) continue;
        var raw = txt(c);
        if (!/:\s*$/.test(raw)) continue;
        var sib = c.nextElementSibling;
        var val = sib ? txt(sib) : '';
        if (val) { out[key] = val; found = true; }
      }
      if (found) break;
    }
    return found ? out : null;
  }

  function rowById(id) { for (var i = 0; i < S.rows.length; i++) if (String(S.rows[i].id) === String(id)) return S.rows[i]; return null; }

  /* ------------------------------------------------------------------ actions */
  function log(msg, nivel) {
    var box = UI.$('#abcx-log');
    var li = document.createElement('div');
    li.className = 'abcx-log-' + (nivel || 'info');
    var now = new Date();
    li.textContent = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2) + ':' + ('0' + now.getSeconds()).slice(-2) + '  ' + msg;
    box.insertBefore(li, box.firstChild);
  }

  function needData() {
    parseJson(UI.$('#abcx-json').value);
    if (!S.data) { log(S.parseError || 'Pegá el JSON primero.', 'error'); renderAlerts(validateJson()); return false; }
    return true;
  }

  function actDocumento() {
    if (!needData()) return;
    var abm = findAbm();
    if (!abm) { log('No veo abierta la ventana "Administración del alumno". Abrila con el botón Nuevo.', 'error'); return; }
    var al = S.data.alumno || {};
    var tipo = abmField(abm.root, 'tipoDoc'), doc = abmField(abm.root, 'documento');
    if (tipo) {
      if (tipo.disabled) { log('Tipo de documento deshabilitado: no se toca.', 'aviso'); mark(tipo, 'omit'); }
      else if (tipo.tagName === 'SELECT') { var r = setSelect(tipo, function (o) { return M.normalize(o.text) === 'dni' || M.normalize(o.value) === 'dni'; }); mark(tipo, r ? 'ok' : 'mal'); if (!r) log('No encontré la opción DNI en el tipo de documento.', 'error'); }
    } else log('No encontré el campo tipo de documento.', 'aviso');
    if (!doc) { log('No encontré el campo de número de documento.', 'error'); return; }
    if (doc.disabled || doc.readOnly) { log('El documento está bloqueado (ya hay un alumno cargado en la ventana). No se modifica.', 'aviso'); mark(doc, 'omit'); return; }
    var dni = String(al.dni || '').replace(/\D/g, '');
    if (!dni) { log('El JSON no tiene DNI.', 'error'); mark(doc, 'mal'); return; }
    setInput(doc, dni); mark(doc, 'ok');
    log('Documento DNI ' + dni + ' completado. Ahora tocá "Buscar alumno" (o la lupa).', 'ok');
  }

  function actBuscar() {
    var abm = findAbm();
    var b = abm ? (abm.root.querySelector(CFG.buscarSel) || q(CFG.buscarSel)) : q(CFG.buscarSel);
    if (!b) { log('No encontré el botón de búsqueda (lupa).', 'error'); return; }
    if (b.id !== 'buscarAlumno') return; // seguridad: sólo la lupa
    b.click();
    log('Búsqueda lanzada. Esperá a que aparezcan los datos y tocá "Completar datos del alumno".', 'info');
  }

  function actAlumno() {
    if (!needData()) return;
    var abm = findAbm();
    if (!abm) { log('No veo abierta la ventana "Administración del alumno".', 'error'); return; }
    var al = S.data.alumno || {}, plan = S.data.plan || {};
    var res = { ok: 0, omit: 0, mal: 0 };
    var apeEl = abmField(abm.root, 'apellido');
    if (!apeEl) { log('Todavía no aparecen los campos del alumno. ¿Ya tocaste Buscar?', 'error'); return; }
    var disabledCount = 0, total = 0;
    ['apellido', 'nombre', 'nacionalidad', 'sexo', 'fecha', 'ciudad', 'provincia'].forEach(function (k) { var e = abmField(abm.root, k); if (e) { total++; if (e.disabled || e.readOnly) disabledCount++; } });
    var msgEx = CFG.msgExistente.test(M.normalize(txt(abm.root)));
    if ((total && disabledCount === total) || msgEx) {
      log('El alumno YA EXISTE en el ABC: sus datos están bloqueados. No se modifica nada.', 'aviso');
      compareExisting(abm.root, al);
    }

    function doField(kind, label, fn) { doFieldEl(abmField(abm.root, kind), label, fn); }
    function doFieldEl(el, label, fn) {
      if (!el) { log('No encontré el campo ' + label + '.', 'aviso'); res.omit++; return; }
      if (el.disabled || el.readOnly) { mark(el, 'omit'); res.omit++; return; }
      var r;
      try { r = fn(el); } catch (e) { r = { ok: false, msg: e.message }; }
      if (r && r.ok) { mark(el, 'ok'); res.ok++; }
      else { mark(el, 'mal'); res.mal++; log(label + ': ' + (r && r.msg ? r.msg : 'no se pudo completar.'), 'error'); }
    }
    function textOrSelect(el, value, label) {
      if (isBlank(value)) return { ok: false, msg: 'dato vacío en el JSON' };
      if (el.tagName === 'SELECT') {
        var w = M.normalize(value);
        var t = setSelect(el, function (o) { return M.normalize(o.text) === w; });
        if (!t) { var best = bestOption(el, value); if (best && best.s >= 0.8) { el.selectedIndex = best.i; fire(el, ['input', 'change', 'blur']); if (S.jqEvents) bridge(el, 'trigger'); t = best.t; } }
        return t ? { ok: true } : { ok: false, msg: 'no encontré "' + value + '" en la lista' };
      }
      setInput(el, String(value).toUpperCase());
      return { ok: true };
    }

    doField('apellido', 'Apellido', function (el) { return textOrSelect(el, al.apellido); });
    doField('nombre', 'Nombre', function (el) { return textOrSelect(el, al.nombre); });
    doField('nacionalidad', 'Nacionalidad', function (el) {
      var v = String(al.nacionalidad || '').toUpperCase().trim();
      if (!v) return { ok: false, msg: 'dato vacío en el JSON' };
      if (el.tagName !== 'SELECT') { setInput(el, v); return { ok: true }; }
      var t = setSelect(el, function (o) {
        var n = M.normalize(o.text);
        if (v === 'ARGENTINA') return n === 'argentina' || n === 'argentino' || n === 'argentina o';
        return n === 'otra' || /extranjer|otro|otra/.test(n);
      });
      return t ? { ok: true } : { ok: false, msg: 'no encontré la opción ' + v };
    });
    doField('sexo', 'Sexo', function (el) {
      var v = String(al.sexo || '').toUpperCase().trim();
      if (['F', 'M', 'X'].indexOf(v) < 0) return { ok: false, msg: 'valor inválido "' + al.sexo + '"' };
      if (el.tagName !== 'SELECT') { setInput(el, v); return { ok: true }; }
      var words = { F: ['f', 'femenino', 'mujer'], M: ['m', 'masculino', 'varon', 'hombre'], X: ['x', 'no binario', 'otro'] }[v];
      var t = setSelect(el, function (o) { return words.indexOf(M.normalize(o.value)) >= 0 || words.indexOf(M.normalize(o.text)) >= 0; });
      if (!t) t = setSelect(el, function (o) { return M.normalize(o.text).charAt(0) === v.toLowerCase() && o.value !== ''; });
      return t ? { ok: true } : { ok: false, msg: 'no encontré la opción ' + v };
    });
    doField('fecha', 'Fecha de nacimiento', function (el) {
      var f = fmtFecha(al.fecha_nacimiento);
      if (!f || !validIsoDate(al.fecha_nacimiento)) return { ok: false, msg: 'fecha inválida "' + al.fecha_nacimiento + '"' };
      setInput(el, f);
      bridge(el, 'datepicker', f);
      return { ok: true };
    });
    if (isBlank(al.ciudad_nacimiento)) { log('Ciudad de nacimiento vacía en el JSON (es opcional): no se completa.', 'aviso'); res.omit++; }
    else doField('ciudad', 'Ciudad de nacimiento', function (el) { return textOrSelect(el, al.ciudad_nacimiento); });
    // provincia: lista (idProvinciaAbm) si está visible; si no, el campo de texto libre (provinciaNacimientoAbm)
    (function () {
      var sel = abmField(abm.root, 'provincia'), tx = abmField(abm.root, 'provinciaTexto');
      var useText = tx && (!sel || !visible(sel)) && visible(tx);
      if (useText) doFieldEl(tx, 'Provincia de nacimiento (texto)', function (el) { return textOrSelect(el, al.provincia_nacimiento); });
      else doField('provincia', 'Provincia de nacimiento', function (el) { return textOrSelect(el, provAlias(al.provincia_nacimiento)); });
    })();
    doField('plan', 'Plan de estudio', function (el) {
      if (el.tagName !== 'SELECT') return { ok: false, msg: 'el campo no es una lista' };
      var opts = []; for (var i = 0; i < el.options.length; i++) opts.push({ value: el.options[i].value, text: txt(el.options[i]) });
      var r = M.matchPlan(plan, opts);
      if (r && r.metodo === 'no-soportado') return { ok: false, msg: 'plan no soportado: "' + (plan.nombre || plan.codigo_abc) + '". Sólo se completan FINES 2 Ciencias Sociales (723), FINES 2 Gestión y Administración (724) y 01 - DEJAyAM Ciencias Sociales (4878).' };
      if (r && (r.metodo === 'sin-orientacion' || r.metodo === 'ambiguo')) return { ok: false, msg: r.motivo || 'no se puede distinguir el plan FINES 2 (723 vs 724): indicá la orientación o plan.codigo_abc.' };
      if (!r || r.index < 0) return { ok: false, msg: (r && r.motivo) || ('no encontré el plan "' + (plan.nombre || plan.codigo_abc) + '"' + (plan.codigo_abc ? ' (código ' + plan.codigo_abc + ')' : '')) };
      el.selectedIndex = r.index; fire(el, ['input', 'change', 'blur']); if (S.jqEvents) bridge(el, 'trigger');
      if (r.metodo === 'parecido') log('Plan elegido por parecido (' + Math.round(r.score * 100) + '%): "' + opts[r.index].text + '". Verificalo.', 'aviso');
      else log('Plan: "' + opts[r.index].text + '" (' + (r.metodo === 'codigo' ? 'por código ' + opts[r.index].value : 'por nombre') + ').', 'ok');
      if (!isBlank(plan.codigo_abc) && r.metodo !== 'codigo') log('El código de plan ' + plan.codigo_abc + ' no está en la lista; se eligió por nombre.', 'aviso');
      return { ok: true };
    });
    log('Datos del alumno: ' + res.ok + ' completados, ' + res.omit + ' omitidos (bloqueados o inexistentes), ' + res.mal + ' con problemas. Revisá y guardá vos.', res.mal ? 'error' : 'ok');
  }

  function provAlias(v) {
    var n = M.normalize(v);
    if (/^(caba|capital federal|ciudad (autonoma )?de buenos aires|ciudad autonoma buenos aires|c a b a)$/.test(n)) return 'CABA';
    return v;
  }

  function bestOption(sel, want) {
    var best = null;
    var wc = M.core(want).split(' ').filter(Boolean);
    for (var i = 0; i < sel.options.length; i++) {
      var o = sel.options[i]; if (isBlank(o.value) && isBlank(o.text)) continue;
      var s = M.similarity(want, o.text);
      var oc = M.core(o.text).split(' ');
      if (wc.length) { var hit = wc.filter(function (w) { return oc.indexOf(w) >= 0; }).length / wc.length; s = Math.max(s, hit * 0.95); }
      if (!best || s > best.s) best = { i: i, s: s, t: txt(o) };
    }
    return best;
  }

  function compareExisting(root, al) {
    var pairs = [['apellido', al.apellido], ['nombre', al.nombre]];
    pairs.forEach(function (p) {
      var el = abmField(root, p[0]); if (!el || isBlank(p[1])) return;
      var cur = el.tagName === 'SELECT' ? txt(el.options[el.selectedIndex]) : el.value;
      if (!isBlank(cur) && M.normalize(cur) !== M.normalize(p[1])) log('Ojo: en el ABC el ' + p[0] + ' es "' + cur + '" y en el JSON "' + p[1] + '".', 'error');
    });
  }

  function actAnalizar(quiet) {
    var n = findNotas();
    if (!n) { if (!quiet) log('No veo la tabla de notas (table_materias). Entrá a las notas del alumno.', 'error'); return false; }
    var sc = scanTable(n.table);
    S.rows = sc.rows; S.groups = sc.groups;
    if (!S.data) { parseJson(UI.$('#abcx-json').value); }
    if (!S.data) { renderMapping(); if (!quiet) log('Tabla leída: ' + S.rows.length + ' materias. Falta pegar el JSON.', 'aviso'); return true; }
    var pk = M.planKey(S.data.plan);
    S.matchInfo = M.matchMaterias(S.data.materias, S.rows, S.saved, pk, CFG.umbral);
    S.assign = S.matchInfo.map(function (r) { return r.source === 'no-cargar' ? '__skip' : (r.rowId || ''); });
    renderMapping();
    renderAlerts(validateJson().concat(validateAgainstScreen()));
    if (!quiet) log('Tabla leída: ' + S.rows.length + ' materias del ABC en ' + S.groups.length + ' años. Revisá las asociaciones.', 'ok');
    return true;
  }

  function mesOk(o, mes) {
    var n = M.normalize(o.text);
    if (!n) return false;
    var name = MESES[mes - 1];
    if (n === String(mes) || n === ('0' + mes).slice(-2)) return true;
    if (name.indexOf(n) === 0 && n.length >= 3) return true;           // "jul", "dic"
    if (n === name) return true;
    if (mes === 9 && (n === 'sep' || n === 'set' || n === 'sept' || n === 'setiembre')) return true;
    return false;
  }

  function actCompletar() {
    if (!needData()) return;
    if (!actAnalizarKeepAssign()) return;
    var P = CFG.rowPrefixes, tot = { ok: 0, omit: 0, mal: 0 };
    S.data.materias.forEach(function (m, i) {
      var rid = S.assign[i];
      if (!rid || rid === '__skip') return;
      var row = rowById(rid); if (!row) return;
      var problems = [], skipped = [], notaOmitida = false;
      function el(p) { return byId(P[p] + rid, row.tr) || byId(P[p] + rid); }
      var nota = el('nota'), chk = el('checkTextual'), tx = el('textual');
      var g = gradeInfo(m.calificacion);
      var nuevo = g.tipo === 'num' ? g.n.toFixed(2) : g.tipo === 'texto' ? g.t : '';
      var cur = chk && chk.checked ? (tx ? tx.value : '') : (nota ? nota.value : '');
      var target = g.tipo === 'texto' ? tx : nota;
      if (g.tipo === 'vacio') { problems.push('sin calificación en el JSON'); mark(nota, 'mal'); }
      else if (g.tipo === 'num' && (g.n < CFG.notaMin || g.n > CFG.notaMax)) { problems.push('calificación inválida ' + m.calificacion); mark(nota, 'mal'); }
      else if (!target) problems.push(g.tipo === 'texto' ? 'no hay campo de nota textual' : 'no hay campo de nota');
      else if ((chk && chk.disabled) || target.disabled || target.readOnly) { notaOmitida = true; skipped.push('nota bloqueada' + (cur ? ' (' + cur + ')' : '')); mark(target, 'omit'); }
      else if (!isBlank(cur) && !S.overwrite && M.normalize(cur) !== M.normalize(nuevo)) { notaOmitida = true; skipped.push('ya tenía nota ' + cur + ' (no se sobrescribe)'); mark(chk && chk.checked ? tx : nota, 'omit'); }
      else if (g.tipo === 'texto') {
        // casilla "Textual" (no es un botón): el clic dispara el onclick/change del sitio que muestra el campo textual
        if (chk && !chk.checked) { chk.click(); if (!chk.checked) { chk.checked = true; fire(chk, ['input', 'change']); } }
        if (chk && !chk.checked) problems.push('no se pudo tildar "Textual"');
        setInput(tx, g.t); mark(tx, CFG.textualesConocidos.indexOf(g.t) >= 0 ? 'ok' : 'omit');
      } else {
        if (chk && chk.checked) { chk.click(); if (chk.checked) { chk.checked = false; fire(chk, ['input', 'change']); } }
        if (chk && chk.checked) problems.push('"Textual" está tildado y no se pudo destildar');
        if (nota.disabled || nota.readOnly) problems.push('la nota decimal está bloqueada');
        else { setInput(nota, nuevo); mark(nota, 'ok'); }
      }
      if (notaOmitida) { tot.omit++; log('"' + row.nombre + '" (' + row.anio + '°): omitida — ' + skipped.join('; ') + '.', 'aviso'); return; }
      if (problems.length) { tot.mal++; log('"' + row.nombre + '" (' + row.anio + '°): ' + problems.join('; ') + '. No se completó el resto de la fila.', 'error'); return; }
      // selects
      [['condicion', function (o) { return M.normalize(o.text) === M.normalize(m.condicion || 'REGULAR'); }, 'condición "' + (m.condicion || 'REGULAR') + '"'],
       ['mes', function (o) { return mesOk(o, +m.mes); }, 'mes ' + m.mes],
       ['ano', function (o) { return M.normalize(o.text) === String(m.anio_aprobacion); }, 'año ' + m.anio_aprobacion]].forEach(function (x) {
        var e = el(x[0]);
        if (!e) { problems.push('no hay campo ' + x[0]); return; }
        if (e.disabled) { mark(e, 'omit'); skipped.push(x[0] + ' bloqueado'); return; }
        if (e.tagName === 'SELECT') { var t = setSelect(e, x[1]); if (t) mark(e, 'ok'); else { mark(e, 'mal'); problems.push('no encontré ' + x[2]); } }
        else { setInput(e, x[0] === 'mes' ? String(m.mes) : x[0] === 'ano' ? String(m.anio_aprobacion) : String(m.condicion || 'REGULAR').toUpperCase()); mark(e, 'ok'); }
      });
      var est = el('establecimiento'), estVal = String(isBlank(m.establecimiento) ? 'ESTE ESTABLECIMIENTO' : m.establecimiento).trim().toUpperCase();
      if (est) {
        if (est.disabled || est.readOnly) { mark(est, 'omit'); }
        else if (estVal.length > CFG.maxEstablecimiento) { mark(est, 'mal'); problems.push('establecimiento "' + estVal + '" supera ' + CFG.maxEstablecimiento + ' caracteres (no se cargó)'); }
        else if (est.tagName === 'SELECT') {
          var t2 = setSelect(est, optTextIs(estVal));
          if (t2) mark(est, 'ok'); else { mark(est, 'mal'); problems.push('no encontré establecimiento "' + estVal + '"'); }
        } else { if (M.normalize(est.value) !== M.normalize(estVal)) setInput(est, estVal); mark(est, 'ok'); }
      }
      if (problems.length) { tot.mal++; log('"' + row.nombre + '" (' + row.anio + '°): ' + problems.join('; ') + '.', 'error'); }
      else tot.ok++;
    });
    saveMappings(true);
    log('Notas: ' + tot.ok + ' completadas, ' + tot.omit + ' omitidas, ' + tot.mal + ' con problemas. NO se guardó nada: revisá la tabla y presioná Guardar vos.', tot.mal ? 'error' : 'ok');
    renderAlerts(validateJson().concat(validateAgainstScreen()));
  }

  // re-lee la tabla (por si la página se recargó) conservando las elecciones del usuario
  function actAnalizarKeepAssign() {
    var n = findNotas();
    if (!n) { log('No veo la tabla de notas (table_materias).', 'error'); return false; }
    var prev = S.assign.slice(), prevRows = S.rows.map(function (r) { return r.id; }).join(',');
    S.rows = scanTable(n.table).rows;
    if (S.rows.map(function (r) { return r.id; }).join(',') !== prevRows || prev.length !== S.data.materias.length) { actAnalizar(true); }
    else S.assign = prev;
    return true;
  }

  function saveMappings(silent) {
    if (!S.data || !S.rows.length) { if (!silent) log('Primero analizá la tabla.', 'error'); return; }
    var pk = M.planKey(S.data.plan), n = 0;
    S.data.materias.forEach(function (m, i) {
      var v = S.assign[i];
      if (!v) return;
      var val = v === '__skip' ? { skip: true } : (function (r) { return { abcId: r.id, abcNombre: M.normalize(r.nombre), anio: r.anio, abcTexto: r.nombre }; })(rowById(v));
      M.mappingKeys(pk, m).forEach(function (k) { S.saved[k] = val; });
      n++;
    });
    store.set(K_MAP, S.saved).then(function () { if (!silent) log(n + ' asociaciones guardadas en esta computadora.', 'ok'); });
  }

  function exportMappings() {
    var blob = new Blob([JSON.stringify({ tipo: 'abcx-asociaciones', version: 1, exportado: new Date().toISOString(), asociaciones: S.saved }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'asociaciones_materias_abc.json';
    document.body.appendChild(a); a.click(); a.remove();   // descarga local, no envía nada
    log('Asociaciones exportadas (' + Object.keys(S.saved).length + ' claves).', 'ok');
  }
  function importMappings(file) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var o = JSON.parse(r.result);
        var as = o.asociaciones || o;
        if (typeof as !== 'object') throw new Error('formato desconocido');
        Object.keys(as).forEach(function (k) { S.saved[k] = as[k]; });
        store.set(K_MAP, S.saved).then(function () { log('Importadas ' + Object.keys(as).length + ' asociaciones.', 'ok'); if (findNotas()) actAnalizar(true); });
      } catch (e) { log('No pude leer el archivo de asociaciones: ' + e.message, 'error'); }
    };
    r.readAsText(file);
  }

  /* ---------------------------------------------------------------------- UI */
  var CSS_TEXT = [
    ':host{all:initial}',
    '*{box-sizing:border-box;font-family:Arial,Helvetica,sans-serif}',
    '#p{position:fixed;top:10px;right:10px;width:480px;max-height:92vh;display:flex;flex-direction:column;background:#fff;border:2px solid #7ab800;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.3);font-size:12px;color:#222;z-index:2147483000}',
    '#p.left{right:auto;left:10px}',
    '#p.col{width:auto;max-height:none}',
    '#p.col .body{display:none}',
    '.hd{background:#7ab800;color:#fff;padding:6px 8px;display:flex;align-items:center;gap:6px;cursor:default;border-radius:5px 5px 0 0}',
    '.hd b{flex:1;font-size:13px}',
    '.hd button{background:#fff;color:#4a7000;border:0;border-radius:3px;padding:2px 7px;cursor:pointer;font-size:12px}',
    '.body{overflow:auto;padding:8px}',
    '.warn{background:#fff3cd;border:1px solid #e0b400;padding:6px;border-radius:4px;margin-bottom:6px;font-weight:bold}',
    'textarea{width:100%;height:90px;font-family:monospace;font-size:11px}',
    '.row{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}',
    '.row button{background:#4a7000;color:#fff;border:0;border-radius:3px;padding:4px 8px;cursor:pointer;font-size:12px}',
    '.row button.sec{background:#888}',
    '.row button:disabled{background:#ccc;cursor:default}',
    'fieldset{border:1px solid #ccc;border-radius:4px;margin:6px 0;padding:4px 6px}',
    'legend{font-weight:bold;color:#4a7000}',
    '#scr{font-weight:bold}',
    '.al div{padding:2px 4px;margin:1px 0;border-radius:2px}',
    '.al .error{color:#b00000;background:#ffe5e5}',
    '.al .aviso{color:#7a5a00;background:#fff6d5}',
    '.al .ok{color:#1b6b1b;background:#e5ffe5}',
    'table{border-collapse:collapse;width:100%;font-size:11px}',
    'td,th{border:1px solid #ddd;padding:2px 3px;vertical-align:middle}',
    'th{background:#eee}',
    'td select{width:100%;font-size:11px}',
    '.sug{font-size:10px;color:#7a5a00}', 'button.usar{font-size:10px;padding:1px 4px;cursor:pointer}',
    'tr.s-ok td{background:#efffea}', 'tr.s-dud td{background:#fff6d5}', 'tr.s-no td{background:#ffe5e5}', 'tr.s-skip td{background:#eee;color:#777}',
    '#abcx-log{max-height:130px;overflow:auto;font-family:monospace;font-size:11px;background:#fafafa;border:1px solid #ddd;padding:3px}',
    '.abcx-log-error{color:#b00000}', '.abcx-log-aviso{color:#8a6500}', '.abcx-log-ok{color:#1b6b1b}',
    'label{user-select:none}'
  ].join('\n');

  var UI = {
    host: null, root: null,
    $: function (s) { return UI.root.querySelector(s); },
    build: function () {
      var host = document.createElement('div');
      host.id = 'abcx-host';
      document.documentElement.appendChild(host);
      var root = host.attachShadow({ mode: 'open' });
      UI.host = host; UI.root = root;
      root.innerHTML = '<style>' + CSS_TEXT + '</style>' +
        '<div id="p">' +
        '<div class="hd"><b>📋 ABC ⇄ planfines v3</b><span id="scr-mini"></span>' +
        '<button id="b-side" title="Mover al otro lado">⇆</button><button id="b-col" title="Minimizar / expandir">—</button></div>' +
        '<div class="body">' +
        '<div class="warn">⚠ Esta extensión sólo COMPLETA campos. Nunca presiona Guardar, NUEVA NOTA, Enviar ni Anular. Revisá todo y guardá vos.</div>' +
        '<div>Pantalla detectada: <span id="scr">—</span></div>' +
        '<fieldset><legend>1. JSON del alumno (exportado de planfines)</legend>' +
        '<textarea id="abcx-json" spellcheck="false" placeholder="Pegá acá el JSON del alumno…"></textarea>' +
        '<div class="row"><button id="b-paste">Pegar del portapapeles</button><button id="b-val">Validar</button><button id="b-clear" class="sec">Limpiar</button></div>' +
        '<div id="resumen"></div><div class="al" id="alerts"></div></fieldset>' +
        '<fieldset id="fs-abm"><legend>2. Alta del alumno (ventana "Administración del alumno")</legend>' +
        '<div class="row"><button id="b-doc">Completar DNI</button><button id="b-bus">Buscar alumno (lupa)</button><button id="b-alu">Completar datos del alumno</button></div></fieldset>' +
        '<fieldset id="fs-notas"><legend>3. Notas</legend>' +
        '<div class="row"><button id="b-ana">Analizar tabla y asociar</button><button id="b-fill">Completar notas</button></div>' +
        '<div class="row"><label><input type="checkbox" id="c-over"> Sobrescribir notas que ya tienen valor</label></div>' +
        '<div id="map"></div>' +
        '<div class="row"><button id="b-save" class="sec">Guardar asociaciones</button><button id="b-exp" class="sec">Exportar asociaciones</button><button id="b-imp" class="sec">Importar asociaciones</button><button id="b-del" class="sec">Borrar asociaciones</button><input type="file" id="f-imp" accept=".json,application/json" style="display:none"></div>' +
        '</fieldset>' +
        '<fieldset><legend>Opciones</legend><label><input type="checkbox" id="c-jq"> Disparar también eventos jQuery del sitio (probá si el sistema no "registra" lo completado)</label></fieldset>' +
        '<fieldset><legend>Registro</legend><div id="abcx-log"></div></fieldset>' +
        '</div></div>';
      var on = function (id, fn) { UI.$(id).addEventListener('click', fn); };
      on('#b-col', function () { UI.$('#p').classList.toggle('col'); UI.saveUi(); });
      on('#b-side', function () { UI.$('#p').classList.toggle('left'); UI.saveUi(); });
      on('#b-paste', function () {
        if (!navigator.clipboard || !navigator.clipboard.readText) { log('El navegador no permite leer el portapapeles: hacé clic en el cuadro y Ctrl+V.', 'aviso'); return; }
        navigator.clipboard.readText().then(function (t) { UI.$('#abcx-json').value = t; onJsonChanged(); actValidar(); })
          .catch(function () { log('No pude leer el portapapeles (permiso denegado). Hacé clic en el cuadro y Ctrl+V.', 'aviso'); });
      });
      on('#b-val', actValidar);
      on('#b-clear', function () { UI.$('#abcx-json').value = ''; S.data = null; S.assign = []; S.matchInfo = []; store.remove(K_JSON); UI.$('#alerts').innerHTML = ''; UI.$('#resumen').innerHTML = ''; renderMapping(); log('JSON borrado.', 'info'); });
      on('#b-doc', actDocumento);
      on('#b-bus', actBuscar);
      on('#b-alu', actAlumno);
      on('#b-ana', function () { needData(); actAnalizar(false); });
      on('#b-fill', actCompletar);
      on('#b-save', function () { saveMappings(false); });
      on('#b-exp', exportMappings);
      on('#b-imp', function () { UI.$('#f-imp').click(); });
      UI.$('#f-imp').addEventListener('change', function (e) { if (e.target.files[0]) importMappings(e.target.files[0]); e.target.value = ''; });
      on('#b-del', function () {
        if (!confirm('¿Borrar todas las asociaciones de materias guardadas en esta computadora?')) return;
        S.saved = {}; store.set(K_MAP, {}).then(function () { log('Asociaciones borradas.', 'ok'); });
      });
      UI.$('#c-over').addEventListener('change', function (e) { S.overwrite = e.target.checked; });
      UI.$('#c-jq').addEventListener('change', function (e) { S.jqEvents = e.target.checked; UI.saveUi(); });
      var t; UI.$('#abcx-json').addEventListener('input', function () { clearTimeout(t); t = setTimeout(onJsonChanged, 400); });
      UI.$('#map').addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button[data-use]'); if (!b) return;
        var i = +b.getAttribute('data-use'), sug = (S.matchInfo[i] || {}).suggestion;
        if (!sug) return;
        S.assign.forEach(function (x, j) { if (j !== i && x === sug) S.assign[j] = ''; });
        S.assign[i] = sug; S.matchInfo[i] = { rowId: sug, score: 1, source: 'manual' };
        renderMapping(); renderAlerts(validateJson().concat(validateAgainstScreen()));
      });
      UI.$('#map').addEventListener('change', function (e) {
        var s = e.target; if (!s.matches('select[data-i]')) return;
        var i = +s.getAttribute('data-i');
        var v = s.value;
        // si otra materia ya usaba esa fila, se la quita
        if (v && v !== '__skip') S.assign.forEach(function (x, j) { if (j !== i && x === v) S.assign[j] = ''; });
        S.assign[i] = v;
        S.matchInfo[i] = { rowId: v, score: 1, source: 'manual' };
        renderMapping();
        renderAlerts(validateJson().concat(validateAgainstScreen()));
      });
    },
    saveUi: function () { store.set(K_UI, { col: UI.$('#p').classList.contains('col'), left: UI.$('#p').classList.contains('left'), jq: S.jqEvents }); }
  };

  function onJsonChanged() {
    var v = UI.$('#abcx-json').value;
    store.set(K_JSON, v);
    parseJson(v);
    renderResumen();
    if (S.data && findNotas()) actAnalizar(true);
  }

  function actValidar() {
    parseJson(UI.$('#abcx-json').value);
    renderResumen();
    if (S.data && findNotas()) actAnalizar(true);
    var alerts = validateJson().concat(validateAgainstScreen());
    renderAlerts(alerts);
    var e = alerts.filter(function (a) { return a.nivel === 'error'; }).length;
    log('Validación: ' + e + ' errores, ' + alerts.filter(function (a) { return a.nivel === 'aviso'; }).length + ' avisos.', e ? 'error' : 'ok');
  }

  function renderResumen() {
    var el = UI.$('#resumen');
    if (!S.data) { el.innerHTML = ''; return; }
    var a = S.data.alumno || {}, p = S.data.plan || {};
    el.innerHTML = '<div style="margin:4px 0"><b>' + esc((a.apellido || '¿?') + ', ' + (a.nombre || '¿?')) + '</b> — DNI ' + esc(a.dni || '¿?') +
      ' — ' + esc(a.sexo || '¿?') + ' — nac. ' + esc(fmtFecha(a.fecha_nacimiento) || a.fecha_nacimiento || '¿?') + ' — ' + esc(a.ciudad_nacimiento || '¿?') + ', ' + esc(a.provincia_nacimiento || '¿?') + ' (' + esc(a.nacionalidad || '¿?') + ')<br>' +
      'Plan: ' + esc(p.nombre || '') + (p.codigo_abc ? ' [cód. ' + esc(p.codigo_abc) + ']' : '') + ' — ' + (S.data.materias || []).length + ' materias</div>';
  }

  function renderAlerts(list) {
    var box = UI.$('#alerts');
    if (!list.length) { box.innerHTML = '<div class="ok">✔ Sin problemas detectados.</div>'; return; }
    var order = { error: 0, aviso: 1, ok: 2 };
    list.sort(function (a, b) { return order[a.nivel] - order[b.nivel]; });
    box.innerHTML = list.map(function (a) { return '<div class="' + a.nivel + '">' + (a.nivel === 'error' ? '✖ ' : a.nivel === 'aviso' ? '⚠ ' : '✔ ') + a.msg + '</div>'; }).join('');
  }

  function renderMapping() {
    var box = UI.$('#map');
    if (!S.rows.length || !S.data) { box.innerHTML = S.rows.length ? '<i>' + S.rows.length + ' materias en pantalla. Pegá el JSON.</i>' : ''; return; }
    var opts = function (sel) {
      var h = '<option value="">— sin asociar —</option><option value="__skip"' + (sel === '__skip' ? ' selected' : '') + '>✖ no cargar</option>';
      var byAnio = {};
      S.rows.forEach(function (r) { (byAnio[r.anio] = byAnio[r.anio] || []).push(r); });
      Object.keys(byAnio).forEach(function (an) {
        h += '<optgroup label="' + esc(an) + '° año">';
        byAnio[an].forEach(function (r) { h += '<option value="' + esc(r.id) + '"' + (String(sel) === String(r.id) ? ' selected' : '') + '>' + esc(r.nombre) + (r.yaCargada ? ' (ya cargada)' : '') + '</option>'; });
        h += '</optgroup>';
      });
      return h;
    };
    var h = '<table><tr><th>Año</th><th>Materia planfines</th><th>Nota</th><th>Materia ABC</th><th>%</th></tr>';
    S.data.materias.forEach(function (m, i) {
      var info = S.matchInfo[i] || {}, v = S.assign[i] || '';
      var cls = v === '__skip' ? 's-skip' : !v ? 's-no' : (info.source === 'automatica' && info.score < CFG.umbralSeguro) ? 's-dud' : 's-ok';
      var sg = !v && info.suggestion ? rowById(info.suggestion) : null;
      var pct = v === '__skip' ? '' : !v ? (sg ? '<button class="usar" data-use="' + i + '" title="' + esc((info.motivo || '') ) + '">usar</button>' : '') :
        info.source === 'guardada' ? '💾' : info.source === 'manual' ? '✋' : info.source === 'codigo' ? '#' : Math.round((info.score || 0) * 100);
      h += '<tr class="' + cls + '"><td>' + esc(anioDe(m) || '?') + (m.modulo ? '<br>M' + esc(m.modulo) : '') + '</td><td>' + esc(m.nombre) + '</td><td>' + esc(m.calificacion) + '</td><td><select data-i="' + i + '">' + opts(v) + '</select>' +
        (sg ? '<div class="sug">¿«' + esc(sg.nombre) + '»?' + (info.motivo ? ' <i>(' + esc(info.motivo) + ')</i>' : '') + '</div>' : '') + '</td><td>' + pct + '</td></tr>';
    });
    h += '</table>';
    var usados = {}; S.assign.forEach(function (r) { usados[r] = 1; });
    var sin = S.rows.filter(function (r) { return !usados[r.id]; });
    if (sin.length) h += '<div class="al" style="margin-top:4px">' + sin.map(function (r) { return '<div class="' + (r.yaCargada ? 'aviso' : 'error') + '">ABC sin nota en el JSON: ' + esc(r.nombre) + ' (' + r.anio + '° año)' + (r.yaCargada ? ' — ya tiene ' + esc(r.valorActual) : '') + '</div>'; }).join('') + '</div>';
    h += '<div style="font-size:10px;color:#666;margin-top:2px">💾 guardada · ✋ elegida a mano · # por código · número = % de parecido (amarillo = revisar)</div>';
    box.innerHTML = h;
  }

  function updateScreen() {
    var abm = findAbm(), notas = findNotas();
    var was = S.screen;
    S.screen = { abm: !!abm, notas: !!notas };
    var t = [];
    if (abm) t.push('Administración del alumno');
    if (notas) t.push('Notas del alumno');
    UI.$('#scr').textContent = t.length ? t.join(' + ') : 'ninguna (abrí “Nuevo” o las notas de un alumno)';
    UI.$('#scr-mini').textContent = t.length ? '● ' + t.join(' + ') : '';
    UI.$('#fs-abm').style.opacity = abm ? 1 : 0.45;
    UI.$('#fs-notas').style.opacity = notas ? 1 : 0.45;
    var firstNota = notas ? notas.table.querySelector('[id^="' + CFG.rowPrefixes.nota + '"]') : null;
    var sig = notas ? (firstNota ? firstNota.id : '') + '#' + notas.table.querySelectorAll('[id^="' + CFG.rowPrefixes.nota + '"]').length : '';
    var nuevaTabla = notas && (notas.table !== S.tableEl || sig !== S.tableSig);
    if (notas) { S.tableEl = notas.table; S.tableSig = sig; } else { S.tableEl = null; S.tableSig = ''; }
    if (nuevaTabla) { actAnalizar(true); if (S.rows.length) log('Detecté la pantalla de notas (' + S.rows.length + ' materias).', 'info'); }
    if (!notas && was.notas) { S.rows = []; renderMapping(); }
    if (abm && !was.abm) log('Detecté la ventana "Administración del alumno".', 'info');
  }

  /* -------------------------------------------------------------------- init */
  function init() {
    UI.build();
    Promise.all([store.get(K_MAP), store.get(K_JSON), store.get(K_UI)]).then(function (r) {
      S.saved = r[0] || {};
      if (r[1]) { UI.$('#abcx-json').value = r[1]; parseJson(r[1]); renderResumen(); }
      var ui = r[2] || {};
      if (ui.col) UI.$('#p').classList.add('col');
      if (ui.left) UI.$('#p').classList.add('left');
      if (ui.jq) { S.jqEvents = true; UI.$('#c-jq').checked = true; }
      updateScreen();
    });
    var pending = null;
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) if (UI.host && UI.host.contains(muts[i].target)) return;
      clearTimeout(pending); pending = setTimeout(updateScreen, 300);
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    // respaldo: contenido dentro de iframes no lo ve el observer
    setInterval(function () { if (docs().length > 1) updateScreen(); }, 1500);
    window.__abcx = { S: S, CFG: CFG, actAnalizar: actAnalizar, actCompletar: actCompletar, actAlumno: actAlumno, actDocumento: actDocumento, actBuscar: actBuscar, actValidar: actValidar, saveMappings: saveMappings, updateScreen: updateScreen };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
