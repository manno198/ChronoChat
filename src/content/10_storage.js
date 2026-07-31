/**
 * ChronoChat — Enhanced Storage (10_storage.js)
 * Chrome storage adapter with localStorage fallback.
 * Extended for bookmarks, collections, and template storage.
 */
(function (root) {
  const ns = root.__JTC__;
  const { clamp } = ns.utils;
  const { storage: storageKeys, defaultTemplates } = ns.constants;
  const fallbackStorage = root.localStorage;

  function getChromeStorageArea() {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local &&
      typeof chrome.storage.local.get === "function"
    ) {
      return chrome.storage.local;
    }
    return null;
  }

  function getFromFallback(key) {
    try {
      const raw = fallbackStorage.getItem(key);
      return raw == null ? undefined : JSON.parse(raw);
    } catch (_) {
      return undefined;
    }
  }

  function setToFallback(key, value) {
    try {
      fallbackStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function removeFromFallback(key) {
    try {
      fallbackStorage.removeItem(key);
    } catch (_) {}
  }

  async function storageGet(keys) {
    const area = getChromeStorageArea();
    if (area) {
      return new Promise((resolve) => {
        area.get(keys, (result) => resolve(result || {}));
      });
    }

    const result = {};
    keys.forEach((key) => {
      result[key] = getFromFallback(key);
    });
    return result;
  }

  async function storageSet(values) {
    const area = getChromeStorageArea();
    if (area) {
      return new Promise((resolve) => {
        area.set(values, () => resolve());
      });
    }

    Object.entries(values).forEach(([key, value]) => {
      if (value === undefined) {
        removeFromFallback(key);
      } else {
        setToFallback(key, value);
      }
    });
  }

  async function storageRemove(keys) {
    const area = getChromeStorageArea();
    if (area) {
      return new Promise((resolve) => {
        area.remove(keys, () => resolve());
      });
    }
    keys.forEach((k) => removeFromFallback(k));
  }

  function normalizeTheme(value) {
    return ["dark", "light", "system-like"].includes(value)
      ? value
      : "system-like";
  }

  function normalizePrefs(value) {
    const prefs = value && typeof value === "object" ? value : {};
    return {
      compact: Boolean(prefs.compact),
      previewLen: clamp(
        Number.isFinite(Number(prefs.previewLen))
          ? Number(prefs.previewLen)
          : 120,
        80,
        220
      ),
      focusMode: Boolean(prefs.focusMode),
      statsVisible: typeof prefs.statsVisible === "boolean" ? prefs.statsVisible : false,
      activeTab: ["messages", "stats", "templates"].includes(prefs.activeTab)
        ? prefs.activeTab
        : "messages",
      autoOpen: Boolean(prefs.autoOpen),
    };
  }

  function normalizeWidth(value) {
    return clamp(
      Number.isFinite(Number(value)) ? Number(value) : ns.config.sidebarWidth,
      ns.config.sidebarMinWidth,
      ns.config.sidebarMaxWidth
    );
  }

  // ---------------------------------------------------------------------------
  // Bookmark storage (per-conversation)
  // ---------------------------------------------------------------------------
  function bookmarkKey(conversationId) {
    return `${storageKeys.bookmarksPrefix}${conversationId}`;
  }

  async function loadBookmarks(conversationId) {
    const key = bookmarkKey(conversationId);
    const area = getChromeStorageArea();
    let raw = null;
    if (area) {
      const data = await new Promise((resolve) =>
        area.get([key], (result) => resolve(result || {}))
      );
      raw = data[key];
    } else {
      raw = getFromFallback(key);
    }

    const bookmarks = new Map();
    if (raw && typeof raw === "object") {
      Object.entries(raw).forEach(([idx, val]) => {
        bookmarks.set(Number(idx), val);
      });
    }
    return bookmarks;
  }

  async function persistBookmarks(conversationId, bookmarksMap) {
    const key = bookmarkKey(conversationId);
    const obj = {};
    bookmarksMap.forEach((val, idx) => {
      obj[String(idx)] = val;
    });
    await storageSet({ [key]: obj });
  }

  // ---------------------------------------------------------------------------
  // Template storage
  // ---------------------------------------------------------------------------
  async function loadTemplates() {
    const area = getChromeStorageArea();
    let raw = null;
    if (area) {
      const data = await new Promise((resolve) =>
        area.get([storageKeys.templates], (result) => resolve(result || {}))
      );
      raw = data[storageKeys.templates];
    } else {
      raw = getFromFallback(storageKeys.templates);
    }

    if (!Array.isArray(raw) || raw.length === 0) {
      return [...defaultTemplates];
    }

    // Merge built-in templates with user templates (add missing built-ins)
    const builtInIds = new Set(defaultTemplates.map((t) => t.id));
    const existingIds = new Set(raw.map((t) => t.id));
    const missing = defaultTemplates.filter((t) => !existingIds.has(t.id));
    return [...missing, ...raw];
  }

  async function persistTemplates(templates) {
    await storageSet({ [storageKeys.templates]: templates });
  }

  // ---------------------------------------------------------------------------
  // Collections storage
  // ---------------------------------------------------------------------------
  async function loadCollections() {
    const area = getChromeStorageArea();
    let raw = null;
    if (area) {
      const data = await new Promise((resolve) =>
        area.get([storageKeys.collections], (result) => resolve(result || {}))
      );
      raw = data[storageKeys.collections];
    } else {
      raw = getFromFallback(storageKeys.collections);
    }
    return Array.isArray(raw) ? raw : [];
  }

  async function persistCollections(collections) {
    await storageSet({ [storageKeys.collections]: collections });
  }

  // ---------------------------------------------------------------------------
  // Multi-conversation index (opportunistic, capped, local-only)
  // ---------------------------------------------------------------------------
  async function loadConversationIndex() {
    const area = getChromeStorageArea();
    let raw = null;
    if (area) {
      const data = await new Promise((resolve) =>
        area.get([storageKeys.convIndex], (result) => resolve(result || {}))
      );
      raw = data[storageKeys.convIndex];
    } else {
      raw = getFromFallback(storageKeys.convIndex);
    }
    return raw && typeof raw === "object" ? raw : {};
  }

  async function updateConversationIndex(conversationId, { title, snippet, messageCount }) {
    if (!conversationId || conversationId === "chat:root") return;
    const index = await loadConversationIndex();
    index[conversationId] = {
      title: String(title || "Untitled chat").slice(0, 120),
      snippet: String(snippet || "").slice(0, ns.config.convIndexSnippetLength),
      messageCount: Number(messageCount) || 0,
      updatedAt: Date.now(),
    };

    const entries = Object.entries(index);
    if (entries.length > ns.config.maxIndexedConversations) {
      entries
        .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
        .slice(ns.config.maxIndexedConversations)
        .forEach(([id]) => delete index[id]);
    }

    await storageSet({ [storageKeys.convIndex]: index });
  }

  function searchConversationIndex(index, term) {
    const needle = String(term || "").toLowerCase().trim();
    const entries = Object.entries(index || {});
    const filtered = needle
      ? entries.filter(
          ([, entry]) =>
            entry.title.toLowerCase().includes(needle) ||
            entry.snippet.toLowerCase().includes(needle)
        )
      : entries;
    return filtered
      .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
      .map(([id, entry]) => ({ id, ...entry }));
  }

  // ---------------------------------------------------------------------------
  // Main load function
  // ---------------------------------------------------------------------------
  ns.storage = {
    async load() {
      const data = await storageGet(Object.values(storageKeys));
      const prefs = normalizePrefs(data[storageKeys.prefs]);
      ns.state.ui.compact = prefs.compact;
      ns.state.ui.previewLen = prefs.previewLen;
      ns.state.ui.focusMode = prefs.focusMode;
      ns.state.ui.statsVisible = prefs.statsVisible;
      ns.state.ui.activeTab = prefs.activeTab;
      ns.state.ui.autoOpen = prefs.autoOpen;
      ns.state.ui.themePreference = normalizeTheme(data[storageKeys.theme]);
      ns.state.ui.sidebarWidth = normalizeWidth(data[storageKeys.sidebarWidth]);

      // Load bookmarks for current conversation
      ns.state.bookmarks.data = await loadBookmarks(
        ns.state.conversation.id
      );

      // Load templates
      ns.state.templates = await loadTemplates();

      // Load collections
      ns.state.collections = await loadCollections();
    },

    async persistPrefs() {
      return storageSet({
        [storageKeys.prefs]: {
          compact: ns.state.ui.compact,
          previewLen: ns.state.ui.previewLen,
          focusMode: ns.state.ui.focusMode,
          statsVisible: ns.state.ui.statsVisible,
          activeTab: ns.state.ui.activeTab,
          autoOpen: ns.state.ui.autoOpen,
        },
      });
    },

    async persistTheme() {
      return storageSet({
        [storageKeys.theme]: ns.state.ui.themePreference,
      });
    },

    async persistSidebarWidth() {
      return storageSet({
        [storageKeys.sidebarWidth]: ns.state.ui.sidebarWidth,
      });
    },

    async persistBookmarks() {
      return persistBookmarks(
        ns.state.conversation.id,
        ns.state.bookmarks.data
      );
    },

    async reloadBookmarksForConversation(conversationId) {
      ns.state.bookmarks.data = await loadBookmarks(conversationId);
    },

    async persistTemplates() {
      return persistTemplates(ns.state.templates);
    },

    async persistCollections() {
      return persistCollections(ns.state.collections);
    },

    async updateConversationIndex(conversationId, meta) {
      return updateConversationIndex(conversationId, meta);
    },

    loadConversationIndex,
    searchConversationIndex,

    normalizeTheme,
    normalizePrefs,
    normalizeWidth,
    getChromeStorageArea,
    loadBookmarks,
    loadTemplates,
    loadCollections,
  };
})(globalThis);
