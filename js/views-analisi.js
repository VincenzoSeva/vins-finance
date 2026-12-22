/* Vins Finance - vista Analisi: shell, confronto anni (la previsione è in views-previsione.js) */
(function () {
  const VF = window.VF, esc = VF.esc;
  VF.views = VF.views || {};

  function cmpState(p) {
    const years = VF.years(p);
    const c = (VF.state.ui.compare && VF.state.ui.compare[p]) || {};
    const a = years.indexOf(String(c.a)) >= 0 ? String(c.a) : years[Math.max(0, years.length - 2)] || years[0];
    const b = years.indexOf(String(c.b)) >= 0 ? String(c.b) : years[years.length - 1] || years[0];
    return { a: a, b: b, years: years };
  }

  function deltaSpan(a, b, invert, isRate) {
    if (isRate) {
      if (a == null || b == null || !isFinite(a) || !isFinite(b)) return '<span class="delta delta--flat">—</span>';
      const dpp = (b - a) * 100;
      const cls = Math.abs(dpp) < 0.05 ? 'delta--flat' : ((dpp >= 0) === !invert ? 'delta--pos' : 'delta--neg');
      return '<span class="delta ' + cls + '">' + (dpp >= 0 ? '+' : '') + dpp.toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' pp</span>';
    }
    const d = VF.round2(b - a);
    const cls = Math.abs(d) < 0.005 ? 'delta--flat' : ((d >= 0) === !invert ? 'delta--pos' : 'delta--neg');
    let txt = (d >= 0 ? '+' : '') + VF.eur(d);
    if (Math.abs(a) > 0.005) {
      const pc = d / Math.abs(a);
      txt += ' <small>(' + (pc >= 0 ? '+' : '') + VF.pct(pc, 1) + ')</small>';
    } else if (Math.abs(b) > 0.005) {
      txt += ' <small>(nuova)</small>';
    }
    return '<span class="delta ' + cls + '">' + txt + '</span>';
  }

  function cmpCard(label, aVal, bVal, deltaHtml, tone) {
    return '<article class="cmp-card"><span class="kpi-label">' + esc(label) + '</span>' +
      '<div class="cmp-values">' +
        '<div class="cmp-val"><span class="cmp-year">A</span><strong class="num">' + aVal + '</strong></div>' +
        '<span class="cmp-arrow" aria-hidden="true">→</span>' +
        '<div class="cmp-val"><span class="cmp-year">B</span><strong class="num ' + (tone || '') + '">' + bVal + '</strong></div>' +
      '</div>' +
      '<div class="cmp-delta">' + deltaHtml + '</div></article>';
  }

  function tableHtml(title, sub, cols, rows, totalRow) {
    const body = rows.length
      ? rows.map(function (r) {
          return '<tr>' +
            '<td class="cell-label"><span class="dot" style="background:' + r.color + '"></span>' + esc(r.label) + '</td>' +
            '<td class="num">' + VF.eur(r.a) + '</td>' +
            '<td class="num">' + VF.eur(r.b) + '</td>' +
            '<td class="num">' + deltaSpan(r.a, r.b, r.invert, false) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="4" class="muted">Nessuna voce presente nei due anni.</td></tr>';
    return '<section class="card">' +
      '<div class="card-head"><div><h2 class="card-title">' + esc(title) + '</h2><p class="card-sub">' + esc(sub) + '</p></div></div>' +
      '<div class="table-wrap"><table class="data-table">' +
        '<thead><tr><th>Voce</th><th class="num">' + esc(cols.a) + '</th><th class="num">' + esc(cols.b) + '</th><th class="num">Variazione</th></tr></thead>' +
        '<tbody>' + body + '</tbody>' +
        '<tfoot><tr class="total-row"><td class="cell-label">' + esc(totalRow.label) + '</td><td class="num">' + VF.eur(totalRow.a) + '</td><td class="num">' + VF.eur(totalRow.b) + '</td><td class="num">' + deltaSpan(totalRow.a, totalRow.b, totalRow.invert, false) + '</td></tr></tfoot>' +
      '</table></div></section>';
  }

  function renderConfronto(p) {
    const years = VF.years(p);
    if (years.length < 2) {
      return VF.h.empty('analysis', 'Serve almeno un secondo anno', 'Aggiungi un altro anno (anche in previsione) dalla sezione Dati & Backup per attivare il confronto.',
        '<button type="button" class="btn btn-primary btn-sm" data-action="go-tab" data-tab="dati">Vai a Dati &amp; Backup</button>');
    }
    const c = cmpState(p);
    const A = c.a, B = c.b;
    const stA = VF.yearStats(p, A), stB = VF.yearStats(p, B);
    const incA = VF.incomeByCategory(p, A), incB = VF.incomeByCategory(p, B);
    const expA = VF.expenseByCategory(p, A), expB = VF.expenseByCategory(p, B);
    const serA = VF.monthlySeries(p, A), serB = VF.monthlySeries(p, B);
    const meta = VF.PROFILES[p];

    const optA = years.map(function (yr) { return '<option value="' + yr + '"' + (yr === A ? ' selected' : '') + '>' + yr + (VF.isForecast(p, yr) ? ' (previsione)' : ' (reali)') + '</option>'; }).join('');
    const optB = years.map(function (yr) { return '<option value="' + yr + '"' + (yr === B ? ' selected' : '') + '>' + yr + (VF.isForecast(p, yr) ? ' (previsione)' : ' (reali)') + '</option>'; }).join('');

    const cards = [];
    cards.push(cmpCard('Entrate lorde', VF.eur0(stA.income), VF.eur0(stB.income), deltaSpan(stA.income, stB.income, false, false)));
    if (p === 'lella') cards.push(cmpCard('Tasse', VF.eur0(stA.tax), VF.eur0(stB.tax), deltaSpan(stA.tax, stB.tax, true, false)));
    cards.push(cmpCard('Uscite', VF.eur0(stA.expense), VF.eur0(stB.expense), deltaSpan(stA.expense, stB.expense, true, false)));
    if (p === 'vins') cards.push(cmpCard('Ticket (fuori dal netto)', VF.eur0(stA.ticket), VF.eur0(stB.ticket), deltaSpan(stA.ticket, stB.ticket, true, false)));
    cards.push(cmpCard('Risparmio netto', VF.eur0(stA.saving), VF.eur0(stB.saving), deltaSpan(stA.saving, stB.saving, false, false), stB.saving >= 0 ? 'pos' : 'neg'));
    cards.push(cmpCard('Tasso di risparmio', VF.pct(stA.rate), VF.pct(stB.rate), deltaSpan(stA.rate, stB.rate, false, true)));

    const expRows = [];
    VF.EXPENSE[p].forEach(function (cat) {
      const a = VF.num(expA[cat.id]), b = VF.num(expB[cat.id]);
      if (a || b) expRows.push({ label: cat.label, color: cat.color, a: a, b: b, invert: true, max: Math.max(a, b) });
    });
    expRows.sort(function (x, y) { return y.max - x.max; });

    const incRows = [];
    VF.INCOME[p].forEach(function (cat) {
      const a = VF.num(incA[cat.id]), b = VF.num(incB[cat.id]);
      if (a || b) incRows.push({ label: cat.label, color: cat.color, a: a, b: b, invert: false, max: Math.max(a, b) });
    });
    incRows.sort(function (x, y) { return y.max - x.max; });
    if (stA.extras || stB.extras) incRows.push({ label: 'Entrate extra annuali (13ª, 14ª, bonus)', color: '#fbbf24', a: stA.extras, b: stB.extras, invert: false });
    if (p === 'lella' || stA.tax || stB.tax) incRows.push({ label: 'Tasse (trattenute)', color: '#fb7185', a: stA.tax, b: stB.tax, invert: true });

    const expTotal = { label: 'Totale uscite', a: stA.expense, b: stB.expense, invert: true };
    const incTotal = p === 'lella'
      ? { label: 'Totale entrate nette', a: stA.incomeNet, b: stB.incomeNet, invert: false }
      : { label: 'Totale entrate lorde', a: stA.income, b: stB.income, invert: false };

    const labelA = 'Anno A · ' + A + (VF.isForecast(p, A) ? ' (previsione)' : '');
    const labelB = 'Anno B · ' + B + (VF.isForecast(p, B) ? ' (previsione)' : '');

    return '' +
      '<section class="card cmp-toolbar">' +
        '<div class="cmp-selects">' +
          '<div class="select-field"><label for="cmp-a">Anno A</label><select id="cmp-a" class="select" data-cmp="a">' + optA + '</select></div>' +
          '<button type="button" class="btn btn-ghost btn-sm cmp-swap" data-action="swap-compare" title="Scambia Anno A e Anno B" aria-label="Scambia Anno A e Anno B">' + VF.icon('reset', 15) + ' Scambia</button>' +
          '<div class="select-field"><label for="cmp-b">Anno B</label><select id="cmp-b" class="select" data-cmp="b">' + optB + '</select></div>' +
        '</div>' +
        '<p class="muted small cmp-hint">Variazione = Anno B − Anno A. Verde se favorevole, rosso se sfavorevole: per le uscite (e le tasse) un aumento è rosso.</p>' +
      '</section>' +
      '<section class="cmp-grid" aria-label="Confronto indicatori">' + cards.join('') + '</section>' +
      '<div class="cmp-charts">' +
        '<section class="card chart-card">' +
          '<div class="card-head"><div><h2 class="card-title">Entrate nette mese per mese</h2><p class="card-sub">' + esc(labelA) + ' vs ' + esc(labelB) + '</p></div>' +
          '<div class="legend-inline"><span class="legend-item"><span class="dot" style="background:#38bdf8"></span>' + A + '</span><span class="legend-item"><span class="dot" style="background:' + meta.accent + '"></span>' + B + '</span></div></div>' +
          VF.chartGroupedBars(VF.MONTHS_SHORT, [
            { name: 'Entrate nette ' + A, color: '#38bdf8', values: serA.map(function (m) { return m.income; }) },
            { name: 'Entrate nette ' + B, color: meta.accent, values: serB.map(function (m) { return m.income; }) }
          ], { height: 230, aria: 'Entrate nette mensili a confronto' }) +
        '</section>' +
        '<section class="card chart-card">' +
          '<div class="card-head"><div><h2 class="card-title">Uscite mese per mese</h2><p class="card-sub">' + esc(labelA) + ' vs ' + esc(labelB) + '</p></div>' +
          '<div class="legend-inline"><span class="legend-item"><span class="dot" style="background:#fbbf24"></span>' + A + '</span><span class="legend-item"><span class="dot" style="background:#fb7185"></span>' + B + '</span></div></div>' +
          VF.chartGroupedBars(VF.MONTHS_SHORT, [
            { name: 'Uscite ' + A, color: '#fbbf24', values: serA.map(function (m) { return m.expense; }) },
            { name: 'Uscite ' + B, color: '#fb7185', values: serB.map(function (m) { return m.expense; }) }
          ], { height: 230, aria: 'Uscite mensili a confronto' }) +
        '</section>' +
      '</div>' +
      '<div class="cmp-tables">' +
        tableHtml('Uscite per categoria', 'Voci ordinate per importo maggiore', { a: A, b: B }, expRows, expTotal) +
        tableHtml('Entrate per voce', p === 'lella' ? 'Lorde, extra e tasse; il totale è al netto delle tasse' : 'Stipendio, extra e altre entrate', { a: A, b: B }, incRows, incTotal) +
      '</div>' +
      '<p class="chart-note">I grafici mensili escludono 13ª, 14ª e voci extra annuali, che sono invece comprese nei totali e nelle tabelle. Per Lella le entrate mensili sono al netto delle tasse.</p>';
  }

  VF.views.analisi = {
    render: function () {
      const p = VF.profile(), meta = VF.PROFILES[p];
      const tab = VF.state.ui.analisiTab === 'previsione' ? 'previsione' : 'confronto';
      const body = tab === 'previsione'
        ? (VF._analisiPrev ? VF._analisiPrev.render(p) : '')
        : renderConfronto(p);
      return '' +
        '<div class="view-head">' +
          '<div><div class="eyebrow">' + esc(meta.fullName) + ' · Analisi</div><h1>Analisi</h1><p>Confronta gli anni e simula la previsione del prossimo.</p></div>' +
        '</div>' +
        '<div class="seg analisi-tabs" role="tablist" aria-label="Tipo di analisi">' +
          '<button type="button" role="tab" aria-selected="' + (tab === 'confronto') + '" class="' + (tab === 'confronto' ? 'is-active' : '') + '" data-action="set-analisi-tab" data-tab="confronto">' + VF.icon('analysis', 16) + ' Confronto anni</button>' +
          '<button type="button" role="tab" aria-selected="' + (tab === 'previsione') + '" class="' + (tab === 'previsione' ? 'is-active' : '') + '" data-action="set-analisi-tab" data-tab="previsione">' + VF.icon('sparkles', 16) + ' Previsione</button>' +
        '</div>' +
        '<div class="analisi-body">' + body + '</div>';
    },

    onClick: function (e) {
      const btn = e.target.closest('[data-action]');
      if (btn) {
        const action = btn.getAttribute('data-action');
        const p = VF.profile();
        if (action === 'set-analisi-tab') {
          VF.state.ui.analisiTab = btn.getAttribute('data-tab') === 'previsione' ? 'previsione' : 'confronto';
          VF.persist(); VF.render();
          return;
        }
        if (action === 'swap-compare') {
          const c = cmpState(p);
          VF.state.ui.compare[p] = { a: c.b, b: c.a };
          VF.persist(); VF.render();
          return;
        }
      }
      if (VF._analisiPrev && VF._analisiPrev.onClick) VF._analisiPrev.onClick(e);
    },

    onChange: function (e) {
      const t = e.target;
      if (t.matches('select[data-cmp]')) {
        const p = VF.profile();
        const c = cmpState(p);
        c[t.getAttribute('data-cmp')] = t.value;
        VF.state.ui.compare[p] = { a: c.a, b: c.b };
        VF.persist(); VF.render();
        return;
      }
      if (VF._analisiPrev && VF._analisiPrev.onChange) VF._analisiPrev.onChange(e);
    },

    onInput: function (e) {
      if (VF._analisiPrev && VF._analisiPrev.onInput) VF._analisiPrev.onInput(e);
    },

    onKeydown: function (e) {
      if (VF._analisiPrev && VF._analisiPrev.onKeydown) VF._analisiPrev.onKeydown(e);
    }
  };
})();
