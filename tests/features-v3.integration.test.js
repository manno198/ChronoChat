import { loadChronoChat, flushAsync } from "./helpers/runtime.js";

function setClipboardMock(impl) {
  Object.defineProperty(window.navigator, "clipboard", {
    value: { writeText: impl || jest.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
}

describe("ChronoChat v3 features", () => {
  test("bookmarks: toggle via button and keyboard, filter, and export inclusion", async () => {
    const { ns, api, chrome } = await loadChronoChat({
      html: `
        <main>
          <div data-message-author-role="user"><div>hello there</div></div>
          <div data-message-author-role="assistant"><div>world reply</div></div>
        </main>
      `,
    });
    api.toggleSidebar(true);
    await flushAsync();

    const bmBtn = document.querySelector('.jtch-bm-btn[data-index="0"]');
    bmBtn.click();
    await flushAsync();

    expect(ns.features.isBookmarked(0)).toBe(true);
    expect(document.querySelector('li[data-message-index="0"]').classList.contains("bookmarked")).toBe(true);
    expect(chrome.storage.local.set).toHaveBeenCalledWith(
      expect.objectContaining({ "jtch_v3_bm_chat:test-chat": expect.objectContaining({ 0: expect.any(Object) }) }),
      expect.any(Function),
    );

    document.querySelector('[data-filter="bookmarked"]').dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(document.querySelectorAll("#message-list li[data-message-index]").length).toBe(1);

    document.querySelector('[data-filter="all"]').dispatchEvent(new MouseEvent("click", { bubbles: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j", bubbles: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j", bubbles: true }));
    expect(ns.state.ui.selectedMessageIndex).toBe(1);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
    await flushAsync();
    expect(ns.features.isBookmarked(1)).toBe(true);

    const payload = ns.features.buildExportPayload();
    expect(payload[0].bookmarked).toBe(true);
    expect(payload[1].bookmarked).toBe(true);

    const md = ns.features.generateMarkdown(payload);
    expect(md).toContain("★");

    const csv = ns.features.generateCSV(payload);
    expect(csv).toContain("0,user,true,");

    const json = JSON.parse(ns.features.generateJSON(payload));
    expect(json.conversation.bookmarkCount).toBe(2);
  });

  test("templates: built-ins load, add/use/delete work end to end", async () => {
    const { ns, chrome } = await loadChronoChat({
      html: `<main><div data-message-author-role="user"><div>hi</div></div></main>`,
    });

    expect(ns.state.templates.length).toBe(8);
    expect(ns.state.templates.some((t) => t.id === "tpl_elic_1")).toBe(true);

    ns.features.addTemplate("My Snippet", "Do the thing", "Custom");
    await flushAsync();
    expect(ns.state.templates.length).toBe(9);
    expect(chrome.storage.local.set).toHaveBeenCalledWith(
      expect.objectContaining({ jtch_v3_templates: expect.arrayContaining([expect.objectContaining({ name: "My Snippet" })]) }),
      expect.any(Function),
    );

    ns.features.switchTab("templates");
    ns.state.ui.templateSearch = "My Snippet";
    ns.features.renderTemplateList();
    const item = document.querySelector('#template-list li[data-tpl-id]');
    expect(item).not.toBeNull();

    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboardMock(writeText);
    const newTpl = ns.state.templates.find((t) => t.name === "My Snippet");
    await ns.features.useTemplate(newTpl.id);
    expect(writeText).toHaveBeenCalledWith("Do the thing");

    ns.features.deleteTemplate(newTpl.id);
    expect(ns.state.templates.length).toBe(8);
  });

  test("analytics: stats tab renders computed totals", async () => {
    const { ns, api } = await loadChronoChat({
      html: `
        <main>
          <div data-message-author-role="user"><div>How do I write a python function to sort a list quickly</div></div>
          <div data-message-author-role="assistant"><div>Here is one way to sort a list in python using the builtin sorted function which is quite fast</div></div>
        </main>
      `,
    });
    api.toggleSidebar(true);
    await flushAsync();

    ns.features.switchTab("stats");

    const panel = document.querySelector("#stats-content .jtch-stats-panel");
    expect(panel).not.toBeNull();
    expect(document.querySelectorAll(".jtch-stat-card").length).toBe(4);
    expect(ns.state.conversation.stats.totalMessages).toBe(2);
    expect(ns.state.conversation.stats.userMessages).toBe(1);
    expect(ns.state.conversation.stats.assistantMessages).toBe(1);
  });

  test("AI summary falls back to extractive summary when Chrome AI is unavailable", async () => {
    const { ns } = await loadChronoChat({
      html: `
        <main>
          <div data-message-author-role="user"><div>What is the capital of France</div></div>
          <div data-message-author-role="assistant"><div>The capital of France is Paris</div></div>
        </main>
      `,
    });

    expect(ns.ai.isAiApiAvailable()).toBe(false);

    document.getElementById("ai-summarize-btn").click();
    await flushAsync();
    await flushAsync();

    expect(document.getElementById("jtch-summary-panel").classList.contains("hidden")).toBe(false);
    expect(document.getElementById("jtch-summary-body").textContent).toContain("Q");
    expect(document.querySelector(".jtch-summary-source").textContent).toContain("Extractive");
  });

  test("focus mode dims non-selected messages and clears on toggle-off", async () => {
    const { ns, api } = await loadChronoChat({
      html: `
        <main>
          <div data-message-author-role="user"><div>first message here</div></div>
          <div data-message-author-role="assistant"><div>second message here</div></div>
        </main>
      `,
    });
    api.toggleSidebar(true);
    await flushAsync();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j", bubbles: true }));
    expect(ns.state.ui.selectedMessageIndex).toBe(0);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true }));
    expect(ns.state.ui.focusMode).toBe(true);
    expect(document.getElementById("jtch-focus-overlay").classList.contains("hidden")).toBe(false);

    const nodes = document.querySelectorAll("[data-message-author-role]");
    expect(nodes[0].classList.contains("jtch-focus-dimmed")).toBe(false);
    expect(nodes[1].classList.contains("jtch-focus-dimmed")).toBe(true);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true }));
    expect(ns.state.ui.focusMode).toBe(false);
    expect(nodes[1].classList.contains("jtch-focus-dimmed")).toBe(false);
  });

  test("shortcut help overlay toggles with ?", async () => {
    const { api } = await loadChronoChat({
      html: `<main><div data-message-author-role="user"><div>hi</div></div></main>`,
    });
    api.toggleSidebar(true);
    await flushAsync();

    const overlay = document.getElementById("jtch-shortcut-overlay");
    expect(overlay.classList.contains("hidden")).toBe(true);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "?", bubbles: true }));
    expect(overlay.classList.contains("hidden")).toBe(false);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "?", bubbles: true }));
    expect(overlay.classList.contains("hidden")).toBe(true);
  });

  test("tab switching updates active panel and persists the active tab", async () => {
    const { chrome } = await loadChronoChat({
      html: `<main><div data-message-author-role="user"><div>hi</div></div></main>`,
    });

    document.getElementById("tab-stats").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushAsync();

    expect(document.getElementById("panel-stats").classList.contains("active")).toBe(true);
    expect(document.getElementById("panel-messages").classList.contains("active")).toBe(false);
    expect(chrome.storage.local.set).toHaveBeenCalledWith(
      expect.objectContaining({ jtch_v3_prefs: expect.objectContaining({ activeTab: "stats" }) }),
      expect.any(Function),
    );
  });
});
