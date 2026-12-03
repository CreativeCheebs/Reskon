// Reskon marketing site: mobile nav toggle + smooth anchor offset. No framework.
(function () {
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Scroll reveal: sections, cards and screenshots fade up once as they
  // enter view. Skipped where scripting or motion is unwanted.
  (function () {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var els = document.querySelectorAll(".section, .card, figure.shot, .step");
    els.forEach(function (el) { el.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.1 });
    els.forEach(function (el) { io.observe(el); });
  })();

  // Lightbox: any framed screenshot opens large on click. Esc or a click
  // outside closes it. No text link needed.
  (function () {
    var overlay = document.createElement("div");
    overlay.className = "lightbox";
    overlay.setAttribute("hidden", "");
    overlay.innerHTML = '<div class="lightbox-frame" role="dialog" aria-modal="true" aria-label="Enlarged picture"><img alt=""></div>';
    document.body.appendChild(overlay);
    var img = overlay.querySelector("img");
    var lastFocus = null;
    function close() {
      overlay.setAttribute("hidden", "");
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !overlay.hasAttribute("hidden")) close(); });
    document.querySelectorAll("figure.shot img").forEach(function (pic) {
      pic.style.cursor = "zoom-in";
      pic.addEventListener("click", function () {
        lastFocus = document.activeElement;
        img.src = pic.currentSrc || pic.src;
        img.alt = pic.alt;
        overlay.removeAttribute("hidden");
        document.body.style.overflow = "hidden";
        img.focus();
      });
    });
  })();

  // Demo 1: miniature board. Tap the arrows (or drag on desktop) to move a
  // card; counts and a one-line history update, like the real move log.
  (function () {
    var board = document.getElementById("demo-board");
    if (!board) return;
    var order = ["todo", "doing", "done"];
    var names = { todo: "To do", doing: "In progress", done: "Done" };
    var log = document.getElementById("demo-log");
    function cols() { return Array.prototype.slice.call(board.querySelectorAll(".demo-col")); }
    function recount() {
      cols().forEach(function (c) {
        var n = c.querySelectorAll(".demo-card").length;
        c.querySelector("[data-count]").textContent = n;
      });
    }
    function say(text) { if (log) log.textContent = text; }
    function move(card, dir) {
      var col = card.closest(".demo-col");
      var i = order.indexOf(col.getAttribute("data-col"));
      var j = i + dir;
      if (j < 0 || j > 2) { say(card.getAttribute("data-title") + " is already at the edge."); return; }
      cols()[j].querySelector(".demo-cards").appendChild(card);
      recount();
      say(card.getAttribute("data-title") + " → " + names[order[j]] + " · logged just now");
    }
    board.querySelectorAll(".demo-card").forEach(function (card) {
      card.querySelectorAll("button[data-move]").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          move(card, parseInt(btn.getAttribute("data-move"), 10));
        });
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); move(card, 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); move(card, -1); }
      });
      card.addEventListener("dragstart", function (e) {
        e.dataTransfer.setData("text/plain", card.getAttribute("data-title"));
        e.dataTransfer.effectAllowed = "move";
        card.classList.add("dragging");
      });
      card.addEventListener("dragend", function () { card.classList.remove("dragging"); });
    });
    cols().forEach(function (col) {
      var zone = col.querySelector(".demo-cards");
      zone.addEventListener("dragover", function (e) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; });
      zone.addEventListener("drop", function (e) {
        e.preventDefault();
        var title = e.dataTransfer.getData("text/plain");
        var card = board.querySelector('.demo-card[data-title="' + title + '"]');
        if (card && card.closest(".demo-col") !== col) {
          zone.appendChild(card);
          recount();
          say(title + " → " + names[col.getAttribute("data-col")] + " · logged just now");
        }
      });
    });
    recount();
  })();

  // Demo 2: capture-line parser. Hours, then energy-type keywords, then a
  // past-tense guess: hours or past tense means a session, otherwise a task.
  (function () {
    var input = document.getElementById("demo-input");
    var btn = document.getElementById("demo-parse");
    var out = document.getElementById("demo-out");
    if (!input || !btn || !out) return;
    var ENERGY = [
      [/code|program|debug|ship|review|server|app\b/i, "Engineering"],
      [/run|gym|walk|swim|yoga|sport|workout|cycle/i, "Physical"],
      [/tax|invoice|email|admin|paperwork|bill|form/i, "Admin"],
      [/nap|sleep|rest|game|movie|read|family|dinner|lunch|walk/i, "Rest"]
    ];
    function parse(line) {
      var hours = 0;
      var m = line.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?(?:\s*(\d+)\s*m(?:in(?:ute)?s?)?)?/i) ||
                line.match(/(\d+)\s*m(?:in(?:ute)?s?)?/i);
      if (m) {
        if (/h/i.test(m[0])) hours = parseFloat(m[1]) + (m[2] ? parseInt(m[2], 10) / 60 : 0);
        else hours = parseInt(m[1] || m[0], 10) / 60;
      }
      var energy = "Engineering";
      for (var i = 0; i < ENERGY.length; i++) {
        if (ENERGY[i][0].test(line)) { energy = ENERGY[i][1]; break; }
      }
      var past = /(worked|fixed|finished|logged|ran|walked|slept|read|wrote|did|spent|cooked|cleaned|called)/i.test(line);
      var kind = (hours > 0 || past) ? "Session" : "Task";
      var title = line.replace(/,/g, "").trim();
      if (title.length > 80) title = title.slice(0, 77) + "…";
      return { kind: kind, hours: hours, energy: energy, title: title };
    }
    function render() {
      var r = parse(input.value || "");
      var bits = '<span class="demo-kind">' + r.kind + "</span> ";
      bits += "<strong>" + r.title.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</strong>";
      if (r.kind === "Session") {
        var pts = (r.hours > 0 ? r.hours : 1) * 3;
        bits += '<span class="demo-meta">' + (r.hours > 0 ? r.hours + "h · " : "") + r.energy + " · ≈" + pts.toFixed(pts % 1 ? 1 : 0) + " points at level 3</span>";
      } else {
        bits += '<span class="demo-meta">starts in To do · nothing saved yet</span>';
      }
      out.innerHTML = bits;
    }
    btn.addEventListener("click", render);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") render(); });
    render();
  })();
})();
