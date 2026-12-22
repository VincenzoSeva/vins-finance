/* Vins Finance - import del file Excel originale "entrate_uscite.xlsx" (foglio Vins Finance e Lella Finance) */
(function () {
  const VF = window.VF;

  /* Note (commenti delle celle) presenti nel file originale, indicizzate come riga|colonna */
  const COMMENTS_VINS = {
    '139|R': 'dentista', '139|Z': 'borraccia',
    '140|R': 'dentista', '140|Z': 'caldaia', '140|AA': 'spedizione promo', '140|AB': 'flixbus x ponte 1 maggio',
    '141|Z': 'uovo di pasqua',
    '142|AB': 'sanremo, volo tokyo, flixbus tokyo · biglietto nameless',
    '143|R': 'dentista', '143|Z': 'cande light', '143|AB': 'spese nameless · heymondo',
    '144|AB': 'puglia · flixbus sanremo',
    '145|AA': 'iscrizione + hotel nizza',
    '146|Z': '16,5 asse da stiro',
    '147|Z': 'spese varie differenza',
    '148|Z': 'armadio · roba action',
    '149|Z': 'action · medi market', '149|AB': 'sanremo flix + cannes hotel'
  };

  const COMMENTS_LELLA = {
    '14|Y': 'F24',
    '54|F': '730', '54|Y': 'tassa albo',
    '55|U': 'bollo 6?', '55|X': '13? rullo per bilanciere', '55|Y': 'cerchi per portachiavi',
    '56|F': 'API: 685 lordo', '56|W': 'orecchini', '56|X': 'mese + cavigliere', '56|Y': 'caldaia', '56|Z': 'flixbus ponte 1 maggio',
    '57|O': '44 lenti a contatto: 44? · farmacia: 13?', '57|Y': 'spese per trasferte',
    '58|F': 'Lordo API: 1709 - netto: 1333 · Lordo AVIS: 991 - netto: 772', '58|Y': 'Abbonamento pec 10? · cinema 5?', '58|Z': 'sanremo, volo tokyo, flixbus tokyo',
    '59|O': 'Integratori cistite · Gocce occhi', '59|Y': 'candle light · tari', '59|Z': '90: volo alicante · 11: trasporti milano · 83: assicurazione giappone',
    '60|F': '1000 lordi', '60|O': '44? lenti · 8? fermenti lattici · 16? analisi pipì', '60|Y': 'silkepil', '60|Z': 'flixbus',
    '61|W': 'orecchini', '61|Y': 'Douglas', '61|Z': 'vacanza spagna · 76 toru shirakawa · 255? sanremo · 180? tokyo hotel · 486? spagna',
    '62|F': 'lordi 1.368,35 €', '62|Y': 'appendiabiti · 16,5? asse da stiro',
    '64|Y': 'armadio', '64|Z': 'flixbus', '65|F': '1540 lordi',
    '104|O': 'lenti'
  };

  VF.parseOriginalWorkbook = function (wb) {
    try {
      const vs = wb.Sheets['Vins Finance'];
      const ls = wb.Sheets['Lella Finance'];
      if (!vs && !ls) return { ok: false, error: 'Fogli "Vins Finance" / "Lella Finance" non trovati.' };

      /* Lettura diretta delle celle per riferimento (es. "L7"): indipendente dal range del foglio */
      function cell(ws, col, r) {
        if (!ws) return null;
        const c = ws[col + r];
        if (!c) return null;
        const v = c.v;
        return v == null || v === '' ? null : v;
      }
      function num(ws, col, r) {
        const v = cell(ws, col, r);
        if (typeof v === 'number' && isFinite(v)) return Math.round(v * 100) / 100;
        if (typeof v === 'string') {
          const s = v.replace(/\./g, '').replace(',', '.').replace(/[^\d.\-]/g, '');
          const n = parseFloat(s);
          if (isFinite(n)) return Math.round(n * 100) / 100;
        }
        return null;
      }
      /* Mappa colonna -> chiave nota ("income.stipendio", "expense.spesa", "ticket", "tax"...) */
      function noteColMap(incCols, expCols, extraCols) {
        const map = {};
        Object.keys(incCols || {}).forEach(function (k) { map['income.' + k] = incCols[k]; });
        Object.keys(expCols || {}).forEach(function (k) { map['expense.' + k] = expCols[k]; });
        Object.keys(extraCols || {}).forEach(function (k) { map[k] = extraCols[k]; });
        return map;
      }
      function applyCommentNotes(m, comments, row, colMap) {
        Object.keys(comments).forEach(function (k) {
          const parts = k.split('|');
          if (parseInt(parts[0], 10) !== row) return;
          const col = parts[1];
          Object.keys(colMap).forEach(function (key) {
            if (colMap[key] === col && !m.notes[key]) m.notes[key] = comments[k];
          });
        });
      }

      function finishMonth(m) {
        const out = {};
        if (Object.keys(m.income).length) out.income = m.income;
        if (Object.keys(m.expense).length) out.expense = m.expense;
        if (m.tax) out.tax = Math.round(m.tax * 100) / 100;
        if (m.ticket) out.ticket = Math.round(m.ticket * 100) / 100;
        if (Object.keys(m.notes).length) out.notes = m.notes;
        if (m.extra && m.extra.length) out.extra = m.extra;
        return out;
      }

      const out = {
        version: 1,
        profiles: {
          vins: { name: 'Vins', fullName: 'Vincenzo', years: {} },
          lella: { name: 'Lella', fullName: 'Lella', years: {} }
        },
        startBalances: { vins: 0, lella: 0 },
        budgets: { vins: { total: 0, categories: {} }, lella: { total: 0, categories: {} } }
      };

      if (vs) {
        out.startBalances.vins = num(vs, 'K', 45) || 0;

        function buildVinsYear(firstRow, expCols, stipCol, ticketCol, vintedCol, altreCol, monthNoteCol, extraRows, extraCol, comments) {
          const months = [];
          const colMap = noteColMap(
            { stipendio: stipCol, vinted: vintedCol, altre_entrate: altreCol },
            expCols,
            { ticket: ticketCol }
          );
          for (let i = 0; i < 12; i++) {
            const r = firstRow + i;
            const m = { income: {}, expense: {}, tax: 0, ticket: 0, notes: {}, extra: [] };
            const st = num(vs, stipCol, r); if (st) m.income.stipendio = st;
            if (vintedCol) { const v = num(vs, vintedCol, r); if (v) m.income.vinted = v; }
            if (altreCol) { const v = num(vs, altreCol, r); if (v) m.income.altre_entrate = v; }
            Object.keys(expCols).forEach(function (k) { const v = num(vs, expCols[k], r); if (v) m.expense[k] = v; });
            if (ticketCol) { const t = num(vs, ticketCol, r); if (t) m.ticket = t; }
            if (monthNoteCol) { const n = cell(vs, monthNoteCol, r); if (n) m.notes._month = String(n); }
            if (comments) applyCommentNotes(m, comments, r, colMap);
            months.push(finishMonth(m));
          }
          const extras = [];
          if (extraRows && extraCol) {
            ['13ª', '14ª'].forEach(function (label, idx) {
              const v = num(vs, extraCol, extraRows[idx]);
              if (v) extras.push({ label: label, amount: v });
            });
          }
          return { months: months, extras: extras };
        }

        const e2023 = { spesa: 'M', affitto: 'O', luce: 'R', gas: 'S', internet: 'Z', telefono: 'AB', altro: 'AC' };
        const y23 = buildVinsYear(7, e2023, 'L', 'AF', null, null, null, [19, 20], 'L', null);
        out.profiles.vins.years['2023'] = { status: 'actual', months: y23.months, extras: y23.extras };

        const e2024 = { spesa: 'AB', affitto: 'AC', luce: 'AD', gas: 'AE', internet: 'AF', spese_mediche: 'AG', telefono: 'AH', altro: 'AI', 'vacanze-viaggi': 'AJ' };
        const y24 = buildVinsYear(48, e2024, 'Z', 'AM', null, null, null, [60, 61], 'Z', null);
        out.profiles.vins.years['2024'] = { status: 'actual', months: y24.months, extras: y24.extras };

        const e2025 = { spesa: 'J', affitto: 'K', luce: 'L', gas: 'M', 'cibo_fuori-ecc': 'N', internet: 'O', acqua: 'P', tari: 'Q', spese_mediche: 'R', telefono: 'S', trasporti: 'T', regali: 'U', tecnologia: 'V', barbiere: 'W', vestiti: 'X', sport: 'Y', altro: 'Z', 'vacanze-viaggi': 'AB' };
        const y25 = buildVinsYear(78, e2025, 'I', 'AE', null, null, 'G', [90, 91], 'I', null);
        out.profiles.vins.years['2025'] = { status: 'actual', months: y25.months, extras: y25.extras };

        const e2026 = { spesa: 'J', affitto: 'K', luce: 'L', gas: 'M', 'cibo_fuori-ecc': 'N', internet: 'O', acqua: 'P', tari: 'Q', spese_mediche: 'R', telefono: 'S', trasporti: 'T', regali: 'U', tecnologia: 'V', barbiere: 'W', vestiti: 'X', sport: 'Y', altro: 'Z', pkmn: 'AA', 'vacanze-viaggi': 'AB' };
        const y26 = buildVinsYear(138, e2026, 'I', 'AE', 'AG', null, null, [150, 151], 'I', COMMENTS_VINS);
        out.profiles.vins.years['2026'] = { status: 'actual', months: y26.months, extras: y26.extras };

        const y27 = buildVinsYear(197, e2026, 'I', 'AE', null, 'AG', null, null, null, null);
        out.profiles.vins.years['2027'] = { status: 'forecast', months: y27.months, extras: [] };
      }

      if (ls) {
        const expCols = { spesa: 'H', affitto: 'I', luce: 'J', gas: 'K', 'cibo_fuori-ecc': 'L', internet: 'M', acqua: 'N', spese_mediche: 'O', telefono: 'P', trasporti: 'Q', regali: 'R', parrucchiere: 'S', tecnologia: 'T', commercialista: 'U', psicologa: 'V', vestiti: 'W', sport: 'X', altro: 'Y', 'vacanze-viaggi': 'Z' };
        function buildLellaYear(firstRow, taxCol, incCols) {
          const months = [];
          const colMap = noteColMap(incCols, expCols, { tax: taxCol });
          for (let i = 0; i < 12; i++) {
            const r = firstRow + i;
            const m = { income: {}, expense: {}, tax: 0, ticket: 0, notes: {}, extra: [] };
            Object.keys(incCols).forEach(function (k) { const v = num(ls, incCols[k], r); if (v) m.income[k] = v; });
            const t = num(ls, taxCol, r); if (t) m.tax = t;
            Object.keys(expCols).forEach(function (k) { const v = num(ls, expCols[k], r); if (v) m.expense[k] = v; });
            applyCommentNotes(m, COMMENTS_LELLA, r, colMap);
            months.push(finishMonth(m));
          }
          return months;
        }
        const inc2425 = { stipendio_lordo: 'D', entrate_nonna: 'E', altre_entrate: 'F', entrate_genitori: 'G' };
        out.profiles.lella.years['2024'] = { status: 'actual', months: buildLellaYear(4, 'B', inc2425), extras: [] };
        out.profiles.lella.years['2025'] = { status: 'actual', months: buildLellaYear(54, 'B', inc2425), extras: [] };
        const inc2026 = { stipendio_lordo: 'E', altre_entrate: 'F', entrate_genitori: 'G' };
        out.profiles.lella.years['2026'] = { status: 'forecast', months: buildLellaYear(104, 'C', inc2026), extras: [] };
      }

      return { ok: true, state: out };
    } catch (err) {
      return { ok: false, error: 'Errore nella lettura del file originale: ' + err.message };
    }
  };
})();
