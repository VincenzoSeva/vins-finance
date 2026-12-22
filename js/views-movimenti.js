/* Vins Finance - vista Movimenti (inserimento e modifica mese per mese) */
(function () {
  const VF = window.VF, esc = VF.esc;
  VF.views = VF.views || {};

  function summaryHtml(p, y, mi) {
    const m = VF.monthData(p, y, mi);
    const s = VF.monthSummary(p, y, mi);
    const extraInc = VF.extraSum(m, 'income');
    const extraExp = VF.extraSum(m, 'expense');
    const rows = [];
    rows.push('<div class="sum-row"><dt>Entrate</dt><dd class="num pos">' + VF.eur(s.income) + '</dd></div>');
    if (extraInc > 0) rows.push('<div class="sum-row"><dt>Voci extra (entrate)</dt><dd class="num pos">+' + VF.eur(extraInc) + '</dd></div>');
    if (p === 'lella') rows.push('<div class="sum-row"><dt>Tasse (trattenute)</dt><dd class="num neg">−' + VF.eur(s.tax) + '</dd></div>');
    else if (s.tax > 0) rows.push('<div class="sum-row"><dt>Tasse</dt><dd class="num neg">−' + VF.eur(s.tax) + '</dd></div>');
    rows.push('<div class="sum-row"><dt>Uscite</dt><dd class="num neg">−' + VF.eur(s.expense) + '</dd></div>');
    if (extraExp > 0) rows.push('<div class="sum-row sum-row--sub"><dt>di cui voci extra</dt><dd class="num">' + VF.eur(extraExp) + '</dd></div>');
    if (p === 'vins') rows.push('<div class="sum-row sum-row--muted"><dt>Ticket (fuori dal netto)</dt><dd class="num">' + VF.eur(s.ticket) + '</dd></div>');
    const rate = s.rate == null ? '—' : VF.pct(s.rate);
    const bal = VF.balanceAtMonth(p, y, mi);
    let lordoNetto = '';
    if (p === 'lella') {
      const taxRate = s.income > 0 ? s.tax / s.income : null;
      const netPct = s.income > 0 ? Math.max(0, Math.min(100, (s.incomeNet / s.income) * 100)) : 0;
      lordoNetto = '<div class="netto-breakdown">' +
        '<div class="nb-head"><span>Dal lordo al netto</span><span class="nb-rate">' + (taxRate == null ? '' : 'Aliquota effettiva ' + VF.pct(taxRate, 1)) + '</span></div>' +
        '<div class="nb-bar" role="img" aria-label="Ripartizione tra netto e tasse"><span class="nb-net" style="width:' + netPct.toFixed(1) + '%"></span><span class="nb-tax" style="width:' + (100 - netPct).toFixed(1) + '%"></span></div>' +
        '<div class="nb-legend">' +
          '<span><span class="dot" style="background:var(--accent)"></span>Netto ' + VF.eur(s.incomeNet) + '</span>' +
          '<span><span class="dot" style="background:var(--rose)"></span>Tasse ' + VF.eur(s.tax) + '</span>' +
        '</div>' +
      '</div>';
    }
    return '' +
      '<div class="summary-head"><span class="eyebrow">Riepilogo mese</span><h3>' + VF.MONTHS_CAP[mi] + ' ' + y + '</h3>' + (VF.isForecast(p, y) ? '<span class="badge badge-forecast">' + VF.icon('sparkles', 12) + ' Previsione</span>' : '') + '</div>' +
      '<dl class="sum-rows">' + rows.join('') + '</dl>' +
      '<div class="sum-total"><span>Risparmio del mese</span><strong class="num ' + (s.saving >= 0 ? 'pos' : 'neg') + '">' + VF.signed(s.saving) + '</strong><small>Tasso di risparmio: ' + rate + '</small></div>' +
      lordoNetto +
      '<div class="sum-foot"><span>Saldo stimato a fine mese</span><strong class="num">' + VF.eur(bal) + '</strong></div>';
  }

  function budgetHint(p, catId, m) {
    const limit = VF.num((VF.budgetOf(p).categories || {})[catId]);
    if (!(limit > 0)) return '';
    const spent = VF.round2(VF.num((m.expense || {})[catId]));
    const ratio = spent / limit;
    const status = spent > limit + 0.004 ? 'over' : (ratio >= 0.8 ? 'warn' : 'ok');
    const word = status === 'over' ? 'superato' : (status === 'warn' ? 'attenzione' : 'ok');
    return '<span class="hint-chip hint-' + status + '">Budget ' + VF.pct(ratio) + ' · ' + VF.eur(spent) + ' di ' + VF.eur(limit) + ' (' + word + ')</span>';
  }

  function monthsOrder(p) {
    const out = [];
    VF.years(p).forEach(function (yr) { for (let i = 0; i < 12; i++) out.push({ y: yr, i: i }); });
    return out;
  }

  function moveStep(dir) {
    const p = VF.profile();
    const order = monthsOrder(p);
    const cur = String(VF.currentYear(p)) + ':' + VF.state.ui.month[p];
    let pos = -1;
    for (let k = 0; k < order.length; k++) if (order[k].y + ':' + order[k].i === cur) { pos = k; break; }
    const next = order[pos + dir];
    if (!next) return;
    VF.state.ui.year[p] = next.y;
    VF.state.ui.month[p] = next.i;
    VF.persist();
    VF.render();
  }

  function refreshDerived(root) {
    const p = VF.profile(), y = VF.currentYear(p), mi = VF.state.ui.month[p];
    const m = VF.monthData(p, y, mi);
    const sum = root.querySelector('#month-summary');
    if (sum) sum.innerHTML = summaryHtml(p, y, mi);
    root.querySelectorAll('[data-group-total]').forEach(function (el) {
      const gid = el.getAttribute('data-group-total');
      let t = 0;
      VF.EXPENSE[p].forEach(function (c) { if (c.group === gid) t += VF.num((m.expense || {})[c.id]); });
      el.textContent = VF.eur(VF.round2(t));
    });
    root.querySelectorAll('.field-block').forEach(function (block) {
      const hintEl = block.querySelector('[data-budget-hint]');
      const inp = block.querySelector('input[data-kind="expense"]');
      if (hintEl && inp) hintEl.innerHTML = budgetHint(p, inp.dataset.id, m);
    });
    const ytot = root.querySelector('[data-year-extras-total]');
    if (ytot) {
      const yd = VF.yearData(p, y);
      ytot.textContent = VF.eur((yd.extras || []).reduce(function (s, e) { return s + VF.num(e.amount); }, 0));
    }
  }

  VF.views.movimenti = {
    render: function () {
      const p = VF.profile(), meta = VF.PROFILES[p], y = VF.currentYear(p), mi = VF.state.ui.month[p];
      const yd = VF.yearData(p, y), m = yd.months[mi];
      const schema = VF.usedCats(p, y);
      const years = VF.years(p);
      const order = monthsOrder(p);
      const curKey = y + ':' + mi;
      let curPos = 0;
      order.forEach(function (o, k) { if (o.y + ':' + o.i === curKey) curPos = k; });
      const prev = order[curPos - 1], next = order[curPos + 1];
      const notes = m.notes || {};

      const yearBtns = years.map(function (yr) {
        return '<button type="button" class="year-pill' + (yr === y ? ' is-active' : '') + '" data-action="set-year" data-year="' + yr + '" aria-pressed="' + (yr === y) + '">' + yr + '</button>';
      }).join('') + VF.h.addYear();

      /* --- Entrate --- */
      const incomeFields = schema.income.map(function (id) {
        const c = VF.incomeCat(p, id);
        return VF.h.fieldRow({ key: 'income.' + id, kind: 'income', id: id, label: c.label, color: c.color, value: (m.income || {})[id] || 0, note: notes['income.' + id] || '' });
      }).join('');
      let incomeExtra = '';
      if (p === 'lella') {
        incomeExtra = VF.h.fieldRow({ key: 'tax', kind: 'tax', id: 'tax', label: 'Tasse', sub: 'trattenute (es. 22% sullo stipendio lordo)', color: '#fb7185', value: m.tax || 0, note: notes.tax || '' });
      } else if (m.tax > 0) {
        incomeExtra = VF.h.fieldRow({ key: 'tax', kind: 'tax', id: 'tax', label: 'Tasse', color: '#fb7185', value: m.tax, note: notes.tax || '' });
      }
      const incomeCard = '<section class="card">' +
        '<div class="card-head"><div><h2 class="card-title">Entrate</h2><p class="card-sub">Stipendio e altre entrate del mese</p></div>' +
        '<span class="card-tag">' + VF.icon('wallet', 14) + ' Entrate</span></div>' +
        '<div class="fields-grid">' + incomeFields + incomeExtra + '</div>' +
        '</section>';

      /* --- Ticket (solo Vins) --- */
      let ticketCard = '';
      if (p === 'vins') {
        ticketCard = '<section class="card card--ticket">' +
          '<div class="card-head"><div><h2 class="card-title">Ticket</h2><p class="card-sub">Spese ticket registrate a parte: non entrano nel netto</p></div>' +
          '<span class="card-tag">' + VF.icon('info', 14) + ' Fuori dal netto</span></div>' +
          '<div class="fields-grid">' + VF.h.fieldRow({ key: 'ticket', kind: 'ticket', id: 'ticket', label: 'Ticket del mese', sub: 'solo monitoraggio', color: '#fbbf24', value: m.ticket || 0, note: notes.ticket || '' }) + '</div>' +
          '</section>';
      }

      /* --- Uscite per gruppo --- */
      const expCats = schema.expense.map(function (id) { return VF.expenseCat(p, id); });
      const expenseCards = VF.GROUPS.map(function (g) {
        const cats = expCats.filter(function (c) { return (c.group || 'svago') === g.id; });
        if (!cats.length) return '';
        const total = cats.reduce(function (s, c) { return s + VF.num((m.expense || {})[c.id]); }, 0);
        const fields = cats.map(function (c) {
          return VF.h.fieldRow({
            key: 'expense.' + c.id, kind: 'expense', id: c.id, label: c.label, color: c.color,
            value: (m.expense || {})[c.id] || 0, note: notes['expense.' + c.id] || '',
            hint: budgetHint(p, c.id, m)
          });
        }).join('');
        return '<section class="card group-card">' +
          '<div class="card-head"><div><h2 class="card-title">' + esc(g.label) + '</h2><p class="card-sub">' + cats.length + ' voci di spesa</p></div>' +
          '<span class="group-total num" data-group-total="' + g.id + '">' + VF.eur(VF.round2(total)) + '</span></div>' +
          '<div class="fields-grid">' + fields + '</div></section>';
      }).join('');

      /* --- Aggiunta spesa veloce (categorizzata) --- */
      const catGroups = VF.GROUPS.map(function (g) {
        const cats = expCats.filter(function (c) { return (c.group || 'svago') === g.id; });
        if (!cats.length) return '';
        return '<optgroup label="' + esc(g.label) + '">' + cats.map(function (c) {
          return '<option value="' + esc(c.id) + '">' + esc(c.label) + '</option>';
        }).join('') + '</optgroup>';
      }).join('');
      const quickAddCard = '<section class="card" id="quick-expense-card">' +
        '<div class="card-head"><div><h2 class="card-title">Aggiungi spesa veloce</h2><p class="card-sub">Scegli categoria e importo: viene aggiunta al mese selezionato</p></div>' +
        '<span class="card-tag">' + VF.icon('plus', 14) + ' Uscita</span></div>' +
        '<div class="fields-grid">' +
        '<div class="field-block"><div class="field-row"><label class="field-label" for="quick-expense-cat">Categoria</label></div>' +
        '<select id="quick-expense-cat" class="select select-sm">' + catGroups + '</select></div>' +
        '<div class="field-block"><div class="field-row"><label class="field-label" for="quick-expense-amount">Importo</label></div>' +
        '<div class="money-input"><span>€</span><input id="quick-expense-amount" class="input amount" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></div></div>' +
        '<div class="field-block"><div class="field-row"><label class="field-label" for="quick-expense-note">Nota (facoltativa)</label></div>' +
        '<input id="quick-expense-note" class="input input-sm" placeholder="Es. cena fuori, bolletta…" maxlength="300"></div>' +
        '<div class="field-block" style="grid-column: 1 / -1; display:flex; gap:8px; align-items:end;">' +
        '<button type="button" class="btn btn-primary" data-action="add-quick-expense">' + VF.icon('plus', 15) + ' Aggiungi spesa</button>' +
        '</div>' +
        '</div>' +
        '</section>';

      /* --- Voci extra del mese --- */
      const extras = m.extra || [];
      const extraRows = extras.length
        ? extras.map(function (ex, i) {
            return '<div class="extra-row">' +
              '<select class="select select-sm" data-extra-idx="' + i + '" data-extra-field="type" aria-label="Tipo">' +
                '<option value="expense"' + (ex.type === 'expense' ? ' selected' : '') + '>Uscita</option>' +
                '<option value="income"' + (ex.type === 'income' ? ' selected' : '') + '>Entrata</option>' +
              '</select>' +
              '<input class="input input-sm" data-extra-idx="' + i + '" data-extra-field="label" value="' + esc(ex.label || '') + '" placeholder="Descrizione" aria-label="Descrizione">' +
              '<div class="money-input money-input--sm"><span>€</span><input class="input amount" type="text" inputmode="decimal" data-extra-idx="' + i + '" data-extra-field="amount" value="' + esc(VF.fmtInput(ex.amount)) + '" placeholder="0" aria-label="Importo"></div>' +
              '<input class="input input-sm" data-extra-idx="' + i + '" data-extra-field="note" value="' + esc(ex.note || '') + '" placeholder="Nota (facoltativa)" aria-label="Nota">' +
              '<button type="button" class="icon-btn icon-btn--danger" data-action="remove-extra" data-index="' + i + '" aria-label="Rimuovi voce extra" title="Rimuovi">' + VF.icon('trash', 16) + '</button>' +
              '</div>';
          }).join('')
        : '<p class="muted small extra-empty">Nessuna voce extra in questo mese.</p>';
      const extraCard = '<section class="card">' +
        '<div class="card-head"><div><h2 class="card-title">Voci extra del mese</h2><p class="card-sub">Entrate o uscite una tantum fuori dalle categorie (rimborsi, regali, note…)</p></div></div>' +
        '<div class="extra-list">' + extraRows + '</div>' +
        '<div class="extra-add">' +
          '<select id="extra-type" class="select"><option value="expense">Uscita</option><option value="income">Entrata</option></select>' +
          '<input id="extra-label" class="input" placeholder="Descrizione (es. Rimborso)" maxlength="80">' +
          '<div class="money-input"><span>€</span><input id="extra-amount" class="input amount" type="text" inputmode="decimal" placeholder="0" aria-label="Importo voce extra"></div>' +
          '<input id="extra-note" class="input extra-note" placeholder="Nota (facoltativa)" maxlength="300">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-action="add-extra">' + VF.icon('plus', 15) + ' Aggiungi</button>' +
        '</div></section>';

      /* --- Entrate extra annuali --- */
      const yExtras = yd.extras || [];
      const yTotal = yExtras.reduce(function (s, e) { return s + VF.num(e.amount); }, 0);
      const yRows = yExtras.length
        ? yExtras.map(function (ex, i) {
            return '<div class="extra-row extra-row--year">' +
              '<input class="input input-sm" data-year-extra="' + i + '" data-field="label" value="' + esc(ex.label || '') + '" placeholder="Nome (es. 13ª)" aria-label="Nome voce annuale">' +
              '<div class="money-input money-input--sm"><span>€</span><input class="input amount" type="text" inputmode="decimal" data-year-extra="' + i + '" data-field="amount" value="' + esc(VF.fmtInput(ex.amount)) + '" placeholder="0" aria-label="Importo voce annuale"></div>' +
              '<button type="button" class="icon-btn icon-btn--danger" data-action="remove-year-extra" data-index="' + i + '" aria-label="Rimuovi voce annuale" title="Rimuovi">' + VF.icon('trash', 16) + '</button>' +
              '</div>';
          }).join('')
        : '<p class="muted small extra-empty">Nessuna entrata extra annuale per il ' + y + '.</p>';
      const yearExtraCard = '<section class="card">' +
        '<div class="card-head"><div><h2 class="card-title">Entrate extra annuali</h2><p class="card-sub">13ª, 14ª, bonus: contano nelle entrate del ' + y + ', non in un mese specifico</p></div>' +
        '<div class="year-extra-side"><span class="group-total num" data-year-extras-total>' + VF.eur(VF.round2(yTotal)) + '</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="add-year-extra">' + VF.icon('plus', 15) + ' Aggiungi</button></div></div>' +
        '<div class="extra-list">' + yRows + '</div></section>';

      const monthNoteCard = '<section class="card note-card">' +
        '<div class="card-head"><div><h2 class="card-title">Nota del mese</h2><p class="card-sub">Promemoria libero su questo mese</p></div></div>' +
        '<textarea id="month-note" class="textarea" rows="4" data-month-note="1" maxlength="600" placeholder="Es. rimborso, viaggio, spese particolari…">' + esc(notes._month || '') + '</textarea>' +
        '<p class="hint-text">' + VF.icon('note', 13) + ' Salvata insieme al mese e inclusa nell\'export Excel.</p></section>';

      return '' +
        '<div class="view-head">' +
          '<div><div class="eyebrow">' + esc(meta.fullName) + ' · ' + y + '</div><h1>Movimenti</h1><p>Inserisci e modifica entrate e uscite del mese. I dati si salvano automaticamente.</p></div>' +
          '<div class="head-side"><div class="year-bar" role="group" aria-label="Anno">' + yearBtns + '</div>' + VF.h.badge(p, y) + '</div>' +
        '</div>' +
        '<div class="card month-bar">' +
          '<button type="button" class="icon-btn" data-action="month-step" data-delta="-1"' + (prev ? ' title="' + VF.MONTHS_CAP[prev.i] + ' ' + prev.y + '"' : ' disabled') + ' aria-label="Mese precedente">' + VF.icon('left', 18) + '</button>' +
          VF.h.monthChips('set-month', mi) +
          '<button type="button" class="icon-btn" data-action="month-step" data-delta="1"' + (next ? ' title="' + VF.MONTHS_CAP[next.i] + ' ' + next.y + '"' : ' disabled') + ' aria-label="Mese successivo">' + VF.icon('right', 18) + '</button>' +
          (prev ? '<button type="button" class="icon-btn" data-action="copy-prev-month" title="Copia valori dal mese precedente" aria-label="Copia valori dal mese precedente">' + VF.icon('copy', 16) + '</button>' : '') +
        '</div>' +
        '<div class="mov-layout">' +
          '<div class="stack mov-main">' + incomeCard + ticketCard + expenseCards + quickAddCard + extraCard + yearExtraCard + '</div>' +
          '<aside class="mov-side"><div class="sticky-stack">' +
            '<section class="card summary-card" id="month-summary" aria-live="polite">' + summaryHtml(p, y, mi) + '</section>' +
            monthNoteCard +
          '</div></aside>' +
        '</div>';
    },

    onClick: function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const root = document.getElementById('view');
      const p = VF.profile(), y = VF.currentYear(p), mi = VF.state.ui.month[p];
      const m = VF.monthData(p, y, mi);

      if (action === 'set-month') {
        const idx = parseInt(btn.getAttribute('data-month'), 10);
        if (idx >= 0 && idx <= 11) { VF.state.ui.month[p] = idx; VF.persist(); VF.render(); }
      } else if (action === 'toggle-note') {
        e.preventDefault();
        const block = btn.closest('.field-block');
        if (!block) return;
        const wrap = block.querySelector('.note-wrap');
        if (!wrap) return;
        wrap.hidden = !wrap.hidden;
        btn.setAttribute('aria-expanded', String(!wrap.hidden));
        if (!wrap.hidden) { const inp = wrap.querySelector('input'); if (inp) inp.focus(); }
      } else if (action === 'month-step') {
        moveStep(parseInt(btn.getAttribute('data-delta'), 10) || 0);
      } else if (action === 'copy-prev-month') {
        const p = VF.profile();
        const y = VF.currentYear(p), mi = VF.state.ui.month[p];
        const order = monthsOrder(p);
        const curKey = y + ':' + mi;
        let pos = -1;
        for (let k = 0; k < order.length; k++) if (order[k].y + ':' + order[k].i === curKey) { pos = k; break; }
        const prev = order[pos - 1];
        if (!prev) return;
        const src = VF.monthData(p, prev.y, prev.i);
        const has = Object.keys(src.income || {}).length || Object.keys(src.expense || {}).length || src.tax || src.ticket || (src.extra && src.extra.length) || Object.keys(src.notes || {}).length;
        if (!has) { VF.toast('Il mese precedente è vuoto.', 'err'); return; }
        VF.confirm({
          title: 'Copiare il mese precedente?',
          message: '<p>I valori di <strong>' + esc(VF.MONTHS_CAP[prev.i]) + ' ' + esc(prev.y) + '</strong> sostituiranno quelli di <strong>' + esc(VF.MONTHS_CAP[mi]) + ' ' + esc(y) + '</strong> (entrate, uscite, tasse, ticket, note e voci extra).</p>',
          confirmLabel: 'Copia valori',
          onConfirm: function () {
            const dst = VF.monthData(p, y, mi);
            dst.income = VF.clone(src.income || {});
            dst.expense = VF.clone(src.expense || {});
            dst.tax = src.tax; dst.ticket = src.ticket;
            dst.notes = VF.clone(src.notes || {});
            dst.extra = VF.clone(src.extra || []);
            VF.persist(); VF.render({ scroll: true });
            VF.toast('Valori copiati da ' + esc(VF.MONTHS_CAP[prev.i]) + ' ' + esc(prev.y), 'ok');
          }
        });
      } else if (action === 'remove-extra') {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        if (m.extra && m.extra[idx]) {
          m.extra.splice(idx, 1);
          VF.persist(); VF.render();
          VF.toast('Voce extra rimossa', 'ok');
        }
      } else if (action === 'add-extra') {
        const typeEl = root.querySelector('#extra-type');
        const labelEl = root.querySelector('#extra-label');
        const amountEl = root.querySelector('#extra-amount');
        const noteEl = root.querySelector('#extra-note');
        const amount = VF.parseAmount(amountEl ? amountEl.value : '');
        if (!(amount > 0)) { VF.toast('Inserisci un importo maggiore di zero.', 'err'); if (amountEl) amountEl.focus(); return; }
        m.extra = m.extra || [];
        m.extra.push({ type: typeEl && typeEl.value === 'income' ? 'income' : 'expense', label: (labelEl && labelEl.value.trim()) || 'Voce extra', amount: amount, note: (noteEl && noteEl.value.trim()) || '' });
        VF.persist(); VF.render();
        VF.toast('Voce extra aggiunta', 'ok');
      } else if (action === 'add-quick-expense') {
        const catEl = root.querySelector('#quick-expense-cat');
        const amountEl = root.querySelector('#quick-expense-amount');
        const noteEl = root.querySelector('#quick-expense-note');
        const cat = catEl ? catEl.value : '';
        const amount = VF.parseAmount(amountEl ? amountEl.value : '');
        if (!cat || !(amount > 0)) {
          VF.toast('Scegli una categoria e inserisci un importo maggiore di zero.', 'err');
          if (amountEl) amountEl.focus();
          return;
        }
        const key = 'expense.' + cat;
        m.expense[cat] = VF.round2((VF.num(m.expense[cat]) || 0) + amount);
        const note = (noteEl && noteEl.value.trim()) || '';
        if (note) {
          const prev = m.notes[key] || '';
          m.notes[key] = prev ? prev + '; ' + note : note;
          const nb = document.querySelector('.note-btn[data-note-key="' + esc(key) + '"]');
          if (nb) { nb.classList.add('has-note'); nb.title = m.notes[key]; }
        }
        if (amountEl) amountEl.value = '';
        if (noteEl) noteEl.value = '';
        VF.persist(); refreshDerived(root);
        VF.toast('Spesa di ' + VF.eur(amount) + ' aggiunta a ' + VF.expenseCat(p, cat).label, 'ok');
      } else if (action === 'add-year-extra') {
        const yd = VF.yearData(p, y);
        yd.extras = yd.extras || [];
        const used = yd.extras.map(function (x) { return x.label; });
        const preferred = ['13ª', '14ª', 'Bonus', 'Premio', 'Extra'];
        let label = 'Extra';
        for (let k = 0; k < preferred.length; k++) if (used.indexOf(preferred[k]) === -1) { label = preferred[k]; break; }
        yd.extras.push({ label: label, amount: 0 });
        VF.persist(); VF.render();
        const labels = document.querySelectorAll('[data-year-extra][data-field="label"]');
        if (labels.length) { const last = labels[labels.length - 1]; last.focus(); last.select(); }
      } else if (action === 'remove-year-extra') {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        const yd = VF.yearData(p, y);
        if (yd.extras && yd.extras[idx]) {
          yd.extras.splice(idx, 1);
          VF.persist(); VF.render();
          VF.toast('Voce annuale rimossa', 'ok');
        }
      }
    },

    onInput: function (e) {
      const t = e.target;
      const root = document.getElementById('view');
      const p = VF.profile(), y = VF.currentYear(p), mi = VF.state.ui.month[p];
      const m = VF.monthData(p, y, mi);

      if (t.matches('input[data-kind]')) {
        const kind = t.getAttribute('data-kind'), id = t.getAttribute('data-id');
        const v = VF.parseAmount(t.value);
        if (kind === 'income') { if (v > 0) m.income[id] = v; else delete m.income[id]; }
        else if (kind === 'expense') { if (v > 0) m.expense[id] = v; else delete m.expense[id]; }
        else if (kind === 'tax') m.tax = v;
        else if (kind === 'ticket') m.ticket = v;
        VF.persist(); refreshDerived(root);
      } else if (t.matches('textarea[data-month-note]')) {
        if (t.value.trim()) m.notes._month = t.value.slice(0, 600); else delete m.notes._month;
        VF.persist();
      } else if (t.matches('input[data-note-key]')) {
        const key = t.getAttribute('data-note-key');
        if (t.value.trim()) m.notes[key] = t.value.slice(0, 600); else delete m.notes[key];
        const block = t.closest('.field-block');
        if (block) {
          const nb = block.querySelector('.note-btn');
          if (nb) { const has = !!m.notes[key]; nb.classList.toggle('has-note', has); nb.title = has ? m.notes[key] : 'Aggiungi una nota'; }
        }
        VF.persist();
      } else if (t.hasAttribute('data-extra-idx')) {
        const idx = parseInt(t.getAttribute('data-extra-idx'), 10);
        const field = t.getAttribute('data-extra-field');
        const ex = m.extra && m.extra[idx];
        if (!ex) return;
        if (field === 'amount') ex.amount = VF.parseAmount(t.value);
        else if (field === 'type') ex.type = t.value === 'income' ? 'income' : 'expense';
        else if (field === 'label') ex.label = t.value;
        else if (field === 'note') ex.note = t.value;
        VF.persist(); refreshDerived(root);
      } else if (t.hasAttribute('data-year-extra')) {
        const idx = parseInt(t.getAttribute('data-year-extra'), 10);
        const field = t.getAttribute('data-field');
        const yd = VF.yearData(p, y);
        const ex = yd.extras && yd.extras[idx];
        if (!ex) return;
        if (field === 'amount') ex.amount = VF.parseAmount(t.value);
        else if (field === 'label') ex.label = t.value;
        VF.persist(); refreshDerived(root);
      }
    },

    onChange: function (e) {
      const t = e.target;
      const p = VF.profile(), y = VF.currentYear(p), mi = VF.state.ui.month[p];
      const m = VF.monthData(p, y, mi);
      if (t.matches('input.amount[data-kind]')) {
        t.value = VF.fmtInput(VF.parseAmount(t.value));
        VF.persist(); refreshDerived(document.getElementById('view'));
      } else if (t.matches('input[data-extra-field="amount"]')) {
        t.value = VF.fmtInput(VF.parseAmount(t.value));
        VF.persist(); refreshDerived(document.getElementById('view'));
      } else if (t.matches('input[data-extra-field="label"]')) {
        const idx = parseInt(t.getAttribute('data-extra-idx'), 10);
        if (m.extra && m.extra[idx]) { if (!t.value.trim()) { t.value = 'Voce extra'; m.extra[idx].label = t.value; VF.persist(); } }
      } else if (t.id === 'quick-expense-amount') {
        t.value = VF.fmtInput(VF.parseAmount(t.value));
        VF.persist();
      } else if (t.matches('input[data-year-extra][data-field="amount"]')) {
        t.value = VF.fmtInput(VF.parseAmount(t.value));
        VF.persist(); refreshDerived(document.getElementById('view'));
      } else if (t.matches('input[data-year-extra][data-field="label"]')) {
        const idx = parseInt(t.getAttribute('data-year-extra'), 10);
        const yd = VF.yearData(p, y);
        if (yd.extras && yd.extras[idx] && !t.value.trim()) { t.value = 'Extra'; yd.extras[idx].label = t.value; VF.persist(); }
      } else if (t.matches('input[data-note-key]')) {
        const key = t.getAttribute('data-note-key');
        if (m.notes[key] != null) { m.notes[key] = m.notes[key].trim(); if (!m.notes[key]) delete m.notes[key]; }
        VF.persist();
      } else if (t.matches('textarea[data-month-note]')) {
        if (m.notes._month != null) { m.notes._month = m.notes._month.trim(); if (!m.notes._month) delete m.notes._month; }
        VF.persist();
      }
    },

    onKeydown: function (e) {
      if (e.key !== 'Enter') return;
      const t = e.target;
      if (t && t.id && t.id.indexOf('extra-') === 0 && t.tagName !== 'BUTTON') {
        e.preventDefault();
        const btn = document.querySelector('[data-action="add-extra"]');
        if (btn) btn.click();
      }
      if (t.id === 'quick-expense-amount') {
        e.preventDefault();
        const btn = document.querySelector('[data-action="add-quick-expense"]');
        if (btn) btn.click();
      }
    }
  };
})();
