# AURA: Automated Universal Response Assessment

Upload responses from AI agents and get each one scored on five dimensions, with a leaderboard per batch.
Scoring uses keyword and pattern heuristics written in Python (not ML models).

![Upload screen](UI_image1.png)
![Results screen](UI_image2.png)

**Stack:** Next.js (UI and API), a Node.js worker, Redis (queues), MongoDB (storage), Python (scoring).

## Run it

Needs Node 22.9+, Python 3, Redis and MongoDB. On macOS with Homebrew:

```bash
brew install redis
brew tap mongodb/brew
brew install mongodb-community
brew services start redis
brew services start mongodb-community
```

Then:

```bash
npm install
npm run dev      # terminal 1: web app on http://localhost:3000
npm run worker   # terminal 2: background worker
```

Without the worker, uploads stay queued. Settings are optional: see `.env.example`.

```bash
npm test         # scorer, parser and score-combining tests
```

## Input format

CSV or JSON. Required: `prompt`, `agent_id`, `response_text`. Optional: `context`, `reference`, `metadata`.
Try `tests/fixtures/sample.json`.

## Learn more

- [ARCHITECTURE.md](ARCHITECTURE.md): how a request flows through the system, and why
- [BUGS.md](BUGS.md): known limitations

## Credits

A team project by Priyansh Sharaf and [Aryan Pendke](https://github.com/AryanPendke).
