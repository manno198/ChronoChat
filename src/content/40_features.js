(function (root) {
  const ns = root.__JTC__;
  const state = ns.state;
  const { clamp, escapeRegExp, createFilenameTimestamp, generateId, copyToClipboard } = ns.utils;

  function getEl(id) { return document.getElementById(id); }
  function getMessageList() { return getEl("message-list"); }

  // ─── Status bar ───────────────────────────────────────────────────────────
  function setStatus(message, tone = "info") {
    const el = getEl("jtch-status");
    if (!el) return;
    if (!message) { el.textContent = ""; el.className = "jtch-status hidden"; return; }
    el.textContent = message;
    el.className = `jtch-status jtch-status-${tone}`;
    if (tone === "success" || tone === "info") {
      setTimeout(() => { if (el.textContent === message) { el.textContent = ""; el.className = "jtch-status hidden"; } }, 2800);
    }
  }

  // ─── Theme ─────────────────────────────────────────────────────────────────
  function updateThemeUi() {
    const pref = state.ui.themePreference;
    const effective = pref === "system-like" ? ns.dom.detectHostTheme() : pref;
    state.ui.effectiveTheme = effective;
    const cls = effective === "dark" ? "theme-dark" : "theme-light";
    ["chatgpt-nav-sidebar", "chatgpt-nav-toggle"].forEach(id => {
      const el = getEl(id);
      if (!el) return;
      el.classList.remove("theme-dark", "theme-light");
      el.classList.add(cls);
    });
    const toggle = getEl("theme-toggle");
    if (toggle) toggle.title = `Theme: ${pref} (click to cycle)`;
  }

  function cycleThemePreference() {
    const order = ["system-like", "dark", "light"];
    state.ui.themePreference = order[(order.indexOf(state.ui.themePreference) + 1) % order.length];
    updateThemeUi();
    ns.storage.persistTheme();
  }

  // ─── Tab switching ─────────────────────────────────────────────────────────
  function switchTab(tab) {
    if (!["messages", "stats", "templates"].includes(tab)) return;
    state.ui.activeTab = tab;
    ["messages", "stats", "templates"].forEach(t => {
      const panel = getEl(`panel-${t}`);
      const btn   = getEl(`tab-${t}`);
      if (panel) panel.classList.toggle("active", t === tab);
      if (btn)   btn.setAttribute("aria-selected", t === tab ? "true" : "false");
    });
    if (tab === "stats") renderStatsPanel();
    if (tab === "templates") renderTemplateList();
    ns.storage.persistPrefs();
  }

  // ─── Search ────────────────────────────────────────────────────────────────
  function compileSearchPattern(term, isRegex, caseSensitive) {
    if (!term) return { matcher: null, error: null };
    try {
      const src = isRegex ? term : escapeRegExp(term);
      const re  = new RegExp(src, caseSensitive ? "u" : "iu");
      return { matcher: msg => re.test(msg), error: null };
    } catch (e) {
      return { matcher: null, error: "Invalid regex syntax" };
    }
  }

  function applySearchState(partial) {
    const s = { ...state.ui.search, ...partial };
    s.term = String(s.term || "");
    const { matcher, error } = compileSearchPattern(s.term, s.isRegex, s.caseSensitive);
    if (!s.term)      { s.matcher = null; s.lastValidMatcher = null; s.lastError = null; }
    else if (error)   { s.matcher = s.lastValidMatcher; s.lastError = error; }
    else              { s.matcher = matcher; s.lastValidMatcher = matcher; s.lastError = null; }
    state.ui.search = s;
    state.ui.virtualization.start = 0;
    renderFiltersAndMessages();
  }

  function doesMessageMatch(msg) {
    const { term, matcher, caseSensitive } = state.ui.search;
    if (!term) return true;
    if (matcher) return matcher(msg.fullText) || matcher(msg.preview);
    const h = caseSensitive ? `${msg.fullText} ${msg.preview}` : `${msg.fullText} ${msg.preview}`.toLowerCase();
    return h.includes(caseSensitive ? term : term.toLowerCase());
  }

  // ─── Bookmarks ─────────────────────────────────────────────────────────────
  function isBookmarked(index) { return state.bookmarks.data.has(index); }

  function toggleBookmark(index, note = "") {
    if (state.bookmarks.data.has(index)) {
      state.bookmarks.data.delete(index);
      setStatus("Bookmark removed", "info");
    } else {
      state.bookmarks.data.set(index, { note, createdAt: new Date().toISOString() });
      setStatus("★ Bookmarked!", "success");
    }
    ns.storage.persistBookmarks();
    renderFiltersAndMessages();
  }

  function bookmarkSelectedMessage() {
    if (state.ui.selectedMessageIndex >= 0) toggleBookmark(state.ui.selectedMessageIndex);
  }

  // ─── Collections ────────────────────────────────────────────────────────────
  function addCollection(name) {
    if (!name) return null;
    const collection = { id: `col_${generateId()}`, name, color: "", createdAt: new Date().toISOString() };
    state.collections.push(collection);
    ns.storage.persistCollections();
    renderFiltersAndMessages();
    setStatus(`Collection "${name}" created!`, "success");
    return collection;
  }

  function deleteCollection(id) {
    state.collections = state.collections.filter(c => c.id !== id);
    state.bookmarks.data.forEach(entry => {
      if (entry.collectionId === id) entry.collectionId = null;
    });
    if (state.ui.activeCollectionId === id) state.ui.activeCollectionId = null;
    ns.storage.persistCollections();
    ns.storage.persistBookmarks();
    renderFiltersAndMessages();
    setStatus("Collection deleted", "info");
  }

  function assignBookmarkToCollection(index, collectionId) {
    const entry = state.bookmarks.data.get(index);
    if (!entry) return;
    entry.collectionId = collectionId || null;
    ns.storage.persistBookmarks();
    renderFiltersAndMessages();
  }

  function setActiveCollection(id) {
    state.ui.activeCollectionId = state.ui.activeCollectionId === id ? null : id;
    renderFiltersAndMessages();
  }

  // ─── Filter & virtual list ─────────────────────────────────────────────────
  function computeVisibleIndices() {
    const indices = [];
    state.conversation.messages.forEach(msg => {
      const filterOk = state.ui.currentFilter === "all" || state.ui.currentFilter === msg.role
        || (state.ui.currentFilter === "bookmarked" && isBookmarked(msg.index));
      const collectionOk = state.ui.currentFilter !== "bookmarked" || !state.ui.activeCollectionId
        || state.bookmarks.data.get(msg.index)?.collectionId === state.ui.activeCollectionId;
      if (filterOk && collectionOk && doesMessageMatch(msg)) indices.push(msg.index);
    });
    state.conversation.visibleIndices = indices;
    state.ui.search.matchCount = indices.length;
    return indices;
  }

  function getVirtualWindow(indices) {
    if (indices.length <= ns.config.virtualListThreshold)
      return { windowIndices: indices, canLoadOlder: false };
    const pageSize = ns.config.virtualListPageSize;
    const maxStart = Math.max(0, indices.length - pageSize);
    const start = clamp(state.ui.virtualization.start, 0, maxStart);
    state.ui.virtualization.start = start;
    return { windowIndices: indices.slice(start), canLoadOlder: start > 0 };
  }

  // ─── Message card rendering ─────────────────────────────────────────────────
  function createMessageItem(msg) {
    const item = document.createElement("li");
    item.className = `jtch-item role-${msg.role}${isBookmarked(msg.index) ? " bookmarked" : ""}`;
    item.dataset.messageIndex = String(msg.index);
    item.dataset.role = msg.role;
    item.tabIndex = 0;
    item.setAttribute("role", "option");
    item.setAttribute("aria-label", `${msg.role}: ${msg.preview}`);
    if (state.ui.currentFilter === "bookmarked") item.draggable = true;

    // Badge
    const badge = document.createElement("span");
    badge.className = "jtch-role-badge";
    badge.textContent = msg.role === "assistant" ? "AI" : msg.role === "user" ? "You" : "—";

    // Main content area
    const content = document.createElement("div");
    content.className = "jtch-item-content";

    const text = document.createElement("span");
    text.className = "jtch-item-text";
    const maxLen = clamp(state.ui.previewLen, 80, ns.config.maxPreviewLength + 60);
    text.textContent = msg.preview.length > maxLen ? `${msg.preview.slice(0, maxLen)}…` : msg.preview;

    // Metadata row
    const meta = document.createElement("div");
    meta.className = "jtch-item-meta";
    const chips = [];
    if (msg.wordCount) chips.push(`${msg.wordCount}w`);
    if (msg.hasCode)   chips.push("{ }");
    if (msg.hasUrl)    chips.push("🔗");
    if (msg.isQuestion) chips.push("?");
    meta.textContent = chips.join(" · ");

    content.appendChild(text);
    if (chips.length > 0) content.appendChild(meta);

    // Actions
    const actions = document.createElement("div");
    actions.className = "jtch-item-actions";

    const bmBtn = document.createElement("button");
    bmBtn.className = "jtch-item-btn jtch-bm-btn";
    bmBtn.dataset.action = "bookmark";
    bmBtn.dataset.index = String(msg.index);
    bmBtn.setAttribute("aria-label", isBookmarked(msg.index) ? "Remove bookmark" : "Bookmark this message");
    bmBtn.title = isBookmarked(msg.index) ? "Remove bookmark" : "Bookmark (b)";
    bmBtn.textContent = isBookmarked(msg.index) ? "★" : "☆";

    const copyBtn = document.createElement("button");
    copyBtn.className = "jtch-item-btn";
    copyBtn.dataset.action = "copy";
    copyBtn.dataset.index = String(msg.index);
    copyBtn.setAttribute("aria-label", "Copy message");
    copyBtn.title = "Copy text";
    copyBtn.textContent = "⎘";

    actions.appendChild(bmBtn);
    actions.appendChild(copyBtn);

    item.appendChild(badge);
    item.appendChild(content);
    item.appendChild(actions);
    return item;
  }

  function renderMessageList(windowIndices, canLoadOlder) {
    const list = getMessageList();
    if (!list) return;
    list.innerHTML = "";

    if (canLoadOlder) {
      const older = document.createElement("li");
      older.className = "jtch-load-older";
      older.textContent = "↑ Load earlier";
      older.dataset.action = "load-older";
      older.tabIndex = 0;
      list.appendChild(older);
    }

    if (windowIndices.length === 0) {
      const empty = document.createElement("li");
      empty.className = "jtch-empty";
      empty.innerHTML = `<span>${state.ui.search.term ? "No messages match your search." : "No messages found yet."}</span>`;
      list.appendChild(empty);
      return;
    }

    windowIndices.forEach(idx => {
      const msg = state.conversation.messages[idx];
      if (msg) list.appendChild(createMessageItem(msg));
    });
    syncSelection();
  }

  function renderFiltersAndMessages() {
    updateFilterUi();
    updatePreferenceUi();
    updateSearchUi();
    updateCountUi();

    if (state.ui.crossConvSearch) {
      renderCrossConvResults();
      return;
    }

    const vis = computeVisibleIndices();
    const { windowIndices, canLoadOlder } = getVirtualWindow(vis);
    renderMessageList(windowIndices, canLoadOlder);
    renderCollectionsRow();
    updateSearchMeta();
  }

  // ─── Collections row ────────────────────────────────────────────────────────
  function renderCollectionsRow() {
    const row = getEl("collections-row");
    if (!row) return;
    const show = state.ui.currentFilter === "bookmarked" && !state.ui.crossConvSearch;
    row.classList.toggle("hidden", !show);
    if (!show) return;

    row.innerHTML = "";
    state.collections.forEach(col => {
      const count = Array.from(state.bookmarks.data.values()).filter(b => b.collectionId === col.id).length;
      const chip = document.createElement("button");
      chip.className = `jtch-collection-chip${state.ui.activeCollectionId === col.id ? " active" : ""}`;
      chip.dataset.collectionId = col.id;
      chip.textContent = `${col.name} (${count})`;
      chip.title = "Click to filter · drag a bookmark here to add it · double-click to delete";
      row.appendChild(chip);
    });

    const addChip = document.createElement("button");
    addChip.className = "jtch-collection-chip jtch-collection-add";
    addChip.id = "add-collection-btn";
    addChip.textContent = "+ New";
    addChip.setAttribute("aria-label", "Create a new collection");
    row.appendChild(addChip);
  }

  // ─── Cross-conversation search ──────────────────────────────────────────────
  function toggleCrossConvSearch() {
    state.ui.crossConvSearch = !state.ui.crossConvSearch;
    state.ui.virtualization.start = 0;
    renderFiltersAndMessages();
  }

  async function renderCrossConvResults() {
    const list = getMessageList();
    if (!list) return;
    const index = await ns.storage.loadConversationIndex();
    const results = ns.storage.searchConversationIndex(index, state.ui.search.term);
    state.ui.search.matchCount = results.length;

    const meta = getEl("search-meta");
    if (meta) {
      meta.textContent = `${results.length} conversation${results.length === 1 ? "" : "s"} indexed`;
      meta.className = "jtch-search-meta";
    }

    list.innerHTML = "";
    if (results.length === 0) {
      const empty = document.createElement("li");
      empty.className = "jtch-empty";
      empty.innerHTML = `<span>No indexed conversations match your search.</span>`;
      list.appendChild(empty);
      return;
    }

    results.forEach(entry => {
      const item = document.createElement("li");
      item.className = "jtch-conv-result";
      item.dataset.conversationId = entry.id;
      item.tabIndex = 0;
      item.setAttribute("role", "option");
      item.innerHTML = `
        <div class="jtch-conv-result-title">${escapeHtml(entry.title)}</div>
        <div class="jtch-conv-result-meta">${entry.messageCount} messages</div>
      `;
      list.appendChild(item);
    });
  }

  function openConversationResult(conversationId) {
    const path = ns.utils.conversationIdToPath(conversationId);
    root.location.href = path;
  }

  // ─── UI sync helpers ────────────────────────────────────────────────────────
  function updateSearchMeta() {
    const meta = getEl("search-meta");
    if (!meta) return;
    if (state.ui.search.lastError) { meta.textContent = `${state.ui.search.lastError} — Keeping previous valid search.`; meta.className = "jtch-search-meta error"; return; }
    const { term, matchCount } = state.ui.search;
    if (!term) { meta.textContent = "Press / to search • j/k navigate • b bookmark"; meta.className = "jtch-search-meta"; return; }
    meta.textContent = `${matchCount} match${matchCount === 1 ? "" : "es"}${state.ui.search.isRegex ? " · regex" : ""}`;
    meta.className = "jtch-search-meta";
  }

  function updateFilterUi() {
    document.querySelectorAll("#filter-group .jtch-filter").forEach(btn =>
      btn.classList.toggle("active", btn.dataset.filter === state.ui.currentFilter)
    );
  }

  function updatePreferenceUi() {
    const compact = getEl("pref-compact");
    const preview = getEl("pref-preview-len");
    const autoOpen = getEl("pref-auto-open");
    if (compact) compact.checked = state.ui.compact;
    if (preview) preview.value = String(state.ui.previewLen);
    if (autoOpen) autoOpen.checked = state.ui.autoOpen;
  }

  function updateSearchUi() {
    const inp = getEl("message-search");
    const rx  = getEl("regex-toggle");
    const cs  = getEl("case-toggle");
    const cross = getEl("cross-conv-toggle");
    if (inp) inp.value = state.ui.search.term;
    if (rx)  rx.classList.toggle("active", state.ui.search.isRegex);
    if (cs)  cs.classList.toggle("active", state.ui.search.caseSensitive);
    if (cross) cross.classList.toggle("active", state.ui.crossConvSearch);
  }

  function updateCountUi() {
    const el = getEl("message-count");
    if (el) el.textContent = `${state.conversation.messages.length} msgs`;
  }

  function syncSelection() {
    document.querySelectorAll("#message-list li[data-message-index]").forEach(item => {
      item.classList.toggle("selected", Number(item.dataset.messageIndex) === state.ui.selectedMessageIndex);
    });
  }

  // ─── Navigation ────────────────────────────────────────────────────────────
  function selectMessage(index) { state.ui.selectedMessageIndex = index; syncSelection(); ns.charts.updateProgressBar(index, state.conversation.messages.length); }
  function clearSelection() { state.ui.selectedMessageIndex = -1; syncSelection(); }

  function selectRelativeMessage(step) {
    const items = Array.from(getMessageList()?.querySelectorAll("li[data-message-index]") || []);
    if (!items.length) { state.ui.selectedMessageIndex = -1; return; }
    const cur = items.findIndex(i => Number(i.dataset.messageIndex) === state.ui.selectedMessageIndex);
    const next = cur === -1 ? (step >= 0 ? 0 : items.length - 1) : (cur + step + items.length) % items.length;
    selectMessage(Number(items[next].dataset.messageIndex));
    items[next].scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function scrollToMessage(index) {
    const msg = state.conversation.messages[index];
    if (!msg?.domNode) return;
    msg.domNode.scrollIntoView({ behavior: "smooth", block: "center" });
    msg.domNode.classList.add("jtch-target-highlight");
    root.setTimeout(() => msg.domNode?.classList.remove("jtch-target-highlight"), ns.config.highlightDuration);
  }

  function focusSearch() { const el = getEl("message-search"); if (el) { el.focus(); el.select(); } }

  function setFilter(filter) {
    if (!ns.constants.filters.includes(filter)) return;
    state.ui.currentFilter = filter;
    state.ui.virtualization.start = 0;
    renderFiltersAndMessages();
  }

  function setCompact(val) {
    state.ui.compact = Boolean(val);
    getMessageList()?.classList.toggle("compact", state.ui.compact);
    ns.storage.persistPrefs();
  }

  function setPreviewLength(val) {
    state.ui.previewLen = clamp(Number(val) || 120, 80, 220);
    ns.storage.persistPrefs();
    renderFiltersAndMessages();
  }

  function setAutoOpen(val) {
    state.ui.autoOpen = Boolean(val);
    ns.storage.persistPrefs();
  }

  // ─── Stats Panel ───────────────────────────────────────────────────────────
  function renderStatsPanel() {
    const container = getEl("stats-content");
    if (!container) return;
    if (state.conversation.messages.length === 0) {
      container.innerHTML = `<div class="jtch-stats-empty"><div class="jtch-stats-empty-icon">📊</div><p>Open a conversation to see analytics</p></div>`;
      return;
    }
    if (!state.conversation.stats || state.conversation.statsStale) {
      state.conversation.stats = ns.analytics.computeStats(state.conversation.messages);
      state.conversation.statsStale = false;
    }
    container.innerHTML = "";
    container.appendChild(ns.charts.createStatsPanel(state.conversation.stats, state.conversation.messages));

    // Topic tag clicks → search
    container.querySelectorAll(".jtch-topic-tag").forEach(tag => {
      tag.addEventListener("click", () => {
        switchTab("messages");
        applySearchState({ term: tag.dataset.searchTerm });
      });
    });

    // Timeline segment clicks → jump to message
    container.querySelectorAll(".jtch-timeline-seg[data-message-index]").forEach(seg => {
      seg.addEventListener("click", () => {
        const idx = Number(seg.dataset.messageIndex);
        switchTab("messages");
        selectMessage(idx);
        scrollToMessage(idx);
      });
    });
  }

  // ─── Template panel ────────────────────────────────────────────────────────
  function renderTemplateList() {
    const list = getEl("template-list");
    if (!list) return;
    const search = (state.ui.templateSearch || "").toLowerCase();
    const cat    = state.ui.templateCategory || "all";
    list.innerHTML = "";

    const filtered = state.templates.filter(t => {
      const matchesSearch = !search || t.name.toLowerCase().includes(search) || t.content.toLowerCase().includes(search);
      const matchesCat    = cat === "all" || t.category === cat;
      return matchesSearch && matchesCat;
    });

    if (filtered.length === 0) {
      list.innerHTML = `<li class="jtch-empty"><span>No templates found</span></li>`;
      return;
    }

    filtered.forEach(tpl => {
      const item = document.createElement("li");
      item.className = "jtch-tpl-item";
      item.dataset.tplId = tpl.id;

      const header = document.createElement("div");
      header.className = "jtch-tpl-header";

      const info = document.createElement("div");
      info.className = "jtch-tpl-info";
      info.innerHTML = `<span class="jtch-tpl-name">${escapeHtml(tpl.name)}</span><span class="jtch-tpl-cat">${escapeHtml(tpl.category)}</span>`;

      const actions = document.createElement("div");
      actions.className = "jtch-tpl-actions";

      const useBtn = document.createElement("button");
      useBtn.className = "jtch-tpl-btn jtch-tpl-use";
      useBtn.dataset.action = "use-template";
      useBtn.dataset.tplId = tpl.id;
      useBtn.title = "Copy to clipboard";
      useBtn.textContent = "Use";

      if (!tpl.isBuiltIn) {
        const delBtn = document.createElement("button");
        delBtn.className = "jtch-tpl-btn jtch-tpl-del";
        delBtn.dataset.action = "delete-template";
        delBtn.dataset.tplId = tpl.id;
        delBtn.title = "Delete template";
        delBtn.textContent = "✕";
        actions.appendChild(delBtn);
      }

      actions.appendChild(useBtn);
      header.appendChild(info);
      header.appendChild(actions);

      const preview = document.createElement("div");
      preview.className = "jtch-tpl-preview";
      preview.textContent = tpl.content.slice(0, 100) + (tpl.content.length > 100 ? "…" : "");

      item.appendChild(header);
      item.appendChild(preview);
      list.appendChild(item);
    });

    renderTemplateCategories();
  }

  function renderTemplateCategories() {
    const el = getEl("template-categories");
    if (!el) return;
    const cats = ["all", ...new Set(state.templates.map(t => t.category))];
    el.innerHTML = "";
    cats.forEach(cat => {
      const btn = document.createElement("button");
      btn.className = `jtch-tpl-cat-btn${cat === (state.ui.templateCategory || "all") ? " active" : ""}`;
      btn.dataset.category = cat;
      btn.textContent = cat === "all" ? "All" : cat;
      el.appendChild(btn);
    });
  }

  async function useTemplate(tplId) {
    const tpl = state.templates.find(t => t.id === tplId);
    if (!tpl) return;
    tpl.usageCount = (tpl.usageCount || 0) + 1;
    await ns.storage.persistTemplates();
    const ok = await copyToClipboard(tpl.content);
    setStatus(ok ? `"${tpl.name}" copied!` : "Copy failed", ok ? "success" : "warning");
  }

  function deleteTemplate(tplId) {
    state.templates = state.templates.filter(t => t.id !== tplId);
    ns.storage.persistTemplates();
    renderTemplateList();
    setStatus("Template deleted", "info");
  }

  function addTemplate(name, content, category = "Custom") {
    if (!name || !content) return false;
    state.templates.push({ id: `tpl_${generateId()}`, name, content, category, usageCount: 0, isBuiltIn: false, createdAt: new Date().toISOString() });
    ns.storage.persistTemplates();
    renderTemplateList();
    setStatus(`Template "${name}" saved!`, "success");
    return true;
  }

  // ─── Focus mode ────────────────────────────────────────────────────────────
  function toggleFocusMode() {
    state.ui.focusMode = !state.ui.focusMode;
    const overlay = state.runtime.focusModeOverlay || document.getElementById("jtch-focus-overlay");
    if (overlay) overlay.classList.toggle("hidden", !state.ui.focusMode);
    const btn = getEl("focus-mode-toggle");
    if (btn) btn.classList.toggle("active", state.ui.focusMode);
    if (state.ui.focusMode && state.ui.selectedMessageIndex >= 0) applyFocusHighlight(state.ui.selectedMessageIndex);
    else clearFocusHighlight();
    ns.storage.persistPrefs();
  }

  function applyFocusHighlight(index) {
    if (!state.ui.focusMode) return;
    state.conversation.messages.forEach(msg => {
      if (!msg.domNode) return;
      msg.domNode.classList.toggle("jtch-focus-dimmed", msg.index !== index);
    });
  }

  function clearFocusHighlight() {
    state.conversation.messages.forEach(msg => msg.domNode?.classList.remove("jtch-focus-dimmed"));
  }

  // ─── Shortcut help ─────────────────────────────────────────────────────────
  function toggleShortcutHelp() {
    state.ui.shortcutHelpVisible = !state.ui.shortcutHelpVisible;
    const overlay = getEl("jtch-shortcut-overlay");
    if (overlay) overlay.classList.toggle("hidden", !state.ui.shortcutHelpVisible);
  }

  // ─── AI Summary ────────────────────────────────────────────────────────────
  async function triggerAiSummary() {
    const panel = getEl("jtch-summary-panel");
    const body  = getEl("jtch-summary-body");
    if (!panel || !body) return;

    panel.classList.remove("hidden");
    body.textContent = "Generating summary…";
    state.ui.summaryVisible = true;

    try {
      const result = await ns.ai.summarizeConversation(state.conversation.messages);
      body.innerHTML = result.summary.replace(/\n/g, "<br>");
      const srcLabel = result.source === "chrome-ai" ? "✨ On-device AI" : "📝 Extractive";
      const srcEl = document.createElement("div");
      srcEl.className = "jtch-summary-source";
      srcEl.textContent = `${srcLabel} · ${result.messageCount} messages`;
      body.appendChild(srcEl);
    } catch (err) {
      body.textContent = "Summary failed. Please try again.";
    }
  }

  // ─── Export ────────────────────────────────────────────────────────────────
  function buildExportPayload() {
    return state.conversation.messages.map(m => ({ index: m.index, role: m.role, content: m.fullText, wordCount: m.wordCount, bookmarked: isBookmarked(m.index) }));
  }

  function sanitizeCsvCell(v) {
    const s = v == null ? "" : String(v);
    return /^[=+\-@]/.test(s) ? `'${s}` : s;
  }

  function generateJSON(msgs) {
    return JSON.stringify({ conversation: { id: state.conversation.id, exported: new Date().toISOString(), messageCount: msgs.length, bookmarkCount: state.bookmarks.data.size, messages: msgs } }, null, 2);
  }

  function generateCSV(msgs) {
    return "Index,Role,Bookmarked,Content\n" + msgs.map(m => `${m.index},${m.role},${m.bookmarked},"${sanitizeCsvCell(m.content).replace(/"/g, '""')}"`).join("\n");
  }

  function generateMarkdown(msgs) {
    let md = `# ChatGPT Conversation Export\n\nExported: ${new Date().toLocaleString()}\n\n`;
    msgs.forEach(m => { md += `### [${m.role === "assistant" ? "AI" : "You"}]${isBookmarked(m.index) ? " ★" : ""}\n\n${m.content}\n\n---\n\n`; });
    return md;
  }

  function generateHTML(msgs) {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>ChronoChat Export</title>
<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;background:#0f0f0f;color:#e5e5e5}
.msg{margin:20px 0;padding:16px 20px;border-radius:12px;border-left:3px solid #555}
.user{background:#1a1a2e;border-color:#8B5CF6}.assistant{background:#0f1a0f;border-color:#3B82F6}
.role{font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.08em;opacity:.7;margin-bottom:8px}
pre{white-space:pre-wrap;margin:0;font-size:14px;line-height:1.6}</style></head>
<body><h1>Conversation Export</h1><p style="opacity:.5">Exported ${new Date().toLocaleString()} · ${msgs.length} messages</p>
${msgs.map(m => `<div class="msg ${m.role}"><div class="role">${m.role === "assistant" ? "AI" : "You"}${m.bookmarked ? " ★" : ""}</div><pre>${escapeHtml(m.content)}</pre></div>`).join("")}
</body></html>`;
  }

  function escapeHtml(text) {
    return String(text || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
    root.setTimeout(() => URL.revokeObjectURL(url), 50);
  }

  function exportConversation(format) {
    const msgs = buildExportPayload();
    if (msgs.length === 0) { setStatus("No messages to export.", "warning"); return; }
    const ts = createFilenameTimestamp();
    const map = {
      json: [generateJSON,     `chat-${ts}.json`, "application/json"],
      csv:  [generateCSV,      `chat-${ts}.csv`,  "text/csv"],
      md:   [generateMarkdown, `chat-${ts}.md`,   "text/markdown"],
      html: [generateHTML,     `chat-${ts}.html`, "text/html"],
    };
    if (!map[format]) { setStatus("Unknown format.", "warning"); return; }
    const [genFn, filename, mime] = map[format];
    downloadFile(genFn(msgs), filename, mime);
    setStatus("Exported!", "success");
  }

  // ─── Exports ───────────────────────────────────────────────────────────────
  ns.features = {
    applySearchState, compileSearchPattern, renderFiltersAndMessages,
    updateThemeUi, cycleThemePreference, switchTab,
    selectMessage, selectRelativeMessage, clearSelection, scrollToMessage,
    focusSearch, setFilter, setCompact, setPreviewLength, setAutoOpen,
    toggleBookmark, bookmarkSelectedMessage, isBookmarked,
    toggleFocusMode, applyFocusHighlight, clearFocusHighlight,
    toggleShortcutHelp, triggerAiSummary,
    renderStatsPanel, renderTemplateList,
    useTemplate, deleteTemplate, addTemplate,
    addCollection, deleteCollection, assignBookmarkToCollection, setActiveCollection,
    toggleCrossConvSearch, openConversationResult,
    exportConversation, sanitizeCsvCell, generateJSON, generateCSV, generateMarkdown, generateHTML,
    buildExportPayload, updateCountUi, setStatus, escapeHtml,
  };
})(globalThis);
