# Agent Instructions

Rules for any AI agent working on 78 Hours Studio. Read this before changing anything. It changes
when the way the app is built or deployed changes.

- Plain HTML, CSS and JavaScript. No build step and no framework. Keep it that way.
- Every story layout must keep text out of Instagram's covered areas: top 250px, bottom 340px of
  the 1080x1920 story.
- The look must stay dark and cinematic (The 78 Hours style): one strong light, big minimal text.
- Never add text the user did not write, beyond labels like the song, artist, album, date and place.
- After changing any file, bump `VERSION` in `sw.js` and the `?v=` number on the script and stylesheet links in `index.html` (so the page and its scripts always load as a matched pair).
- Test exports locally with `test/test.html` (ignored by git), served over http, not `file://`.
- Deploy: push to `main`. GitHub Pages serves the repo root.
