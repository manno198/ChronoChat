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
