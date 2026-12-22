/* Vins Finance - Analisi: simulatore previsione (estende VF.views.analisi) */
(function () {
  const VF = window.VF, esc = VF.esc;
  const P = (VF._analisiPrev = {});
  if (!VF.views.analisi) return;

  function forecastYears(p) {
    return VF.years(p).filter(function (y) { return VF.isForecast(p, y); });
  }

  function latestActualBefore(p, target) {
    const all = VF.years(p);
    const actual = all.filter(function (y) { return !VF.isForecast(p, y) && Number(y) < Number(target); });
    if (actual.length) return actual[actual.length - 1];
    const anyActual = all.filter(function (y) { return !VF.isForecast(p, y); });
    return anyActual[anyActual.length - 1] || all[all.length - 1];
  }

  function makeFrom(p, targetYear, srcYear, sourceLabel) {
    const yd = VF.yearData(p, srcYear);
    const income = {}, expense = {};
    VF.INCOME[p].forEach(function (c) {
      let s = 0;
      yd.months.forEach(function (m) { s += VF.num((m.income || {})[c.id]); });
      income[c.id] = VF.round2(s / 12);
    });
    VF.EXPENSE[p].forEach(function (c) {
      let s = 0;
      yd.months.forEach(function (m) { s += VF.num((m.expense || {})[c.id]); });
      expense[c.id] = VF.round2(s / 12);
    });
    const extras = (yd.extras || []).map(function (e) { return { label: e.label || 'Extra', amount: VF.round2(e.amount) }; });
    return { year: String(targetYear), income: income, expense: expense, extras: extras, taxRate: p === 'lella' ? 22 : 0, source: sourceLabel };
  }

  function makeFromAverage(p, targetYear) {
    const base = latestActualBefore(p, targetYear);
    return makeFrom(p, targetYear, base, 'Media mensile ' + base);
  }

  function makeFromYear(p, targetYear) {
    return makeFrom(p, targetYear, targetYear, 'Piano attuale ' + targetYear);
  }

  function ensureSim(p) {
    const fy = forecastYears(p);
    if (!fy.length) return null;
    let sim = VF.state.ui.sim && VF.state.ui.sim[p];
    if (!sim || fy.indexOf(String(sim.year)) === -1) {
      sim = makeFromAverage(p, fy[fy.length - 1]);
      VF.state.ui.sim = VF.state.ui.sim || {};
      VF.state.ui.sim[p] = sim;
    }
    if (!sim.income || typeof sim.income !== 'object') sim.income = {};
    if (!sim.expense || typeof sim.expense !== 'object') sim.expense = {};
    VF.INCOME[p].forEach(function (c) { sim.income[c.id] = VF.round2(VF.num(sim.income[c.id])); });
    VF.EXPENSE[p].forEach(function (c) { sim.expense[c.id] = VF.round2(VF.num(sim.expense[c.id])); });
    if (!Array.isArray(sim.extras)) sim.extras = [];
    sim.extras = sim.extras.map(function (e) {
      return { label: String((e && e.label) || 'Extra'), amount: VF.round2(VF.num(e && e.amount)) };
    });
    if (sim.taxRate == null) sim.taxRate = p === 'lella' ? 22 : 0;
    sim.taxRate = p === 'lella' ? Math.max(0, Math.min(100, VF.num(sim.taxRate))) : 0;
    if (!sim.source) sim.source = 'Personalizzato';
    return sim;
  }

  function calcSim(p, sim) {
    let monthlyIncome = 0, monthlyExpense = 0, monthlyTax = 0;
    VF.INCOME[p].forEach(function (c) { monthlyIncome += VF.num(sim.income[c.id]); });
    VF.EXPENSE[p].forEach(function (c) { monthlyExpense += VF.num(sim.expense[c.id]); });
    if (p === 'lella') monthlyTax = VF.round2(VF.num(sim.income.stipendio_lordo) * VF.num(sim.taxRate) / 100);
    let extras = 0;
    (sim.extras || []).forEach(function (e) { extras += VF.num(e.amount); });
    const annualIncome = VF.round2(monthlyIncome * 12 + extras);
    const annualTax = VF.round2(monthlyTax * 12);
    const annualIncomeNet = VF.round2(annualIncome - annualTax);
    const annualExpense = VF.round2(monthlyExpense * 12);
    const saving = VF.round2(annualIncomeNet - annualExpense);
    const monthlySaving = saving / 12;
    const rate = annualIncomeNet > 0 ? saving / annualIncomeNet : null;
    const start = VF.cumulativeEnd(p, String(Number(sim.year) - 1));
    const cumulatives = [];
    let bal = start;
    for (let i = 0; i < 12; i++) { bal += monthlySaving; cumulatives.push(VF.round2(bal)); }
    return {
      monthlyIncome: VF.round2(monthlyIncome), monthlyExpense: VF.round2(monthlyExpense), monthlyTax: monthlyTax, extras: VF.round2(extras),
      annualIncome: annualIncome, annualTax: annualTax, annualIncomeNet: annualIncomeNet, annualExpense: annualExpense,
      saving: saving, monthlySaving: VF.round2(monthlySaving), rate: rate, start: start, cumulatives: cumulatives, end: VF.round2(bal)
    };
  }

  function resultsHtml(p, sim) {
    const meta = VF.PROFILES[p];
    const r = calcSim(p, sim);
    const base = latestActualBefore(p, sim.year);
    const baseSaving = VF.yearStats(p, base).saving;
    const diff = VF.round2(r.saving - baseSaving);
    const diffCls = Math.abs(diff) < 0.5 ? 'delta--flat' : (diff > 0 ? 'delta--pos' : 'delta--neg');
    const rows = [];
    rows.push('<div class="sum-row"><dt>Entrate lorde annue</dt><dd class="num">' + VF.eur(r.annualIncome) + '</dd></div>');
    if (r.extras > 0) rows.push('<div class="sum-row sum-row--sub"><dt>di cui extra annuali</dt><dd class="num">' + VF.eur(r.extras) + '</dd></div>');
    if (p === 'lella') rows.push('<div class="sum-row"><dt>Tasse annue <small>(' + VF.pct(sim.taxRate / 100, 1) + ')</small></dt><dd class="num neg">−' + VF.eur(r.annualTax) + '</dd></div>');
    rows.push('<div class="sum-row"><dt>Entrate nette annue</dt><dd class="num pos">' + VF.eur(r.annualIncomeNet) + '</dd></div>');
    rows.push('<div class="sum-row"><dt>Uscite annue</dt><dd class="num neg">−' + VF.eur(r.annualExpense) + '</dd></div>');
    return '<div class="sim-res-head"><div><span class="eyebrow">Previsione ' + esc(String(sim.year)) + '</span><h3>Risultato stimato</h3></div>' +
        '<span class="badge badge-forecast">' + VF.icon('sparkles', 12) + ' ' + esc(String(sim.year)) + '</span></div>' +
      '<dl class="sum-rows">' + rows.join('') + '</dl>' +
      '<div class="sim-highlight ' + (r.saving >= 0 ? 'is-pos' : 'is-neg') + '"><span>Risparmio netto annuo</span>' +
        '<strong class="num">' + VF.signed(r.saving) + '</strong>' +
        '<small>' + VF.signed(r.monthlySaving) + ' al mese · tasso di risparmio ' + VF.pct(r.rate) + '</small></div>' +
      '<div class="sim-vs"><span class="delta ' + diffCls + '">' + (diff >= 0 ? '+' : '') + VF.eur(diff) + '</span>' +
        '<span class="muted small">rispetto al ' + esc(String(base)) + ' (' + VF.eur(baseSaving) + ')</span></div>' +
      '<div class="sim-balance"><div><span>Saldo iniziale</span><strong class="num">' + VF.eur(r.start) + '</strong></div>' +
        '<span class="sim-arrow" aria-hidden="true">→</span>' +
        '<div><span>Saldo fine ' + esc(String(sim.year)) + '</span><strong class="num ' + (r.end >= r.start ? 'pos' : 'neg') + '">' + VF.eur(r.end) + '</strong></div></div>' +
      '<div class="sim-chart"><div class="sim-chart-head"><span>Saldo cumulato mese per mese</span><span class="muted small">' + VF.eur(r.start) + ' → ' + VF.eur(r.end) + '</span></div>' +
        VF.chartCumulative(r.cumulatives, { color: meta.accent, height: 190, aria: 'Saldo cumulato stimato mese per mese' }) + '</div>' +
      '<button type="button" class="btn btn-primary btn-block" data-action="sim-apply">' + VF.icon('check', 16) + ' Applica al piano ' + esc(String(sim.year)) + '</button>' +
      '<p class="hint-text center">Sostituisce i valori mensili del ' + esc(String(sim.year)) + ' (stato Previsione).</p>';
  }

  function fmtRate(v) { v = VF.round2(v); return String(v).replace('.', ','); }
  function parseRate(raw) {
    const s = String(raw == null ? '' : raw).replace(',', '.').replace(/[^\d.\-]/g, '');
    let v = parseFloat(s);
    if (!isFinite(v) || v < 0) v = 0;
    if (v > 100) v = 100;
    return VF.round2(v);
  }

  function simField(p, kind, c, value) {
    const id = 'sim-' + (kind === 'income' ? 'inc' : 'exp') + '-' + String(c.id).replace(/[^a-z0-9_-]/gi, '');
    return '<div class="sim-field"><label for="' + id + '"><span class="dot" style="background:' + c.color + '"></span>' + esc(c.label) + '</label>' +
      '<div class="money-input money-input--sm"><span>€</span><input id="' + id + '" class="input amount" type="text" inputmode="decimal" autocomplete="off" data-sim-kind="' + kind + '" data-sim-cat="' + esc(c.id) + '" value="' + esc(VF.fmtInput(value)) + '" placeholder="0"></div></div>';
  }

  P.render = function (p) {
    const fy = forecastYears(p);
    if (!fy.length) {
      return VF.h.empty('sparkles', 'Nessun anno di previsione', 'Per simulare il futuro aggiungi un anno oppure imposta lo stato di un anno esistente su "Previsione" in Dati & Backup.',
        '<button type="button" class="btn btn-primary btn-sm" data-action="go-tab" data-tab="dati">Vai a Dati &amp; Backup</button>');
    }
    const sim = ensureSim(p);
    const meta = VF.PROFILES[p];
    const base = latestActualBefore(p, sim.year);

    const yearSelect = fy.length > 1
      ? '<div class="select-field"><label for="sim-year">Anno da simulare</label><select id="sim-year" class="select">' + fy.map(function (y) {
          return '<option value="' + y + '"' + (String(sim.year) === y ? ' selected' : '') + '>' + y + '</option>';
        }).join('') + '</select></div>'
      : '<div class="sim-target-chip"><span>Anno</span><strong>' + esc(String(sim.year)) + '</strong></div>';

    const incFields = VF.INCOME[p].map(function (c) { return simField(p, 'income', c, sim.income[c.id]); }).join('');
    let taxField = '';
    if (p === 'lella') {
      const mTax = VF.round2(VF.num(sim.income.stipendio_lordo) * VF.num(sim.taxRate) / 100);
      taxField = '<div class="sim-field sim-field--rate"><label for="sim-taxrate"><span class="dot" style="background:#fb7185"></span>Aliquota tasse <small>sullo stipendio lordo</small></label>' +
        '<div class="money-input money-input--sm"><input id="sim-taxrate" class="input" type="text" inputmode="decimal" autocomplete="off" data-sim-taxrate="1" value="' + esc(fmtRate(sim.taxRate)) + '" aria-label="Aliquota tasse in percentuale"><span>%</span></div>' +
        '<div class="budget-hint" data-sim-tax-preview>' + taxPreview(mTax) + '</div></div>';
    }
    const expFields = VF.EXPENSE[p].map(function (c) { return simField(p, 'expense', c, sim.expense[c.id]); }).join('');

    const extraRows = (sim.extras || []).length
      ? sim.extras.map(function (ex, i) {
          return '<div class="extra-row extra-row--year">' +
            '<input class="input input-sm" data-sim-extra="' + i + '" data-sim-field="label" value="' + esc(ex.label || '') + '" placeholder="Nome (es. 13ª)" aria-label="Nome entrata extra">' +
            '<div class="money-input money-input--sm"><span>€</span><input class="input amount" type="text" inputmode="decimal" data-sim-extra="' + i + '" data-sim-field="amount" value="' + esc(VF.fmtInput(ex.amount)) + '" placeholder="0" aria-label="Importo entrata extra"></div>' +
            '<button type="button" class="icon-btn icon-btn--danger" data-action="sim-remove-extra" data-index="' + i + '" title="Rimuovi" aria-label="Rimuovi entrata extra">' + VF.icon('trash', 16) + '</button></div>';
        }).join('')
      : '<p class="muted small extra-empty">Nessuna entrata extra annuale (es. 13ª e 14ª).</p>';

    return '' +
      '<section class="card sim-head">' +
        '<div class="sim-head-text"><h2 class="card-title">Simulatore previsione</h2>' +
          '<p class="card-sub">Stima entrate, uscite e risparmio per l\'anno di previsione. I valori sono mensili e ricorrenti per 12 mesi; gli extra annuali si aggiungono una volta sola.</p>' +
          '<p class="hint-text">' + VF.icon('info', 13) + ' Base di partenza: <strong>' + esc(sim.source || 'Personalizzato') + '</strong>. Modifica i valori: il risultato si aggiorna subito.</p></div>' +
        '<div class="sim-controls">' + yearSelect +
          '<div class="sim-buttons">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="sim-load-average" title="Carica la media mensile dell\'ultimo anno reale">' + VF.icon('reset', 15) + ' Media ' + esc(String(base)) + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="sim-load-year" title="Carica i valori mensili attuali dell\'anno scelto">' + VF.icon('upload', 15) + ' Piano attuale ' + esc(String(sim.year)) + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm btn-ghost--danger" data-action="sim-clear">' + VF.icon('close', 15) + ' Azzera</button>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="sim-layout">' +
        '<aside class="sim-side"><section class="card sim-results-card" id="sim-results" aria-live="polite">' + resultsHtml(p, sim) + '</section></aside>' +
        '<div class="sim-main stack">' +
          '<section class="card">' +
            '<div class="card-head"><div><h2 class="card-title">Entrate mensili</h2><p class="card-sub">Quanto entra ogni mese, categoria per categoria</p></div>' +
            '<span class="card-tag">' + VF.icon('wallet', 14) + ' Mensili</span></div>' +
            '<div class="sim-fields-grid">' + incFields + taxField + '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-head"><div><h2 class="card-title">Uscite mensili</h2><p class="card-sub">Quanto prevedi di spendere ogni mese per categoria</p></div>' +
            '<span class="card-tag">' + VF.icon('trend', 14) + ' Mensili</span></div>' +
            '<div class="sim-fields-grid">' + expFields + '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-head"><div><h2 class="card-title">Entrate extra annuali</h2><p class="card-sub">13ª, 14ª, bonus: si aggiungono alle entrate dell\'anno</p></div>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="sim-add-extra">' + VF.icon('plus', 15) + ' Aggiungi extra</button></div>' +
            '<div class="extra-list">' + extraRows + '</div>' +
          '</section>' +
        '</div>' +
      '</div>';
  };

  function taxPreview(mTax) {
    if (!(mTax > 0)) return '<span class="muted small">Nessuna tassa calcolata (stipendio lordo a zero o aliquota 0%).</span>';
    return '<span class="hint-chip hint-ok">≈ ' + VF.eur(mTax) + '/mese · ' + VF.eur(VF.round2(mTax * 12)) + '/anno</span>';
  }

  function refreshResults(root, p, sim) {
    const res = root.querySelector('#sim-results');
    if (res) res.innerHTML = resultsHtml(p, sim);
    const tp = root.querySelector('[data-sim-tax-preview]');
    if (tp) {
      const mTax = VF.round2(VF.num(sim.income.stipendio_lordo) * VF.num(sim.taxRate) / 100);
      tp.innerHTML = taxPreview(mTax);
    }
  }

  function applySim(p, sim) {
    const yd = VF.yearData(p, sim.year);
    const oldMonths = yd.months.slice();
    const income = {}, expense = {};
    VF.INCOME[p].forEach(function (c) { const v = VF.round2(sim.income[c.id]); if (v > 0) income[c.id] = v; });
    VF.EXPENSE[p].forEach(function (c) { const v = VF.round2(sim.expense[c.id]); if (v > 0) expense[c.id] = v; });
    const monthlyTax = p === 'lella' ? VF.round2(VF.num(income.stipendio_lordo) * VF.num(sim.taxRate) / 100) : 0;
    const months = [];
    for (let i = 0; i < 12; i++) {
      const old = oldMonths[i] || VF.emptyMonth();
      months.push({
        income: VF.clone(income), expense: VF.clone(expense), tax: monthlyTax, ticket: 0,
        notes: VF.clone(old.notes || {}), extra: []
      });
    }
    yd.months = months;
    yd.extras = (sim.extras || []).filter(function (e) { return VF.num(e.amount) > 0; })
      .map(function (e) { return { label: e.label || 'Extra', amount: VF.round2(e.amount) }; });
    yd.status = 'forecast';
    VF.state.ui.year[p] = String(sim.year);
    VF.persist();
    VF.render({ scroll: true });
    VF.toast('Piano ' + sim.year + ' aggiornato con la previsione', 'ok');
  }

  P.onClick = function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    if (action.indexOf('sim-') !== 0) return;
    const p = VF.profile();
    const sim = ensureSim(p);
    if (!sim) return;
    if (action === 'sim-load-average') {
      const next = makeFromAverage(p, sim.year);
      VF.state.ui.sim[p] = next; VF.persist(); VF.render();
      VF.toast('Caricata la ' + next.source.toLowerCase(), 'ok');
    } else if (action === 'sim-load-year') {
      const next = makeFromYear(p, sim.year);
      VF.state.ui.sim[p] = next; VF.persist(); VF.render();
      VF.toast('Caricato il piano attuale del ' + sim.year, 'ok');
    } else if (action === 'sim-clear') {
      VF.INCOME[p].forEach(function (c) { sim.income[c.id] = 0; });
      VF.EXPENSE[p].forEach(function (c) { sim.expense[c.id] = 0; });
      sim.extras = [];
      if (p === 'lella') sim.taxRate = 22;
      sim.source = 'Valori azzerati';
      VF.persist(); VF.render();
      VF.toast('Simulazione azzerata', 'ok');
    } else if (action === 'sim-add-extra') {
      sim.extras = sim.extras || [];
      const used = sim.extras.map(function (x) { return x.label; });
      const preferred = ['13ª', '14ª', 'Bonus', 'Premio', 'Extra'];
      let label = 'Extra';
      for (let k = 0; k < preferred.length; k++) if (used.indexOf(preferred[k]) === -1) { label = preferred[k]; break; }
      sim.extras.push({ label: label, amount: 0 });
      sim.source = 'Personalizzato';
      VF.persist(); VF.render();
      const labels = document.querySelectorAll('[data-sim-extra][data-sim-field="label"]');
      if (labels.length) { const last = labels[labels.length - 1]; last.focus(); last.select(); }
    } else if (action === 'sim-remove-extra') {
      const idx = parseInt(btn.getAttribute('data-index'), 10);
      if (sim.extras && sim.extras[idx]) {
        sim.extras.splice(idx, 1); sim.source = 'Personalizzato';
        VF.persist(); VF.render();
        VF.toast('Entrata extra rimossa', 'ok');
      }
    } else if (action === 'sim-apply') {
      const r = calcSim(p, sim);
      VF.confirm({
        title: 'Applicare la previsione al ' + sim.year + '?',
        message: '<p>I valori mensili del <strong>' + esc(String(sim.year)) + '</strong> verranno sostituiti con la simulazione (stato: Previsione). Le note già presenti nei mesi restano.</p>' +
          '<ul class="confirm-list">' +
            '<li><span>Entrate lorde annue</span><strong class="num">' + VF.eur(r.annualIncome) + '</strong></li>' +
            (p === 'lella' ? '<li><span>Tasse annue</span><strong class="num">' + VF.eur(r.annualTax) + '</strong></li>' : '') +
            '<li><span>Uscite annue</span><strong class="num">' + VF.eur(r.annualExpense) + '</strong></li>' +
            '<li class="confirm-total"><span>Risparmio netto annuo</span><strong class="num">' + VF.signed(r.saving) + '</strong></li>' +
          '</ul>',
        confirmLabel: 'Applica al piano',
        onConfirm: function () { applySim(p, sim); }
      });
    }
  };

  P.onInput = function (e) {
    const t = e.target;
    const p = VF.profile();
    const sim = ensureSim(p);
    if (!sim) return;
    const root = document.getElementById('view');
    if (t.matches('[data-sim-kind]')) {
      const kind = t.getAttribute('data-sim-kind'), cat = t.getAttribute('data-sim-cat');
      sim[kind][cat] = VF.parseAmount(t.value);
      sim.source = 'Personalizzato';
      VF.persist(); refreshResults(root, p, sim);
    } else if (t.matches('[data-sim-taxrate]')) {
      sim.taxRate = parseRate(t.value);
      sim.source = 'Personalizzato';
      VF.persist(); refreshResults(root, p, sim);
    } else if (t.matches('[data-sim-extra]')) {
      const idx = parseInt(t.getAttribute('data-sim-extra'), 10);
      const field = t.getAttribute('data-sim-field');
      const ex = sim.extras[idx];
      if (!ex) return;
      if (field === 'amount') ex.amount = VF.parseAmount(t.value);
      else ex.label = t.value;
      sim.source = 'Personalizzato';
      VF.persist(); refreshResults(root, p, sim);
    }
  };

  P.onChange = function (e) {
    const t = e.target;
    if (t.id === 'sim-year') {
      const p = VF.profile();
      const next = makeFromAverage(p, t.value);
      VF.state.ui.sim = VF.state.ui.sim || {};
      VF.state.ui.sim[p] = next;
      VF.persist(); VF.render();
      return;
    }
    const p = VF.profile();
    const sim = ensureSim(p);
    if (!sim) return;
    const root = document.getElementById('view');
    if (t.matches('[data-sim-kind]')) {
      t.value = VF.fmtInput(VF.parseAmount(t.value));
      VF.persist(); refreshResults(root, p, sim);
    } else if (t.matches('[data-sim-taxrate]')) {
      sim.taxRate = parseRate(t.value); t.value = fmtRate(sim.taxRate);
      VF.persist(); refreshResults(root, p, sim);
    } else if (t.matches('[data-sim-extra][data-sim-field="amount"]')) {
      t.value = VF.fmtInput(VF.parseAmount(t.value));
      VF.persist(); refreshResults(root, p, sim);
    } else if (t.matches('[data-sim-extra][data-sim-field="label"]')) {
      const idx = parseInt(t.getAttribute('data-sim-extra'), 10);
      if (sim.extras[idx] && !t.value.trim()) { t.value = 'Extra'; sim.extras[idx].label = 'Extra'; VF.persist(); refreshResults(root, p, sim); }
    }
  };

  P.onKeydown = function (e) {
    if (e.key !== 'Enter') return;
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-sim-extra')) {
      e.preventDefault();
      const btn = document.querySelector('[data-action="sim-add-extra"]');
      if (btn) btn.click();
    }
  };
})();
