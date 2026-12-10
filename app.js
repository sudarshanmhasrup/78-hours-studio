/* 78 Hours Studio: builds song-of-the-day stories and a weekly post, all in the browser. */
(function () {
  "use strict";

  var COLORS = {
    violet: { tint: "#6a4bc0", acc: "#b9a6ff", deep: "#24154f", tape: "rgba(200,185,250,.55)", glass: "rgba(40,20,80,.62)", disc: "conic-gradient(from 10deg,#c9bdf5,#4b2fa0 12%,#ece7f8 25%,#6a4bc0 40%,#d8d0f7 55%,#3a2380 70%,#e6e0fa 85%,#c9bdf5)" },
    amber: { tint: "#d9902c", acc: "#f0b45a", deep: "#3a2410", tape: "rgba(240,190,110,.55)", glass: "rgba(60,35,10,.62)", disc: "conic-gradient(from 10deg,#f5dcb0,#8a5a1c 12%,#fbeedb 25%,#d9902c 40%,#f2d6a8 55%,#6b4416 70%,#fae8cc 85%,#f5dcb0)" },
    blue: { tint: "#3a6db0", acc: "#8fb4e6", deep: "#10203d", tape: "rgba(150,185,235,.55)", glass: "rgba(15,30,60,.62)", disc: "conic-gradient(from 10deg,#c8d8f2,#24467a 12%,#e8eef9 25%,#3a6db0 40%,#d3e0f5 55%,#1b355e 70%,#e3ebf8 85%,#c8d8f2)" },
    crimson: { tint: "#b02a2a", acc: "#f07a6a", deep: "#3a1010", tape: "rgba(240,140,130,.55)", glass: "rgba(60,15,15,.62)", disc: "conic-gradient(from 10deg,#f2c6c0,#7a1c1c 12%,#f9e5e2 25%,#b02a2a 40%,#f0cfca 55%,#5e1515 70%,#f8e0dc 85%,#f2c6c0)" },
    teal: { tint: "#1f8f80", acc: "#6fd8c6", deep: "#0d2f2b", tape: "rgba(130,220,200,.55)", glass: "rgba(10,45,40,.62)", disc: "conic-gradient(from 10deg,#bfe9e2,#145e55 12%,#e2f5f2 25%,#1f8f80 40%,#cbeee8 55%,#0f4a43 70%,#dcf3ef 85%,#bfe9e2)" },
    bw: { tint: null, acc: "#ece7df", deep: "#141414", tape: "rgba(235,230,220,.5)", glass: "rgba(20,20,20,.62)", disc: "conic-gradient(from 10deg,#ddd,#333 12%,#f5f5f5 25%,#777 40%,#e5e5e5 55%,#222 70%,#eee 85%,#ddd)" }
  };

  var LAYOUTS = [
    ["1", "Title on top"], ["2", "Stacked title"], ["3", "Taped print"], ["4", "Giant title"],
    ["5", "Big cover"], ["6", "Two prints"], ["7", "Film strip"], ["8", "Torn paper"],
    ["9", "Magazine"], ["10", "Glass player"], ["11", "CD case"], ["12", "Ticket"],
    ["13", "Serif"], ["14", "Arch window"], ["15", "Receipt"], ["16", "Collage"]
  ];

  var S = {
    mode: "story", layout: "1", color: "violet",
    title: "", artist: "", album: "", place: "", label: "Song of the day",
    date: new Date(), photoImg: null, coverImg: null,
    photo: "", cover: "", coverg: "", safe: true
  };

  var $ = function (id) { return document.getElementById(id); };
  var stage = $("stage");

  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmtDate(d) {
    var m = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    return ("0" + d.getDate()).slice(-2) + " " + m[d.getMonth()] + " " + d.getFullYear();
  }
  function T() { return esc(S.title || "Song title"); }
  function A() { return esc(S.artist || "Artist"); }
  function L() { return esc(S.label); }
  function AL() { return esc(S.album || S.artist || ""); }
  function words(t, n) {
    // split the title into n lines, balanced by length
    var w = (t || "Song title").split(/\s+/);
    if (w.length <= 1 || n <= 1) return esc(t || "Song title");
    var total = (t || "").length, per = total / n, lines = [], cur = "";
    w.forEach(function (x) {
      if (cur && (cur + " " + x).length > per * 1.15 && lines.length < n - 1) { lines.push(cur); cur = x; }
      else cur = cur ? cur + " " + x : x;
    });
    lines.push(cur);
    return lines.map(esc).join("<br>");
  }

  /* ---------- images ---------- */
  function loadImg(src) {
    return new Promise(function (res, rej) {
      var i = new Image(); i.crossOrigin = "anonymous";
      i.onload = function () { res(i); }; i.onerror = rej; i.src = src;
    });
  }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function drawCover(ctx, img, w, h) {
    var r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var sw = w / r, sh = h / r;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
  }
  function processPhoto() {
    if (!S.photoImg) {
      var c0 = canvas(540, 960), x0 = c0.getContext("2d");
      var g = x0.createLinearGradient(0, 0, 0, 960); g.addColorStop(0, "#2a2a30"); g.addColorStop(1, "#050506");
      x0.fillStyle = g; x0.fillRect(0, 0, 540, 960);
      S.photo = "url(" + c0.toDataURL("image/jpeg", .9) + ")"; return;
    }
    var c = canvas(1080, 1920), x = c.getContext("2d");
    x.filter = "grayscale(1) contrast(1.25) brightness(.72)";
    drawCover(x, S.photoImg, 1080, 1920);
    x.filter = "none";
    var col = COLORS[S.color];
    if (col.tint) { x.globalCompositeOperation = "color"; x.globalAlpha = .9; x.fillStyle = col.tint; x.fillRect(0, 0, 1080, 1920); }
    S.photo = "url(" + c.toDataURL("image/jpeg", .9) + ")";
  }
  function processCover() {
    if (!S.coverImg) { S.cover = S.coverg = "linear-gradient(135deg,#333,#111)"; return; }
    var i = S.coverImg, side = Math.min(i.naturalWidth, i.naturalHeight);
    var c = canvas(900, 900), x = c.getContext("2d");
    x.drawImage(i, (i.naturalWidth - side) / 2, (i.naturalHeight - side) / 2, side, side, 0, 0, 900, 900);
    S.cover = "url(" + c.toDataURL("image/jpeg", .92) + ")";
    var g = canvas(900, 900), y = g.getContext("2d");
    y.filter = "grayscale(1) contrast(1.2)"; y.drawImage(c, 0, 0);
    S.coverg = "url(" + g.toDataURL("image/jpeg", .9) + ")";
  }
  var GRAIN = (function () {
    var c = canvas(256, 256), x = c.getContext("2d"), d = x.createImageData(256, 256);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; }
    x.putImageData(d, 0, 0); return "url(" + c.toDataURL("image/png") + ")";
  })();

  /* ---------- layouts ---------- */
  var BG = '<div class="bg"></div>';
  var SB = '<div class="shade-b"></div>', ST = '<div class="shade-t"></div>';
  function block(align, size, extra) {
    return '<div class="lab">' + L() + '</div><div class="bb" style="font-size:' + size + 'px;margin-top:16px' + (extra || "") + '">' + T() + '</div><div class="tiny" style="margin-top:16px">' + A() + "</div>";
  }
  function printCover(style, inner) {
    return '<div class="a print" style="' + style + '"><div class="cv"></div>' + (inner === false ? "" : '<div class="cap">' + AL() + "</div>") + "</div>";
  }
  function torn(seed) {
    var p = [], n = 40, i, r = seed;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    for (i = 0; i <= n; i++) p.push((i * 100 / n).toFixed(2) + "% " + (rnd() * 5).toFixed(2) + "%");
    for (i = n; i >= 0; i--) p.push((i * 100 / n).toFixed(2) + "% " + (95 + rnd() * 5).toFixed(2) + "%");
    return "polygon(" + p.join(",") + ")";
  }
  var ZIG = (function () { var p = ["0 0", "100% 0", "100% 98.5%"]; for (var i = 19; i >= 0; i--) p.push((i * 5 + 2.5) + "% 100%", (i * 5) + "% 98.5%"); return "polygon(" + p.join(",") + ")"; })();

  var DRAW = {
    "1": function () { return BG + ST + '<div class="a center" style="top:280px">' + block("c", 130) + "</div>" + printCover("left:240px;top:720px;width:600px;transform:rotate(3deg)"); },
    "2": function () { return BG + ST + '<div class="a" style="left:80px;top:270px;right:80px"><div class="lab">' + L() + '</div><div class="bb" style="font-size:210px;line-height:.86;margin-top:16px">' + words(S.title, 3) + '</div><div class="tiny" style="margin-top:18px">' + A() + "</div></div>" + printCover("right:70px;bottom:360px;width:540px;transform:rotate(5deg)"); },
    "3": function () { return BG + SB + printCover("left:200px;top:300px;width:680px") + '<div class="tape" style="left:440px;top:268px;transform:rotate(-4deg)"></div><div class="a" style="left:90px;right:90px;bottom:360px">' + block("l", 130) + "</div>"; },
    "4": function () { return BG + '<div class="a" style="inset:0;background:rgba(0,0,0,.35)"></div><div class="a lab" style="left:70px;top:270px">' + L() + '</div><div class="a bb" style="left:70px;right:70px;top:330px;font-size:260px;line-height:.84">' + words(S.title, 3) + "</div>" + '<div class="a print" style="left:80px;bottom:360px;width:420px;padding:20px 20px 80px;transform:rotate(-6deg)"><div class="cv"></div><div class="cap" style="font-size:20px;bottom:26px">' + AL() + '</div></div><div class="a tiny" style="left:560px;bottom:460px;font-size:44px">' + A() + "</div>"; },
    "5": function () { return BG + SB + '<div class="a cv" style="left:90px;top:270px;width:900px;box-shadow:0 30px 90px rgba(0,0,0,.7)"></div><div class="a center" style="bottom:360px">' + block("c", 120) + "</div>"; },
    "6": function () { return BG + SB + '<div class="a" style="left:240px;top:300px;width:600px;height:740px;background:#d9d3c6;box-shadow:0 30px 80px rgba(0,0,0,.6);transform:rotate(7deg)"></div>' + printCover("left:240px;top:300px;width:600px;transform:rotate(-4deg)") + '<div class="a center" style="bottom:360px">' + block("c", 130) + "</div>"; },
    "7": function () { return BG + SB + '<div class="a strip" style="left:110px;top:270px;width:420px;height:1290px;transform:rotate(-4deg)"><div class="pc" style="width:300px"></div><div class="cv" style="width:300px"></div><div class="pc" style="width:300px;background-position:30% 40%"></div></div><div class="a" style="left:600px;right:50px;top:640px"><div class="lab" style="font-size:28px">' + L() + '</div><div class="bb" style="font-size:150px;margin-top:18px">' + words(S.title, 3) + '</div><div class="tiny" style="margin-top:18px">' + A() + "</div></div>"; },
    "8": function () { return BG + printCover("left:280px;top:280px;width:520px;transform:rotate(4deg)") + '<div class="a" style="left:-10px;right:-10px;top:1120px;height:420px;background:#efeae0;box-shadow:0 20px 60px rgba(0,0,0,.6);clip-path:' + torn(7) + '"></div><div class="a center" style="top:1200px;color:#15121c;padding:0 60px"><div class="lab" style="color:' + COLORS[S.color].tint + '">' + L() + '</div><div class="bb" style="font-size:130px;margin-top:14px">' + T() + '</div><div class="tiny" style="color:#5a5466;margin-top:14px">' + A() + "</div></div>"; },
    "9": function () { return BG + SB + ST + '<div class="a bb center" style="top:260px;font-size:200px;letter-spacing:.04em;white-space:nowrap">The 78 Hours</div><div class="a mono" style="left:70px;right:70px;top:470px;display:flex;justify-content:space-between;font-size:26px;border-top:2px solid rgba(255,255,255,.6);border-bottom:2px solid rgba(255,255,255,.6);padding:12px 0;text-transform:uppercase"><span>' + L() + "</span><span>" + fmtDate(S.date) + '</span></div><div class="a cv" style="right:70px;top:600px;width:520px;border:10px solid #efeae0;box-shadow:0 30px 80px rgba(0,0,0,.6)"></div><div class="a barcode" style="right:70px;top:1170px;width:200px;color:#ece7df"></div><div class="a" style="left:70px;right:70px;bottom:360px"><div class="serif" style="font-size:140px">' + T() + '</div><div class="tiny" style="margin-top:20px">' + A() + (S.album ? " · " + esc(S.album) : "") + "</div></div>"; },
    "10": function () { return BG + SB + '<div class="a lab center" style="top:270px">Now playing · ' + L() + '</div><div class="a glass" style="left:150px;right:150px;top:350px"><div class="cv" style="border-radius:28px"></div><div style="margin-top:40px;font-size:56px;font-weight:700;line-height:1.1">' + T() + '</div><div style="font-size:38px;color:#d2cce0;margin-top:8px">' + A() + '</div><div class="bar"></div><div class="ctl"><span>&#9198;</span><span>&#9208;</span><span>&#9197;</span></div></div>'; },
    "11": function () { return BG + SB + '<div class="a disc" style="left:400px;top:420px;width:640px;height:640px"></div><div class="a case" style="left:80px;top:400px;width:680px"><div class="cv"></div></div><div class="a center" style="bottom:360px">' + block("c", 130) + "</div>"; },
    "12": function () { return BG + '<div class="a lab center" style="top:560px">' + L() + '</div><div class="a ticket" style="left:70px;width:940px;top:680px;height:520px;transform:rotate(-3deg)"><div class="l"><div class="cv"></div></div><div class="r"><div class="mono" style="font-size:24px;letter-spacing:.2em">ADMIT ONE</div><div class="bb" style="font-size:92px;color:#15121c">' + words(S.title, 3) + '</div><div class="mono" style="font-size:22px;line-height:1.6;text-transform:uppercase">' + A() + "<br>" + fmtDate(S.date) + (S.place ? "<br>" + esc(S.place) : "") + "</div></div></div>"; },
    "13": function () { return BG + SB + ST + '<div class="a lab center" style="top:520px">' + L() + '</div><div class="a serif center" style="top:600px;font-size:180px;padding:0 60px">' + words(S.title, 2) + '</div><div class="a round" style="left:400px;top:1120px;width:280px;height:280px"></div><div class="a tiny center" style="top:1450px">' + A() + "</div>"; },
    "14": function () { return '<div class="a" style="inset:0;background:' + COLORS[S.color].deep + '"></div><div class="a" style="left:110px;width:860px;top:260px;height:900px;border-radius:430px 430px 28px 28px;background:var(--photo) center 55%/cover"></div><div class="a cv" style="right:70px;top:1000px;width:330px;border:8px solid #efeae0;box-shadow:0 20px 60px rgba(0,0,0,.6);transform:rotate(4deg)"></div><div class="a" style="left:110px;top:1220px;width:560px"><div class="lab">' + L() + '</div><div class="bb" style="font-size:130px;margin-top:16px">' + words(S.title, 2) + '</div><div class="tiny" style="margin-top:16px">' + A() + "</div></div>"; },
    "15": function () {
      var rows = [["TRACK", T()], ["ARTIST", A()]];
      if (S.album) rows.push(["RECORD", esc(S.album)]);
      rows.push(["DATE", fmtDate(S.date)]);
      if (S.place) rows.push(["PLACE", esc(S.place)]);
      return BG + '<div class="a rcpt mono" style="left:260px;width:560px;top:270px;transform:rotate(2deg);clip-path:' + ZIG + '"><div style="text-align:center;font-size:38px;font-weight:700;letter-spacing:.1em">THE 78 HOURS</div><div style="text-align:center;font-size:22px;letter-spacing:.3em;margin-top:8px;text-transform:uppercase">' + L() + '</div><div class="dash"></div><div class="cvg"></div><div class="dash"></div>' + rows.map(function (r) { return '<div class="row"><span>' + r[0] + "</span><span>" + r[1].toUpperCase() + "</span></div>"; }).join("") + '<div class="dash"></div><div class="barcode"></div><div style="text-align:center;font-size:20px;margin-top:16px;letter-spacing:.2em">SHAWTY, THIS IS MY TYPE</div></div>';
    },
    "16": function () { return BG + SB + '<div class="a print" style="left:80px;top:280px;width:520px;transform:rotate(-7deg)"><div class="cv"></div></div><div class="tape" style="left:240px;top:256px;transform:rotate(-12deg)"></div><div class="a print" style="right:70px;top:700px;width:440px;transform:rotate(6deg)"><div class="pc"></div></div><div class="tape" style="right:190px;top:672px;transform:rotate(8deg)"></div><div class="a" style="left:80px;top:1010px;font-family:\'Permanent Marker\',cursive;font-size:62px;color:var(--acc);transform:rotate(-6deg);line-height:1.1;text-transform:lowercase">' + L() + '</div><div class="a" style="left:80px;right:80px;bottom:360px"><div class="bb" style="font-size:140px">' + T() + '</div><div class="tiny" style="margin-top:16px">' + A() + "</div></div>"; }
  };

  function drawWeek() {
    var h = S.weekList || history().slice(-7);
    var rows = h.length ? h.map(function (x, i) {
      return '<div class="wk-row"><div class="n">' + (i + 1) + '</div><div class="c" style="background-image:url(' + x.thumb + ')"></div><div><div class="tt">' + esc(x.title) + '</div><div class="ar">' + esc(x.artist) + "</div></div></div>";
    }).join("") : '<div class="tiny" style="margin-top:40px">Save a story first. Each saved story is added here.</div>';
    var dense = h.length > 7 ? " dense" + (h.length > 9 ? " dense2" : "") : "";
    return '<div class="a" style="inset:0;background:radial-gradient(ellipse 80% 50% at 50% 0%,' + (COLORS[S.color].tint || "#555555") + '55,transparent 70%),' + COLORS[S.color].deep + '"></div><div class="a' + dense + '" style="left:80px;right:80px;top:80px"><div class="lab">This week</div><div class="bb" style="font-size:110px;margin-top:14px">Shawty, This Is My Type</div><div style="margin-top:30px">' + rows + '</div></div><div class="a mono" style="left:80px;right:80px;bottom:60px;display:flex;justify-content:space-between;font-size:24px;color:#bdb8c6"><span>THE 78 HOURS</span><span>' + fmtDate(S.date) + "</span></div>";
  }

  // Images and colours are CSS variables on #app, shared by the big preview and every thumbnail.
  function setVars() {
    var col = COLORS[S.color], r = $("app").style;
    r.setProperty("--photo", S.photo); r.setProperty("--cover", S.cover); r.setProperty("--coverg", S.coverg);
    r.setProperty("--grain", GRAIN); r.setProperty("--acc", col.acc); r.setProperty("--tape", col.tape);
    r.setProperty("--glass", col.glass); r.setProperty("--disc", col.disc);
  }
  // Weekend carousel, slide 1: a fan of the week's covers as prints. 1080x1350.
  function drawMain() {
    var h = S.weekList || [], n = h.length, col = COLORS[S.color];
    var cards = h.map(function (x, i) {
      var t = n === 1 ? 0.5 : i / (n - 1), w = n > 5 ? 300 : 360;
      var left = 70 + t * (1080 - 140 - w), rot = (t - 0.5) * (n > 1 ? 30 : 0), top = 560 + Math.pow(Math.abs(t - 0.5) * 2, 2) * 70;
      return '<div class="a print" style="left:' + left.toFixed(0) + "px;top:" + top.toFixed(0) + "px;width:" + w + "px;padding:16px 16px 54px;transform:rotate(" + rot.toFixed(1) + 'deg);z-index:' + (i + 1) + '"><div style="aspect-ratio:1;background:url(' + x.thumb + ') center/cover"></div><div class="mono" style="position:absolute;left:0;right:0;bottom:14px;text-align:center;color:#15121c;font-size:20px;letter-spacing:.15em">' + ("0" + (i + 1)).slice(-2) + "</div></div>";
    }).join("");
    var back = S.photoImg
      ? '<div class="bg"></div><div class="a" style="inset:0;background:linear-gradient(rgba(0,0,0,.6),rgba(0,0,0,.15) 40%,rgba(0,0,0,.2) 60%,rgba(0,0,0,.8))"></div>'
      : '<div class="a" style="inset:0;background:radial-gradient(ellipse 90% 55% at 50% 62%,' + (col.tint || "#666666") + '66,transparent 70%),' + col.deep + '"></div>';
    return back +
      '<div class="a" style="left:80px;right:80px;top:90px"><div class="lab">The 78 Hours · Week ' + esc(S.weekNo || "") + '</div>' +
      '<div class="bb" style="font-size:150px;line-height:.86;margin-top:22px">Shawty, This<br>Is My Type</div></div>' +
      '<div class="a" style="right:80px;top:100px;width:150px;height:150px;border-radius:50%;background:repeating-radial-gradient(circle,#111 0 3px,#1c1c1c 3px 6px);box-shadow:0 10px 40px rgba(0,0,0,.6)"><div style="position:absolute;inset:50px;border-radius:50%;background:' + (col.tint || "#888") + ';display:grid;place-items:center;font-family:\'Bebas Neue\',sans-serif;font-size:30px;color:#fff">78</div></div>' +
      cards +
      '<div class="a mono" style="left:80px;right:80px;bottom:70px;display:flex;justify-content:space-between;align-items:center;font-size:26px;letter-spacing:.12em;text-transform:uppercase;color:#d6d0e2"><span>' + n + " song" + (n === 1 ? "" : "s") + " · " + esc(S.weekRange || "") + '</span><span style="color:var(--acc)">Swipe &#8594;</span></div>';
  }
  function render() {
    var week = S.mode !== "story";
    setVars();
    stage.style.height = week ? "1350px" : "1920px";
    stage.innerHTML = (S.mode === "main" ? drawMain() : week ? drawWeek() : DRAW[S.layout]()) + '<div class="grain"></div>';
    $("safe").hidden = !S.safe || week;
    document.body.classList.toggle("week", week);
    renderMinis();
    fit();
    remember();
  }
  var minisKey = "";
  function renderMinis() {
    var key = [S.photo.length, S.cover.length, S.color, S.title, S.artist, S.album, S.place, S.label].join("|");
    var strip = $("layouts");
    if (!strip.children.length) {
      strip.innerHTML = LAYOUTS.map(function (l) {
        return '<button type="button" class="mini" data-v="' + l[0] + '" aria-label="Layout ' + l[0] + ": " + l[1] + '"><div class="stage"></div></button>';
      }).join("");
    }
    if (key !== minisKey) {
      minisKey = key;
      [].forEach.call(strip.children, function (b) { b.firstChild.innerHTML = DRAW[b.getAttribute("data-v")](); });
    }
    [].forEach.call(strip.children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === S.layout); });
    [].forEach.call($("colors").children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === S.color); });
  }
  function fit() {
    var wrap = $("wrap"), pv = wrap.parentNode, h = S.mode !== "story" ? 1350 : 1920;
    var w = Math.min(pv.clientWidth - 24, (pv.clientHeight - 16) * 1080 / h);
    var sc = w / 1080;
    wrap.style.width = w + "px"; wrap.style.height = h * sc + "px";
    stage.style.transform = "scale(" + sc + ")";
  }
  function remember() {
    try { localStorage.setItem("s78.prefs", JSON.stringify({ layout: S.layout, color: S.color, safe: S.safe })); } catch (e) { }
  }
  function recall() {
    try { var p = JSON.parse(localStorage.getItem("s78.prefs") || "{}"); if (p.layout && DRAW[p.layout]) S.layout = p.layout; if (COLORS[p.color]) S.color = p.color; if (typeof p.safe === "boolean") S.safe = p.safe; } catch (e) { }
  }

  /* ---------- history (for the weekly post) ---------- */
  function history() { try { return JSON.parse(localStorage.getItem("s78.history") || "[]"); } catch (e) { return []; } }
  function saveHistory() {
    if (!S.title) return;
    var c = canvas(200, 200), x = c.getContext("2d");
    if (S.coverImg) { var i = S.coverImg, s = Math.min(i.naturalWidth, i.naturalHeight); x.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 200, 200); }
    var h = history().filter(function (e) { return e.title !== S.title || e.artist !== S.artist; });
    h.push({ title: S.title, artist: S.artist, date: S.date.toISOString(), thumb: c.toDataURL("image/jpeg", .85) });
    try { localStorage.setItem("s78.history", JSON.stringify(h.slice(-14))); } catch (e) { }
  }

  /* ---------- YouTube link ---------- */
  function videoId(u) {
    var m = /(?:v=|youtu\.be\/|\/shorts\/|\/embed\/)([\w-]{11})/.exec(u || "");
    return m ? m[1] : null;
  }
  function fetchSong() {
    var id = videoId($("link").value.trim());
    if (!id) { status("That link has no video in it. Paste a YouTube or YouTube Music song link."); return; }
    status("Getting the song...");
    var meta = fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        S.title = j.title || ""; S.artist = (j.author_name || "").replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "");
        $("title").value = S.title; $("artist").value = S.artist;
      }).catch(function () { });
    var img = loadImg("https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg")
      .then(function (i) { if (i.naturalWidth < 200) throw 0; return i; })
      .catch(function () { return loadImg("https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"); })
      .then(function (i) { S.coverImg = i; processCover(); })
      .catch(function () { status("Couldn't get the cover. Add it with “Cover image”."); });
    Promise.all([meta, img]).then(function () {
      status(S.title ? S.title + " · " + S.artist : "Got the cover. Type the song name.");
      render(); updateBar();
      if (S.title) closeSheet();
      if (!S.photoImg) pulse("photoBtn");
    });
  }
  var toastTimer;
  function status(t) {
    var el = $("status"); el.textContent = t; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove("show"); }, 3500);
  }

  /* ---------- export ---------- */
  function makeBlob() {
    var h = S.mode !== "story" ? 1350 : 1920;
    var opts = { width: 1080, height: h, pixelRatio: 1, cacheBust: false, style: { transform: "none" } };
    return document.fonts.ready
      .then(function () { return htmlToImage.toBlob(stage, opts); })
      .then(function () { return htmlToImage.toBlob(stage, opts); }); // second pass: images are decoded by now
  }
  function fileName() {
    var base = S.mode === "week" ? "week-" + fmtDate(S.date) : (S.title || "story") + "-" + S.layout + "-" + S.color;
    return base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".png";
  }
  function exportImg(share) {
    var btn = share ? $("share") : $("save");
    btn.disabled = true; status("Making the image...");
    makeBlob().then(function (blob) {
      if (S.mode === "story") saveHistory();
      var file = new File([blob], fileName(), { type: "image/png" });
      if (share && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file] }).then(function () { status("Shared."); }).catch(function () { status("Share closed."); });
      }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      status(share ? "Sharing isn't available here, so the image was saved." : "Saved: " + file.name);
    }).catch(function (e) { status("Couldn't make the image: " + (e && e.message ? e.message : e)); })
      .then(function () { btn.disabled = false; });
  }

  /* ---------- UI ---------- */
  function openSheet() { $("sheet").classList.add("open"); $("scrim").hidden = false; }
  function closeSheet() { $("sheet").classList.remove("open"); $("scrim").hidden = true; }
  function pulse(id) { var b = $(id); b.classList.remove("pulse"); void b.offsetWidth; b.classList.add("pulse"); }
  function updateBar() {
    $("songLbl").textContent = S.title ? S.title : "Song";
    $("songBtn").classList.toggle("done", !!S.title);
    $("photoBtn").classList.toggle("done", !!S.photoImg);
  }
  function linkFrom(text) { var m = /https?:\/\/\S+/.exec(text || ""); return m ? m[0] : ""; }

  function readFile(input, cb) {
    var f = input.files && input.files[0]; if (!f) return;
    var url = URL.createObjectURL(f);
    loadImg(url).then(cb).catch(function () { status("That file isn't an image this browser can open."); });
  }

  function init() {
    recall();
    $("colors").innerHTML = Object.keys(COLORS).map(function (k) {
      var bg = COLORS[k].tint || "linear-gradient(135deg,#f2f2f2 50%,#111 50%)";
      return '<button type="button" class="dot" data-v="' + k + '" aria-label="' + (k === "bw" ? "Black and white" : k) + '" style="background:' + bg + '"></button>';
    }).join("");
    $("colors").addEventListener("click", function (e) {
      var b = e.target.closest(".dot"); if (!b) return;
      S.color = b.getAttribute("data-v"); processPhoto(); render();
    });
    $("layouts").addEventListener("click", function (e) {
      var b = e.target.closest(".mini"); if (!b) return;
      S.layout = b.getAttribute("data-v"); render();
    });

    $("songBtn").addEventListener("click", openSheet);
    $("scrim").addEventListener("click", closeSheet);
    $("done").addEventListener("click", closeSheet);
    $("paste").addEventListener("click", function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) { $("link").focus(); status("Long-press the box and paste."); return; }
      navigator.clipboard.readText().then(function (t) { $("link").value = linkFrom(t) || t; fetchSong(); })
        .catch(function () { $("link").focus(); status("Long-press the box and paste."); });
    });
    $("link").addEventListener("input", function () { if (videoId(this.value)) fetchSong(); });
    $("photo").addEventListener("change", function () { var inp = this; readFile(inp, function (i) { S.photoImg = i; processPhoto(); render(); updateBar(); inp.value = ""; }); });
    $("coverFile").addEventListener("change", function () { readFile(this, function (i) { S.coverImg = i; processCover(); render(); }); });
    ["title", "artist", "album", "place", "label"].forEach(function (k) {
      $(k).addEventListener("input", function () { S[k] = this.value; render(); updateBar(); });
    });
    $("date").valueAsDate = S.date;
    $("date").addEventListener("change", function () { if (this.valueAsDate) { S.date = this.valueAsDate; render(); } });
    $("safeBtn").addEventListener("click", function () { S.safe = !S.safe; this.setAttribute("aria-pressed", S.safe); render(); });
    $("safeBtn").setAttribute("aria-pressed", S.safe);
    $("share").addEventListener("click", function () { exportImg(true); });
    $("save").addEventListener("click", function () { exportImg(false); });
    window.addEventListener("resize", fit);

    processPhoto(); processCover(); render(); updateBar();

    // Opened from the share menu of YouTube Music (share target) or with ?url=...
    var q = new URLSearchParams(location.search), shared = linkFrom([q.get("url"), q.get("text"), q.get("title")].join(" "));
    if (shared) { history.replaceState(null, "", location.pathname); $("link").value = shared; fetchSong(); }
    else if (!S.title) pulse("songBtn");

    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () { });
    // Reload the whole app with the newest files (a home-screen app has no browser reload button).
    function reloadApp() {
      status("Reloading...");
      var sw = "serviceWorker" in navigator ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }) : Promise.resolve();
      var ch = window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : Promise.resolve();
      Promise.all([sw, ch]).catch(function () { }).then(function () { location.reload(); });
    }
    $("reloadBtn").addEventListener("click", reloadApp);
    $("plReload").addEventListener("click", reloadApp);
    // Coming back to the app after a while: reload it, unless there is unsaved work on screen.
    var hiddenAt = 0;
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 10 * 60 * 1000 && !document.body.classList.contains("plan") && $("planner").hidden && !S.title && !S.photoImg) location.reload();
    });
    if (window.S78Planner) window.S78Planner();
  }
  // Shared with planner.js (the week planner).
  window.S78 = {
    S: S, render: render, fit: fit, processPhoto: processPhoto, processCover: processCover, loadImg: loadImg,
    makeBlob: makeBlob, status: status, fmtDate: fmtDate, updateBar: updateBar, readFile: readFile, canvas: canvas
  };
  document.addEventListener("DOMContentLoaded", init);
})();
