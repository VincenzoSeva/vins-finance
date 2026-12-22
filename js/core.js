/* Vins Finance - nucleo: stato, calcoli, salvataggio, backup */
(function () {
  const VF = window.VF;
  VF.STORAGE_KEY = 'vins-finance-data-v1';
  VF.state = null;

  VF.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  VF.num = function (v) { const n = Number(v); return isFinite(n) ? n : 0; };
  VF.round2 = function (n) { return Math.round((VF.num(n) + Number.EPSILON) * 100) / 100; };
  VF.uid = function () { return 'x' + Math.random().toString(36).slice(2, 9); };

  VF.emptyMonth = function () {
    return { income: {}, expense: {}, tax: 0, ticket: 0, notes: {}, extra: [] };
  };

  VF.defaultState = function () {
    const data = VF.clone(window.INITIAL_DATA);
    return {
      version: 1,
      profiles: data.profiles,
      startBalances: { vins: VF.num(data.defaultStartBalances.vins), lella: VF.num(data.defaultStartBalances.lella) },
      budgets: { vins: { total: 0, categories: {} }, lella: { total: 0, categories: {} } },
      ui: {
        profile: 'vins',
        year: { vins: '2026', lella: '2026' },
        month: { vins: 11, lella: 11 },
        budgetMonth: { vins: 11, lella: 11 },
        tab: 'dashboard',
        analisiTab: 'confronto',
        showAllCats: false,
        budgetTab: 'categorie',
        sim: { vins: null, lella: null },
        compare: { vins: { a: '2025', b: '2026' }, lella: { a: '2025', b: '2026' } }
      }
    };
  };

  /* Normalizza uno stato (da localStorage o import) garantendo la struttura */
  function cleanMoneyMap(src) {
    const out = {};
    if (src && typeof src === 'object') {
      Object.keys(src).forEach(function (k) {
        if (!k) return;
        const v = Math.max(0, VF.round2(src[k]));
        if (v > 0) out[k] = v;
      });
    }
    return out;
  }

  VF.normalizeState = function (obj, def) {
    def = def || VF.defaultState();
    const out = VF.clone(obj || {});
    if (!out.profiles || typeof out.profiles !== 'object') out.profiles = VF.clone(def.profiles);
    ['vins', 'lella'].forEach(function (p) {
      if (!out.profiles[p] || typeof out.profiles[p] !== 'object') out.profiles[p] = VF.clone(def.profiles[p]);
      const prof = out.profiles[p];
      if (!prof.name) prof.name = VF.PROFILES[p].name;
      if (!prof.years || typeof prof.years !== 'object') prof.years = VF.clone(def.profiles[p].years);
      Object.keys(prof.years).forEach(function (y) {
        const yd = prof.years[y] || {};
        if (!yd.status) yd.status = 'actual';
        if (!Array.isArray(yd.extras)) yd.extras = [];
        if (!Array.isArray(yd.months)) yd.months = [];
        const months = [];
        for (let i = 0; i < 12; i++) {
          const m = yd.months[i] || {};
          const notes = {};
          if (m.notes && typeof m.notes === 'object') {
            Object.keys(m.notes).forEach(function (k) {
              const v = m.notes[k];
              if (k && v != null && String(v).trim() !== '') notes[k] = String(v).slice(0, 600);
            });
          }
          months.push({
            income: cleanMoneyMap(m.income),
            expense: cleanMoneyMap(m.expense),
            tax: VF.round2(Math.max(0, VF.num(m.tax))),
            ticket: VF.round2(Math.max(0, VF.num(m.ticket))),
            notes: notes,
            extra: Array.isArray(m.extra) ? m.extra.map(function (e) {
              return {
                type: e && e.type === 'income' ? 'income' : 'expense',
                label: String((e && e.label) || 'Voce extra').slice(0, 80),
                amount: VF.round2(Math.max(0, VF.num(e && e.amount))),
                note: String((e && e.note) || '').slice(0, 300)
              };
            }).filter(function (e) { return e.amount > 0; }) : []
          });
        }
        yd.months = months;
        yd.extras = yd.extras.map(function (e) { return { label: String(e.label || ''), amount: VF.round2(e.amount) }; });
        prof.years[y] = yd;
      });
    });

    out.startBalances = Object.assign({ vins: 0, lella: 0 }, out.startBalances || {});
    ['vins', 'lella'].forEach(function (p) { out.startBalances[p] = VF.round2(out.startBalances[p]); });

    if (!out.budgets || typeof out.budgets !== 'object') out.budgets = {};
    ['vins', 'lella'].forEach(function (p) {
      const b = out.budgets[p] || {};
      out.budgets[p] = { total: VF.round2(b.total), categories: Object.assign({}, b.categories || {}) };
      Object.keys(out.budgets[p].categories).forEach(function (k) { out.budgets[p].categories[k] = VF.round2(out.budgets[p].categories[k]); });
    });

    const ui = Object.assign({}, def.ui, out.ui || {});
    ui.profile = VF.PROFILES[ui.profile] ? ui.profile : 'vins';
    ui.tab = VF.TABS.some(function (t) { return t.id === ui.tab; }) ? ui.tab : 'dashboard';
    if (ui.analisiTab !== 'previsione') ui.analisiTab = 'confronto';
    if (ui.budgetTab !== 'totale') ui.budgetTab = 'categorie';
    ui.showAllCats = !!ui.showAllCats;
    ui.year = Object.assign({ vins: '2026', lella: '2026' }, ui.year || {});
    ui.month = Object.assign({ vins: 11, lella: 11 }, ui.month || {});
    ui.budgetMonth = Object.assign({ vins: 11, lella: 11 }, ui.budgetMonth || {});
    ['vins', 'lella'].forEach(function (p) {
      const years = Object.keys(out.profiles[p].years);
      ui.year[p] = String(ui.year[p]);
      if (years.indexOf(ui.year[p]) === -1) ui.year[p] = years[years.length - 1] || String(new Date().getFullYear());
      ['month', 'budgetMonth'].forEach(function (k) {
        let v = parseInt(ui[k][p], 10);
        if (!(v >= 0 && v <= 11)) v = 11;
        ui[k][p] = v;
      });
    });
    if (!ui.sim || typeof ui.sim !== 'object') ui.sim = { vins: null, lella: null };
    if (!ui.compare || typeof ui.compare !== 'object') ui.compare = { vins: null, lella: null };
    const defCmp = (def.ui && def.ui.compare) || {};
    ['vins', 'lella'].forEach(function (p) {
      const c = ui.compare[p];
      if (!c || !c.a || !c.b) ui.compare[p] = Object.assign({}, defCmp[p] || { a: null, b: null });
    });
    out.ui = ui;
    out.version = 1;
    return out;
  };

  VF.validateState = function (obj) {
    if (!obj || typeof obj !== 'object' || !obj.profiles) return false;
    for (const p of ['vins', 'lella']) {
      const prof = obj.profiles[p];
      if (!prof || typeof prof !== 'object' || !prof.years || typeof prof.years !== 'object') return false;
      const ys = Object.keys(prof.years);
      if (!ys.length) return false;
      for (const y of ys) {
        const yd = prof.years[y];
        if (!yd || !Array.isArray(yd.months) || yd.months.length !== 12) return false;
      }
    }
    return true;
  };

  VF.loadState = function () {
    const def = VF.defaultState();
    VF.lastSavedAt = null;
    try {
      const raw = localStorage.getItem(VF.STORAGE_KEY);
      if (!raw) { VF.state = def; return VF.state; }
      const parsed = JSON.parse(raw);
      VF.state = VF.validateState(parsed) ? VF.normalizeState(parsed, def) : def;
      const savedRaw = localStorage.getItem(VF.STORAGE_KEY + '-saved');
      const ts = savedRaw ? new Date(savedRaw) : null;
      if (ts && !isNaN(ts.getTime())) VF.lastSavedAt = ts;
    } catch (e) {
      console.warn('Impossibile leggere i dati salvati:', e);
      VF.state = def;
      VF.storageError = e;
    }
    return VF.state;
  };

  VF.saveState = function () {
    try {
      VF.lastSavedAt = new Date();
      localStorage.setItem(VF.STORAGE_KEY, JSON.stringify(VF.state));
      localStorage.setItem(VF.STORAGE_KEY + '-saved', VF.lastSavedAt.toISOString());
      VF.storageError = null;
      return true;
    } catch (e) {
      VF.storageError = e;
      return false;
    }
  };

  VF.resetState = function () {
    const prev = VF.state && VF.state.ui ? { profile: VF.state.ui.profile, tab: VF.state.ui.tab } : null;
    VF.state = VF.defaultState();
    if (prev) {
      if (prev.profile && VF.PROFILES[prev.profile]) VF.state.ui.profile = prev.profile;
      if (prev.tab && VF.views && VF.views[prev.tab]) VF.state.ui.tab = prev.tab;
    }
    VF.saveState();
    return VF.state;
  };

  VF.addYear = function (p, year) {
    const y = String(year);
    if (VF.state.profiles[p].years[y]) return false;
    const months = [];
    for (let i = 0; i < 12; i++) months.push(VF.emptyMonth());
    VF.state.profiles[p].years[y] = { status: 'forecast', months: months, extras: [] };
    VF.state.ui.year[p] = y;
    VF.state.ui.month[p] = 0;
    return true;
  };

  VF.applyImportedState = function (obj) {
    VF.state = VF.normalizeState(obj, VF.defaultState());
    VF.saveState();
    return VF.state;
  };

  /* ---------------- accessor ---------------- */
  VF.profile = function () { return VF.state.ui.profile; };
  VF.pmeta = function (p) { return VF.PROFILES[p || VF.profile()]; };
  VF.currentYear = function (p) { return String(VF.state.ui.year[p || VF.profile()]); };
  VF.years = function (p) { return Object.keys(VF.state.profiles[p].years).sort(); };
  VF.yearData = function (p, y) { p = p || VF.profile(); y = y || VF.currentYear(p); return VF.state.profiles[p].years[y]; };
  VF.monthData = function (p, y, m) { return VF.yearData(p, y).months[m]; };
  VF.isForecast = function (p, y) { return VF.yearData(p, y).status === 'forecast'; };
  VF.schema = function (p, y) {
    return VF.YEAR_SCHEMA[p] && VF.YEAR_SCHEMA[p][y]
      ? VF.YEAR_SCHEMA[p][y]
      : { income: VF.INCOME[p].map(function (c) { return c.id; }), expense: VF.EXPENSE[p].map(function (c) { return c.id; }) };
  };
  VF.incomeCat = function (p, id) { return VF.INCOME[p].find(function (c) { return c.id === id; }) || { id: id, label: id, color: '#94a3b8' }; };
  VF.expenseCat = function (p, id) { return VF.EXPENSE[p].find(function (c) { return c.id === id; }) || { id: id, label: id, color: '#94a3b8', group: 'svago' }; };

  /* Categorie da mostrare nei form: schema dell'anno + eventuali voci con dati */
  VF.usedCats = function (p, y) {
    const s = VF.schema(p, y);
    const inc = s.income.slice();
    const exp = s.expense.slice();
    const yd = VF.state.profiles[p].years[y];
    (yd ? yd.months : []).forEach(function (m) {
      Object.keys(m.income || {}).forEach(function (k) { if (inc.indexOf(k) === -1 && VF.num(m.income[k])) inc.push(k); });
      Object.keys(m.expense || {}).forEach(function (k) { if (exp.indexOf(k) === -1 && VF.num(m.expense[k])) exp.push(k); });
    });
    const order = VF.EXPENSE[p].map(function (c) { return c.id; });
    exp.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    const incOrder = VF.INCOME[p].map(function (c) { return c.id; });
    inc.sort(function (a, b) { return incOrder.indexOf(a) - incOrder.indexOf(b); });
    return { income: inc, expense: exp };
  };

  VF.allCats = function (p) {
    return {
      income: VF.INCOME[p].map(function (c) { return c.id; }),
      expense: VF.EXPENSE[p].map(function (c) { return c.id; })
    };
  };

  /* ---------------- calcoli ---------------- */
  VF.sumObj = function (o) {
    let s = 0;
    if (o) Object.keys(o).forEach(function (k) { s += VF.num(o[k]); });
    return VF.round2(s);
  };
  VF.extraSum = function (m, type) {
    let s = 0;
    (m.extra || []).forEach(function (e) { if (e.type === type) s += VF.num(e.amount); });
    return VF.round2(s);
  };
  VF.incomeOf = function (m) { return VF.sumObj(m.income); };
  VF.taxOf = function (m) { return VF.round2(m.tax); };
  VF.ticketOf = function (m) { return VF.round2(m.ticket); };
  VF.expenseOf = function (m) { return VF.round2(VF.sumObj(m.expense) + VF.extraSum(m, 'expense')); };
  VF.netIncomeOf = function (m) { return VF.round2(VF.incomeOf(m) + VF.extraSum(m, 'income') - VF.taxOf(m)); };
  VF.savingOf = function (m) { return VF.round2(VF.netIncomeOf(m) - VF.expenseOf(m)); };

  VF.monthSummary = function (p, y, i) {
    const m = VF.monthData(p, y, i);
    const income = VF.incomeOf(m);
    const tax = VF.taxOf(m);
    const incomeNet = VF.round2(income + VF.extraSum(m, 'income') - tax);
    const expense = VF.expenseOf(m);
    const saving = VF.round2(incomeNet - expense);
    return { income: income, incomeNet: incomeNet, tax: tax, expense: expense, ticket: VF.ticketOf(m), saving: saving, rate: incomeNet > 0 ? saving / incomeNet : null };
  };

  VF.yearStats = function (p, y) {
    const yd = VF.state.profiles[p].years[y];
    let income = 0, expense = 0, tax = 0, ticket = 0, extras = 0;
    (yd.months || []).forEach(function (m) {
      income += VF.incomeOf(m) + VF.extraSum(m, 'income');
      expense += VF.expenseOf(m);
      tax += VF.taxOf(m);
      ticket += VF.ticketOf(m);
    });
    (yd.extras || []).forEach(function (e) { extras += VF.num(e.amount); });
    income += extras;
    income = VF.round2(income);
    const incomeNet = VF.round2(income - tax);
    const saving = VF.round2(incomeNet - expense);
    return {
      income: income, incomeNet: incomeNet, extras: VF.round2(extras), expense: VF.round2(expense),
      tax: VF.round2(tax), ticket: VF.round2(ticket), saving: saving,
      rate: incomeNet > 0 ? saving / incomeNet : null,
      monthlyIncome: VF.round2(income - extras)
    };
  };

  VF.cumulativeEnd = function (p, y) {
    let bal = VF.num(VF.state.startBalances[p]);
    VF.years(p).map(Number).filter(function (yy) { return yy > 2023 && yy <= Number(y); }).sort(function (a, b) { return a - b; })
      .forEach(function (yy) { bal += VF.yearStats(p, String(yy)).saving; });
    return VF.round2(bal);
  };

  /* Saldo cumulato fino alla fine del mese i dell'anno y */
  VF.balanceAtMonth = function (p, y, i) {
    let bal = VF.cumulativeEnd(p, String(Number(y) - 1));
    const yd = VF.yearData(p, y);
    if (!yd) return VF.round2(bal);
    for (let k = 0; k <= i && k < 12; k++) bal += VF.savingOf(yd.months[k]);
    return VF.round2(bal);
  };

  VF.expenseByCategory = function (p, y) {
    const t = {};
    VF.yearData(p, y).months.forEach(function (m) {
      Object.keys(m.expense || {}).forEach(function (k) { const v = VF.num(m.expense[k]); if (v) t[k] = VF.round2((t[k] || 0) + v); });
    });
    return t;
  };
  VF.incomeByCategory = function (p, y) {
    const t = {};
    VF.yearData(p, y).months.forEach(function (m) {
      Object.keys(m.income || {}).forEach(function (k) { const v = VF.num(m.income[k]); if (v) t[k] = VF.round2((t[k] || 0) + v); });
    });
    return t;
  };

  VF.monthlySeries = function (p, y) {
    return VF.yearData(p, y).months.map(function (m, i) {
      const income = VF.round2(VF.incomeOf(m) + VF.extraSum(m, 'income') - VF.taxOf(m));
      const expense = VF.expenseOf(m);
      return { month: i, income: income, expense: expense, saving: VF.round2(income - expense), ticket: VF.ticketOf(m) };
    });
  };

  VF.insights = function (p, y) {
    const st = VF.yearStats(p, y);
    const months = VF.monthlySeries(p, y);
    const byCat = VF.expenseByCategory(p, y);
    let topCat = null;
    Object.keys(byCat).forEach(function (k) { if (!topCat || byCat[k] > byCat[topCat]) topCat = k; });
    let best = null, worst = null;
    months.forEach(function (m) {
      if (!best || m.saving > best.saving) best = m;
      if (!worst || m.saving < worst.saving) worst = m;
    });
    const activeMonths = months.filter(function (m) { return m.income > 0 || m.expense > 0; }).length || 1;
    return {
      stats: st, topCat: topCat, topCatValue: topCat ? byCat[topCat] : 0,
      bestMonth: best, worstMonth: worst, avgExpense: VF.round2(st.expense / activeMonths)
    };
  };

  /* ---------------- budget ---------------- */
  VF.budgetOf = function (p) { return VF.state.budgets[p] || (VF.state.budgets[p] = { total: 0, categories: {} }); };

  VF.budgetSummary = function (p, y, monthIdx) {
    const b = VF.budgetOf(p);
    const m = VF.monthData(p, y, monthIdx);
    const rows = VF.EXPENSE[p].map(function (c) {
      const spent = VF.round2((m.expense || {})[c.id]);
      const limit = VF.num((b.categories || {})[c.id]);
      let status = 'unset';
      if (limit > 0) status = spent > limit + 0.004 ? 'over' : (spent / limit >= 0.8 ? 'warn' : 'ok');
      return Object.assign({}, c, { spent: spent, limit: limit, status: status, ratio: limit > 0 ? spent / limit : 0, remaining: limit > 0 ? VF.round2(limit - spent) : null });
    });
    const spentTotal = VF.expenseOf(m);
    const limitTotal = VF.num(b.total);
    let totalStatus = 'unset';
    if (limitTotal > 0) totalStatus = spentTotal > limitTotal + 0.004 ? 'over' : (spentTotal / limitTotal >= 0.8 ? 'warn' : 'ok');
    return {
      rows: rows,
      total: { spent: spentTotal, limit: limitTotal, status: totalStatus, ratio: limitTotal > 0 ? spentTotal / limitTotal : 0, remaining: limitTotal > 0 ? VF.round2(limitTotal - spentTotal) : null },
      alerts: rows.filter(function (r) { return r.status === 'over' || r.status === 'warn'; }),
      hasAny: limitTotal > 0 || rows.some(function (r) { return r.limit > 0; })
    };
  };

  VF.suggestBudgets = function (p) {
    const cats = {};
    const sums = {};
    let monthCount = 0;
    VF.years(p).forEach(function (y) {
      if (VF.isForecast(p, y)) return;
      const yd = VF.yearData(p, y);
      yd.months.forEach(function (m) {
        monthCount++;
        VF.EXPENSE[p].forEach(function (c) { sums[c.id] = (sums[c.id] || 0) + VF.num((m.expense || {})[c.id]); });
      });
    });
    if (!monthCount) monthCount = 1;
    let total = 0;
    VF.EXPENSE[p].forEach(function (c) {
      const avg = (sums[c.id] || 0) / monthCount;
      const lim = avg > 0 ? Math.max(5, Math.ceil(avg / 5) * 5) : 0;
      if (lim > 0) { cats[c.id] = lim; total += lim; }
    });
    return { total: Math.ceil(total / 10) * 10, categories: cats };
  };

  /* ---------------- formattazione ---------------- */
  const nfEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const nfEuro0 = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const nfEuro2 = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  VF.eur = function (n) { return nfEuro.format(VF.num(n)); };
  VF.eur0 = function (n) { return nfEuro0.format(VF.num(n)); };
  VF.eur2 = function (n) { return nfEuro2.format(VF.num(n)); };
  VF.signed = function (n) { n = VF.num(n); return (n > 0 ? '+' : '') + nfEuro.format(n); };
  VF.signed0 = function (n) { n = VF.num(n); return (n > 0 ? '+' : '') + nfEuro0.format(n); };
  VF.pct = function (ratio, digits) {
    if (ratio == null || !isFinite(ratio)) return '—';
    return (ratio * 100).toLocaleString('it-IT', { maximumFractionDigits: digits == null ? 0 : digits, minimumFractionDigits: digits == null ? 0 : digits }) + '%';
  };
  VF.compact = function (n) {
    n = VF.num(n);
    const abs = Math.abs(n);
    if (abs >= 1000) {
      const v = n / 1000;
      return (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + 'k€';
    }
    return Math.round(n) + '€';
  };
  VF.fmtInput = function (n) {
    n = VF.round2(n);
    if (!n) return '';
    return String(n).replace('.', ',');
  };
  VF.parseAmount = function (raw) {
    if (raw == null) return 0;
    let s = String(raw).replace(/\s/g, '').replace(/€/g, '');
    if (!s) return 0;
    if (s.indexOf(',') !== -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // 12.000 / 1.234.567 = separatori migliaia
    let v = parseFloat(s);
    if (!isFinite(v) || v < 0) v = isFinite(v) ? 0 : 0;
    return VF.round2(v);
  };
  VF.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  VF.cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };

  VF.todayISO = function () {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const g = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + g;
  };
  VF.nowTime = function () {
    return new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  };

  /* ---------------- download / backup ---------------- */
  VF.downloadBlob = function (blob, filename) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  };

  VF.exportJSON = function () {
    const blob = new Blob([JSON.stringify(VF.state, null, 2)], { type: 'application/json' });
    VF.downloadBlob(blob, 'vins-finance-backup-' + VF.todayISO() + '.json');
  };

  VF.importJSONFile = function (file, cb) {
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const obj = JSON.parse(e.target.result);
        if (!VF.validateState(obj)) return cb({ ok: false, error: 'Il file non è un backup valido di Vins Finance.' });
        cb({ ok: true, state: VF.normalizeState(obj, VF.defaultState()), source: 'json' });
      } catch (err) {
        cb({ ok: false, error: 'JSON non leggibile: ' + err.message });
      }
    };
    reader.onerror = function () { cb({ ok: false, error: 'Errore di lettura del file.' }); };
    reader.readAsText(file);
  };

  /* ---------------- Excel ---------------- */
  VF.exportExcel = function () {
    if (!window.XLSX) return { ok: false, error: 'Libreria Excel non caricata.' };
    const XLSX = window.XLSX;
    try {
      const wb = XLSX.utils.book_new();

      // Riepilogo
      const righe = [['Profilo', 'Anno', 'Stato', 'Entrate lorde', 'Tasse', 'Entrate nette', 'Uscite', 'Ticket', 'Risparmio netto', 'Tasso risparmio', 'Saldo a fine anno']];
      ['vins', 'lella'].forEach(function (p) {
        VF.years(p).forEach(function (y) {
          const s = VF.yearStats(p, y);
          righe.push([VF.PROFILES[p].fullName, Number(y), VF.isForecast(p, y) ? 'Previsione' : 'Reali', VF.round2(s.income), VF.round2(s.tax), VF.round2(s.incomeNet), VF.round2(s.expense), VF.round2(s.ticket), VF.round2(s.saving), s.rate == null ? '' : VF.round2(s.rate), VF.round2(VF.cumulativeEnd(p, y))]);
        });
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(righe), 'Riepilogo');

      // Un foglio per profilo/anno
      ['vins', 'lella'].forEach(function (p) {
        const allExp = VF.EXPENSE[p];
        const allInc = VF.INCOME[p];
        VF.years(p).forEach(function (y) {
          const used = VF.usedCats(p, y);
          const incIds = used.income, expIds = used.expense;
          const header = ['Mese'].concat(incIds.map(function (id) { return VF.incomeCat(p, id).label; }), ['Tasse', 'Ticket'], expIds.map(function (id) { return VF.expenseCat(p, id).label; }), ['Voci extra', 'Note']);
          const rows = [header];
          VF.yearData(p, y).months.forEach(function (m, i) {
            const noteParts = [];
            Object.keys(m.notes || {}).forEach(function (k) {
              const val = m.notes[k]; if (!val) return;
              let label = 'Nota';
              if (k === '_month') label = 'Mese';
              else if (k === 'tax') label = 'Tasse';
              else if (k.indexOf('income.') === 0) label = VF.incomeCat(p, k.slice(7)).label;
              else if (k.indexOf('expense.') === 0) label = VF.expenseCat(p, k.slice(8)).label;
              noteParts.push(label + ': ' + val);
            });
            const extraTxt = (m.extra || []).map(function (e) { return (e.type === 'income' ? '+' : '-') + (e.label || 'Voce') + ' ' + VF.eur2(e.amount) + (e.note ? ' (' + e.note + ')' : ''); }).join(' | ');
            rows.push([VF.MONTHS_CAP[i]]
              .concat(incIds.map(function (id) { return VF.round2((m.income || {})[id]); }))
              .concat([VF.round2(m.tax), VF.round2(m.ticket)])
              .concat(expIds.map(function (id) { return VF.round2((m.expense || {})[id]); }))
              .concat([extraTxt, noteParts.join(' | ')]));
          });
          (VF.yearData(p, y).extras || []).forEach(function (e) {
            const r = [e.label + ' (extra)'];
            incIds.forEach(function (id, idx) { r.push(idx === 0 ? VF.round2(e.amount) : ''); });
            while (r.length < 2 + incIds.length + 2 + expIds.length + 1) r.push('');
            rows.push(r);
          });
          const tot = ['Totale'];
          incIds.forEach(function (id) { const c = VF.incomeByCategory(p, y); tot.push(VF.round2(c[id])); });
          const s = VF.yearStats(p, y);
          tot.push(VF.round2(s.tax), VF.round2(s.ticket));
          expIds.forEach(function (id) { const c = VF.expenseByCategory(p, y); tot.push(VF.round2(c[id])); });
          tot.push('', '');
          rows.push(tot);
          const sheetName = (VF.PROFILES[p].name + ' ' + y).slice(0, 31);
          XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), sheetName);
        });
      });

      // Budget
      const brow = [['Profilo', 'Voce', 'Limite mensile']];
      ['vins', 'lella'].forEach(function (p) {
        const b = VF.budgetOf(p);
        brow.push([VF.PROFILES[p].fullName, 'Totale mese', VF.round2(b.total)]);
        VF.EXPENSE[p].forEach(function (c) { if (VF.num(b.categories[c.id]) > 0) brow.push([VF.PROFILES[p].fullName, c.label, VF.round2(b.categories[c.id])]); });
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(brow), 'Budget');

      // Dati completi per il ripristino (JSON suddiviso in celle da <= 30.000 caratteri: Excel limita a 32.767 per cella)
      const jsonState = JSON.stringify(VF.state);
      const dati = [['JSON']];
      for (let i = 0; i < jsonState.length; i += 30000) dati.push([jsonState.slice(i, i + 30000)]);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dati), '_dati');
      wb.Workbook = { Sheets: wb.SheetNames.map(function (n) { return { name: n, Hidden: n === '_dati' ? 1 : 0 }; }) };

      XLSX.writeFile(wb, 'Vins-Finance-' + VF.todayISO() + '.xlsx');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: 'Errore durante l\'esportazione Excel: ' + err.message };
    }
  };

  VF.importExcelFile = function (file, cb) {
    if (!window.XLSX) return cb({ ok: false, error: 'Libreria Excel non caricata.' });
    const XLSX = window.XLSX;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        if (wb.Sheets['_dati']) {
          const rows = XLSX.utils.sheet_to_json(wb.Sheets['_dati'], { header: 1 });
          const json = rows.slice(1).map(function (r) { return r && r[0] != null ? String(r[0]) : ''; }).join('');
          const obj = JSON.parse(json);
          if (!VF.validateState(obj)) return cb({ ok: false, error: 'Backup Excel non valido.' });
          return cb({ ok: true, state: VF.normalizeState(obj, VF.defaultState()), source: 'excel' });
        }
        if (wb.Sheets['Vins Finance'] || wb.Sheets['Lella Finance']) {
          if (typeof VF.parseOriginalWorkbook !== 'function') return cb({ ok: false, error: 'Import del file originale non disponibile.' });
          const res = VF.parseOriginalWorkbook(wb);
          if (res.ok) return cb({ ok: true, state: VF.normalizeState(res.state, VF.defaultState()), source: 'original' });
          return cb({ ok: false, error: res.error || 'Excel originale non riconosciuto.' });
        }
        return cb({ ok: false, error: 'Questo file Excel non sembra un backup di Vins Finance.' });
      } catch (err) {
        return cb({ ok: false, error: 'Impossibile leggere il file Excel: ' + err.message });
      }
    };
    reader.onerror = function () { cb({ ok: false, error: 'Errore di lettura del file.' }); };
    reader.readAsArrayBuffer(file);
  };
})();
