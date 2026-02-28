# LinkedIn Creative Voice Studio

A lightweight app that creates LinkedIn posts based on the user's own writing style.

## Why preview previously showed "Not Found"
Many preview environments only serve a root `index.html`. The previous version only had `templates/index.html` for Flask rendering, so static previews could return 404.

This version includes a root-level `index.html` and a client-side fallback mode.

## Features
- Collects topic, audience, and goal for each post.
- Learns style markers from a writing sample (e.g., list-heavy, first-person voice, recurring keywords).
- Supports pace preference (`step-by-step`, `fast`, `reflective`) so output fits the user's processing style.
- Works in **two modes**:
  - **Flask mode**: uses `/api/generate` for server generation.
  - **Preview/static mode**: if API is unavailable, generates locally in the browser.

## Run locally (Flask mode)
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Then open `http://localhost:5000`.

## Run as static preview
Open root `index.html` in a static server/preview and it will still generate posts via the local fallback logic.
