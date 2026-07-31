// Generated file. Source: src/content/*.js
/**
 * ChronoChat — Enhanced Core (00_core.js)
 * Global namespace, config, utils, and state — extended for v2.0
 */
(function (root) {
  const existing = root.__JTC__;
  if (existing && existing.bootstrapped) {
    return;
  }

  const ns = existing || {};
  root.__JTC__ = ns;
  ns.bootstrapped = true;

  const DEBUG = false;
  const logPrefix = "ChronoChat:";
  const noop = () => {};

  function logger(method) {
    if (!DEBUG && method === "debug") {
      return noop;
    }
    return (...args) => {
      const fn = console[method] || console.log;
      fn.call(console, logPrefix, ...args);
    };
  }

  ns.log = {
    debug: logger("debug"),
    info: logger("info"),
    warn: logger("warn"),
    error: logger("error"),
  };

  ns.config = {
    sidebarWidth: 340,
    sidebarMinWidth: 280,
    sidebarMaxWidth: 560,
    debounceDelay: 200,
    observerRetryDelay: 1500,
    highlightDuration: 1200,
    badgeFadeDuration: 1800,
    virtualListThreshold: 80,
    virtualListPageSize: 60,
    maxPreviewLength: 160,
    statsRefreshInterval: 3000, // ms between stats recalculations
    templateMaxCount: 100,
    bookmarkMaxPerConversation: 500,
    maxIndexedConversations: 50,
    convIndexSnippetLength: 2000,
    heatmapBuckets: 24,
  };

  ns.constants = {
    storage: {
      prefs: "jtch_v3_prefs",
      theme: "jtch_v3_theme",
      sidebarWidth: "jtch_v3_sidebar_width",
      bookmarksPrefix: "jtch_v3_bm_",
      collections: "jtch_v3_collections",
      templates: "jtch_v3_templates",
      activeTab: "jtch_v3_active_tab",
      convIndex: "jtch_v3_conv_index",
    },
    filters: ["all", "user", "assistant", "bookmarked"],
    tabs: ["messages", "stats", "templates"],
    primaryMessageSelectors: [
      "div[data-message-author-role]",
      "[data-testid*='conversation-turn']",
      ".group\\/conversation-turn",
      "article[data-testid*='conversation-turn']",
    ],
    fallbackMessageSelectors: [
      "[class*='message']",
      "div[class*='group'][class*='w-full']",
    ],
    chatContainerSelectors: [
      "main",
      "[role='main']",
      ".conversation-content",
      "div[class*='--thread-content-margin'][class*='px-(--thread-content-margin)']",
      "div.flex-1[class*='max-w-(--thread-content-max-width)']",
    ],
    supportedHosts: ["chat.openai.com", "chatgpt.com"],
    defaultTemplates: [
      {
        id: "tpl_elic_1",
        name: "Explain Like I'm 5",
        category: "Learning",
        content: "Explain this concept as if I'm 5 years old: ",
        usageCount: 0,
        isBuiltIn: true,
      },
      {
        id: "tpl_cr_1",
        name: "Code Review",
        category: "Dev",
        content:
          "Please review this code for bugs, performance issues, and best practices. Provide specific suggestions:\n\n```\n\n```",
        usageCount: 0,
        isBuiltIn: true,
      },
      {
        id: "tpl_sum_1",
        name: "Summarize",
        category: "Productivity",
        content:
          "Please provide a concise bullet-point summary of the key points from what we've discussed so far.",
        usageCount: 0,
        isBuiltIn: true,
      },
      {
        id: "tpl_dbg_1",
        name: "Debug This",
        category: "Dev",
        content:
          "I'm getting this error. Please help me understand the root cause and provide a fix:\n\nError: \nContext: ",
        usageCount: 0,
        isBuiltIn: true,
      },
      {
        id: "tpl_alt_1",
        name: "Give Alternatives",
        category: "Creativity",
        content: "Give me 5 alternative approaches or perspectives on: ",
        usageCount: 0,
        isBuiltIn: true,
      },
      {
        id: "tpl_ps_1",
        name: "Pros & Cons",
        category: "Analysis",
        content:
          "Create a structured pros and cons analysis for: \n\nConsider technical, practical, and long-term factors.",
        usageCount: 0,
        isBuiltIn: true,
      },
      {
        id: "tpl_imp_1",
        name: "Step-by-Step Guide",
        category: "Learning",
        content:
          "Create a detailed step-by-step guide for: \n\nInclude prerequisites, common pitfalls, and best practices.",
        usageCount: 0,
        isBuiltIn: true,
      },
      {
        id: "tpl_ref_1",
        name: "Refactor Code",
        category: "Dev",
        content:
          "Refactor this code to be cleaner, more readable, and follow best practices. Explain your changes:\n\n```\n\n```",
        usageCount: 0,
        isBuiltIn: true,
      },
    ],
  };

  ns.utils = {
    clamp(value, min, max) {
      return Math.min(Math.max(value, min), max);
    },
    escapeRegExp(value) {
      return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    },
    createDebouncer(fn, delay) {
      let timeoutId = null;
      const debounced = () => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
          timeoutId = null;
          fn();
        }, delay);
      };
      debounced.cancel = () => {
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
      };
      return debounced;
    },
    isTypingTarget(target) {
      if (!target) return false;
      return (
        target.matches?.("input, textarea, select") || target.isContentEditable
      );
    },
    isSupportedChatUrl(url) {
      try {
        const parsed = new URL(
          url,
          root.location?.origin || "https://chatgpt.com"
        );
        return ns.constants.supportedHosts.includes(parsed.hostname);
      } catch (_) {
        return false;
      }
    },
    getConversationId(url) {
      try {
        const parsed = new URL(
          url,
          root.location?.origin || "https://chatgpt.com"
        );
        const path = parsed.pathname || "/";
        const match = path.match(/\/c\/([^/]+)/);
        if (match) return `chat:${match[1]}`;
        if (
          path === "/" ||
          path === "/?model=text-davinci-002-render-sha"
        ) {
          return "chat:root";
        }
        return `path:${path}${parsed.search || ""}`;
      } catch (_) {
        return "chat:unknown";
      }
    },
    createFilenameTimestamp() {
      return new Date()
        .toISOString()
        .replace(/:/g, "-")
        .replace(/\..+/, "")
        .replace("T", "_");
    },
    generateId() {
      return `${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
    },
    async copyToClipboard(text) {
      try {
        await root.navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          return true;
        } catch (__) {
          return false;
        }
      }
    },
    async copyRichText(html, text) {
      try {
        if (
          typeof ClipboardItem === "undefined" ||
          !root.navigator.clipboard?.write
        ) {
          throw new Error("ClipboardItem unsupported");
        }
        const item = new ClipboardItem({
          "text/html": new Blob([html || text || ""], { type: "text/html" }),
          "text/plain": new Blob([text || ""], { type: "text/plain" }),
        });
        await root.navigator.clipboard.write([item]);
        return true;
      } catch (_) {
        return ns.utils.copyToClipboard(text || "");
      }
    },
    conversationIdToPath(id) {
      if (!id || id === "chat:root") return "/";
      if (id.startsWith("chat:")) return `/c/${id.slice(5)}`;
      if (id.startsWith("path:")) return id.slice(5);
      return "/";
    },
  };

  ns.state = {
    ui: {
      sidebarVisible: false,
      currentFilter: "all",
      selectedMessageIndex: -1,
      sidebarWidth: ns.config.sidebarWidth,
      compact: false,
      previewLen: 120,
      themePreference: "system-like",
      effectiveTheme: "dark",
      exportMenuVisible: false,
      activeTab: "messages", // "messages" | "stats" | "templates"
      shortcutHelpVisible: false,
      statsVisible: false,
      summaryVisible: false,
      focusMode: false,
      autoOpen: false,
      activeCollectionId: null,
      crossConvSearch: false,
      search: {
        term: "",
        isRegex: false,
        caseSensitive: false,
        lastError: null,
        matcher: null,
        lastValidMatcher: null,
        matchCount: 0,
      },
      virtualization: {
        start: 0,
      },
      templateSearch: "",
      templateCategory: "all",
    },
    conversation: {
      id: ns.utils.getConversationId(
        root.location?.href || "https://chatgpt.com/"
      ),
      messages: [],
      visibleIndices: [],
      stats: null,
      statsStale: true,
    },
    bookmarks: {
      // Map<messageIndex, { note, collectionId, createdAt }>
      data: new Map(),
    },
    collections: [],
    templates: [],
    runtime: {
      initialized: false,
      observer: null,
      routeWatcherId: null,
      cachedChatContainer: null,
      lastUrl: root.location?.href || "",
      cleanupFns: [],
      refreshDebounced: null,
      statsDebounced: null,
      resizeFrame: null,
      isResizing: false,
      resizeStartX: 0,
      resizeStartWidth: ns.config.sidebarWidth,
      hostThemeObserver: null,
      progressBarEl: null,
      focusModeOverlay: null,
      pageProgressScrollTarget: null,
      pageProgressHandler: null,
      pageProgressRaf: null,
    },
  };
})(globalThis);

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

/**
 * ChronoChat — Analytics Engine (15_analytics.js)
 * Client-side TF-IDF topic extraction, conversation statistics,
 * and reading complexity analysis. Zero server calls, fully private.
 */
(function (root) {
  const ns = root.__JTC__;

  // ---------------------------------------------------------------------------
  // Stop words — common English words to filter from topic extraction
  // ---------------------------------------------------------------------------
  const STOP_WORDS = new Set([
    "a","about","above","after","again","against","all","also","am","an","and",
    "any","are","aren't","as","at","be","because","been","before","being","below",
    "between","both","but","by","can","can't","cannot","could","couldn't","did",
    "didn't","do","does","doesn't","doing","don't","down","during","each","few",
    "for","from","further","get","got","had","hadn't","has","hasn't","have",
    "haven't","having","he","he'd","he'll","he's","her","here","here's","hers",
    "herself","him","himself","his","how","how's","i","i'd","i'll","i'm","i've",
    "if","in","into","is","isn't","it","it's","its","itself","just","know","let",
    "let's","like","make","me","more","most","mustn't","my","myself","need","new",
    "no","nor","not","now","of","off","on","once","only","or","other","ought",
    "our","ours","ourselves","out","over","own","please","same","see","she",
    "she'd","she'll","she's","should","shouldn't","so","some","such","than",
    "that","that's","the","their","theirs","them","themselves","then","there",
    "there's","these","they","they'd","they'll","they're","they've","this",
    "those","through","to","too","under","until","up","use","used","very","via",
    "was","wasn't","we","we'd","we'll","we're","we've","were","weren't","what",
    "what's","when","when's","where","where's","which","while","who","who's",
    "whom","why","why's","will","with","won't","would","wouldn't","you","you'd",
    "you'll","you're","you've","your","yours","yourself","yourselves","yes",
    "okay","ok","sure","right","well","good","great","thanks","thank","hello",
    "hi","hey","please","help","want","need","using","used","can","could","would",
    "just","also","even","much","many","may","might","shall","should","s","t",
    "don","re","ve","ll","m","d","isn","aren","wasn","weren","hasn","haven",
    "hadn","doesn","didn","won","wouldn","couldn","shouldn","mightn","mustn",
  ]);

  // ---------------------------------------------------------------------------
  // Text tokenization
  // ---------------------------------------------------------------------------
  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s'-]/g, " ")
      .split(/\s+/)
      .map((token) => token.replace(/^['-]+|['-]+$/g, ""))
      .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
  }

  // ---------------------------------------------------------------------------
  // TF-IDF topic extraction
  // ---------------------------------------------------------------------------
  function computeTermFrequency(tokens) {
    const freq = new Map();
    tokens.forEach((token) => {
      freq.set(token, (freq.get(token) || 0) + 1);
    });
    // Normalize by document length
    const total = tokens.length || 1;
    freq.forEach((count, term) => freq.set(term, count / total));
    return freq;
  }

  function computeIDF(allDocTokens) {
    const docCount = allDocTokens.length;
    const docFreq = new Map();
    allDocTokens.forEach((tokens) => {
      const unique = new Set(tokens);
      unique.forEach((term) => {
        docFreq.set(term, (docFreq.get(term) || 0) + 1);
      });
    });
    const idf = new Map();
    docFreq.forEach((df, term) => {
      idf.set(term, Math.log((docCount + 1) / (df + 1)) + 1);
    });
    return idf;
  }

  /**
   * Extract top N topic keywords from a set of messages using TF-IDF.
   * @param {Array} messages - Array of message objects with .fullText
   * @param {number} topN - Number of topics to return
   * @returns {Array<{term: string, score: number}>}
   */
  function extractTopics(messages, topN = 8) {
    if (!messages || messages.length === 0) return [];

    const allDocTokens = messages.map((msg) => tokenize(msg.fullText || ""));
    const idf = computeIDF(allDocTokens);

    // Score terms globally across all documents
    const globalScores = new Map();
    allDocTokens.forEach((tokens) => {
      const tf = computeTermFrequency(tokens);
      tf.forEach((tfScore, term) => {
        const idfScore = idf.get(term) || 1;
        const tfidf = tfScore * idfScore;
        globalScores.set(term, (globalScores.get(term) || 0) + tfidf);
      });
    });

    // Sort and return top N
    return Array.from(globalScores.entries())
      .filter(([term]) => term.length > 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([term, score]) => ({ term, score }));
  }

  // ---------------------------------------------------------------------------
  // Readability / complexity metrics
  // ---------------------------------------------------------------------------
  function countSyllables(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, "");
    if (w.length <= 3) return 1;
    const vowelGroups = w.replace(/e$/, "").match(/[aeiouy]+/g);
    return Math.max(1, vowelGroups ? vowelGroups.length : 1);
  }

  function computeFleschKincaid(text) {
    const sentences = (text.match(/[.!?]+/g) || []).length || 1;
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const wordCount = words.length;
    if (wordCount === 0) return 0;
    const syllableCount = words.reduce((sum, w) => sum + countSyllables(w), 0);
    // Flesch Reading Ease (higher = easier)
    const score =
      206.835 -
      1.015 * (wordCount / sentences) -
      84.6 * (syllableCount / wordCount);
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  function readingTimeMinutes(text) {
    const wordCount = (text || "").split(/\s+/).filter((w) => w.length > 0).length;
    return Math.max(1, Math.ceil(wordCount / 238)); // avg adult reading speed
  }

  // ---------------------------------------------------------------------------
  // Conversation-level statistics
  // ---------------------------------------------------------------------------
  function computeStats(messages) {
    if (!messages || messages.length === 0) {
      return {
        totalMessages: 0,
        userMessages: 0,
        assistantMessages: 0,
        totalWords: 0,
        userWords: 0,
        assistantWords: 0,
        avgUserLen: 0,
        avgAssistantLen: 0,
        readingTime: 0,
        avgReadabilityScore: 0,
        topTopics: [],
        hasCode: false,
        codeBlockCount: 0,
        messageLengths: [],
        messageLabels: [],
        heatmapBuckets: [],
      };
    }

    let totalWords = 0;
    let userWords = 0;
    let assistantWords = 0;
    let userCount = 0;
    let assistantCount = 0;
    let codeBlockCount = 0;
    let totalReadability = 0;
    let readabilityCount = 0;

    messages.forEach((msg) => {
      const text = msg.fullText || "";
      const words = text.split(/\s+/).filter((w) => w.length > 0).length;
      totalWords += words;

      const codeMatches = (text.match(/```/g) || []).length;
      if (codeMatches >= 2) {
        codeBlockCount += Math.floor(codeMatches / 2);
      } else if (text.startsWith("Code:")) {
        codeBlockCount += 1;
      }

      if (msg.role === "user") {
        userWords += words;
        userCount++;
      } else if (msg.role === "assistant") {
        assistantWords += words;
        assistantCount++;
        if (words > 20) {
          totalReadability += computeFleschKincaid(text);
          readabilityCount++;
        }
      }
    });

    const topTopics = extractTopics(messages, 8);

    const recentForChart = messages.slice(-12);
    const messageLengths = recentForChart.map((m) =>
      m.wordCount != null
        ? m.wordCount
        : (m.fullText || "").split(/\s+/).filter((w) => w.length > 0).length
    );
    const messageLabels = recentForChart.map((m) =>
      m.role === "assistant" ? "AI" : m.role === "user" ? "Me" : "?"
    );

    const bucketCount = (ns.config && ns.config.heatmapBuckets) || 24;
    const rawBuckets = new Array(bucketCount).fill(0);
    messages.forEach((m, i) => {
      const bucket = Math.min(
        bucketCount - 1,
        Math.floor((i / messages.length) * bucketCount)
      );
      rawBuckets[bucket] += 1;
    });
    const maxBucket = Math.max(...rawBuckets, 1);
    const heatmapBuckets = rawBuckets.map((count) => count / maxBucket);

    return {
      totalMessages: messages.length,
      userMessages: userCount,
      assistantMessages: assistantCount,
      totalWords,
      userWords,
      assistantWords,
      avgUserLen: userCount > 0 ? Math.round(userWords / userCount) : 0,
      avgAssistantLen:
        assistantCount > 0 ? Math.round(assistantWords / assistantCount) : 0,
      readingTime: readingTimeMinutes(
        messages.map((m) => m.fullText || "").join(" ")
      ),
      avgReadabilityScore:
        readabilityCount > 0
          ? Math.round(totalReadability / readabilityCount)
          : 0,
      topTopics,
      hasCode: codeBlockCount > 0,
      codeBlockCount,
      messageLengths,
      messageLabels,
      heatmapBuckets,
    };
  }

  // ---------------------------------------------------------------------------
  // Message-level metadata enrichment
  // ---------------------------------------------------------------------------
  function enrichMessage(message) {
    const text = message.fullText || "";
    const wordCount = text.split(/\s+/).filter((w) => w.length > 0).length;
    const hasCode =
      text.includes("```") ||
      text.startsWith("Code:") ||
      /\bfunction\b|\bconst\b|\bclass\b/.test(text);
    const hasUrl = /https?:\/\/[^\s]+/.test(text);
    const isQuestion = /\?/.test(text.slice(-80));
    const readingTime = readingTimeMinutes(text);

    return {
      ...message,
      wordCount,
      hasCode,
      hasUrl,
      isQuestion,
      readingTime,
    };
  }

  // ---------------------------------------------------------------------------
  // Exports
  // ---------------------------------------------------------------------------
  ns.analytics = {
    extractTopics,
    computeStats,
    enrichMessage,
    tokenize,
    readingTimeMinutes,
    computeFleschKincaid,
  };
})(globalThis);

(function (root) {
  const ns = root.__JTC__;
  const state = ns.state;
  const {
    primaryMessageSelectors,
    fallbackMessageSelectors,
    chatContainerSelectors,
  } = ns.constants;

  function safeQuerySelector(selectors, context = document) {
    const selectorArray = Array.isArray(selectors) ? selectors : [selectors];
    for (const selector of selectorArray) {
      try {
        const element = context.querySelector(selector);
        if (element) return element;
      } catch (_) {}
    }
    return null;
  }

  function safeQuerySelectorAll(selectors, context = document) {
    if (!Array.isArray(selectors)) {
      try {
        return Array.from(context.querySelectorAll(selectors));
      } catch (_) {
        return [];
      }
    }

    const seen = new Set();
    const collected = [];
    for (const selector of selectors) {
      try {
        const elements = Array.from(context.querySelectorAll(selector));
        elements.forEach((element) => {
          if (seen.has(element)) return;
          seen.add(element);
          collected.push(element);
        });
      } catch (_) {}
    }
    return collected;
  }

  function hasPrimaryTurnRelationship(element, primaryNodes) {
    return primaryNodes.some((primaryNode) => {
      return (
        primaryNode === element ||
        primaryNode.contains(element) ||
        element.contains(primaryNode)
      );
    });
  }

  function isVisibleElement(element) {
    if (!element || !element.isConnected) return false;
    if (element.getAttribute?.("aria-hidden") === "true") return false;
    const style = root.getComputedStyle?.(element);
    if (!style) return true;
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function hasMeaningfulText(element) {
    return collapseText(element?.textContent || "").length >= 8;
  }

  function filterRootMessageCandidates(nodes) {
    const candidates = nodes.filter(
      (node) =>
        isVisibleElement(node) &&
        hasMeaningfulText(node) &&
        !node.closest?.("#chatgpt-nav-sidebar"),
    );

    return candidates.filter((node) => {
      return !candidates.some(
        (other) => other !== node && other.contains(node),
      );
    });
  }

  function getChatContainer() {
    if (state.runtime.cachedChatContainer?.isConnected) {
      return state.runtime.cachedChatContainer;
    }
    const container = safeQuerySelector(chatContainerSelectors, document);
    state.runtime.cachedChatContainer = container;
    return container;
  }

  function detectHostTheme() {
    try {
      if (
        document.documentElement.classList.contains("dark") ||
        document.body.classList.contains("dark")
      ) {
        return "dark";
      }

      const background = root.getComputedStyle(document.body).backgroundColor;
      if (!background) return "dark";
      const match = background.match(/\d+/g);
      if (!match || match.length < 3) return "dark";
      const [r, g, b] = match.map(Number);
      const luminance = (r * 299 + g * 587 + b * 114) / 1000;
      return luminance < 140 ? "dark" : "light";
    } catch (_) {
      return "dark";
    }
  }

  function normalizeRoleValue(value) {
    const normalized = String(value || "").trim().toLowerCase();
    if (["assistant", "ai", "bot", "model"].includes(normalized)) {
      return "assistant";
    }
    if (["user", "you", "utente", "human"].includes(normalized)) {
      return "user";
    }
    return "unknown";
  }

  function detectRoleHint(value) {
    const normalized = String(value || "").toLowerCase();
    if (!normalized) return "unknown";
    if (
      /\b(assistant|chatgpt|ai|bot|model)\b/.test(normalized) ||
      normalized.includes("assistant-message")
    ) {
      return "assistant";
    }
    if (
      /\b(user|you|utente|human)\b/.test(normalized) ||
      normalized.includes("user-message")
    ) {
      return "user";
    }
    return "unknown";
  }

  function inferRole(node, index) {
    if (!node) return index % 2 === 0 ? "user" : "assistant";

    const directRole = normalizeRoleValue(
      node.dataset?.messageAuthorRole ||
        node.getAttribute?.("data-message-author-role"),
    );
    if (directRole !== "unknown") return directRole;

    const nestedRoleNode = node.querySelector?.("[data-message-author-role]");
    if (nestedRoleNode) {
      const nestedRole = normalizeRoleValue(
        nestedRoleNode.dataset?.messageAuthorRole ||
          nestedRoleNode.getAttribute?.("data-message-author-role"),
      );
      if (nestedRole !== "unknown") return nestedRole;
    }

    const hints = [
      node.getAttribute?.("data-testid"),
      node.getAttribute?.("aria-label"),
      node.className,
    ]
      .filter(Boolean)
      .join(" ");
    const directHint = detectRoleHint(hints);
    if (directHint !== "unknown") return directHint;

    const nestedHintNode = node.querySelector?.(
      '[data-testid*="user"],[data-testid*="assistant"],[class*="user"],[class*="assistant"],[aria-label*="user" i],[aria-label*="assistant" i]',
    );
    if (nestedHintNode) {
      const nestedHint = detectRoleHint(
        [
          nestedHintNode.getAttribute?.("data-testid"),
          nestedHintNode.getAttribute?.("aria-label"),
          nestedHintNode.className,
        ]
          .filter(Boolean)
          .join(" "),
      );
      if (nestedHint !== "unknown") return nestedHint;
    }

    return index % 2 === 0 ? "user" : "assistant";
  }

  function collapseText(value) {
    return String(value || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function isLikelyUiArtifact(node) {
    if (!node) return false;
    return Boolean(
      node.querySelector?.(
        'form, textarea, [contenteditable="true"], [contenteditable="plaintext-only"], [data-testid*="composer"], [class*="composer"], [placeholder]',
      ),
    );
  }

  function extractMessageContent(node) {
    if (isLikelyUiArtifact(node)) {
      return null;
    }

    const textSelectors = [
      "div.whitespace-pre-wrap",
      "div.prose",
      ".markdown",
      "[data-message-content]",
    ];

    let contentNode = safeQuerySelector(textSelectors, node);
    if (!contentNode) {
      const divs = Array.from(node.querySelectorAll("div"));
      contentNode =
        divs.find((element) => collapseText(element.textContent).length > 12) || node;
    }

    const clone = contentNode.cloneNode(true);
    clone
      .querySelectorAll(
        'button, [class*="icon"], form, textarea, .flex.absolute, .sr-only, nav, header, footer',
      )
      .forEach((element) => element.remove());

    const codeNode = clone.querySelector("pre code, code, pre");
    const codeText = collapseText(codeNode?.textContent || "");
    const text = collapseText(clone.textContent || clone.innerText || "");

    if (text) {
      if (codeText && text === codeText) {
        return {
          fullText: `Code: ${codeText}`,
          previewText: `Code: ${codeText}`,
          contentHtml: clone.innerHTML,
        };
      }

      return {
        fullText: text,
        previewText: text,
        contentHtml: clone.innerHTML,
      };
    }

    if (node.querySelector('img, [class*="image"]')) {
      return {
        fullText: "Assistant generated an image",
        previewText: "Assistant generated an image",
      };
    }

    return null;
  }

  function collectMessages() {
    let container = getChatContainer();
    const primaryNodes = safeQuerySelectorAll(
      primaryMessageSelectors,
      container || document,
    );
    const resolvedPrimaryNodes =
      primaryNodes.length <= 1
        ? safeQuerySelectorAll(primaryMessageSelectors, document)
        : primaryNodes;

    const fallbackNodes = safeQuerySelectorAll(
      fallbackMessageSelectors,
      container || document,
    );
    const resolvedFallbackNodes =
      primaryNodes.length === 0 && fallbackNodes.length <= 1
        ? safeQuerySelectorAll(fallbackMessageSelectors, document)
        : fallbackNodes;

    const primarySet = Array.from(new Set(resolvedPrimaryNodes));
    const fallbackSet = Array.from(new Set(resolvedFallbackNodes)).filter(
      (node) =>
        primarySet.length === 0 || !hasPrimaryTurnRelationship(node, primarySet),
    );

    let nodes = [...primarySet, ...fallbackSet];
    nodes = filterRootMessageCandidates(nodes);

    return nodes.reduce((messages, node, index) => {
      const content = extractMessageContent(node);
      if (!content) {
        return messages;
      }

      messages.push({
        index: messages.length,
        role: inferRole(node, index),
        preview: content.previewText,
        fullText: content.fullText,
        contentHtml: content.contentHtml || "",
        domNode: node,
      });
      return messages;
    }, []);
  }

  ns.dom = {
    safeQuerySelector,
    safeQuerySelectorAll,
    getChatContainer,
    detectHostTheme,
    normalizeRoleValue,
    detectRoleHint,
    inferRole,
    collectMessages,
    collapseText,
    filterRootMessageCandidates,
    isLikelyUiArtifact,
  };
})(globalThis);

/**
 * ChronoChat — Chrome Built-in AI Integration (25_ai.js)
 * Uses Chrome's Prompt API / Summarization API (Chrome 127+ Canary/Dev).
 * Falls back gracefully when not available.
 * Zero external API calls — fully private, on-device inference.
 */
(function (root) {
  const ns = root.__JTC__;

  let _summarizer = null;
  let _summarizerReady = false;
  let _summarizerError = null;
  let _initPromise = null;

  // ---------------------------------------------------------------------------
  // Capability detection
  // ---------------------------------------------------------------------------
  function isAiApiAvailable() {
    return (
      typeof root.ai !== "undefined" &&
      (typeof root.ai.summarizer !== "undefined" ||
        typeof root.ai.languageModel !== "undefined")
    );
  }

  function hasSummarizer() {
    return typeof root.ai?.summarizer !== "undefined";
  }

  function hasLanguageModel() {
    return typeof root.ai?.languageModel !== "undefined";
  }

  // ---------------------------------------------------------------------------
  // Summarizer initialization
  // ---------------------------------------------------------------------------
  async function initSummarizer() {
    if (_summarizerReady) return _summarizer;
    if (_summarizerError) return null;
    if (_initPromise) return _initPromise;

    _initPromise = (async () => {
      try {
        if (!hasSummarizer()) {
          _summarizerError = "Summarization API not available in this browser";
          ns.log.info("AI: Chrome Summarization API not available");
          return null;
        }

        const capabilities = await root.ai.summarizer.capabilities();
        if (capabilities.available === "no") {
          _summarizerError = "Summarization API not available on this device";
          return null;
        }

        const summarizer = await root.ai.summarizer.create({
          type: "key-points",
          format: "markdown",
          length: "short",
        });

        if (capabilities.available !== "readily") {
          await summarizer.ready;
        }

        _summarizer = summarizer;
        _summarizerReady = true;
        ns.log.info("AI: Chrome Summarization API ready");
        return summarizer;
      } catch (error) {
        _summarizerError = error.message || "Failed to initialize AI";
        ns.log.warn("AI: Summarizer init failed", error);
        return null;
      }
    })();

    return _initPromise;
  }

  // ---------------------------------------------------------------------------
  // Summarize a conversation
  // ---------------------------------------------------------------------------
  async function summarizeConversation(messages) {
    const summarizer = await initSummarizer();

    if (!summarizer) {
      // Fallback: extractive summary using first sentence of each assistant message
      return extractiveFallbackSummary(messages);
    }

    try {
      const text = messages
        .slice(-30) // last 30 messages for context window
        .map((msg) => `${msg.role.toUpperCase()}: ${msg.fullText}`)
        .join("\n\n");

      const summary = await summarizer.summarize(text, {
        context:
          "This is a ChatGPT conversation. Summarize the key topics and outcomes.",
      });

      return {
        source: "chrome-ai",
        summary: summary.trim(),
        messageCount: messages.length,
      };
    } catch (error) {
      ns.log.warn("AI: Summarization failed", error);
      return extractiveFallbackSummary(messages);
    }
  }

  // ---------------------------------------------------------------------------
  // Extractive fallback summary (no AI needed)
  // ---------------------------------------------------------------------------
  function extractiveFallbackSummary(messages) {
    if (!messages || messages.length === 0) {
      return { source: "extractive", summary: "No messages to summarize.", messageCount: 0 };
    }

    // Get first sentence of user messages and notable assistant responses
    const keyMessages = messages
      .filter((msg) => msg.role === "user" || (msg.role === "assistant" && msg.wordCount > 30))
      .slice(0, 8);

    const bullets = keyMessages.map((msg) => {
      const text = msg.fullText || "";
      const firstSentence = text.split(/[.!?]/)[0];
      const preview =
        firstSentence.length > 100
          ? firstSentence.slice(0, 100) + "..."
          : firstSentence;
      return `• [${msg.role === "user" ? "Q" : "A"}] ${preview}`;
    });

    return {
      source: "extractive",
      summary: bullets.join("\n"),
      messageCount: messages.length,
    };
  }

  // ---------------------------------------------------------------------------
  // Summarize a single message (for tooltips)
  // ---------------------------------------------------------------------------
  async function summarizeMessage(message) {
    if (!message?.fullText || (message.wordCount || 0) < 30) {
      return message.preview || message.fullText || "";
    }

    const summarizer = await initSummarizer();
    if (!summarizer) {
      // Simple extractive: first sentence
      return (message.fullText.split(/[.!?]/)[0] || message.preview).slice(0, 120);
    }

    try {
      const result = await summarizer.summarize(message.fullText, {
        context: `This is a ${message.role} message in a ChatGPT conversation.`,
      });
      return result.trim().slice(0, 200);
    } catch (_) {
      return (message.fullText.split(/[.!?]/)[0] || message.preview).slice(0, 120);
    }
  }

  // ---------------------------------------------------------------------------
  // Smart search suggestion using language model
  // ---------------------------------------------------------------------------
  async function suggestSearchTerms(conversationText) {
    if (!hasLanguageModel()) return [];

    try {
      const capabilities = await root.ai.languageModel.capabilities();
      if (capabilities.available === "no") return [];

      const session = await root.ai.languageModel.create({
        systemPrompt:
          "You are a search assistant. Extract 5 key search terms from conversations. Return only a comma-separated list of single words or short phrases.",
      });

      const result = await session.prompt(
        `Extract key search terms from this conversation excerpt:\n${conversationText.slice(0, 1000)}`
      );

      session.destroy();

      return result
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 2)
        .slice(0, 5);
    } catch (_) {
      return [];
    }
  }

  // ---------------------------------------------------------------------------
  // Preemptively init (non-blocking)
  // ---------------------------------------------------------------------------
  if (isAiApiAvailable()) {
    // Lazy init on first use
    ns.log.info("AI: Chrome AI APIs detected");
  } else {
    ns.log.info("AI: Chrome AI APIs not available — using fallback modes");
  }

  // ---------------------------------------------------------------------------
  // Exports
  // ---------------------------------------------------------------------------
  ns.ai = {
    isAiApiAvailable,
    hasSummarizer,
    hasLanguageModel,
    initSummarizer,
    summarizeConversation,
    summarizeMessage,
    suggestSearchTerms,
    extractiveFallbackSummary,
  };
})(globalThis);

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
