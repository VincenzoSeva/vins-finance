/* Vins Finance - vista Budget (tetti mensili per categoria e totale, avvisi 80% / 100%) */
(function () {
  const VF = window.VF, esc = VF.esc;
  VF.views = VF.views || {};

  const STATUS = {
    unset: { badge: 'badge-muted', label: 'Senza limite' },
    ok: { badge: 'badge-ok', label: 'OK' },
    warn: { badge: 'badge-warn', label: 'Attenzione ≥ 80%' },
    over: { badge: 'badge-over', label: 'Superato 100%' }
  };

  function metaText(r) {
    if (!(r.limit > 0)) return 'Speso ' + VF.eur(r.spent) + ' · nessun limite impostato';
    if (r.remaining >= 0) return 'Speso ' + VF.eur(r.spent) + ' di ' + VF.eur(r.limit) + ' · restano ' + VF.eur(r.remaining);
    return 'Speso ' + VF.eur(r.spent) + ' di ' + VF.eur(r.limit) + ' · superato di ' + VF.eur(-r.remaining);
  }

  function setBar(el, ratio, status) {
    if (!el) return;
    const pct = Math.max(0, Math.min(100, (VF.num(ratio)) * 100));
    el.className = 'bar' + (status === 'ok' || status === 'warn' || status === 'over' ? ' bar--' + status : '');
    el.innerHTML = '<span class="bar-fill" style="width:' + pct.toFixed(1) + '%"></span>';
  }

  function setBadge(el, status) {
    if (!el) return;
    const s = STATUS[status] || STATUS.unset;
    el.className = 'badge ' + s.badge + ' budget-status';
    el.textContent = s.label;
  }

  function allAlerts(sum) {
    const list = sum.alerts.slice();
    if (sum.total.limit > 0 && (sum.total.status === 'warn' || sum.total.status === 'over')) {
      list.unshift({ label: 'Totale mese', color: '#e2e8f0', spent: sum.total.spent, limit: sum.total.limit, ratio: sum.total.ratio, status: sum.total.status, remaining: sum.total.remaining, isTotal: true });
    }
    return list.sort(function (a, b) { return b.ratio - a.ratio; });
  }

  function alertsHtml(p, y, bm) {
    const sum = VF.budgetSummary(p, y, bm);
    const monthLabel = VF.MONTHS_CAP[bm] + ' ' + y;
    if (!sum.hasAny) {
      return '<div class="callout"><span class="callout-ico">' + VF.icon('budget', 18) + '</span>' +
        '<div class="grow"><strong>Nessun budget impostato</strong><p>Imposta un limite totale o per categoria. Gli avvisi scattano quando la spesa raggiunge l\'80% del tetto e quando lo supera.</p></div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="suggest-budget">' + VF.icon('sparkles', 15) + ' Suggerisci dai dati</button></div>';
    }
    const alerts = allAlerts(sum);
    if (!alerts.length) {
      return '<div class="callout callout--ok"><span class="callout-ico">' + VF.icon('check', 18) + '</span>' +
        '<div class="grow"><strong>Nessun avviso · ' + esc(monthLabel) + '</strong><p>Tutte le voci con un limite sono sotto l\'80% del tetto.</p></div></div>';
    }
    const anyOver = alerts.some(function (a) { return a.status === 'over'; });
    const items = alerts.map(function (r) {
      const over = r.status === 'over';
      return '<li class="alert-line ' + (over ? 'is-over' : 'is-warn') + '">' +
        '<span class="dot" style="background:' + r.color + '"></span>' +
        '<span class="alert-name">' + esc(r.label) + '</span>' +
        '<span class="alert-val num">' + VF.eur(r.spent) + ' / ' + VF.eur(r.limit) + ' · ' + VF.pct(r.ratio) + '</span>' +
        '<span class="badge ' + (over ? 'badge-over' : 'badge-warn') + '">' + (over ? 'Superato' : 'Attenzione') + '</span></li>';
    }).join('');
    return '<div class="callout callout--' + (anyOver ? 'bad' : 'warn') + '"><span class="callout-ico">' + VF.icon('alert', 18) + '</span>' +
      '<div class="grow"><strong>Avvisi budget · ' + esc(monthLabel) + ' · ' + alerts.length + (alerts.length === 1 ? ' voce' : ' voci') + ' da controllare</strong>' +
      '<ul class="alert-list">' + items + '</ul></div></div>';
  }

  function catTotalLimit(p) {
    const b = VF.budgetOf(p);
    let t = 0;
    Object.keys(b.categories || {}).forEach(function (k) { t += VF.num(b.categories[k]); });
    return VF.round2(t);
  }

  function rowHtml(c, spent, limit, showAll) {
    const status = limit > 0 ? (spent > limit + 0.004 ? 'over' : (spent / limit >= 0.8 ? 'warn' : 'ok')) : 'unset';
    const ratio = limit > 0 ? spent / limit : 0;
    const remaining = limit > 0 ? VF.round2(limit - spent) : null;
    const s = STATUS[status];
    return '<div class="budget-row" data-budget-row="' + esc(c.id) + '">' +
      '<div class="budget-info">' +
        '<div class="budget-line"><span class="dot" style="background:' + c.color + '"></span><span class="budget-name">' + esc(c.label) + '</span>' +
        '<span class="badge ' + s.badge + ' budget-status" data-budget-status>' + s.label + '</span></div>' +
        '<div class="budget-meta" data-budget-meta>' + esc(metaText({ spent: spent, limit: limit, remaining: remaining })) + '</div>' +
        VF.h.bar(ratio, status) +
      '</div>' +
      '<div class="budget-limit"><div class="money-input"><span>€</span>' +
        '<input class="input amount" type="text" inputmode="decimal" autocomplete="off" placeholder="—" data-budget-cat="' + esc(c.id) + '" value="' + esc(VF.fmtInput(limit)) + '" aria-label="Limite mensile per ' + esc(c.label) + '"></div>' +
        (limit > 0 ? '<button type="button" class="icon-btn icon-btn--danger budget-clear" data-action="clear-budget-cat" data-cat="' + esc(c.id) + '" title="Rimuovi limite" aria-label="Rimuovi limite per ' + esc(c.label) + '">' + VF.icon('close', 15) + '</button>' : '') +
      '</div>' +
      '</div>';
  }

  function renderCategorie(p, y, bm) {
    const sum = VF.budgetSummary(p, y, bm);
    const b = VF.budgetOf(p);
    const showAll = !!VF.state.ui.showAllCats;
    const cats = VF.EXPENSE[p];
    const visible = sum.rows.filter(function (r) { return showAll || r.limit > 0 || r.spent > 0; });
    const hiddenCount = cats.length - visible.length;
    const rowsHtml = visible.length
      ? visible.map(function (r) { return rowHtml(r, r.spent, r.limit, showAll); }).join('')
      : '<div class="empty"><div class="empty-ico">' + VF.icon('budget', 24) + '</div><strong>Nessuna categoria attiva in ' + VF.MONTHS_CAP[bm] + ' ' + y + '</strong><p>Mostra tutte le categorie per impostare un tetto anche su voci non ancora usate questo mese.</p>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="toggle-all-cats">Mostra tutte le categorie</button></div>';
    return '<div id="budget-alerts">' + alertsHtml(p, y, bm) + '</div>' +
      '<section class="card">' +
        '<div class="card-head"><div><h2 class="card-title">Tetti per categoria</h2>' +
        '<p class="card-sub">Limiti mensili ricorrenti · confronto con ' + VF.MONTHS_CAP[bm] + ' ' + y + '</p></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="toggle-all-cats" aria-pressed="' + showAll + '">' + (showAll ? 'Mostra solo categorie attive' : 'Mostra tutte' + (hiddenCount > 0 ? ' (' + cats.length + ')' : '')) + '</button></div>' +
        '<div class="budget-list">' + rowsHtml + '</div>' +
        '<div class="budget-foot"><span>Totale tetti per categoria: <strong class="num" id="budget-cat-total">' + VF.eur(catTotalLimit(p)) + '</strong></span>' +
        '<span class="muted small">I tetti sono mensili e valgono per tutti i mesi; il confronto usa il mese selezionato.</span></div>' +
      '</section>';
  }

  function totalProgressHtml(total) {
    const s = STATUS[total.status] || STATUS.unset;
    const ratio = total.limit > 0 ? total.ratio : 0;
    const pct = VF.pct(ratio);
    const meta = total.limit > 0
      ? (total.remaining >= 0 ? 'Speso ' + VF.eur(total.spent) + ' di ' + VF.eur(total.limit) + ' · restano ' + VF.eur(total.remaining) : 'Speso ' + VF.eur(total.spent) + ' di ' + VF.eur(total.limit) + ' · superato di ' + VF.eur(-total.remaining))
      : 'Speso ' + VF.eur(total.spent) + ' · nessun limite complessivo impostato';
    return '<div class="total-progress-top"><span class="badge ' + s.badge + '">' + s.label + '</span><strong class="num">' + pct + '</strong></div>' +
      VF.h.bar(ratio, total.limit > 0 ? total.status : 'unset') +
      '<p class="budget-meta">' + esc(meta) + '</p>';
  }

  function renderTotale(p, y, bm) {
    const sum = VF.budgetSummary(p, y, bm);
    const t = sum.total;
    const totalLimit = t.limit;
    const spent = t.spent;
    const remaining = totalLimit > 0 ? VF.round2(totalLimit - spent) : 0;
    return '<div id="budget-alerts">' + alertsHtml(p, y, bm) + '</div>' +
      '<section class="card total-budget-card" id="budget-total-card">' +
        '<div class="card-head"><div><h2 class="card-title">Limite totale mensile</h2>' +
        '<p class="card-sub">Un unico tetto per tutte le uscite di ' + VF.MONTHS_CAP[bm] + ' ' + y + ' (categorie + voci extra)</p></div></div>' +
        '<div class="total-grid">' +
          '<div class="total-stat"><span class="stat-label">Speso nel mese</span><strong class="num total-big neg" id="budget-total-spent">' + VF.eur(spent) + '</strong></div>' +
          '<div class="total-stat"><label class="stat-label" for="budget-total-input">Limite mensile</label>' +
            '<div class="money-input money-input--lg"><span>€</span><input id="budget-total-input" class="input amount" type="text" inputmode="decimal" autocomplete="off" placeholder="0" data-budget-total="1" value="' + esc(VF.fmtInput(totalLimit)) + '" aria-label="Limite totale mensile"></div></div>' +
          '<div class="total-stat"><span class="stat-label">' + (totalLimit > 0 && remaining < 0 ? 'Superamento' : 'Residuo disponibile') + '</span><strong class="num total-big ' + (totalLimit > 0 ? (remaining < 0 ? 'neg' : 'pos') : '') + '" id="budget-total-remaining">' + (totalLimit > 0 ? VF.eur(Math.abs(remaining)) : '—') + '</strong></div>' +
        '</div>' +
        '<div class="total-progress" id="budget-total-progress">' + totalProgressHtml(t) + '</div>' +
        '<p class="chart-note">Il limite totale controlla la somma di tutte le uscite del mese. Avviso giallo da 80% del tetto, rosso oltre il 100%.</p>' +
      '</section>' +
      '<section class="card">' +
        '<div class="card-head"><div><h2 class="card-title">Come funzionano gli avvisi</h2></div></div>' +
        '<div class="rules-grid">' +
          '<div class="rule-item"><span class="badge badge-ok">OK</span><p>Spesa sotto l\'80% del limite impostato.</p></div>' +
          '<div class="rule-item"><span class="badge badge-warn">Attenzione ≥ 80%</span><p>Hai raggiunto o superato l\'80% del tetto mensile.</p></div>' +
          '<div class="rule-item"><span class="badge badge-over">Superato 100%</span><p>La spesa del mese ha superato il limite.</p></div>' +
          '<div class="rule-item"><span class="badge badge-muted">Senza limite</span><p>Nessun tetto impostato: la voce è solo monitorata.</p></div>' +
        '</div>' +
        '<p class="hint-text">' + VF.icon('info', 13) + ' I tetti si applicano a ogni mese; gli avvisi nella Dashboard e nel Budget usano il mese di confronto scelto qui sopra. I budget non vengono esportati nel file Excel originale, ma sono inclusi nel backup JSON e nel foglio Excel esportato dall\'app.</p>' +
      '</section>';
  }

  function refreshRow(root, p, y, bm, catId) {
    const row = root.querySelector('[data-budget-row="' + (window.CSS && CSS.escape ? CSS.escape(catId) : catId) + '"]');
    if (!row) return;
    const sum = VF.budgetSummary(p, y, bm);
    const r = sum.rows.find(function (x) { return x.id === catId; });
    if (!r) return;
    const status = r.status;
    const s = STATUS[status];
    const badgeEl = row.querySelector('[data-budget-status]');
    if (badgeEl) { badgeEl.className = 'badge ' + s.badge + ' budget-status'; badgeEl.textContent = s.label; }
    const metaEl = row.querySelector('[data-budget-meta]');
    if (metaEl) metaEl.textContent = metaText(r);
    setBar(row.querySelector('.bar'), r.ratio, status);
    const clearBtn = row.querySelector('.budget-clear');
    const has = r.limit > 0;
    if (clearBtn && has) clearBtn.hidden = false;
    else if (!clearBtn && has) {
      const wrap = row.querySelector('.budget-limit');
      if (wrap) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'icon-btn icon-btn--danger budget-clear';
        b.setAttribute('data-action', 'clear-budget-cat'); b.setAttribute('data-cat', catId);
        b.title = 'Rimuovi limite'; b.setAttribute('aria-label', 'Rimuovi limite');
        b.innerHTML = VF.icon('close', 15);
        wrap.appendChild(b);
      }
    } else if (clearBtn && !has) clearBtn.remove();
  }

  function refreshAlerts(root, p, y, bm) {
    const el = root.querySelector('#budget-alerts');
    if (el) el.innerHTML = alertsHtml(p, y, bm);
    const catTot = root.querySelector('#budget-cat-total');
    if (catTot) catTot.textContent = VF.eur(catTotalLimit(p));
  }

  function refreshTotal(root, p, y, bm) {
    const sum = VF.budgetSummary(p, y, bm);
    const t = sum.total;
    const spentEl = root.querySelector('#budget-total-spent');
    if (spentEl) spentEl.textContent = VF.eur(t.spent);
    const remEl = root.querySelector('#budget-total-remaining');
    if (remEl) {
      if (t.limit > 0) { remEl.textContent = VF.eur(Math.abs(t.remaining)); remEl.className = 'num total-big ' + (t.remaining < 0 ? 'neg' : 'pos'); }
      else { remEl.textContent = '—'; remEl.className = 'num total-big'; }
    }
    const card = root.querySelector('#budget-total-card');
    if (card) {
      const stat = card.querySelectorAll('.total-stat .stat-label');
      if (stat && stat[2]) stat[2].textContent = (t.limit > 0 && t.remaining < 0) ? 'Superamento' : 'Residuo disponibile';
    }
    const prog = root.querySelector('#budget-total-progress');
    if (prog) prog.innerHTML = totalProgressHtml(t);
  }

  VF.views.budget = {
    render: function () {
      const p = VF.profile(), meta = VF.PROFILES[p], y = VF.currentYear(p), bm = VF.state.ui.budgetMonth[p];
      const years = VF.years(p);
      const sum = VF.budgetSummary(p, y, bm);
      const tab = VF.state.ui.budgetTab === 'totale' ? 'totale' : 'categorie';
      const yearBtns = years.map(function (yr) {
        return '<button type="button" class="year-pill' + (yr === y ? ' is-active' : '') + '" data-action="set-year" data-year="' + yr + '" aria-pressed="' + (yr === y) + '">' + yr + '</button>';
      }).join('') + VF.h.addYear();
      return '' +
        '<div class="view-head">' +
          '<div><div class="eyebrow">' + esc(meta.fullName) + ' · Budget</div><h1>Budget mensile</h1>' +
          '<p>Tetti di spesa e avvisi automatici all\'80% e oltre il 100%.</p></div>' +
          '<div class="head-side"><div class="year-bar" role="group" aria-label="Anno di confronto">' + yearBtns + '</div></div>' +
        '</div>' +
        '<section class="card budget-toolbar">' +
          '<div class="budget-toolbar-row">' +
            '<div class="seg" role="tablist" aria-label="Tipo di budget">' +
              '<button type="button" role="tab" aria-selected="' + (tab === 'categorie') + '" class="' + (tab === 'categorie' ? 'is-active' : '') + '" data-action="set-budget-tab" data-budget-tab="categorie">Per categoria</button>' +
              '<button type="button" role="tab" aria-selected="' + (tab === 'totale') + '" class="' + (tab === 'totale' ? 'is-active' : '') + '" data-action="set-budget-tab" data-budget-tab="totale">Totale mese</button>' +
            '</div>' +
            '<div class="budget-actions">' +
              '<button type="button" class="btn btn-ghost btn-sm" data-action="suggest-budget" title="Media mensile dei mesi reali, arrotondata">' + VF.icon('sparkles', 15) + ' Suggerisci dai dati</button>' +
              '<button type="button" class="btn btn-ghost btn-sm btn-ghost--danger" data-action="clear-budget"' + (!sum.hasAny ? ' disabled' : '') + '>' + VF.icon('reset', 15) + ' Azzera</button>' +
            '</div>' +
          '</div>' +
          '<div class="month-row"><span class="month-label">Mese di confronto</span>' + VF.h.monthChips('set-budget-month', bm) + '</div>' +
        '</section>' +
        (tab === 'categorie' ? renderCategorie(p, y, bm) : renderTotale(p, y, bm));
    },

    onClick: function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const root = document.getElementById('view');
      const p = VF.profile();
      if (action === 'set-budget-tab') {
        VF.state.ui.budgetTab = btn.getAttribute('data-budget-tab') === 'totale' ? 'totale' : 'categorie';
        VF.persist(); VF.render();
      } else if (action === 'set-budget-month') {
        const idx = parseInt(btn.getAttribute('data-month'), 10);
        if (idx >= 0 && idx <= 11) { VF.state.ui.budgetMonth[p] = idx; VF.persist(); VF.render(); }
      } else if (action === 'toggle-all-cats') {
        VF.state.ui.showAllCats = !VF.state.ui.showAllCats; VF.persist(); VF.render();
      } else if (action === 'clear-budget-cat') {
        const cat = btn.getAttribute('data-cat');
        const b = VF.budgetOf(p);
        if (b.categories && b.categories[cat] != null) {
          delete b.categories[cat]; VF.persist(); VF.render();
          VF.toast('Limite rimosso per ' + VF.expenseCat(p, cat).label, 'ok');
        }
      } else if (action === 'suggest-budget') {
        const s = VF.suggestBudgets(p);
        const ids = Object.keys(s.categories);
        if (!ids.length) { VF.toast('Nessun dato storico disponibile per suggerire un budget.', 'err'); return; }
        const has = VF.budgetSummary(p, VF.currentYear(p), VF.state.ui.budgetMonth[p]).hasAny;
        VF.confirm({
          title: 'Suggerisci budget dai dati',
          message: '<p>Proposta calcolata sulla <strong>media mensile dei mesi reali</strong> (arrotondata per eccesso):</p>' +
            '<ul class="confirm-list">' + ids.map(function (id) { return '<li><span>' + esc(VF.expenseCat(p, id).label) + '</span><strong class="num">' + VF.eur(s.categories[id]) + '</strong></li>'; }).join('') +
            '<li class="confirm-total"><span>Totale mese</span><strong class="num">' + VF.eur(s.total) + '</strong></li></ul>' +
            (has ? '<p class="muted small">I tetti attuali di ' + esc(VF.PROFILES[p].fullName) + ' verranno sostituiti.</p>' : ''),
          confirmLabel: 'Applica proposta',
          onConfirm: function () {
            VF.state.budgets[p] = { total: VF.round2(s.total), categories: VF.clone(s.categories) };
            VF.persist(); VF.render();
            VF.toast('Budget aggiornato con la proposta', 'ok');
          }
        });
      } else if (action === 'clear-budget') {
        const b = VF.budgetOf(p);
        const has = (b.total > 0) || Object.keys(b.categories || {}).length > 0;
        if (!has) return;
        VF.confirm({
          title: 'Azzerare il budget?',
          message: '<p>Verranno rimossi il limite totale e tutti i tetti per categoria di <strong>' + esc(VF.PROFILES[p].fullName) + '</strong>.</p>',
          confirmLabel: 'Azzera budget', danger: true,
          onConfirm: function () {
            VF.state.budgets[p] = { total: 0, categories: {} };
            VF.persist(); VF.render();
            VF.toast('Budget azzerato', 'ok');
          }
        });
      }
    },

    onInput: function (e) {
      const t = e.target;
      const root = document.getElementById('view');
      const p = VF.profile(), y = VF.currentYear(p), bm = VF.state.ui.budgetMonth[p];
      if (t.matches('input[data-budget-cat]')) {
        const id = t.getAttribute('data-budget-cat');
        const v = VF.parseAmount(t.value);
        const cats = VF.budgetOf(p).categories;
        if (v > 0) cats[id] = v; else delete cats[id];
        VF.persist();
        refreshRow(root, p, y, bm, id);
        refreshAlerts(root, p, y, bm);
      } else if (t.matches('input[data-budget-total]')) {
        const v = VF.parseAmount(t.value);
        VF.budgetOf(p).total = v;
        VF.persist();
        refreshTotal(root, p, y, bm);
        refreshAlerts(root, p, y, bm);
      }
    },

    onChange: function (e) {
      const t = e.target;
      if (t.matches('input[data-budget-cat], input[data-budget-total]')) {
        t.value = VF.fmtInput(VF.parseAmount(t.value));
        VF.persist();
        VF.render();
      }
    }
  };
})();
