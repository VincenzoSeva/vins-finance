/* Vins Finance - piccoli componenti HTML condivisi dalle viste */
(function () {
  const VF = window.VF;
  const esc = VF.esc;
  VF.views = VF.views || {};

  VF.h = {
    badge: function (p, y) {
      return VF.isForecast(p, y)
        ? '<span class="badge badge-forecast">' + VF.icon('sparkles', 13) + ' Previsione</span>'
        : '<span class="badge badge-actual">' + VF.icon('check', 13) + ' Dati reali</span>';
    },

    legend: function (items) {
      return '<div class="legend-inline">' + items.map(function (it) {
        return '<span class="legend-item"><span class="dot" style="background:' + it.color + '"></span>' + esc(it.label) + '</span>';
      }).join('') + '</div>';
    },

    bar: function (ratio, status, color) {
      const pct = Math.max(0, Math.min(100, (VF.num(ratio)) * 100));
      const cls = status ? ' bar--' + status : '';
      return '<div class="bar' + cls + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><span class="bar-fill" style="width:' + pct.toFixed(1) + '%' + (color ? ';background:' + color : '') + '"></span></div>';
    },

    kpi: function (label, value, sub, iconName, tone) {
      return '<article class="kpi ' + (tone || '') + '">' +
        '<div class="kpi-top"><span class="kpi-label">' + esc(label) + '</span><span class="kpi-ico">' + VF.icon(iconName, 18) + '</span></div>' +
        '<div class="kpi-value num">' + value + '</div>' +
        '<div class="kpi-sub">' + (sub || '') + '</div>' +
        '</article>';
    },

    empty: function (iconName, title, text, actionHtml) {
      return '<div class="empty">' +
        '<div class="empty-ico">' + VF.icon(iconName, 26) + '</div>' +
        '<strong>' + esc(title) + '</strong>' +
        '<p>' + esc(text) + '</p>' +
        (actionHtml || '') +
        '</div>';
    },

    monthChips: function (action, activeIdx) {
      return '<div class="month-chips" role="tablist" aria-label="Mese">' + VF.MONTHS_SHORT.map(function (lab, i) {
        return '<button type="button" class="chip month-chip' + (i === activeIdx ? ' is-active' : '') + '" role="tab" aria-selected="' + (i === activeIdx) + '" data-action="' + action + '" data-month="' + i + '">' + lab + '</button>';
      }).join('') + '</div>';
    },

    addYear: function () {
      return '<button type="button" class="year-pill" data-action="add-year" title="Aggiungi nuovo anno" aria-label="Aggiungi nuovo anno">+</button>';
    },

    fieldRow: function (opts) {
      // opts: key, kind, id, label, color, value, note, placeholder, sub, hint
      const key = opts.key;
      const note = opts.note || '';
      const id = 'f-' + opts.kind + '-' + String(opts.id).replace(/[^a-z0-9_-]/gi, '');
      return '<div class="field-block">' +
        '<div class="field-row">' +
        '<span class="dot" style="background:' + opts.color + '"></span>' +
        '<label class="field-label" for="' + id + '">' + esc(opts.label) + (opts.sub ? '<small>' + esc(opts.sub) + '</small>' : '') + '</label>' +
        '<div class="money-input"><span>€</span><input id="' + id + '" class="input amount" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(VF.fmtInput(opts.value)) + '" data-kind="' + opts.kind + '" data-id="' + esc(opts.id) + '"></div>' +
        '<button type="button" class="icon-btn note-btn' + (note ? ' has-note' : '') + '" data-action="toggle-note" data-note-key="' + esc(key) + '" aria-label="Mostra nota" aria-expanded="false" title="' + (note ? esc(note) : 'Aggiungi una nota') + '">' + VF.icon('note', 16) + '</button>' +
        '</div>' +
        '<div class="note-wrap" data-note-wrap="' + esc(key) + '"' + (note ? '' : ' hidden') + '><input type="text" class="input note-input" data-note-key="' + esc(key) + '" value="' + esc(note) + '" placeholder="Nota (es. dentista, regalo, viaggio...)" aria-label="Nota per ' + esc(opts.label) + '" maxlength="300"></div>' +
        (opts.hint ? '<div class="budget-hint" data-budget-hint="' + esc(key) + '">' + opts.hint + '</div>' : '') +
        '</div>';
    }
  };
})();
