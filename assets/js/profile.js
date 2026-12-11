/* CareerMitra — profile (P-01) with inline editing. */
(function () {
  var el = function (id) {
    return document.getElementById(id);
  };

  var profile = null;
  var draft = null; // working copy while editing

  /* ---- View ---------------------------------------------------------------- */

  function renderView() {
    var stage = CMStore.getStage(profile.stage);

    el("profile-avatar").innerHTML = CMUI.avatar(profile, "w-6xl h-6xl");

    el("profile-name").textContent = profile.displayName || "Add your name";
    el("profile-meta").textContent =
      [profile.subRole, profile.city].filter(Boolean).join(" · ") || "Tell us what you are working on";

    el("profile-xp").textContent = (profile.xp || 0).toLocaleString("en-IN") + " XP";
    el("profile-streak").textContent = (profile.streak || 0) + "-day streak";

    el("detail-stage").textContent = stage.label;
    el("detail-email").textContent = profile.email || "Not connected";
    el("detail-subrole").textContent = profile.subRole || "Not added yet";
    el("detail-bio").textContent = profile.bio || "Not added yet";

    var skills = profile.skills || [];
    el("detail-skills").innerHTML = skills.length
      ? '<ul class="flex flex-wrap gap-sm">' +
        skills
          .map(function (skill) {
            return '<li class="cm-pill"><span class="font-label text-label-md">' + CMUI.escapeHtml(skill) + "</span></li>";
          })
          .join("") +
        "</ul>"
      : '<p class="font-body text-body-md cm-muted">No skills yet. Edit your profile to add a few.</p>';

    el("stage-preview-title").textContent = "You are a " + stage.label;
    el("stage-have").innerHTML = stage.nav
      .map(function (key) {
        var meta = CMStore.NAV_META[key];
        return (
          '<li class="flex items-center gap-sm">' +
            '<span class="material-symbols-outlined text-headline-md cm-success-ink" aria-hidden="true">check</span>' +
            "<span>" + CMUI.escapeHtml(meta.label) + "</span>" +
          "</li>"
        );
      })
      .join("");

    el("account-note").textContent = CMStore.isPreview()
      ? "You are exploring in preview mode. Sign in to save this profile to your account."
      : "Signed in as " + (profile.email || "your Google account") + ".";

    el("signout-btn").textContent = CMStore.isPreview() ? "Leave preview" : "Sign out";

    syncThemeButtons();
  }

  function syncThemeButtons() {
    var current = CMTheme.get();
    document.querySelectorAll("[data-theme-choice]").forEach(function (button) {
      var active = button.getAttribute("data-theme-choice") === current;
      button.setAttribute("aria-checked", active ? "true" : "false");
      button.style.borderColor = active ? "var(--primary)" : "";
      button.style.borderWidth = active ? "2px" : "";
      button.classList.toggle("cm-primary-soft", active);
    });
  }

  /* ---- Edit ---------------------------------------------------------------- */

  function stageCards(selected) {
    return CMStore.STAGES.map(function (stage) {
      var active = stage.id === selected;
      return (
        '<button type="button" role="radio" aria-checked="' + (active ? "true" : "false") + '" ' +
        'data-stage="' + stage.id + '" ' +
        'class="min-h-5xl p-lg rounded-md border cm-surface text-left hover:[border-color:var(--primary)]" ' +
        'style="border-color:' + (active ? "var(--primary)" : "var(--border)") + ';border-width:' + (active ? "2px" : "1px") + '">' +
          '<div class="flex items-center gap-sm">' +
            '<span class="cm-dot" style="background-color:var(' + stage.accentVar + ')"></span>' +
            '<span class="font-headline text-headline-sm cm-text">' + CMUI.escapeHtml(stage.label) + "</span>" +
          "</div>" +
          '<p class="font-body text-body-md cm-muted mt-xs">' + CMUI.escapeHtml(stage.blurb) + "</p>" +
        "</button>"
      );
    }).join("");
  }

  /* Stage switching is shown as a preview of gains, keeps and pauses — never a
     silent toggle (UI/UX plan §3.4). */
  function renderStagePreview(fromId, toId) {
    var box = el("stage-change-preview");
    if (fromId === toId) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }

    var from = CMStore.getStage(fromId);
    var to = CMStore.getStage(toId);

    var gain = to.nav.filter(function (key) {
      return from.nav.indexOf(key) === -1;
    });
    var pause = from.nav.filter(function (key) {
      return to.nav.indexOf(key) === -1;
    });

    function list(keys) {
      return keys
        .map(function (key) {
          return "<li>• " + CMUI.escapeHtml(CMStore.NAV_META[key].label) + "</li>";
        })
        .join("");
    }

    box.hidden = false;
    box.innerHTML =
      '<p class="font-headline text-headline-sm cm-text">Switching to ' + CMUI.escapeHtml(to.label) + "</p>" +
      (gain.length
        ? '<div><p class="font-label text-label-md cm-text">You will gain</p>' +
          '<ul class="font-body text-body-md cm-muted">' + list(gain) + "</ul></div>"
        : "") +
      '<div><p class="font-label text-label-md cm-text">You will keep</p>' +
        '<ul class="font-body text-body-md cm-muted">' +
          "<li>• All goals, XP and history</li>" +
          "<li>• Every saved search and note</li>" +
        "</ul></div>" +
      (pause.length
        ? '<div><p class="font-label text-label-md cm-text">You will pause</p>' +
          '<ul class="font-body text-body-md cm-muted">' + list(pause) + "</ul>" +
          '<p class="font-body text-body-md cm-muted mt-xs">Your data is kept, not deleted.</p></div>'
        : "");
  }

  function parseSkills(value) {
    return String(value || "")
      .split(",")
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean)
      .slice(0, 20);
  }

  function renderSkillsPreview() {
    var skills = parseSkills(el("field-skills").value);
    el("skills-preview").innerHTML = skills
      .map(function (skill) {
        return '<span class="cm-pill"><span class="font-label text-label-md">' + CMUI.escapeHtml(skill) + "</span></span>";
      })
      .join("");
  }

  function enterEdit(focusStage) {
    draft = Object.assign({}, profile, { skills: (profile.skills || []).slice() });

    el("field-name").value = draft.displayName || "";
    el("field-subrole").value = draft.subRole || "";
    el("field-city").value = draft.city || "";
    el("field-bio").value = draft.bio || "";
    el("field-skills").value = draft.skills.join(", ");

    el("bio-count").textContent = String((draft.bio || "").length);
    renderSkillsPreview();

    el("stage-choices").innerHTML = stageCards(draft.stage);
    renderStagePreview(draft.stage, draft.stage);

    el("save-target").textContent = CMStore.isPreview()
      ? "Saved on this device only. Sign in to save it to your account."
      : "Saved to your account in Firestore.";

    el("profile-view").hidden = true;
    el("profile-edit").hidden = false;
    el("edit-btn").textContent = "Cancel";

    if (focusStage) {
      el("stage-choices").scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      el("field-name").focus();
    }
  }

  function exitEdit() {
    el("profile-edit").hidden = true;
    el("profile-view").hidden = false;
    el("edit-btn").textContent = "Edit profile";
    draft = null;
  }

  async function save(event) {
    event.preventDefault();

    var name = el("field-name").value.trim();
    if (!name) {
      CMUI.toast("Please add your name first.", "error");
      el("field-name").focus();
      return;
    }

    var patch = {
      displayName: name,
      subRole: el("field-subrole").value.trim(),
      city: el("field-city").value.trim(),
      bio: el("field-bio").value.trim(),
      skills: parseSkills(el("field-skills").value),
      stage: draft.stage,
    };

    var saveBtn = el("save-btn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving…";

    try {
      profile = await CMStore.saveProfile(patch);
      renderView();
      exitEdit();
      CMShell.mount({ profile: profile, active: "profile" });
      CMUI.toast("Saved. Your profile is up to date.");
    } catch (err) {
      console.error(err);
      CMUI.toast("We could not save that. Check your connection and try again.", "error");
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save changes";
    }
  }

  /* ---- Wiring -------------------------------------------------------------- */

  function wire() {
    el("edit-btn").addEventListener("click", function () {
      if (el("profile-edit").hidden) {
        enterEdit(false);
      } else {
        exitEdit();
      }
    });

    el("change-stage-btn").addEventListener("click", function () {
      enterEdit(true);
    });

    el("cancel-btn").addEventListener("click", exitEdit);
    el("profile-form").addEventListener("submit", save);

    el("field-bio").addEventListener("input", function () {
      el("bio-count").textContent = String(el("field-bio").value.length);
    });

    el("field-skills").addEventListener("input", renderSkillsPreview);

    /* Stage radio cards */
    el("stage-choices").addEventListener("click", function (event) {
      var card = event.target.closest("[data-stage]");
      if (!card) return;
      var next = card.getAttribute("data-stage");
      var previous = draft.stage;
      draft.stage = next;
      el("stage-choices").innerHTML = stageCards(next);
      renderStagePreview(previous, next);
    });

    /* Theme */
    document.querySelectorAll("[data-theme-choice]").forEach(function (button) {
      button.addEventListener("click", async function () {
        var theme = button.getAttribute("data-theme-choice");
        CMTheme.set(theme);
        syncThemeButtons();
        try {
          profile = await CMStore.saveProfile({ theme: theme });
        } catch (err) {
          /* Theme still applies locally; persistence is best-effort. */
        }
      });
    });

    /* Sign out */
    el("signout-btn").addEventListener("click", async function () {
      var button = el("signout-btn");
      button.disabled = true;
      button.textContent = "Signing out…";
      try {
        await CMStore.signOut();
      } finally {
        window.location.href = "../login.html";
      }
    });
  }

  /* ---- Boot ---------------------------------------------------------------- */

  async function boot() {
    var state = await CMStore.ready();

    if (!state.preview && !state.user) {
      window.location.replace("../login.html");
      return;
    }

    profile = state.profile || CMStore.emptyProfile();

    renderView();
    wire();
    CMShell.mount({ profile: profile, active: "profile" });
  }

  document.addEventListener("DOMContentLoaded", function () {
    boot().catch(function (err) {
      console.error(err);
      CMUI.toast("Something went wrong loading your profile.", "error");
    });
  });
})();
