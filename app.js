/* View-Only Interactive Showcase for 51-Year Design Patent Prior-Art Retrieval */
(function () {
  "use strict";

  const DATA = window.SITE_DATA;
  if (!DATA) return;

  // ---- 1. View-Only Deterrents (no downloads, no right-click save, no drag/print) ----
  document.addEventListener("contextmenu", (e) => {
    if (e.target.closest("canvas, .pat-card, .fig-panel, .era-sample-card")) {
      e.preventDefault();
    }
  });
  document.addEventListener("dragstart", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    const k = (e.key || "").toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === "s" || k === "p" || k === "u")) {
      e.preventDefault();
    }
  });

  // ---- 2. Protected Canvas Renderer with Subtle Diagonal Watermark ----
  const imgCache = new Map();
  function loadImage(src) {
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((resolve, reject) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  function drawProtectedThumb(canvas, pid) {
    const ctx = canvas.getContext("2d");
    const size = 240;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    loadImage(`assets/thumbs/${pid}.webp`)
      .then((im) => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(im, 4, 4, size - 8, size - 8);
        // Subtle semi-transparent view-only watermark
        ctx.save();
        ctx.translate(size / 2, size / 2);
        ctx.rotate(-Math.PI / 6);
        ctx.font = "600 11px Inter, sans-serif";
        ctx.fillStyle = "rgba(27, 73, 101, 0.14)";
        ctx.textAlign = "center";
        ctx.fillText("VIEW ONLY · HUI-CHING CHUANG", 0, 4);
        ctx.restore();
      })
      .catch(() => {
        ctx.fillStyle = "#9ca3af";
        ctx.font = "12px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(pid, size / 2, size / 2);
      });
  }

  function drawProtectedFigure(canvasId, src) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    loadImage(src).then((im) => {
      canvas.width = im.naturalWidth;
      canvas.height = im.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(im, 0, 0);
      ctx.save();
      ctx.font = "600 18px Inter, sans-serif";
      ctx.fillStyle = "rgba(27, 73, 101, 0.11)";
      ctx.textAlign = "right";
      ctx.fillText("Hui-Ching Chuang (2026) · Online Preview Only", canvas.width - 18, canvas.height - 14);
      ctx.restore();
    });
  }

  // ---- 3. Section 1: Vintage vs Modern Visual Samples (Full + 4x Native Pixel Zoom) ----
  function drawEraAsset(canvasId, src) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const size = 240;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    loadImage(src).then((im) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, 0, 0, size, size);
    });
  }
  drawEraAsset("sampleVintageCanvas", "assets/figs/era_1984_full.webp?v=20261224g");
  drawEraAsset("sampleVintageZoom", "assets/figs/era_1984_zoom4x.webp?v=20261224g");
  drawEraAsset("sampleModernCanvas", "assets/figs/era_2024_full.webp?v=20261224g");
  drawEraAsset("sampleModernZoom", "assets/figs/era_2024_zoom4x.webp?v=20261224g");

  const TS = DATA.timeseries;
  // ONE unified color & line-style grammar across ALL Section 1 charts (matching paper Figure 4!)
  const ERA_SERIES_META = [
    { key: "v2l_van",   label: "v2-L Vanilla SimCLR",     color: "#7C3AED", dash: [2, 3],       width: 2.2 },
    { key: "h_van",     label: "H+ Vanilla SimCLR",       color: "#D97706", dash: [6, 3, 2, 3], width: 2.2 },
    { key: "cnxt_ours", label: "Ours: CNXT-L Deb+Era",    color: "#15803D", dash: [],           width: 2.4 },
    { key: "h_ours",    label: "Ours: DINOv3-H+ Deb+Era", color: "#1F4E79", dash: [],           width: 2.7 },
  ];

  // ---- Featured Plot 1: Backward 5-Year Similarity (tabs: same_mc, all, top10, crowding) + Dark-Ink Coverage Overlay ----
  const B5 = TS.back5yr;
  const B5_META = [
    { key: "v2l_van",   label: "v2-L Vanilla SimCLR",     color: "#7C3AED", dash: [2, 3],       width: 2.2 },
    { key: "v2b_trp",   label: "#1 Same-Pat. (v2-B Trip)", color: "#B91C1C", dash: [6, 3],       width: 2.3 },
    { key: "h_van",     label: "H+ Vanilla SimCLR",       color: "#D97706", dash: [6, 3, 2, 3], width: 2.2 },
    { key: "cnxt_ours", label: "Ours: CNXT-L Deb+Era",    color: "#15803D", dash: [],           width: 2.7 },
    { key: "h_ours",    label: "Ours: DINOv3-H+ Deb+Era", color: "#1F4E79", dash: [],           width: 3.1 },
  ];
  const activeB5 = new Set(["h_ours", "cnxt_ours", "h_van", "v2b_trp", "v2l_van"]);
  let showB5Ink = true;
  const B5_INK_46 = TS && TS.ink_pct ? TS.ink_pct.slice(5) : null; // 1981..2026
  let b5Mode = "same_mc";
  const B5_FIELD = { same_mc: "same_mc_idx", all: "all_idx", top10: "top10_idx" };
  const B5_PAD = { l: 62, r: 58, t: 30, b: 38 };

  function renderBack5(hoverIdx = null) {
    const canvas = document.getElementById("back5Chart");
    if (!canvas || !B5) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height, pad = B5_PAD;
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const isGrants = b5Mode === "grants";
    const isCrowd = b5Mode === "crowding";
    const years = (isCrowd || isGrants) ? TS.years : B5.years;
    const n = years.length;
    const inkVals = (isCrowd || isGrants) ? TS.ink_pct : B5_INK_46;
    const inkMax = 8.4;
    const yInk = (v) => pad.t + ((inkMax - v) / inkMax) * ph;

    if (isGrants) {
      const counts = TS.counts;
      const maxC = 72000;
      const bw = pw / n;
      const yC = (c) => pad.t + ((maxC - c) / maxC) * ph;
      const xBarCenter = (i) => pad.l + (i + 0.5) * bw;
      const x2002 = pad.l + (2002 - 1976) * bw;

      ctx.fillStyle = "rgba(254, 243, 199, 0.28)";
      ctx.fillRect(pad.l, pad.t, x2002 - pad.l, ph);
      ctx.font = "600 11px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#92400e";
      ctx.fillText("■ 1976–2001 Microfilm / PDF Scans (mean 5.44% ink)", pad.l + 8, pad.t + 15);
      ctx.fillStyle = "#1F4E79";
      ctx.fillText("■ 2002–2026 Born-Digital CAD (4:1 volume surge, 1.71% ink)", x2002 + 8, pad.t + 15);

      ctx.font = "10.5px JetBrains Mono, monospace";
      ctx.textAlign = "right";
      [0, 20000, 40000, 60000].forEach((c) => {
        const y = yC(c);
        ctx.strokeStyle = "#e5e7eb";
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
        ctx.fillStyle = "#4b5563";
        ctx.fillText(`${c / 1000}k`, pad.l - 8, y + 3.5);
      });

      counts.forEach((c, i) => {
        const x = pad.l + i * bw, y = yC(c), isVint = years[i] <= 2001;
        ctx.fillStyle = hoverIdx === i
          ? (isVint ? "#b45309" : "#1F4E79")
          : (isVint ? "rgba(217, 119, 6, 0.58)" : "rgba(31, 78, 121, 0.52)");
        ctx.fillRect(x + 1.5, y, Math.max(3, bw - 3), H - pad.b - y);
      });

      if (showB5Ink && inkVals && inkVals.length === n) {
        ctx.save();
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        inkVals.forEach((v, i) => {
          const x = xBarCenter(i), y = yInk(v);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(W - pad.r, pad.t); ctx.lineTo(W - pad.r, H - pad.b); ctx.stroke();
        ctx.font = "10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.fillStyle = "#475569";
        [0, 2, 4, 6, 8].forEach((iv) => {
          const y = yInk(iv);
          ctx.beginPath(); ctx.moveTo(W - pad.r, y); ctx.lineTo(W - pad.r + 4, y); ctx.stroke();
          ctx.fillText(`${iv}%`, W - pad.r + 7, y + 3.5);
        });
        ctx.save();
        ctx.translate(W - 13, pad.t + ph / 2);
        ctx.rotate(Math.PI / 2);
        ctx.textAlign = "center";
        ctx.font = "600 10.5px Inter, sans-serif";
        ctx.fillStyle = "#475569";
        ctx.fillText("Dark-Ink Coverage (%)", 0, 0);
        ctx.restore();
        ctx.restore();
      }

      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = "#b45309"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x2002, pad.t); ctx.lineTo(x2002, H - pad.b); ctx.stroke(); ctx.restore();

      ctx.font = "10.5px JetBrains Mono, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#4b5563";
      [1976, 1981, 1985, 1990, 1995, 2002, 2005, 2010, 2015, 2020, 2026].forEach((yr) => {
        const xi = years.indexOf(yr);
        if (xi >= 0) ctx.fillText(String(yr), xBarCenter(xi), H - pad.b + 17);
      });
      ctx.save();
      ctx.translate(16, pad.t + ph / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = "600 11px Inter, sans-serif";
      ctx.fillStyle = "#374151";
      ctx.fillText("Annual Standardized Design Grants", 0, 0);
      ctx.restore();

      if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < n && showB5Ink && inkVals) {
        const hx = xBarCenter(hoverIdx);
        ctx.fillStyle = "#334155";
        ctx.beginPath(); ctx.arc(hx, yInk(inkVals[hoverIdx]), 4.5, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    const seriesList = isCrowd ? B5_META.filter((s) => TS.crowding_pct_dev[s.key]) : B5_META;
    const getVals = (key) => (isCrowd ? TS.crowding_pct_dev[key] : B5.models[key][B5_FIELD[b5Mode]]);

    let lo = isCrowd ? 0 : 100, hi = isCrowd ? 20 : 100;
    seriesList.forEach((s) => {
      if (!activeB5.has(s.key)) return;
      getVals(s.key).forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
    });
    const span = hi - lo;
    const step = span > 120 ? 50 : span > 50 ? 20 : span > 20 ? 10 : 5;
    const yMin = isCrowd ? Math.min(-20, Math.floor((lo - 4) / step) * step) : Math.floor((lo - 2) / step) * step;
    const yMax = Math.ceil((hi + (isCrowd ? 10 : 2)) / step) * step;
    const xOf = (i) => pad.l + (i / (n - 1)) * pw;
    const yOf = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

    const x2002 = xOf(years.indexOf(2002));
    ctx.fillStyle = showB5Ink ? "rgba(254, 243, 199, 0.28)" : "rgba(254, 243, 199, 0.42)";
    ctx.fillRect(pad.l, pad.t, x2002 - pad.l, ph);
    ctx.font = "600 11px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#92400e";
    ctx.fillText(isCrowd ? "1976–2001 Microfilm / PDF Scans" : "1981–2001 Microfilm / PDF Scans", pad.l + 8, pad.t + 15);
    ctx.fillStyle = "#1F4E79";
    ctx.fillText("2002–2026 Born-Digital CAD", x2002 + 8, pad.t + 15);

    const refVal = isCrowd ? 0 : 100;
    ctx.font = "10.5px JetBrains Mono, monospace";
    ctx.textAlign = "right";
    for (let tv = yMin; tv <= yMax; tv += step) {
      const y = yOf(tv);
      ctx.strokeStyle = tv === refVal ? "#6b7280" : "#e5e7eb";
      ctx.lineWidth = tv === refVal ? 1.2 : 0.8;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillStyle = "#4b5563";
      ctx.fillText(isCrowd ? `${tv > 0 ? "+" : ""}${tv}%` : String(tv), pad.l - 8, y + 3.5);
    }

    // Shaded Dark-Ink Coverage (%) overlay + right-hand axis (behind model curves)
    if (showB5Ink && inkVals && inkVals.length === n) {
      ctx.save();
      ctx.beginPath();
      inkVals.forEach((v, i) => {
        const x = xOf(i), y = yInk(v);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.lineTo(xOf(n - 1), H - pad.b);
      ctx.lineTo(xOf(0), H - pad.b);
      ctx.closePath();
      ctx.fillStyle = "rgba(148, 163, 184, 0.24)";
      ctx.fill();

      ctx.strokeStyle = "rgba(100, 116, 139, 0.78)";
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      inkVals.forEach((v, i) => {
        const x = xOf(i), y = yInk(v);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(W - pad.r, pad.t); ctx.lineTo(W - pad.r, H - pad.b); ctx.stroke();
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = "#475569";
      [0, 2, 4, 6, 8].forEach((iv) => {
        const y = yInk(iv);
        ctx.beginPath(); ctx.moveTo(W - pad.r, y); ctx.lineTo(W - pad.r + 4, y); ctx.stroke();
        ctx.fillText(`${iv}%`, W - pad.r + 7, y + 3.5);
      });
      ctx.save();
      ctx.translate(W - 13, pad.t + ph / 2);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = "center";
      ctx.font = "600 10.5px Inter, sans-serif";
      ctx.fillStyle = "#475569";
      ctx.fillText("Dark-Ink Coverage (%)", 0, 0);
      ctx.restore();
      ctx.restore();
    }

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x2002, pad.t); ctx.lineTo(x2002, H - pad.b); ctx.stroke();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#4b5563";
    const xTicks = isCrowd ? [1976, 1981, 1985, 1990, 1995, 2002, 2005, 2010, 2015, 2020, 2026]
                           : [1981, 1985, 1990, 1995, 2002, 2005, 2010, 2015, 2020, 2026];
    xTicks.forEach((yr) => {
      const xi = years.indexOf(yr);
      if (xi >= 0) ctx.fillText(String(yr), xOf(xi), H - pad.b + 17);
    });
    ctx.save();
    ctx.translate(16, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "600 11px Inter, sans-serif";
    ctx.fillStyle = "#374151";
    ctx.fillText(isCrowd ? "Same-Year Crowding Deviation (%)" : "Backward 5-Yr Similarity (2012–26 = 100)", 0, 0);
    ctx.restore();

    seriesList.forEach((s) => {
      if (!activeB5.has(s.key)) return;
      const vals = getVals(s.key);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.setLineDash(s.dash);
      ctx.beginPath();
      vals.forEach((v, i) => { const x = xOf(i), y = yOf(v); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
      ctx.restore();
    });

    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < n) {
      const hx = xOf(hoverIdx);
      ctx.strokeStyle = "rgba(17,24,39,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, pad.t); ctx.lineTo(hx, H - pad.b); ctx.stroke();
      if (showB5Ink && inkVals && inkVals.length === n) {
        ctx.fillStyle = "#64748B";
        ctx.beginPath(); ctx.arc(hx, yInk(inkVals[hoverIdx]), 4.0, 0, Math.PI * 2); ctx.fill();
      }
      seriesList.forEach((s) => {
        if (!activeB5.has(s.key)) return;
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(hx, yOf(getVals(s.key)[hoverIdx]), 4.5, 0, Math.PI * 2); ctx.fill();
      });
    }
  }

  const B5_TEXT = {
    same_mc: "Exact mean cosine similarity of every pure line-art patent granted in year <em>t</em> (<strong>866,263 patents</strong>) to all prior designs in <code>[t&minus;5, t&minus;1]</code> within the <strong>same USPC product class</strong> (left axis, 2012–2026 = 100), overlaid with annual <strong>Dark-Ink Coverage (%)</strong> (shaded gray, right axis).",
    all: "Same backward 5-year mean cosine similarity across the <strong>entire archive</strong> (all product classes pooled; 866,263 pure line-art patents; left axis, 2012–2026 = 100), overlaid with annual <strong>Dark-Ink Coverage (%)</strong> (shaded gray, right axis).",
    top10: "Mean similarity of each patent to its <strong>10 closest designs</strong> granted in the preceding 5 years (400 queries/yr vs. 12,000 random prior-5-year patents; left axis, 2012–2026 = 100), overlaid with annual <strong>Dark-Ink Coverage (%)</strong> (shaded gray, right axis).",
    crowding: "Within-year mean pairwise cosine deviation (<strong>% vs. 2015–2026 CAD baseline</strong>, 1,000 pure line-art patents/yr across 1976–2026)&mdash;Vanilla SimCLR exhibits a spurious +59% to +254% pre-2002 crowding spike mirroring ink darkness, while Ours stays flat near 0%.",
    grants: "Annual U.S. design patent grants standardized in our <strong>918,019-patent archive (1976–2026)</strong>&mdash;expanding nearly 10&times; across the 2002 microfilm-to-CAD boundary (post-2002 grants outnumber pre-2002 by &gt;4:1) while mean dark-ink coverage drops &gt;3&times; (right axis).",
  };

  document.querySelectorAll("[data-back5]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-back5]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      b5Mode = btn.dataset.back5;
      document.getElementById("back5Sub").innerHTML = B5_TEXT[b5Mode];
      document.querySelectorAll("#back5Toggles .toggle-chip").forEach((ch) => {
        const s = ch.dataset.series;
        if (s === "ink_pct") ch.style.opacity = "1";
        else if (b5Mode === "grants") ch.style.opacity = "0.35";
        else if (b5Mode === "crowding" && s === "v2b_trp") ch.style.opacity = "0.40";
        else ch.style.opacity = "1";
      });
      renderBack5(null);
    });
  });
  const b5Toggles = document.getElementById("back5Toggles");
  if (b5Toggles) {
    b5Toggles.addEventListener("click", (e) => {
      const btn = e.target.closest(".toggle-chip");
      if (!btn) return;
      const key = btn.dataset.series;
      if (key === "ink_pct") {
        showB5Ink = !showB5Ink;
        btn.classList.toggle("active", showB5Ink);
        renderBack5(null);
        return;
      }
      if (activeB5.has(key) && activeB5.size > 1) { activeB5.delete(key); btn.classList.remove("active"); }
      else { activeB5.add(key); btn.classList.add("active"); }
      renderBack5(null);
    });
  }
  const b5Canvas = document.getElementById("back5Chart");
  const b5Tip = document.getElementById("back5Tooltip");
  if (b5Canvas && B5) {
    b5Canvas.addEventListener("mousemove", (e) => {
      const rect = b5Canvas.getBoundingClientRect();
      const rx = ((e.clientX - rect.left) / rect.width) * b5Canvas.width;
      const frac = (rx - B5_PAD.l) / (b5Canvas.width - B5_PAD.l - B5_PAD.r);
      if (frac < 0 || frac > 1) { b5Tip.classList.add("hidden"); renderBack5(null); return; }
      const isGrants = b5Mode === "grants";
      const isCrowd = b5Mode === "crowding";
      const years = (isCrowd || isGrants) ? TS.years : B5.years;
      const inkVals = (isCrowd || isGrants) ? TS.ink_pct : B5_INK_46;
      const idx = Math.min(years.length - 1, Math.max(0, Math.round(frac * (years.length - 1))));
      renderBack5(idx);
      let lines;
      if (isGrants) {
        const eraTag = years[idx] <= 2001 ? "Microfilm/PDF Era" : "Born-Digital CAD Era";
        lines = [
          `<strong>${years[idx]}</strong> <span style="opacity:.75">(${eraTag})</span>`,
          `Standardized grants: <strong>${TS.counts[idx].toLocaleString()}</strong>`,
        ];
        if (showB5Ink && inkVals) lines.push(`<span style="color:#475569">&#9679;</span> Dark-Ink Coverage: <strong>${inkVals[idx].toFixed(2)}%</strong>`);
      } else {
        lines = isCrowd
          ? [`<strong>${years[idx]}</strong> <span style="opacity:.75">(Same-Year Crowding vs. CAD)</span>`]
          : [`<strong>${years[idx]}</strong> <span style="opacity:.75">(vs. ${years[idx] - 5}–${years[idx] - 1})</span>`];
        const seriesList = isCrowd ? B5_META.filter((s) => TS.crowding_pct_dev[s.key]) : B5_META;
        seriesList.slice().reverse().forEach((s) => {
          if (!activeB5.has(s.key)) return;
          const val = isCrowd ? TS.crowding_pct_dev[s.key][idx] : B5.models[s.key][B5_FIELD[b5Mode]][idx];
          const fmt = isCrowd ? `${val >= 0 ? "+" : ""}${val.toFixed(1)}%` : val.toFixed(1);
          lines.push(`<span style="color:${s.color}">&#9679;</span> ${s.label}: <strong>${fmt}</strong>`);
        });
        if (showB5Ink && inkVals && inkVals.length === years.length) {
          lines.push(`<span style="color:#64748B">&#9679;</span> Dark-Ink Coverage: <strong>${inkVals[idx].toFixed(2)}%</strong>`);
        }
      }
      b5Tip.innerHTML = lines.join("<br/>");
      b5Tip.classList.remove("hidden");
      b5Tip.style.left = `${Math.min(rect.width - 290, Math.max(8, e.clientX - rect.left + 14))}px`;
      b5Tip.style.top = "34px";
    });
    b5Canvas.addEventListener("mouseleave", () => { b5Tip.classList.add("hidden"); renderBack5(null); });
  }
  renderBack5(null);

  // ---- Section 1 Card (A): Examiner-Cited Twin Similarity Collapse | Background Drift | 51-Yr Grants ----
  const FIG4 = DATA.fig4 || null;
  let chartCMode = "exsim";
  const activeEraSeries = new Set(["h_ours", "cnxt_ours", "h_van", "v2l_van"]);

  function renderEraDriftChart(hoverIdx = null) {
    const canvas = document.getElementById("eraDriftChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const pad = { l: 56, r: 18, t: 24, b: 34 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    if (chartCMode === "grants") {
      const years = TS.years, counts = TS.counts, n = years.length;
      const maxC = 72000, bw = pw / n;
      const yC = (c) => pad.t + ((maxC - c) / maxC) * ph;
      ctx.font = "10px JetBrains Mono, monospace";
      [0, 20000, 40000, 60000].forEach((c) => {
        const y = yC(c);
        ctx.strokeStyle = "#e5e7eb";
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
        ctx.fillStyle = "#4b5563"; ctx.textAlign = "right";
        ctx.fillText(`${c / 1000}k`, pad.l - 6, y + 3.5);
      });
      const x2002 = pad.l + (2002 - 1976) * bw;
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = "#b45309"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x2002, pad.t); ctx.lineTo(x2002, H - pad.b); ctx.stroke(); ctx.restore();
      counts.forEach((c, i) => {
        const x = pad.l + i * bw, y = yC(c), isVint = years[i] <= 2001;
        ctx.fillStyle = hoverIdx === i ? (isVint ? "#b45309" : "#1F4E79") : (isVint ? "rgba(217,119,6,0.62)" : "rgba(31,78,121,0.56)");
        ctx.fillRect(x + 1, y, Math.max(2, bw - 2), H - pad.b - y);
      });
      ctx.font = "600 10px Inter, sans-serif";
      ctx.fillStyle = "#b45309"; ctx.textAlign = "left";
      ctx.fillText("■ 1976–2001 Microfilm / PDF Scans", pad.l, 15);
      ctx.fillStyle = "#1F4E79";
      ctx.fillText("■ 2002–2026 Born-Digital CAD", pad.l + 215, 15);
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.fillStyle = "#4b5563"; ctx.textAlign = "center";
      [1976, 1985, 1995, 2002, 2010, 2018, 2026].forEach((yr) => {
        ctx.fillText(String(yr), pad.l + ((yr - 1976) + 0.5) * bw, H - pad.b + 16);
      });
      return;
    }

    const isEx = chartCMode === "exsim";
    const years = isEx ? TS.examiner_years : TS.years;
    const dataMap = isEx ? TS.examiner_sim_retention : TS.era_delta;
    const n = years.length;
    const yMin = isEx ? 40 : -0.125;
    const yMax = isEx ? 106 : 0.015;
    const xOf = (i) => pad.l + (i / (n - 1)) * pw;
    const yOf = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

    const x2002 = xOf(2002 - 1976);
    ctx.fillStyle = "rgba(254, 243, 199, 0.36)";
    ctx.fillRect(pad.l, pad.t, x2002 - pad.l, ph);

    ctx.fillStyle = "#92400e";
    ctx.font = "600 10px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("1976–2001 Microfilm / PDF Scans", pad.l + 8, pad.t + 14);
    ctx.fillStyle = "#1F4E79";
    ctx.fillText("2002–2026 Born-Digital CAD", x2002 + 8, pad.t + 14);

    const yTicks = isEx ? [45, 60, 75, 90, 100] : [-0.12, -0.09, -0.06, -0.03, 0.0];
    ctx.font = "10px JetBrains Mono, monospace";
    ctx.textAlign = "right";
    yTicks.forEach((tv) => {
      const y = yOf(tv);
      const isRef = isEx ? (tv === 100) : (tv === 0);
      ctx.strokeStyle = isRef ? "#6b7280" : "#e5e7eb";
      ctx.lineWidth = isRef ? 1.15 : 0.8;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillStyle = "#4b5563";
      ctx.fillText(isEx ? `${tv}%` : ((tv >= 0 ? "+" : "") + tv.toFixed(2)), pad.l - 7, y + 3.5);
    });

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x2002, pad.t); ctx.lineTo(x2002, H - pad.b); ctx.stroke();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#4b5563";
    const xTicks = isEx ? [1976, 1985, 1995, 2002, 2010, 2018, 2025] : [1976, 1985, 1995, 2002, 2010, 2018, 2026];
    xTicks.forEach((yr) => {
      ctx.fillText(String(yr), xOf(yr - 1976), H - pad.b + 16);
    });

    ctx.save();
    ctx.translate(14, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "600 10px Inter, sans-serif";
    ctx.fillStyle = "#374151";
    ctx.textAlign = "center";
    ctx.fillText(isEx ? "Examiner-Twin Sim (% of 2020–25)" : "Δ Background Cosine vs. 2020–26", 0, 0);
    ctx.restore();

    ERA_SERIES_META.forEach((s) => {
      if (!activeEraSeries.has(s.key)) return;
      const vals = dataMap[s.key];
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.setLineDash(s.dash);
      ctx.beginPath();
      vals.forEach((v, i) => {
        const x = xOf(i), y = yOf(v);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    });

    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < n) {
      const hx = xOf(hoverIdx);
      ctx.strokeStyle = "rgba(17,24,39,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, pad.t); ctx.lineTo(hx, H - pad.b); ctx.stroke();
      ERA_SERIES_META.forEach((s) => {
        if (!activeEraSeries.has(s.key)) return;
        const v = dataMap[s.key][hoverIdx];
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(hx, yOf(v), 4, 0, Math.PI * 2); ctx.fill();
      });
    }
  }

  document.querySelectorAll("[data-chartc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-chartc]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      chartCMode = btn.dataset.chartc;
      const tog = document.getElementById("eraDriftToggles");
      if (tog) tog.style.display = chartCMode === "grants" ? "none" : "flex";
      if (chartCMode === "exsim") {
        document.getElementById("chartCTitle").textContent = "(B) Examiner-Cited Twin Similarity Collapse (1976–2025)";
        document.getElementById("chartCSub").innerHTML = "Cosine similarity between modern 2020–26 patents and their <em>actual USPTO Examiner-cited prior art</em> by cited year (indexed to 2020–25 = 100%).";
        document.getElementById("chartCFootnote").innerHTML = "<strong>Real prior-art twins penalized by 33%–55%:</strong> Even on verified examiner-cited visual matches, Vanilla SimCLR drops down to <strong>45.5%–66.9%</strong> on pre-2002 citations, while <strong>Ours</strong> retains <strong>89%–90%</strong> across all 50 years.";
      } else {
        document.getElementById("chartCTitle").textContent = "(B) 51-Year Background Cosine Drift Cliff (1976–2026)";
        document.getElementById("chartCSub").textContent = "Mean background cosine similarity from 2,000 unseen 2020–26 queries to random pure-line-art patents in each year (centered at 2020–26 = 0.00). Flat = era-invariant.";
        document.getElementById("chartCFootnote").innerHTML = "<strong>2002 digitization cliff:</strong> Both Vanilla SimCLR models drop sharply at <strong>2002</strong> (&minus;0.047 to &minus;0.078 artificial penalty against pre-2002 patents). Adding false-negative debiasing + <code>Era-Batch</code> flattens the curve back to ~0.00.";
      }
      renderEraDriftChart(null);
    });
  });

  document.getElementById("eraDriftToggles").addEventListener("click", (e) => {
    const btn = e.target.closest(".toggle-chip");
    if (!btn) return;
    const key = btn.dataset.series;
    if (activeEraSeries.has(key) && activeEraSeries.size > 1) {
      activeEraSeries.delete(key);
      btn.classList.remove("active");
    } else {
      activeEraSeries.add(key);
      btn.classList.add("active");
    }
    renderEraDriftChart();
  });

  const eraCanvas = document.getElementById("eraDriftChart");
  const eraTip = document.getElementById("eraDriftTooltip");
  eraCanvas.addEventListener("mousemove", (e) => {
    const rect = eraCanvas.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * eraCanvas.width;
    const padL = 56, padR = 18;
    const frac = (rx - padL) / (eraCanvas.width - padL - padR);
    if (frac < 0 || frac > 1) {
      eraTip.classList.add("hidden");
      renderEraDriftChart(null);
      return;
    }
    if (chartCMode === "grants") {
      const idx = Math.min(TS.years.length - 1, Math.max(0, Math.round(frac * (TS.years.length - 1))));
      renderEraDriftChart(idx);
      const yr = TS.years[idx];
      const eraTag = yr <= 2001 ? "Microfilm/PDF Era" : "Born-Digital CAD Era";
      eraTip.innerHTML = `<strong>${yr}</strong> <span style="opacity:.75">(${eraTag})</span><br/>Standardized grants: <strong>${TS.counts[idx].toLocaleString()}</strong><br/>Mean ink coverage: <strong>${TS.ink_pct[idx].toFixed(2)}%</strong>`;
    } else {
      const isEx = chartCMode === "exsim";
      const years = isEx ? TS.examiner_years : TS.years;
      const dataMap = isEx ? TS.examiner_sim_retention : TS.era_delta;
      const idx = Math.round(frac * (years.length - 1));
      renderEraDriftChart(idx);
      const yr = years[idx];
      const eraTag = yr <= 2001 ? "Microfilm/PDF Era" : "Born-Digital CAD Era";
      const lines = [`<strong>${isEx ? "Cited " : ""}${yr}</strong> <span style="opacity:.75">(${eraTag})</span>`];
      ERA_SERIES_META.slice().reverse().forEach((s) => {
        if (!activeEraSeries.has(s.key)) return;
        const v = dataMap[s.key][idx];
        lines.push(isEx
          ? `<span style="color:${s.color}">&#9679;</span> ${s.label}: <strong>${v.toFixed(1)}%</strong>`
          : `<span style="color:${s.color}">&#9679;</span> ${s.label}: <strong>${v >= 0 ? "+" : ""}${v.toFixed(4)}</strong>`);
      });
      eraTip.innerHTML = lines.join("<br/>");
    }
    eraTip.classList.remove("hidden");
    const leftPx = Math.min(rect.width - 210, Math.max(8, e.clientX - rect.left + 12));
    eraTip.style.left = `${leftPx}px`;
    eraTip.style.top = "28px";
  });
  eraCanvas.addEventListener("mouseleave", () => {
    eraTip.classList.add("hidden");
    renderEraDriftChart(null);
  });

  // ---- Section 1 Card (B): Examiner Recall@100 by Cited Era (Dedicated, Uncluttered!) ----
  const RECALL_SERIES = [
    { key: "ours",    label: "Ours: H+ Deb+Era",        color: "#1F4E79", dash: [],           width: 2.7 },
    { key: "arcface", label: "Ours: CNXT-L ArcFace+Era",color: "#0F766E", dash: [],           width: 2.1 },
    { key: "vanilla", label: "H+ Vanilla SimCLR",       color: "#D97706", dash: [6, 3, 2, 3], width: 2.2 },
    { key: "triplet", label: "#1 Same-Pat.: Trip+Era", color: "#B91C1C", dash: [6, 3],       width: 2.2 },
  ];

  function renderChartB(hoverIdx = null) {
    const canvas = document.getElementById("chartBCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const R = TS.recall_by_bin;
    const n = R.labels.length;
    const pad = { l: 50, r: 18, t: 36, b: 42 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const maxVal = Math.ceil(Math.max(...R.ours, ...R.vanilla, ...R.arcface) / 5) * 5 + 2;
    const xOf = (i) => pad.l + (i / (n - 1)) * pw;
    const yOf = (v) => pad.t + ((maxVal - v) / maxVal) * ph;

    const xSplit = (xOf(4) + xOf(5)) / 2;
    ctx.fillStyle = "rgba(254, 243, 199, 0.36)";
    ctx.fillRect(pad.l, pad.t, xSplit - pad.l, ph);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(xSplit, pad.t);
    ctx.lineTo(xSplit, H - pad.b);
    ctx.stroke();
    ctx.restore();

    ctx.font = "600 10px Inter, sans-serif";
    ctx.fillStyle = "#92400e";
    ctx.textAlign = "left";
    ctx.fillText("Vintage 1976–2001 Cited Prior Art", pad.l + 6, pad.t + 14);
    ctx.fillStyle = "#1F4E79";
    ctx.fillText("Modern 2002–2025", xSplit + 7, pad.t + 14);

    let lx = pad.l;
    ctx.font = "600 9.6px Inter, sans-serif";
    RECALL_SERIES.forEach((s) => {
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, 12, 12, 3.5);
      ctx.fillStyle = "#374151";
      ctx.fillText(s.label, lx + 16, 17);
      lx += ctx.measureText(s.label).width + 24;
    });

    ctx.font = "10px JetBrains Mono, monospace";
    ctx.textAlign = "right";
    for (let v = 0; v <= maxVal; v += 5) {
      const y = yOf(v);
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(W - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = "#4b5563";
      ctx.fillText(`${v}%`, pad.l - 7, y + 3.5);
    }

    ctx.textAlign = "center";
    R.labels.forEach((lbl, i) => {
      ctx.fillStyle = i <= 4 ? "#92400e" : "#4b5563";
      ctx.fillText(lbl, xOf(i), H - pad.b + 16);
    });

    ctx.save();
    ctx.translate(14, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "600 10.5px Inter, sans-serif";
    ctx.fillStyle = "#374151";
    ctx.textAlign = "center";
    ctx.fillText("Examiner Citation Recall@100 (%)", 0, 0);
    ctx.restore();

    RECALL_SERIES.forEach((s) => {
      const vals = R[s.key];
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.setLineDash(s.dash);
      ctx.beginPath();
      vals.forEach((v, i) => {
        const x = xOf(i), y = yOf(v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      vals.forEach((v, i) => {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(xOf(i), yOf(v), hoverIdx === i ? 4.8 : 3.0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    });
  }

  const bCanvas = document.getElementById("chartBCanvas");
  const bTip = document.getElementById("chartBTooltip");
  bCanvas.addEventListener("mousemove", (e) => {
    const rect = bCanvas.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * bCanvas.width;
    const padL = 50, padR = 18;
    const frac = (rx - padL) / (bCanvas.width - padL - padR);
    if (frac < 0 || frac > 1) { bTip.classList.add("hidden"); renderChartB(null); return; }
    const idx = Math.round(frac * (TS.recall_by_bin.labels.length - 1));
    renderChartB(idx);
    const R = TS.recall_by_bin;
    const lines = [`<strong>Cited ${R.labels[idx]}</strong> <span style="opacity:.75">(${R.counts[idx].toLocaleString()} pairs)</span>`];
    RECALL_SERIES.forEach((s) => {
      lines.push(`<span style="color:${s.color}">&#9679;</span> ${s.label}: <strong>${R[s.key][idx].toFixed(2)}%</strong>`);
    });
    bTip.innerHTML = lines.join("<br/>");
    bTip.classList.remove("hidden");
    const leftPx = Math.min(rect.width - 210, Math.max(8, e.clientX - rect.left + 12));
    bTip.style.left = `${leftPx}px`;
    bTip.style.top = "36px";
  });
  bCanvas.addEventListener("mouseleave", () => {
    bTip.classList.add("hidden");
    renderChartB(null);
  });

  // ---- Section 5 Interactive External Validation: Fig. 4(a) Cross-Era z-score & Fig. 4(b) PatentsView Related Apps ----
  const activeXeZ = new Set(["h_ours", "cnxt_ours", "h_van", "v2b_trp", "v2l_van"]);
  function renderXeZScore(hoverIdx = null) {
    const canvas = document.getElementById("xeZScoreCanvas");
    if (!canvas || !FIG4 || !FIG4.panel_a) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const pad = { l: 50, r: 18, t: 22, b: 36 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const PA = FIG4.panel_a, zbc = PA.zbc, rand = PA.rand_ref;
    const xMin = -2.2, xMax = 4.2, yMin = 0, yMax = 8.4;
    const xOfZ = (z) => pad.l + ((z - xMin) / (xMax - xMin)) * pw;
    const yOf = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

    ctx.font = "10px JetBrains Mono, monospace";
    ctx.textAlign = "right";
    [0, 2, 4, 6, 8].forEach((tv) => {
      const y = yOf(tv);
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillStyle = "#4b5563";
      ctx.fillText(`${tv}%`, pad.l - 7, y + 3.5);
    });

    const x0 = xOfZ(0);
    ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = "#6b7280"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(x0, pad.t); ctx.lineTo(x0, H - pad.b); ctx.stroke(); ctx.restore();

    ctx.save();
    ctx.beginPath();
    zbc.forEach((z, i) => { const x = xOfZ(z), y = yOf(rand[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.lineTo(xOfZ(zbc[zbc.length - 1]), H - pad.b);
    ctx.lineTo(xOfZ(zbc[0]), H - pad.b);
    ctx.closePath();
    ctx.fillStyle = "rgba(209, 213, 219, 0.55)";
    ctx.fill();
    ctx.strokeStyle = "#4B5563";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    zbc.forEach((z, i) => { const x = xOfZ(z), y = yOf(rand[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
    ctx.restore();

    B5_META.forEach((s) => {
      if (!activeXeZ.has(s.key) || !PA.models[s.key]) return;
      const h = PA.models[s.key].hist;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.setLineDash(s.dash);
      ctx.beginPath();
      zbc.forEach((z, i) => { const x = xOfZ(z), y = yOf(h[i]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
      ctx.restore();
    });

    ctx.font = "600 9.8px Inter, sans-serif";
    ctx.fillStyle = "#4B5563";
    ctx.textAlign = "left";
    ctx.fillText("Shaded gray: Same Random Mod. Subcl. (z = 0)", x0 + 7, pad.t + 13);

    ctx.font = "10px JetBrains Mono, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#4b5563";
    [-2, -1, 0, 1, 2, 3, 4].forEach((zv) => {
      ctx.fillText(zv === 0 ? "0" : (zv > 0 ? `+${zv}` : String(zv)), xOfZ(zv), H - pad.b + 16);
    });
    ctx.font = "600 10px Inter, sans-serif";
    ctx.fillStyle = "#374151";
    ctx.fillText("Standardized Sim. vs. Random Sample (z-score)", pad.l + pw / 2, H - 4);
    ctx.save();
    ctx.translate(14, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Percent of Pairs in Bin (%)", 0, 0);
    ctx.restore();

    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < zbc.length) {
      const hx = xOfZ(zbc[hoverIdx]);
      ctx.strokeStyle = "rgba(17,24,39,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, pad.t); ctx.lineTo(hx, H - pad.b); ctx.stroke();
      ctx.fillStyle = "#4B5563";
      ctx.beginPath(); ctx.arc(hx, yOf(rand[hoverIdx]), 3.5, 0, Math.PI * 2); ctx.fill();
      B5_META.forEach((s) => {
        if (!activeXeZ.has(s.key) || !PA.models[s.key]) return;
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(hx, yOf(PA.models[s.key].hist[hoverIdx]), 4.2, 0, Math.PI * 2); ctx.fill();
      });
    }
  }

  const xeZTog = document.getElementById("xeZScoreToggles");
  if (xeZTog) {
    xeZTog.addEventListener("click", (e) => {
      const btn = e.target.closest(".toggle-chip");
      if (!btn) return;
      const key = btn.dataset.xez;
      if (activeXeZ.has(key) && activeXeZ.size > 1) { activeXeZ.delete(key); btn.classList.remove("active"); }
      else { activeXeZ.add(key); btn.classList.add("active"); }
      renderXeZScore(null);
    });
  }
  const xeZCanvas = document.getElementById("xeZScoreCanvas");
  const xeZTip = document.getElementById("xeZScoreTooltip");
  if (xeZCanvas && FIG4 && FIG4.panel_a) {
    xeZCanvas.addEventListener("mousemove", (e) => {
      const rect = xeZCanvas.getBoundingClientRect();
      const rx = ((e.clientX - rect.left) / rect.width) * xeZCanvas.width;
      const padL = 50, padR = 18;
      const frac = (rx - padL) / (xeZCanvas.width - padL - padR);
      if (frac < 0 || frac > 1) { xeZTip.classList.add("hidden"); renderXeZScore(null); return; }
      const PA = FIG4.panel_a;
      const zHover = -2.2 + frac * (4.2 - (-2.2));
      let bestI = 0, bestD = 999;
      PA.zbc.forEach((zv, i) => { const d = Math.abs(zv - zHover); if (d < bestD) { bestD = d; bestI = i; } });
      renderXeZScore(bestI);
      const lines = [`<strong>z = ${PA.zbc[bestI] >= 0 ? "+" : ""}${PA.zbc[bestI].toFixed(2)}&sigma;</strong> <span style="opacity:.75">(vs. Same Random)</span>`];
      lines.push(`<span style="color:#4B5563">&#9679;</span> Random Mod. Subcl.: <strong>${PA.rand_ref[bestI].toFixed(2)}%</strong>`);
      B5_META.slice().reverse().forEach((s) => {
        if (!activeXeZ.has(s.key) || !PA.models[s.key]) return;
        const m = PA.models[s.key];
        lines.push(`<span style="color:${s.color}">&#9679;</span> ${s.label}: <strong>${m.hist[bestI].toFixed(2)}%</strong> <span style="opacity:.72">(${m.acc_sub.toFixed(1)}%)</span>`);
      });
      xeZTip.innerHTML = lines.join("<br/>");
      xeZTip.classList.remove("hidden");
      xeZTip.style.left = `${Math.min(rect.width - 240, Math.max(8, e.clientX - rect.left + 12))}px`;
      xeZTip.style.top = "28px";
    });
    xeZCanvas.addEventListener("mouseleave", () => { xeZTip.classList.add("hidden"); renderXeZScore(null); });
  }

  const REL_META = [
    { key: "c_sb",         label: "Same Subclass",    color: "#9CA3AF", dash: [2, 3], width: 1.6 },
    { key: "c_fs",         label: "Same Firm+Subcl.", color: "#4B5563", dash: [5, 3], width: 1.7 },
    { key: "cip",          label: "CIP",              color: "#3B82F6", dash: [],     width: 2.1 },
    { key: "division",     label: "Division",         color: "#1F4E79", dash: [],     width: 2.3 },
    { key: "continuation", label: "Continuation",     color: "#0F2D4A", dash: [],     width: 2.6 },
  ];
  const activeRelSeries = new Set(["continuation", "division", "cip", "c_fs", "c_sb"]);
  function renderRelApps(hoverIdx = null) {
    const canvas = document.getElementById("relAppCanvas");
    if (!canvas || !FIG4 || !FIG4.panel_b) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const pad = { l: 50, r: 18, t: 22, b: 36 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const PB = FIG4.panel_b, bc = PB.bc;
    const xMin = 0.15, xMax = 1.02, yMin = 0, yMax = 18.2;
    const xOfC = (c) => pad.l + ((c - xMin) / (xMax - xMin)) * pw;
    const yOf = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

    ctx.font = "10px JetBrains Mono, monospace";
    ctx.textAlign = "right";
    [0, 4, 8, 12, 16].forEach((tv) => {
      const y = yOf(tv);
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillStyle = "#4b5563";
      ctx.fillText(`${tv}%`, pad.l - 7, y + 3.5);
    });

    if (activeRelSeries.has("c_sb") && PB.series.c_sb) {
      const h0 = PB.series.c_sb.hist;
      ctx.save();
      ctx.beginPath();
      let started = false;
      bc.forEach((c, i) => {
        if (c < xMin) return;
        const x = xOfC(c), y = yOf(h0[i]);
        if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
      });
      ctx.lineTo(xOfC(bc[bc.length - 1]), H - pad.b);
      ctx.lineTo(xOfC(xMin), H - pad.b);
      ctx.closePath();
      ctx.fillStyle = "rgba(229, 231, 235, 0.55)";
      ctx.fill();
      ctx.restore();
    }

    REL_META.forEach((s) => {
      if (!activeRelSeries.has(s.key) || !PB.series[s.key]) return;
      const h = PB.series[s.key].hist;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.setLineDash(s.dash);
      ctx.beginPath();
      let started = false;
      bc.forEach((c, i) => {
        if (c < xMin) return;
        const x = xOfC(c), y = yOf(h[i]);
        if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    });

    ctx.font = "10px JetBrains Mono, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#4b5563";
    [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0].forEach((cv) => {
      ctx.fillText(cv.toFixed(1), xOfC(cv), H - pad.b + 16);
    });
    ctx.font = "600 10px Inter, sans-serif";
    ctx.fillStyle = "#374151";
    ctx.fillText("Cosine Similarity on Ours: H+ Deb+Era (bin width 0.025)", pad.l + pw / 2, H - 4);
    ctx.save();
    ctx.translate(14, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Percent of Pairs in Bin (%)", 0, 0);
    ctx.restore();

    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < bc.length && bc[hoverIdx] >= xMin) {
      const hx = xOfC(bc[hoverIdx]);
      ctx.strokeStyle = "rgba(17,24,39,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, pad.t); ctx.lineTo(hx, H - pad.b); ctx.stroke();
      REL_META.forEach((s) => {
        if (!activeRelSeries.has(s.key) || !PB.series[s.key]) return;
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(hx, yOf(PB.series[s.key].hist[hoverIdx]), 4.0, 0, Math.PI * 2); ctx.fill();
      });
    }
  }

  const relTog = document.getElementById("relAppToggles");
  if (relTog) {
    relTog.addEventListener("click", (e) => {
      const btn = e.target.closest(".toggle-chip");
      if (!btn) return;
      const key = btn.dataset.rel;
      if (activeRelSeries.has(key) && activeRelSeries.size > 1) { activeRelSeries.delete(key); btn.classList.remove("active"); }
      else { activeRelSeries.add(key); btn.classList.add("active"); }
      renderRelApps(null);
    });
  }
  const relCanvas = document.getElementById("relAppCanvas");
  const relTip = document.getElementById("relAppTooltip");
  if (relCanvas && FIG4 && FIG4.panel_b) {
    relCanvas.addEventListener("mousemove", (e) => {
      const rect = relCanvas.getBoundingClientRect();
      const rx = ((e.clientX - rect.left) / rect.width) * relCanvas.width;
      const padL = 50, padR = 18;
      const frac = (rx - padL) / (relCanvas.width - padL - padR);
      if (frac < 0 || frac > 1) { relTip.classList.add("hidden"); renderRelApps(null); return; }
      const PB = FIG4.panel_b;
      const cHover = 0.15 + frac * (1.02 - 0.15);
      let bestI = 0, bestD = 999;
      PB.bc.forEach((cv, i) => { const d = Math.abs(cv - cHover); if (d < bestD) { bestD = d; bestI = i; } });
      renderRelApps(bestI);
      const lines = [`<strong>Cosine ${PB.bc[bestI].toFixed(3)}</strong> <span style="opacity:.75">(Ours: H+ Deb+Era)</span>`];
      REL_META.slice().reverse().forEach((s) => {
        if (!activeRelSeries.has(s.key) || !PB.series[s.key]) return;
        const it = PB.series[s.key];
        lines.push(`<span style="color:${s.color}">&#9679;</span> ${s.label}: <strong>${it.hist[bestI].toFixed(2)}%</strong> <span style="opacity:.72">(med ${it.med.toFixed(2)})</span>`);
      });
      relTip.innerHTML = lines.join("<br/>");
      relTip.classList.remove("hidden");
      relTip.style.left = `${Math.min(rect.width - 230, Math.max(8, e.clientX - rect.left + 12))}px`;
      relTip.style.top = "28px";
    });
    relCanvas.addEventListener("mouseleave", () => { relTip.classList.add("hidden"); renderRelApps(null); });
  }

  renderEraDriftChart();
  renderChartB();
  renderXeZScore();
  renderRelApps();

  // ---- 4. Section 2: Interactive Search Explorer (Examiner vs Ours) ----
  const QUERIES = DATA.queries;
  let searchStr = "";
  let selectedTag = "ALL";
  let selectedClass = "ALL";
  let activeBaseline = "vanilla";
  let activeQuery = QUERIES[0];

  // Populate USPC Class Dropdown (with per-class counts)
  const classSelect = document.getElementById("classFilterSelect");
  const classMap = new Map();
  const classCounts = new Map();
  QUERIES.forEach((q) => {
    if (!q.mc) return;
    if (!classMap.has(q.mc)) classMap.set(q.mc, q.mc_title || q.mc);
    classCounts.set(q.mc, (classCounts.get(q.mc) || 0) + 1);
  });
  classSelect.options[0].textContent = `All ${classMap.size} USPC Classes (${QUERIES.length})`;
  Array.from(classMap.keys()).sort().forEach((mc) => {
    const opt = document.createElement("option");
    opt.value = mc;
    const shortTitle = (classMap.get(mc) || "").split(/[,;]/)[0].slice(0, 32);
    opt.textContent = `${mc} — ${shortTitle} (${classCounts.get(mc)})`;
    classSelect.appendChild(opt);
  });

  // Update dynamic counts on all filter chips automatically!
  document.querySelectorAll("#tagFilterChips .chip").forEach((chip) => {
    const tag = chip.dataset.tag;
    const cnt = tag === "ALL"
      ? QUERIES.length
      : QUERIES.filter((q) => q.tags.includes(tag)).length;
    const baseLabel = chip.textContent.replace(/\s*\(\d+\)$/, "");
    chip.textContent = `${baseLabel} (${cnt})`;
  });

  function getFilteredQueries() {
    const qLower = searchStr.trim().toLowerCase();
    return QUERIES.filter((q) => {
      if (selectedTag !== "ALL" && !q.tags.includes(selectedTag)) return false;
      if (selectedClass !== "ALL" && q.mc !== selectedClass) return false;
      if (qLower) {
        const hay = `${q.pid} ${q.title} ${q.uspto_title || ""} ${q.note || ""} ${q.mc} ${q.sc} ${q.mc_title} ${q.yr} ${q.tags.join(" ")}`.toLowerCase();
        return hay.includes(qLower);
      }
      return true;
    });
  }

  function buildCard(item, role, queryObj) {
    const card = document.createElement("div");
    let cls = "pat-card";
    let badgeHtml = "";
    if (role === "query") {
      cls += " is-query";
      badgeHtml = `<span class="pat-mini-badge b-q">Query &middot; ${queryObj.sc}</span>`;
    } else if (role === "examiner" && item.pre2002_ref) {
      cls += " is-pre02";
      badgeHtml = `<span class="pat-mini-badge b-pre02">Pre-2002 Cited Ref</span>`;
    } else if (role === "examiner") {
      cls += " is-exam";
      badgeHtml = `<span class="pat-mini-badge b-exam">Examiner Cited${item.ce ? " · Vintage" : ""}</span>`;
    } else if (item.cited && item.ce) {
      cls += " is-ce-hit";
      badgeHtml = `<span class="pat-mini-badge b-ce">Cited &middot; Vintage</span>`;
    } else if (item.cited) {
      cls += " is-cited-hit";
      badgeHtml = `<span class="pat-mini-badge b-cited">Examiner Cited</span>`;
    } else if (item.pre2002_ref) {
      cls += " is-pre02";
      badgeHtml = `<span class="pat-mini-badge b-pre02">Pre-2002 Cited Ref</span>`;
    } else if (item.app_cited) {
      cls += " is-app-hit";
      badgeHtml = `<span class="pat-mini-badge b-app">Applicant Cited</span>`;
    } else {
      badgeHtml = `<span class="pat-mini-badge b-unc">Unreferenced</span>`;
    }
    card.className = cls;
    card.title = `${item.pid} (${item.yr}, ${item.sc}) — ${item.title}`;

    const head = document.createElement("div");
    head.className = "pat-card-head";
    head.textContent = `${item.pid} (${item.yr})`;

    const sub = document.createElement("div");
    sub.className = "pat-card-sub";
    sub.textContent = role === "query"
      ? `${item.title.slice(0, 26)}`
      : `Sim: ${item.sim.toFixed(3)} | ${item.sc}`;

    const cv = document.createElement("canvas");
    cv.className = "protected-canvas pat-canvas";
    drawProtectedThumb(cv, item.pid);

    const badges = document.createElement("div");
    badges.className = "pat-badge-row";
    badges.innerHTML = badgeHtml;

    card.append(head, sub, cv, badges);
    return card;
  }

  function renderComparisonStage(q) {
    activeQuery = q;
    document.getElementById("activePid").textContent = q.pid;
    document.getElementById("activeDates").textContent = `Filed ${q.fyr} · Granted ${q.gdate || q.yr}`;
    document.getElementById("activeClass").textContent = q.sc || q.mc;
    const fwdTxt = q.fwd_cits ? ` · Cited by ${q.fwd_cits.toLocaleString()} later patents` : "";
    let exTxt;
    if (q.is_pre2002_refs) {
      exTxt = q.n_pre2002_refs > 0
        ? `${q.n_pre2002_refs} Pre-2002 Front-Page Design Refs (examiner/applicant unsplit)`
        : `Pre-2002 grant (cited utility patents only; 0 U.S. design refs)`;
    } else {
      exTxt = `${q.n_cited} Examiner Citations${q.n_ce ? ` (${q.n_ce} Vintage 1976–2001)` : ""}`;
    }
    document.getElementById("activeCits").textContent = `${exTxt}${fwdTxt}`;
    document.getElementById("activeTitle").textContent = q.title;

    const tagsEl = document.getElementById("activeTags");
    tagsEl.innerHTML = q.tags.map((t) => {
      let c = "stage-tag";
      if (t === "Cross-Era Win") c += " tag-ce";
      else if (t === "Post-Aug-2025") c += " tag-p25";
      else if (t === "Uncited Discovery") c += " tag-disc";
      else if (t.includes("JFQA")) c += " tag-po";
      else if (t.includes("RP 2025")) c += " tag-rp";
      return `<span class="${c}">${t}</span>`;
    }).join("") + (q.in_dev ? `<span class="stage-tag tag-dev" title="Drawing views were in the 20% unsupervised multi-view visual Dev split; zero citations or class labels were used in training.">20% Visual Dev</span>` : "");

    const insightEl = document.getElementById("activeInsight");
    if (q.note) {
      insightEl.innerHTML = `<strong>Case Highlight:</strong> ${q.note}`;
    } else if (q.target_pid) {
      const rO = q.ranks.ours ? `#${q.ranks.ours.toLocaleString()}` : "—";
      const rV = q.ranks.vanilla ? `#${q.ranks.vanilla.toLocaleString()}` : "—";
      const rT = q.ranks.triplet ? `#${q.ranks.triplet.toLocaleString()}` : "—";
      const rA = q.ranks.arcface ? `#${q.ranks.arcface.toLocaleString()}` : "—";
      insightEl.innerHTML = `<strong>Causal Rank on Reference Citation <code>${q.target_pid}</code> (${q.target_yr}):</strong> ` +
        `Ours (Debiased + Era): <strong>${rO}</strong> &middot; ` +
        `CNXT-L ArcFace + Era: <strong>${rA}</strong> &middot; ` +
        `Vanilla SimCLR: <strong>${rV}</strong> &middot; ` +
        `#1 Same-Patent (Triplet + Era): <strong>${rT}</strong>.`;
    } else {
      insightEl.textContent = "Side-by-side causal retrieval across all 918,019 canonical patents.";
    }

    const qCardItem = { pid: q.pid, yr: q.yr, sc: q.sc, title: q.title, sim: 1.0 };

    // Row 1: Examiner Cited (2002+) OR Pre-2002 Front-Page Cited Refs (Purple!)
    const gExam = document.getElementById("rowExaminerGrid");
    const rExam = document.getElementById("rowExaminerRail");
    if (rExam) {
      if (q.is_pre2002_refs) {
        rExam.className = "row-rail rail-pre02";
        rExam.innerHTML = "<span>Pre-2002<br/>Front-Page<br/>Cited<sup>&sect;</sup></span>";
      } else {
        rExam.className = "row-rail rail-exam";
        rExam.innerHTML = "<span>USPTO<br/>Examiner<br/>Cited</span>";
      }
    }
    gExam.innerHTML = "";
    gExam.appendChild(buildCard(qCardItem, "query", q));
    if (q.examiner && q.examiner.length > 0) {
      q.examiner.forEach((it) => gExam.appendChild(buildCard(it, "examiner", q)));
    } else {
      const emptyNotice = document.createElement("div");
      emptyNotice.className = "exam-empty-note";
      emptyNotice.innerHTML = q.is_pre2002_refs
        ? `<strong>Front-page citations (${q.gdate || q.yr}):</strong> This patent cited only U.S. utility patents on its face (0 U.S. design patents in our 1976–2026 archive). Rows 2–3 below show visually retrieved pre-grant design prior art.`
        : `<strong>No in-archive examiner-cited U.S. design patents recorded</strong> for this grant. Rows 2–3 below show pure-visual pre-grant causal retrievals.`;
      gExam.appendChild(emptyNotice);
    }

    // Row 2: Ours
    const gOurs = document.getElementById("rowOursGrid");
    gOurs.innerHTML = "";
    gOurs.appendChild(buildCard(qCardItem, "query", q));
    q.ours.forEach((it) => gOurs.appendChild(buildCard(it, "ours", q)));

    // Row 3: Baseline
    const bWrap = document.getElementById("rowBaselineWrap");
    const bRail = document.getElementById("rowBaselineRail");
    const gBase = document.getElementById("rowBaselineGrid");
    if (activeBaseline === "none") {
      bWrap.classList.add("hidden");
    } else {
      bWrap.classList.remove("hidden");
      bRail.className = "row-rail rail-base" + (activeBaseline === "arcface" ? " rail-compact" : "");
      if (activeBaseline === "vanilla") bRail.innerHTML = "<span>Vanilla<br/>SimCLR<br/>(840M)</span>";
      else if (activeBaseline === "triplet") bRail.innerHTML = "<span>#1 Same-Pat.<br/>Triplet<br/>+ Era</span>";
      else bRail.innerHTML = "<span>CNXT-L<br/>ArcFace<br/>+ Era</span>";
      gBase.innerHTML = "";
      gBase.appendChild(buildCard(qCardItem, "query", q));
      q[activeBaseline].forEach((it) => gBase.appendChild(buildCard(it, "baseline", q)));
    }

    // Update active query pill state
    document.querySelectorAll(".query-pill").forEach((el) => {
      el.classList.toggle("active", el.dataset.pid === q.pid);
    });
  }

  let stripLimit = 80;

  function renderQueryStrip() {
    const matches = getFilteredQueries();
    document.getElementById("matchCounter").textContent = `Showing ${matches.length} of ${QUERIES.length} curated patents`;
    const strip = document.getElementById("queryStrip");
    strip.innerHTML = "";
    if (!matches.length) {
      strip.innerHTML = `<div style="padding:10px;font-size:0.84rem;color:#6b7280;">No matching patents in this ${QUERIES.length}-patent preview pool. Try clearing a filter or searching e.g. <code>chair</code>, <code>shoe</code>, <code>bottle</code>, <code>watch</code>, <code>Egyptian Goddess</code>, <code>iPhone</code>, <code>Dyson</code>, or <code>D0467389</code>.</div>`;
      return;
    }
    const showSlice = matches.length <= 100 ? matches : matches.slice(0, stripLimit);
    const frag = document.createDocumentFragment();
    showSlice.forEach((q) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "query-pill" + (q.pid === activeQuery.pid ? " active" : "");
      btn.dataset.pid = q.pid;
      btn.innerHTML = `
        <div class="qp-top">
          <span class="qp-pid">${q.pid}</span>
          <span class="qp-yr">${q.yr} &middot; ${q.fwd_cits >= 20 ? `${q.fwd_cits} fwd` : q.mc}</span>
        </div>
        <div class="qp-title">${q.title}</div>
      `;
      btn.addEventListener("click", () => renderComparisonStage(q));
      frag.appendChild(btn);
    });
    if (matches.length > showSlice.length) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "query-pill query-pill-more";
      moreBtn.innerHTML = `<div class="qp-top"><span class="qp-pid">+ Show ${Math.min(120, matches.length - showSlice.length)} more</span></div><div class="qp-title">${showSlice.length} of ${matches.length} loaded</div>`;
      moreBtn.addEventListener("click", () => {
        stripLimit += 120;
        renderQueryStrip();
      });
      frag.appendChild(moreBtn);
    }
    strip.appendChild(frag);
    if (!matches.some((q) => q.pid === activeQuery.pid)) {
      renderComparisonStage(matches[0]);
    }
  }

  const searchInp = document.getElementById("patentSearchInput");
  const clearBtn = document.getElementById("clearSearchBtn");
  searchInp.addEventListener("input", () => {
    searchStr = searchInp.value;
    stripLimit = 80;
    clearBtn.classList.toggle("hidden", !searchStr);
    renderQueryStrip();
  });
  clearBtn.addEventListener("click", () => {
    searchInp.value = "";
    searchStr = "";
    stripLimit = 80;
    clearBtn.classList.add("hidden");
    renderQueryStrip();
  });
  classSelect.addEventListener("change", () => {
    selectedClass = classSelect.value;
    stripLimit = 80;
    renderQueryStrip();
  });
  document.getElementById("tagFilterChips").addEventListener("click", (e) => {
    const ch = e.target.closest(".chip");
    if (!ch) return;
    document.querySelectorAll("#tagFilterChips .chip").forEach((c) => c.classList.remove("active"));
    ch.classList.add("active");
    selectedTag = ch.dataset.tag;
    stripLimit = 80;
    // Reset class/search filters if they would hide all matches in the newly clicked tag
    if (getFilteredQueries().length === 0) {
      selectedClass = "ALL";
      classSelect.value = "ALL";
      searchStr = "";
      searchInp.value = "";
      clearBtn.classList.add("hidden");
    }
    renderQueryStrip();
  });
  document.getElementById("randomCaseBtn").addEventListener("click", () => {
    const list = getFilteredQueries();
    if (!list.length) return;
    const pickIdx = Math.floor(Math.random() * list.length);
    const pick = list[pickIdx];
    if (pickIdx >= stripLimit) {
      stripLimit = pickIdx + 40;
      renderQueryStrip();
    }
    renderComparisonStage(pick);
    const pill = document.querySelector(`.query-pill[data-pid="${pick.pid}"]`);
    if (pill) pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  });
  document.getElementById("baselineTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    document.querySelectorAll("#baselineTabs .tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeBaseline = btn.dataset.base;
    renderComparisonStage(activeQuery);
  });

  renderQueryStrip();
  renderComparisonStage(QUERIES[0]);

  // ---- 5. Render Protected Publication Figures (Harmonized Strict 39-Model Figs 2, 3, 6) ----
  drawProtectedFigure("fig2Canvas", "assets/figs/fig2_mech.webp?v=20261229g");
  drawProtectedFigure("fig3Canvas", "assets/figs/fig3_geom.webp?v=20261229g");
  drawProtectedFigure("fig5Canvas", "assets/figs/fig5_cutoff.webp?v=20261229g");

  // ---- 6. Interactive 39-Model Strict Locked Leaderboard ----
  let lbSortKey = "m20";
  let lbSortAsc = false;

  function renderLeaderboard() {
    const fam = document.getElementById("lbFamily").value;
    const loss = document.getElementById("lbLoss").value;
    const eb = document.getElementById("lbEB").value;

    let rows = DATA.leaderboard.filter((r) => {
      if (fam !== "ALL" && r.family !== fam) return false;
      if (loss !== "ALL" && r.loss !== loss) return false;
      if (eb !== "ALL" && r.eb !== eb) return false;
      return true;
    });

    rows.sort((a, b) => {
      const va = a[lbSortKey], vb = b[lbSortKey];
      if (typeof va === "string") return lbSortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return lbSortAsc ? va - vb : vb - va;
    });

    document.getElementById("lbCount").textContent = `${rows.length} of ${DATA.leaderboard.length} models`;
    const tbody = document.getElementById("leaderboardBody");
    tbody.innerHTML = rows.map((r) => {
      const trCls = r.highlight ? "row-highlight" : (r.gate_fail ? "row-gate-fail" : "");
      const dagger = r.gate_fail ? "&dagger;" : "";
      const kStr = r.kz !== null ? `${r.kh.toFixed(1)} / ${r.kz.toFixed(1)}` : r.kh.toFixed(1);
      const r51Str = r.r51z !== null ? `${r.r51h.toFixed(1)} / ${r.r51z.toFixed(1)}` : r.r51h.toFixed(1);
      return `<tr class="${trCls}">
        <td>${r.rank}</td>
        <td class="col-name">${r.name}${dagger}</td>
        <td>${r.eb}</td>
        <td><strong>${r.m20.toFixed(2)}</strong></td>
        <td>${r.h100.toFixed(2)}</td>
        <td>${r.xe.toFixed(2)}</td>
        <td>${r.xeh.toFixed(2)}</td>
        <td>${r.m02.toFixed(2)}</td>
        <td>${r.p25.toFixed(2)}</td>
        <td>${r.spr.toFixed(4)}</td>
        <td>${r.dec5.toFixed(1)}</td>
        <td>${r.wc5.toFixed(1)}</td>
        <td>${kStr}</td>
        <td>${r51Str}</td>
        <td>+${r.exd.toFixed(1)}</td>
      </tr>`;
    }).join("");
  }

  ["lbFamily", "lbLoss", "lbEB"].forEach((id) => {
    document.getElementById(id).addEventListener("change", renderLeaderboard);
  });

  document.querySelectorAll("#leaderboardTable thead th[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const k = th.dataset.sort;
      const lowerBetter = ["rank", "spr", "dec5", "wc5", "exd", "name"].includes(k);
      if (lbSortKey === k) lbSortAsc = !lbSortAsc;
      else { lbSortKey = k; lbSortAsc = lowerBetter; }
      renderLeaderboard();
    });
  });

  renderLeaderboard();
})();
