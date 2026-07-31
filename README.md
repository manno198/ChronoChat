# ChronoChat

Navigate long ChatGPT conversations with clarity.

![ChronoChat banner](assets/github/chronochat-banner.svg)

ChronoChat is a **Manifest V3 browser extension** for ChatGPT that injects a resizable conversation-map sidebar on the right side of the page. It helps you scan long threads, filter by role, search instantly, and jump back to the exact message you need — without ever leaving the chat.

---

## Table of Contents

- [Why ChronoChat](#why-chronochat)
- [Features](#features)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Privacy](#privacy)
- [Supported Hosts](#supported-hosts)
- [Installation](#installation)
- [Development](#development)
- [Project Structure](#project-structure)
- [Architecture](#architecture)
  - [Namespace & Global State](#namespace--global-state)
  - [Module Breakdown](#module-breakdown)
  - [Build Pipeline](#build-pipeline)
  - [Service Worker](#service-worker)
  - [Styling System](#styling-system)
- [Configuration Reference](#configuration-reference)
- [Storage Schema](#storage-schema)
- [Testing](#testing)
- [Scripts Reference](#scripts-reference)
- [Contributing](#contributing)
- [License](#license)

---

## Why ChronoChat

- Built for long ChatGPT sessions that become hard to navigate
- Designed to feel visually coherent with ChatGPT's own UI — not competing with it
- Entirely local: no backend, no analytics, no remote runtime assets
- Works across both ChatGPT domains (`chat.openai.com` and `chatgpt.com`)

---

## Features

| Feature | Description |
|---|---|
| **Conversation Map** | Right-side sidebar listing every message in the current chat |
| **Role Filters** | Filter by `All`, `You` (user), `AI` (assistant), or `★ Saved` (bookmarked) |
| **Text Search** | Real-time search with optional regex and case-sensitivity modes |
| **Keyboard Navigation** | Full keyboard support for opening, searching, jumping, bookmarking, and focus mode |
| **Bookmarks** | Star any message (click or press `b`); persisted per-conversation via `chrome.storage.local` |
| **Collections** | Group bookmarks into named collections; drag a bookmarked message onto a collection chip to file it, click a chip to filter by it |
| **Prompt Templates** | Save, search, categorize, and one-click-copy reusable prompt snippets, with built-in starter templates |
| **Focus Mode** | Dims every message on the page except the one you've selected (press `f`) |
| **AI Summary** | One-click conversation summary using Chrome's on-device Summarization API when available, with a private extractive fallback when it isn't |
| **Analytics Tab** | Stat cards, word-ratio ring, a conversation timeline + density heatmap, a recent-message-length bar chart, and TF-IDF topic tags (click a tag to search for it) |
| **Multi-Conversation Search** | Toggle the 🌐 search mode to search across every conversation you've opened with ChronoChat active, and jump straight back into one |
| **Page Reading Progress** | A thin progress bar fixed to the top of the ChatGPT page that tracks your scroll position through the conversation |
| **Rich-Text Copy** | Copying a message preserves its original formatting (falls back to plain text where the Clipboard API doesn't support it) |
| **Auto-Open** | Optional per-device preference to automatically open the sidebar whenever you land on a conversation with messages |
| **Export** | Download the conversation as `JSON`, `CSV`, `Markdown`, or a styled standalone `HTML` file — bookmarks are included in every format |
| **Resizable Sidebar** | Drag the left edge to adjust width (280–560 px); persisted across sessions |
| **Theme-Aware UI** | Follows ChatGPT's dark/light theme automatically; can be overridden |
| **Compact Mode** | Denser message list for power users |
| **Preview Length** | Configurable message preview length (80–220 chars) |
| **Virtual List** | Pages large conversations (> 80 messages) to keep the list fast |
| **Keyboard Shortcut Cheatsheet** | Press `?` to see every shortcut in an in-sidebar overlay |

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + J` / `Cmd + J` | Open or close the ChronoChat sidebar |
| `/` | Focus the search input |
| `j` | Move selection to the next message |
| `k` | Move selection to the previous message |
| `Enter` | Scroll the page to the selected message |
| `b` | Bookmark (or un-bookmark) the selected message |
| `f` | Toggle Focus Mode |
| `?` | Show the keyboard-shortcut cheatsheet |
| `Esc` | Clear search term (if search is focused), close the cheatsheet, or close the sidebar |

> Shortcuts `j`, `k`, `/`, `Enter`, `b`, `f`, and `?` are suppressed while any typing target (input, textarea, contenteditable) outside the search box is focused.

---

## Privacy

- No message content is ever sent to an external server
- No analytics or telemetry
- No remote fonts, scripts, or third-party runtime requests
- All preferences are stored locally via `chrome.storage.local`, with `localStorage` as a fallback

---

## Supported Hosts

```
https://chat.openai.com/*
https://chatgpt.com/*
```

---

## Installation

### Chrome / Chromium (Developer Mode)

1. **Clone the repository**

```bash
git clone https://github.com/sickn33/chronochat.git
cd chronochat
```

2. **Install dependencies**

```bash
npm install
```

3. **Build the extension**

```bash
npm run build
```

4. Open `chrome://extensions/`
5. Enable **Developer Mode** (top-right toggle)
6. Click **Load unpacked**
7. Select the project root directory (where `manifest.json` lives)

The extension is now active. Navigate to `https://chatgpt.com` and click the **Chrono** pill button or press `Ctrl+J`.

### Firefox

The project targets Chromium MV3 primarily. The content script behaviour is compatible, but the background service worker API (`chrome.commands`, `chrome.action`) should be verified before shipping a Firefox release build.

### Packaged Build

To create a distributable `.zip`:

```bash
npm run package:extension
```

The archive is written to `packages/chronochat-extension.zip`.

---

## Development

### Prerequisites

- Node.js (LTS recommended)
- npm

### Install dependencies

```bash
npm install
```

### Run tests

```bash
npm test
```

Tests run under Jest with jsdom. Coverage thresholds are enforced (65 % lines/functions/statements, 50 % branches).

```bash
# Watch mode
npm run test:watch

# Serialized (required when tests share DOM globals)
npm test -- --runInBand
```

### Full validation gate

Runs tests then builds all outputs:

```bash
npm run validate
```

### Build only

```bash
npm run build
```

Individual build steps:

```bash
npm run build:content        # Concatenates src/content/*.js → content_script.js
npm run build:service-worker # Copies src/service_worker.js → service_worker.js
npm run build:style          # Copies src/style.css → style.css
npm run build:minify         # Minifies JS (terser) and CSS (clean-css)
```

---

## Project Structure

```
ChronoChat/
├── manifest.json               # Extension manifest (MV3)
├── package.json                # Node scripts, Jest config, dependencies
├── .babelrc                    # Babel config for Jest transforms
│
├── src/                        # Source files (edit these, not the root outputs)
│   ├── content/                # Content script modules (loaded in numeric-prefix order)
│   │   ├── 00_core.js          # Namespace, config, constants, utils, state
│   │   ├── 10_storage.js       # chrome.storage.local read/write with fallback; bookmarks, collections, templates, conversation index
│   │   ├── 15_analytics.js     # TF-IDF topic extraction, conversation stats, readability, timeline/heatmap bucketing
│   │   ├── 20_dom.js           # DOM parsing, role inference, message collection, rich-HTML capture
│   │   ├── 25_ai.js            # Chrome on-device Summarization/Prompt API integration with extractive fallback
│   │   ├── 30_ui.js            # Sidebar, tabs, toggle button, and page-chrome (focus overlay, page progress bar) construction
│   │   ├── 35_ui_charts.js     # Pure SVG/DOM charts: word-ratio ring, bar chart, timeline, heatmap, panels
│   │   ├── 40_features.js      # Search, filters, bookmarks, collections, templates, cross-conversation search, export, theme, selection logic
│   │   └── 50_runtime.js       # Event binding, observers, init, route watching, drag-and-drop, scroll tracking
│   ├── service_worker.js       # Background: command routing, action click
│   └── style.css               # Source stylesheet (no remote imports)
│
├── content_script.js           # Build output: concatenated content modules
├── content_script.min.js       # Minified output (production)
├── service_worker.js           # Build output: copied from src/
├── style.css                   # Build output: copied from src/
├── style.min.css               # Minified output (production)
│
├── assets/
│   ├── icons/                  # Extension icons (16, 32, 48, 128 px)
│   ├── brand/                  # Brand assets
│   └── github/                 # GitHub README assets (banner SVG)
│
├── scripts/
│   ├── build-content.js        # Concatenation script for content modules
│   ├── build-service-worker.js # Copy script for service worker
│   ├── build-style.js          # Copy script for stylesheet
│   └── package-extension.sh   # Zip packaging script
│
├── packages/
│   └── chronochat-extension.zip  # Distributable archive
│
└── tests/
    ├── content-script.integration.test.js   # Full sidebar integration tests
    ├── export-and-storage.integration.test.js  # Export & storage tests
    ├── features-v3.integration.test.js      # Bookmarks, templates, analytics, AI summary, focus mode, tabs
    ├── features-v4.integration.test.js      # Collections, timeline/heatmap, cross-conv search, page progress, rich-text copy, auto-open
    ├── service-worker.test.js               # Service worker unit tests
    ├── build-and-style.test.js              # Build contract & asset tests
    └── helpers/
        └── runtime.js           # Test helpers: loadChronoChat, loadServiceWorker, flushAsync
```

---

## Architecture

### Namespace & Global State

All runtime state lives under a single global namespace object: `window.__JTC__` (also accessible as `globalThis.__JTC__`). This prevents variable pollution on the host page and makes the entire extension state inspectable in DevTools.

The namespace is bootstrapped exactly once via a guard in `00_core.js`:

```js
if (existing && existing.bootstrapped) return;
ns.bootstrapped = true;
```

Each subsequent module receives `ns` by reference (`const ns = root.__JTC__`) and attaches its own API as a sub-object (`ns.storage`, `ns.dom`, `ns.ui`, `ns.features`).

### Module Breakdown

Content modules load in numeric-prefix order (`00 → 10 → 15 → 20 → 25 → 30 → 35 → 40 → 50`); each module expects the namespace objects from earlier modules to already exist on `globalThis.__JTC__`.

#### `00_core.js` — Core

Defines the foundational objects that every other module reads from.

| Object | Purpose |
|---|---|
| `ns.log` | Logging wrapper (`debug`, `info`, `warn`, `error`). Debug is a no-op unless `DEBUG = true`. |
| `ns.config` | Runtime tuning values: sidebar dimensions, debounce delay, virtual list thresholds, `maxIndexedConversations`, `convIndexSnippetLength`, `heatmapBuckets`, etc. |
| `ns.constants` | DOM selector arrays for message detection, filter names, storage keys, supported hostnames, built-in prompt templates |
| `ns.utils` | Pure utility functions: `clamp`, `escapeRegExp`, `createDebouncer`, `isTypingTarget`, `isSupportedChatUrl`, `getConversationId`, `conversationIdToPath`, `createFilenameTimestamp`, `generateId`, `copyToClipboard`, `copyRichText` |
| `ns.state` | Mutable runtime state tree split into `ui`, `conversation`, `bookmarks`, `collections`, `templates`, and `runtime` sub-trees |

**State shape (abridged):**

```js
ns.state = {
  ui: {
    sidebarVisible, currentFilter, selectedMessageIndex,
    sidebarWidth, compact, previewLen, themePreference, effectiveTheme,
    exportMenuVisible, activeTab, shortcutHelpVisible, summaryVisible,
    focusMode, autoOpen, activeCollectionId, crossConvSearch,
    search: { term, isRegex, caseSensitive, lastError, matcher, lastValidMatcher, matchCount },
    virtualization: { start },
    templateSearch, templateCategory
  },
  conversation: { id, messages, visibleIndices, stats, statsStale },
  bookmarks: { data: Map<messageIndex, { note, collectionId, createdAt }> },
  collections: [{ id, name, color, createdAt }],
  templates: [{ id, name, category, content, usageCount, isBuiltIn, createdAt }],
  runtime: {
    initialized, observer, routeWatcherId, cachedChatContainer,
    lastUrl, cleanupFns, refreshDebounced, resizeFrame,
    isResizing, resizeStartX, resizeStartWidth, hostThemeObserver,
    focusModeOverlay, pageProgressScrollTarget, pageProgressHandler, pageProgressRaf
  }
}
```

---

#### `10_storage.js` — Storage

Handles all persistence. Prefers `chrome.storage.local`; silently falls back to `localStorage` (useful in test environments).

| Method | Description |
|---|---|
| `ns.storage.load()` | Reads all stored keys, normalizes values, populates `ns.state.ui`, loads bookmarks/templates/collections for the current conversation |
| `ns.storage.persistPrefs()` | Saves `compact`, `previewLen`, `focusMode`, `statsVisible`, `activeTab`, `autoOpen` |
| `ns.storage.persistTheme()` | Saves `themePreference` |
| `ns.storage.persistSidebarWidth()` | Saves `sidebarWidth` |
| `ns.storage.persistBookmarks()` / `reloadBookmarksForConversation(id)` | Per-conversation bookmark persistence and reload on route change |
| `ns.storage.persistTemplates()` | Saves the full template list (merges in any new built-ins on load) |
| `ns.storage.persistCollections()` | Saves the collections list |
| `ns.storage.updateConversationIndex(id, meta)` | Upserts a `{ title, snippet, messageCount, updatedAt }` entry for the multi-conversation search index, evicting the oldest entries beyond `maxIndexedConversations` |
| `ns.storage.loadConversationIndex()` / `searchConversationIndex(index, term)` | Reads the index and filters it by a case-insensitive substring match against title/snippet |

Normalization helpers ensure values are always within acceptable ranges before being applied to state.

---

#### `15_analytics.js` — Analytics Engine

Client-side, zero-server-call text analysis.

| Function | Description |
|---|---|
| `tokenize(text)` | Lowercases, strips punctuation, filters stop-words and short tokens |
| `extractTopics(messages, topN)` | TF-IDF scoring across all messages; returns the top N `{ term, score }` keywords |
| `computeFleschKincaid(text)` / `readingTimeMinutes(text)` | Readability score and estimated reading time |
| `computeStats(messages)` | Aggregate conversation statistics: message/word counts per role, average lengths, reading time, readability, top topics, recent message-length series (`messageLengths`/`messageLabels` for the bar chart), and `heatmapBuckets` — a normalized density array (bucket count from `ns.config.heatmapBuckets`, default 24) used by the timeline/heatmap |
| `enrichMessage(message)` | Adds `wordCount`, `hasCode`, `hasUrl`, `isQuestion`, `readingTime` to a raw message object |

---

#### `20_dom.js` — DOM Parsing

Responsible for reading the ChatGPT page DOM and producing a clean list of message objects.

**Key functions:**

| Function | Description |
|---|---|
| `safeQuerySelector(selectors, ctx)` | Tries each selector in array; returns first matching element or `null` |
| `safeQuerySelectorAll(selectors, ctx)` | Deduplicates results across multiple selectors |
| `getChatContainer()` | Finds the main chat scrollable container; caches while connected |
| `detectHostTheme()` | Reads `document.documentElement.classList` and background luminance to determine dark/light |
| `inferRole(node, index)` | Multi-layer role detection: `data-message-author-role` → nested attribute → `data-testid`/`aria-label`/class hints → index parity fallback |
| `extractMessageContent(node)` | Clones a DOM node, strips buttons/icons/UI chrome, returns `{ fullText, previewText, contentHtml }` |
| `collectMessages()` | Orchestrates the full scan: primary selectors → fallback selectors → root-only deduplication (messages under 8 meaningful characters are treated as noise and dropped) → content extraction → role assignment |

**Message object shape:**

```js
{
  index: Number,        // 0-based position in the conversation array
  role: String,         // "user" | "assistant" | "unknown"
  preview: String,      // text for display in the sidebar
  fullText: String,     // text used for search matching
  contentHtml: String,  // cleaned innerHTML, used for rich-text copy
  domNode: Element      // live reference for scrollIntoView / focus-mode dimming
}
```

**DOM Selector Strategy:**

The module uses a priority-ordered selector list to stay resilient across ChatGPT DOM changes:

1. `div[data-message-author-role]` — explicit role attribute (most reliable)
2. `[data-testid*='conversation-turn']` — testid-based
3. `.group\/conversation-turn` — Tailwind class-based
4. `article[data-testid*='conversation-turn']` — article element variant
5. Fallback: `[class*='message']`, `div[class*='group'][class*='w-full']`

---

#### `25_ai.js` — Chrome Built-in AI Integration

Uses Chrome's on-device Summarization/Prompt API (`window.ai`) when present, with a fully local extractive fallback otherwise — no external API calls either way.

| Function | Description |
|---|---|
| `isAiApiAvailable()` / `hasSummarizer()` / `hasLanguageModel()` | Capability detection |
| `initSummarizer()` | Lazily creates and caches a `key-points` summarizer session |
| `summarizeConversation(messages)` | Summarizes the last 30 messages; returns `{ source: "chrome-ai" \| "extractive", summary, messageCount }` |
| `extractiveFallbackSummary(messages)` | Bullet-point summary built from user messages and long assistant replies, used whenever the AI API is unavailable or fails |
| `summarizeMessage(message)` / `suggestSearchTerms(text)` | Per-message summary tooltip text and language-model-assisted search term suggestions |

---

#### `30_ui.js` — UI Builder

Constructs all DOM elements from JavaScript (no HTML templates or Shadow DOM). This makes the extension entirely self-contained and immune to page template changes.

**Sidebar structure (abridged):**

```
<aside id="chatgpt-nav-sidebar" class="jtch-sidebar">
  <div class="jtch-header">           <!-- logo, brand, message count, action buttons, export menu -->
  <div class="jtch-tab-nav">          <!-- Messages / Stats / Templates tabs -->
  <div id="panel-messages">           <!-- filters, collections chip row, search row, message list, prefs -->
  <div id="panel-stats">              <!-- stats tab content, populated by 40_features.js -->
  <div id="panel-templates">          <!-- template search/categories/list -->
  <div id="jtch-progress-bar">        <!-- sidebar progress bar: selected-message position -->
  <div id="jtch-summary-panel">       <!-- AI summary overlay -->
  <div id="jtch-shortcut-overlay">    <!-- keyboard shortcut cheatsheet -->
  <div id="sidebar-resize-handle">    <!-- drag target for width resize -->
</aside>
```

A floating `<button id="chatgpt-nav-toggle">`, a full-page `<div id="jtch-focus-overlay">`, and a fixed `<div id="jtch-page-progress">` (page-level reading progress bar, independent of the sidebar's own progress bar) are appended to `document.body` separately by `ensureUiRoot()`.

---

#### `35_ui_charts.js` — Chart Components

Pure SVG/DOM data visualizations — no external chart library.

| Function | Description |
|---|---|
| `createWordRatioRing(userWords, assistantWords)` | SVG donut showing the user/assistant word split |
| `createBarChart(values, labels)` | Mini bar chart of recent message lengths |
| `createTimeline(messages)` | Horizontal strip of clickable, role-colored segments (one per message, width by word count) — clicking one jumps to that message |
| `createHeatmap(buckets)` | Horizontal density strip from `stats.heatmapBuckets`, showing which parts of the conversation had the most back-and-forth |
| `createTopicTag(term, score, maxScore)` | Clickable keyword chip; clicking searches for that term |
| `createStatsPanel(stats, messages)` | Composes all of the above into the Stats tab's content |
| `createProgressBar()` / `updateProgressBar(index, total)` | The sidebar's own progress bar (selected-message position) |
| `createSummaryPanel()` / `createShortcutHelp()` | AI summary overlay and keyboard-shortcut cheatsheet markup |

---

#### `40_features.js` — Features

Contains all interactive logic. Reads from and writes to `ns.state`.

**Search:**
- `compileSearchPattern(term, isRegex, caseSensitive)` — builds a `RegExp` matcher or returns an error string
- `applySearchState(partial)` — merges partial search state, recompiles matcher, re-renders; keeps last valid matcher on regex error
- `doesMessageMatch(message)` — tests `fullText` and `preview` against the current matcher

**Rendering:**
- `computeVisibleIndices()` — applies role filter, active-collection sub-filter, and search filter; returns matching message indices
- `getVirtualWindow(indices)` — slices the index list to the current page window
- `renderMessageList(windowIndices, canLoadOlder)` — rebuilds `<ul>` content
- `renderFiltersAndMessages()` — coordinates all render sub-steps, branching to `renderCrossConvResults()` when cross-conversation search is active

**Selection & Navigation:**
- `selectMessage(index)` / `selectRelativeMessage(step)` / `clearSelection()`
- `scrollToMessage(index)` — `scrollIntoView` + temporary CSS highlight animation

**Bookmarks & Collections:**
- `toggleBookmark(index)` / `bookmarkSelectedMessage()` / `isBookmarked(index)`
- `addCollection(name)` / `deleteCollection(id)` / `assignBookmarkToCollection(index, collectionId)` / `setActiveCollection(id)`

**Templates:**
- `addTemplate(name, content, category)` / `useTemplate(id)` (copies to clipboard) / `deleteTemplate(id)` / `renderTemplateList()`

**Focus Mode & Shortcut Help:**
- `toggleFocusMode()` / `applyFocusHighlight(index)` / `clearFocusHighlight()` — dims every message on the page except the selected one via a `.jtch-focus-dimmed` class
- `toggleShortcutHelp()`

**AI Summary:**
- `triggerAiSummary()` — calls `ns.ai.summarizeConversation()` and renders the result (or the extractive fallback) into the summary panel

**Multi-conversation search:**
- `toggleCrossConvSearch()` / `renderCrossConvResults()` — searches `ns.storage.searchConversationIndex()` instead of the current conversation
- `openConversationResult(conversationId)` — navigates to a result via `ns.utils.conversationIdToPath()`

**Theme:**
- `cycleThemePreference()` — rotates `system-like → dark → light → …`
- `updateThemeUi()` — applies `theme-dark` / `theme-light` class to sidebar and toggle

**Export:**
- `buildExportPayload()` — maps messages to `{ index, role, content, wordCount, bookmarked }`
- `generateJSON(messages)` — JSON with conversation metadata wrapper (includes `bookmarkCount`)
- `generateCSV(messages)` — CSV with formula-injection sanitization (`=`, `+`, `-`, `@` prefix guard)
- `generateMarkdown(messages)` — structured Markdown with timestamp, `★` marker on bookmarked messages
- `generateHTML(messages)` — styled, standalone print-friendly HTML export
- `exportConversation(format)` — triggers file download via Blob URL (`json` | `csv` | `md` | `html`)

---

#### `50_runtime.js` — Runtime

The initialization and event-binding layer. Runs last.

**Lifecycle:**

```
init()
 ├── ns.storage.load()       // restore persisted prefs
 ├── ns.ui.ensureUiRoot()    // create sidebar, toggle, focus/page-progress overlays if absent
 ├── bindUi()                // attach all event listeners (incl. collections drag-and-drop)
 ├── ns.features.updateThemeUi()
 ├── ns.features.setCompact()
 ├── ns.features.switchTab()
 ├── syncSidebarVisibility()
 ├── refreshMessages()       // also opportunistically updates the conversation search index
 ├── startObserver()         // MutationObserver on chat container + page-progress scroll binding
 ├── startRouteWatcher()     // setInterval polling for SPA navigation
 └── startThemeWatcher()     // MutationObserver on <html> class changes
```

**Route Detection:**
ChatGPT is a SPA. A `setInterval` (800 ms) compares `location.href` to the last known URL. On change, it resets conversation state, invalidates the container cache, reloads bookmarks for the new conversation, re-observes, and — if the **Auto-open** preference is on and the new conversation already has messages — opens the sidebar automatically.

**MutationObserver:**
Watches the chat container for `childList` + `subtree` mutations. When the sidebar is open, mutations trigger a debounced `refreshMessages()` call (200 ms default).

**Page reading-progress bar:**
`bindPageProgress(container)` attaches a passive, `requestAnimationFrame`-throttled `scroll` listener to the chat container (rebinding if the container instance changes across route changes) and drives `#jtch-page-progress-fill`'s width from `scrollTop`/`scrollHeight`.

**Collections drag-and-drop:**
Bookmarked message rows are `draggable`; `dragstart` stores the message index, and dropping onto a collection chip in `#collections-row` calls `assignBookmarkToCollection`.

**Resize:**
`mousedown` on `#sidebar-resize-handle` begins a resize session. `mousemove` on both `document` and `window` updates `sidebarWidth` live. `mouseup` persists the final width to storage.

**Cleanup:**
Most event listeners are registered via a `listen()` helper that pushes the corresponding `removeEventListener` call into `state.runtime.cleanupFns`; the page-progress scroll listener additionally swaps itself out immediately when the chat container changes. The `cleanup()` function drains `cleanupFns` on `beforeunload`.

**Chrome message bridge:**
```js
chrome.runtime.onMessage.addListener((message) => {
  if (message?.action === 'toggle-sidebar') toggleSidebar();
});
```
This allows the service worker to forward keyboard commands to the content script.

---

### Build Pipeline

The build produces three root-level files consumed directly by `manifest.json`:

```
src/content/00_core.js       ┐
src/content/10_storage.js    │
src/content/15_analytics.js  │
src/content/20_dom.js        ├─ scripts/build-content.js ──► content_script.js
src/content/25_ai.js         │                              ► content_script.min.js (terser)
src/content/30_ui.js         │
src/content/35_ui_charts.js  │
src/content/40_features.js   │
src/content/50_runtime.js    ┘

src/service_worker.js ──────── scripts/build-service-worker.js ──► service_worker.js

src/style.css ──────────────── scripts/build-style.js ──────────► style.css
                                                                  ► style.min.css (clean-css)
```

Files are concatenated in the numeric prefix order (`00_`, `10_`, `15_`, `20_`, `25_`, `30_`, `35_`, `40_`, `50_`). The order is critical: each module expects the namespace objects from earlier modules to already exist on `globalThis.__JTC__`.

---

### Service Worker

`src/service_worker.js` (built to `service_worker.js`) runs in the extension background context.

**Responsibilities:**

1. **Extension icon click** — `chrome.action.onClicked` fires `sendToggle(tab.id)` to the active ChatGPT tab
2. **Keyboard command** — `chrome.commands.onCommand` handles the `toggle-sidebar` command (bound to `Ctrl+J` / `Cmd+J` in `manifest.json`) and routes it the same way

**Tab filtering:** Only tabs whose URL contains `chat.openai.com` or `chatgpt.com` receive messages. All others are ignored.

**Test hook:** When `globalThis.__CHRONOCHAT_TEST__` is set, the internal API is exposed as `globalThis.__ChronoChatServiceWorkerTestApi`.

---

### Styling System

`src/style.css` uses vanilla CSS with `!important` declarations throughout. This is intentional: because the stylesheet is injected into a third-party page, `!important` prevents ChatGPT's own styles from winning specificity battles.

**Theming model:**

The sidebar and toggle button carry either `theme-dark` or `theme-light` class. All colour overrides are expressed as descendant selectors under `.theme-light`, with dark as the default. There are no CSS variables — every value is a literal `rgba()` to ensure no leakage from the host page's custom property scope.

**Key CSS classes:**

| Selector | Purpose |
|---|---|
| `#chatgpt-nav-toggle` | Floating pill button (fixed, top-right) |
| `#chatgpt-nav-sidebar` | Main sidebar panel (fixed, full-height, right edge) |
| `.jtch-header` | Sticky header region containing all controls |
| `.jtch-tab-nav` / `.jtch-tab-btn` | Messages / Stats / Templates tab bar |
| `.jtch-filter-group` | 4-column grid of filter pills (`All` / `You` / `AI` / `★ Saved`) |
| `.jtch-collections-row` / `.jtch-collection-chip` | Bookmark-collection chips shown for the `★ Saved` filter; drag targets for drag-and-drop filing |
| `.jtch-search-row` | 2-column grid: search wrap (icon + input + clear) and toggle group (regex / case / 🌐 cross-conversation) |
| `.jtch-list` | Scrollable message list (`overflow-y: auto`) |
| `.jtch-item` | Individual message row with role badge, preview text, and bookmark/copy actions |
| `.jtch-role-badge` | Pill label showing `You` or `AI` |
| `.jtch-stats-panel` / `.jtch-timeline` / `.jtch-heatmap` | Analytics tab: stat cards, word-ratio ring, per-message timeline, density heatmap, bar chart, topic tags |
| `.jtch-conv-result` | Row rendered in place of the message list when cross-conversation search is active |
| `#jtch-page-progress` | Fixed page-level reading-progress bar at the top of the ChatGPT page |
| `#jtch-focus-overlay` / `.jtch-focus-dimmed` | Focus-mode dimming overlay and per-message dim class (applied directly to ChatGPT's own message nodes) |
| `.jtch-resize-handle` | 8 px wide invisible drag target on left edge of sidebar |
| `.jtch-target-highlight` | Pulse animation applied to the jumped-to message node |
| `.jtch-resizing *` | Disables `user-select` during resize drag |

**Responsive breakpoint:**

```css
@media (max-width: 780px) {
  #chatgpt-nav-sidebar { width: min(92vw, 360px) !important; }
  #chatgpt-nav-toggle  { bottom: 18px; top: auto; }
}
```

---

## Configuration Reference

These values live in `ns.config` (`src/content/00_core.js`) and control runtime behaviour:

| Key | Default | Description |
|---|---|---|
| `sidebarWidth` | `340` | Initial sidebar width in pixels |
| `sidebarMinWidth` | `280` | Minimum drag-resize width |
| `sidebarMaxWidth` | `560` | Maximum drag-resize width |
| `debounceDelay` | `200` | Milliseconds to debounce DOM mutation refreshes |
| `observerRetryDelay` | `1500` | Milliseconds to wait before retrying `startObserver()` when the chat container is not yet available |
| `highlightDuration` | `1200` | Milliseconds for the jump-target pulse animation |
| `badgeFadeDuration` | `1800` | Milliseconds for any badge fade transitions |
| `virtualListThreshold` | `80` | Message count above which virtual paging is applied |
| `virtualListPageSize` | `60` | Number of messages shown per virtual page |
| `maxPreviewLength` | `160` | Hard cap on preview character count |
| `templateMaxCount` | `100` | Soft cap on stored prompt templates |
| `bookmarkMaxPerConversation` | `500` | Soft cap on bookmarks per conversation |
| `maxIndexedConversations` | `50` | Most-recently-visited conversations kept in the multi-conversation search index (LRU-evicted) |
| `convIndexSnippetLength` | `2000` | Max characters of searchable snippet text stored per indexed conversation |
| `heatmapBuckets` | `24` | Number of buckets the conversation-heatmap density strip is divided into |

---

## Storage Schema

All keys are prefixed `jtch_v3_` to namespace them away from the host page's own `localStorage` usage.

| Key | Type | Description |
|---|---|---|
| `jtch_v3_prefs` | `{ compact, previewLen, focusMode, statsVisible, activeTab, autoOpen }` | User UI preferences |
| `jtch_v3_theme` | `"dark" \| "light" \| "system-like"` | Theme override preference |
| `jtch_v3_sidebar_width` | `number` | Persisted sidebar width in pixels |
| `jtch_v3_bm_{conversationId}` | `{ [messageIndex]: { note, collectionId, createdAt } }` | Per-conversation bookmarks, keyed by message index |
| `jtch_v3_collections` | `[{ id, name, color, createdAt }]` | Named bookmark collections |
| `jtch_v3_templates` | `[{ id, name, category, content, usageCount, isBuiltIn, createdAt }]` | Prompt template library (built-ins merged in automatically) |
| `jtch_v3_conv_index` | `{ [conversationId]: { title, snippet, messageCount, updatedAt } }` | Opportunistic index of conversations visited with ChronoChat active, used by multi-conversation search; capped at `maxIndexedConversations` entries |

Values are normalized on load: unknown theme strings default to `"system-like"`, out-of-range widths are clamped, and missing prefs fall back to defaults. Nothing in this schema is ever sent anywhere — it's all local `chrome.storage.local` (falling back to `localStorage`).

---

## Testing

Tests live in `tests/` and use **Jest 29** with the **jsdom** environment. Babel (`@babel/preset-env`) transpiles modules for the Node.js test runner.

### Test Files

| File | Coverage |
|---|---|
| `content-script.integration.test.js` | Full sidebar lifecycle: search (plain, regex, case), keyboard navigation, route changes, sidebar toggle visibility, drag resize, DOM deduplication, code block handling, UI artifact filtering |
| `export-and-storage.integration.test.js` | Export payload shape, CSV injection sanitization, `chrome.storage.local` preference loading |
| `features-v3.integration.test.js` | Bookmarks (button + `b` key + filter + export), templates (built-ins, CRUD, clipboard), analytics/stats rendering, AI-summary extractive fallback, focus mode, shortcut-help overlay, tab switching |
| `features-v4.integration.test.js` | Collections (create/assign/filter/delete), timeline + heatmap rendering and click-to-jump, multi-conversation index + cross-conv search, page-level reading-progress bar, rich-text vs. plain-text clipboard copy, auto-open on route change |
| `service-worker.test.js` | Command routing to active tab, unsupported tab rejection |
| `build-and-style.test.js` | No remote CSS imports, build script references in `package.json`, icon file existence |

### Test Helpers (`tests/helpers/runtime.js`)

| Export | Description |
|---|---|
| `loadChronoChat(options)` | Bootstraps the full content script in jsdom with a mock Chrome API and optional HTML fixture and storage seed. Returns `{ ns, api, chrome }`. |
| `loadServiceWorker(chromeMock)` | Loads the service worker module in isolation. Returns the internal test API. |
| `flushAsync()` | Awaits two `setTimeout(0)` ticks to drain the microtask and timer queues after async operations. |
| `createChromeMock(storageSeed)` | Builds a jest mock for `chrome.storage.local`, `chrome.runtime.onMessage`. |
| `createConversationDom(messages)` | Utility to build a minimal ChatGPT-like DOM from a message array. |

### Coverage Thresholds

```json
"branches":   50,
"functions":  65,
"lines":      65,
"statements": 65
```

---

## Scripts Reference

```bash
npm test                   # Run all tests with coverage
npm run test:watch         # Jest in watch mode
npm run build              # Full production build (content + sw + style + minify)
npm run build:content      # Concatenate src/content/*.js → content_script.js
npm run build:service-worker  # Copy src/service_worker.js → service_worker.js
npm run build:style        # Copy src/style.css → style.css
npm run build:minify       # Minify JS and CSS outputs
npm run build:minify:js    # terser content_script.js → content_script.min.js
npm run build:minify:css   # clean-css style.css → style.min.css
npm run package:extension  # Package root files into packages/chronochat-extension.zip
npm run validate           # npm test --runInBand && npm run build
```

---

## Contributing

- Keep UI changes visually aligned with ChatGPT — prefer neutral surfaces over brand-heavy colours
- Use selector-first DOM parsing with multiple fallback selectors to stay resilient across ChatGPT updates
- Keep global preferences (`compact`, `previewLen`, `themePreference`, `sidebarWidth`, `autoOpen`) separate from transient UI state (`selectedMessageIndex`, `search.term`, `crossConvSearch`)
- The multi-conversation search index only ever stores conversations the user has personally opened with the sidebar active — never crawl or fetch conversations the user hasn't viewed
- Add integration tests for behaviour changes rather than source-inspection assertions
- Run `npm run validate` before submitting a PR — it enforces both test coverage and a clean build
- Do not add remote font or script imports to `style.css` or any source file (enforced by `build-and-style.test.js`)
- The build order of `src/content/*.js` is fixed by numeric prefix; new modules must fit into this sequence

---

## License

MIT
