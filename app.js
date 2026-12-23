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
        ctx.fillText("VIEW ONLY · CHUANG & WU", 0, 4);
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
      ctx.fillText("Chuang & Wu (2026) · Online Preview Only", canvas.width - 18, canvas.height - 14);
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
  const activeEraSeries = new Set(["v2l_van", "h_van", "h_ours", "cnxt_ours"]);
  const ERA_SERIES_META = [
    { key: "v2l_van", label: "DINOv2-L Vanilla SimCLR", color: "#B91C1C", dash: [5, 3], width: 2.2 },
    { key: "h_van", label: "DINOv3-H+ Vanilla SimCLR", color: "#EA580C", dash: [4, 3], width: 2.2 },
    { key: "h_ours", label: "Ours: DINOv3-H+ Deb+Era", color: "#1B4965", dash: [], width: 2.6 },
    { key: "cnxt_ours", label: "Ours: CNXT-L Deb+Era", color: "#15803D", dash: [], width: 2.4 },
  ];

  function renderEraDriftChart(hoverIdx = null) {
    const canvas = document.getElementById("eraDriftChart");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const pad = { l: 56, r: 18, t: 22, b: 36 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const years = TS.years;
    const n = years.length;
    const yMin = -0.125;
    const yMax = 0.015;
    const xOf = (i) => pad.l + (i / (n - 1)) * pw;
    const yOf = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

    // Shaded vintage 1976-2001 microfilm zone
    const x2002 = xOf(2002 - 1976);
    ctx.fillStyle = "rgba(254, 243, 199, 0.42)";
    ctx.fillRect(pad.l, pad.t, x2002 - pad.l, ph);

    ctx.fillStyle = "#92400e";
    ctx.font = "600 10.5px Inter, sans-serif";
    ctx.fillText("1976–2001 Microfilm / PDF Scans", pad.l + 8, pad.t + 15);
    ctx.fillStyle = "#1b4965";
    ctx.fillText("2002–2026 Born-Digital CAD", x2002 + 8, pad.t + 15);

    // Horizontal grid & Y labels
    const yTicks = [-0.12, -0.09, -0.06, -0.03, 0.0];
    ctx.font = "10.5px JetBrains Mono, monospace";
    ctx.textAlign = "right";
    yTicks.forEach((tv) => {
      const y = yOf(tv);
      ctx.strokeStyle = tv === 0 ? "#6b7280" : "#e5e7eb";
      ctx.lineWidth = tv === 0 ? 1.1 : 0.8;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(W - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = "#4b5563";
      ctx.fillText((tv >= 0 ? "+" : "") + tv.toFixed(2), pad.l - 7, y + 3.5);
    });

    // Vertical 2002 shift line
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x2002, pad.t);
    ctx.lineTo(x2002, H - pad.b);
    ctx.stroke();
    ctx.restore();

    // X ticks
    ctx.textAlign = "center";
    ctx.fillStyle = "#4b5563";
    [1976, 1985, 1995, 2002, 2010, 2018, 2026].forEach((yr) => {
      const x = xOf(yr - 1976);
      ctx.fillText(String(yr), x, H - pad.b + 16);
    });

    // Y-axis title
    ctx.save();
    ctx.translate(14, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "600 10.5px Inter, sans-serif";
    ctx.fillStyle = "#374151";
    ctx.textAlign = "center";
    ctx.fillText("Δ Cosine vs. 2020–26 Mean", 0, 0);
    ctx.restore();

    // Plot active series
    ERA_SERIES_META.forEach((s) => {
      if (!activeEraSeries.has(s.key)) return;
      const vals = TS.era_delta[s.key];
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.setLineDash(s.dash);
      ctx.beginPath();
      vals.forEach((v, i) => {
        const x = xOf(i);
        const y = yOf(v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    });

    // Hover crosshair + dots
    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < n) {
      const hx = xOf(hoverIdx);
      ctx.strokeStyle = "rgba(17,24,39,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, pad.t);
      ctx.lineTo(hx, H - pad.b);
      ctx.stroke();
      ERA_SERIES_META.forEach((s) => {
        if (!activeEraSeries.has(s.key)) return;
        const v = TS.era_delta[s.key][hoverIdx];
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(hx, yOf(v), 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  // Era drift toggles & hover tooltip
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
    const idx = Math.round(frac * (TS.years.length - 1));
    renderEraDriftChart(idx);
    const yr = TS.years[idx];
    const eraTag = yr <= 2001 ? "Microfilm/PDF Era" : "Born-Digital CAD Era";
    const lines = [`<strong>${yr}</strong> <span style="opacity:.75">(${eraTag})</span>`];
    ERA_SERIES_META.forEach((s) => {
      if (!activeEraSeries.has(s.key)) return;
      const v = TS.era_delta[s.key][idx];
      lines.push(`<span style="color:${s.color}">&#9679;</span> ${s.label}: <strong>${v >= 0 ? "+" : ""}${v.toFixed(4)}</strong>`);
    });
    eraTip.innerHTML = lines.join("<br/>");
    eraTip.classList.remove("hidden");
    const leftPx = Math.min(rect.width - 210, Math.max(8, e.clientX - rect.left + 12));
    eraTip.style.left = `${leftPx}px`;
    eraTip.style.top = "28px";
  });
  eraCanvas.addEventListener("mouseleave", () => {
    eraTip.classList.add("hidden");
    renderEraDriftChart(null);
  });

  // Chart B: Examiner Recall@100 by Cited Era OR 51-Year Annual Grant Volume
  let chartBMode = "recall";
  const RECALL_SERIES = [
    { key: "ours", label: "Ours: DINOv3-H+ Deb+Era", color: "#1B4965", dash: [], width: 2.6 },
    { key: "arcface", label: "Ours: CNXT-L ArcFace+Era", color: "#15803D", dash: [], width: 2.1 },
    { key: "vanilla", label: "DINOv3-H+ Vanilla SimCLR", color: "#EA580C", dash: [5, 3], width: 2.2 },
    { key: "triplet", label: "#1 Re-ID: Triplet + Era", color: "#B91C1C", dash: [2, 3], width: 2.1 },
  ];

  function renderChartB(hoverIdx = null) {
    const canvas = document.getElementById("chartBCanvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    if (chartBMode === "recall") {
      const R = TS.recall_by_bin;
      const n = R.labels.length;
      const pad = { l: 50, r: 18, t: 36, b: 44 };
      const pw = W - pad.l - pad.r;
      const ph = H - pad.t - pad.b;
      const maxVal = Math.ceil(Math.max(...R.ours, ...R.vanilla, ...R.arcface) / 5) * 5 + 2;
      const xOf = (i) => pad.l + (i / (n - 1)) * pw;
      const yOf = (v) => pad.t + ((maxVal - v) / maxVal) * ph;

      // Shade vintage 1976-2001 bins (indices 0..4)
      const xSplit = (xOf(4) + xOf(5)) / 2;
      ctx.fillStyle = "rgba(254, 243, 199, 0.42)";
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
      ctx.fillStyle = "#1b4965";
      ctx.fillText("Modern 2002–2025", xSplit + 7, pad.t + 14);

      // Legend row at top
      let lx = pad.l;
      ctx.font = "600 9.8px Inter, sans-serif";
      RECALL_SERIES.forEach((s) => {
        ctx.fillStyle = s.color;
        ctx.fillRect(lx, 12, 12, 3.5);
        ctx.fillStyle = "#374151";
        ctx.fillText(s.label, lx + 16, 17);
        lx += ctx.measureText(s.label).width + 26;
      });

      // Grid & Y labels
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

      // X labels
      ctx.textAlign = "center";
      R.labels.forEach((lbl, i) => {
        ctx.fillStyle = i <= 4 ? "#92400e" : "#4b5563";
        ctx.fillText(lbl, xOf(i), H - pad.b + 16);
      });

      // Y title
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
    } else {
      // 51-Year Annual U.S. Design Patent Grant Volume (1976-2026) colored by archival era
      const years = TS.years;
      const counts = TS.counts;
      const n = years.length;
      const pad = { l: 54, r: 22, t: 32, b: 38 };
      const pw = W - pad.l - pad.r;
      const ph = H - pad.t - pad.b;
      const maxC = 72000;
      const bw = pw / n;
      const yC = (c) => pad.t + ((maxC - c) / maxC) * ph;

      // Grid
      ctx.font = "10px JetBrains Mono, monospace";
      [0, 20000, 40000, 60000].forEach((c) => {
        const y = yC(c);
        ctx.strokeStyle = "#e5e7eb";
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
        ctx.fillStyle = "#4b5563"; ctx.textAlign = "right";
        ctx.fillText(`${c / 1000}k`, pad.l - 6, y + 3.5);
      });

      // Vertical 2002 digitization boundary
      const x2002 = pad.l + (2002 - 1976) * bw;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x2002, pad.t); ctx.lineTo(x2002, H - pad.b); ctx.stroke();
      ctx.restore();

      // Bars
      counts.forEach((c, i) => {
        const x = pad.l + i * bw;
        const y = yC(c);
        const isVint = years[i] <= 2001;
        ctx.fillStyle = hoverIdx === i
          ? (isVint ? "#b45309" : "#1b4965")
          : (isVint ? "rgba(217,119,6,0.60)" : "rgba(27,73,101,0.52)");
        ctx.fillRect(x + 1, y, Math.max(2, bw - 2), H - pad.b - y);
      });

      // Legend
      ctx.font = "600 10px Inter, sans-serif";
      ctx.fillStyle = "#b45309"; ctx.textAlign = "left";
      ctx.fillText("■ 1976–2001 Microfilm / PDF Scans", pad.l, 17);
      ctx.fillStyle = "#1b4965";
      ctx.fillText("■ 2002–2026 Born-Digital CAD", pad.l + 220, 17);

      // X ticks
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.fillStyle = "#4b5563"; ctx.textAlign = "center";
      [1976, 1985, 1995, 2002, 2010, 2018, 2026].forEach((yr) => {
        const x = pad.l + ((yr - 1976) + 0.5) * bw;
        ctx.fillText(String(yr), x, H - pad.b + 16);
      });
    }
  }

  document.querySelectorAll("[data-chartb]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-chartb]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      chartBMode = btn.dataset.chartb;
      if (chartBMode === "recall") {
        document.getElementById("chartBTitle").textContent = "(B) Examiner Prior-Art Recall@100 by Cited Grant Era";
        document.getElementById("chartBSub").textContent = "Across 8,000 unseen 2020–26 queries: fraction of true USPTO Examiner citations recovered in Top-100 causal results, binned by cited patent grant year (1976–2025).";
        document.getElementById("chartBFootnote").innerHTML = "<strong>Double collapse exposed:</strong> Vanilla SimCLR drops sharply on pre-2002 vintage citations (Era Shortcut Trap), while <strong>#1 Re-ID (Triplet + Era)</strong> collapses across <em>every</em> decade due to false-negative repulsion. <strong>Ours</strong> dominates across the full 51-year span.";
      } else {
        document.getElementById("chartBTitle").textContent = "(B) 51-Year Archive Growth Across the 2002 Transition (1976–2026)";
        document.getElementById("chartBSub").textContent = "Annual U.S. design patent grants standardized in our 918,019-patent archive — rising nearly 10× from 1976 to 2025–2026 across the 2002 microfilm-to-CAD boundary.";
        document.getElementById("chartBFootnote").innerHTML = "<strong>Why era-invariance is essential:</strong> Post-2002 born-digital CAD grants outnumber 1976–2001 microfilm/PDF grants by more than 4:1, amplifying era-shortcut bias whenever shuffled batches mix eras.";
      }
      renderChartB(null);
    });
  });

  const bCanvas = document.getElementById("chartBCanvas");
  const bTip = document.getElementById("chartBTooltip");
  bCanvas.addEventListener("mousemove", (e) => {
    const rect = bCanvas.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * bCanvas.width;
    if (chartBMode === "recall") {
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
    } else {
      const padL = 54, padR = 22;
      const frac = (rx - padL) / (bCanvas.width - padL - padR);
      if (frac < 0 || frac > 1) { bTip.classList.add("hidden"); renderChartB(null); return; }
      const idx = Math.min(TS.years.length - 1, Math.max(0, Math.floor(frac * TS.years.length)));
      renderChartB(idx);
      const eraLbl = TS.years[idx] <= 2001 ? "Microfilm/PDF Era" : "Born-Digital CAD Era";
      bTip.innerHTML = `<strong>${TS.years[idx]}</strong> <span style="opacity:.75">(${eraLbl})</span><br/>Standardized grants: <strong>${TS.counts[idx].toLocaleString()}</strong>`;
    }
    bTip.classList.remove("hidden");
    const leftPx = Math.min(rect.width - 210, Math.max(8, e.clientX - rect.left + 12));
    bTip.style.left = `${leftPx}px`;
    bTip.style.top = "36px";
  });
  bCanvas.addEventListener("mouseleave", () => {
    bTip.classList.add("hidden");
    renderChartB(null);
  });

  renderEraDriftChart();
  renderChartB();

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
        `#1 Re-ID (Triplet + Era): <strong>${rT}</strong>.`;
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
      else if (activeBaseline === "triplet") bRail.innerHTML = "<span>#1 Re-ID<br/>Triplet<br/>+ Era</span>";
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

  // ---- 5. Render Protected Publication Figures (Figs 2, 3, 5) ----
  drawProtectedFigure("fig2Canvas", "assets/figs/fig2_mech.webp");
  drawProtectedFigure("fig3Canvas", "assets/figs/fig3_geom.webp");
  drawProtectedFigure("fig5Canvas", "assets/figs/fig5_cutoff.webp");

  // ---- 6. Interactive 34-Model Locked Leaderboard ----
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
        <td>${r.m02.toFixed(2)}</td>
        <td>${r.p25.toFixed(2)}</td>
        <td>${r.spr.toFixed(4)}</td>
        <td>${r.dec5.toFixed(1)}</td>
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
      const lowerBetter = ["rank", "spr", "dec5", "exd", "name"].includes(k);
      if (lbSortKey === k) lbSortAsc = !lbSortAsc;
      else { lbSortKey = k; lbSortAsc = lowerBetter; }
      renderLeaderboard();
    });
  });

  renderLeaderboard();
})();
