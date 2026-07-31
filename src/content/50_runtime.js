(function (root) {
  const ns = root.__JTC__;
  const state = ns.state;

  function getEl(id) { return document.getElementById(id); }
  function registerCleanup(fn) { state.runtime.cleanupFns.push(fn); }
  function listen(target, type, handler, opts) {
    target.addEventListener(type, handler, opts);
    registerCleanup(() => target.removeEventListener(type, handler, opts));
  }

  // ─── Export menu ───────────────────────────────────────────────────────────
  function closeExportMenu() { const m = getEl("export-menu"); if (m) { m.classList.add("hidden"); state.ui.exportMenuVisible = false; } }
  function openExportMenu()  { const m = getEl("export-menu"); if (m) { m.classList.remove("hidden"); state.ui.exportMenuVisible = true; } }

  // ─── Sidebar visibility ────────────────────────────────────────────────────
  function syncSidebarVisibility() {
    const sidebar   = getEl("chatgpt-nav-sidebar");
    const toggle    = getEl("chatgpt-nav-toggle");
    const chatCont  = ns.dom.getChatContainer();
    if (!sidebar || !toggle) return;

    sidebar.classList.toggle("open", state.ui.sidebarVisible);
    toggle.classList.toggle("active", state.ui.sidebarVisible);
    toggle.setAttribute("aria-pressed", state.ui.sidebarVisible ? "true" : "false");
    toggle.setAttribute("aria-hidden", state.ui.sidebarVisible ? "true" : "false");

    if (state.ui.sidebarVisible) {
      toggle.style.setProperty("opacity", "0", "important");
      toggle.style.setProperty("pointer-events", "none", "important");
      toggle.setAttribute("tabindex", "-1");
    } else {
      toggle.style.removeProperty("opacity");
      toggle.style.removeProperty("pointer-events");
      toggle.removeAttribute("tabindex");
    }

    sidebar.style.setProperty("width", `${state.ui.sidebarWidth}px`, "important");

    if (chatCont) {
      chatCont.style.transition = "margin-right 0.22s cubic-bezier(.4,0,.2,1)";
      chatCont.style.marginRight = state.ui.sidebarVisible ? `${state.ui.sidebarWidth}px` : "0px";
    }
  }

  // ─── Message refresh ───────────────────────────────────────────────────────
  function refreshMessages() {
    const raw = ns.dom.collectMessages();
    // Enrich with analytics metadata
    state.conversation.messages = raw.map(msg => ns.analytics.enrichMessage(msg));
    state.conversation.statsStale = true;
    ns.features.renderFiltersAndMessages();
    updateConversationIndexEntry();
  }

  function updateConversationIndexEntry() {
    if (!state.ui.sidebarVisible) return;
    const messages = state.conversation.messages;
    if (messages.length === 0) return;
    const firstUserMsg = messages.find(m => m.role === "user");
    const title = firstUserMsg ? firstUserMsg.preview : messages[0].preview;
    const snippet = messages.map(m => m.fullText || "").join(" ");
    ns.storage.updateConversationIndex(state.conversation.id, {
      title,
      snippet,
      messageCount: messages.length,
    });
  }

  function scheduleRefresh() {
    if (!state.runtime.refreshDebounced) {
      state.runtime.refreshDebounced = ns.utils.createDebouncer(refreshMessages, ns.config.debounceDelay);
    }
    state.runtime.refreshDebounced();
  }

  function toggleSidebar(forceValue) {
    state.ui.sidebarVisible = typeof forceValue === "boolean" ? forceValue : !state.ui.sidebarVisible;
    syncSidebarVisibility();
    if (state.ui.sidebarVisible) {
      refreshMessages();
      ns.features.switchTab(state.ui.activeTab);
    } else {
      closeExportMenu();
      ns.features.clearSelection();
      ns.features.clearFocusHighlight();
    }
  }

  // ─── List interaction ──────────────────────────────────────────────────────
  function handleListInteraction(event) {
    // Load older
    if (event.target.closest("[data-action='load-older']")) {
      state.ui.virtualization.start = Math.max(0, state.ui.virtualization.start - ns.config.virtualListPageSize);
      ns.features.renderFiltersAndMessages();
      return;
    }
    // Bookmark button
    const bmBtn = event.target.closest("[data-action='bookmark']");
    if (bmBtn) { event.stopPropagation(); ns.features.toggleBookmark(Number(bmBtn.dataset.index)); return; }

    // Copy button (rich text with plain-text fallback)
    const copyBtn = event.target.closest("[data-action='copy']");
    if (copyBtn) {
      event.stopPropagation();
      const msg = state.conversation.messages[Number(copyBtn.dataset.index)];
      if (msg) {
        ns.utils
          .copyRichText(msg.contentHtml || msg.fullText, msg.fullText)
          .then(ok => ns.features.setStatus(ok ? "Copied!" : "Copy failed", ok ? "success" : "warning"));
      }
      return;
    }

    // Cross-conversation search result
    const convResult = event.target.closest("[data-conversation-id]");
    if (convResult) {
      ns.features.openConversationResult(convResult.dataset.conversationId);
      return;
    }

    // Select message
    const item = event.target.closest("li[data-message-index]");
    if (!item) return;
    const idx = Number(item.dataset.messageIndex);
    ns.features.selectMessage(idx);
    if (event.type === "click") {
      ns.features.scrollToMessage(idx);
      if (state.ui.focusMode) ns.features.applyFocusHighlight(idx);
    }
  }

  function handleListDragStart(event) {
    const item = event.target.closest("li[data-message-index]");
    if (!item || !item.draggable) return;
    event.dataTransfer.setData("text/jtch-index", item.dataset.messageIndex);
    event.dataTransfer.effectAllowed = "copy";
  }

  // ─── Collections row ────────────────────────────────────────────────────────
  function bindCollectionsRow() {
    const row = getEl("collections-row");
    if (!row) return;

    listen(row, "click", e => {
      if (e.target.closest("#add-collection-btn")) {
        const name = root.prompt("Collection name:");
        if (name && name.trim()) ns.features.addCollection(name.trim());
        return;
      }
      const chip = e.target.closest("[data-collection-id]");
      if (chip) ns.features.setActiveCollection(chip.dataset.collectionId);
    });

    listen(row, "dblclick", e => {
      const chip = e.target.closest("[data-collection-id]");
      if (chip) ns.features.deleteCollection(chip.dataset.collectionId);
    });

    listen(row, "dragover", e => {
      const chip = e.target.closest("[data-collection-id]");
      if (!chip) return;
      e.preventDefault();
      chip.classList.add("drag-over");
    });

    listen(row, "dragleave", e => {
      const chip = e.target.closest("[data-collection-id]");
      if (chip) chip.classList.remove("drag-over");
    });

    listen(row, "drop", e => {
      const chip = e.target.closest("[data-collection-id]");
      if (!chip) return;
      e.preventDefault();
      chip.classList.remove("drag-over");
      const idx = Number(e.dataTransfer.getData("text/jtch-index"));
      if (Number.isFinite(idx)) ns.features.assignBookmarkToCollection(idx, chip.dataset.collectionId);
    });
  }

  function handleListKeydown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const item = event.target.closest("li[data-message-index], li[data-action='load-older']");
    if (!item) return;
    event.preventDefault();
    item.click();
  }

  // ─── Global keyboard shortcuts ─────────────────────────────────────────────
  function handleGlobalKeydown(event) {
    const target = event.target;
    const searchInput = getEl("message-search");
    const isSearchFocused = searchInput && target === searchInput;
    const isTemplateSearch = target === getEl("template-search");

    // Ctrl/Cmd+J → toggle sidebar
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
      event.preventDefault();
      toggleSidebar();
      return;
    }

    // Allow normal typing in inputs
    if (ns.utils.isTypingTarget(target) && !isSearchFocused && !isTemplateSearch) return;
    if (!state.ui.sidebarVisible) return;

    switch (event.key) {
      case "Escape":
        if (state.ui.shortcutHelpVisible) { ns.features.toggleShortcutHelp(); event.preventDefault(); break; }
        if (isSearchFocused && searchInput.value) { ns.features.applySearchState({ term: "" }); event.preventDefault(); break; }
        if (isSearchFocused) { searchInput.blur(); event.preventDefault(); break; }
        toggleSidebar(false); event.preventDefault();
        break;
      case "/":
        if (!isSearchFocused) { event.preventDefault(); ns.features.switchTab("messages"); ns.features.focusSearch(); }
        break;
      case "j": case "J":
        if (!isSearchFocused && !isTemplateSearch) { event.preventDefault(); ns.features.selectRelativeMessage(1); }
        break;
      case "k": case "K":
        if (!isSearchFocused && !isTemplateSearch) { event.preventDefault(); ns.features.selectRelativeMessage(-1); }
        break;
      case "Enter":
        if (!isSearchFocused && state.ui.selectedMessageIndex >= 0) {
          event.preventDefault();
          ns.features.scrollToMessage(state.ui.selectedMessageIndex);
          if (state.ui.focusMode) ns.features.applyFocusHighlight(state.ui.selectedMessageIndex);
        }
        break;
      case "b": case "B":
        if (!isSearchFocused && !isTemplateSearch) { event.preventDefault(); ns.features.bookmarkSelectedMessage(); }
        break;
      case "?":
        if (!isSearchFocused && !isTemplateSearch) { event.preventDefault(); ns.features.toggleShortcutHelp(); }
        break;
      case "f": case "F":
        if (!isSearchFocused && !isTemplateSearch) { event.preventDefault(); ns.features.toggleFocusMode(); }
        break;
    }
  }

  // ─── Template panel events ─────────────────────────────────────────────────
  function bindTemplatePanel() {
    const list = getEl("template-list");
    const searchInput = getEl("template-search");
    const catRow = getEl("template-categories");
    const addBtn = getEl("add-template-btn");

    if (searchInput) {
      listen(searchInput, "input", e => {
        state.ui.templateSearch = e.target.value;
        ns.features.renderTemplateList();
      });
    }

    if (catRow) {
      listen(catRow, "click", e => {
        const btn = e.target.closest("[data-category]");
        if (!btn) return;
        state.ui.templateCategory = btn.dataset.category;
        ns.features.renderTemplateList();
      });
    }

    if (list) {
      listen(list, "click", e => {
        const useBtn = e.target.closest("[data-action='use-template']");
        if (useBtn) { ns.features.useTemplate(useBtn.dataset.tplId); return; }
        const delBtn = e.target.closest("[data-action='delete-template']");
        if (delBtn) { ns.features.deleteTemplate(delBtn.dataset.tplId); }
      });
    }

    if (addBtn) {
      listen(addBtn, "click", () => {
        const name = root.prompt("Template name:");
        if (!name) return;
        const content = root.prompt("Template content:");
        if (!content) return;
        const cat = root.prompt("Category (e.g. Dev, Learning, Custom):", "Custom") || "Custom";
        ns.features.addTemplate(name.trim(), content.trim(), cat.trim());
      });
    }
  }

  // ─── Main event binding ────────────────────────────────────────────────────
  function bindUi() {
    const { sidebar } = ns.ui.ensureUiRoot();
    sidebar.style.setProperty("width", `${state.ui.sidebarWidth}px`, "important");

    // Toggle button
    listen(getEl("chatgpt-nav-toggle"), "click", () => toggleSidebar());

    // Header buttons
    listen(getEl("sidebar-close"),         "click", () => toggleSidebar(false));
    listen(getEl("theme-toggle"),          "click", () => ns.features.cycleThemePreference());
    listen(getEl("focus-mode-toggle"),     "click", () => ns.features.toggleFocusMode());
    listen(getEl("shortcut-help-toggle"),  "click", () => ns.features.toggleShortcutHelp());
    listen(getEl("ai-summarize-btn"),      "click", () => ns.features.triggerAiSummary());

    // Summary panel close
    listen(getEl("jtch-summary-close"), "click", () => {
      getEl("jtch-summary-panel")?.classList.add("hidden");
      state.ui.summaryVisible = false;
    });

    // Shortcut overlay close
    listen(getEl("jtch-shortcut-overlay"), "click", e => {
      if (e.target === getEl("jtch-shortcut-overlay")) ns.features.toggleShortcutHelp();
    });

    // Export
    listen(getEl("export-toggle"), "click", e => { e.stopPropagation(); state.ui.exportMenuVisible ? closeExportMenu() : openExportMenu(); });
    listen(document, "click", e => {
      if (state.ui.exportMenuVisible && !getEl("export-menu")?.contains(e.target) && !getEl("export-toggle")?.contains(e.target)) closeExportMenu();
    });
    listen(getEl("export-menu"), "click", e => {
      const opt = e.target.closest("[data-format]");
      if (!opt) return;
      ns.features.exportConversation(opt.dataset.format);
      closeExportMenu();
    });

    // Tabs
    listen(document.querySelector(".jtch-tab-nav"), "click", e => {
      const btn = e.target.closest("[data-panel]");
      if (btn) ns.features.switchTab(btn.dataset.panel);
    });

    // Filters
    listen(getEl("filter-group"), "click", e => {
      const btn = e.target.closest("[data-filter]");
      if (btn) ns.features.setFilter(btn.dataset.filter);
    });

    // Search
    listen(getEl("message-search"), "input",   e  => ns.features.applySearchState({ term: e.target.value }));
    listen(getEl("message-search"), "keydown",  e  => { if (e.key === "Escape") { e.preventDefault(); ns.features.applySearchState({ term: "" }); } });
    listen(getEl("search-clear"),   "click",        () => ns.features.applySearchState({ term: "" }));
    listen(getEl("regex-toggle"),   "click",        () => ns.features.applySearchState({ isRegex: !state.ui.search.isRegex }));
    listen(getEl("case-toggle"),    "click",        () => ns.features.applySearchState({ caseSensitive: !state.ui.search.caseSensitive }));
    listen(getEl("cross-conv-toggle"), "click",     () => ns.features.toggleCrossConvSearch());

    // Prefs
    listen(getEl("pref-compact"),     "change", e => ns.features.setCompact(e.target.checked));
    listen(getEl("pref-preview-len"), "change", e => ns.features.setPreviewLength(e.target.value));
    listen(getEl("pref-auto-open"),   "change", e => ns.features.setAutoOpen(e.target.checked));

    // Collections
    bindCollectionsRow();

    // Message list
    listen(getEl("message-list"), "click",     handleListInteraction);
    listen(getEl("message-list"), "keydown",   handleListKeydown);
    listen(getEl("message-list"), "dragstart", handleListDragStart);

    // Global keyboard
    listen(document, "keydown", handleGlobalKeydown);

    // Resize handle
    const handle = getEl("sidebar-resize-handle");
    listen(handle, "mousedown", e => {
      state.runtime.isResizing = true;
      state.runtime.resizeStartX = e.clientX;
      state.runtime.resizeStartWidth = state.ui.sidebarWidth;
      document.body.classList.add("jtch-resizing");
      e.preventDefault();
    });
    const onMove = e => {
      if (!state.runtime.isResizing) return;
      const delta = state.runtime.resizeStartX - e.clientX;
      state.ui.sidebarWidth = ns.utils.clamp(state.runtime.resizeStartWidth + delta, ns.config.sidebarMinWidth, ns.config.sidebarMaxWidth);
      sidebar.style.setProperty("width", `${state.ui.sidebarWidth}px`, "important");
      syncSidebarVisibility();
    };
    const onUp = () => {
      if (!state.runtime.isResizing) return;
      state.runtime.isResizing = false;
      document.body.classList.remove("jtch-resizing");
      ns.storage.persistSidebarWidth();
    };
    listen(document, "mousemove", onMove);
    listen(document, "mouseup",   onUp);
    listen(root,     "mousemove", onMove);
    listen(root,     "mouseup",   onUp);

    bindTemplatePanel();
  }

  // ─── Page-level reading progress bar ───────────────────────────────────────
  function updatePageProgress(container) {
    const fill = getEl("jtch-page-progress-fill");
    if (!fill || !container) return;
    const scrollable = container.scrollHeight - container.clientHeight;
    const pct = scrollable > 0 ? Math.min(100, Math.max(0, (container.scrollTop / scrollable) * 100)) : 0;
    fill.style.width = `${pct}%`;
  }

  function bindPageProgress(container) {
    if (!container || state.runtime.pageProgressScrollTarget === container) return;
    if (state.runtime.pageProgressScrollTarget && state.runtime.pageProgressHandler) {
      state.runtime.pageProgressScrollTarget.removeEventListener("scroll", state.runtime.pageProgressHandler);
    }
    const onScroll = () => {
      if (state.runtime.pageProgressRaf) return;
      state.runtime.pageProgressRaf = root.requestAnimationFrame(() => {
        state.runtime.pageProgressRaf = null;
        updatePageProgress(container);
      });
    };
    container.addEventListener("scroll", onScroll, { passive: true });
    state.runtime.pageProgressScrollTarget = container;
    state.runtime.pageProgressHandler = onScroll;
    registerCleanup(() => container.removeEventListener("scroll", onScroll));
    updatePageProgress(container);
  }

  // ─── Observers & watchers ─────────────────────────────────────────────────
  function startObserver() {
    if (state.runtime.observer) state.runtime.observer.disconnect();
    const container = ns.dom.getChatContainer();
    if (!container) { root.setTimeout(startObserver, ns.config.observerRetryDelay); return; }
    state.runtime.observer = new MutationObserver(() => { if (state.ui.sidebarVisible) scheduleRefresh(); });
    state.runtime.observer.observe(container, { childList: true, subtree: true });
    bindPageProgress(container);
  }

  function handleRouteChange() {
    const url = root.location.href;
    if (url === state.runtime.lastUrl) return;
    state.runtime.lastUrl = url;
    state.runtime.cachedChatContainer = null;
    const newId = ns.utils.getConversationId(url);
    state.conversation.id = newId;
    state.ui.search = { term: "", isRegex: false, caseSensitive: false, lastError: null, matcher: null, lastValidMatcher: null, matchCount: 0 };
    state.ui.selectedMessageIndex = -1;
    state.ui.virtualization.start = 0;
    state.conversation.stats = null;
    state.conversation.statsStale = true;
    ns.features.setStatus("", "info");
    // Reload bookmarks for new conversation
    ns.storage.reloadBookmarksForConversation(newId).then(() => {
      if (state.ui.sidebarVisible) {
        refreshMessages();
      } else if (state.ui.autoOpen && ns.dom.collectMessages().length > 0) {
        toggleSidebar(true);
      }
    });
    startObserver();
  }

  function startRouteWatcher() {
    state.runtime.routeWatcherId = root.setInterval(handleRouteChange, 800);
    registerCleanup(() => { if (state.runtime.routeWatcherId) { root.clearInterval(state.runtime.routeWatcherId); state.runtime.routeWatcherId = null; } });
  }

  function startThemeWatcher() {
    const obs = new MutationObserver(() => { if (state.ui.themePreference === "system-like") ns.features.updateThemeUi(); });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    state.runtime.hostThemeObserver = obs;
    registerCleanup(() => obs.disconnect());
  }

  function cleanup() {
    state.runtime.refreshDebounced?.cancel?.();
    state.runtime.observer?.disconnect();
    state.runtime.observer = null;
    while (state.runtime.cleanupFns.length > 0) { try { state.runtime.cleanupFns.pop()(); } catch (_) {} }
  }

  // ─── Init ─────────────────────────────────────────────────────────────────
  async function init() {
    if (state.runtime.initialized) return;
    state.runtime.initialized = true;
    await ns.storage.load();
    ns.ui.ensureUiRoot();
    bindUi();
    ns.features.updateThemeUi();
    ns.features.setCompact(state.ui.compact);
    ns.features.switchTab(state.ui.activeTab);
    syncSidebarVisibility();
    refreshMessages();
    startObserver();
    startRouteWatcher();
    startThemeWatcher();
    listen(root, "beforeunload", cleanup);
    ns.log.info("ChronoChat v2.0 initialized");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { ns.initPromise = init(); }, { once: true });
  } else {
    ns.initPromise = init();
  }

  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage?.addListener) {
    chrome.runtime.onMessage.addListener(msg => { if (msg?.action === "toggle-sidebar") toggleSidebar(); });
  }

  if (root.__CHRONOCHAT_TEST__) {
    root.__ChronoChatTestApi = { ns, init, cleanup, toggleSidebar, refreshMessages, handleRouteChange, scheduleRefresh };
  }
})(globalThis);
