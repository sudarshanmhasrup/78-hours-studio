# 78 Hours Studio

A small web app that makes song-of-the-day Instagram stories and a weekly post for The 78 Hours.
Pick a photo, paste a YouTube Music link, choose one of 16 layouts and a colour, then share or
save the image. It runs fully in the browser and can be installed on a phone as an app.

## Use it

Open https://sudarshanmhasrup.github.io/78-hours-studio/ on the phone, then use the browser menu's
"Add to Home screen" (or "Install app").

1. Paste a YouTube or YouTube Music song link and tap **Get**. The cover, song and artist fill in.
2. Pick your photo.
3. Choose a layout and a colour. Keep "Show Instagram safe area" on to see what Instagram covers.
4. Tap **Share** to send the image straight to Instagram, or **Save image**.

Every story you share or save is added to the **Weekly post** list (last 7 songs). Tap
**Start a new week** to clear it.

## How it works

- `index.html`: the page and controls.
- `app.js`: photo tinting, cover fetching, the 16 layouts, the weekly post, and export.
- `layouts.css`: styles for the 1080x1920 story and the 1080x1350 weekly post.
- `vendor/html-to-image.js`: turns the layout into a PNG ([html-to-image](https://github.com/bubkoo/html-to-image) 1.11.11).
- `fonts/`: local copies of the Google Fonts used, so exports and offline use work.
- `sw.js`, `manifest.webmanifest`, `icons/`: make it installable and usable offline.

Stories keep all text out of the top 250px and bottom 340px, which Instagram covers with its own
buttons.

No build step. To change it, edit the files and push to `main`; GitHub Pages serves the repo
root. Bump `VERSION` in `sw.js` after changing files, so phones pick up the new version.
