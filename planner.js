/* Week planner: pick songs from the playlist, style each day, download one zip for the week,
   and log the songs in data/songs.json on GitHub. */
(function () {
  "use strict";
  var REPO = "sudarshanmhasrup/78-hours-studio";
  var RAW = "https://raw.githubusercontent.com/" + REPO + "/main/";
  var API = "https://api.github.com/repos/" + REPO + "/contents/data/songs.json";
  var A, S, $ = function (id) { return document.getElementById(id); };
  var P = { songs: [], log: { weeks: [] }, sha: null, picked: [], items: [], idx: 0, active: false };

  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function token() { try { return localStorage.getItem("s78.token") || ""; } catch (e) { return ""; } }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(s) { return decodeURIComponent(escape(atob(s.replace(/\s/g, "")))); }
  function slug(s) { return String(s || "song").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  /* ---------- data ---------- */
  function getJSON(path) {
    return fetch(RAW + path + "?t=" + Date.now()).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return fetch(path + "?t=" + Date.now()).then(function (r) { return r.json(); }); });
  }
  function loadLog() {
    var t = token();
    if (t) {
      return fetch(API + "?t=" + Date.now(), { headers: { Authorization: "Bearer " + t, Accept: "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status === 401 ? "bad-token" : "github " + r.status); return r.json(); })
        .then(function (j) { P.sha = j.sha; P.log = JSON.parse(unb64(j.content)); })
        .catch(function (e) { A.status(e.message === "bad-token" ? "GitHub key isn't working. Add it again." : "Couldn't reach GitHub. Showing the last saved log."); return fallbackLog(); });
    }
    return getJSON("data/songs.json").then(function (j) { P.log = j; }).catch(fallbackLog);
  }
  function fallbackLog() { try { P.log = JSON.parse(localStorage.getItem("s78.log")) || P.log; } catch (e) { } }
  function saveLog() {
    try { localStorage.setItem("s78.log", JSON.stringify(P.log)); } catch (e) { }
    var t = token();
    if (!t) return Promise.resolve("local");
    var body = { message: "Log week " + P.log.weeks[P.log.weeks.length - 1].week, content: b64(JSON.stringify(P.log, null, 2) + "\n") };
    if (P.sha) body.sha = P.sha;
    return fetch(API, { method: "PUT", headers: { Authorization: "Bearer " + t, Accept: "application/vnd.github+json" }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error("github " + r.status); return r.json(); })
      .then(function (j) { P.sha = j.content.sha; return "github"; });
  }
  function postedMap() {
    var m = {};
    (P.log.weeks || []).forEach(function (w) { (w.days || []).forEach(function (d) { m[d.videoId] = { week: w.week, date: d.date }; }); });
    return m;
  }

  /* ---------- manual songs (not in the playlist) ---------- */
  function ytId(u) {
    var m = String(u || "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(String(u || "").trim()) ? u.trim() : "");
  }
  function isYt(id) { return /^[A-Za-z0-9_-]{11}$/.test(id) && id.indexOf("m-") !== 0; }
  function loadManual() { try { return JSON.parse(localStorage.getItem("s78.manual")) || []; } catch (e) { return []; } }
  function saveManual(list) { try { localStorage.setItem("s78.manual", JSON.stringify(list)); } catch (e) { } }
  // P.songs = playlist songs + manual songs the playlist doesn't already have.
  function setSongs(list) {
    var have = {}; list.forEach(function (s) { have[s.videoId] = 1; });
    P.songs = list.concat(loadManual().filter(function (s) { return !have[s.videoId]; }));
  }
  function addManual() {
    var q = $("mTitle").value.trim(), btn = $("mAdd");
    if (!q) { A.status("Paste a song link or type a name."); return; }
    var url = (/https?:\/\/\S+/.exec(q) || [""])[0], vid = ytId(url || q);
    btn.disabled = true; A.status("Getting the song...");
    var look;
    if (vid) { // same as the single-song screen: title and artist from YouTube, cover from its thumbnail
      look = fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + vid))
        .then(function (r) { return r.json(); })
        .then(function (j) { return { videoId: vid, title: j.title || "", artist: (j.author_name || "").replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "") }; })
        .catch(function () { return { videoId: vid, title: "", artist: "" }; });
    } else {
      look = fetch("https://itunes.apple.com/search?media=music&entity=song&limit=1&term=" + encodeURIComponent(q))
        .then(function (r) { return r.json(); })
        .then(function (j) { return j.results && j.results[0] ? j.results[0] : null; })
        .catch(function () { return null; })
        .then(function (r) {
          var s = { videoId: "m-" + Date.now().toString(36), title: r ? r.trackName : q, artist: r ? r.artistName : "" };
          if (r && r.artworkUrl100) s.cover = r.artworkUrl100.replace("100x100", "1000x1000");
          return s;
        });
    }
    look.then(function (s) {
      var id = s.videoId, known = P.songs.filter(function (x) { return x.videoId === id; })[0];
      if (known) s = known; // already in the playlist or added before: just tick it
      else {
        s.manual = true; if (!s.title) s.title = "Song";
        var list = loadManual().filter(function (x) { return x.videoId !== id; }); list.push(s); saveManual(list);
        P.songs.push(s);
      }
      if (P.picked.indexOf(id) < 0) P.picked.push(id);
      $("mTitle").value = ""; drawList();
      A.status("Added " + s.title + (s.artist ? " · " + s.artist : "") + ".");
    }).then(function () { btn.disabled = false; }, function () { btn.disabled = false; });
  }

  /* ---------- step 1: pick songs ---------- */
  function openPlanner() {
    $("planner").hidden = false; document.body.classList.add("noscroll");
    $("plList").innerHTML = '<p class="hint">Loading your playlist...</p>';
    var d = addDays(new Date(), 1); $("plStart").valueAsDate = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    $("plKey").textContent = token() ? "GitHub sync on" : "GitHub sync off";
    Promise.all([getJSON("data/playlist.json").then(function (j) { setSongs(j.songs || []); }).catch(function () { setSongs([]); }), loadLog()])
      .then(drawList).then(refreshPlaylist);
  }
  // Ask GitHub to read the playlist now, then watch for new songs for up to 2 minutes.
  var refreshTimer;
  function refreshPlaylist() {
    var t = token(); if (!t) return;
    var h = { Authorization: "Bearer " + t, Accept: "application/vnd.github+json" };
    fetch("https://api.github.com/repos/" + REPO + "/actions/workflows/playlist.yml/dispatches", { method: "POST", headers: h, body: JSON.stringify({ ref: "main" }) })
      .then(function (r) {
        if (!r.ok) { A.status("Couldn't refresh the playlist. The GitHub key needs Actions: Read and write."); return; }
        $("plSync").textContent = "Checking the playlist for new songs...";
        var before = P.songs.filter(function (s) { return !s.manual; }).map(function (s) { return s.videoId; }).join(), tries = 0;
        clearInterval(refreshTimer);
        refreshTimer = setInterval(function () {
          if (++tries > 12 || $("planner").hidden) { clearInterval(refreshTimer); $("plSync").textContent = ""; return; }
          fetch("https://api.github.com/repos/" + REPO + "/contents/data/playlist.json?t=" + Date.now(), { headers: h })
            .then(function (r) { return r.json(); })
            .then(function (j) {
              var songs = JSON.parse(unb64(j.content)).songs || [];
              if (songs.map(function (s) { return s.videoId; }).join() !== before) {
                setSongs(songs); drawList(); clearInterval(refreshTimer);
                $("plSync").textContent = "Playlist updated."; setTimeout(function () { $("plSync").textContent = ""; }, 3000);
              }
            }).catch(function () { });
        }, 10000);
      }).catch(function () { });
  }
  // Re-read the playlist file now. With a GitHub key it also asks GitHub to re-read YouTube first.
  function refreshNow() {
    var btn = $("plRefresh"); btn.disabled = true; $("plSync").textContent = "Refreshing...";
    getJSON("data/playlist.json").then(function (j) {
      var n = P.songs.length; setSongs(j.songs || []); drawList();
      $("plSync").textContent = P.songs.length === n ? "Up to date." : "Playlist updated.";
      setTimeout(function () { $("plSync").textContent = ""; }, 3000);
    }).catch(function () { $("plSync").textContent = "Couldn't refresh. Check your connection."; })
      .then(function () { btn.disabled = false; refreshPlaylist(); });
  }
  function closePlanner() { $("planner").hidden = true; document.body.classList.remove("noscroll"); }
  function nextWeek() { return (P.log.weeks || []).length + 1; }
  function drawList() {
    var posted = postedMap();
    $("plTitle").textContent = "Plan your songs";
    if (!P.songs.length) { $("plList").innerHTML = '<p class="hint">No songs yet. Add one above, or wait for the playlist to sync.</p>'; countPicked(); return; }
    var byId = {}; P.songs.forEach(function (s) { byId[s.videoId] = s; });
    var mine = P.picked.map(function (id) { return byId[id]; }).filter(Boolean);
    var fresh = P.songs.filter(function (s) { return !posted[s.videoId] && P.picked.indexOf(s.videoId) < 0; });
    var done = P.songs.filter(function (s) { return posted[s.videoId] && P.picked.indexOf(s.videoId) < 0; });
    function row(s) {
      var p = posted[s.videoId], on = P.picked.indexOf(s.videoId) > -1;
      return '<label class="song' + (p ? " old" : "") + '"><input type="checkbox" data-id="' + s.videoId + '"' + (on ? " checked" : "") + '>' +
        (s.cover ? '<img src="' + esc(s.cover.replace("1000x1000", "200x200")) + '" alt="" loading="lazy">' : isYt(s.videoId) ? '<img src="https://i.ytimg.com/vi/' + s.videoId + '/default.jpg" alt="" loading="lazy">' : '<img alt="" style="visibility:hidden">') +
        '<span><b>' + esc(s.title) + "</b><small>" + esc(s.artist) + (s.manual ? " · added by you" : "") + (p ? " · posted week " + p.week : "") + "</small></span></label>";
    }
    $("plList").innerHTML =
      (mine.length ? '<h3>Your songs (' + mine.length + ")</h3>" + mine.map(row).join("") : '<p class="hint">Add songs above with the + button, or tick songs from your playlist below. Any number works.</p>') +
      (fresh.length ? '<h3>From your playlist (' + fresh.length + ")</h3>" + fresh.map(row).join("") : "") +
      (done.length ? '<h3>Already posted</h3>' + done.map(row).join("") : "");
    countPicked();
  }
  function countPicked() {
    var n = P.picked.length, posted = postedMap();
    var avail = P.songs.filter(function (s) { return !posted[s.videoId]; }).length;
    $("plCount").textContent = n ? n + (n === 1 ? " song" : " songs") : "Pick songs";
    $("plNext").textContent = n > 1 ? "Style " + n + " days" : "Style each day";
    $("plNext").disabled = !n;
    $("plAuto").textContent = n && n >= avail ? "Clear" : "Select all";
  }

  /* ---------- step 2: style each day ---------- */
  function coverFor(id) {
    var ms = P.songs.filter(function (s) { return s.videoId === id && s.cover; })[0];
    if (ms) return A.loadImg(ms.cover).catch(function () { return null; });
    if (!isYt(id)) return Promise.resolve(null);
    return A.loadImg("https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg")
      .then(function (i) { if (i.naturalWidth < 200) throw 0; return i; })
      .catch(function () { return A.loadImg("https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"); })
      .catch(function () { return null; });
  }
  function startStyling() {
    var adding = P.active, old = {};
    if (adding) P.items.forEach(function (it) { old[it.videoId] = it; });
    var start = adding && P.items[0] ? P.items[0].date : ($("plStart").valueAsDate || addDays(new Date(), 1));
    if (!adding) start = new Date(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
    var byId = {}; P.songs.forEach(function (s) { byId[s.videoId] = s; });
    var firstNew = -1;
    P.items = P.picked.map(function (id, i) {
      var s = byId[id], it = old[id];
      if (it) { it.date = addDays(start, i); return it; }
      if (firstNew < 0) firstNew = i;
      return { videoId: id, title: s.title, artist: s.artist, date: addDays(start, i), layout: S.layout, color: S.color, photoImg: null, coverImg: null };
    });
    if (!adding) P.week = nextWeek();
    P.active = true; P.idx = 0;
    closePlanner(); document.body.classList.add("plan");
    A.status("Loading covers...");
    Promise.all(P.items.map(function (it) { return it.coverImg || coverFor(it.videoId).then(function (i) { it.coverImg = i; }); }))
      .then(function () { var at = adding && firstNew > -1 ? firstNew : 0; load(at); A.status("Day " + (at + 1) + ": pick a photo, layout and colour."); });
  }
  // From the styling screen: go back to the song list to add more days. Days already styled are kept.
  function addDay() {
    keep(); $("planner").hidden = false; document.body.classList.add("noscroll"); drawList();
  }
  function keep() {
    var it = P.items[P.idx]; if (!it) return;
    it.photoImg = S.photoImg; it.layout = S.layout; it.color = S.color; it.label = S.label;
  }
  function load(i) {
    P.idx = i; var it = P.items[i];
    S.mode = "story"; S.weekList = null;
    S.title = it.title; S.artist = it.artist; S.album = ""; S.place = ""; S.date = it.date;
    S.photoImg = it.photoImg; S.coverImg = it.coverImg; S.layout = it.layout; S.color = it.color;
    A.processPhoto(); A.processCover(); A.render();
    $("planDay").textContent = "Day " + (i + 1) + " of " + P.items.length;
    $("planSong").textContent = it.title + " · " + A.fmtDate(it.date);
    $("planPrev").disabled = i === 0;
    $("planNext").textContent = i === P.items.length - 1 ? "Done" : "Next day";
    $("photoBtn").classList.toggle("done", !!S.photoImg);
  }
  function go(d) {
    keep();
    var n = P.idx + d;
    if (n >= P.items.length) { review(); return; }
    if (n >= 0) load(n);
  }
  function review() {
    var missing = P.items.filter(function (it) { return !it.photoImg; }).length;
    $("mkInfo").textContent = P.items.length + " stories + a weekend carousel of " + (P.items.length + 1) + " slides" + (missing ? ". " + missing + " day" + (missing > 1 ? "s have" : " has") + " no photo yet (a dark background is used)." : ".");
    $("mkSheet").classList.add("open"); $("scrim").hidden = false;
  }
  function exitPlan() {
    if (!confirmExit()) return;
    P.active = false; document.body.classList.remove("plan");
    S.weekList = null; S.mode = "story"; A.render(); A.updateBar();
  }
  function confirmExit() {
    // in-page confirm: a second tap within 3 seconds
    var b = $("planExit");
    if (b.dataset.armed) { delete b.dataset.armed; b.textContent = "Exit"; return true; }
    b.dataset.armed = "1"; b.textContent = "Tap again to exit";
    setTimeout(function () { delete b.dataset.armed; b.textContent = "Exit"; }, 3000);
    return false;
  }

  /* ---------- step 3: make the week ---------- */
  function thumb(img) {
    var c = A.canvas(400, 400), x = c.getContext("2d");
    if (img) { var s = Math.min(img.naturalWidth, img.naturalHeight); x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 400, 400); }
    else { x.fillStyle = "#222"; x.fillRect(0, 0, 400, 400); }
    return c.toDataURL("image/jpeg", .85);
  }
  // A 4:5 feed slide (1080x1350) cut from the story: the story keeps its content between y 250 and 1580.
  function feedSlide(blob) {
    return createImageBitmap(blob).then(function (bmp) {
      var c = A.canvas(1080, 1350);
      c.getContext("2d").drawImage(bmp, 0, 240, 1080, 1350, 0, 0, 1080, 1350);
      return new Promise(function (res) { c.toBlob(res, "image/png"); });
    });
  }
  function makeWeek() {
    keep();
    var btn = $("mkGo"); btn.disabled = true;
    var zip = new JSZip(), root = "week-" + P.week + "-content/", chain = Promise.resolve();
    function two(n) { return ("0" + n).slice(-2); }
    P.items.forEach(function (it, i) {
      chain = chain.then(function () {
        btn.textContent = "Making day " + (i + 1) + " of " + P.items.length + "...";
        load(i);
        return A.makeBlob().then(function (b) {
          var name = "day-" + (i + 1) + "-" + iso(it.date) + "-" + slug(it.title) + ".png";
          zip.file(root + "day-wise-stories/" + name, b);
          return feedSlide(b).then(function (f) { zip.file(root + "weekend-post/" + two(i + 2) + "-" + slug(it.title) + ".png", f); });
        });
      });
    });
    return chain.then(function () {
      btn.textContent = "Making the main post...";
      var first = P.items[0], last = P.items[P.items.length - 1];
      // Main post: day 1's photo and colour (or the first day that has a photo).
      var withPhoto = P.items.filter(function (it) { return it.photoImg; })[0] || first;
      S.mode = "main"; S.date = last.date; S.color = withPhoto.color; S.weekNo = P.week;
      S.photoImg = withPhoto.photoImg; A.processPhoto();
      S.weekRange = A.fmtDate(first.date) + (P.items.length > 1 ? " – " + A.fmtDate(last.date) : "");
      S.weekList = P.items.map(function (it) { return { title: it.title, artist: it.artist, thumb: thumb(it.coverImg) }; });
      A.render();
      return A.makeBlob();
    }).then(function (b) {
      zip.file(root + "weekend-post/01-main.png", b);
      btn.textContent = "Packing the zip...";
      return zip.generateAsync({ type: "blob" });
    }).then(function (z) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(z); a.download = "week-" + P.week + "-content.zip";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
      P.log.weeks = P.log.weeks || [];
      P.log.weeks.push({ week: P.week, made: iso(new Date()), days: P.items.map(function (it) { return { date: iso(it.date), videoId: it.videoId, title: it.title, artist: it.artist }; }) });
      return saveLog().then(function (where) {
        return where === "github" ? "Saved week " + P.week + " and logged the songs on GitHub." : "Saved week " + P.week + ". Songs logged on this phone only (GitHub sync is off).";
      }, function () { return "Saved week " + P.week + ", but GitHub logging failed. It's kept on this phone."; });
    }).then(function (msg) {
      $("mkSheet").classList.remove("open"); $("scrim").hidden = true;
      P.active = false; P.picked = []; document.body.classList.remove("plan");
      S.weekList = null; S.mode = "story"; A.render(); A.updateBar();
      A.status(msg);
    }).catch(function (e) {
      A.status("Couldn't make the week: " + (e && e.message ? e.message : e));
      S.mode = "story"; S.weekList = null; A.render();
    }).then(function () { btn.disabled = false; btn.textContent = "Download week"; });
  }

  /* ---------- wiring ---------- */
  window.S78Planner = function () {
    A = window.S78; S = A.S;
    $("weekBtn").addEventListener("click", openPlanner);
    $("plClose").addEventListener("click", closePlanner);
    $("plList").addEventListener("change", function (e) {
      var id = e.target.getAttribute("data-id"); if (!id) return;
      var i = P.picked.indexOf(id);
      if (e.target.checked && i < 0) P.picked.push(id); else if (!e.target.checked && i > -1) P.picked.splice(i, 1);
      countPicked();
    });
    $("plAuto").addEventListener("click", function () {
      var posted = postedMap();
      var avail = P.songs.filter(function (s) { return !posted[s.videoId]; }).map(function (s) { return s.videoId; });
      if (P.picked.length && P.picked.length >= avail.length) P.picked = [];
      else avail.forEach(function (id) { if (P.picked.indexOf(id) < 0) P.picked.push(id); });
      drawList();
    });
    $("mAdd").addEventListener("click", addManual);
    $("mTitle").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addManual(); } });
    $("plRefresh").addEventListener("click", refreshNow);
    $("plNext").addEventListener("click", startStyling);
    $("planAdd").addEventListener("click", addDay);
    $("planPrev").addEventListener("click", function () { go(-1); });
    $("planNext").addEventListener("click", function () { go(1); });
    $("planExit").addEventListener("click", exitPlan);
    $("mkGo").addEventListener("click", makeWeek);
    $("mkBack").addEventListener("click", function () { $("mkSheet").classList.remove("open"); $("scrim").hidden = true; });
    $("scrim").addEventListener("click", function () { $("mkSheet").classList.remove("open"); });
    $("keySave").addEventListener("click", function () {
      var v = $("keyIn").value.trim();
      try { if (v) localStorage.setItem("s78.token", v); else localStorage.removeItem("s78.token"); } catch (e) { }
      $("keyIn").value = ""; $("plKey").textContent = v ? "GitHub sync on" : "GitHub sync off";
      loadLog().then(drawList); A.status(v ? "GitHub key saved on this phone." : "GitHub key removed.");
    });
  };
})();
