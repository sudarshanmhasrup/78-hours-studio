# 78 Hours Studio

A small web app that makes song-of-the-day Instagram stories and a weekly post for The 78 Hours.
Pick a photo, paste a YouTube Music link, choose one of 16 layouts and a colour, then share or
save the image. It runs fully in the browser and can be installed on a phone as an app.

## Use it

Open https://sudarshanmhasrup.github.io/78-hours-studio/ on the phone, then use the browser menu's
"Add to Home screen" (or "Install app").

1. In YouTube Music, tap **Share** on a song and pick **78 Studio**. The cover, song and artist fill in.
   (Or tap **Song** in the app and **Paste song link**.)
2. Tap **Photo** and pick your photo.
3. Tap a layout thumbnail and a colour dot.
4. Tap **Share** to send it to Instagram, or the download button to save it.

The frame button at the top shows what Instagram covers. **Weekly post** at the top switches to
the weekly post, made from the last 7 songs you shared or saved.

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
