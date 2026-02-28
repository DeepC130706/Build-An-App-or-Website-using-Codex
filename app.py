from __future__ import annotations

from dataclasses import dataclass
from flask import Flask, jsonify, render_template, request
import re

app = Flask(__name__)


@dataclass
class UserProfile:
    tone: str
    structure: str
    emoji_level: str
    signature_patterns: list[str]
    pacing_hint: str


def detect_patterns(samples: str) -> list[str]:
    patterns: list[str] = []

    if re.search(r"\bI\b", samples):
        patterns.append("first_person_voice")
    if "\n" in samples and any(line.strip().startswith(("-", "•", "1.")) for line in samples.splitlines()):
        patterns.append("list_heavy")
    if re.search(r"\?$", samples.strip()):
        patterns.append("question_hook")
    if len(re.findall(r"[!]+", samples)) >= 2:
        patterns.append("high_energy")

    words = re.findall(r"\b\w+\b", samples.lower())
    if words:
        top = sorted(set(words), key=lambda w: words.count(w), reverse=True)[:5]
        patterns.append("keywords:" + ", ".join(top))

    return patterns or ["neutral_style"]


def build_profile(payload: dict) -> UserProfile:
    sample = payload.get("writingSample", "")
    return UserProfile(
        tone=payload.get("tone") or "conversational",
        structure=payload.get("structure") or "hook-story-lesson-cta",
        emoji_level=payload.get("emojiLevel") or "light",
        signature_patterns=detect_patterns(sample),
        pacing_hint=payload.get("pace") or "step_by_step",
    )


def emoji_pack(level: str) -> str:
    return {
        "none": "",
        "light": "✨",
        "medium": "✨🚀",
        "high": "✨🚀🔥",
    }.get(level, "✨")


def craft_post(profile: UserProfile, topic: str, audience: str, goal: str) -> str:
    emoji = emoji_pack(profile.emoji_level)
    hook = f"{emoji} What changed for me about {topic}?".strip()

    pace_line = {
        "step_by_step": "Let me break this down in a simple sequence.",
        "fast": "Here is the sharp version, fast and actionable.",
        "reflective": "I want to slow this down and reflect for a moment.",
    }.get(profile.pacing_hint, "Let me break this down in a simple sequence.")

    structure_blurb = {
        "hook-story-lesson-cta": "A quick story, a lesson, then one practical next step:",
        "problem-solution": "The core problem and the practical solution:",
        "insight-list": "Three insights worth applying this week:",
    }.get(profile.structure, "A quick story, a lesson, then one practical next step:")

    pattern_line = " | ".join(profile.signature_patterns)

    return (
        f"{hook}\n\n"
        f"For {audience}, the goal is clear: {goal}.\n"
        f"{pace_line}\n"
        f"{structure_blurb}\n\n"
        f"1) Start with your real context, not generic advice.\n"
        f"2) Show one decision you made and why it mattered.\n"
        f"3) End with a prompt your audience can answer today.\n\n"
        f"My writing fingerprint to keep this human: {pattern_line}.\n\n"
        f"If this resonates, share your version of this process in the comments."
    )


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/generate")
def generate_post():
    payload = request.get_json(force=True)
    profile = build_profile(payload)

    post = craft_post(
        profile=profile,
        topic=payload.get("topic", "your craft"),
        audience=payload.get("audience", "your network"),
        goal=payload.get("goal", "inspire action"),
    )

    return jsonify(
        {
            "post": post,
            "profile": {
                "tone": profile.tone,
                "structure": profile.structure,
                "emojiLevel": profile.emoji_level,
                "patterns": profile.signature_patterns,
                "pace": profile.pacing_hint,
            },
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
