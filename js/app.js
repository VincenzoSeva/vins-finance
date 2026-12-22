/* Vins Finance - avvio, navigazione, notifiche, modali, import file */
(function () {
  const VF = window.VF;
  const esc = VF.esc;
  const AVATAR_CLASS = { vins: 'avatar-v', lella: 'avatar-l' };

  VF.persist = function () {
    const ok = VF.saveState();
    updateSavePill();
    if (!ok) VF.toast('Impossibile salvare nel browser: ' + (VF.storageError ? VF.storageError.message : 'errore'), 'err');
    if (VF.Sync && VF.Sync.enabled && VF.Sync.isSignedIn()) {
      VF.Sync.upload();
    }
    return ok;
  };

  function updateSavePill() {
    const el = document.getElementById('save-state');
    if (!el) return;
    if (VF.storageError) {
      el.className = 'save-pill save-pill--err';
      el.innerHTML = '<span class="save-dot"></span><span class="save-text">Salvataggio non riuscito</span>';
      el.title = 'Il browser non permette il salvataggio locale: esporta un backup JSON.';
      return;
    }
    const t = VF.lastSavedAt ? VF.lastSavedAt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '—';
    el.className = 'save-pill';
    el.innerHTML = '<span class="save-dot"></span><span class="save-text">Salvato · ' + t + '</span>';
    el.title = 'Salvataggio automatico locale';
    const ds = document.getElementById('data-last-saved');
    if (ds && VF.lastSavedAt) ds.textContent = VF.lastSavedAt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  VF.toast = function (msg, type, ms) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    const kind = type === 'err' ? 'err' : (type === 'info' ? 'info' : 'ok');
    el.className = 'toast toast--' + kind;
    el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
    el.innerHTML = '<span class="toast-ico">' + VF.icon(kind === 'err' ? 'alert' : (kind === 'info' ? 'info' : 'check'), 16) + '</span><span class="toast-msg"></span>';
    el.querySelector('.toast-msg').textContent = String(msg == null ? '' : msg);
    root.appendChild(el);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(function () {
      el.classList.add('is-leaving');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 230);
    }, ms || 2800);
  };

  VF.confirm = function (opts) {
    opts = opts || {};
    const root = document.getElementById('modal-root');
    if (!root) return;
    const prevActive = document.activeElement;
    root.innerHTML = '<div class="modal-backdrop">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<div class="modal-head"><h2 id="modal-title">' + esc(opts.title || 'Conferma') + '</h2>' +
        '<button type="button" class="icon-btn modal-x" data-modal="cancel" aria-label="Chiudi">' + VF.icon('close', 18) + '</button></div>' +
        '<div class="modal-body">' + (opts.message || '') + '</div>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn btn-ghost" data-modal="cancel">' + esc(opts.cancelLabel || 'Annulla') + '</button>' +
          '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-modal="ok">' + esc(opts.confirmLabel || 'Conferma') + '</button>' +
        '</div>' +
      '</div></div>';
    const backdrop = root.querySelector('.modal-backdrop');
    function close() {
      root.innerHTML = '';
      document.removeEventListener('keydown', onKey, true);
      if (prevActive && prevActive.focus && document.contains(prevActive)) { try { prevActive.focus(); } catch (e) { /* ignora */ } }
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === 'Tab') {
        const f = Array.prototype.slice.call(root.querySelectorAll('button'));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) close(); });
    root.querySelectorAll('[data-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const v = btn.getAttribute('data-modal');
        if (v === 'ok') { close(); if (typeof opts.onConfirm === 'function') opts.onConfirm(); }
        else close();
      });
    });
    document.addEventListener('keydown', onKey, true);
    const okBtn = root.querySelector('[data-modal="ok"]');
    if (okBtn) okBtn.focus();
  };

  /* Aggiunta spesa rapida: pannello immediato, disponibile ovunque */
  VF.openQuickExpense = function () {
    const root = document.getElementById('modal-root');
    if (!root || root.querySelector('.quick-sheet')) return;
    const p = VF.state.ui.profile;
    const y = String(VF.state.ui.year[p]);
    const mi = VF.state.ui.month[p];
    const cats = VF.EXPENSE[p];
    const groups = VF.GROUPS.map(function (g) {
      const list = cats.filter(function (c) { return (c.group || 'svago') === g.id; });
      if (!list.length) return '';
      return '<optgroup label="' + esc(g.label) + '">' + list.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.label) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    root.innerHTML = '<div class="modal-backdrop">' +
      '<div class="modal quick-sheet" role="dialog" aria-modal="true" aria-labelledby="qs-title">' +
        '<div class="modal-head"><h2 id="qs-title">Aggiungi spesa</h2>' +
        '<button type="button" class="icon-btn modal-x" data-qs="cancel" aria-label="Chiudi">' + VF.icon('close', 18) + '</button></div>' +
        '<div class="modal-body qs-body">' +
          '<p class="qs-sub">Va su ' + esc(VF.PROFILES[p].name) + ' · ' + esc(VF.MONTHS_CAP[mi]) + ' ' + esc(y) + '</p>' +
          '<div class="field-block"><label class="field-label" for="qs-amount">Importo</label>' +
            '<div class="money-input money-input--lg"><span>€</span><input id="qs-amount" class="input amount" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></div></div>' +
          '<div class="field-block"><label class="field-label" for="qs-cat">Categoria</label>' +
            '<select id="qs-cat" class="select">' + groups + '</select></div>' +
          '<div class="field-block"><label class="field-label" for="qs-note">Nota (facoltativa)</label>' +
            '<input id="qs-note" class="input" placeholder="Es. cena fuori, bolletta…" maxlength="300"></div>' +
        '</div>' +
        '<div class="modal-actions qs-actions">' +
          '<button type="button" class="btn btn-ghost" data-qs="cancel">Annulla</button>' +
          '<button type="button" class="btn btn-primary" data-qs="ok">' + VF.icon('plus', 15) + ' Aggiungi</button>' +
        '</div>' +
      '</div></div>';
    const backdrop = root.querySelector('.modal-backdrop');
    const amountEl = root.querySelector('#qs-amount');
    const catEl = root.querySelector('#qs-cat');
    const noteEl = root.querySelector('#qs-note');
    function close() {
      root.innerHTML = '';
      document.removeEventListener('keydown', onKey, true);
    }
    function submit() {
      const amount = VF.parseAmount(amountEl.value);
      if (!(amount > 0)) { VF.toast('Inserisci un importo maggiore di zero.', 'err'); amountEl.focus(); return; }
      const cat = catEl.value;
      const m = VF.monthData(p, y, mi);
      m.expense[cat] = VF.round2((VF.num(m.expense[cat]) || 0) + amount);
      const note = (noteEl.value || '').trim();
      if (note) {
        const key = 'expense.' + cat;
        const prev = m.notes[key] || '';
        m.notes[key] = prev ? prev + '; ' + note : note;
      }
      VF.persist();
      VF.render();
      VF.toast('Spesa di ' + VF.eur(amount) + ' aggiunta a ' + VF.expenseCat(p, cat).label, 'ok');
      close();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Enter' && (e.target === amountEl || e.target === noteEl)) { e.preventDefault(); submit(); }
    }
    backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) close(); });
    root.querySelectorAll('[data-qs]').forEach(function (btn) {
      btn.addEventListener('click', function () { if (btn.getAttribute('data-qs') === 'ok') submit(); else close(); });
    });
    document.addEventListener('keydown', onKey, true);
    setTimeout(function () { amountEl.focus(); }, 30);
  };

  function profileSwitchHtml(compact) {
    const cur = VF.state.ui.profile;
    return ['vins', 'lella'].map(function (id) {
      const m = VF.PROFILES[id], active = id === cur;
      if (compact) {
        return '<button type="button" class="mp-btn' + (active ? ' is-active' : '') + '" data-action="set-profile" data-profile="' + id + '" aria-pressed="' + active + '">' +
          '<span class="avatar avatar--xs ' + AVATAR_CLASS[id] + '">' + m.avatar + '</span><span>' + m.name + '</span></button>';
      }
      return '<button type="button" class="profile-card' + (active ? ' is-active' : '') + '" data-action="set-profile" data-profile="' + id + '" aria-pressed="' + active + '">' +
        '<span class="avatar ' + AVATAR_CLASS[id] + '">' + m.avatar + '</span>' +
        '<span class="profile-text"><strong>' + m.name + '</strong><small>' + esc(m.fullName) + ' · budget</small></span>' +
        '<span class="profile-check">' + (active ? VF.icon('check', 15) : '') + '</span></button>';
    }).join('');
  }

  function sidebarNavHtml() {
    const cur = VF.state.ui.tab;
    var html = VF.TABS.map(function (t) {
      const active = t.id === cur;
      return '<button type="button" class="nav-link' + (active ? ' is-active' : '') + '" data-action="go-tab" data-tab="' + t.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
        VF.icon(t.icon, 20) + '<span>' + t.label + '</span>' + (t.id === 'dashboard' ? '' : '') + '</button>';
    }).join('');
    html += '<button type="button" class="nav-link" data-action="quick-expense" style="margin-top:8px;padding-top:12px;border-top:1px solid var(--border-strong);">' +
      VF.icon('plus', 20) + '<span>Aggiungi spesa</span></button>';
    return html;
  }

  function bottomNavHtml() {
    const cur = VF.state.ui.tab;
    return VF.TABS.map(function (t) {
      const active = t.id === cur;
      const short = t.id === 'dati' ? 'Dati' : (t.id === 'movimenti' ? 'Movimenti' : (t.id === 'dashboard' ? 'Dashboard' : (t.id === 'budget' ? 'Budget' : 'Analisi')));
      return '<button type="button" class="bn-item' + (active ? ' is-active' : '') + '" data-action="go-tab" data-tab="' + t.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
        VF.icon(t.icon, 21) + '<span>' + short + '</span></button>';
    }).join('');
  }

  function renderChrome() {
    const p = VF.state.ui.profile, meta = VF.PROFILES[p], tab = VF.state.ui.tab;
    const tabMeta = VF.TABS.find(function (t) { return t.id === tab; }) || VF.TABS[0];
    document.body.setAttribute('data-profile', p);
    const ps = document.getElementById('profile-switch');
    if (ps) ps.innerHTML = profileSwitchHtml(false);
    const mp = document.getElementById('mobile-profile');
    if (mp) mp.innerHTML = profileSwitchHtml(true);
    const sn = document.getElementById('side-nav');
    if (sn) sn.innerHTML = sidebarNavHtml();
    const bn = document.getElementById('bottom-nav');
    if (bn) bn.innerHTML = bottomNavHtml();
    const tc = document.getElementById('top-context');
    if (tc) tc.innerHTML = '<span class="top-avatar ' + AVATAR_CLASS[p] + '">' + meta.avatar + '</span><span class="top-name">' + esc(meta.fullName) + '</span><span class="top-sep">/</span><span class="top-tab">' + esc(tabMeta.label) + '</span>';
    document.title = 'Vins Finance · ' + meta.name + ' — ' + tabMeta.label;
    updateSavePill();
  }

  VF.render = function (opts) {
    const st = VF.state;
    if (!VF.views[st.ui.tab]) st.ui.tab = 'dashboard';
    const view = document.getElementById('view');
    if (!view) return;
    renderChrome();
    const v = VF.views[st.ui.tab];
    view.innerHTML = v.render();
    view.onclick = v.onClick ? function (e) { v.onClick(e); } : null;
    view.oninput = v.onInput ? function (e) { v.onInput(e); } : null;
    view.onchange = v.onChange ? function (e) { v.onChange(e); } : null;
    view.onkeydown = v.onKeydown ? function (e) { v.onKeydown(e); } : null;
    updateSavePill();
    if (opts && opts.scroll) window.scrollTo(0, 0);
    if (VF.state.ui.quickExpense) {
      VF.state.ui.quickExpense = false;
      setTimeout(function () {
        const el = document.getElementById('quick-expense-card');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          const inp = el.querySelector('#quick-expense-amount');
          if (inp) inp.focus();
        }
      }, 50);
    }
  };

  function setProfile(p) {
    if (!VF.PROFILES[p] || VF.state.ui.profile === p) return;
    VF.state.ui.profile = p;
    VF.persist();
    VF.render({ scroll: true });
  }

  function setTab(tab) {
    if (!VF.views[tab] || VF.state.ui.tab === tab) return;
    VF.state.ui.tab = tab;
    VF.persist();
    VF.render({ scroll: true });
  }

  function setYear(y) {
    const p = VF.state.ui.profile;
    if (!VF.state.profiles[p].years[String(y)]) return;
    VF.state.ui.year[p] = String(y);
    VF.persist();
    VF.render();
  }

  function handleAddYear() {
    const p = VF.profile();
    const def = String(new Date().getFullYear() + 1);
    const raw = prompt('Nuovo anno (es. 2028)', def);
    if (!raw || !/^\d{4}$/.test(raw)) return;
    const num = parseInt(raw, 10);
    if (num < 2024 || num > 2100) { VF.toast('Anno non valido (2024-2100).', 'err'); return; }
    if (!VF.addYear(p, num)) { VF.toast('L\'anno ' + num + ' esiste già.', 'err'); return; }
    VF.persist();
    VF.state.ui.tab = 'movimenti';
    VF.render({ scroll: true });
    VF.toast('Anno ' + num + ' aggiunto (previsione). Inserisci i valori in Movimenti.', 'ok');
  }

  document.addEventListener('click', function (e) {
    const el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    const action = el.getAttribute('data-action');
    if (action === 'set-profile') { e.preventDefault(); setProfile(el.getAttribute('data-profile')); }
    else if (action === 'go-tab') { e.preventDefault(); setTab(el.getAttribute('data-tab')); }
    else if (action === 'set-year') { e.preventDefault(); setYear(el.getAttribute('data-year')); }
    else if (action === 'quick-expense') { e.preventDefault(); VF.openQuickExpense(); }
    else if (action === 'add-year') { e.preventDefault(); handleAddYear(); }
  });

  function handleImport(kind, file) {
    const cb = function (res) {
      if (!res || !res.ok) { VF.toast((res && res.error) || 'Import non riuscito.', 'err', 5000); return; }
      const srcLabel = res.source === 'original' ? 'file Excel originale' : (res.source === 'excel' ? 'backup Excel' : 'backup JSON');
      VF.confirm({
        title: 'Importare i dati?',
        message: '<p>I dati attuali di <strong>entrambi i profili</strong> verranno sostituiti con quelli del ' + srcLabel + '.</p>' +
          '<p class="muted small">Le modifiche non salvate in un backup andranno perse. Se il file è il foglio originale, i budget vengono azzerati.</p>',
        confirmLabel: 'Importa',
        onConfirm: function () {
          VF.applyImportedState(res.state);
          VF.state.ui.tab = 'dashboard';
          VF.persist();
          VF.render({ scroll: true });
          VF.toast('Dati importati dal ' + srcLabel, 'ok');
        }
      });
    };
    if (kind === 'json') VF.importJSONFile(file, cb);
    else VF.importExcelFile(file, cb);
  }

  function bindStatic() {
    const fj = document.getElementById('file-json');
    if (fj) fj.addEventListener('change', function () {
      if (this.files && this.files[0]) handleImport('json', this.files[0]);
      this.value = '';
    });
    const fx = document.getElementById('file-xlsx');
    if (fx) fx.addEventListener('change', function () {
      if (this.files && this.files[0]) handleImport('excel', this.files[0]);
      this.value = '';
    });
    const foot = document.getElementById('side-foot');
    if (foot) foot.innerHTML = '<div class="side-local">' + VF.icon('data', 14) + ' Locale · offline</div><p>I dati restano in questo browser. Esporta un backup da <strong>Dati &amp; Backup</strong>.</p>';
  }

  function applyQuery() {
    let q;
    try { q = new URLSearchParams(window.location.search); } catch (e) { return; }
    const st = VF.state;
    const qp = q.get('p');
    if (qp && VF.PROFILES[qp]) st.ui.profile = qp;
    const p = st.ui.profile;
    const qt = q.get('tab');
    if (qt && VF.TABS.some(function (t) { return t.id === qt; })) st.ui.tab = qt;
    const qy = q.get('y');
    if (qy && st.profiles[p].years[qy]) st.ui.year[p] = qy;
    const qm = q.get('m');
    if (qm != null && qm !== '') { const mi = parseInt(qm, 10); if (mi >= 0 && mi <= 11) st.ui.month[p] = mi; }
    const qbm = q.get('bm');
    if (qbm != null && qbm !== '') { const bi = parseInt(qbm, 10); if (bi >= 0 && bi <= 11) st.ui.budgetMonth[p] = bi; }
    if (q.get('atab') === 'previsione') st.ui.analisiTab = 'previsione';
    if (q.get('atab') === 'confronto') st.ui.analisiTab = 'confronto';
    if (q.get('btab') === 'totale') st.ui.budgetTab = 'totale';
    if (q.get('btab') === 'categorie') st.ui.budgetTab = 'categorie';
    if (q.get('allcats') === '1') st.ui.showAllCats = true;
  }

  function applyRemoteState(remoteState) {
    if (!remoteState) return false;
    VF.state = VF.normalizeState(remoteState, VF.defaultState());
    VF.saveState();
    return true;
  }

  function syncAfterLogin(source) {
    if (!VF.Sync.isSignedIn()) return Promise.resolve();
    return VF.Sync.download().then(function (remoteState) {
      if (remoteState) {
        applyRemoteState(remoteState);
        VF.render();
        VF.toast(source === 'restore' ? 'Dati sincronizzati dal cloud' : 'Accesso effettuato: dati sincronizzati', 'ok');
      } else {
        // Primo accesso da cloud: carica lo stato locale corrente
        return VF.Sync.upload(VF.state).then(function () {
          VF.render();
          VF.toast(source === 'restore' ? 'Sessione cloud attiva' : 'Accesso effettuato: dati locali caricati sul cloud', 'ok');
        });
      }
    }).catch(function (err) {
      VF.render();
      var msg = (err && err.message) ? err.message : String(err || 'errore');
      VF.toast('Accesso effettuato, ma sincronizzazione non riuscita: ' + msg, 'err');
    });
  }

  /* ---------- gate di accesso ---------- */
  function showAuthGate(show) {
    const gate = document.getElementById('auth-gate');
    if (!gate) return;
    gate.hidden = !show;
    if (show) {
      gateError('');
      const email = document.getElementById('gate-email');
      const pass = document.getElementById('gate-password');
      if (email && !email.value) email.focus();
      else if (pass) pass.focus();
    }
  }

  function gateError(msg) {
    const el = document.getElementById('gate-error');
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  function bindAuthGate() {
    const loginBtn = document.getElementById('gate-login');
    const signupBtn = document.getElementById('gate-signup');
    const passEl = document.getElementById('gate-password');
    if (!loginBtn) return;

    function submit(kind) {
      const emailEl = document.getElementById('gate-email');
      const email = emailEl ? emailEl.value.trim() : '';
      const password = passEl ? passEl.value : '';
      if (!email || !password) { gateError('Inserisci email e password.'); return; }
      gateError('');
      loginBtn.disabled = true;
      if (signupBtn) signupBtn.disabled = true;
      const promise = kind === 'login' ? VF.Sync.signIn(email, password) : VF.Sync.signUp(email, password);
      promise.then(function (result) {
        if (result && result.needsConfirmation) {
          gateError('Account creato: conferma la tua email, poi accedi.');
          return null;
        }
        showAuthGate(false);
        return syncAfterLogin('event');
      }).catch(function (err) {
        gateError('Errore: ' + ((err && err.message) ? err.message : 'accesso non riuscito'));
      }).finally(function () {
        loginBtn.disabled = false;
        if (signupBtn) signupBtn.disabled = false;
      });
    }

    loginBtn.addEventListener('click', function () { submit('login'); });
    if (signupBtn) signupBtn.addEventListener('click', function () { submit('signup'); });
    if (passEl) passEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit('login'); });
  }

  function init() {
    VF.Sync.init();
    bindAuthGate();
    if (VF.Sync.enabled) showAuthGate(true);

    VF.loadState();
    applyQuery();
    bindStatic();
    if (!VF.lastSavedAt) VF.saveState(); // primo avvio: crea subito il salvataggio locale
    VF.render({ scroll: false });

    // Reagisce a login/logout fatti da questa o da un'altra scheda
    VF.Sync.onAuthStateChange(function (event, session) {
      VF.Sync.user = session ? session.user : null;
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') && session && session.user) {
        showAuthGate(false);
        if (VF.Sync._syncing) return;
        VF.Sync._syncing = true;
        syncAfterLogin('event').finally(function () { VF.Sync._syncing = false; });
      } else if (event === 'SIGNED_OUT') {
        VF.Sync._syncing = false;
        showAuthGate(true);
        VF.render();
      }
    });

    // Recupera sessione esistente al caricamento (fallback esplicito)
    if (VF.Sync.enabled) {
      VF.Sync.getSession().then(function (session) {
        if (session && VF.Sync.isSignedIn()) {
          showAuthGate(false);
          if (VF.Sync._syncing) return;
          VF.Sync._syncing = true;
          return syncAfterLogin('restore').finally(function () { VF.Sync._syncing = false; });
        }
      }).catch(function (err) {
        console.warn('Sync session restore fallita:', err);
      });
    }

    window.VF_READY = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
