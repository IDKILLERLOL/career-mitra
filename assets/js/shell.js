/* CareerMitra — app shell.
 *
 * Renders the stage-aware navigation rail (desktop) and tab bar (mobile) so
 * every signed-in page shares one navigation. The nav literally grows with the
 * life stage: Child 3 items → Student 4 → Young Pro / Adult 5 (UI/UX plan §3.2).
 */
(function () {
  function navItems(profile) {
    var stage = CMStore.getStage(profile && profile.stage);
    return stage.nav.map(function (key) {
      var meta = CMStore.NAV_META[key];
      return {
        key: key,
        label: meta.label,
        icon: meta.icon,
        href: meta.href,
        built: CMStore.BUILT.indexOf(key) !== -1,
      };
    });
  }

  function railMarkup(profile, active) {
    var stage = CMStore.getStage(profile.stage);
    var items = navItems(profile);

    var links = items
      .map(function (item) {
        var current = item.key === active ? ' aria-current="page"' : "";
        var soon = item.built
          ? ""
          : '<span class="ml-auto font-label text-label-sm cm-muted">Soon</span>';
        var attrs = item.built
          ? ' href="' + item.href + '"'
          : ' href="#" aria-disabled="true" data-soon="' + CMUI.escapeHtml(item.label) + '"';
        return (
          '<li><a' + attrs + current +
          ' class="cm-nav-item' + (item.built ? "" : " opacity-60") + '">' +
          '<span class="material-symbols-outlined text-headline-md"' +
          (item.key === active ? ' data-fill="1"' : "") +
          ' aria-hidden="true">' + item.icon + "</span>" +
          '<span class="font-label text-label-lg">' + CMUI.escapeHtml(item.label) + "</span>" +
          soon +
          "</a></li>"
        );
      })
      .join("");

    return (
      '<div class="flex flex-col gap-2xl">' +
        '<a href="../index.html" class="flex items-center gap-sm px-sm">' +
          '<span class="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">explore</span>' +
          '<span class="font-headline text-headline-md cm-text">CareerMitra</span>' +
        "</a>" +
        '<div class="px-sm">' +
          '<span role="status" class="cm-pill">' +
            '<span class="cm-dot cm-stage-' + stage.id + '" aria-hidden="true"></span>' +
            '<span class="font-label text-label-md">' + CMUI.escapeHtml(stage.label) + "</span>" +
          "</span>" +
        "</div>" +
        '<nav aria-label="Primary">' +
          '<ul class="flex flex-col gap-xs">' + links + "</ul>" +
        "</nav>" +
      "</div>" +
      '<a href="profile.html"' + (active === "profile" ? ' aria-current="page"' : "") +
        ' class="min-h-5xl p-sm rounded-md border cm-border cm-surface hover:border-[color:var(--primary)] flex items-center gap-md' +
        (active === "profile" ? " cm-primary-soft" : "") + '">' +
        CMUI.avatar(profile, "w-10 h-10") +
        '<div class="min-w-0">' +
          '<p class="font-label text-label-md cm-text truncate">' +
            CMUI.escapeHtml(profile.displayName || "Your profile") +
          "</p>" +
          '<p class="font-label text-label-sm cm-muted">' +
            (profile.xp || 0).toLocaleString("en-IN") + " XP</p>" +
        "</div>" +
      "</a>"
    );
  }

  function tabbarMarkup(profile, active) {
    var items = navItems(profile);
    return (
      '<ul class="flex items-stretch w-full">' +
      items
        .map(function (item) {
          var current = item.key === active ? ' aria-current="page"' : "";
          var attrs = item.built
            ? ' href="' + item.href + '"'
            : ' href="#" aria-disabled="true" data-soon="' + CMUI.escapeHtml(item.label) + '"';
          var tone = item.key === active ? "cm-ink" : "cm-muted";
          return (
            '<li class="flex-1 min-w-0">' +
              "<a" + attrs + current +
              ' class="flex flex-col items-center justify-center gap-xs min-h-[56px] px-xs rounded-sm ' +
              (item.key === active ? "cm-primary-soft " : "") + tone + '">' +
                '<span class="material-symbols-outlined text-headline-md"' +
                (item.key === active ? ' data-fill="1"' : "") +
                ' aria-hidden="true">' + item.icon + "</span>" +
                '<span class="font-label text-label-sm truncate">' + CMUI.escapeHtml(item.label) + "</span>" +
              "</a>" +
            "</li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  /* A "Soon" section is honestly labelled rather than silently dead. */
  function wireSoonLinks() {
    document.querySelectorAll('[data-soon]').forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        CMUI.toast(link.getAttribute("data-soon") + " is coming in the next build.");
      });
    });
  }

  window.CMShell = {
    mount: function (options) {
      var profile = options.profile;
      var active = options.active;

      var rail = document.getElementById("cm-rail");
      if (rail) rail.innerHTML = railMarkup(profile, active);

      var tabbar = document.getElementById("cm-tabbar");
      if (tabbar) tabbar.innerHTML = tabbarMarkup(profile, active);

      wireSoonLinks();

      /* Preview mode is stated plainly wherever it applies. */
      var banner = document.getElementById("cm-preview-banner");
      if (banner && CMStore.isPreview()) {
        banner.hidden = false;
      }
    },
  };
})();
