import { loadChronoChat, flushAsync } from "./helpers/runtime.js";

function setClipboardMock(overrides) {
  Object.defineProperty(window.navigator, "clipboard", {
    value: {
      writeText: jest.fn().mockResolvedValue(undefined),
      write: jest.fn().mockResolvedValue(undefined),
      ...overrides,
    },
    configurable: true,
  });
}

describe("ChronoChat v4 features", () => {
  test("collections: create, assign by drag-equivalent call, and filter", async () => {
    const { ns, api } = await loadChronoChat({
      html: `
        <main>
          <div data-message-author-role="user"><div>first important question</div></div>
          <div data-message-author-role="assistant"><div>second helpful answer here</div></div>
        </main>
      `,
    });
    api.toggleSidebar(true);
    await flushAsync();

    document.querySelector('.jtch-bm-btn[data-index="0"]').click();
    document.querySelector('.jtch-bm-btn[data-index="1"]').click();
    await flushAsync();

    document.querySelector('[data-filter="bookmarked"]').dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(document.querySelectorAll("#message-list li[data-message-index]").length).toBe(2);
    expect(document.getElementById("collections-row").classList.contains("hidden")).toBe(false);
    expect(document.getElementById("add-collection-btn")).not.toBeNull();

    const collection = ns.features.addCollection("Work");
    expect(ns.state.collections.length).toBe(1);
    expect(document.querySelector('[data-collection-id]').textContent).toContain("Work");

    ns.features.assignBookmarkToCollection(0, collection.id);
    ns.features.setActiveCollection(collection.id);

    expect(document.querySelectorAll("#message-list li[data-message-index]").length).toBe(1);
    expect(document.querySelector("#message-list li[data-message-index]").dataset.messageIndex).toBe("0");

    ns.features.deleteCollection(collection.id);
    expect(ns.state.collections.length).toBe(0);
    expect(ns.state.ui.activeCollectionId).toBeNull();
  });

  test("timeline and heatmap render in the stats tab and timeline segments are clickable", async () => {
    const { ns, api } = await loadChronoChat({
      html: `
        <main>
          <div data-message-author-role="user"><div>a short question about python</div></div>
          <div data-message-author-role="assistant"><div>a much longer explanation about python generators and how they work under the hood with yield</div></div>
          <div data-message-author-role="user"><div>thanks that helps a lot</div></div>
        </main>
      `,
    });
    api.toggleSidebar(true);
    await flushAsync();

    ns.features.switchTab("stats");

    expect(document.querySelectorAll(".jtch-timeline-seg").length).toBe(3);
    expect(document.querySelectorAll(".jtch-heatmap-bar").length).toBe(24);

    document.querySelector('.jtch-timeline-seg[data-message-index="1"]').click();

    expect(document.getElementById("panel-messages").classList.contains("active")).toBe(true);
    expect(ns.state.ui.selectedMessageIndex).toBe(1);
  });

  test("multi-conversation index tracks visited chats and cross-conv search filters them", async () => {
    const { ns, api } = await loadChronoChat({
      pathname: "/c/chat-alpha",
      html: `
        <main>
          <div data-message-author-role="user"><div>how do I bake sourdough bread</div></div>
          <div data-message-author-role="assistant"><div>start with a active starter and hydrate the flour well</div></div>
        </main>
      `,
    });
    api.toggleSidebar(true);
    await flushAsync();

    window.history.replaceState({}, "", "/c/chat-beta");
    document.querySelector("main").innerHTML = `
      <div data-message-author-role="user"><div>what is the best way to learn javascript</div></div>
      <div data-message-author-role="assistant"><div>practice building small projects consistently every week</div></div>
    `;
    api.handleRouteChange();
    await flushAsync();
    await flushAsync();

    const index = await ns.storage.loadConversationIndex();
    expect(Object.keys(index).length).toBe(2);
    expect(index["chat:chat-alpha"].messageCount).toBe(2);

    document.getElementById("cross-conv-toggle").click();
    await flushAsync();
    expect(document.querySelectorAll(".jtch-conv-result").length).toBe(2);

    const search = document.getElementById("message-search");
    search.value = "sourdough";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await flushAsync();
    expect(document.querySelectorAll(".jtch-conv-result").length).toBe(1);

    expect(ns.utils.conversationIdToPath("chat:chat-alpha")).toBe("/c/chat-alpha");
    expect(ns.utils.conversationIdToPath("chat:root")).toBe("/");
  });

  test("page progress bar reflects chat container scroll position", async () => {
    const { api } = await loadChronoChat({
      html: `<main><div data-message-author-role="user"><div>hello there my friend</div></div></main>`,
    });
    api.toggleSidebar(true);
    await flushAsync();

    const container = document.querySelector("main");
    Object.defineProperty(container, "scrollHeight", { value: 1000, configurable: true });
    Object.defineProperty(container, "clientHeight", { value: 500, configurable: true });
    Object.defineProperty(container, "scrollTop", { value: 250, configurable: true, writable: true });

    container.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(document.getElementById("jtch-page-progress-fill").style.width).toBe("50%");
  });

  test("copy button falls back to plain-text clipboard when ClipboardItem is unavailable", async () => {
    const { api } = await loadChronoChat({
      html: `<main><div data-message-author-role="user"><div>copy this exact message please</div></div></main>`,
    });
    api.toggleSidebar(true);
    await flushAsync();

    setClipboardMock();
    delete window.ClipboardItem;

    document.querySelector('.jtch-item-btn[data-action="copy"][data-index="0"]').click();
    await flushAsync();

    expect(window.navigator.clipboard.writeText).toHaveBeenCalledWith("copy this exact message please");
  });

  test("copy button uses rich-text clipboard write when ClipboardItem is available", async () => {
    const { api } = await loadChronoChat({
      html: `<main><div data-message-author-role="user"><div>copy this exact message please</div></div></main>`,
    });
    api.toggleSidebar(true);
    await flushAsync();

    const writeMock = jest.fn().mockResolvedValue(undefined);
    setClipboardMock({ write: writeMock });
    window.ClipboardItem = class {
      constructor(data) {
        this.data = data;
      }
    };

    document.querySelector('.jtch-item-btn[data-action="copy"][data-index="0"]').click();
    await flushAsync();

    expect(writeMock).toHaveBeenCalledTimes(1);
    const [item] = writeMock.mock.calls[0][0];
    expect(item.data["text/plain"]).toBeInstanceOf(Blob);
    expect(item.data["text/html"]).toBeInstanceOf(Blob);

    delete window.ClipboardItem;
  });

  test("auto-open pref opens the sidebar automatically on route change", async () => {
    const { ns, api } = await loadChronoChat({
      pathname: "/c/chat-one",
      html: `<main><div data-message-author-role="user"><div>an auto open test message</div></div></main>`,
      storageSeed: {
        jtch_v3_prefs: { compact: false, previewLen: 120, autoOpen: true },
      },
    });

    expect(ns.state.ui.sidebarVisible).toBe(false);

    window.history.replaceState({}, "", "/c/chat-two");
    api.handleRouteChange();
    await flushAsync();

    expect(ns.state.ui.sidebarVisible).toBe(true);
  });
});
