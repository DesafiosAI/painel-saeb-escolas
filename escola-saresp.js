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
    var ure = agrega(sel(r.etapa, r.comp, r.ano)), g = G(r), gs = r.nivSim ? grupos(r.nivSim, r.etapa, r.comp) : null;
    var base = g[0], nBase = base * r.pres / 100, corte = CORTE[r.etapa][r.comp], pAB = NIV[r.etapa][r.comp][0];
    var foco, porque;
    if (base >= 25) { foco = 'Recomposição da base'; porque = pct(base) + ' dos estudantes (' + f0(nBase) + ') estão no nível Abaixo do Básico, com menos de ' + pAB + ' pontos. Para esse grupo, o caminho passa primeiro pelas habilidades dos níveis iniciais da escala.'; }
    else if (r.front >= 15) { foco = 'Consolidação da fronteira'; porque = pct(r.front) + ' dos estudantes (' + f0(r.nFront) + ') estão no Básico a menos de 25 pontos do Adequado. As habilidades do primeiro nível do Adequado são o alvo mais direto.'; }
    else if (r.adeq >= 70) { foco = 'Manutenção e avanço'; porque = pct(r.adeq) + ' dos estudantes já estão no Adequado ou no Avançado (' + pct(g[4]) + ' no Avançado). O ganho possível está em sustentar esse resultado e levar mais estudantes ao Avançado, sem perder de vista os ' + f0(r.nFront) + ' da fronteira.'; }
    else { foco = 'Ação combinada'; porque = 'Nem o Abaixo do Básico (' + pct(base) + ') nem a zona de fronteira (' + pct(r.front) + ') concentram os estudantes. A parte do Básico mais distante do Adequado reúne ' + pct(g[1]) + '.'; }
    var li = [];
    if (ure) li.push('<b>Posição.</b> ' + pct(r.adeq) + ' no Adequado e Avançado, ' + sinal(r.adeq - ure.adeq, ' p.p.') + ' em relação à URE (' + pct(ure.adeq) + ').');
    var hst = (D.historico || {})[r.cod + '|' + r.etapa + '|' + r.comp] || [], v19 = hst.filter(function (p) { return p[0] === 2019; })[0];
    var tend = r.dAdeq == null ? 'Sem edição anterior neste painel para comparar.' : 'O percentual de Adequado e Avançado variou ' + sinal(r.dAdeq, ' p.p.') + ' desde a edição anterior da escola.';
    if (v19 && r.ano > 2019) tend += ' A média de ' + r.ano + ' está ' + sinal(r.media - v19[1], ' pontos') + ' em relação à de 2019, última edição antes da pandemia.';
    li.push('<b>Tendência.</b> ' + tend);
    li.push('<b>Zona de fronteira.</b> ' + f0(r.nFront) + ' estudantes entre ' + (corte - 25) + ' e ' + corte + ' pontos. Se todos chegassem ao Adequado, o percentual de Adequado e Avançado iria a ' + pct(r.adeq + r.front) + '.');
    li.push('<b>Abaixo do Básico.</b> ' + pct(base) + ', ' + f0(nBase) + ' estudantes com menos de ' + pAB + ' pontos.');
    if (gs) li.push('<b>Escolas similares.</b> A escola tem ' + sinal(r.adeq - gs[3] - gs[4], ' p.p.') + ' de estudantes no Adequado e Avançado e ' + sinal(base - gs[0], ' p.p.') + ' no Abaixo do Básico em relação ao grupo de escolas similares do Inep.');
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
      h += '<p><b>Distribuição frente às escolas similares</b> (' + r.ano + ')</p><div class="tablewrap"><table><thead><tr><th style="min-width:0">Grupo</th><th>Escola</th><th>Similares</th><th>Diferença (p.p.)</th></tr></thead><tbody>' +
        nomes.map(function (n, i) { return '<tr><td style="min-width:0">' + n + '</td><td class="num">' + pct(g[i]) + '</td><td class="num">' + pct(gs[i]) + '</td><td class="num">' + sinal(g[i] - gs[i], '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    var hc = histChart(r);
    if (hc) h += '<p><b>Proficiência média por edição</b>, conforme o boletim mais recente da escola</p>' + hc;
    // escolas de referência: mesmo Inse, mesmo recorte, resultado melhor
    var pares = sel(r.etapa, r.comp, r.ano).filter(function (x) { return x.inse === r.inse && x.cod !== r.cod; });
    var melhores = pares.filter(function (x) { return x.adeq > r.adeq; }).sort(function (a, b) { return b.adeq - a.adeq; }).slice(0, 3);
    h += '<p><b>Escolas de referência.</b> ';
    if (!pares.length) h += 'Não há outra escola da URE com Inse nível ' + r.inse + ' e resultado nesta etapa em ' + r.ano + '.';
    else if (!melhores.length) h += 'Esta escola tem o maior percentual de Adequado e Avançado entre as ' + (pares.length + 1) + ' da URE com Inse nível ' + r.inse + ' nesta etapa em ' + r.ano + '.';
    else h += 'Com o mesmo nível de Inse (' + r.inse + ') e percentual de Adequado e Avançado maior em ' + r.ano + ': ' + melhores.map(function (x) { return '<a href="#saresp-' + x.cod + '">' + esc(nome[x.cod]) + '</a> (' + pct(x.adeq) + ')'; }).join(', ') + '.';
    return h + '</p></div>';
  }

  function cardComp(cod, etapa, comp) {
    var rs = ANOS.map(function (a) { return rows.filter(function (r) { return r.cod === cod && r.etapa === etapa && r.comp === comp && r.ano === a; })[0] || null; });
    var ult = rs.filter(Boolean).pop();
    var h = '<section class="card"><h3>' + COMP[comp] + '</h3>';
    var ure = agrega(sel(etapa, comp, ult.ano));
    h += '<p class="small muted">Edição mais recente com resultado: ' + ult.ano + '</p><div class="minis">' +
      mini('Adequado e Avançado', pct(ult.adeq), delta(ult.dAdeq, ' p.p.', 1)) +
      mini('Zona de fronteira', pct(ult.front), '' + f0(ult.nFront) + ' estudantes') +
      mini('Proficiência média', f1(ult.media), delta(ult.dMedia, ' pts', 1)) +
      mini('Média da URE', f1(ure.media), delta(ult.media - ure.media, ' pts', 1) + ' em relação a ela') + '</div>';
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
  // ganho observado entre 2023 e 2025 nas escolas da URE que partiram de patamar parecido
  var _pares = {};
  function paresDe(etapa, comp) {
    var k = etapa + comp; if (_pares[k]) return _pares[k];
    var a = sel(etapa, comp, 2024), b = sel(etapa, comp, 2025), p = [];
    b.forEach(function (r) { var x = a.filter(function (y) { return y.cod === r.cod; })[0]; if (x) p.push([x.adeq, r.adeq - x.adeq]); });
    p.sort(function (x, y) { return x[0] - y[0]; });
    return (_pares[k] = p);
  }
  function quantil(v, q) { var s = v.slice().sort(function (a, b) { return a - b; }), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
  function referencia(r) {
    var p = paresDe(r.etapa, r.comp), n = p.length; if (n < 12) return null;
    var t = Math.floor(n / 3), c1 = p[t][0], c2 = p[n - t][0];
    var faixa = r.adeq < c1 ? 0 : r.adeq < c2 ? 1 : 2, grupo = p.filter(function (x) { return faixa === 0 ? x[0] < c1 : faixa === 1 ? x[0] >= c1 && x[0] < c2 : x[0] >= c2; }).map(function (x) { return x[1]; });
    if (grupo.length < 4) return null;
    return { faixa: faixa, n: grupo.length, med: quantil(grupo, 0.5), q75: quantil(grupo, 0.75), de: faixa === 0 ? null : (faixa === 1 ? c1 : c2), ate: faixa === 0 ? c1 : (faixa === 1 ? c2 : null) };
  }
  function mini(lab, val, sub) { return '<div class="mini"><div class="lab">' + lab + '</div><div class="val num">' + val + '</div><div class="sub">' + sub + '</div></div>'; }
  // ---------- resultado por turma ----------
  // componente em que a turma fica mais distante do percentual da URE na mesma etapa e ano
  function apoio(t) {
    var v = [['LP', t[7]], ['MT', t[11]]].filter(function (x) { return x[1] != null; }).map(function (x) { return [x[0], x[1] - agrega(sel(t[2], x[0], t[0])).adeq]; }).sort(function (a, b) { return a[1] - b[1]; })[0];
    return v[1] < 0 ? '<b>' + COMP[v[0]] + '</b> (' + sinal(v[1], ' p.p.') + ')' : '<span class="muted">Acima da URE. Menor folga: ' + COMP[v[0]] + ' (' + sinal(v[1], ' p.p.') + ')</span>';
  }
  function turmasHtml(cod, et) {
    var ts = D.turmas.filter(function (t) { return t[1] === cod && t[2] === et; });
    if (!ts.length) return '';
    var h = '<section class="card"><h3>Resultado por turma, ' + ETAPA_C[et] + '</h3><p class="small">A coluna <b>Onde mais precisa de apoio</b> mostra o componente em que a turma ficou mais distante da URE. A distância é a diferença, em p.p., entre o percentual de Adequado e Avançado da turma e o da URE na mesma etapa e ano.</p><p class="small muted">O resultado descreve os estudantes avaliados naquele dia. Ele não mede o trabalho de um professor: depende também do ponto de partida da turma, da frequência e do contexto. Só aparecem turmas com pelo menos 10 estudantes avaliados. Nas pequenas, um ou dois estudantes mudam bastante o percentual. As turmas são as do ano da prova, e os estudantes já mudaram de série.</p>';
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
    ['2EF', '5EF', '9EF'].forEach(function (et) {
      var re = meus.filter(function (r) { return r.etapa === et; });
      if (!re.length) return;
      h += '<h2 style="margin-top:8px">' + ETAPA[et] + '</h2><div class="grid2">' + cardComp(cod, et, 'LP') + cardComp(cod, et, 'MT') + '</div>';
      h += '<section class="card"><h3>Participação e médias por edição</h3><div class="tablewrap"><table><thead><tr><th style="min-width:0">Edição</th><th>Previstos</th><th>Avaliados</th><th>Participação</th><th>Média LP</th><th>URE LP</th><th>Média MT</th><th>URE MT</th></tr></thead><tbody>';
      ANOS.forEach(function (a) {
        var lp = re.filter(function (r) { return r.ano === a && r.comp === 'LP'; })[0], mt = re.filter(function (r) { return r.ano === a && r.comp === 'MT'; })[0], x = lp || mt, ul = agrega(sel(et, 'LP', a)), um = agrega(sel(et, 'MT', a));
        h += x ? '<tr><td style="min-width:0">' + a + '</td><td class="num">' + f0(x.mat) + '</td><td class="num">' + f0(x.pres) + '</td><td class="num">' + pct(x.part) + '</td><td class="num">' + f1(lp && lp.media) + '</td><td class="num">' + f1(ul && ul.media) + '</td><td class="num">' + f1(mt && mt.media) + '</td><td class="num">' + f1(um && um.media) + '</td></tr>'
          : '<tr><td style="min-width:0">' + a + '</td><td colspan="7" class="l muted">sem resultado nesta etapa</td></tr>';
      });
      h += '</tbody></table></div></section>';
      h += turmasHtml(cod, et);
    });
    return h;
  }
  window.SARESP_ESCOLA = { rows: rows, corpo: corpo, G: G, perfilDe: perfilDe, referencia: referencia, NIV: NIV, BASE: BASE };
})();
