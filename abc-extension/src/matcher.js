/* Normalización y asociación de materias planfines -> ABC (v2).
 * Funciones puras: se usan en la extensión y en los tests de Node.
 * v4: año/semestre de ingreso -> equivalencias. v3: 3 planes (FINES 2 Cs. Sociales 723, FINES 2 Gestión 724, DEJAyAM 4878); orientación distingue 723 vs 724. */
(function (root) {
  'use strict';

  var ROMAN = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6' };
  var STOP = { y: 1, e: 1, de: 1, del: 1, la: 1, las: 1, el: 1, los: 1, en: 1, a: 1, o: 1, u: 1, con: 1 };

  // sinónimos por palabra (se aplican antes de quitar palabras vacías)
  var TOKEN_SYN = {
    ed: 'educacion', educ: 'educacion', edu: 'educacion',
    cs: 'ciencias', cias: 'ciencias',
    ddhh: 'derechos humanos', dd: 'derechos',
    tic: 'tecnologia practicas digitales', tics: 'tecnologia practicas digitales',
    ingles: 'lengua adicional', english: 'lengua adicional',
    mate: 'matematica', mat: 'matematica',
    psico: 'psicologia', socio: 'sociologia', filo: 'filosofia', metod: 'metodologia',
    inv: 'investigacion', invest: 'investigacion', prob: 'problematica', fisic: 'fisica'
  };
  // sinónimos de la frase completa (núcleo ya sin palabras vacías ni números)
  var WHOLE_SYN = [
    [['lengua', 'lengua literatura', 'lengua lit', 'literatura', 'practicas lenguaje', 'pdl', 'practicas lenguaje literatura'], 'practicas lenguaje'],
    [['lengua adicional', 'lengua extranjera', 'idioma', 'lengua adicional ingles'], 'lengua adicional'],
    [['informatica', 'computacion', 'tecnologia', 'tecnologia practicas digitales', 'practicas digitales', 'tecnologia digital', 'tecnologias informacion comunicacion'], 'tecnologia practicas digitales'],
    [['educacion fisica', 'gimnasia', 'fisica educacion'], 'educacion fisica'],
    [['arte', 'artistica', 'educacion artistica', 'plastica', 'musica', 'artes'], 'educacion artistica'],
    [['ciudadania', 'ciudadania sociedad cultura'], 'ciudadania sociedad cultura'],
    [['sociales', 'ciencias sociales'], 'ciencias sociales']
  ];
  var WHOLE = {};
  WHOLE_SYN.forEach(function (g) { g[0].forEach(function (k) { WHOLE[k] = g[1]; }); });

  function stripAccents(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  /** minúsculas, sin tildes ni puntuación, I..VI -> 1..6, espacios colapsados */
  function normalize(s) {
    if (s === null || s === undefined) return '';
    var t = stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!t) return '';
    return t.split(/\s+/).map(function (w) { return ROMAN[w] || w; }).join(' ');
  }

  /** forma "núcleo" (v1): sin palabras vacías ni números sueltos */
  function core(s) {
    return normalize(s).split(' ').filter(function (w) { return w && !STOP[w] && !/^\d+$/.test(w); }).join(' ');
  }

  /**
   * Descompone un nombre de materia:
   *  "M3 - MATEMÁTICA 3" -> {modulo:3, num:3, base:'matematica'}
   *  "Matemática M3" / "M3 Matemática" / "Módulo 3 Matemática" -> {modulo:3, num:null}
   *  "Matematica III" -> {num:3}
   */
  function parseMateria(name) {
    var toks = normalize(name).split(' ').filter(Boolean);
    var modulo = null, num = null, out = [];
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i], m = /^m(\d)$/.exec(w);
      if (m) { modulo = +m[1]; continue; }
      if (w === 'm' && /^\d$/.test(toks[i + 1] || '')) { modulo = +toks[++i]; continue; }
      if ((w === 'modulo' || w === 'mod') && /^\d$/.test(toks[i + 1] || '')) { modulo = +toks[++i]; continue; }
      out.push(w);
    }
    // número final significativo (si quedan números al final)
    if (out.length > 1 && /^\d+$/.test(out[out.length - 1])) num = +out.pop();
    var expanded = [];
    out.forEach(function (w) { (TOKEN_SYN[w] || w).split(' ').forEach(function (x) { expanded.push(x); }); });
    var base = expanded.filter(function (w) { return !STOP[w] && !/^\d+$/.test(w); }).join(' ');
    if (WHOLE[base]) base = WHOLE[base];
    return { modulo: modulo, num: num, base: base, norm: normalize(name) };
  }

  function bigrams(s) { s = s.replace(/ /g, ''); var o = []; for (var i = 0; i < s.length - 1; i++) o.push(s.substr(i, 2)); return o; }
  function dice(a, b) {
    if (a === b) return a ? 1 : 0;
    var A = bigrams(a), B = bigrams(b);
    if (!A.length || !B.length) return 0;
    var map = {}; A.forEach(function (g) { map[g] = (map[g] || 0) + 1; });
    var inter = 0; B.forEach(function (g) { if (map[g] > 0) { inter++; map[g]--; } });
    return (2 * inter) / (A.length + B.length);
  }
  function levenshtein(a, b) {
    var m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    var prev = new Array(n + 1), cur = new Array(n + 1), i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }
  function levRatio(a, b) { var L = Math.max(a.length, b.length); return L ? 1 - levenshtein(a, b) / L : 0; }
  function tokenContainment(a, b) {
    var ta = a.split(' ').filter(Boolean), tb = b.split(' ').filter(Boolean);
    if (!ta.length || !tb.length) return 0;
    var small = ta.length <= tb.length ? ta : tb, big = ta.length <= tb.length ? tb : ta;
    var hit = small.filter(function (w) {
      return big.some(function (b) { return b === w || (w.length >= 3 && b.length >= 3 && (b.indexOf(w) === 0 || w.indexOf(b) === 0)); });
    }).length;  // "lit" cuenta como "literatura"
    return hit / small.length;
  }
  function textSim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    return Math.max(dice(a, b), levRatio(a, b), tokenContainment(a, b) === 1 ? 0.85 : 0);
  }

  /** similitud 0..1 entre dos nombres (sólo texto, sin reglas de número) */
  function similarity(a, b) {
    var na = normalize(a), nb = normalize(b);
    if (!na || !nb) return 0;
    if (na === nb) return 1;
    var pa = parseMateria(a), pb = parseMateria(b);
    if (pa.base && pa.base === pb.base) return 0.97;
    return Math.max(textSim(na, nb), textSim(pa.base, pb.base) * 0.97);
  }

  function anioDeModulo(mod) { return mod ? Math.ceil(mod / 2) : null; }

  /** ¿son compatibles año / módulo / número? Devuelve null si sí, o el motivo si no */
  function inconsistencia(j, r) {
    if (j.anio && r.anio && String(j.anio) !== String(r.anio)) return 'otro año';
    if (j.modulo && r.modulo && j.modulo !== r.modulo) return 'otro módulo (M' + j.modulo + ' ≠ M' + r.modulo + ')';
    if (r.modulo) { // plan con módulos (DEJAyAM): los números importan
      if (j.num && r.num && j.num !== r.num) return 'otro número (' + j.num + ' ≠ ' + r.num + ')';
      if (j.num && !r.num && !j.modulo && j.num !== r.modulo) return 'el número ' + j.num + ' no corresponde al módulo M' + r.modulo;
    }
    // romanos / números que son parte del nombre en el ABC (ECONOMÍA APLICADA I vs II vs ECONOMÍA)
    if (!r.modulo) {
      if (r.num && j.num && j.num !== r.num) return 'otro número (' + j.num + ' ≠ ' + r.num + ')';
      if (r.num && !j.num) return 'falta el número (' + r.num + ') en el nombre';
      // "Economía Aplicada II" no puede caer en "ECONOMÍA": el JSON trae un número y el nombre es más largo
      if (j.num && !r.num && j.base && r.base && j.base !== r.base) return 'el número / romano no corresponde ("' + j.base + '" vs "' + r.base + '")';
    }
    return null;
  }

  // ------------------------------------------------------------------ planes
  /** nombre del plan sin el sufijo de resolución */
  /** Los 3 planes con los que trabaja planfines / esta extensión. El resto (DM, 014, 02 DEJAyAM, etc.) no está soportado. */
  var PLANES_SOPORTADOS = {
    '723': { clave: 'fines2-cs', nombreCorto: 'BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES' },
    '724': { clave: 'fines2-gestion', nombreCorto: 'BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN' },
    '4878': { clave: 'dejayam-cs', nombreCorto: '01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES' }
  };

  function planSinRes(s) {
    var n = normalize(s);
    var m = /\b(res|resol|resolucion)\b/.exec(n);
    return (m ? n.slice(0, m.index) : n).trim();
  }
  function planKey(plan) {
    if (!plan) return 'sin-plan';
    if (plan.codigo_abc !== undefined && plan.codigo_abc !== null && String(plan.codigo_abc).trim() !== '') return 'cod:' + String(plan.codigo_abc).trim();
    var id = identifyPlan(plan);
    if (id && id.soportado) return 'cod:' + id.codigo;
    return 'plan:' + planSinRes(plan.nombre || '');
  }

  /**
   * Identifica si el plan del JSON es uno de los 3 soportados.
   * FINES 2 (723 vs 724) se distingue SÓLO por la orientación (Ciencias Sociales vs Gestión y Administración),
   * nunca por el prefijo "BACHILLER (FINES 2)" solo.
   * Devuelve {soportado, codigo, clave, metodo, motivo, ambiguo}.
   */
  function identifyPlan(plan) {
    plan = plan || {};
    var cod = plan.codigo_abc === undefined || plan.codigo_abc === null ? '' : String(plan.codigo_abc).trim();
    var n = planSinRes(plan.nombre || '');
    if (cod) {
      if (PLANES_SOPORTADOS[cod]) return { soportado: true, codigo: cod, clave: PLANES_SOPORTADOS[cod].clave, metodo: 'codigo' };
      return { soportado: false, codigo: cod, metodo: 'codigo', motivo: 'plan no soportado' };
    }
    if (!n) return { soportado: false, motivo: 'plan no soportado: falta plan.nombre o plan.codigo_abc' };

    var dejayam = /\bdejayam\b/.test(n);
    var fines = /\bfines\s*2\b/.test(n);
    var naturales = /\bnaturales\b/.test(n);
    var gestion = /\bgestion\b/.test(n) && /\badministracion\b/.test(n);
    var cs = /\bciencias\s+sociales\b/.test(n);

    if (dejayam) {
      if (naturales) return { soportado: false, metodo: 'nombre', motivo: 'plan no soportado' };
      if (cs || /\bbachiller en ciencias sociales\b/.test(n) || /\b01\b/.test(n))
        return { soportado: true, codigo: '4878', clave: 'dejayam-cs', metodo: 'nombre' };
      return { soportado: false, metodo: 'nombre', motivo: 'plan no soportado' };
    }
    if (fines) {
      if (gestion && cs) return { soportado: false, ambiguo: true, metodo: 'nombre', motivo: 'el nombre del plan menciona a la vez Ciencias Sociales y Gestión y Administración. Indicá plan.codigo_abc (723 o 724).' };
      if (gestion) return { soportado: true, codigo: '724', clave: 'fines2-gestion', metodo: 'nombre' };
      if (cs) return { soportado: true, codigo: '723', clave: 'fines2-cs', metodo: 'nombre' };
      return { soportado: false, ambiguo: true, metodo: 'nombre', motivo: 'no se puede distinguir el plan FINES 2: falta la orientación (Ciencias Sociales o Gestión y Administración). Agregá plan.codigo_abc (723 o 724).' };
    }
    return { soportado: false, metodo: 'nombre', motivo: 'plan no soportado' };
  }

  /**
   * Elige el plan entre opciones [{value,text}] SOLO si es uno de los 3 soportados.
   * 1) codigo_abc (si es 723, 724 o 4878); 2) identificación por orientación / DEJAyAM.
   * Nunca elige por el prefijo "BACHILLER (FINES 2)" solo.
   * Devuelve {index, metodo, score, motivo, ambiguo} o {index:-1, metodo:'no-soportado'|'sin-orientacion', motivo}.
   */
  function matchPlan(plan, options) {
    var id = identifyPlan(plan);
    if (!id || !id.soportado) {
      return { index: -1, metodo: id && id.ambiguo ? 'sin-orientacion' : 'no-soportado', score: 0, motivo: (id && id.motivo) || 'plan no soportado' };
    }
    var i;
    for (i = 0; i < options.length; i++) {
      if (String(options[i].value).trim() === String(id.codigo)) return { index: i, metodo: id.metodo, score: 1, codigo: id.codigo };
    }
    // el código identificado no está en la lista: último recurso, comparar orientación con el texto de cada opción
    for (i = 0; i < options.length; i++) {
      if (!String(options[i].value).trim()) continue;
      var oid = identifyPlan({ nombre: options[i].text });
      if (oid && oid.soportado && oid.codigo === id.codigo) return { index: i, metodo: 'nombre', score: 0.95, codigo: id.codigo };
    }
    return { index: -1, metodo: 'ausente', score: 0, motivo: 'el plan ' + id.codigo + ' no está en la lista del ABC', codigo: id.codigo };
  }

    /** claves de chrome.storage para una materia de planfines */
  function mappingKeys(pKey, m) {
    var keys = [];
    if (m.id_planfines !== undefined && m.id_planfines !== null && String(m.id_planfines) !== '') keys.push(pKey + '|pf:' + String(m.id_planfines));
    var p = parseMateria(m.nombre);
    var mod = m.modulo ? +m.modulo : p.modulo;
    var anio = m.anio || anioDeModulo(mod) || '?';
    keys.push(pKey + '|' + anio + '|' + normalize(m.nombre) + (mod ? '|m' + mod : ''));
    return keys;
  }

  function jsonInfo(m) {
    var p = parseMateria(m.nombre);
    var mod = (m.modulo !== undefined && m.modulo !== null && m.modulo !== '') ? +m.modulo : p.modulo;
    return { modulo: mod || null, num: p.num, base: p.base, norm: p.norm, anio: m.anio ? +m.anio : anioDeModulo(mod) };
  }
  function rowInfo(r) {
    var p = parseMateria(r.nombre);
    return { modulo: p.modulo, num: p.num, base: p.base, norm: p.norm, anio: r.anio ? +r.anio : anioDeModulo(p.modulo) };
  }

  /**
   * Asocia materias del JSON con filas de la tabla del ABC.
   * rows: [{id, anio, nombre}]; saved: { clave: {abcId, abcNombre, anio} | {skip:true} }
   * Devuelve [{rowId|null, score, source, suggestion, suggestionScore, motivo}].
   * source: 'codigo' | 'guardada' | 'automatica' | 'no-cargar' | 'ninguna'
   * Regla: nunca se asocia sola una materia con año/módulo/número distinto (queda como sugerencia "dudosa").
   */
  function matchMaterias(jsonMats, rows, saved, pKey, threshold) {
    threshold = threshold === undefined ? 0.6 : threshold;
    saved = saved || {};
    var res = jsonMats.map(function () { return { rowId: null, score: 0, source: 'ninguna', suggestion: null, suggestionScore: 0, motivo: null }; });
    var used = {};
    var RI = {}; rows.forEach(function (r) { RI[r.id] = rowInfo(r); });
    function rowById(id) { for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(id)) return rows[i]; return null; }

    jsonMats.forEach(function (m, i) {
      if (m.codigo_abc === undefined || m.codigo_abc === null || m.codigo_abc === '') return;
      var r = rowById(m.codigo_abc);
      if (r && !used[r.id]) { used[r.id] = 1; res[i] = { rowId: r.id, score: 1, source: 'codigo' }; }
    });
    jsonMats.forEach(function (m, i) {
      if (res[i].rowId) return;
      var keys = mappingKeys(pKey, m), v = null;
      for (var k = 0; k < keys.length && !v; k++) v = saved[keys[k]] || null;
      if (!v) return;
      if (v.skip) { res[i] = { rowId: null, score: 0, source: 'no-cargar' }; return; }
      var r = rowById(v.abcId);
      if (!r || used[r.id] || (v.abcNombre && normalize(r.nombre) !== v.abcNombre)) {
        r = null;
        for (var j = 0; j < rows.length; j++) if (!used[rows[j].id] && String(rows[j].anio) === String(v.anio) && normalize(rows[j].nombre) === v.abcNombre) { r = rows[j]; break; }
      }
      if (r) { used[r.id] = 1; res[i] = { rowId: r.id, score: 1, source: 'guardada' }; }
    });

    var pairs = [];
    jsonMats.forEach(function (m, i) {
      if (res[i].rowId || res[i].source === 'no-cargar') return;
      var J = jsonInfo(m), cands = [];
      var bestBad = null;
      rows.forEach(function (r) {
        var R = RI[r.id];
        var s = J.norm === R.norm ? 1 : (J.base && J.base === R.base ? 1 : Math.max(textSim(J.base, R.base), textSim(J.norm, R.norm) * 0.95));
        var why = inconsistencia(J, R);
        if (why) {
          // sugerencia "dudosa": se prefiere la que sólo difiere en el número, luego en el módulo, al final en el año
          var pen = /^otro año/.test(why) ? 0.5 : /módulo/.test(why) ? 0.2 : 0.1, sp = s - pen;
          if (s >= threshold && (!bestBad || sp > bestBad.sp)) bestBad = { r: r, s: s, sp: sp, why: why };
          return;
        }
        cands.push({ r: r, s: s });
      });
      cands.sort(function (a, b) { return b.s - a.s; });
      var top = cands[0];
      if (top && top.s >= threshold) {
        var second = cands[1];
        // si hay otra fila con puntaje parecido (mismo nombre en otro año, o sin módulo/número), no asociar sola
        if (second && second.s >= threshold && second.s >= top.s - 0.03 && String(top.r.id) !== String(second.r.id)) {
          res[i].suggestion = top.r.id; res[i].suggestionScore = top.s;
          res[i].motivo = 'ambigua: también podría ser "' + second.r.nombre + '" (' + (second.r.anio ? second.r.anio + '° año' : '') + '; falta año, módulo o número)';
          return;
        }
        cands.forEach(function (c) { if (c.s >= threshold) pairs.push({ i: i, r: c.r, s: c.s }); });
        res[i].suggestion = top.r.id; res[i].suggestionScore = top.s;
      } else if (bestBad) {
        res[i].suggestion = bestBad.r.id; res[i].suggestionScore = bestBad.s; res[i].motivo = 'dudosa: ' + bestBad.why;
      } else if (top) {
        res[i].suggestion = top.r.id; res[i].suggestionScore = top.s; res[i].motivo = 'poco parecido';
      }
    });
    pairs.sort(function (a, b) { return b.s - a.s; });
    pairs.forEach(function (p) {
      if (p.s < threshold || res[p.i].rowId || used[p.r.id]) return;
      used[p.r.id] = 1;
      res[p.i] = { rowId: p.r.id, score: p.s, source: 'automatica', suggestion: p.r.id, suggestionScore: p.s, motivo: null };
    });
    return res;
  }


  // ------------------------------------------------------------------ v4: año/semestre de ingreso -> equivalencias
  function enteroONull(v) {
    if (v === null || v === undefined || String(v).trim() === '') return { v: null, invalido: false };
    var t = String(v).trim().replace(',', '.');
    if (!/^\d+(\.0+)?$/.test(t)) return { v: null, invalido: true };
    return { v: parseInt(t, 10), invalido: false };
  }
  /**
   * Lee año y semestre de ingreso: alumno.anio_ingreso / alumno.semestre_ingreso (o en la raíz).
   * Semestre omitido/null con año presente -> 1.
   * Devuelve {anio: 1|2|3|null, semestre: 1|2, semestreDado, origen, invalidoAnio, invalidoSem}.
   */
  function boolDe(v) {
    if (v === true || v === 1) return true;
    if (v === false || v === 0 || v === null || v === undefined) return false;
    var t = String(v).trim().toLowerCase();
    return t === 'true' || t === '1' || t === 'si' || t === 'sí' || t === 's';
  }
  /** v5: planificación de ingreso (alumno.planificacion_ingreso o en la raíz). null si no viene. */
  function readPlanificacion(data) {
    data = data || {};
    var al = data.alumno || {};
    var p = (al.planificacion_ingreso !== undefined && al.planificacion_ingreso !== null) ? al.planificacion_ingreso : data.planificacion_ingreso;
    if (p === undefined || p === null || p === '') return null;
    if (typeof p !== 'object' || Array.isArray(p)) return { invalido: true, raw: p };
    var m = enteroONull(p.modulo), a = enteroONull(p.anio), s = enteroONull(p.semestre);
    var out = { id: isBlankV(p.id) ? null : String(p.id), nombre: isBlankV(p.nombre) ? null : String(p.nombre),
      inicial: boolDe(p.inicial), modulo: null, anio: null, semestre: null,
      invalidoModulo: m.invalido || (m.v !== null && !(m.v >= 1 && m.v <= 6)),
      invalidoAnio: a.invalido || (a.v !== null && !(a.v >= 1 && a.v <= 3)),
      invalidoSem: s.invalido || (s.v !== null && !(s.v >= 1 && s.v <= 2)), rawModulo: p.modulo };
    if (!out.invalidoModulo && m.v !== null) out.modulo = m.v;
    if (!out.invalidoAnio && a.v !== null) out.anio = a.v;
    if (!out.invalidoSem && s.v !== null) out.semestre = s.v;
    if (out.modulo) {   // completar año/semestre desde el módulo si faltan
      if (!out.anio) out.anio = Math.ceil(out.modulo / 2);
      if (!out.semestre) out.semestre = out.modulo % 2 === 1 ? 1 : 2;
    }
    return out;
  }

  function readIngreso(data) {
    data = data || {};
    var al = data.alumno || {};
    var ra = !isBlankV(al.anio_ingreso) ? al.anio_ingreso : data.anio_ingreso;
    var rs = !isBlankV(al.semestre_ingreso) ? al.semestre_ingreso : data.semestre_ingreso;
    var a = enteroONull(ra), s = enteroONull(rs);
    var out = { anio: null, semestre: 1, semestreDado: s.v !== null, origen: al.origen_anio_ingreso || data.origen_anio_ingreso || null,
      invalidoAnio: a.invalido || (a.v !== null && !(a.v >= 1 && a.v <= 3)), invalidoSem: s.invalido || (s.v !== null && !(s.v >= 1 && s.v <= 2)),
      rawAnio: ra, rawSem: rs, plan: null, inicial: false, modulo: null, fuente: null };
    if (!out.invalidoAnio && a.v !== null) { out.anio = a.v; out.fuente = 'anio_ingreso'; }
    if (!out.invalidoSem && s.v !== null) out.semestre = s.v;
    // v5: planificación de ingreso
    var pl = readPlanificacion(data);
    if (pl && !pl.invalido) {
      out.plan = pl;
      out.inicial = pl.inicial;
      if (pl.inicial) { out.anio = null; out.modulo = null; out.fuente = 'planificacion'; return out; }
      if (pl.modulo) out.modulo = pl.modulo;
      if (!out.anio && pl.anio) {   // derivar año/semestre de la planificación si falta anio_ingreso
        out.anio = pl.anio; out.fuente = 'planificacion';
        if (s.v === null && pl.semestre) out.semestre = pl.semestre;
      }
      if (out.modulo && !out.anio) { out.anio = Math.ceil(out.modulo / 2); out.semestre = out.modulo % 2 === 1 ? 1 : 2; out.fuente = 'planificacion'; }
    } else if (pl && pl.invalido) out.planInvalida = true;
    return out;
  }
  function isBlankV(v) { return v === undefined || v === null || String(v).trim() === ''; }

  /** módulo de una fila del ABC ("M3 - MATEMÁTICA 3" -> 3) o null si no tiene prefijo */
  function moduloDeFila(nombre) { return parseMateria(nombre).modulo; }

  /** primer cuatrimestre del año: M1 (1°), M3 (2°), M5 (3°) */
  function esModuloPrimerSemestre(mod) { return mod === 1 || mod === 3 || mod === 5; }

  /**
   * ¿La fila es anterior al ingreso?
   * rows con {anio, nombre}. ingreso {anio, semestre}. conModulos: si la tabla tiene módulos (DEJAyAM).
   */
  function esFilaPreviaAlIngreso(row, ingreso, conModulos) {
    if (!ingreso || ingreso.inicial) return false;
    // v5: con módulo de la planificación (DEJAyAM), anteriores = módulo de la fila < módulo de ingreso
    if (ingreso.modulo && conModulos) {
      var mf = row.modulo !== undefined && row.modulo !== null ? row.modulo : moduloDeFila(row.nombre);
      if (mf) return mf < ingreso.modulo;
    }
    if (!(ingreso.anio >= 1 && ingreso.anio <= 3)) return false;
    var an = +row.anio;
    if (!an) return false;
    if (an < ingreso.anio) return true;
    if (ingreso.semestre === 2 && an === ingreso.anio && conModulos) {
      var mod = row.modulo !== undefined && row.modulo !== null ? row.modulo : moduloDeFila(row.nombre);
      return esModuloPrimerSemestre(mod);
    }
    return false;
  }

  /**
   * Filas elegibles para auto-equivalencia.
   * matched: objeto {rowId: 1} de filas asociadas a materias del JSON (ganan siempre).
   * Devuelve {ids, conModulos, avisoFinesSemestre}.
   */
  function filasEquivalencia(rows, matched, ingreso) {
    matched = matched || {};
    var conModulos = rows.some(function (r) { return moduloDeFila(r.nombre) !== null; });
    var ids = [];
    rows.forEach(function (r) {
      if (matched[r.id] || matched[String(r.id)]) return;
      if (esFilaPreviaAlIngreso(r, ingreso, conModulos)) ids.push(r.id);
    });
    var aviso = !!(ingreso && !ingreso.inicial && ingreso.anio >= 1 && ingreso.semestre === 2 && !conModulos && rows.length);
    return { ids: ids, conModulos: conModulos, avisoFinesSemestre: aviso };
  }

  /** texto del alcance: "1° y 2° año", "1° año y M3", "M1" */
  function alcanceEquivalencias(ingreso, conModulos) {
    if (!ingreso || ingreso.inicial) return 'ninguna';
    if (ingreso.modulo && conModulos) {
      if (ingreso.modulo <= 1) return 'ninguna';
      return ingreso.modulo === 2 ? 'M1' : 'M1–M' + (ingreso.modulo - 1);
    }
    if (!(ingreso.anio >= 1 && ingreso.anio <= 3)) return 'ninguna';
    var prev = [];
    for (var a = 1; a < ingreso.anio; a++) prev.push(a + '° año');
    var txt = prev.length > 1 ? prev.slice(0, -1).join(', ') + ' y ' + prev[prev.length - 1] : (prev[0] || '');
    if (ingreso.semestre === 2 && conModulos) {
      var m = 'M' + (2 * ingreso.anio - 1);
      txt = txt ? txt + ' y ' + m : m;
    }
    return txt || 'ninguna';
  }

  var api = {
    normalize: normalize, core: core, stripAccents: stripAccents, dice: dice, levenshtein: levenshtein,
    similarity: similarity, parseMateria: parseMateria, inconsistencia: inconsistencia, anioDeModulo: anioDeModulo,
    planKey: planKey, planSinRes: planSinRes, identifyPlan: identifyPlan, matchPlan: matchPlan, PLANES_SOPORTADOS: PLANES_SOPORTADOS, mappingKeys: mappingKeys, matchMaterias: matchMaterias,
    readIngreso: readIngreso, readPlanificacion: readPlanificacion, moduloDeFila: moduloDeFila, esModuloPrimerSemestre: esModuloPrimerSemestre,
    esFilaPreviaAlIngreso: esFilaPreviaAlIngreso, filasEquivalencia: filasEquivalencia, alcanceEquivalencias: alcanceEquivalencias
  };
  root.ABCX_MATCH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
