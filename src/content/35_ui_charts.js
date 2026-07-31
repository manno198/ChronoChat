/**
 * ChronoChat — SVG Chart Components (35_ui_charts.js)
 * Pure JS/SVG data visualizations. No external chart library.
 * Renders: bar charts, word ratio rings, stat cards.
 */
(function (root) {
  const ns = root.__JTC__;

  // ---------------------------------------------------------------------------
  // SVG Helpers
  // ---------------------------------------------------------------------------
  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  function svgText(text, attrs = {}) {
    const el = svgEl("text", attrs);
    el.textContent = text;
    return el;
  }

  // ---------------------------------------------------------------------------
  // Donut Ring — user vs assistant word ratio
  // ---------------------------------------------------------------------------
  function createWordRatioRing(userWords, assistantWords, size = 80) {
    const total = userWords + assistantWords || 1;
    const userRatio = userWords / total;

    const r = (size / 2) * 0.72;
    const cx = size / 2;
    const cy = size / 2;
    const strokeWidth = size * 0.12;
    const circumference = 2 * Math.PI * r;
    const userDash = userRatio * circumference;

    const svg = svgEl("svg", {
      width: size,
      height: size,
      viewBox: `0 0 ${size} ${size}`,
      class: "jtch-ring-chart",
      "aria-hidden": "true",
    });

    // Background track
    const track = svgEl("circle", {
      cx, cy, r,
      fill: "none",
      stroke: "rgba(255,255,255,0.08)",
      "stroke-width": strokeWidth,
    });

    // User segment
    const userArc = svgEl("circle", {
      cx, cy, r,
      fill: "none",
      stroke: "rgba(139,92,246,0.85)", // violet for user
      "stroke-width": strokeWidth,
      "stroke-dasharray": `${userDash} ${circumference - userDash}`,
      "stroke-dashoffset": circumference * 0.25, // start at top
      "stroke-linecap": "round",
      style: "transition: stroke-dasharray 0.5s ease",
    });

    // Center label
    const label = svgText(`${Math.round(userRatio * 100)}%`, {
      x: cx, y: cy + 1,
      "text-anchor": "middle",
      "dominant-baseline": "middle",
      fill: "rgba(255,255,255,0.9)",
      "font-size": size * 0.18,
      "font-weight": "700",
      "font-family": "ui-sans-serif, system-ui, sans-serif",
    });

    svg.appendChild(track);
    svg.appendChild(userArc);
    svg.appendChild(label);
    return svg;
  }

  // ---------------------------------------------------------------------------
  // Mini Bar Chart — message length distribution
  // ---------------------------------------------------------------------------
  function createBarChart(values, labels, width = 200, height = 56) {
    if (!values || values.length === 0) return document.createElement("div");

    const max = Math.max(...values, 1);
    const barWidth = Math.floor((width - (values.length - 1) * 3) / values.length);
    const svg = svgEl("svg", {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      class: "jtch-bar-chart",
      "aria-hidden": "true",
    });

    values.forEach((value, i) => {
      const barH = Math.max(3, Math.round((value / max) * (height - 16)));
      const x = i * (barWidth + 3);
      const y = height - barH - 14;

      // Bar
      const bar = svgEl("rect", {
        x, y,
        width: barWidth,
        height: barH,
        rx: 3,
        fill: i % 2 === 0 ? "rgba(139,92,246,0.7)" : "rgba(59,130,246,0.7)",
        style: "transition: height 0.4s ease, y 0.4s ease",
      });

      svg.appendChild(bar);

      // Label
      if (labels && labels[i]) {
        const label = svgText(String(labels[i]).slice(0, 3), {
          x: x + barWidth / 2,
          y: height - 2,
          "text-anchor": "middle",
          fill: "rgba(255,255,255,0.45)",
          "font-size": "8",
          "font-family": "ui-sans-serif, system-ui, sans-serif",
        });
        svg.appendChild(label);
      }
    });

    return svg;
  }

  // ---------------------------------------------------------------------------
  // Topic Tag — individual keyword chip
  // ---------------------------------------------------------------------------
  function createTopicTag(term, score, maxScore) {
    const tag = document.createElement("button");
    tag.className = "jtch-topic-tag";
    tag.textContent = term;
    tag.title = `Relevance: ${Math.round((score / maxScore) * 100)}%`;
    tag.dataset.searchTerm = term;
    // Opacity based on relative score
    const opacity = 0.5 + 0.5 * (score / maxScore);
    tag.style.setProperty("--tag-opacity", String(opacity));
    return tag;
  }

  // ---------------------------------------------------------------------------
  // Timeline — one segment per message, width by word count, clickable
  // ---------------------------------------------------------------------------
  function createTimeline(messages) {
    const wrap = document.createElement("div");
    wrap.className = "jtch-timeline";
    wrap.setAttribute("role", "list");
    wrap.setAttribute("aria-label", "Conversation timeline");

    const maxWords = Math.max(...messages.map((m) => m.wordCount || 0), 1);
    messages.forEach((m) => {
      const seg = document.createElement("div");
      seg.className = `jtch-timeline-seg role-${m.role}`;
      seg.dataset.messageIndex = String(m.index);
      seg.style.flexGrow = String(
        Math.max(1, Math.round(((m.wordCount || 0) / maxWords) * 10))
      );
      seg.title = m.preview ? m.preview.slice(0, 80) : "";
      seg.setAttribute("role", "listitem");
      seg.tabIndex = 0;
      wrap.appendChild(seg);
    });
    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Heatmap — bucketed message density across the conversation
  // ---------------------------------------------------------------------------
  function createHeatmap(buckets) {
    const wrap = document.createElement("div");
    wrap.className = "jtch-heatmap";
    wrap.setAttribute("aria-hidden", "true");
    (buckets || []).forEach((intensity) => {
      const bar = document.createElement("div");
      bar.className = "jtch-heatmap-bar";
      bar.style.setProperty("--heat", String(intensity));
      wrap.appendChild(bar);
    });
    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Stats Panel DOM
  // ---------------------------------------------------------------------------
  function createStatsPanel(stats, messages) {
    const panel = document.createElement("div");
    panel.id = "jtch-stats-panel";
    panel.className = "jtch-stats-panel";

    // --- Stats cards row ---
    const cardsRow = document.createElement("div");
    cardsRow.className = "jtch-stats-cards";

    const cards = [
      { label: "Messages", value: stats.totalMessages, icon: "💬" },
      { label: "Words", value: stats.totalWords.toLocaleString(), icon: "📝" },
      { label: "Read", value: `~${stats.readingTime}m`, icon: "⏱" },
      { label: "Code", value: stats.codeBlockCount, icon: "{ }" },
    ];

    cards.forEach(({ label, value, icon }) => {
      const card = document.createElement("div");
      card.className = "jtch-stat-card";
      card.innerHTML = `
        <span class="jtch-stat-icon">${icon}</span>
        <span class="jtch-stat-value">${value}</span>
        <span class="jtch-stat-label">${label}</span>
      `;
      cardsRow.appendChild(card);
    });

    // --- Word ratio row ---
    const ratioRow = document.createElement("div");
    ratioRow.className = "jtch-ratio-row";

    const ratioRing = createWordRatioRing(stats.userWords, stats.assistantWords, 72);

    const ratioLegend = document.createElement("div");
    ratioLegend.className = "jtch-ratio-legend";
    ratioLegend.innerHTML = `
      <div class="jtch-ratio-legend-item user">
        <span class="jtch-ratio-dot"></span>
        <span>You — ${stats.userWords.toLocaleString()} words</span>
      </div>
      <div class="jtch-ratio-legend-item assistant">
        <span class="jtch-ratio-dot"></span>
        <span>AI — ${stats.assistantWords.toLocaleString()} words</span>
      </div>
      ${stats.avgReadabilityScore > 0 ? `
      <div class="jtch-readability">
        Readability: ${stats.avgReadabilityScore}/100
      </div>` : ""}
    `;

    ratioRow.appendChild(ratioRing);
    ratioRow.appendChild(ratioLegend);

    // --- Conversation flow: timeline + heatmap ---
    let flowSection = null;
    if (messages && messages.length > 0) {
      flowSection = document.createElement("div");
      flowSection.className = "jtch-flow-section";

      const flowLabel = document.createElement("div");
      flowLabel.className = "jtch-topic-label";
      flowLabel.textContent = "Conversation flow";

      flowSection.appendChild(flowLabel);
      flowSection.appendChild(createTimeline(messages));
      if (stats.heatmapBuckets && stats.heatmapBuckets.length > 0) {
        flowSection.appendChild(createHeatmap(stats.heatmapBuckets));
      }
    }

    // --- Message length distribution ---
    let lengthSection = null;
    if (stats.messageLengths && stats.messageLengths.length > 0) {
      lengthSection = document.createElement("div");
      lengthSection.className = "jtch-length-section";

      const lengthLabel = document.createElement("div");
      lengthLabel.className = "jtch-topic-label";
      lengthLabel.textContent = "Recent message lengths";

      const chartWrap = document.createElement("div");
      chartWrap.className = "jtch-bar-chart-wrap";
      chartWrap.appendChild(
        createBarChart(stats.messageLengths, stats.messageLabels, 264, 64)
      );

      lengthSection.appendChild(lengthLabel);
      lengthSection.appendChild(chartWrap);
    }

    // --- Topic tags ---
    let topicSection = null;
    if (stats.topTopics && stats.topTopics.length > 0) {
      topicSection = document.createElement("div");
      topicSection.className = "jtch-topic-section";

      const topicLabel = document.createElement("div");
      topicLabel.className = "jtch-topic-label";
      topicLabel.textContent = "Topics";

      const tagCloud = document.createElement("div");
      tagCloud.className = "jtch-tag-cloud";
      const maxScore = stats.topTopics[0]?.score || 1;
      stats.topTopics.forEach(({ term, score }) => {
        tagCloud.appendChild(createTopicTag(term, score, maxScore));
      });

      topicSection.appendChild(topicLabel);
      topicSection.appendChild(tagCloud);
    }

    panel.appendChild(cardsRow);
    panel.appendChild(ratioRow);
    if (flowSection) panel.appendChild(flowSection);
    if (lengthSection) panel.appendChild(lengthSection);
    if (topicSection) panel.appendChild(topicSection);

    return panel;
  }

  // ---------------------------------------------------------------------------
  // Progress Bar — shows conversation position
  // ---------------------------------------------------------------------------
  function createProgressBar() {
    const bar = document.createElement("div");
    bar.id = "jtch-progress-bar";
    bar.className = "jtch-progress-bar";
    bar.setAttribute("aria-hidden", "true");
    bar.setAttribute("role", "progressbar");

    const fill = document.createElement("div");
    fill.className = "jtch-progress-fill";
    fill.id = "jtch-progress-fill";
    bar.appendChild(fill);

    return bar;
  }

  function updateProgressBar(selectedIndex, totalMessages) {
    const fill = document.getElementById("jtch-progress-fill");
    if (!fill) return;
    const pct =
      totalMessages > 1 ? Math.round((selectedIndex / (totalMessages - 1)) * 100) : 0;
    fill.style.width = `${pct}%`;
  }

  // ---------------------------------------------------------------------------
  // Summary Panel
  // ---------------------------------------------------------------------------
  function createSummaryPanel() {
    const panel = document.createElement("div");
    panel.id = "jtch-summary-panel";
    panel.className = "jtch-summary-panel hidden";

    const header = document.createElement("div");
    header.className = "jtch-summary-header";
    header.innerHTML = `
      <span class="jtch-summary-title">✨ AI Summary</span>
      <button id="jtch-summary-close" class="jtch-summary-close" aria-label="Close summary">✕</button>
    `;

    const body = document.createElement("div");
    body.id = "jtch-summary-body";
    body.className = "jtch-summary-body";
    body.textContent = "Generating summary…";

    panel.appendChild(header);
    panel.appendChild(body);
    return panel;
  }

  // ---------------------------------------------------------------------------
  // Keyboard Shortcut Help Panel
  // ---------------------------------------------------------------------------
  function createShortcutHelp() {
    const overlay = document.createElement("div");
    overlay.id = "jtch-shortcut-overlay";
    overlay.className = "jtch-shortcut-overlay hidden";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Keyboard shortcuts");

    const shortcuts = [
      { key: "Ctrl+J", desc: "Toggle sidebar" },
      { key: "/", desc: "Focus search" },
      { key: "j / k", desc: "Next / previous message" },
      { key: "Enter", desc: "Jump to message" },
      { key: "b", desc: "Bookmark selected message" },
      { key: "Esc", desc: "Clear search / close sidebar" },
      { key: "?", desc: "Show this help" },
    ];

    overlay.innerHTML = `
      <div class="jtch-shortcut-card">
        <div class="jtch-shortcut-title">⌨️ Keyboard Shortcuts</div>
        ${shortcuts
          .map(
            (s) => `
          <div class="jtch-shortcut-row">
            <kbd class="jtch-kbd">${s.key}</kbd>
            <span class="jtch-shortcut-desc">${s.desc}</span>
          </div>
        `
          )
          .join("")}
        <div class="jtch-shortcut-close-hint">Press <kbd class="jtch-kbd">?</kbd> or <kbd class="jtch-kbd">Esc</kbd> to close</div>
      </div>
    `;

    return overlay;
  }

  // ---------------------------------------------------------------------------
  // Exports
  // ---------------------------------------------------------------------------
  ns.charts = {
    createWordRatioRing,
    createBarChart,
    createTimeline,
    createHeatmap,
    createTopicTag,
    createStatsPanel,
    createProgressBar,
    updateProgressBar,
    createSummaryPanel,
    createShortcutHelp,
  };
})(globalThis);
