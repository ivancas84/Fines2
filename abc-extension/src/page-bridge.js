/* Corre en el "mundo" de la página (world: MAIN) para poder usar el jQuery del sitio.
 * Sólo dispara eventos / setDate del datepicker sobre campos que la extensión ya completó.
 * Nunca hace clic ni envía formularios. */
(function () {
  'use strict';
  if (window.__abcxBridge) return;
  window.__abcxBridge = true;
  document.addEventListener('abcx-bridge', function (ev) {
    var d;
    try { d = JSON.parse(ev.detail); } catch (e) { return; }
    var doc = ev.target && ev.target.nodeType === 9 ? ev.target : document;
    var el = doc.getElementById(d.id);
    var $ = window.jQuery;
    if (!el || !$) return;
    try {
      if (d.action === 'datepicker' && $.fn && $.fn.datepicker && $(el).hasClass('hasDatepicker')) {
        $(el).datepicker('setDate', d.value);
      }
      (d.events || ['change']).forEach(function (e) { $(el).trigger(e); });
    } catch (e) { /* silencioso */ }
  }, true);
})();
