// Aba SARESP da página de cada escola. Mesmas regras do painel SARESP por escola.
(function () {
  'use strict';
  var D = window.SARESP;
  // Cortes do Adequado e início do nível 1 (grupos de 25 pontos)
  var CORTE = { '2EF': { LP: 125, MT: 175 }, '5EF': { LP: 200, MT: 225 }, '9EF': { LP: 275, MT: 300 } };
  var BASE = { '2EF': 100, '5EF': 125, '9EF': 200 };
  // Classificação do SARESP (Seduc-SP), na mesma escala do Saeb: início do Básico, do Adequado e do Avançado
  var NIV = { '5EF': { LP: [150, 200, 250], MT: [175, 225, 275] }, '9EF': { LP: [200, 275, 325], MT: [225, 300, 350] }, '2EF': { LP: [100, 125, 175], MT: [125, 175, 200] } };
  var GRUPOS = [['ab', 'Abaixo do Básico'], ['bas', 'Básico'], ['front', 'Básico na zona de fronteira'], ['adeq', 'Adequado'], ['av', 'Avançado']];
  var ETAPA = { '5EF': '5º ano do Ensino Fundamental', '9EF': '9º ano do Ensino Fundamental', '2EF': '2º ano do Ensino Fundamental' };
  var ETAPA_C = { '5EF': '5º ano', '9EF': '9º ano', '2EF': '2º ano' };
  var COMP = { LP: 'Língua Portuguesa', MT: 'Matemática' };
  var ANOS = [2024, 2025];

  var rows = D.linhas.map(function (a) {
    return { ano: a[0], cod: a[1], etapa: a[2], comp: a[3], media: a[4], adeq: a[5], front: a[6], nFront: a[7], mat: a[8], pres: a[9], part: a[10], inse: a[11], simil: a[12], dMedia: a[13], dAdeq: a[14], niveis: a[15], nivSim: a[16] };
  });
  var nome = {};
  D.escolas.forEach(function (e) { nome[e[0]] = e[1]; });
  var state = { etapa: '5EF', comp: 'LP', ano: 2025, sort: 'adeq', dir: -1, escola: null, view: 'geral', psort: 'nFront', pdir: -1, share: 50 };

  // ---------- utilidades ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function f1(x) { return x == null ? '–' : x.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function f0(x) { return x == null ? '–' : Math.round(x).toLocaleString('pt-BR'); }
  function pct(x) { return x == null ? '–' : f1(x) + '%'; }
  function delta(x, unid, casas) {
    if (x == null) return '<span class="muted">–</span>';
    var v = Math.abs(x).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    if (Math.abs(x) < 0.05) return '<span class="delta muted">= 0' + unid + '</span>';
    return x > 0 ? '<span class="delta up">▲ +' + v + unid + '</span>' : '<span class="delta down">▼ −' + v + unid + '</span>';
  }
  function sel(etapa, comp, ano) { return rows.filter(function (r) { return r.etapa === etapa && r.comp === comp && r.ano === ano; }); }
  function agrega(rs) {
    var w = 0, a = 0, f = 0, n = 0, m = 0, mat = 0, g = [0, 0, 0, 0, 0];
    rs.forEach(function (r) { G(r).forEach(function (v, i) { g[i] += v * r.pres; }); w += r.pres; a += r.adeq * r.pres; f += r.front * r.pres; n += r.nFront; m += r.media * r.pres; mat += r.mat; });
    if (!w) return null;
    return { escolas: rs.length, g: g.map(function (v) { return v / w; }), adeq: a / w, front: f / w, nFront: n, media: m / w, pres: w, mat: mat, part: 100 * w / mat };
  }
  function faixa(etapa, k, total) {
    var b = BASE[etapa];
    if (k === 0) return 'menos de ' + b + ' pontos';
    if (k === total - 1) return (b + 25 * (k - 1)) + ' pontos ou mais';
    return 'de ' + (b + 25 * (k - 1)) + ' a menos de ' + (b + 25 * k) + ' pontos';
  }
  function kCorte(etapa, comp) { return (CORTE[etapa][comp] - BASE[etapa]) / 25 + 1; } // primeiro nível adequado
  function kDe(etapa, pontos) { return (pontos - BASE[etapa]) / 25 + 1; } // nível que começa nesse ponto da escala
  function classe(etapa, comp, k) { // 0 Abaixo do Básico, 1 Básico, 2 Básico na fronteira, 3 Adequado, 4 Avançado
    var n = NIV[etapa][comp], kb = kDe(etapa, n[0]), ka = kDe(etapa, n[1]), kv = kDe(etapa, n[2]);
    return k >= kv ? 4 : k >= ka ? 3 : k === ka - 1 ? 2 : k >= kb ? 1 : 0;
  }
  function grupos(niveis, etapa, comp) { var g = [0, 0, 0, 0, 0]; niveis.forEach(function (v, k) { g[classe(etapa, comp, k)] += v || 0; }); return g; }
  function G(r) { return r.g || (r.g = grupos(r.niveis, r.etapa, r.comp)); }

  // ---------- dica flutuante ----------
  var tip = $('tip'), wrap = $('wrap');
  function showTip(html, ev) {
    tip.innerHTML = html; tip.hidden = false;
    var wr = wrap.getBoundingClientRect();
    var x = ev.clientX - wr.left + 12, y = ev.clientY - wr.top + 14;
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    if (x + tw > wr.width - 8) x = Math.max(8, ev.clientX - wr.left - tw - 12);
    if (ev.clientY + th + 20 > window.innerHeight) y = ev.clientY - wr.top - th - 12;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { tip.hidden = true; }
  function bindTips(root) {
    root.querySelectorAll('[data-tip]').forEach(function (el) {
      el.addEventListener('pointerenter', function (ev) { showTip(el.getAttribute('data-tip'), ev); });
      el.addEventListener('pointermove', function (ev) { showTip(el.getAttribute('data-tip'), ev); });
      el.addEventListener('pointerleave', hideTip);
      el.addEventListener('click', function (ev) { showTip(el.getAttribute('data-tip'), ev); ev.stopPropagation(); });
    });
  }
  document.addEventListener('click', hideTip);

  // ---------- barra empilhada: Abaixo do Básico | Básico | fronteira | Adequado | Avançado ----------
  function stack(g, rotulo, thin, nFront) {
    var t = '<b>' + esc(rotulo) + '</b>', al = rotulo;
    GRUPOS.forEach(function (s, i) { t += '<br>' + s[1] + ': ' + pct(g[i]); al += ', ' + s[1] + ' ' + pct(g[i]); });
    t += '<br>Adequado e Avançado: ' + pct(g[3] + g[4]);
    if (nFront != null) t += '<br>Alunos na zona de fronteira: ' + f0(nFront);
    var h = '<div class="stack' + (thin ? ' thin' : '') + '" role="img" aria-label="' + esc(al) + '" data-tip="' + esc(t) + '">';
    GRUPOS.forEach(function (s, i) {
      if (g[i] <= 0) return;
      h += '<span class="k-' + s[0] + '" style="flex:' + g[i] + ' 0 0">' + (!thin && g[i] >= 14 ? f0(g[i]) + '%' : '') + '</span>';
    });
    return h + '</div>';
  }

  // ---------- VISÃO GERAL ----------
  function anoAnterior(ano) { var i = ANOS.indexOf(ano); return i > 0 ? ANOS[i - 1] : null; }

  function renderGeral() {
    var rs = sel(state.etapa, state.comp, state.ano), ag = agrega(rs);
    var ant = anoAnterior(state.ano), agAnt = ant ? agrega(sel(state.etapa, state.comp, ant)) : null;
    var corte = CORTE[state.etapa][state.comp];
    document.querySelectorAll('#seg-etapa button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === state.etapa); });
    document.querySelectorAll('#seg-comp button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === state.comp); });
    $('sel-ano').value = state.ano;

    if (!ag) {
      $('g-frase').textContent = 'Nenhuma escola da URE teve resultado divulgado nesta etapa em ' + state.ano + '.';
      $('g-tiles').innerHTML = ''; 
    } else {
      $('g-frase').innerHTML = 'Em ' + state.ano + ', <b>' + pct(ag.adeq) + '</b> dos estudantes de ' + ETAPA_C[state.etapa] + ' avaliados em ' + COMP[state.comp] +
        ' estavam nos níveis Adequado ou Avançado (' + corte + ' pontos ou mais), e <b>' + pct(ag.front) + '</b> ficaram na zona de fronteira do Básico, entre ' + (corte - 25) + ' e ' + corte + ' pontos, o que corresponde a <b>' + f0(ag.nFront) + '</b> estudantes.';
      var dA = agAnt ? ag.adeq - agAnt.adeq : null, dM = agAnt ? ag.media - agAnt.media : null;
      var cmp = ant ? ' ante ' + ant : '';
      $('g-tiles').innerHTML =
        tile('Escolas com resultado', f0(ag.escolas), 'de 90 no cadastro da URE') +
        tile('Adequado e Avançado', pct(ag.adeq), dA == null ? 'primeira edição do painel' : delta(dA, ' p.p.', 1) + cmp) +
        tile('Zona de fronteira', pct(ag.front), '' + f0(ag.nFront) + ' estudantes') +
        tile('Proficiência média', f1(ag.media), dM == null ? 'primeira edição do painel' : delta(dM, ' pts', 1) + cmp) +
        tile('Participação', pct(ag.part), f0(ag.pres) + ' avaliados de ' + f0(ag.mat));
    }

    var h = '', cont = [];
    ANOS.forEach(function (a) {
      var x = agrega(sel(state.etapa, state.comp, a));
      h += '<div class="stackrow"><span class="yr num">' + a + '</span>' + (x ? stack(x.g, 'URE, ' + a, false, x.nFront) : '<span class="nodata">sem escolas com resultado</span>') + '</div>';
      if (x) cont.push(a + ': ' + x.escolas);
    });
    $('g-stack').innerHTML = h;
    $('g-stack-nota').textContent = 'Escolas com resultado em cada edição: ' + cont.join(', ') + '. O conjunto de escolas muda entre edições, o que limita a comparação direta.';
    bindTips($('g-stack'));

    window.JORNADA.barras(rs); var rj = window.JORNADA.filtra(rs, window.JORNADA.atual);
    renderStrip(rj, agrega(rj));
    renderTabela(rj);
  }
  function tile(lab, val, sub) { return '<div class="tile"><span class="lab">' + lab + '</span><span class="val num">' + val + '</span><span class="sub">' + sub + '</span></div>'; }

  function renderStrip(rs, ag) {
    var box = $('g-strip');
    if (!rs.length) { box.innerHTML = '<p class="nodata">Sem escolas com resultado nesta seleção.</p>'; return; }
    var niveis = ['IV', 'V', 'VI', 'III', 'VII', 'II', 'VIII', 'I'].filter(function (n) { return rs.some(function (r) { return r.inse === n; }); })
      .sort(function (a, b) { return ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].indexOf(a) - ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].indexOf(b); });
    var W = Math.max(300, box.clientWidth), ml = 58, mr = 14, mt = 22, rh = 54, mb = 30;
    var H = mt + rh * niveis.length + mb, pw = W - ml - mr;
    var X = function (v) { return ml + pw * v / 100; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Percentual de estudantes no nível adequado em cada escola, agrupado pelo nível socioeconômico da escola">';
    [0, 25, 50, 75, 100].forEach(function (t) {
      s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="var(--line)"/>' +
        '<text x="' + X(t) + '" y="' + (H - mb + 16) + '" text-anchor="' + (t === 0 ? 'start' : t === 100 ? 'end' : 'middle') + '">' + t + '%</text>';
    });
    niveis.forEach(function (n, i) {
      var cy = mt + rh * i + rh / 2;
      var qt = rs.filter(function (r) { return r.inse === n; }).length;
      s += '<text x="0" y="' + (cy - 2) + '" class="v">Nível ' + n + '</text><text x="0" y="' + (cy + 13) + '">' + qt + (qt === 1 ? ' escola' : ' escolas') + '</text>';
      s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + (cy + rh / 2 - 1) + '" y2="' + (cy + rh / 2 - 1) + '" stroke="var(--line)"/>';
    });
    if (ag) {
      var lx = X(ag.adeq);
      s += '<line x1="' + lx + '" x2="' + lx + '" y1="' + (mt - 6) + '" y2="' + (H - mb) + '" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/>' +
        '<text x="' + lx + '" y="' + (mt - 10) + '" text-anchor="' + (ag.adeq > 78 ? 'end' : ag.adeq < 22 ? 'start' : 'middle') + '">' + (window.JORNADA.atual === 'pei' ? 'PEI ' : 'Tempo parcial ') + pct(ag.adeq) + '</text>';
    }
    rs.forEach(function (r) {
      var i = niveis.indexOf(r.inse), cy = mt + rh * i + rh / 2;
      var j = ((r.cod * 7919) % 31) / 30 - 0.5; // espalhamento vertical fixo por escola
      var t = '<b>' + esc(nome[r.cod]) + '</b><br>Adequado: ' + pct(r.adeq) + '<br>Zona de fronteira: ' + pct(r.front) + '<br>Média: ' + f1(r.media) + '<br>Inse: nível ' + r.inse;
      s += '<a href="#saresp-' + r.cod + '" aria-label="' + esc(nome[r.cod] + ', ' + pct(r.adeq) + ' no Adequado e Avançado') + '"><circle class="hit" cx="' + X(r.adeq).toFixed(1) + '" cy="' + (cy + j * (rh - 22)).toFixed(1) + '" r="5" fill="var(--c-adeq)" stroke="var(--surface)" stroke-width="2" data-tip="' + esc(t) + '"/></a>';
    });
    box.innerHTML = s + '</svg>';
    bindTips(box);
  }

  var COLS = [
    ['nome', 'Escola', function (r) { return nome[r.cod]; }],
    ['adeq', 'Adequado e Avançado', function (r) { return r.adeq; }],
    ['dAdeq', 'Variação (p.p.)', function (r) { return r.dAdeq; }],
    ['front', 'Zona de fronteira', function (r) { return r.front; }],
    ['nFront', 'Alunos na fronteira', function (r) { return r.nFront; }],
    ['dist', 'Distribuição', null],
    ['media', 'Média', function (r) { return r.media; }],
    ['dMedia', 'Variação (pts)', function (r) { return r.dMedia; }],
    ['pres', 'Avaliados', function (r) { return r.pres; }],
    ['part', 'Participação', function (r) { return r.part; }],
    ['inse', 'Inse', function (r) { return ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].indexOf(r.inse); }]
  ];
  function renderTabela(rs) {
    var t = $('g-table');
    $('g-tab-titulo').textContent = 'Escolas com resultado em ' + state.ano + ': ' + ETAPA_C[state.etapa] + ', ' + COMP[state.comp] + '. Escolas ' + window.JORNADA.nome(window.JORNADA.atual) + ' (' + rs.length + ')';
    t.tHead.innerHTML = '<tr>' + COLS.map(function (c) {
      if (!c[2]) return '<th class="l">' + c[1] + '</th>';
      var srt = state.sort === c[0] ? ' aria-sort="' + (state.dir > 0 ? 'ascending' : 'descending') + '"' : '';
      return '<th><button type="button" data-sort="' + c[0] + '"' + srt + '>' + c[1] + '</button></th>';
    }).join('') + '</tr>';
    var get = COLS.filter(function (c) { return c[0] === state.sort; })[0][2];
    var ord = rs.slice().sort(function (a, b) {
      var x = get(a), y = get(b);
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : x - y) * state.dir;
    });
    t.tBodies[0].innerHTML = ord.map(function (r) {
      return '<tr><td><a href="#saresp-' + r.cod + '">' + esc(nome[r.cod]) + '</a></td>' +
        '<td class="num">' + pct(r.adeq) + '</td><td class="num">' + delta(r.dAdeq, '', 1) + '</td>' +
        '<td class="num">' + pct(r.front) + '</td><td class="num">' + f0(r.nFront) + '</td>' +
        '<td class="l">' + stack(G(r), nome[r.cod], true, r.nFront) + '</td>' +
        '<td class="num">' + f1(r.media) + '</td><td class="num">' + delta(r.dMedia, '', 1) + '</td>' +
        '<td class="num">' + f0(r.pres) + '</td><td class="num">' + pct(r.part) + '</td><td>' + r.inse + '</td></tr>';
    }).join('') || '<tr><td colspan="11" class="muted">Nenhuma escola com resultado nesta seleção.</td></tr>';
    t.tHead.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.sort;
        if (state.sort === k) state.dir = -state.dir; else { state.sort = k; state.dir = k === 'nome' ? 1 : -1; }
        renderTabela(window.JORNADA.filtra(sel(state.etapa, state.comp, state.ano), window.JORNADA.atual));
      });
    });
    bindTips(t);
  }

  // ---------- PRIORIDADES ----------
  function baseCritica(r) { return G(r)[0]; } // percentual no nível Abaixo do Básico
  var PCOLS = [
    ['nome', 'Escola', function (r) { return nome[r.cod]; }],
    ['nFront', 'Alunos na fronteira', function (r) { return r.nFront; }],
    ['adeq', 'Adequado e Avançado', function (r) { return r.adeq; }],
    ['sim', 'Simulado', function (r) { return r.adeq + r.front * state.share / 100; }],
    ['ganho', 'Ganho (p.p.)', function (r) { return r.front * state.share / 100; }],
    ['barra', 'Atual e ganho', null],
    ['base', 'Abaixo do Básico', function (r) { return baseCritica(r); }],
    ['nBase', 'Alunos Abaixo do Básico', function (r) { return baseCritica(r) * r.pres / 100; }],
    ['part', 'Participação', function (r) { return r.part; }]
  ];
  function renderPrio() {
    var rs = sel(state.etapa, state.comp, state.ano), ag = agrega(rs), sh = state.share / 100;
    document.querySelectorAll('#seg-etapa button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === state.etapa); });
    document.querySelectorAll('#seg-comp button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === state.comp); });
    $('sel-ano').value = state.ano; $('p-share').value = state.share; $('p-share-v').textContent = state.share + '%';
    if (!ag) { $('p-frase').textContent = 'Nenhuma escola da URE teve resultado divulgado nesta etapa em ' + state.ano + '.'; }
    else {
      var wb = 0; rs.forEach(function (r) { wb += baseCritica(r) * r.pres / 100; });
      $('p-frase').innerHTML = 'Em ' + state.ano + ', ' + ETAPA_C[state.etapa] + ', ' + COMP[state.comp] + ': se <b>' + state.share + '%</b> dos ' + f0(ag.nFront) + ' estudantes da zona de fronteira cruzassem o corte, a URE passaria de <b>' + pct(ag.adeq) + '</b> para <b>' + pct(ag.adeq + ag.front * sh) + '</b> no Adequado e Avançado. No nível Abaixo do Básico estão <b>' + f0(wb) + '</b> estudantes (' + pct(100 * wb / ag.pres) + ').';
    }
    window.JORNADA.barras(rs); var rj = window.JORNADA.filtra(rs, window.JORNADA.atual);
    renderQuad(rj, agrega(rj));
    renderPTabela(rj);
    var ant = anoAnterior(state.ano), el = $('p-perda');
    if (!ant) { el.textContent = 'Não há edição anterior a ' + state.ano + ' neste painel para comparar.'; return; }
    var tem = {}; rs.forEach(function (r) { tem[r.cod] = 1; });
    var perd = sel(state.etapa, state.comp, ant).filter(function (r) { return !tem[r.cod]; });
    el.innerHTML = perd.length ? 'Tiveram resultado em ' + ant + ' e não em ' + state.ano + ': ' + perd.map(function (r) { return '<a href="#saresp-' + r.cod + '">' + esc(nome[r.cod]) + '</a>'; }).join(', ') + '. As causas possíveis são menos de 10 estudantes avaliados ou o fim da oferta da etapa na escola. Os microdados não informam qual delas ocorreu.'
      : 'Todas as escolas com resultado em ' + ant + ' nesta etapa também têm resultado em ' + state.ano + '.';
  }
  function renderQuad(rs, ag) {
    var box = $('p-quad'), pts = rs.filter(function (r) { return r.dAdeq != null; });
    if (!pts.length) { box.innerHTML = '<p class="nodata">Sem escolas com variação calculável nesta seleção.</p>'; $('p-quad-cont').innerHTML = ''; return; }
    var W = Math.max(300, box.clientWidth), H = Math.min(420, Math.max(300, W * 0.5)), ml = 40, mr = 16, mt = 26, mb = 40, pw = W - ml - mr, ph = H - mt - mb;
    var ys = pts.map(function (r) { return r.dAdeq; }), lim = Math.max(10, Math.ceil(Math.max.apply(null, ys.map(Math.abs)) / 10) * 10);
    var xs = pts.map(function (r) { return r.adeq; }), x0 = Math.max(0, Math.floor(Math.min.apply(null, xs) / 10) * 10 - 10), x1 = Math.min(100, Math.ceil(Math.max.apply(null, xs) / 10) * 10 + 10);
    if (ag.adeq < x0) x0 = Math.floor(ag.adeq / 10) * 10; if (ag.adeq > x1) x1 = Math.ceil(ag.adeq / 10) * 10;
    var X = function (v) { return ml + pw * (v - x0) / (x1 - x0); }, Y = function (v) { return mt + ph * (lim - v) / (2 * lim); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Percentual adequado de cada escola contra a variação desde a edição anterior">';
    for (var t = x0; t <= x1; t += 10) s += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + mt + '" y2="' + (mt + ph) + '" stroke="var(--line)"/><text x="' + X(t) + '" y="' + (mt + ph + 15) + '" text-anchor="middle">' + t + '%</text>';
    [-lim, -lim / 2, 0, lim / 2, lim].forEach(function (t) { s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="var(--line)"/><text x="' + (ml - 6) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t) + '</text>'; });
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/>' +
      '<line x1="' + X(ag.adeq) + '" x2="' + X(ag.adeq) + '" y1="' + (mt - 6) + '" y2="' + (mt + ph) + '" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/>' +
      '<text x="' + X(ag.adeq) + '" y="' + (mt - 10) + '" text-anchor="middle">' + (window.JORNADA.atual === 'pei' ? 'PEI ' : 'Tempo parcial ') + pct(ag.adeq) + '</text>' +
      '<text x="' + (ml + pw / 2) + '" y="' + (H - 4) + '" text-anchor="middle">Percentual no Adequado e Avançado em ' + state.ano + '</text>' +
      '<text x="' + ml + '" y="' + (mt - 10) + '" text-anchor="end">p.p.</text>';
    var q = [0, 0, 0, 0];
    pts.forEach(function (r) {
      var alto = r.adeq >= ag.adeq, sobe = r.dAdeq >= 0; q[(alto ? 0 : 2) + (sobe ? 0 : 1)]++;
      var t = '<b>' + esc(nome[r.cod]) + '</b><br>Adequado: ' + pct(r.adeq) + '<br>Variação: ' + (r.dAdeq > 0 ? '+' : r.dAdeq < 0 ? '−' : '') + f1(Math.abs(r.dAdeq)) + ' p.p.<br>Zona de fronteira: ' + pct(r.front) + ' (' + f0(r.nFront) + ')';
      s += '<a href="#saresp-' + r.cod + '" aria-label="' + esc(nome[r.cod]) + '"><circle class="hit" cx="' + X(r.adeq).toFixed(1) + '" cy="' + Y(r.dAdeq).toFixed(1) + '" r="5" fill="var(--c-adeq)" stroke="var(--surface)" stroke-width="2" data-tip="' + esc(t) + '"/></a>';
    });
    box.innerHTML = s + '</svg>';
    var gj = window.JORNADA.atual === 'pei' ? 'das escolas PEI' : 'das escolas de tempo parcial';
    $('p-quad-cont').innerHTML = '<span>Acima do percentual ' + gj + ' e subindo: <b>' + q[0] + '</b></span><span>Acima e caindo: <b>' + q[1] + '</b></span><span>Abaixo e subindo: <b>' + q[2] + '</b></span><span>Abaixo e caindo: <b>' + q[3] + '</b></span>' + (rs.length > pts.length ? '<span>Sem edição anterior para comparar: <b>' + (rs.length - pts.length) + '</b></span>' : '');
    bindTips(box);
  }
  function renderPTabela(rs) {
    var t = $('p-table');
    $('p-tab-titulo').textContent = 'Fila de prioridade em ' + state.ano + ': ' + ETAPA_C[state.etapa] + ', ' + COMP[state.comp] + '. Escolas ' + window.JORNADA.nome(window.JORNADA.atual) + ' (' + rs.length + ')';
    t.tHead.innerHTML = '<tr>' + PCOLS.map(function (c) {
      if (!c[2]) return '<th class="l">' + c[1] + '</th>';
      var srt = state.psort === c[0] ? ' aria-sort="' + (state.pdir > 0 ? 'ascending' : 'descending') + '"' : '';
      return '<th><button type="button" data-sort="' + c[0] + '"' + srt + '>' + c[1] + '</button></th>';
    }).join('') + '</tr>';
    var get = PCOLS.filter(function (c) { return c[0] === state.psort; })[0][2];
    var ord = rs.slice().sort(function (a, b) { var x = get(a), y = get(b); return (typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : x - y) * state.pdir; });
    t.tBodies[0].innerHTML = ord.map(function (r) {
      var g = r.front * state.share / 100, b = baseCritica(r);
      var tp = '<b>' + esc(nome[r.cod]) + '</b><br>Adequado e Avançado: ' + pct(r.adeq) + '<br>Ganho simulado: +' + f1(g) + ' p.p.<br>Simulado: ' + pct(r.adeq + g);
      return '<tr><td><a href="#saresp-' + r.cod + '">' + esc(nome[r.cod]) + '</a></td>' +
        '<td class="num">' + f0(r.nFront) + '</td><td class="num">' + pct(r.adeq) + '</td><td class="num">' + pct(r.adeq + g) + '</td><td class="num">+' + f1(g) + '</td>' +
        '<td class="l"><div class="gain" data-tip="' + esc(tp) + '"><span class="k-adeq" style="width:' + r.adeq + '%"></span><span class="k-front" style="width:' + g + '%"></span></div></td>' +
        '<td class="num">' + pct(b) + '</td><td class="num">' + f0(b * r.pres / 100) + '</td>' +
        '<td class="num">' + (r.part < 80 ? '<span class="alerta">⚠ ' + pct(r.part) + '</span>' : pct(r.part)) + '</td></tr>';
    }).join('') || '<tr><td colspan="9" class="muted">Nenhuma escola com resultado nesta seleção.</td></tr>';
    t.tHead.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.sort;
        if (state.psort === k) state.pdir = -state.pdir; else { state.psort = k; state.pdir = k === 'nome' ? 1 : -1; }
        renderPTabela(window.JORNADA.filtra(sel(state.etapa, state.comp, state.ano), window.JORNADA.atual));
      });
    });
    bindTips(t);
  }

  function niveisChart(r) {
    var n = r.niveis.length, kc = kCorte(r.etapa, r.comp);
    var W = 440, ml = 6, mr = 6, mt = 30, mb = 34, H = 210, pw = W - ml - mr, ph = H - mt - mb;
    var bw = pw / n, max = Math.max.apply(null, r.niveis.map(function (v) { return v || 0; }));
    var top = Math.max(10, Math.ceil(max / 10) * 10), Y = function (v) { return mt + ph * (1 - v / top); };
    var iMax = r.niveis.indexOf(max);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Distribuição percentual dos estudantes por nível de proficiência, ' + COMP[r.comp] + ', ' + r.ano + '">';
    [0, top / 2, top].forEach(function (t) { s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="' + (t === 0 ? 'var(--axis)' : 'var(--line)') + '"/>' + (t ? '<text x="' + ml + '" y="' + (Y(t) - 3) + '">' + t + '%</text>' : ''); });
    r.niveis.forEach(function (v, k) {
      v = v || 0;
      var ci = classe(r.etapa, r.comp, k), cls = GRUPOS[ci][0];
      var w = Math.min(24, bw - 4), x = ml + bw * k + (bw - w) / 2, y = Y(v), h = Y(0) - y;
      var grp = GRUPOS[ci][1];
      var t = '<b>Nível ' + k + '</b>, ' + faixa(r.etapa, k, n) + '<br>' + pct(v) + ' dos estudantes (' + f0(v * r.pres / 100) + ')<br>' + grp;
      if (h > 0.5) { var rr = Math.min(4, h); s += '<path d="M' + x + ' ' + Y(0) + 'V' + (y + rr) + 'q0 -' + rr + ' ' + rr + ' -' + rr + 'h' + (w - 2 * rr) + 'q' + rr + ' 0 ' + rr + ' ' + rr + 'V' + Y(0) + 'z" fill="var(--c-' + cls + ')"/>'; }
      if (k === kc - 1 || k === iMax) s += '<text class="v" x="' + (x + w / 2) + '" y="' + (y - 5) + '" text-anchor="middle">' + f1(v) + '%</text>';
      s += '<text x="' + (x + w / 2) + '" y="' + (H - mb + 15) + '" text-anchor="middle">' + k + '</text>';
      s += '<rect class="hit" x="' + (ml + bw * k) + '" y="' + mt + '" width="' + bw + '" height="' + (ph + 18) + '" fill="transparent" data-tip="' + esc(t) + '"/>';
    });
    var cx = ml + bw * kc;
    s += '<line x1="' + cx + '" x2="' + cx + '" y1="' + (mt - 14) + '" y2="' + Y(0) + '" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/>' +
      '<text x="' + (cx + 5) + '" y="' + (mt - 6) + '">início do Adequado: ' + CORTE[r.etapa][r.comp] + ' pontos</text>' +
      '<text x="' + (W / 2) + '" y="' + (H - 3) + '" text-anchor="middle">Grupo de 25 pontos na escala de proficiência</text>';
    return s + '</svg>';
  }

  // ---------- Leitura para o plano de ação ----------
  function sinal(x, unid) { return (x >= 0 ? '+' : '−') + f1(Math.abs(x)) + unid; }
  function histChart(r) {
    var hst = (D.historico || {})[r.cod + '|' + r.etapa + '|' + r.comp];
    if (!hst || hst.length < 2) return '';
    var W = 440, H = 150, ml = 8, mr = 44, mt = 18, mb = 22, pw = W - ml - mr, ph = H - mt - mb;
    var vs = hst.map(function (p) { return p[1]; }), lo = Math.floor((Math.min.apply(null, vs) - 5) / 10) * 10, hi = Math.ceil((Math.max.apply(null, vs) + 5) / 10) * 10;
    var a0 = hst[0][0], a1 = hst[hst.length - 1][0];
    var X = function (a) { return ml + 10 + (pw - 10) * (a - a0) / (a1 - a0); }, Y = function (v) { return mt + ph * (hi - v) / (hi - lo); };
    var s = '<div class="chart" style="min-height:0"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Proficiência média da escola em ' + COMP[r.comp] + ' por edição do Saeb, de ' + a0 + ' a ' + a1 + '">';
    [lo, (lo + hi) / 2, hi].forEach(function (t) { s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="var(--line)"/><text x="' + ml + '" y="' + (Y(t) - 3) + '">' + t + '</text>'; });
    s += '<polyline fill="none" stroke="var(--c-adeq)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="' + hst.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '"/>';
    hst.forEach(function (p, i) {
      s += '<text x="' + X(p[0]) + '" y="' + (H - 6) + '" text-anchor="middle">' + (hst.length > 6 && i % 2 && i !== hst.length - 1 ? '' : p[0]) + '</text>' +
        '<circle class="hit" cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="4.5" fill="var(--c-adeq)" stroke="var(--surface)" stroke-width="2" data-tip="' + esc('<b>' + p[0] + '</b><br>Proficiência média: ' + f1(p[1])) + '"/>';
    });
    var ult = hst[hst.length - 1];
    s += '<text class="v" x="' + (X(ult[0]) + 8) + '" y="' + (Y(ult[1]) + 4) + '">' + f1(ult[1]) + '</text>';
    return s + '</svg></div>';
  }
  function leitura(r) {
    var J = window.JORNADA, jn = J.nome(J.de(r.cod)), rsj = J.filtra(sel(r.etapa, r.comp, r.ano), J.de(r.cod)), ure = agrega(rsj), g = G(r), cp = J.comparaveis(rsj, r), gs = cp ? agrega(cp.v).g : null;
    var base = g[0], nBase = base * r.pres / 100, corte = CORTE[r.etapa][r.comp], pAB = NIV[r.etapa][r.comp][0];
    var foco, porque;
    if (base >= 25) { foco = 'Recomposição da base'; porque = pct(base) + ' dos estudantes (' + f0(nBase) + ') estão no nível Abaixo do Básico, com menos de ' + pAB + ' pontos. Para esse grupo, o caminho passa primeiro pelas habilidades dos níveis iniciais da escala.'; }
    else if (r.front >= 15) { foco = 'Consolidação da fronteira'; porque = pct(r.front) + ' dos estudantes (' + f0(r.nFront) + ') estão no Básico a menos de 25 pontos do Adequado. As habilidades do primeiro nível do Adequado são o alvo mais direto.'; }
    else if (r.adeq >= 70) { foco = 'Manutenção e avanço'; porque = pct(r.adeq) + ' dos estudantes já estão no Adequado ou no Avançado (' + pct(g[4]) + ' no Avançado). O ganho possível está em sustentar esse resultado e levar mais estudantes ao Avançado, sem perder de vista os ' + f0(r.nFront) + ' da fronteira.'; }
    else { foco = 'Ação combinada'; porque = 'Nem o Abaixo do Básico (' + pct(base) + ') nem a zona de fronteira (' + pct(r.front) + ') concentram os estudantes. A parte do Básico mais distante do Adequado reúne ' + pct(g[1]) + '.'; }
    var li = [];
    if (rsj.length > 1) li.push('<b>Posição.</b> ' + pct(r.adeq) + ' no Adequado e Avançado, ' + sinal(r.adeq - ure.adeq, ' p.p.') + ' em relação ao conjunto das ' + rsj.length + ' escolas ' + jn + ' da URE nesta etapa (' + pct(ure.adeq) + ').');
    var hst = (D.historico || {})[r.cod + '|' + r.etapa + '|' + r.comp] || [], v19 = hst.filter(function (p) { return p[0] === 2019; })[0];
    var tend = r.dAdeq == null ? 'Sem edição anterior neste painel para comparar.' : 'O percentual de Adequado e Avançado variou ' + sinal(r.dAdeq, ' p.p.') + ' desde a edição anterior da escola.';
    if (v19 && r.ano > 2019) tend += ' A média de ' + r.ano + ' está ' + sinal(r.media - v19[1], ' pontos') + ' em relação à de 2019, última edição antes da pandemia.';
    li.push('<b>Tendência.</b> ' + tend);
    li.push('<b>Zona de fronteira.</b> ' + f0(r.nFront) + ' estudantes entre ' + (corte - 25) + ' e ' + corte + ' pontos. Se todos chegassem ao Adequado, o percentual de Adequado e Avançado iria a ' + pct(r.adeq + r.front) + '.');
    li.push('<b>Abaixo do Básico.</b> ' + pct(base) + ', ' + f0(nBase) + ' estudantes com menos de ' + pAB + ' pontos.');
    if (gs) li.push('<b>Escolas comparáveis.</b> A escola tem ' + sinal(r.adeq - gs[3] - gs[4], ' p.p.') + ' de estudantes no Adequado e Avançado e ' + sinal(base - gs[0], ' p.p.') + ' no Abaixo do Básico em relação às ' + cp.txt + '.');
    if (r.part < 80) li.push('<span class="alerta">⚠ Participação de ' + pct(r.part) + '.</span> Com tantos ausentes, o resultado pode não representar a etapa inteira.');
    var h = '<div class="plano"><h3>O que o SARESP ' + r.ano + ' indica</h3><p><span class="pill k-foco">Foco indicado pelo SARESP</span> <b>' + foco + '.</b> ' + porque + '</p><ul>' + li.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
    // metas em número de estudantes
    var metas = [5, 10, 15].filter(function (pp) { return r.adeq + pp <= 100; });
    if (metas.length) {
      h += '<p><b>Meta em número de estudantes.</b> Com ' + f0(r.pres) + ' avaliados, cada ponto percentual equivale a ' + f1(r.pres / 100) + ' estudante' + (r.pres >= 200 ? 's' : '') + '.</p><div class="tablewrap"><table><thead><tr><th style="min-width:0">Para chegar a</th>' +
        metas.map(function (pp) { return '<th>' + pct(r.adeq + pp) + ' (+' + pp + ' p.p.)</th>'; }).join('') + '</tr></thead><tbody><tr><td style="min-width:0">Estudantes a mais no Adequado ou Avançado</td>' +
        metas.map(function (pp) { return '<td class="num">' + f0(Math.ceil(pp * r.pres / 100)) + '</td>'; }).join('') + '</tr></tbody></table></div>';
    }
    if (gs) {
      var nomes = GRUPOS.map(function (x) { return x[1]; });
      h += '<p><b>Distribuição frente às escolas comparáveis</b> (' + r.ano + '): ' + cp.txt + '.</p><div class="tablewrap"><table><thead><tr><th style="min-width:0">Grupo</th><th>Escola</th><th>Comparáveis</th><th>Diferença (p.p.)</th></tr></thead><tbody>' +
        nomes.map(function (n, i) { return '<tr><td style="min-width:0">' + n + '</td><td class="num">' + pct(g[i]) + '</td><td class="num">' + pct(gs[i]) + '</td><td class="num">' + sinal(g[i] - gs[i], '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    var hc = histChart(r);
    if (hc) h += '<p><b>Proficiência média por edição</b>, conforme o boletim mais recente da escola</p>' + hc;
    // escolas de referência: entre as comparáveis (mesma jornada), as de resultado maior
    h += '<p><b>Escolas de referência.</b> ';
    if (!cp) h += 'Não há pelo menos três outras escolas ' + jn + ' da URE com resultado nesta etapa em ' + r.ano + ' para comparar.';
    else {
      var melhores = cp.v.filter(function (x) { return x.adeq > r.adeq; }).sort(function (a, b) { return b.adeq - a.adeq; }).slice(0, 3);
      if (!melhores.length) h += 'Em ' + r.ano + ', nenhuma das ' + cp.txt + ' teve percentual de Adequado e Avançado maior que o desta escola.';
      else h += 'Entre as ' + cp.txt + ', tiveram os maiores percentuais de Adequado e Avançado em ' + r.ano + ': ' + melhores.map(function (x) { return '<a href="#saresp-' + x.cod + '">' + esc(nome[x.cod]) + '</a> (' + pct(x.adeq) + ')'; }).join(', ') + '.';
    }
    return h + '</p></div>';
  }

  function cardComp(cod, etapa, comp) {
    var rs = ANOS.map(function (a) { return rows.filter(function (r) { return r.cod === cod && r.etapa === etapa && r.comp === comp && r.ano === a; })[0] || null; });
    var ult = rs.filter(Boolean).pop();
    var h = '<section class="card"><h3>' + COMP[comp] + '</h3>';
    var cp = window.JORNADA.comparaveis(sel(etapa, comp, ult.ano), ult), mc = cp ? agrega(cp.v).media : null;
    h += '<p class="small muted">Edição mais recente com resultado: ' + ult.ano + '</p><div class="minis">' +
      mini('Adequado e Avançado', pct(ult.adeq), delta(ult.dAdeq, ' p.p.', 1)) +
      mini('Zona de fronteira', pct(ult.front), '' + f0(ult.nFront) + ' estudantes') +
      mini('Proficiência média', f1(ult.media), delta(ult.dMedia, ' pts', 1)) +
      mini('Média das escolas comparáveis', f1(mc), cp ? delta(ult.media - mc, ' pts', 1) + ' em relação a elas' : 'sem escolas suficientes') + '</div>';
    h += leitura(ult);
    h += '<div class="legend"><span><i class="k-ab"></i>Abaixo do Básico</span><span><i class="k-bas"></i>Básico</span><span><i class="k-front"></i>Básico na zona de fronteira</span><span><i class="k-adeq"></i>Adequado</span><span><i class="k-av"></i>Avançado</span></div>';
    h += '<div style="display:flex;flex-direction:column;gap:8px">';
    rs.forEach(function (r, i) {
      h += '<div class="stackrow"><span class="yr num">' + ANOS[i] + '</span>' + (r ? stack(G(r), nome[cod] + ', ' + r.ano, false, r.nFront) : '<span class="nodata">sem resultado divulgado</span>') + '</div>';
    });
    h += '</div><h3 style="margin-top:4px">Estudantes por nível em ' + ult.ano + '</h3><div class="chart">' + niveisChart(ult) + '</div>';
    h += '<details><summary>Ver tabela dos níveis por edição</summary><div class="tablewrap"><table><thead><tr><th>Nível</th><th class="l">Faixa</th>' +
      rs.map(function (r, i) { return r ? '<th>' + ANOS[i] + '</th>' : ''; }).join('') + '</tr></thead><tbody>';
    for (var k = 0; k < ult.niveis.length; k++) {
      h += '<tr><td style="min-width:0">' + k + '' + '</td><td class="l">' + faixa(etapa, k, ult.niveis.length) + ' · ' + GRUPOS[classe(etapa, comp, k)][1] + '</td>' +
        rs.map(function (r) { return r ? '<td class="num">' + pct(r.niveis[k] == null ? 0 : r.niveis[k]) + '</td>' : ''; }).join('') + '</tr>';
    }
    h += '</tbody></table></div></details>';
    return h + habilidades(ult) + '</section>';
  }
  // Descrição oficial do que os estudantes de cada nível provavelmente sabem fazer (texto do Inep)
  function habilidades(r) {
    var d = (window.SAEB.descricoes[r.etapa] || {})[r.comp];
    if (!d) return '';
    var kc = kCorte(r.etapa, r.comp), n = r.niveis.length;
    var h = '<details class="hab"><summary>Ver as habilidades de cada nível, segundo o Inep</summary>' +
      '<p class="small muted">Texto da escala de proficiência do Saeb, publicado pelo Inep, na qual as proficiências do 5º e do 9º ano do SARESP são expressas. Os níveis são cumulativos: cada um supõe as habilidades dos anteriores. A etiqueta de cada nível segue a classificação do SARESP. Os dois níveis abertos abaixo são o da zona de fronteira e o primeiro do Adequado, que reúne o que falta consolidar.</p>';
    for (var k = 0; k < n && k < d.length; k++) {
      var ci = classe(r.etapa, r.comp, k), marca = '<span class="pill k-' + GRUPOS[ci][0] + '">' + (ci === 2 ? 'Básico, zona de fronteira' : GRUPOS[ci][1]) + '</span>';
      h += '<details class="nivel"' + (k === kc - 1 || k === kc ? ' open' : '') + '><summary><b>Nível ' + k + '</b>, ' + faixa(r.etapa, k, n) + ' ' + marca +
        '<span class="muted"> · ' + pct(r.niveis[k] || 0) + ' dos estudantes em ' + r.ano + '</span></summary>';
      var aberto = false;
      d[k].forEach(function (b) {
        if (b[0] === 'li') { if (!aberto) { h += '<ul>'; aberto = true; } h += '<li>' + esc(b[1]) + '</li>'; }
        else { if (aberto) { h += '</ul>'; aberto = false; } h += b[1] === b[1].toUpperCase() ? '<p class="eixo">' + esc(b[1]) + '</p>' : '<p>' + esc(b[1]) + '</p>'; }
      });
      h += (aberto ? '</ul>' : '') + '</details>';
    }
    return h + '</details>';
  }
  function perfilDe(r) { var g = G(r); return g[0] >= 25 ? 'recomp' : r.front >= 15 ? 'front' : r.adeq >= 70 ? 'avanco' : 'comb'; }
  // ganho observado entre 2023 e 2025 nas escolas da URE de mesma jornada que partiram de patamar parecido
  var _pares = {};
  function paresDe(etapa, comp, jor) {
    var k = etapa + comp + jor; if (_pares[k]) return _pares[k];
    var a = sel(etapa, comp, 2024), b = sel(etapa, comp, 2025), p = [];
    b.forEach(function (r) { var x = a.filter(function (y) { return y.cod === r.cod; })[0]; if (x && window.JORNADA.de(r.cod) === jor) p.push([x.adeq, r.adeq - x.adeq]); });
    p.sort(function (x, y) { return x[0] - y[0]; });
    return (_pares[k] = p);
  }
  function quantil(v, q) { var s = v.slice().sort(function (a, b) { return a - b; }), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
  function referencia(r) {
    var jor = window.JORNADA.de(r.cod), p = paresDe(r.etapa, r.comp, jor), n = p.length; if (n < 5) return null;
    // menos de 12 escolas da mesma jornada: usa todas, sem dividir pelo ponto de partida
    if (n < 12) { var tds = p.map(function (x) { return x[1]; }); return { todas: true, jor: jor, n: n, med: quantil(tds, 0.5), q75: quantil(tds, 0.75) }; }
    var t = Math.floor(n / 3), c1 = p[t][0], c2 = p[n - t][0];
    var faixa = r.adeq < c1 ? 0 : r.adeq < c2 ? 1 : 2, grupo = p.filter(function (x) { return faixa === 0 ? x[0] < c1 : faixa === 1 ? x[0] >= c1 && x[0] < c2 : x[0] >= c2; }).map(function (x) { return x[1]; });
    if (grupo.length < 4) return null;
    return { faixa: faixa, jor: jor, n: grupo.length, med: quantil(grupo, 0.5), q75: quantil(grupo, 0.75), de: faixa === 0 ? null : (faixa === 1 ? c1 : c2), ate: faixa === 0 ? c1 : (faixa === 1 ? c2 : null) };
  }
  function mini(lab, val, sub) { return '<div class="mini"><div class="lab">' + lab + '</div><div class="val num">' + val + '</div><div class="sub">' + sub + '</div></div>'; }
  // ---------- resultado por turma ----------
  // componente em que a turma fica mais distante das escolas da URE de mesma jornada, na mesma etapa e ano
  function apoio(t) {
    var v = [['LP', t[7]], ['MT', t[11]]].filter(function (x) { return x[1] != null; }).map(function (x) { return [x[0], x[1] - agrega(window.JORNADA.filtra(sel(t[2], x[0], t[0]), window.JORNADA.de(t[1]))).adeq]; }).sort(function (a, b) { return a[1] - b[1]; })[0];
    return v[1] < 0 ? '<b>' + COMP[v[0]] + '</b> (' + sinal(v[1], ' p.p.') + ')' : '<span class="muted">Acima do conjunto. Menor folga: ' + COMP[v[0]] + ' (' + sinal(v[1], ' p.p.') + ')</span>';
  }
  function turmasHtml(cod, et) {
    var ts = D.turmas.filter(function (t) { return t[1] === cod && t[2] === et; });
    if (!ts.length) return '';
    var h = '<section class="card"><h3>Resultado por turma, ' + ETAPA_C[et] + '</h3><p class="small">A coluna <b>Onde mais precisa de apoio</b> mostra o componente em que a turma ficou mais distante do conjunto das escolas ' + window.JORNADA.nome(window.JORNADA.de(cod)) + ' da URE. A distância é a diferença, em p.p., entre o percentual de Adequado e Avançado da turma e o desse conjunto, na mesma etapa e ano.</p><p class="small muted">O resultado descreve os estudantes avaliados naquele dia. Ele não mede o trabalho de um professor: depende também do ponto de partida da turma, da frequência e do contexto. Só aparecem turmas com pelo menos 10 estudantes avaliados. Nas pequenas, um ou dois estudantes mudam bastante o percentual. As turmas são as do ano da prova, e os estudantes já mudaram de série.</p>';
    ANOS.slice().reverse().forEach(function (a, i) {
      var x = ts.filter(function (t) { return t[0] === a; }).sort(function (p, q) { return (p[4] + p[3]).localeCompare(q[4] + q[3], 'pt-BR'); });
      if (!x.length) return;
      h += '<details' + (i === 0 ? ' open' : '') + '><summary>' + a + ' (' + x.length + (x.length === 1 ? ' turma' : ' turmas') + ')</summary><div class="tablewrap"><table class="quebra"><thead><tr><th style="min-width:0">Turma</th><th class="l">Onde mais precisa de apoio</th><th class="l">Período</th><th>Avaliados</th><th>Média LP</th><th>Adequado e Avançado LP</th><th>Abaixo do Básico LP</th><th>Média MT</th><th>Adequado e Avançado MT</th><th>Abaixo do Básico MT</th></tr></thead><tbody>' +
        x.map(function (t) { return '<tr><td style="min-width:0">' + esc(t[3]) + '</td><td class="l">' + apoio(t) + '</td><td class="l">' + esc(t[4]) + '</td><td class="num">' + f0(Math.max(t[5] || 0, t[9] || 0)) + '</td><td class="num">' + f1(t[6]) + '</td><td class="num">' + pct(t[7]) + '</td><td class="num">' + pct(t[8]) + '</td><td class="num">' + f1(t[10]) + '</td><td class="num">' + pct(t[11]) + '</td><td class="num">' + pct(t[12]) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
    });
    return h + '</section>';
  }


  // conteúdo da aba SARESP de uma escola
  function corpo(cod) {
    var meus = rows.filter(function (r) { return r.cod === cod; }), h = '';
    if (!meus.length) return '<section class="card"><p>Esta escola não tem resultado do SARESP em 2024 ou 2025 no 2º, no 5º ou no 9º ano, ou teve menos de 10 estudantes avaliados. O Ensino Médio fez o Provão Paulista, cujos microdados não trazem proficiência na escala.</p></section>';
    var J = window.JORNADA, jd = J.de(cod), jr = jd === 'pei' ? 'PEI da URE' : 'de tempo parcial da URE';
    ['2EF', '5EF', '9EF'].forEach(function (et) {
      var re = meus.filter(function (r) { return r.etapa === et; });
      if (!re.length) return;
      h += '<h2 style="margin-top:8px">' + ETAPA[et] + '</h2><div class="grid2">' + cardComp(cod, et, 'LP') + cardComp(cod, et, 'MT') + '</div>';
      h += '<section class="card"><h3>Participação e médias por edição</h3><div class="tablewrap"><table><thead><tr><th style="min-width:0">Edição</th><th>Previstos</th><th>Avaliados</th><th>Participação</th><th>Média LP</th><th>LP, escolas ' + jr + '</th><th>Média MT</th><th>MT, escolas ' + jr + '</th></tr></thead><tbody>';
      ANOS.forEach(function (a) {
        var lp = re.filter(function (r) { return r.ano === a && r.comp === 'LP'; })[0], mt = re.filter(function (r) { return r.ano === a && r.comp === 'MT'; })[0], x = lp || mt, ul = agrega(J.filtra(sel(et, 'LP', a), jd)), um = agrega(J.filtra(sel(et, 'MT', a), jd));
        h += x ? '<tr><td style="min-width:0">' + a + '</td><td class="num">' + f0(x.mat) + '</td><td class="num">' + f0(x.pres) + '</td><td class="num">' + pct(x.part) + '</td><td class="num">' + f1(lp && lp.media) + '</td><td class="num">' + f1(ul && ul.media) + '</td><td class="num">' + f1(mt && mt.media) + '</td><td class="num">' + f1(um && um.media) + '</td></tr>'
          : '<tr><td style="min-width:0">' + a + '</td><td colspan="7" class="l muted">sem resultado nesta etapa</td></tr>';
      });
      h += '</tbody></table></div></section>';
      h += turmasHtml(cod, et);
    });
    return h;
  }
  // visão geral e prioridades: mesmos elementos da página, desenhados com os dados do SARESP
  function desenha(view, st) {
    ['etapa', 'comp', 'ano', 'share'].forEach(function (k) { state[k] = st[k]; });
    if (view === 'prio') renderPrio(); else renderGeral();
  }
  function matrizHtml(abre) {
    var MZ = window.MATRIZ_SARESP; if (!MZ) return '';
    var et = { '5EF': '5º ano do Ensino Fundamental', '9EF': '9º ano do Ensino Fundamental', '3EM': '3ª série do Ensino Médio' }, cp = { LP: 'Língua Portuguesa', MT: 'Matemática' }, h = '';
    ['5EF', '9EF'].forEach(function (e) { ['LP', 'MT'].forEach(function (c) {
      var n = 0; MZ[e][c].forEach(function (t) { n += t[1].length; });
      h += '<details class="hab"' + (abre === e + c ? ' open' : '') + '><summary><b>' + cp[c] + ', ' + et[e] + '</b> <span class="muted">· ' + n + ' habilidades</span></summary>';
      MZ[e][c].forEach(function (t, i) {
        h += '<p class="eixo">' + 'Tema ' + (i + 1) + '. ' + t[0] + '</p><ul>' + t[1].map(function (d) { return '<li><b>' + d[0] + '</b> ' + d[1] + ' <span class="muted">(' + d[2] + ')</span></li>'; }).join('') + '</ul>';
      });
      h += '</details>';
    }); });
    return h;
  }
  window.SARESP_ESCOLA = { desenha: desenha, matrizHtml: matrizHtml, ANOS: ANOS,  rows: rows, corpo: corpo, G: G, perfilDe: perfilDe, referencia: referencia, NIV: NIV, BASE: BASE };
})();
