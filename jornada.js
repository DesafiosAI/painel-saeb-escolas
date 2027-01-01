// Comparações só entre escolas da mesma jornada: PEI com PEI, tempo parcial com tempo parcial.
window.JORNADA = (function () {
  'use strict';
  // Escolas do Programa Ensino Integral e carga horária (Seduc-SP, Transparência Educação, 29/12/2026)
  var PEI = {"35901748":7,"35004698":9,"35010626":9,"35040997":7,"35004935":9,"35035634":9,"35005095":7,"35039299":9,"35044374":9,"35043771":9,"35005174":9,"35046334":9,"35037459":7,"35904338":9,"35005113":7,"35907637":9,"35038209":9,"35004686":9,"35005228":9,"35038210":9,"35038234":7,"35910338":7};
  // Hoje também são PEI (Transparência Educação, 31/12/2026), mas tinham jornada parcial em 2025: ganham o selo e seguem comparadas com as de tempo parcial
  var HOJE = {"35044027":9,"35038180":9,"35005058":9,"35041014":9,"35004753":9,"35005125":9,"35044362":9,"35039287":7,"35269384":7,"35004736":7,"35036286":7,"35004613":7,"35004947":7};
  var J = { PEI: PEI, HOJE: HOJE, atual: 'parc', muda: null, MIN: 3 };
  J.de = function (cod) { return PEI[cod] ? 'pei' : 'parc'; };
  J.nome = function (j) { return j === 'pei' ? 'PEI' : 'de tempo parcial'; };
  J.filtra = function (rs, j) { return rs.filter(function (r) { return J.de(r.cod) === j; }); };
  // escolas comparáveis a r: mesma jornada e mesmo Inse; se houver menos de três, mesma jornada com qualquer Inse
  J.comparaveis = function (rs, r) {
    var m = J.filtra(rs, J.de(r.cod)).filter(function (x) { return x.cod !== r.cod; }), i = m.filter(function (x) { return x.inse === r.inse; });
    var n = J.nome(J.de(r.cod));
    if (i.length >= J.MIN) return { v: i, inse: true, txt: 'outras ' + i.length + ' escolas ' + n + ' da URE com Inse nível ' + r.inse };
    if (m.length >= J.MIN) return { v: m, inse: false, txt: 'outras ' + m.length + ' escolas ' + n + ' da URE, de qualquer nível de Inse (com Inse ' + r.inse + (i.length ? ' há só ' + i.length : ' não há outra') + ')' };
    return null;
  };
  // botões da visão geral e das prioridades
  J.barras = function (rs) {
    var c = { pei: J.filtra(rs, 'pei').length, parc: J.filtra(rs, 'parc').length };
    document.querySelectorAll('.bar-jor button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.j === J.atual); b.querySelector('b').textContent = c[b.dataset.j];
    });
  };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.bar-jor button'); if (!b) return;
    J.atual = b.dataset.j; if (J.muda) J.muda();
  });
  return J;
})();
