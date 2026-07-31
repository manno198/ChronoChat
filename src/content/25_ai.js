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
