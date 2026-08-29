/* ============================================================
   app.js — renders everything from PORTFOLIO_DATA (data.js)
   and provides the hidden owner editor.
   Owner access: profile icon in the header → security key.
   ============================================================ */
(function () {
  "use strict";

  var DATA = PORTFOLIO_DATA;                 // published content
  var working = null;                        // draft being edited
  var DRAFT_KEY = "dm_portfolio_draft_v1";
  var SESSION_KEY = "dm_portfolio_unlocked";

  /* ---------- safe storage (never crash if unavailable) ---------- */
  function storeGet(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function storeSet(store, key, val) { try { window[store].setItem(key, val); } catch (e) {} }
  function storeDel(store, key) { try { window[store].removeItem(key); } catch (e) {} }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function $(id) { return document.getElementById(id); }

  /* wrap $ amounts and percentages so they pop for skimming recruiters */
  var METRIC_RE = /(\$\d[\d.,]*(?:[–-]\$?\d[\d.,]*)?[MKB]?\+?|\d+(?:\.\d+)?%)/g;
  function hi(s) { return esc(s).replace(METRIC_RE, "<span class=\"metric\">$1</span>"); }

  var toastTimer = null;
  function toast(msg, ms) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 3800);
  }

  /* ============================================================
     RENDERING
     ============================================================ */
  function renderAll(d) {
    var p = d.profile;

    document.title = p.name + " — " + p.title;
    $("navName").textContent = p.name;
    $("heroEyebrow").textContent = (p.title + " · " + p.location).toUpperCase();
    $("heroTitle").textContent = p.tagline;
    $("heroSub").textContent = p.subline;
    $("photoName").textContent = p.name;
    $("photoRole").textContent = p.title;
    $("profilePhoto").src = p.photo || "profile.jpg";
    $("profilePhoto").alt = "Portrait of " + p.name;
    $("navAvatar").src = p.photo || "profile.jpg";
    $("resumeBtn").href = p.resumeFile || "resume.pdf";
    $("footerLine").innerHTML = "© <span id=\"footerYear\">" + new Date().getFullYear() + "</span> " + esc(p.name);

    /* ledger */
    $("ledgerTrack").innerHTML = (d.metrics || []).map(function (m) {
      return "<div class=\"ledger__item reveal\">" +
        "<div class=\"ledger__value\">" + esc(m.value) + "</div>" +
        (m.delta ? "<span class=\"ledger__delta\">" + esc(m.delta) + "</span>" : "") +
        "<div class=\"ledger__label\">" + esc(m.label) + "</div>" +
        "</div>";
    }).join("");

    /* about */
    $("aboutBody").innerHTML = (d.about || []).map(function (par) {
      return "<p class=\"reveal\">" + esc(par) + "</p>";
    }).join("");

    var facts = [
      ["Based in", p.location],
      ["Currently", (d.experience && d.experience[0]) ? d.experience[0].role + ", " + d.experience[0].company : ""],
      ["Email", p.email],
      ["LinkedIn", p.linkedin ? "<a href=\"" + esc(p.linkedin) + "\" target=\"_blank\" rel=\"noopener\">Profile ↗</a>" : ""]
    ];
    $("factsList").innerHTML = facts.filter(function (f) { return f[1]; }).map(function (f) {
      var isHtml = f[0] === "LinkedIn";
      return "<dt>" + esc(f[0]) + "</dt><dd>" + (isHtml ? f[1] : esc(f[1])) + "</dd>";
    }).join("");

    /* skills */
    $("skillsGrid").innerHTML = (d.skills || []).map(function (cat) {
      return "<div class=\"card skill-card reveal\"><h3>" + esc(cat.category) + "</h3>" +
        "<div class=\"chips\">" + (cat.items || []).map(function (s) {
          return "<span class=\"chip\">" + esc(s) + "</span>";
        }).join("") + "</div></div>";
    }).join("");

    /* experience */
    $("timeline").innerHTML = (d.experience || []).map(function (r) {
      return "<article class=\"role reveal\">" +
        "<div class=\"role__period\">" + esc(r.period) + "</div>" +
        "<div class=\"role__body\">" +
        "<h3 class=\"role__title\">" + esc(r.role) + "</h3>" +
        "<p class=\"role__company\">" + esc(r.company) + (r.location ? " · " + esc(r.location) : "") + "</p>" +
        "<ul class=\"role__bullets\">" + (r.bullets || []).map(function (b) {
          return "<li>" + hi(b) + "</li>";
        }).join("") + "</ul></div></article>";
    }).join("");

    /* selected work (hide section when empty) */
    var hasWork = d.projects && d.projects.length;
    $("work").style.display = hasWork ? "" : "none";
    $("navProjects").style.display = hasWork ? "" : "none";
    if (hasWork) {
      $("workGrid").innerHTML = d.projects.map(function (w) {
        return "<div class=\"card work-card reveal\">" +
          "<h3>" + esc(w.title) + "</h3>" +
          "<p>" + hi(w.description) + "</p>" +
          "<div class=\"chips\">" + (w.tags || []).map(function (t) {
            return "<span class=\"chip\">" + esc(t) + "</span>";
          }).join("") + "</div>" +
          (w.link ? "<a class=\"work__link\" href=\"" + esc(w.link) + "\" target=\"_blank\" rel=\"noopener\">View ↗</a>" : "") +
          "</div>";
      }).join("");
    }

    /* education */
    $("eduList").innerHTML = (d.education || []).map(function (e) {
      return "<div class=\"card edu-row reveal\">" +
        "<div><strong>" + esc(e.school) + "</strong><div class=\"edu-degree\">" + esc(e.degree) + "</div></div>" +
        "<div class=\"edu-meta\">" + esc(e.period) + "<span>" + esc(e.location) + "</span></div>" +
        "</div>";
    }).join("");

    /* contact */
    var rows = [
      ["Email", "<a href=\"mailto:" + esc(p.email) + "\">" + esc(p.email) + "</a>"],
      ["Phone", esc(p.phone)],
      ["LinkedIn", p.linkedin ? "<a href=\"" + esc(p.linkedin) + "\" target=\"_blank\" rel=\"noopener\">" + esc(p.linkedin.replace(/^https?:\/\/(www\.)?/, "")) + "</a>" : ""],
      ["Location", esc(p.location)]
    ];
    $("contactList").innerHTML = rows.filter(function (r) { return r[1]; }).map(function (r) {
      return "<li><span class=\"k\">" + r[0] + "</span><span class=\"v\">" + r[1] + "</span></li>";
    }).join("");

    var form = $("contactForm");
    form.action = "https://formsubmit.co/" + (p.formEmail || p.email);

    observeReveals();
  }

  /* ---------- scroll reveals ---------- */
  var observer = null;
  function observeReveals() {
    var els = document.querySelectorAll(".reveal:not(.is-in)");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-in"); observer.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
    }
    els.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- contact form plumbing ---------- */
  function initForm() {
    if (location.protocol === "http:" || location.protocol === "https:") {
      var base = location.origin + location.pathname;
      $("formNext").value = base + "?sent=1";
    }
    if (location.search.indexOf("sent=1") !== -1) {
      toast("Message sent — thank you! I'll get back to you soon.");
      if (window.history && history.replaceState) {
        history.replaceState(null, "", location.pathname);
      }
    }
  }

  /* ============================================================
     OWNER MODE
     ============================================================ */
  async function sha256(text) {
    if (!(window.crypto && crypto.subtle)) return null;
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }

  /* profile icon in the header → security-key dropdown */
  function isUnlocked() { return storeGet("sessionStorage", SESSION_KEY) === "1"; }

  function showEditMenu() {
    $("ownerLocked").hidden = true;
    $("ownerUnlocked").hidden = false;
    $("ownerLockBtn").hidden = !isUnlocked();
    $("ownerMenuBtn").classList.toggle("is-unlocked", isUnlocked());
  }

  function showPasswordPrompt() {
    $("ownerUnlocked").hidden = true;
    $("ownerLocked").hidden = false;
    $("pwError").hidden = true;
    $("pwInput").value = "";
    setTimeout(function () { $("pwInput").focus(); }, 50);
  }

  function openOwnerMenu() {
    $("ownerMenu").hidden = false;
    $("ownerMenuBtn").setAttribute("aria-expanded", "true");
    $("ownerMenuBtn").classList.add("is-open");
    showEditMenu();
  }
  function closeOwnerMenu() {
    $("ownerMenu").hidden = true;
    $("ownerMenuBtn").setAttribute("aria-expanded", "false");
    $("ownerMenuBtn").classList.remove("is-open");
    showEditMenu();
  }

  $("ownerMenuBtn").addEventListener("click", function (e) {
    e.stopPropagation();
    if ($("ownerMenu").hidden) openOwnerMenu();
    else closeOwnerMenu();
  });
  document.addEventListener("click", function (e) {
    if (!$("recoverModal").hidden) return;
    if ($("ownerMenu").hidden) return;
    if (!$("ownerMenuWrap").contains(e.target)) closeOwnerMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!$("recoverModal").hidden) { closeRecoverModal(); return; }
    if (!$("ownerMenu").hidden) closeOwnerMenu();
  });

  async function tryUnlock() {
    var hash = await sha256($("pwInput").value);
    if (hash === null) {
      toast("The editor needs a secure page. Open the live site (https) or run a local server.");
      return;
    }
    if (hash === authSettings().passwordHash) {
      storeSet("sessionStorage", SESSION_KEY, "1");
      $("pwError").hidden = true;
      closeOwnerMenu();
      openEditor();
    } else {
      $("pwError").hidden = false;
      $("pwInput").select();
    }
  }
  function lockOwner(msg) {
    storeDel("sessionStorage", SESSION_KEY);
    $("editor").hidden = true;
    working = null;
    renderAll(DATA);
    closeOwnerMenu();
    toast(msg || "Locked — the editor is closed.");
  }

  function saveAndLock() {
    if (!working) {
      var draft = loadDraft();
      working = draft || clone(DATA);
    }
    clearTimeout(saveTimer);
    storeSet("localStorage", DRAFT_KEY, JSON.stringify(working));
    DATA = clone(working);
    lockOwner("Saved and locked. Enter the security key to edit again.");
  }
  $("pwSubmit").addEventListener("click", tryUnlock);
  $("pwCancel").addEventListener("click", function (e) {
    e.stopPropagation();
    showEditMenu();
  });
  $("pwInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") tryUnlock();
  });
  $("ownerEditBtn").addEventListener("click", function (e) {
    e.stopPropagation();
    showPasswordPrompt();
  });
  $("ownerLockBtn").addEventListener("click", lockOwner);

  function authSettings() {
    var s = clone(DATA.settings || {});
    var extra = (working && working.settings) || null;
    if (!extra) {
      var draft = loadDraft();
      extra = draft && draft.settings;
    }
    if (extra) {
      if (extra.passwordHash) s.passwordHash = extra.passwordHash;
      if (extra.recoveryHash) s.recoveryHash = extra.recoveryHash;
      if (extra.password) s.password = extra.password;
    }
    return s;
  }

  function normalizeFatherName(raw) {
    return String(raw || "").toLowerCase().replace(/[^a-z]/g, "");
  }

  function fatherFormatError(raw) {
    var n = normalizeFatherName(raw);
    if (!n) return "Enter your father's first name and last name.";
    if (n.length < 6) return "Include both the first name and the last name, with no spaces.";
    return "";
  }

  function showRecoverError(msg) {
    $("recoverError").textContent = msg;
    $("recoverError").hidden = !msg;
  }

  function openRecoverModal() {
    closeOwnerMenu();
    $("recoverAsk").hidden = false;
    $("recoverReset").hidden = true;
    $("fatherInput").value = "";
    $("recoveredPassword").textContent = "";
    showRecoverError("");
    $("recoverModal").hidden = false;
    setTimeout(function () { $("fatherInput").focus(); }, 50);
  }

  function closeRecoverModal() {
    $("recoverModal").hidden = true;
    $("fatherInput").value = "";
    $("recoveredPassword").textContent = "";
  }

  async function tryRecover() {
    var raw = $("fatherInput").value;
    var fmt = fatherFormatError(raw);
    if (fmt) { showRecoverError(fmt); $("fatherInput").select(); return; }
    var stored = authSettings().recoveryHash;
    if (!stored) {
      showRecoverError("Recovery is not set up yet.");
      return;
    }
    var hash = await sha256(normalizeFatherName(raw));
    if (hash === null) {
      toast("This needs a secure page. Open the live site (https) or run a local server.");
      return;
    }
    if (hash !== stored) {
      showRecoverError("That name does not match. Check the spelling and type it with no spaces.");
      $("fatherInput").select();
      return;
    }
    var pw = authSettings().password || "";
    if (!pw) {
      showRecoverError("The name matched, but no security key is stored to show.");
      return;
    }
    $("recoveredPassword").textContent = pw;
    $("recoverAsk").hidden = true;
    $("recoverReset").hidden = false;
  }

  function unlockFromRecovery() {
    storeSet("sessionStorage", SESSION_KEY, "1");
    closeRecoverModal();
    openEditor();
  }

  $("forgotPwBtn").addEventListener("click", function (e) {
    e.stopPropagation();
    openRecoverModal();
  });
  $("recoverCancel").addEventListener("click", closeRecoverModal);
  $("recoverResetCancel").addEventListener("click", closeRecoverModal);
  $("recoverSubmit").addEventListener("click", tryRecover);
  $("recoverUnlock").addEventListener("click", unlockFromRecovery);
  $("fatherInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") tryRecover();
  });
  $("recoverModal").addEventListener("click", function (e) {
    if (e.target === this) closeRecoverModal();
  });

  /* ---------- draft handling ---------- */
  function loadDraft() {
    var raw = storeGet("localStorage", DRAFT_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  var saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      storeSet("localStorage", DRAFT_KEY, JSON.stringify(working));
    }, 350);
  }
  var renderTimer = null;
  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(function () { renderAll(working); }, 250);
  }
  function onEdit() { scheduleRender(); scheduleSave(); }

  /* ---------- download data.js ---------- */
  function downloadDataJs() {
    var header =
      "/* ============================================================\n" +
      "   PORTFOLIO CONTENT — this file is the ONLY place content lives.\n" +
      "   To update the live site: use the hidden editor (profile icon\n" +
      "   → security key), click \"Download data.js\", then replace this file\n" +
      "   in your GitHub repo. No other file ever needs to change.\n" +
      "   ============================================================ */\n";
    var body = "const PORTFOLIO_DATA = " + JSON.stringify(working || DATA, null, 2) + ";\n";
    var blob = new Blob([header + body], { type: "text/javascript" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "data.js";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    toast("data.js downloaded. Upload it to your GitHub repo (replace the old one) to publish.");
  }
  $("editorSave").addEventListener("click", saveAndLock);
  $("editorDownload").addEventListener("click", downloadDataJs);

  /* ============================================================
     EDITOR UI (schema-driven)
     ============================================================ */
  var TABS = [
    { id: "profile", label: "Profile" },
    { id: "about", label: "About" },
    { id: "metrics", label: "Metrics" },
    { id: "skills", label: "Skills" },
    { id: "experience", label: "Experience" },
    { id: "projects", label: "Work" },
    { id: "education", label: "Education" },
    { id: "security", label: "Password" }
  ];
  var activeTab = "profile";

  function openEditor() {
    if (!working) {
      var draft = loadDraft();
      working = draft || clone(DATA);
      if (draft) renderAll(working);
    }
    $("editor").hidden = false;
    renderTabs();
    renderEditorTab(activeTab);
  }
  $("editorClose").addEventListener("click", function () { $("editor").hidden = true; });

  function renderTabs() {
    $("editorTabs").innerHTML = TABS.map(function (t) {
      return "<button class=\"editor__tab" + (t.id === activeTab ? " is-active" : "") + "\" data-tab=\"" + t.id + "\">" + t.label + "</button>";
    }).join("");
  }
  $("editorTabs").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-tab]");
    if (!btn) return;
    activeTab = btn.getAttribute("data-tab");
    renderTabs();
    renderEditorTab(activeTab);
  });

  /* small form builders */
  function fieldHtml(label, value, key, textarea) {
    return "<label class=\"ed-field\"><span>" + esc(label) + "</span>" +
      (textarea
        ? "<textarea data-key=\"" + key + "\">" + esc(value) + "</textarea>"
        : "<input type=\"text\" data-key=\"" + key + "\" value=\"" + esc(value) + "\" />") +
      "</label>";
  }
  function itemBar(i, total) {
    return "<div class=\"ed-item__bar\">" +
      (i > 0 ? "<button class=\"ed-mini\" data-act=\"up\" data-i=\"" + i + "\">↑ up</button>" : "") +
      (i < total - 1 ? "<button class=\"ed-mini\" data-act=\"down\" data-i=\"" + i + "\">↓ down</button>" : "") +
      "<button class=\"ed-mini ed-mini--danger\" data-act=\"del\" data-i=\"" + i + "\">✕ remove</button>" +
      "</div>";
  }

  function renderEditorTab(tab) {
    var body = $("editorBody");
    var html = "";

    if (tab === "profile") {
      var p = working.profile;
      html += "<p class=\"ed-note\">Your photo and résumé are files in the repo — to change them, upload a new <b>profile.jpg</b> / <b>resume.pdf</b> to GitHub with the same names.</p>";
      html += fieldHtml("Name", p.name, "profile.name");
      html += fieldHtml("Title", p.title, "profile.title");
      html += fieldHtml("Headline (big hero line)", p.tagline, "profile.tagline", true);
      html += fieldHtml("Sub-headline", p.subline, "profile.subline", true);
      html += fieldHtml("Location", p.location, "profile.location");
      html += fieldHtml("Public email (shown on site)", p.email, "profile.email");
      html += fieldHtml("Phone (blank to hide)", p.phone, "profile.phone");
      html += fieldHtml("LinkedIn URL", p.linkedin, "profile.linkedin");
      html += fieldHtml("Contact-form deliveries go to", p.formEmail, "profile.formEmail");
    }

    if (tab === "about") {
      html += "<p class=\"ed-note\">Each box is one paragraph.</p>";
      working.about.forEach(function (par, i) {
        html += "<div class=\"ed-item\">" + itemBar(i, working.about.length) +
          "<label class=\"ed-field\"><span>Paragraph " + (i + 1) + "</span><textarea data-list=\"about\" data-i=\"" + i + "\">" + esc(par) + "</textarea></label></div>";
      });
      html += "<button class=\"ed-mini ed-add\" data-act=\"add\" data-list=\"about\">+ Add paragraph</button>";
    }

    if (tab === "metrics") {
      html += "<p class=\"ed-note\">The green ledger strip under your intro. Value = the big number, Delta = the small green tag, Label = the caption.</p>";
      working.metrics.forEach(function (m, i) {
        html += "<div class=\"ed-item\">" + itemBar(i, working.metrics.length) +
          fieldHtml("Value", m.value, "metrics." + i + ".value") +
          fieldHtml("Delta tag", m.delta, "metrics." + i + ".delta") +
          fieldHtml("Label", m.label, "metrics." + i + ".label") + "</div>";
      });
      html += "<button class=\"ed-mini ed-add\" data-act=\"add\" data-list=\"metrics\">+ Add metric</button>";
    }

    if (tab === "skills") {
      html += "<p class=\"ed-note\">One skill per line inside each category.</p>";
      working.skills.forEach(function (cat, i) {
        html += "<div class=\"ed-item\">" + itemBar(i, working.skills.length) +
          fieldHtml("Category", cat.category, "skills." + i + ".category") +
          "<label class=\"ed-field\"><span>Skills (one per line)</span><textarea data-lines=\"skills." + i + ".items\">" + esc(cat.items.join("\n")) + "</textarea></label></div>";
      });
      html += "<button class=\"ed-mini ed-add\" data-act=\"add\" data-list=\"skills\">+ Add category</button>";
    }

    if (tab === "experience") {
      working.experience.forEach(function (r, i) {
        html += "<div class=\"ed-item\">" + itemBar(i, working.experience.length) +
          fieldHtml("Company", r.company, "experience." + i + ".company") +
          fieldHtml("Role", r.role, "experience." + i + ".role") +
          fieldHtml("Period", r.period, "experience." + i + ".period") +
          fieldHtml("Location (optional)", r.location, "experience." + i + ".location") +
          "<label class=\"ed-field\"><span>Bullets (one per line)</span><textarea data-lines=\"experience." + i + ".bullets\" style=\"min-height:150px\">" + esc(r.bullets.join("\n")) + "</textarea></label></div>";
      });
      html += "<button class=\"ed-mini ed-add\" data-act=\"add\" data-list=\"experience\">+ Add role</button>";
    }

    if (tab === "projects") {
      html += "<p class=\"ed-note\">\"Selected work\" cards. Remove all of them and the section disappears from the site automatically.</p>";
      working.projects.forEach(function (w, i) {
        html += "<div class=\"ed-item\">" + itemBar(i, working.projects.length) +
          fieldHtml("Title", w.title, "projects." + i + ".title") +
          fieldHtml("Description", w.description, "projects." + i + ".description", true) +
          "<label class=\"ed-field\"><span>Tags (one per line)</span><textarea data-lines=\"projects." + i + ".tags\">" + esc((w.tags || []).join("\n")) + "</textarea></label>" +
          fieldHtml("Link (optional)", w.link, "projects." + i + ".link") + "</div>";
      });
      html += "<button class=\"ed-mini ed-add\" data-act=\"add\" data-list=\"projects\">+ Add card</button>";
    }

    if (tab === "education") {
      working.education.forEach(function (e2, i) {
        html += "<div class=\"ed-item\">" + itemBar(i, working.education.length) +
          fieldHtml("School", e2.school, "education." + i + ".school") +
          fieldHtml("Degree", e2.degree, "education." + i + ".degree") +
          fieldHtml("Period", e2.period, "education." + i + ".period") +
          fieldHtml("Location", e2.location, "education." + i + ".location") + "</div>";
      });
      html += "<button class=\"ed-mini ed-add\" data-act=\"add\" data-list=\"education\">+ Add entry</button>";
    }

    if (tab === "security") {
      html += "<p class=\"ed-note\">This password gates the editor UI. Real protection is your GitHub login. After changing these, click <b>Save</b> so they still work when the editor is locked.</p>";
      html += "<label class=\"ed-field\"><span>New password</span><input type=\"password\" id=\"newPw\" placeholder=\"Choose a new password\" /></label>";
      html += "<button class=\"ed-mini ed-add\" id=\"setPwBtn\">Set new password</button>";
      html += "<p class=\"ed-note\" style=\"margin-top:22px\">Forgot-password recovery. Type the father's first and last name together, no spaces (example: <span class=\"mono\">rameshkumar</span>).</p>";
      html += "<label class=\"ed-field\"><span>Father's full name (no spaces)</span><input type=\"text\" id=\"fatherNameSet\" placeholder=\"firstnamelastname\" spellcheck=\"false\" /></label>";
      html += "<button class=\"ed-mini ed-add\" id=\"setRecoveryBtn\">Save recovery name</button>";
    }

    body.innerHTML = html;

    if (tab === "security") {
      $("setPwBtn").addEventListener("click", async function () {
        var v = $("newPw").value.trim();
        if (v.length < 4) { toast("Use at least 4 characters."); return; }
        var h = await sha256(v);
        if (!h) { toast("The editor needs a secure page (https or localhost)."); return; }
        if (!working.settings) working.settings = {};
        working.settings.passwordHash = h;
        working.settings.password = v;
        onEdit();
        $("newPw").value = "";
        toast("Password updated. Click Save so it still works after lock.");
      });
      $("setRecoveryBtn").addEventListener("click", async function () {
        var raw = $("fatherNameSet").value;
        var n = normalizeFatherName(raw);
        var fmt = fatherFormatError(raw);
        if (fmt) { toast(fmt); return; }
        var h = await sha256(n);
        if (!h) { toast("The editor needs a secure page (https or localhost)."); return; }
        if (!working.settings) working.settings = {};
        working.settings.recoveryHash = h;
        onEdit();
        $("fatherNameSet").value = "";
        toast("Recovery name saved. Click Save so Forgot password still works after lock.");
      });
    }
  }

  /* one delegated listener for all editor inputs */
  $("editorBody").addEventListener("input", function (e) {
    var t = e.target;
    if (t.dataset.key) { setPath(t.dataset.key, t.value); onEdit(); }
    else if (t.dataset.lines) {
      setPath(t.dataset.lines, t.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean));
      onEdit();
    } else if (t.dataset.list && t.dataset.i != null) {
      working[t.dataset.list][Number(t.dataset.i)] = t.value;
      onEdit();
    }
  });

  /* add / remove / reorder buttons */
  var EMPTY = {
    about: function () { return ""; },
    metrics: function () { return { value: "", delta: "", label: "" }; },
    skills: function () { return { category: "New category", items: [] }; },
    experience: function () { return { company: "", role: "", period: "", location: "", bullets: [] }; },
    projects: function () { return { title: "", description: "", tags: [], link: "" }; },
    education: function () { return { school: "", degree: "", period: "", location: "" }; }
  };
  $("editorBody").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    if (act === "add") {
      var list = btn.getAttribute("data-list");
      working[list].push(EMPTY[list]());
      onEdit();
      renderEditorTab(activeTab);
      return;
    }
    var i = Number(btn.getAttribute("data-i"));
    var arrName = ({ about: "about", metrics: "metrics", skills: "skills", experience: "experience", projects: "projects", education: "education" })[activeTab];
    if (!arrName) return;
    var arr = working[arrName];
    if (act === "del") { arr.splice(i, 1); }
    if (act === "up" && i > 0) { var a = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = a; }
    if (act === "down" && i < arr.length - 1) { var b = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = b; }
    onEdit();
    renderEditorTab(activeTab);
  });

  function setPath(path, value) {
    var parts = path.split(".");
    var obj = working;
    for (var i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
    obj[parts[parts.length - 1]] = value;
  }

  /* ============================================================
     BOOT
     ============================================================ */
  renderAll(DATA);
  initForm();
  showEditMenu();

  /* if the owner already unlocked this session and has a draft, restore it */
  if (isUnlocked()) {
    var draft = loadDraft();
    if (draft) { working = draft; renderAll(working); }
  }
})();
