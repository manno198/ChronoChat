/**
 * ChronoChat — Enhanced UI Builder (30_ui.js)
 * Builds the sidebar DOM: tabs, message cards, stats panel, template library.
 * Premium glassmorphism design with micro-animations.
 */
(function (root) {
  const ns = root.__JTC__;

  function createButton({ id, className, text, label, title, dataset, type = "button" }) {
    const button = document.createElement("button");
    if (id) button.id = id;
    if (className) button.className = className;
    button.type = type;
    button.textContent = text;
    if (label) button.setAttribute("aria-label", label);
    if (title) button.title = title;
    if (dataset) {
      Object.entries(dataset).forEach(([key, value]) => {
        button.dataset[key] = value;
      });
    }
    return button;
  }

  function createSvgIcon(path, viewBox = "0 0 24 24") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = path;
    return svg;
  }

  // SVG icon paths
  const ICONS = {
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    theme: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    export: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    bookmarkFill: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" fill="currentColor"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    ai: '<path d="M12 2a10 10 0 1 0 10 10H12V2z"/><path d="M12 2a10 10 0 0 1 10 10"/><path d="M12 12l-8 4.5"/>',
    stats: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    template: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>',
    focus: '<circle cx="12" cy="12" r="3"/><path d="M3 9a9 9 0 0 1 9-6 9 9 0 0 1 9 6"/><path d="M3 15a9 9 0 0 0 9 6 9 9 0 0 0 9-6"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  };

  // ---------------------------------------------------------------------------
  // Main sidebar builder
  // ---------------------------------------------------------------------------
  function createSidebar() {
    const sidebar = document.createElement("aside");
    sidebar.id = "chatgpt-nav-sidebar";
    sidebar.className = "jtch-sidebar";
    sidebar.setAttribute("aria-label", "ChronoChat navigation");
    sidebar.setAttribute("role", "complementary");

    // --- Header ---
    const header = buildHeader();
    sidebar.appendChild(header);

    // --- Tab navigation ---
    const tabNav = buildTabNav();
    sidebar.appendChild(tabNav);

    // --- Tab panels ---
    const messagesPanel = buildMessagesPanel();
    const statsPanel = buildStatsPlaceholderPanel();
    const templatesPanel = buildTemplatesPanel();

    sidebar.appendChild(messagesPanel);
    sidebar.appendChild(statsPanel);
    sidebar.appendChild(templatesPanel);

    // --- Progress bar ---
    const progressBar = ns.charts.createProgressBar();
    sidebar.appendChild(progressBar);

    // --- Summary panel (overlay inside sidebar) ---
    const summaryPanel = ns.charts.createSummaryPanel();
    sidebar.appendChild(summaryPanel);

    // --- Shortcut help overlay ---
    const helpOverlay = ns.charts.createShortcutHelp();
    sidebar.appendChild(helpOverlay);

    // --- Resize handle ---
    const resizeHandle = document.createElement("div");
    resizeHandle.id = "sidebar-resize-handle";
    resizeHandle.className = "jtch-resize-handle";
    resizeHandle.setAttribute("aria-hidden", "true");
    sidebar.appendChild(resizeHandle);

    return sidebar;
  }

  function buildHeader() {
    const header = document.createElement("div");
    header.className = "jtch-header";

    const titleRow = document.createElement("div");
    titleRow.className = "jtch-title-row";

    // Logo + title
    const logoArea = document.createElement("div");
    logoArea.className = "jtch-logo-area";
    logoArea.innerHTML = `
      <div class="jtch-logo" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="32" height="32" rx="8" fill="url(#logoGrad)"/>
          <defs>
            <linearGradient id="logoGrad" x1="0" y1="0" x2="32" y2="32">
              <stop offset="0%" stop-color="#8B5CF6"/>
              <stop offset="100%" stop-color="#3B82F6"/>
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="8" stroke="white" stroke-width="1.5" fill="none" opacity="0.9"/>
          <path d="M16 8 L16 16 L21 19" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
          <circle cx="16" cy="16" r="1.5" fill="white" opacity="0.9"/>
        </svg>
      </div>
      <div class="jtch-brand">
        <span class="jtch-brand-name">ChronoChat</span>
        <span id="message-count" class="jtch-count" aria-live="polite">0 msgs</span>
      </div>
    `;

    // Action buttons
    const actions = document.createElement("div");
    actions.className = "jtch-header-actions";

    // Theme button
    const themeBtn = document.createElement("button");
    themeBtn.id = "theme-toggle";
    themeBtn.className = "jtch-icon-btn";
    themeBtn.title = "Cycle theme (Auto → Dark → Light)";
    themeBtn.setAttribute("aria-label", "Cycle theme preference");
    themeBtn.appendChild(createSvgIcon(ICONS.theme));

    // Focus mode button
    const focusBtn = document.createElement("button");
    focusBtn.id = "focus-mode-toggle";
    focusBtn.className = "jtch-icon-btn";
    focusBtn.title = "Toggle focus mode";
    focusBtn.setAttribute("aria-label", "Toggle focus mode");
    focusBtn.appendChild(createSvgIcon(ICONS.focus));

    // Help button
    const helpBtn = document.createElement("button");
    helpBtn.id = "shortcut-help-toggle";
    helpBtn.className = "jtch-icon-btn";
    helpBtn.title = "Keyboard shortcuts (?)";
    helpBtn.setAttribute("aria-label", "Show keyboard shortcuts");
    helpBtn.appendChild(createSvgIcon(ICONS.help));

    // AI Summary button
    const aiBtn = document.createElement("button");
    aiBtn.id = "ai-summarize-btn";
    aiBtn.className = "jtch-icon-btn jtch-ai-btn";
    aiBtn.title = "AI Summary (on-device)";
    aiBtn.setAttribute("aria-label", "Generate AI summary");
    aiBtn.appendChild(createSvgIcon(ICONS.ai));

    // Export dropdown
    const exportWrapper = document.createElement("div");
    exportWrapper.className = "jtch-export-wrapper";

    const exportBtn = document.createElement("button");
    exportBtn.id = "export-toggle";
    exportBtn.className = "jtch-icon-btn";
    exportBtn.title = "Export conversation";
    exportBtn.setAttribute("aria-label", "Open export menu");
    exportBtn.appendChild(createSvgIcon(ICONS.export));

    const exportMenu = document.createElement("div");
    exportMenu.id = "export-menu";
    exportMenu.className = "jtch-export-menu hidden";
    exportMenu.setAttribute("role", "menu");

    [
      { format: "json", label: "JSON" },
      { format: "csv", label: "CSV" },
      { format: "md", label: "Markdown" },
      { format: "html", label: "HTML" },
    ].forEach(({ format, label }) => {
      const btn = document.createElement("button");
      btn.className = "jtch-export-option";
      btn.dataset.format = format;
      btn.setAttribute("role", "menuitem");
      btn.textContent = label;
      exportMenu.appendChild(btn);
    });

    exportWrapper.appendChild(exportBtn);
    exportWrapper.appendChild(exportMenu);

    // Close button
    const closeBtn = document.createElement("button");
    closeBtn.id = "sidebar-close";
    closeBtn.className = "jtch-icon-btn jtch-close-btn";
    closeBtn.title = "Close sidebar (Esc)";
    closeBtn.setAttribute("aria-label", "Close ChronoChat sidebar");
    closeBtn.appendChild(createSvgIcon(ICONS.close));

    actions.appendChild(themeBtn);
    actions.appendChild(focusBtn);
    actions.appendChild(aiBtn);
    actions.appendChild(exportWrapper);
    actions.appendChild(helpBtn);
    actions.appendChild(closeBtn);

    titleRow.appendChild(logoArea);
    titleRow.appendChild(actions);
    header.appendChild(titleRow);

    return header;
  }

  function buildTabNav() {
    const nav = document.createElement("div");
    nav.className = "jtch-tab-nav";
    nav.setAttribute("role", "tablist");

    const tabs = [
      { id: "tab-messages", panel: "messages", label: "Messages", icon: ICONS.search },
      { id: "tab-stats", panel: "stats", label: "Stats", icon: ICONS.stats },
      { id: "tab-templates", panel: "templates", label: "Templates", icon: ICONS.template },
    ];

    tabs.forEach(({ id, panel, label, icon }) => {
      const btn = document.createElement("button");
      btn.id = id;
      btn.className = "jtch-tab-btn";
      btn.dataset.panel = panel;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", panel === "messages" ? "true" : "false");

      const iconEl = createSvgIcon(icon);
      const labelEl = document.createElement("span");
      labelEl.textContent = label;

      btn.appendChild(iconEl);
      btn.appendChild(labelEl);
      nav.appendChild(btn);
    });

    return nav;
  }

  function buildMessagesPanel() {
    const panel = document.createElement("div");
    panel.id = "panel-messages";
    panel.className = "jtch-panel jtch-panel-messages active";
    panel.setAttribute("role", "tabpanel");

    // Filter group
    const filterGroup = document.createElement("div");
    filterGroup.className = "jtch-filter-group";
    filterGroup.id = "filter-group";

    [
      { label: "All", value: "all" },
      { label: "You", value: "user" },
      { label: "AI", value: "assistant" },
      { label: "★ Saved", value: "bookmarked" },
    ].forEach((filter, index) => {
      const btn = document.createElement("button");
      btn.className = index === 0 ? "jtch-filter active" : "jtch-filter";
      btn.textContent = filter.label;
      btn.setAttribute("aria-label", `Filter: ${filter.label}`);
      btn.dataset.filter = filter.value;
      filterGroup.appendChild(btn);
    });

    // Collections chip row (shown only for the ★ Saved filter)
    const collectionsRow = document.createElement("div");
    collectionsRow.id = "collections-row";
    collectionsRow.className = "jtch-collections-row hidden";
    collectionsRow.setAttribute("aria-label", "Bookmark collections");

    // Search row
    const searchRow = document.createElement("div");
    searchRow.className = "jtch-search-row";

    const searchWrap = document.createElement("div");
    searchWrap.className = "jtch-search-wrap";

    const searchIcon = document.createElement("span");
    searchIcon.className = "jtch-search-icon";
    searchIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;

    const searchInput = document.createElement("input");
    searchInput.id = "message-search";
    searchInput.className = "jtch-search-input";
    searchInput.type = "text";
    searchInput.placeholder = "Search messages… (/)";
    searchInput.setAttribute("aria-label", "Search messages");
    searchInput.setAttribute("autocomplete", "off");
    searchInput.setAttribute("spellcheck", "false");

    const clearSearch = document.createElement("button");
    clearSearch.id = "search-clear";
    clearSearch.className = "jtch-search-clear";
    clearSearch.setAttribute("aria-label", "Clear search");
    clearSearch.innerHTML = "✕";

    searchWrap.appendChild(searchIcon);
    searchWrap.appendChild(searchInput);
    searchWrap.appendChild(clearSearch);

    const searchToggles = document.createElement("div");
    searchToggles.className = "jtch-search-toggles";

    const regexBtn = createButton({
      id: "regex-toggle",
      className: "jtch-search-toggle",
      text: ".*",
      label: "Toggle regex search",
      title: "Toggle regex mode",
    });

    const caseBtn = createButton({
      id: "case-toggle",
      className: "jtch-search-toggle",
      text: "Aa",
      label: "Toggle case sensitivity",
      title: "Toggle case sensitivity",
    });

    const crossConvBtn = createButton({
      id: "cross-conv-toggle",
      className: "jtch-search-toggle",
      text: "🌐",
      label: "Search across all indexed conversations",
      title: "Search across all conversations you've opened with ChronoChat",
    });

    searchToggles.appendChild(regexBtn);
    searchToggles.appendChild(caseBtn);
    searchToggles.appendChild(crossConvBtn);

    searchRow.appendChild(searchWrap);
    searchRow.appendChild(searchToggles);

    const searchMeta = document.createElement("div");
    searchMeta.id = "search-meta";
    searchMeta.className = "jtch-search-meta";
    searchMeta.textContent = "Press / to search • j/k to navigate • b to bookmark";

    // Status bar
    const status = document.createElement("div");
    status.id = "jtch-status";
    status.className = "jtch-status hidden";
    status.setAttribute("aria-live", "assertive");

    // Message list
    const listContainer = document.createElement("div");
    listContainer.className = "jtch-list-container";

    const messageList = document.createElement("ul");
    messageList.id = "message-list";
    messageList.className = "jtch-list";
    messageList.setAttribute("aria-label", "Conversation messages");
    messageList.setAttribute("role", "listbox");

    listContainer.appendChild(messageList);

    // Prefs row
    const prefsRow = document.createElement("div");
    prefsRow.className = "jtch-prefs-row";

    const compactLabel = document.createElement("label");
    compactLabel.className = "jtch-pref-label";
    const compactCheckbox = document.createElement("input");
    compactCheckbox.type = "checkbox";
    compactCheckbox.id = "pref-compact";
    compactCheckbox.className = "jtch-checkbox";
    compactLabel.appendChild(compactCheckbox);
    compactLabel.appendChild(document.createTextNode(" Compact"));

    const previewLabel = document.createElement("label");
    previewLabel.className = "jtch-pref-label";
    previewLabel.appendChild(document.createTextNode("Preview "));
    const previewSelect = document.createElement("select");
    previewSelect.id = "pref-preview-len";
    previewSelect.className = "jtch-select";
    [80, 120, 160, 200].forEach((val) => {
      const opt = document.createElement("option");
      opt.value = String(val);
      opt.textContent = `${val}ch`;
      previewSelect.appendChild(opt);
    });
    previewLabel.appendChild(previewSelect);

    const autoOpenLabel = document.createElement("label");
    autoOpenLabel.className = "jtch-pref-label";
    const autoOpenCheckbox = document.createElement("input");
    autoOpenCheckbox.type = "checkbox";
    autoOpenCheckbox.id = "pref-auto-open";
    autoOpenCheckbox.className = "jtch-checkbox";
    autoOpenLabel.appendChild(autoOpenCheckbox);
    autoOpenLabel.appendChild(document.createTextNode(" Auto-open"));

    prefsRow.appendChild(compactLabel);
    prefsRow.appendChild(previewLabel);
    prefsRow.appendChild(autoOpenLabel);

    panel.appendChild(filterGroup);
    panel.appendChild(collectionsRow);
    panel.appendChild(searchRow);
    panel.appendChild(searchMeta);
    panel.appendChild(status);
    panel.appendChild(listContainer);
    panel.appendChild(prefsRow);

    return panel;
  }

  function buildStatsPlaceholderPanel() {
    const panel = document.createElement("div");
    panel.id = "panel-stats";
    panel.className = "jtch-panel jtch-panel-stats";
    panel.setAttribute("role", "tabpanel");

    // Will be populated dynamically by features module
    const placeholder = document.createElement("div");
    placeholder.id = "stats-content";
    placeholder.className = "jtch-stats-placeholder";
    placeholder.innerHTML = `
      <div class="jtch-stats-empty">
        <div class="jtch-stats-empty-icon">📊</div>
        <p>Open a conversation to see analytics</p>
      </div>
    `;

    panel.appendChild(placeholder);
    return panel;
  }

  function buildTemplatesPanel() {
    const panel = document.createElement("div");
    panel.id = "panel-templates";
    panel.className = "jtch-panel jtch-panel-templates";
    panel.setAttribute("role", "tabpanel");

    // Search templates
    const searchWrap = document.createElement("div");
    searchWrap.className = "jtch-tpl-search-wrap";

    const tplSearch = document.createElement("input");
    tplSearch.id = "template-search";
    tplSearch.type = "text";
    tplSearch.className = "jtch-search-input";
    tplSearch.placeholder = "Search templates…";
    tplSearch.setAttribute("aria-label", "Search templates");

    searchWrap.appendChild(tplSearch);

    // Category filter
    const catRow = document.createElement("div");
    catRow.id = "template-categories";
    catRow.className = "jtch-tpl-categories";

    // Add template button
    const addBtn = document.createElement("button");
    addBtn.id = "add-template-btn";
    addBtn.className = "jtch-add-tpl-btn";
    addBtn.title = "Save current message as template";
    addBtn.setAttribute("aria-label", "Add new template");
    addBtn.appendChild(createSvgIcon(ICONS.plus));
    addBtn.appendChild(Object.assign(document.createElement("span"), { textContent: "New Template" }));

    // Template list
    const tplList = document.createElement("ul");
    tplList.id = "template-list";
    tplList.className = "jtch-tpl-list";
    tplList.setAttribute("aria-label", "Prompt templates");

    panel.appendChild(searchWrap);
    panel.appendChild(catRow);
    panel.appendChild(addBtn);
    panel.appendChild(tplList);

    return panel;
  }

  // ---------------------------------------------------------------------------
  // Floating toggle button
  // ---------------------------------------------------------------------------
  function createToggleButton() {
    const btn = document.createElement("button");
    btn.id = "chatgpt-nav-toggle";
    btn.className = "jtch-toggle-button";
    btn.setAttribute("aria-label", "Toggle ChronoChat sidebar");
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-hidden", "false");
    btn.title = "Open ChronoChat (Ctrl+J)";
    btn.innerHTML = `
      <svg class="jtch-toggle-icon" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="16" cy="16" r="8" stroke="white" stroke-width="1.8" fill="none"/>
        <path d="M16 8 L16 16 L21 19" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="16" cy="16" r="1.5" fill="white"/>
      </svg>
      <span class="jtch-toggle-label">Chrono</span>
    `;
    return btn;
  }

  // ---------------------------------------------------------------------------
  // Focus mode overlay
  // ---------------------------------------------------------------------------
  function createFocusModeOverlay() {
    const overlay = document.createElement("div");
    overlay.id = "jtch-focus-overlay";
    overlay.className = "jtch-focus-overlay hidden";
    overlay.setAttribute("aria-hidden", "true");
    return overlay;
  }

  // ---------------------------------------------------------------------------
  // Page-level reading progress bar (tracks chat scroll, not selection)
  // ---------------------------------------------------------------------------
  function createPageProgressBar() {
    const bar = document.createElement("div");
    bar.id = "jtch-page-progress";
    bar.setAttribute("aria-hidden", "true");
    bar.setAttribute("role", "progressbar");

    const fill = document.createElement("div");
    fill.id = "jtch-page-progress-fill";
    fill.className = "jtch-page-progress-fill";
    bar.appendChild(fill);

    return bar;
  }

  // ---------------------------------------------------------------------------
  // Ensure UI elements exist
  // ---------------------------------------------------------------------------
  function ensureUiRoot() {
    let sidebar = document.getElementById("chatgpt-nav-sidebar");
    let toggle = document.getElementById("chatgpt-nav-toggle");
    let focusOverlay = document.getElementById("jtch-focus-overlay");
    let pageProgress = document.getElementById("jtch-page-progress");

    if (!toggle) {
      toggle = createToggleButton();
      document.body.appendChild(toggle);
    }

    if (!sidebar) {
      sidebar = createSidebar();
      document.body.appendChild(sidebar);
    }

    if (!focusOverlay) {
      focusOverlay = createFocusModeOverlay();
      document.body.appendChild(focusOverlay);
    }

    if (!pageProgress) {
      pageProgress = createPageProgressBar();
      document.body.appendChild(pageProgress);
    }

    ns.state.runtime.focusModeOverlay = focusOverlay;
    return { sidebar, toggle, focusOverlay, pageProgress };
  }

  ns.ui = {
    ensureUiRoot,
    createButton,
    createSvgIcon,
    ICONS,
  };
})(globalThis);
