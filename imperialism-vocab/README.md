# Imperialism Vocabulary

A study app for the Imperialism unit: ten vocabulary terms with the class definitions, the unit facts from the teacher’s study guide, eleven activities, and a printable PDF study packet. Progress is saved on the device.

**Activities:** Flashcards, Match-Up, Study Sheet, Unit Review, Essay Builder, Timeline Order, Multiple Choice, Apply It, Type It, True or False, Unscramble, Cause and Effect, Look-Alikes, Fill the Gap, Unit Quiz, and a 30-question Practice Test. All content comes from the teacher's study guide.

It is plain HTML, CSS and JavaScript with no build step and no dependencies.

## Run locally

```sh
cd public && python3 -m http.server 8123   # then open http://localhost:8123
```

## Deploy to Cloudflare

```sh
npx wrangler deploy     # publishes ./public as the "imperialism-vocab" Worker with static assets
```

## Study packet

`public/printables/Imperialism-Study-Packet.pdf` is a 10-page printable packet (vocabulary, timeline, practice, answer key). It is built from `public/data.js`; rebuild after changing content:

```sh
python3 tools/make_packet.py     # needs python3, reportlab, and node
```

`public/printables/Imperialism-Review-Packet.pdf` is a 12-page double-sided review packet: six worksheets, each with its answer key on the back (print double-sided, flip on the long edge). Rebuild with `python3 tools/make_review_packet.py`.

## Edit the content

`public/data.js` holds `VOCAB` (term, definition, guide note, confusables, scenarios, true/false facts) and `UNIT` (guide sections, essay, quiz questions, timeline, cause/effect, sorts, fill-the-gap). Keep everything to what the study guide says.

## Files

| File | Purpose |
|------|---------|
| `public/data.js` | The vocabulary and practice content |
| `public/core.js` | Helpers, saved progress and mastery, header, router |
| `public/engine.js` | Question builders, answer renderers, sessions, results |
| `public/views.js` | Home, flashcards, match-up, study sheet, activity wiring |
| `public/styles.css` | Styles, dark theme, print layout |
| `public/printables/` | Study packet PDF |
| `tools/make_packet.py` | Builds the study packet PDF from `data.js` |
| `tools/make_review_packet.py` | Builds the double-sided review packet PDF |
