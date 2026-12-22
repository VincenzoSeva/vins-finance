/* Vins Finance - sincronizzazione cloud con Supabase
 * Salva i dati su Supabase e li ripristina su qualsiasi dispositivo dove fai login.
 * Configurazione: window.VF_SYNC_CONFIG = { url, anonKey } (in index.html).
 */
(function () {
  const VF = window.VF;

  VF.Sync = {
    enabled: false,
    client: null,
    user: null,
    _busy: false,

    init: function () {
      const cfg = window.VF_SYNC_CONFIG || {};
      if (!cfg.url || !cfg.anonKey) {
        this.enabled = false;
        return false;
      }
      if (typeof supabase === 'undefined' || !supabase.createClient) {
        console.warn('Supabase JS non caricato: sincronizzazione disabilitata.');
        this.enabled = false;
        return false;
      }
      try {
        this.client = supabase.createClient(cfg.url, cfg.anonKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
        });
      } catch (err) {
        console.warn('Supabase init fallita:', err);
        this.enabled = false;
        return false;
      }
      this.enabled = true;
      return true;
    },

    /* ---------- auth ---------- */
    signIn: function (email, password) {
      if (!this.enabled || !this.client) return Promise.reject(new Error('Sincronizzazione non configurata.'));
      return this.client.auth.signInWithPassword({ email: String(email || '').trim(), password: String(password || '') })
        .then(function (res) {
          if (res.error) throw res.error;
          const session = res.data ? res.data.session : null;
          const user = res.data ? res.data.user : (session ? session.user : null);
          VF.Sync.user = user || null;
          if (!VF.Sync.user) throw new Error('Accesso non riuscito: nessuna sessione ricevuta.');
          return res.data;
        });
    },

    signUp: function (email, password) {
      if (!this.enabled || !this.client) return Promise.reject(new Error('Sincronizzazione non configurata.'));
      return this.client.auth.signUp({ email: String(email || '').trim(), password: String(password || '') })
        .then(function (res) {
          if (res.error) throw res.error;
          const session = res.data ? res.data.session : null;
          const user = res.data ? res.data.user : (session ? session.user : null);
          VF.Sync.user = user || null;
          // Se la conferma email è attiva, Supabase crea l'utente ma non restituisce sessione.
          if (!session) {
            return { needsConfirmation: true, user: user };
          }
          return { needsConfirmation: false, user: user, session: session };
        });
    },

    signOut: function () {
      if (!this.enabled || !this.client) return Promise.resolve();
      const c = this.client;
      this.user = null;
      return c.auth.signOut().then(function (res) {
        if (res && res.error) throw res.error;
        return res;
      });
    },

    getSession: function () {
      if (!this.enabled || !this.client) return Promise.resolve(null);
      return this.client.auth.getSession().then(function (res) {
        if (res.error) throw res.error;
        const session = res.data ? res.data.session : null;
        VF.Sync.user = session ? session.user : null;
        return session;
      });
    },

    onAuthStateChange: function (cb) {
      if (!this.enabled || !this.client) return { data: { subscription: { unsubscribe: function () {} } } };
      return this.client.auth.onAuthStateChange(function (event, session) {
        VF.Sync.user = session ? session.user : null;
        if (cb) cb(event, session);
      });
    },

    isSignedIn: function () {
      return !!(this.user && this.user.id);
    },

    /* ---------- dati ---------- */
    upload: function (state) {
      if (!this.enabled || !this.isSignedIn() || !this.client) return Promise.resolve(null);
      const payload = {
        user_id: this.user.id,
        data: state || VF.state,
        updated_at: new Date().toISOString()
      };
      return this.client
        .from('app_state')
        .upsert(payload, { onConflict: 'user_id' })
        .select('updated_at')
        .then(function (res) {
          if (res.error) throw res.error;
          return res.data;
        });
    },

    download: function () {
      if (!this.enabled || !this.isSignedIn() || !this.client) return Promise.resolve(null);
      return this.client
        .from('app_state')
        .select('data, updated_at')
        .eq('user_id', this.user.id)
        .maybeSingle()
        .then(function (res) {
          if (res.error) throw res.error;
          if (!res.data) return null;
          return res.data.data;
        });
    }
  };
})();
