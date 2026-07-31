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
