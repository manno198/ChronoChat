<div align="center">

# 🔎 GPTLens

**A local-first conversation map for ChatGPT.**
Navigate long threads, search across every chat you've opened, bookmark key messages, and export entire conversations — all from a sidebar that lives right next to ChatGPT.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](#license)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg)](#)
[![Build](https://img.shields.io/badge/build-passing-brightgreen.svg)](#)
[![Coverage](https://img.shields.io/badge/coverage-65%25-orange.svg)](#testing)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4.svg)](#contributing)

</div>

---

## Overview

**GPTLens** is a Manifest V3 browser extension that injects a resizable conversation-map sidebar directly into the ChatGPT interface. Long AI conversations are hard to scan — GPTLens fixes that by giving you a live, searchable outline of every message, plus tools for bookmarking, organizing, summarizing, and exporting your chats without ever leaving the page.

Everything runs **entirely client-side**. There is no backend, no telemetry, and no remote runtime code — your conversations never leave your browser.

---

## Why GPTLens

- 🧵 Built for long ChatGPT sessions that become difficult to navigate
- 🎨 Designed to feel visually native to ChatGPT, not like a bolted-on tool
- 🔒 Entirely local — no backend, no analytics, no third-party requests
- 🌐 Works across both ChatGPT domains (`chat.openai.com` and `chatgpt.com`)

---

## Features

| Feature | Description |
|---|---|
| **Conversation Map** | A right-side sidebar listing every message in the current chat |
| **Role Filters** | Filter by `All`, `You`, `AI`, or `★ Saved` (bookmarked) |
| **Instant Search** | Real-time search with optional regex and case-sensitivity |
| **Keyboard Navigation** | Full keyboard control for search, jump, bookmark, and focus mode |
| **Bookmarks** | Star any message; persisted per-conversation locally |
| **Collections** | Group bookmarks into named, color-coded collections via drag-and-drop |
| **Prompt Templates** | Save, categorize, and one-click-copy reusable prompt snippets |
| **Focus Mode** | Dim everything except the message you're reading |
| **AI Summary** | On-device summarization (Chrome's Summarization API) with a private extractive fallback |
| **Analytics Tab** | Stat cards, a word-ratio ring, a timeline + density heatmap, message-length trends, and TF-IDF topic tags |
| **Multi-Conversation Search** | Search across every conversation you've opened with GPTLens active |
| **Reading Progress Bar** | A slim progress indicator tracking scroll position through the page |
| **Rich-Text Copy** | Copy messages with formatting intact (plain-text fallback where unsupported) |
| **Auto-Open** | Automatically open the sidebar on conversations that already have messages |
| **Export** | Download conversations as `JSON`, `CSV`, `Markdown`, or standalone `HTML` |
| **Resizable Sidebar** | Drag to resize (280–560px), persisted across sessions |
| **Theme-Aware UI** | Matches ChatGPT's dark/light theme, or set manually |
| **Compact Mode** | A denser layout for power users |
| **Virtual List** | Efficient paging for conversations with 80+ messages |

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+J` / `Cmd+J` | Open or close the sidebar |
| `/` | Focus the search input |
| `j` / `k` | Move selection down / up |
| `Enter` | Scroll to the selected message |
| `b` | Bookmark / un-bookmark the selected message |
| `f` | Toggle Focus Mode |
| `?` | Show the shortcut cheatsheet |
| `Esc` | Clear search, close cheatsheet, or close sidebar |

> Shortcuts are automatically suppressed while typing in any input, textarea, or contenteditable field outside of search.

---

## Architecture

GPTLens is a pure content-script extension: it has no server component and communicates with the host page (ChatGPT) through the DOM, and with itself through a single global namespace object. A lightweight service worker only exists to relay keyboard commands and toolbar clicks.

### High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Browser["Browser"]
        subgraph SW["Service Worker (background)"]
            CMD["chrome.commands<br/>(Ctrl+J)"]
            ACT["chrome.action<br/>(toolbar icon click)"]
        end

        subgraph Page["ChatGPT Tab (chatgpt.com / chat.openai.com)"]
            DOM["ChatGPT DOM<br/>(conversation turns)"]

            subgraph CS["Content Script — window.__JTC__"]
                CORE["Core<br/>config · state · utils"]
                DOMP["DOM Parser<br/>role detection · message extraction"]
                ANALYTICS["Analytics Engine<br/>TF-IDF · readability · stats"]
                AI["AI Integration<br/>on-device summarizer + fallback"]
                UI["UI Builder<br/>sidebar · tabs · overlays"]
                CHARTS["Chart Components<br/>SVG rings · bars · heatmap"]
                FEATURES["Features<br/>search · bookmarks · export · theme"]
                RUNTIME["Runtime<br/>init · observers · event binding"]
            end

            SIDEBAR["Rendered Sidebar UI"]
        end

        STORAGE[("chrome.storage.local<br/>(localStorage fallback)")]
    end

    CMD -->|"toggle-sidebar message"| RUNTIME
    ACT -->|"toggle-sidebar message"| RUNTIME

    DOM -->|"MutationObserver"| RUNTIME
    RUNTIME --> DOMP
    DOMP -->|"message objects"| CORE
    CORE --> ANALYTICS
    CORE --> FEATURES
    ANALYTICS --> CHARTS
    FEATURES --> UI
    CHARTS --> UI
    AI --> FEATURES
    UI --> SIDEBAR
    SIDEBAR -->|"scroll / dim"| DOM

    FEATURES <-->|"read / write prefs, bookmarks,<br/>collections, templates, index"| STORAGE
    RUNTIME -->|"load on init"| STORAGE

    style STORAGE fill:#2d2d2d,stroke:#666,color:#fff
    style SW fill:#1a1a2e,stroke:#666,color:#fff
    style CS fill:#16213e,stroke:#666,color:#fff
```

### Runtime Workflow Diagram

This shows what happens from the moment GPTLens is triggered to the moment the sidebar reflects the current conversation:

```mermaid
sequenceDiagram
    actor U as User
    participant SW as Service Worker
    participant RT as Runtime (50_runtime.js)
    participant ST as Storage (10_storage.js)
    participant DP as DOM Parser (20_dom.js)
    participant AN as Analytics (15_analytics.js)
    participant FT as Features (40_features.js)
    participant UI as UI / Sidebar

    U->>SW: Press Ctrl+J or click toolbar icon
    SW->>RT: chrome.runtime.onMessage("toggle-sidebar")
    RT->>ST: storage.load() — restore prefs, theme, width
    RT->>UI: ensureUiRoot() — build sidebar if absent
    RT->>DP: collectMessages() — scan ChatGPT DOM
    DP-->>RT: message[] { role, preview, fullText, domNode }
    RT->>AN: computeStats(messages)
    AN-->>RT: stats { topics, heatmap, wordRatio, ... }
    RT->>FT: renderFiltersAndMessages()
    FT->>UI: render message list, stats tab, templates tab
    RT->>RT: startObserver() + startRouteWatcher()

    Note over U,UI: Sidebar is now visible and interactive

    U->>UI: Search / filter / bookmark / jump
    UI->>FT: applySearchState() / toggleBookmark() / selectMessage()
    FT->>ST: persist bookmarks / prefs (debounced)
    FT->>UI: re-render affected sections

    Note over U,DP: On SPA navigation to a new conversation
    RT->>RT: routeWatcher detects URL change
    RT->>ST: reloadBookmarksForConversation(newId)
    RT->>DP: re-collect messages for new conversation
    RT->>UI: refresh sidebar (auto-open if enabled)
```

### Module Breakdown

Content-script modules load in a fixed numeric-prefix order — each module assumes the namespace objects from earlier modules already exist on `globalThis.__JTC__`.

| Module | Responsibility |
|---|---|
| `00_core.js` | Namespace bootstrap, config, constants, pure utilities, and the mutable state tree |
| `10_storage.js` | Reads/writes `chrome.storage.local` (with `localStorage` fallback); manages prefs, bookmarks, collections, templates, and the conversation search index |
| `15_analytics.js` | TF-IDF topic extraction, readability scoring, message statistics, timeline/heatmap bucketing |
| `20_dom.js` | Resilient, selector-priority DOM scanning; role inference; message extraction |
| `25_ai.js` | On-device summarization via Chrome's AI APIs, with a fully local extractive fallback |
| `30_ui.js` | Builds the sidebar, tabs, toggle button, focus overlay, and page-progress bar from JS (no templates, no Shadow DOM) |
| `35_ui_charts.js` | Pure SVG/DOM chart components — ring, bar chart, timeline, heatmap, topic tags |
| `40_features.js` | All interactive logic — search, filters, bookmarks, collections, templates, export, theme, cross-conversation search |
| `50_runtime.js` | Initialization, event binding, `MutationObserver`, SPA route watching, drag-and-drop, resize handling |

### Namespace & State

All runtime state lives under a single global namespace, `window.__JTC__`, bootstrapped once per page load. This avoids polluting the host page and keeps the entire extension state inspectable from DevTools. Each module attaches its own API as a sub-object (`ns.storage`, `ns.dom`, `ns.ui`, `ns.features`, …), and reads/writes a shared state tree split into `ui`, `conversation`, `bookmarks`, `collections`, `templates`, and `runtime` branches.

---

## Storage Schema

All keys are namespaced with a `jtch_v3_` prefix to avoid colliding with the host page's own storage usage. Everything is stored locally — nothing is ever transmitted anywhere.

| Key | Type | Description |
|---|---|---|
| `jtch_v3_prefs` | object | UI preferences: compact mode, preview length, focus mode, active tab, auto-open |
| `jtch_v3_theme` | string | Theme override: `dark`, `light`, or `system-like` |
| `jtch_v3_sidebar_width` | number | Persisted sidebar width in pixels |
| `jtch_v3_bm_{conversationId}` | object | Per-conversation bookmarks keyed by message index |
| `jtch_v3_collections` | array | Named, color-coded bookmark collections |
| `jtch_v3_templates` | array | Saved prompt templates (built-ins merged in automatically) |
| `jtch_v3_conv_index` | object | Rolling index of visited conversations, used for multi-conversation search |

---

## Privacy

- No message content is ever sent to an external server
- No analytics or telemetry of any kind
- No remote fonts, scripts, or third-party runtime requests
- All data is stored locally via `chrome.storage.local`, with `localStorage` as a fallback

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
   git clone https://github.com/manno198/GPTLens.git
   cd GPTLens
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
7. Select the project root directory (the folder containing `manifest.json`)

Navigate to `https://chatgpt.com`, then click the **GPTLens** pill button or press `Ctrl+J` to open the sidebar.

### Firefox

The project primarily targets Chromium's Manifest V3. Content-script behavior is largely compatible, but background APIs (`chrome.commands`, `chrome.action`) should be verified before shipping a Firefox build.

### Packaged Build

To produce a distributable `.zip`:

```bash
npm run package:extension
```

The archive is written to `packages/chronochat-extension.zip`.

---

## Development

### Prerequisites

- Node.js (LTS recommended)
- npm

### Setup

```bash
npm install
npm run build
```

### Build Steps

```bash
npm run build:content        # Concatenates src/content/*.js → content_script.js
npm run build:service-worker # Copies src/service_worker.js → service_worker.js
npm run build:style          # Copies src/style.css → style.css
npm run build:minify         # Minifies JS (terser) and CSS (clean-css)
```

### Full Validation Gate

```bash
npm run validate   # runs tests, then builds all outputs
```

---

## Project Structure

```
GPTLens/
├── manifest.json               # Extension manifest (MV3)
├── package.json                # Node scripts, Jest config, dependencies
├── .babelrc                    # Babel config for Jest transforms
│
├── src/
│   ├── content/
│   │   ├── 00_core.js          # Namespace, config, constants, utils, state
│   │   ├── 10_storage.js       # Persistence layer
│   │   ├── 15_analytics.js     # TF-IDF, readability, stats
│   │   ├── 20_dom.js           # DOM parsing & role inference
│   │   ├── 25_ai.js            # On-device summarization
│   │   ├── 30_ui.js            # Sidebar & page-chrome construction
│   │   ├── 35_ui_charts.js     # SVG chart components
│   │   ├── 40_features.js      # Interactive feature logic
│   │   └── 50_runtime.js       # Init, observers, event binding
│   ├── service_worker.js       # Background command routing
│   └── style.css               # Source stylesheet
│
├── content_script.js           # Build output (concatenated)
├── content_script.min.js       # Minified production output
├── service_worker.js           # Build output
├── style.css / style.min.css   # Build outputs
│
├── assets/                     # Icons, brand, GitHub assets
├── scripts/                    # Build & packaging scripts
├── packages/                   # Distributable zip output
└── tests/                      # Jest integration & unit tests
```

---

## Configuration Reference

Runtime tuning values live in `ns.config` (`src/content/00_core.js`):

| Key | Default | Description |
|---|---|---|
| `sidebarWidth` | `340` | Initial sidebar width (px) |
| `sidebarMinWidth` | `280` | Minimum resize width |
| `sidebarMaxWidth` | `560` | Maximum resize width |
| `debounceDelay` | `200` | Debounce for DOM mutation refreshes (ms) |
| `observerRetryDelay` | `1500` | Retry delay when chat container isn't found yet (ms) |
| `highlightDuration` | `1200` | Jump-target pulse animation duration (ms) |
| `virtualListThreshold` | `80` | Message count above which virtual paging kicks in |
| `virtualListPageSize` | `60` | Messages rendered per virtual page |
| `maxPreviewLength` | `160` | Max characters shown in message previews |
| `templateMaxCount` | `100` | Soft cap on saved prompt templates |
| `bookmarkMaxPerConversation` | `500` | Soft cap on bookmarks per conversation |
| `maxIndexedConversations` | `50` | Conversations kept in the search index (LRU-evicted) |
| `heatmapBuckets` | `24` | Buckets used for the density heatmap |

---

## Testing

Tests run under **Jest 29** with the **jsdom** environment, transpiled via Babel.

| File | Coverage |
|---|---|
| `content-script.integration.test.js` | Sidebar lifecycle, search, navigation, route changes, resize, dedup |
| `export-and-storage.integration.test.js` | Export payload shape, CSV sanitization, storage loading |
| `features-v3.integration.test.js` | Bookmarks, templates, analytics, AI summary fallback, focus mode |
| `features-v4.integration.test.js` | Collections, timeline/heatmap, cross-conversation search, page progress |
| `service-worker.test.js` | Command routing, tab filtering |
| `build-and-style.test.js` | Build contract & asset integrity |

```bash
npm test                 # Run all tests with coverage
npm run test:watch       # Watch mode
npm test -- --runInBand  # Serialized run (shared DOM globals)
```

**Coverage thresholds:** 65% lines/functions/statements, 50% branches.

---

## Scripts Reference

```bash
npm test                      # Run all tests with coverage
npm run test:watch            # Jest in watch mode
npm run build                 # Full production build
npm run build:content         # Build content script
npm run build:service-worker  # Build service worker
npm run build:style           # Build stylesheet
npm run build:minify          # Minify JS + CSS outputs
npm run package:extension     # Package into a distributable zip
npm run validate              # Test + build in one gate
```

---

## Contributing

Contributions are welcome! A few guidelines to keep things consistent:

- Keep UI changes visually aligned with ChatGPT's own interface — prefer neutral surfaces over brand-heavy colors
- Use selector-first DOM parsing with fallback selectors to stay resilient across ChatGPT's frequent DOM changes
- Keep persistent preferences (`compact`, `previewLen`, `themePreference`, `sidebarWidth`, `autoOpen`) separate from transient UI state (`selectedMessageIndex`, `search.term`)
- The multi-conversation search index should only ever store conversations the user has personally opened — never crawl or fetch conversations the user hasn't viewed
- Add integration tests for behavior changes rather than source-inspection assertions
- Run `npm run validate` before opening a PR
- Do not add remote font or script imports to any source file
- Respect the fixed numeric-prefix load order when adding new content-script modules

---

## Roadmap

- [ ] Firefox / Manifest V2 compatibility layer
- [ ] Optional end-to-end encrypted sync across devices
- [ ] Additional export formats (Notion, Obsidian)
- [ ] Configurable keyboard shortcut bindings

---

## License

Distributed under the **MIT License**. See `LICENSE` for details.
