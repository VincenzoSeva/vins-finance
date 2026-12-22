/* Vins Finance - grafici SVG fatti a mano (nessuna libreria esterna) */
(function () {
  const VF = window.VF;

  function niceStep(max) {
    if (!(max > 0)) return 1;
    const rough = max / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / mag;
    const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    return mult * mag;
  }

  function axisLabel(v) {
    if (Math.abs(v) >= 1000) {
      const k = v / 1000;
      return (Math.abs(k) >= 10 ? Math.round(k) : Math.round(k * 10) / 10).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + 'k';
    }
    if (Math.abs(v) < 10 && Math.round(v) !== v) {
      return v.toLocaleString('it-IT', { maximumFractionDigits: 1 });
    }
    return Math.round(v).toLocaleString('it-IT');
  }

  /* Barre raggruppate: labels[], series: [{name, color, values}] */
  VF.chartGroupedBars = function (labels, series, opts) {
    opts = opts || {};
    const narrow = window.matchMedia('(max-width: 700px)').matches;
    const W = narrow ? 360 : 720;
    const H = opts.height || (narrow ? 220 : 250);
    const padL = narrow ? 36 : 46;
    const padR = 8;
    const padT = 12;
    const padB = 26;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const all = [];
    series.forEach(function (s) { s.values.forEach(function (v) { all.push(Math.abs(VF.num(v))); }); });
    const maxVal = Math.max.apply(null, all.concat([1]));
    const step = niceStep(maxVal);
    const yMax = step * 4;
    const y = function (v) { return padT + innerH - (VF.num(v) / yMax) * innerH; };

    let svg = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + VF.esc(opts.aria || 'Grafico a barre') + '" preserveAspectRatio="xMidYMid meet">';
    for (let t = 0; t <= 4; t++) {
      const val = step * t;
      const yy = y(val);
      svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy + '" y2="' + yy + '" class="chart-grid' + (t === 0 ? ' chart-base' : '') + '"/>';
      svg += '<text x="' + (padL - 6) + '" y="' + (yy + 3.5) + '" text-anchor="end" class="chart-axis">' + axisLabel(val) + '</text>';
    }
    const n = labels.length;
    const groupW = innerW / n;
    const k = series.length;
    const barW = Math.max(4, Math.min(narrow ? 9 : 20, (groupW * 0.62 - (k - 1) * 2) / k));
    const totalW = k * barW + (k - 1) * 2;
    const labelEvery = n > 12 ? Math.ceil(n / 10) : 1;
    labels.forEach(function (lab, i) {
      const cx = padL + groupW * i + groupW / 2;
      const startX = cx - totalW / 2;
      series.forEach(function (s, j) {
        const v = VF.num(s.values[i]);
        if (v > 0) {
          const bx = startX + j * (barW + 2);
          const by = y(v);
          const bh = Math.max(1.5, padT + innerH - by);
          svg += '<rect x="' + bx.toFixed(2) + '" y="' + by.toFixed(2) + '" width="' + barW.toFixed(2) + '" height="' + bh.toFixed(2) + '" rx="' + Math.min(3, barW / 2).toFixed(2) + '" fill="' + s.color + '" class="chart-bar"><title>' + VF.esc(String(lab) + ' Â· ' + s.name + ': ' + VF.eur(v)) + '</title></rect>';
        }
      });
      if (i % labelEvery === 0) {
        svg += '<text x="' + cx.toFixed(2) + '" y="' + (H - 8) + '" text-anchor="middle" class="chart-axis">' + VF.esc(String(lab)) + '</text>';
      }
    });
    svg += '</svg>';
    return svg;
  };

  /* Barre divergenti per il risparmio mensile */
  VF.chartSaving = function (series) {
    const narrow = window.matchMedia('(max-width: 700px)').matches;
    const W = narrow ? 360 : 720;
    const H = narrow ? 200 : 220;
    const padL = narrow ? 36 : 46;
    const padR = 8;
    const padT = 14;
    const padB = 26;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const vals = series.map(function (s) { return VF.num(s.saving); });
    const maxAbs = Math.max.apply(null, vals.map(Math.abs).concat([1]));
    const step = niceStep(maxAbs);
    const yMax = step * 2;
    const zeroY = padT + innerH / 2;
    const scale = (innerH / 2) / yMax;
    let svg = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Risparmio mese per mese" preserveAspectRatio="xMidYMid meet">';
    [yMax, 0, -yMax].forEach(function (val) {
      const yy = zeroY - val * scale;
      svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy + '" y2="' + yy + '" class="chart-grid' + (val === 0 ? ' chart-base' : '') + '"/>';
      svg += '<text x="' + (padL - 6) + '" y="' + (yy + 3.5) + '" text-anchor="end" class="chart-axis">' + (val > 0 ? '+' : '') + axisLabel(val) + '</text>';
    });
    const n = series.length;
    const groupW = innerW / n;
    const barW = Math.max(5, Math.min(narrow ? 11 : 24, groupW * 0.58));
    series.forEach(function (s, i) {
      const v = VF.num(s.saving);
      const cx = padL + groupW * i + groupW / 2;
      const h = Math.abs(v) * scale;
      const bx = cx - barW / 2;
      const positive = v >= 0;
      const by = positive ? zeroY - h : zeroY;
      const fill = positive ? '#34d399' : '#fb7185';
      if (h > 0.5) {
        svg += '<rect x="' + bx.toFixed(2) + '" y="' + by.toFixed(2) + '" width="' + barW.toFixed(2) + '" height="' + Math.max(1.5, h).toFixed(2) + '" rx="' + Math.min(3, barW / 2).toFixed(2) + '" fill="' + fill + '" class="chart-bar"><title>' + VF.esc(VF.MONTHS_CAP[i] + ': ' + VF.signed(v)) + '</title></rect>';
      } else {
        svg += '<circle cx="' + cx.toFixed(2) + '" cy="' + zeroY + '" r="2" fill="#64748b"><title>' + VF.esc(VF.MONTHS_CAP[i] + ': ' + VF.signed(0)) + '</title></circle>';
      }
      svg += '<text x="' + cx.toFixed(2) + '" y="' + (H - 8) + '" text-anchor="middle" class="chart-axis">' + VF.MONTHS_SHORT[i] + '</text>';
    });
    svg += '</svg>';
    return svg;
  };

  /* Donut: items [{label, value, color}] giÃ  aggregati */
  VF.chartDonut = function (items) {
    const total = items.reduce(function (a, it) { return a + VF.num(it.value); }, 0);
    const r = 62, cx = 84, cy = 84, sw = 24;
    const C = 2 * Math.PI * r;
    let svg = '<svg class="donut-svg" viewBox="0 0 168 168" role="img" aria-label="Spese per categoria" preserveAspectRatio="xMidYMid meet">';
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="rgba(148,163,184,.12)" stroke-width="' + sw + '"/>';
    if (total > 0) {
      let offset = 0;
      const gap = items.length > 1 ? 2.2 : 0;
      items.forEach(function (it) {
        const frac = VF.num(it.value) / total;
        const len = Math.max(0.5, frac * C - gap);
        svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + it.color + '" stroke-width="' + sw + '" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')" class="donut-seg"><title>' + VF.esc(it.label + ': ' + VF.eur(it.value) + ' (' + VF.pct(frac) + ')') + '</title></circle>';
        offset += frac * C;
      });
    }
    svg += '</svg>';
    return svg;
  };
})();
