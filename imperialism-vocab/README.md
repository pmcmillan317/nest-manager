# Imperialism Vocabulary

A study app for the Imperialism vocabulary list: ten terms, nine activities, progress saved on the device.

**Activities:** Flashcards, Match-Up, Multiple Choice, Apply It (situations), Type It, True or False, Unscramble, Practice Test, and a printable Study Sheet.

It is plain HTML, CSS and JavaScript with no build step and no dependencies.

## Run locally

```sh
cd public && python3 -m http.server 8123   # then open http://localhost:8123
```

## Deploy to Cloudflare

```sh
npx wrangler deploy     # publishes ./public as the "imperialism-vocab" Worker with static assets
```

## Edit the vocabulary

All terms live in `public/data.js`. Each term has a definition, example, memory tip, a "don't mix it up" note,
two practice situations, two true/false facts, and a `confusable` list. The confusable list controls which terms
appear together as answer choices. Add or change entries there and every activity picks them up.

## Files

| File | Purpose |
|------|---------|
| `public/data.js` | The vocabulary and practice content |
| `public/core.js` | Helpers, saved progress and mastery, header, router |
| `public/engine.js` | Question builders, answer renderers, sessions, results |
| `public/views.js` | Home, flashcards, match-up, study sheet, activity wiring |
| `public/styles.css` | Styles, dark theme, print layout |
