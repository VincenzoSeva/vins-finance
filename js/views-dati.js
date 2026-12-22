/* Vins Finance - vista Dati & Backup */
(function () {
  const VF = window.VF, esc = VF.esc;
  VF.views = VF.views || {};

  function yearsBlock(q) {
    const meta = VF.PROFILES[q];
    const years = VF.years(q);
    const rows = years.map(function (y) {
      const yd = VF.yearData(q, y);
      const forecast = yd.status === 'forecast';
      const canDelete = forecast && years.length > 1;
      return '<li class="year-row">' +
        '<div class="year-row-main"><strong class="num">' + y + '</strong>' + VF.h.badge(q, y) + '</div>' +
        '<div class="year-row-actions">' +
          '<button type="button" class="btn btn-ghost btn-xs" data-action="toggle-year-status" data-profile="' + q + '" data-year="' + y + '" title="' + (forecast ? 'Segna come dati reali' : 'Segna come previsione') + '">' + (forecast ? 'Segna come reale' : 'Segna come previsione') + '</button>' +
          (canDelete ? '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-year" data-profile="' + q + '" data-year="' + y + '" title="Elimina anno di previsione" aria-label="Elimina anno ' + y + '">' + VF.icon('trash', 15) + '</button>' : '') +
        '</div></li>';
    }).join('');
    const maxYear = Math.max.apply(null, years.map(Number));
    const options = years.map(function (y) { return '<option value="' + y + '">' + y + (VF.isForecast(q, y) ? ' (previsione)' : ' (reali)') + '</option>'; }).join('');
    return '<div class="year-profile">' +
      '<div class="year-profile-head"><span class="avatar avatar--sm" style="background:' + meta.accent + '">' + meta.avatar + '</span><div><strong>' + esc(meta.fullName) + '</strong><span class="muted small"> · ' + years.length + ' anni</span></div></div>' +
      '<ul class="year-list">' + rows + '</ul>' +
      '<div class="add-year">' +
        '<div class="select-field"><label for="add-year-num-' + q + '">Nuovo anno</label><input id="add-year-num-' + q + '" class="input" type="number" min="2024" max="2100" step="1" inputmode="numeric" data-add-year-num="' + q + '" value="' + (maxYear + 1) + '"></div>' +
        '<div class="select-field"><label for="add-year-from-' + q + '">Copia valori da</label><select id="add-year-from-' + q + '" class="select" data-add-year-from="' + q + '"><option value="">Anno vuoto</option>' + options + '</select></div>' +
        '<button type="button" class="btn btn-ghost btn-sm add-year-btn" data-action="add-year" data-profile="' + q + '">' + VF.icon('plus', 15) + ' Aggiungi</button>' +
      '</div>' +
      '<p class="hint-text">L\'anno aggiunto nasce come <strong>Previsione</strong>. Con “Copia valori” vengono copiati importi e voci extra dell\'anno scelto, senza note.</p>' +
      '</div>';
  }

  VF.views.dati = {
    render: function () {
      const p = VF.profile(), meta = VF.PROFILES[p], y = VF.currentYear(p);
      const cur = VF.state.startBalances[p];
      const sizeKb = (new Blob([JSON.stringify(VF.state)]).size / 1024).toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      const savedAt = VF.lastSavedAt ? VF.lastSavedAt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—';
      return '' +
        '<div class="view-head">' +
          '<div><div class="eyebrow">' + esc(meta.fullName) + ' · Dati</div><h1>Dati &amp; Backup</h1><p>Salvataggio locale, export/import e gestione degli anni.</p></div>' +
        '</div>' +
        '<div class="data-grid">' +
          '<section class="card">' +
            '<div class="card-head"><span class="card-ico">' + VF.icon('download', 20) + '</span><div><h2 class="card-title">Backup JSON</h2><p class="card-sub">Copia completa di dati, budget, simulazioni e impostazioni</p></div></div>' +
            '<p class="card-text">Il file JSON contiene tutto lo stato dell\'app per entrambi i profili. Usalo per trasferire i dati su un altro computer o prima di modifiche importanti.</p>' +
            '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-action="export-json">' + VF.icon('download', 16) + ' Esporta JSON</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="import-json">' + VF.icon('upload', 16) + ' Importa JSON</button></div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-head"><span class="card-ico">' + VF.icon('file', 20) + '</span><div><h2 class="card-title">Excel (.xlsx)</h2><p class="card-sub">Fogli leggibili + foglio nascosto per il ripristino</p></div></div>' +
            '<p class="card-text">L\'export crea un file Excel con Riepilogo, un foglio per ogni profilo/anno, Budget e un foglio <code>_dati</code> nascosto. L\'import accetta il backup Excel dell\'app oppure il file originale <code>entrate_uscite.xlsx</code>.</p>' +
            '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-action="export-excel">' + VF.icon('download', 16) + ' Esporta Excel</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="import-excel">' + VF.icon('upload', 16) + ' Importa Excel</button></div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-head"><span class="card-ico">' + VF.icon('wallet', 20) + '</span><div><h2 class="card-title">Saldo iniziale</h2><p class="card-sub">Saldo di partenza al 31/12/2023 per ' + esc(meta.fullName) + '</p></div></div>' +
            '<p class="card-text">È il saldo da cui parte il calcolo del saldo cumulato. Per Vins corrisponde ai 10.300 € a fine 2023 del foglio originale; per Lella è 0.</p>' +
            '<div class="balance-edit"><div class="money-input money-input--lg"><span>€</span><input class="input amount" type="text" inputmode="decimal" autocomplete="off" data-start-balance="1" value="' + esc(VF.fmtInput(cur)) + '" aria-label="Saldo iniziale"></div>' +
            '<div class="balance-preview"><span>Saldo cumulato a fine ' + y + '</span><strong class="num" data-balance-preview>' + VF.eur(VF.cumulativeEnd(p, y)) + '</strong></div></div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-head"><span class="card-ico">' + VF.icon('info', 20) + '</span><div><h2 class="card-title">Informazioni</h2><p class="card-sub">Salvataggio locale nel browser</p></div></div>' +
            '<dl class="info-list">' +
              '<div><dt>Salvataggio</dt><dd>Automatico in localStorage</dd></div>' +
              '<div><dt>Ultimo salvataggio</dt><dd class="num" id="data-last-saved">' + savedAt + '</dd></div>' +
              '<div><dt>Dimensione dati</dt><dd class="num">' + sizeKb + ' KB</dd></div>' +
              '<div><dt>Origine dati</dt><dd>entrate_uscite.xlsx</dd></div>' +
              '<div><dt>Funzionamento</dt><dd>Offline · nessun server, nessun account</dd></div>' +
              '<div><dt>Versione</dt><dd>1.0 · Vins Finance</dd></div>' +
            '</dl>' +
            '<p class="hint-text">' + VF.icon('info', 13) + ' I dati restano su questo dispositivo e nel browser. Se cancelli i dati del sito, disinstalli il browser o usi la modalità privata, potresti perderli: esporta un backup JSON di tanto in tanto.</p>' +
          '</section>' +
        '</div>' +
        (function () {
          if (!(VF.Sync && VF.Sync.enabled)) {
            return '<section class="card danger-card">' +
              '<div class="card-head"><span class="card-ico card-ico--danger">' + VF.icon('alert', 20) + '</span><div><h2 class="card-title">Sincronizzazione cloud</h2><p class="card-sub">Non configurata</p></div></div>' +
              '<div class="callout"><span class="callout-ico">' + VF.icon('alert', 16) + '</span><div class="grow"><strong>Sincronizzazione non configurata</strong><p>Copia <code>js/sync-config.example.js</code> in <code>js/sync-config.js</code> e inserisci URL e chiave anonima di Supabase.</p></div></div>' +
              '</section>';
          }
          const signedIn = VF.Sync.isSignedIn();
          return '<section class="card">' +
            '<div class="card-head"><span class="card-ico">' + VF.icon('cloud', 20) + '</span><div><h2 class="card-title">Sincronizzazione cloud</h2><p class="card-sub">Tieni i dati aggiornati su cellulare e PC</p></div></div>' +
            '<p class="card-text">Accedi con lo stesso account su tutti i dispositivi. Le modifiche si salvano automaticamente.</p>' +
            (signedIn
              ? '<div id="sync-logged"><p class="muted small">Connesso come <strong id="sync-user-email">' + esc(VF.Sync.user.email) + '</strong></p>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-action="sync-now">Sincronizza ora</button> ' +
                '<button type="button" class="btn btn-ghost btn-sm btn-ghost--danger" data-action="sync-logout">Esci</button>' +
                '<p id="sync-last" class="muted small">Ultimo sincronizzazione: —</p></div>'
              : '<div id="sync-login"><div class="fields-grid">' +
                '<div class="field-block"><input id="sync-email" class="input" type="email" placeholder="email@example.com"></div>' +
                '<div class="field-block"><input id="sync-password" class="input" type="password" placeholder="Password"></div>' +
                '<div class="field-block" style="grid-column:1/-1;display:flex;gap:8px;">' +
                '<button type="button" class="btn btn-primary" data-action="sync-login">Accedi</button> ' +
                '<button type="button" class="btn btn-ghost" data-action="sync-signup">Crea account</button>' +
                '</div></div></div>'
            ) +
            '</section>';
        })() +
        '<section class="card years-card">' +
          '<div class="card-head"><span class="card-ico">' + VF.icon('calendar', 20) + '</span><div><h2 class="card-title">Anni e stato dati</h2><p class="card-sub">Anni reali e di previsione per Vins e Lella · aggiungi o rimuovi anni</p></div></div>' +
          '<div class="year-profiles">' + yearsBlock('vins') + yearsBlock('lella') + '</div>' +
        '</section>' +
        '<section class="card danger-card">' +
          '<div class="card-head"><span class="card-ico card-ico--danger">' + VF.icon('reset', 20) + '</span><div><h2 class="card-title">Ripristina dati iniziali</h2><p class="card-sub">Riporta l\'app ai dati estratti dal file Excel originale</p></div></div>' +
          '<p class="card-text">Verranno azzerati budget, simulazioni, anni aggiunti e modifiche; i dati di Vins (2024–2027) e Lella (2025–2027) tornano quelli originali. Esporta prima un backup se vuoi conservare le modifiche.</p>' +
          '<div class="btn-row"><button type="button" class="btn btn-danger btn-sm" data-action="reset-data">' + VF.icon('reset', 16) + ' Ripristina dati iniziali</button></div>' +
        '</section>';
    },

    onClick: function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const p = VF.profile();
      if (action === 'export-json') {
        try { VF.exportJSON(); VF.toast('Backup JSON scaricato', 'ok'); } catch (err) { VF.toast('Impossibile esportare il JSON: ' + err.message, 'err'); }
      } else if (action === 'import-json') {
        const inp = document.getElementById('file-json');
        if (inp) { inp.value = ''; inp.click(); }
      } else if (action === 'export-excel') {
        const res = VF.exportExcel();
        if (res.ok) VF.toast('File Excel esportato', 'ok'); else VF.toast(res.error || 'Errore nell\'esportazione Excel', 'err');
      } else if (action === 'import-excel') {
        const inp = document.getElementById('file-xlsx');
        if (inp) { inp.value = ''; inp.click(); }
      } else if (action === 'reset-data') {
        VF.confirm({
          title: 'Ripristinare i dati iniziali?',
          message: '<p>Tutte le modifiche, i budget, le simulazioni e gli anni aggiunti verranno persi. I dati tornano quelli del file Excel originale.</p><p class="muted small">Questa operazione non si può annullare.</p>',
          confirmLabel: 'Ripristina', danger: true,
          onConfirm: function () {
            VF.resetState();
            VF.render({ scroll: true });
            VF.toast('Dati ripristinati ai valori iniziali', 'ok');
          }
        });
      } else if (action === 'sync-login' || action === 'sync-signup') {
        const emailEl = document.getElementById('sync-email');
        const passEl = document.getElementById('sync-password');
        const email = emailEl ? emailEl.value.trim() : '';
        const password = passEl ? passEl.value : '';
        if (!email || !password) { VF.toast('Inserisci email e password.', 'err'); return; }
        const isLogin = action === 'sync-login';
        const promise = isLogin ? VF.Sync.signIn(email, password) : VF.Sync.signUp(email, password);
        promise.then(function (result) {
          if (result && result.needsConfirmation) {
            VF.render({ scroll: true });
            VF.toast('Account creato. Controlla la tua email per confermare, poi accedi.', 'info', 6000);
            return null;
          }
          return VF.Sync.download().then(function (remoteState) {
            if (remoteState) {
              VF.state = VF.normalizeState(remoteState, VF.defaultState());
              VF.saveState();
              VF.render({ scroll: true });
              VF.toast(isLogin ? 'Accesso effettuato: dati sincronizzati' : 'Account creato: dati sincronizzati', 'ok');
            } else {
              return VF.Sync.upload(VF.state).then(function () {
                VF.render({ scroll: true });
                VF.toast(isLogin ? 'Accesso effettuato: nessun dato cloud trovato, caricati i dati locali' : 'Account creato: dati locali caricati sul cloud', 'ok');
              });
            }
          });
        }).catch(function (err) {
          var msg = (err && err.message) ? err.message : String(err || 'errore');
          VF.toast('Errore: ' + msg, 'err', 5000);
        });      } else if (action === 'sync-logout') {
        VF.Sync.signOut().then(function () {
          VF.render({ scroll: true });
          VF.toast('Uscito dall\'account cloud', 'ok');
        });
      } else if (action === 'sync-now') {
        VF.Sync.upload().then(function () {
          const now = new Date().toLocaleString('it-IT', { hour: '2-digit', minute: '2-digit' });
          const el = document.getElementById('sync-last');
          if (el) el.textContent = 'Ultimo sincronizzazione: ' + now;
          VF.toast('Dati caricati sul cloud', 'ok');
        }).catch(function (err) { VF.toast('Errore sincronizzazione: ' + err.message, 'err'); });
      } else if (action === 'toggle-year-status') {
        const q = btn.getAttribute('data-profile'), yr = btn.getAttribute('data-year');
        const yd = VF.yearData(q, yr);
        if (!yd) return;
        yd.status = yd.status === 'forecast' ? 'actual' : 'forecast';
        VF.persist(); VF.render();
        VF.toast(yr + ' di ' + VF.PROFILES[q].name + ': ' + (yd.status === 'forecast' ? 'previsione' : 'dati reali'), 'ok');
      } else if (action === 'delete-year') {
        const q = btn.getAttribute('data-profile'), yr = btn.getAttribute('data-year');
        const yrs = VF.years(q);
        const yd = VF.yearData(q, yr);
        if (!yd || yd.status !== 'forecast' || yrs.length <= 1) { VF.toast('Si possono eliminare solo anni di previsione (non l\'ultimo anno).', 'err'); return; }
        VF.confirm({
          title: 'Eliminare l\'anno ' + yr + '?',
          message: '<p>Verranno eliminati tutti i mesi e le voci extra del <strong>' + yr + '</strong> di ' + esc(VF.PROFILES[q].fullName) + ' (stato: Previsione).</p>',
          confirmLabel: 'Elimina ' + yr, danger: true,
          onConfirm: function () {
            delete VF.state.profiles[q].years[yr];
            const left = VF.years(q);
            if (String(VF.state.ui.year[q]) === yr) VF.state.ui.year[q] = left[left.length - 1];
            if (VF.state.ui.sim && VF.state.ui.sim[q] && String(VF.state.ui.sim[q].year) === yr) VF.state.ui.sim[q] = null;
            if (VF.state.ui.compare && VF.state.ui.compare[q]) {
              const c = VF.state.ui.compare[q];
              if (String(c.a) === yr) c.a = null;
              if (String(c.b) === yr) c.b = null;
            }
            VF.persist(); VF.render();
            VF.toast('Anno ' + yr + ' eliminato', 'ok');
          }
        });
      } else if (action === 'add-year') {
        const q = btn.getAttribute('data-profile');
        const numEl = document.querySelector('[data-add-year-num="' + q + '"]');
        const fromEl = document.querySelector('[data-add-year-from="' + q + '"]');
        const raw = numEl ? String(numEl.value).trim() : '';
        const num = parseInt(raw, 10);
        if (!/^\d{4}$/.test(raw) || num < 2024 || num > 2100) {
          VF.toast('Inserisci un anno valido tra 2024 e 2100.', 'err');
          if (numEl) numEl.focus();
          return;
        }
        if (VF.state.profiles[q].years[String(num)]) {
          VF.toast('L\'anno ' + num + ' esiste già per ' + VF.PROFILES[q].name + '.', 'err');
          if (numEl) numEl.focus();
          return;
        }
        const from = fromEl ? fromEl.value : '';
        let months, extras = [];
        if (from && VF.state.profiles[q].years[from]) {
          const src = VF.yearData(q, from);
          months = src.months.map(function (m) {
            return { income: VF.clone(m.income), expense: VF.clone(m.expense), tax: m.tax, ticket: m.ticket, notes: {}, extra: [] };
          });
          extras = VF.clone(src.extras || []);
        } else {
          months = [];
          for (let i = 0; i < 12; i++) months.push(VF.emptyMonth());
        }
        VF.state.profiles[q].years[String(num)] = { status: 'forecast', months: months, extras: extras };
        VF.state.ui.year[q] = String(num);
        VF.persist(); VF.render();
        VF.toast('Anno ' + num + ' aggiunto come previsione per ' + VF.PROFILES[q].name, 'ok');
      }
    },

    onInput: function (e) {
      const t = e.target;
      if (t.matches('input[data-start-balance]')) {
        const p = VF.profile();
        VF.state.startBalances[p] = VF.parseAmount(t.value);
        VF.persist();
        const prev = document.querySelector('[data-balance-preview]');
        if (prev) prev.textContent = VF.eur(VF.cumulativeEnd(p, VF.currentYear(p)));
      }
    },

    onChange: function (e) {
      const t = e.target;
      if (t.matches('input[data-start-balance]')) {
        const p = VF.profile();
        VF.state.startBalances[p] = VF.parseAmount(t.value);
        t.value = VF.fmtInput(VF.state.startBalances[p]);
        VF.persist(); VF.render();
      }
    }
  };
})();

