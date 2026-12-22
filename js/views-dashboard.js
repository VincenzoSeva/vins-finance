/* Vins Finance - vista Dashboard */
(function () {
  const VF = window.VF, esc = VF.esc;
  VF.views = VF.views || {};

  function budgetAlertsHtml(p) {
    const bm = VF.state.ui.budgetMonth[p];
    const y = VF.currentYear(p);
    const sum = VF.budgetSummary(p, y, bm);
    if (!sum.hasAny) {
      return '<div class="callout"><span class="callout-ico">' + VF.icon('budget', 18) + '</span>' +
        '<div class="grow"><strong>Budget mensile non impostato</strong><p>Fissa tetti di spesa per categoria e ricevi avvisi all\'80% e oltre il 100%.</p></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="go-tab" data-tab="budget">Configura</button></div>';
    }
    const monthLabel = VF.MONTHS_CAP[bm] + ' ' + y;
    if (!sum.alerts.length) {
      return '<div class="callout callout--ok"><span class="callout-ico">' + VF.icon('check', 18) + '</span>' +
        '<div class="grow"><strong>Budget sotto controllo</strong><p>Nessuna voce oltre l\'80% del limite a ' + esc(monthLabel) + '.</p></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="go-tab" data-tab="budget">Dettagli</button></div>';
    }
    const anyOver = sum.alerts.some(function (r) { return r.status === 'over'; });
    const items = sum.alerts.slice().sort(function (a, b) { return b.ratio - a.ratio; }).slice(0, 4).map(function (r) {
      const over = r.status === 'over';
      return '<li class="alert-line ' + (over ? 'is-over' : 'is-warn') + '">' +
        '<span class="dot" style="background:' + r.color + '"></span>' +
        '<span class="alert-name">' + esc(r.label) + '</span>' +
        '<span class="alert-val num">' + VF.eur(r.spent) + ' / ' + VF.eur(r.limit) + '</span>' +
        '<span class="badge ' + (over ? 'badge-over' : 'badge-warn') + '">' + VF.pct(r.ratio) + (over ? ' · superato' : ' · attenzione') + '</span></li>';
    }).join('');
    const more = sum.alerts.length > 4 ? '<p class="muted small">e altre ' + (sum.alerts.length - 4) + ' voci oltre la soglia…</p>' : '';
    return '<div class="callout callout--' + (anyOver ? 'bad' : 'warn') + '">' +
      '<span class="callout-ico">' + VF.icon('alert', 18) + '</span>' +
      '<div class="grow"><strong>Avvisi budget · ' + esc(monthLabel) + '</strong><ul class="alert-list">' + items + '</ul>' + more + '</div>' +
      '<button class="btn btn-ghost btn-sm" data-action="go-tab" data-tab="budget">Apri Budget</button></div>';
  }

  function kpi(label, value, sub, ico, tone) {
    return '<article class="kpi ' + (tone || '') + '">' +
      '<div class="kpi-top"><span class="kpi-label">' + esc(label) + '</span><span class="kpi-ico">' + VF.icon(ico, 18) + '</span></div>' +
      '<div class="kpi-value num">' + value + '</div>' +
      '<div class="kpi-sub">' + (sub || '') + '</div></article>';
  }

  function donutData(p, y, st) {
    const byCat = VF.expenseByCategory(p, y);
    const list = Object.keys(byCat).map(function (id) {
      const cat = VF.expenseCat(p, id);
      return { label: cat.label, color: cat.color, id: id, value: byCat[id] };
    }).filter(function (x) { return x.value > 0; }).sort(function (a, b) { return b.value - a.value; });
    let items = list;
    if (list.length > 6) {
      const rest = list.slice(6).reduce(function (s, x) { return s + x.value; }, 0);
      items = list.slice(0, 6).concat([{ label: 'Altre voci', color: '#64748b', id: '_rest', value: VF.round2(rest) }]);
    }
    return { items: items, total: st.expense, all: list };
  }

  VF.views.dashboard = {
    render: function () {
      const p = VF.profile(), meta = VF.PROFILES[p], y = VF.currentYear(p);
      const st = VF.yearStats(p, y);
      const ins = VF.insights(p, y);
      const monthly = VF.monthlySeries(p, y);
      const years = VF.years(p);
      const forecast = VF.isForecast(p, y);
      const activeMonths = Math.max(1, monthly.filter(function (m) { return m.income > 0 || m.expense > 0; }).length);

      const yearBtns = years.map(function (yr) {
        return '<button type="button" class="year-pill' + (yr === y ? ' is-active' : '') + '" data-action="set-year" data-year="' + yr + '" aria-pressed="' + (yr === y) + '">' + yr + '</button>';
      }).join('') + VF.h.addYear();

      let kpis = '';
      if (p === 'vins') {
        kpis += kpi('Entrate', VF.eur(st.income), st.extras > 0 ? 'di cui ' + VF.eur(st.extras) + ' da 13ª/14ª e extra' : 'Stipendio e altre entrate', 'wallet');
        kpis += kpi('Uscite', VF.eur(st.expense), 'Media ' + VF.eur(ins.avgExpense) + ' al mese', 'trend', 'kpi--rose');
        kpis += kpi('Risparmio netto', VF.eur(st.saving), 'Entrate − uscite', 'sparkles', st.saving >= 0 ? 'kpi--good' : 'kpi--bad');
        kpis += kpi('Tasso di risparmio', VF.pct(st.rate), 'Quota di entrate non spese', 'analysis', st.rate != null && st.rate >= 0.2 ? 'kpi--good' : (st.rate != null && st.rate < 0 ? 'kpi--bad' : ''));
        kpis += kpi('Ticket', VF.eur(st.ticket), 'Registrati a parte · non entrano nel netto', 'info', 'kpi--amber');
        kpis += kpi('Saldo cumulato', VF.eur(VF.cumulativeEnd(p, y)), 'Fine ' + y + ' · saldo iniziale ' + VF.eur(VF.state.startBalances[p]), 'budget');
      } else {
        kpis += kpi('Entrate lorde', VF.eur(st.income), 'Stipendio, genitori, nonna e altre', 'wallet');
        kpis += kpi('Tasse', VF.eur(st.tax), 'Trattenute sullo stipendio lordo', 'file', 'kpi--rose');
        kpis += kpi('Entrate nette', VF.eur(st.incomeNet), 'Entrate lorde − tasse', 'wallet', 'kpi--good');
        kpis += kpi('Uscite', VF.eur(st.expense), 'Media ' + VF.eur(ins.avgExpense) + ' al mese', 'trend', 'kpi--rose');
        kpis += kpi('Risparmio netto', VF.eur(st.saving), 'Entrate nette − uscite', 'sparkles', st.saving >= 0 ? 'kpi--good' : 'kpi--bad');
        kpis += kpi('Tasso di risparmio', VF.pct(st.rate), 'Sulle entrate nette', 'analysis', st.rate != null && st.rate >= 0.2 ? 'kpi--good' : (st.rate != null && st.rate < 0 ? 'kpi--bad' : ''));
        kpis += kpi('Saldo cumulato', VF.eur(VF.cumulativeEnd(p, y)), 'Fine ' + y + ' · saldo iniziale ' + VF.eur(VF.state.startBalances[p]), 'budget');
      }

      const dd = donutData(p, y, st);
      let donutHtml;
      if (!dd.total || !dd.items.length) {
        donutHtml = '<div class="empty"><div class="empty-ico">' + VF.icon('budget', 24) + '</div><strong>Nessuna spesa registrata</strong><p>Inserisci le uscite del mese nella sezione Movimenti.</p></div>';
      } else {
        const legend = dd.items.map(function (it) {
          const share = it.value / dd.total;
          return '<li><span class="dot" style="background:' + it.color + '"></span><span class="legend-name">' + esc(it.label) + '</span>' +
            '<span class="legend-val num">' + VF.eur(it.value) + '</span><span class="legend-pct num">' + VF.pct(share) + '</span></li>';
        }).join('');
        donutHtml = '<div class="donut-wrap"><div class="donut-box">' + VF.chartDonut(dd.items) +
          '<div class="donut-center"><span>Uscite</span><strong class="num">' + VF.compact(dd.total) + '</strong></div></div>' +
          '<ul class="donut-legend">' + legend + '</ul></div>';
      }

      const topCat = ins.topCat ? VF.expenseCat(p, ins.topCat) : null;
      const topShare = topCat && st.expense > 0 ? '<span class="muted"> · ' + VF.pct(ins.topCatValue / st.expense) + ' delle uscite</span>' : '';
      const bestLabel = ins.bestMonth ? VF.MONTHS_CAP[ins.bestMonth.month] : '—';
      const worstLabel = ins.worstMonth ? VF.MONTHS_CAP[ins.worstMonth.month] : '—';
      const incomeCats = VF.incomeByCategory(p, y);

      const insightRows = [
        ['Categoria principale', topCat ? '<strong>' + esc(topCat.label) + '</strong> · ' + VF.eur(ins.topCatValue) + topShare : '—'],
        ['Mese migliore', ins.bestMonth ? '<strong>' + bestLabel + '</strong> · <span class="' + (ins.bestMonth.saving >= 0 ? 'pos' : 'neg') + '">' + VF.signed(ins.bestMonth.saving) + '</span>' : '—'],
        ['Mese più critico', ins.worstMonth ? '<strong>' + worstLabel + '</strong> · <span class="' + (ins.worstMonth.saving >= 0 ? 'pos' : 'neg') + '">' + VF.signed(ins.worstMonth.saving) + '</span>' : '—'],
        ['Spesa media mensile', VF.eur(ins.avgExpense) + ' <span class="muted">su ' + activeMonths + ' mesi con movimenti</span>'],
        ['Risparmio medio mensile', '<span class="' + (st.saving >= 0 ? 'pos' : 'neg') + '">' + VF.signed(VF.round2(st.saving / activeMonths)) + '</span>'],
        ['Entrate extra annuali', st.extras > 0 ? VF.eur(st.extras) + ' <span class="muted">(13ª, 14ª, bonus)</span>' : '—']
      ];
      if (p === 'vins' && incomeCats.vinted) insightRows.push(['Vendite Vinted', VF.eur(incomeCats.vinted) + ' <span class="muted">incluse nelle entrate</span>']);
      if (p === 'lella' && incomeCats.altre_entrate) insightRows.push(['Altre entrate', VF.eur(incomeCats.altre_entrate) + ' <span class="muted">(borsa, API, AVIS…)</span>']);

      const emptyYear = st.income === 0 && st.expense === 0
        ? '<div class="callout"><span class="callout-ico">' + VF.icon('edit', 18) + '</span><div class="grow"><strong>Anno ancora vuoto</strong><p>Inserisci entrate e uscite del primo mese per vedere grafici e indicatori.</p></div><button class="btn btn-primary btn-sm" data-action="go-tab" data-tab="movimenti">Inserisci movimenti</button></div>'
        : '';

      return '' +
        '<div class="view-head">' +
          '<div><div class="eyebrow">' + esc(meta.fullName) + ' · ' + y + '</div><h1>Dashboard</h1>' +
          '<p>Panoramica di ' + esc(meta.fullName) + (forecast ? ' · previsione' : ' · dati reali') + ' per il ' + y + '.</p></div>' +
          '<div class="head-side"><div class="year-bar" role="group" aria-label="Anno">' + yearBtns + '</div>' + VF.h.badge(p, y) + '</div>' +
        '</div>' +
        emptyYear +
        '<section class="kpi-grid" aria-label="Indicatori principali">' + kpis + '</section>' +
        '<div class="dash-grid">' +
          '<section class="card chart-card">' +
            '<div class="card-head"><div><h2 class="card-title">Andamento mensile</h2><p class="card-sub">Entrate nette e uscite mese per mese</p></div>' +
            '<div class="legend-inline"><span class="legend-item"><span class="dot" style="background:#34d399"></span>Entrate nette</span><span class="legend-item"><span class="dot" style="background:#fb7185"></span>Uscite</span></div></div>' +
            VF.chartGroupedBars(VF.MONTHS_SHORT, [
              { name: 'Entrate nette', color: '#34d399', values: monthly.map(function (m) { return m.income; }) },
              { name: 'Uscite', color: '#fb7185', values: monthly.map(function (m) { return m.expense; }) }
            ], { aria: 'Entrate nette e uscite per mese', height: 260 }) +
            (p === 'lella' ? '<p class="chart-note">Le entrate nette sono al netto delle tasse. Il grafico mostra i soli importi mensili: 13ª, 14ª ed extra annuali sono inclusi nei totali.</p>' : '<p class="chart-note">Il grafico mostra i soli importi mensili: 13ª, 14ª ed extra annuali sono inclusi nei totali. I ticket non sono conteggiati.</p>') +
          '</section>' +
          '<section class="card">' +
            '<div class="card-head"><div><h2 class="card-title">Spese per categoria</h2><p class="card-sub">Ripartizione delle uscite ' + y + '</p></div></div>' +
            donutHtml +
          '</section>' +
          '<section class="card chart-card">' +
            '<div class="card-head"><div><h2 class="card-title">Risparmio mese per mese</h2><p class="card-sub">Entrate nette meno uscite del mese</p></div>' +
            '<div class="legend-inline"><span class="legend-item"><span class="dot" style="background:#34d399"></span>Surplus</span><span class="legend-item"><span class="dot" style="background:#fb7185"></span>Deficit</span></div></div>' +
            VF.chartSaving(monthly) +
          '</section>' +
          '<div class="stack">' +
            '<section class="card">' +
              '<div class="card-head"><div><h2 class="card-title">In sintesi</h2><p class="card-sub">I numeri chiave del ' + y + '</p></div></div>' +
              '<dl class="insight-list">' + insightRows.map(function (r) { return '<div class="insight-row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
            '</section>' +
            '<section class="card">' +
              '<div class="card-head"><div><h2 class="card-title">Budget mensile</h2><p class="card-sub">Avvisi su tetti di spesa</p></div></div>' +
              budgetAlertsHtml(p) +
            '</section>' +
          '</div>' +
        '</div>';
    }
  };
})();
