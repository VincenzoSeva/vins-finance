/* Vins Finance - configurazione: categorie, gruppi, icone */
(function () {
  const VF = (window.VF = window.VF || {});

  VF.MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  VF.MONTHS_CAP = VF.MONTHS.map(function (m) { return m.charAt(0).toUpperCase() + m.slice(1); });
  VF.MONTHS_SHORT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

  VF.PROFILES = {
    vins: {
      id: 'vins', name: 'Vins', fullName: 'Vincenzo', subtitle: 'Il budget di Vincenzo',
      accent: '#34d399', accentSoft: 'rgba(52, 211, 153, .14)', avatar: 'V'
    },
    lella: {
      id: 'lella', name: 'Lella', fullName: 'Lella', subtitle: 'Il budget di Lella',
      accent: '#c084fc', accentSoft: 'rgba(192, 132, 252, .14)', avatar: 'L'
    }
  };

  VF.GROUPS = [
    { id: 'casa', label: 'Casa' },
    { id: 'quotidiano', label: 'Vita quotidiana' },
    { id: 'benessere', label: 'Benessere & persona' },
    { id: 'svago', label: 'Svago & viaggi' },
    { id: 'lavoro', label: 'Lavoro & tasse' }
  ];

  /* Categorie di spesa unificate (lista unica tra gli anni) */
  VF.EXPENSE = {
    vins: [
      { id: 'affitto', label: 'Affitto', group: 'casa', color: '#60a5fa' },
      { id: 'luce', label: 'Luce', group: 'casa', color: '#fbbf24' },
      { id: 'gas', label: 'Gas', group: 'casa', color: '#fb923c' },
      { id: 'internet', label: 'Internet', group: 'casa', color: '#38bdf8' },
      { id: 'acqua', label: 'Acqua', group: 'casa', color: '#22d3ee' },
      { id: 'tari', label: 'TARI', group: 'casa', color: '#a78bfa' },
      { id: 'spesa', label: 'Spesa alimentare', group: 'quotidiano', color: '#34d399' },
      { id: 'cibo_fuori-ecc', label: 'Cibo fuori ed extra', group: 'quotidiano', color: '#fb7185' },
      { id: 'spese_mediche', label: 'Spese mediche', group: 'quotidiano', color: '#f87171' },
      { id: 'telefono', label: 'Telefono', group: 'quotidiano', color: '#818cf8' },
      { id: 'trasporti', label: 'Trasporti', group: 'quotidiano', color: '#2dd4bf' },
      { id: 'vestiti', label: 'Vestiti', group: 'quotidiano', color: '#e879f9' },
      { id: 'barbiere', label: 'Barbiere', group: 'benessere', color: '#fdba74' },
      { id: 'sport', label: 'Sport', group: 'benessere', color: '#4ade80' },
      { id: 'regali', label: 'Regali', group: 'svago', color: '#f9a8d4' },
      { id: 'tecnologia', label: 'Tecnologia', group: 'svago', color: '#c084fc' },
      { id: 'vacanze-viaggi', label: 'Vacanze e viaggi', group: 'svago', color: '#f472b6' },
      { id: 'pkmn', label: 'PKMN', group: 'svago', color: '#facc15' },
      { id: 'altro', label: 'Altro', group: 'svago', color: '#94a3b8' }
    ],
    lella: [
      { id: 'affitto', label: 'Affitto', group: 'casa', color: '#60a5fa' },
      { id: 'luce', label: 'Luce', group: 'casa', color: '#fbbf24' },
      { id: 'gas', label: 'Gas', group: 'casa', color: '#fb923c' },
      { id: 'internet', label: 'Internet', group: 'casa', color: '#38bdf8' },
      { id: 'acqua', label: 'Acqua', group: 'casa', color: '#22d3ee' },
      { id: 'spesa', label: 'Spesa alimentare', group: 'quotidiano', color: '#34d399' },
      { id: 'cibo_fuori-ecc', label: 'Cibo fuori ed extra', group: 'quotidiano', color: '#fb7185' },
      { id: 'spese_mediche', label: 'Spese mediche', group: 'quotidiano', color: '#f87171' },
      { id: 'telefono', label: 'Telefono', group: 'quotidiano', color: '#818cf8' },
      { id: 'trasporti', label: 'Trasporti', group: 'quotidiano', color: '#2dd4bf' },
      { id: 'vestiti', label: 'Vestiti', group: 'quotidiano', color: '#e879f9' },
      { id: 'parrucchiere', label: 'Parrucchiere', group: 'benessere', color: '#fdba74' },
      { id: 'sport', label: 'Sport', group: 'benessere', color: '#4ade80' },
      { id: 'psicologa', label: 'Psicologa', group: 'benessere', color: '#f0abfc' },
      { id: 'regali', label: 'Regali', group: 'svago', color: '#f9a8d4' },
      { id: 'tecnologia', label: 'Tecnologia', group: 'svago', color: '#c084fc' },
      { id: 'vacanze-viaggi', label: 'Vacanze e viaggi', group: 'svago', color: '#f472b6' },
      { id: 'altro', label: 'Altro', group: 'svago', color: '#94a3b8' },
      { id: 'commercialista', label: 'Commercialista', group: 'lavoro', color: '#93c5fd' }
    ]
  };

  VF.INCOME = {
    vins: [
      { id: 'stipendio', label: 'Stipendio', color: '#34d399' },
      { id: 'vinted', label: 'Vinted', color: '#facc15' },
      { id: 'altre_entrate', label: 'Altre entrate', color: '#38bdf8' }
    ],
    lella: [
      { id: 'stipendio_lordo', label: 'Stipendio lordo', color: '#c084fc' },
      { id: 'entrate_nonna', label: 'Entrate nonna', color: '#f0abfc' },
      { id: 'altre_entrate', label: 'Altre entrate', color: '#38bdf8' },
      { id: 'entrate_genitori', label: 'Entrate genitori', color: '#a78bfa' }
    ]
  };

  /* Categorie presenti nei dati originali, anno per anno (usate per i form) */
  VF.YEAR_SCHEMA = {
    vins: {
      2023: { income: ['stipendio'], expense: ['spesa', 'affitto', 'luce', 'gas', 'internet', 'telefono', 'altro'] },
      2024: { income: ['stipendio'], expense: ['spesa', 'affitto', 'luce', 'gas', 'internet', 'spese_mediche', 'telefono', 'altro', 'vacanze-viaggi'] },
      2025: { income: ['stipendio'], expense: ['spesa', 'affitto', 'luce', 'gas', 'cibo_fuori-ecc', 'internet', 'acqua', 'tari', 'spese_mediche', 'telefono', 'trasporti', 'regali', 'tecnologia', 'barbiere', 'vestiti', 'sport', 'altro', 'vacanze-viaggi'] },
      2026: { income: ['stipendio', 'vinted'], expense: ['spesa', 'affitto', 'luce', 'gas', 'cibo_fuori-ecc', 'internet', 'acqua', 'tari', 'spese_mediche', 'telefono', 'trasporti', 'regali', 'tecnologia', 'barbiere', 'vestiti', 'sport', 'altro', 'pkmn', 'vacanze-viaggi'] },
      2027: { income: ['stipendio', 'altre_entrate'], expense: ['spesa', 'affitto', 'luce', 'gas', 'cibo_fuori-ecc', 'internet', 'acqua', 'tari', 'spese_mediche', 'telefono', 'trasporti', 'regali', 'tecnologia', 'barbiere', 'vestiti', 'sport', 'altro', 'pkmn', 'vacanze-viaggi'] }
    },
    lella: {
      2024: { income: ['stipendio_lordo', 'entrate_nonna', 'altre_entrate', 'entrate_genitori'], expense: ['spesa', 'affitto', 'luce', 'gas', 'cibo_fuori-ecc', 'internet', 'acqua', 'spese_mediche', 'telefono', 'trasporti', 'regali', 'parrucchiere', 'tecnologia', 'commercialista', 'psicologa', 'vestiti', 'sport', 'altro', 'vacanze-viaggi'] },
      2025: { income: ['stipendio_lordo', 'entrate_nonna', 'altre_entrate', 'entrate_genitori'], expense: ['spesa', 'affitto', 'luce', 'gas', 'cibo_fuori-ecc', 'internet', 'acqua', 'spese_mediche', 'telefono', 'trasporti', 'regali', 'parrucchiere', 'tecnologia', 'commercialista', 'psicologa', 'vestiti', 'sport', 'altro', 'vacanze-viaggi'] },
      2026: { income: ['stipendio_lordo', 'altre_entrate', 'entrate_genitori'], expense: ['spesa', 'affitto', 'luce', 'gas', 'cibo_fuori-ecc', 'internet', 'acqua', 'spese_mediche', 'telefono', 'trasporti', 'regali', 'parrucchiere', 'tecnologia', 'commercialista', 'psicologa', 'vestiti', 'sport', 'altro', 'vacanze-viaggi'] }
    }
  };

  VF.TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'movimenti', label: 'Movimenti', icon: 'movements' },
    { id: 'budget', label: 'Budget', icon: 'budget' },
    { id: 'analisi', label: 'Analisi', icon: 'analysis' },
    { id: 'dati', label: 'Dati & Backup', icon: 'data' }
  ];

  /* Icone SVG inline (nessuna dipendenza esterna) */
  const P = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    movements: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    budget: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    analysis: '<path d="M3 20h18"/><rect x="5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="5" width="3" height="12" rx="1"/><rect x="16" y="9" width="3" height="8" rx="1"/>',
    data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    note: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    alert: '<path d="M12 3l10 18H2L12 3zM12 10v5M12 18h.01"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h14v4M3 7v12a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="17" cy="14" r="1"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2" ry="2"/><rect x="4" y="4" width="12" height="12" rx="2" ry="2"/>',
    cloud: '<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5.19-2.16 5.63-4.95.17-.99 0-2.07-1.01-2.57-1.17-.56-2.52-1.06-4.24-1.41zM7 10c0-2.21 1.79-4 4-4 .58 0 1.12.19 1.61.56.66.5 1.11 1.29 1.23 2.11H7zM13 20c0 1.1-.89 2-2 2H4c-1.1 0-2-.9-2-2V8c0-1.1.89-2 2-2h6c1.1 0 2 .9 2 2v12z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>'
  };

  VF.icon = function (name, size) {
    const s = size || 20;
    return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };
})();
