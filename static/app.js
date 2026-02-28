const form = document.getElementById("studio-form");
const resultEl = document.getElementById("result");
const profileEl = document.getElementById("profile");

function detectPatterns(sample) {
  const patterns = [];

  if (/\bI\b/.test(sample)) patterns.push("first_person_voice");
  if (sample.includes("\n") && sample.split("\n").some((line) => /^(\-|•|1\.)/.test(line.trim()))) {
    patterns.push("list_heavy");
  }
  if (/\?$/.test(sample.trim())) patterns.push("question_hook");
  if ((sample.match(/[!]+/g) || []).length >= 2) patterns.push("high_energy");

  const words = (sample.toLowerCase().match(/\b\w+\b/g) || []);
  if (words.length) {
    const counts = new Map();
    for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
    const topWords = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
    patterns.push(`keywords:${topWords.join(", ")}`);
  }

  return patterns.length ? patterns : ["neutral_style"];
}

function emojiPack(level) {
  if (level === "none") return "";
  if (level === "medium") return "✨🚀";
  if (level === "high") return "✨🚀🔥";
  return "✨";
}

function craftPost(payload) {
  const topic = payload.topic || "your craft";
  const audience = payload.audience || "your network";
  const goal = payload.goal || "inspire action";
  const structure = payload.structure || "hook-story-lesson-cta";
  const pace = payload.pace || "step_by_step";
  const emojiLevel = payload.emojiLevel || "light";
  const patterns = detectPatterns(payload.writingSample || "");

  const hook = `${emojiPack(emojiLevel)} What changed for me about ${topic}?`.trim();
  const paceLine = {
    step_by_step: "Let me break this down in a simple sequence.",
    fast: "Here is the sharp version, fast and actionable.",
    reflective: "I want to slow this down and reflect for a moment.",
  }[pace] || "Let me break this down in a simple sequence.";

  const structureBlurb = {
    "hook-story-lesson-cta": "A quick story, a lesson, then one practical next step:",
    "problem-solution": "The core problem and the practical solution:",
    "insight-list": "Three insights worth applying this week:",
  }[structure] || "A quick story, a lesson, then one practical next step:";

  const post = [
    hook,
    "",
    `For ${audience}, the goal is clear: ${goal}.`,
    paceLine,
    structureBlurb,
    "",
    "1) Start with your real context, not generic advice.",
    "2) Show one decision you made and why it mattered.",
    "3) End with a prompt your audience can answer today.",
    "",
    `My writing fingerprint to keep this human: ${patterns.join(" | ")}.`,
    "",
    "If this resonates, share your version of this process in the comments.",
  ].join("\n");

  return {
    post,
    profile: {
      tone: payload.tone || "conversational",
      structure,
      emojiLevel,
      patterns,
      pace,
    },
  };
}

async function generateWithApi(payload) {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("API request failed");
  }

  return response.json();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  resultEl.textContent = "Generating...";

  try {
    const data = await generateWithApi(payload);
    resultEl.textContent = data.post;
    profileEl.textContent = JSON.stringify(data.profile, null, 2);
  } catch {
    const fallback = craftPost(payload);
    resultEl.textContent = `${fallback.post}\n\n(Generated locally in preview mode)`;
    profileEl.textContent = JSON.stringify(fallback.profile, null, 2);
  }
});
