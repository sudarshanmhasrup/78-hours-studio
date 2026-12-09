# Liner Notes

A small web app (Liner Notes, by The 78 Hours) that makes song-of-the-day Instagram stories and a weekend carousel.
Pick a photo, paste a YouTube Music link, choose one of 16 layouts and a colour, then share or
save the image. It runs fully in the browser and can be installed on a phone as an app.

## Use it

Open https://sudarshanmhasrup.github.io/78-hours-studio/ on the phone, then use the browser menu's
"Add to Home screen" (or "Install app").

1. In YouTube Music, tap **Share** on a song and pick **Liner Notes**. The cover, song and artist fill in.
   (Or tap **Song** in the app and **Paste song link**.)
2. Tap **Photo** and pick your photo.
3. Tap a layout thumbnail and a colour dot.
4. Tap **Share** to send it to Instagram, or the download button to save it.

The frame button at the top shows what Instagram covers. **Weekly post** at the top switches to
the weekly post, made from the last 7 songs you shared or saved.


## Plan a week

1. Tap **Plan week**. Your playlist shows up, newest unposted songs first. Tap **Pick next 7** or
   tick songs yourself, and set the date of day 1.
2. Tap **Style each day**. For each day pick a photo, a layout and a colour, then **Next day**.
3. After the last day, tap **Download week**. You get `week-N-content.zip` with
   `day-wise-stories/` (one story per song) and `weekend-post/` (a carousel: `01-main.png`, a fan of the week's covers over day 1's photo, then one 4:5 slide per
   song, cut from that song's story so it keeps the same look).

The playlist is read every morning by a GitHub Action (`.github/workflows/playlist.yml`) into
`data/playlist.json`, because the phone's browser can't read YouTube directly. Run the action
by hand on GitHub to pick up new songs at once. With the GitHub key saved, opening **Plan week**
runs it automatically, and new songs appear in the list about a minute later.

Each finished week is logged in `data/songs.json` (which songs, which dates), so posted songs
move to "Already posted". Writing the log from the phone needs a fine-grained GitHub token with
access to only this repo, with **Contents** and **Actions** set to **Read and write**; paste it under **GitHub sync** in the
planner. It's stored only on that phone. Without it, the log stays on the phone.

## How it works

- `index.html`: the page and controls.
- `app.js`: photo tinting, cover fetching, the 16 layouts, the weekly post, and export.
- `planner.js`: the week planner (playlist, per-day styling, zip, song log).
- `scripts/fetch-playlist.mjs`: reads the playlist for the GitHub Action.
- `vendor/jszip.min.js`: builds the week zip ([JSZip](https://stuk.github.io/jszip/) 3.10.1).
- `layouts.css`: styles for the 1080x1920 story and the 1080x1350 weekly post.
- `vendor/html-to-image.js`: turns the layout into a PNG ([html-to-image](https://github.com/bubkoo/html-to-image) 1.11.11).
- `fonts/`: local copies of the Google Fonts used, so exports and offline use work.
- `sw.js`, `manifest.webmanifest`, `icons/`: make it installable and usable offline. The icon is
  drawn by `icons/icon-source.html` (render it at 512x512 with headless Chrome).

Stories keep all text out of the top 250px and bottom 340px, which Instagram covers with its own
buttons.

No build step. To change it, edit the files and push to `main`; GitHub Pages serves the repo
root. Bump `VERSION` in `sw.js` after changing files, so phones pick up the new version.
