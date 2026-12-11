/* CareerMitra — small shared UI helpers. */
(function () {
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /* Avatar: the Google photo when there is one, otherwise initials on a soft
     primary tile. Never a broken image. */
  function avatar(profile, sizeClass) {
    var size = sizeClass || "w-10 h-10";
    var name = (profile && profile.displayName) || "Your profile";
    if (profile && profile.photoURL) {
      return (
        '<img src="' + escapeHtml(profile.photoURL) + '" alt="" ' +
        'class="' + size + ' rounded-full object-cover shrink-0 cm-border border" ' +
        'referrerpolicy="no-referrer">'
      );
    }
    return (
      '<span class="' + size + ' rounded-full shrink-0 cm-primary-soft cm-on-primary-soft border cm-border ' +
      'flex items-center justify-center font-semibold text-label-md" aria-hidden="true">' +
      escapeHtml(initials(name)) +
      "</span>"
    );
  }

  /* Indian digit grouping: 1,25,000 — never 125,000. */
  function inr(value) {
    var n = Number(value) || 0;
    var s = Math.round(n).toString();
    var last3 = s.slice(-3);
    var rest = s.slice(0, -3);
    if (rest) rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return "₹" + (rest ? rest + "," : "") + last3;
  }

  function timeGreeting(date) {
    var h = (date || new Date()).getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }

  /* Human dates: "Today", "Yesterday", "3 days ago", then a real date.
     Never a raw ISO string in the interface. */
  function relative(value) {
    if (!value) return "Just now";
    var then = value instanceof Date ? value : new Date(value);
    if (isNaN(then.getTime())) return "Just now";

    var startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    var startOfThen = new Date(then);
    startOfThen.setHours(0, 0, 0, 0);

    var days = Math.round((startOfToday - startOfThen) / 86400000);
    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return days + " days ago";
    if (days < 30) {
      var weeks = Math.round(days / 7);
      return weeks + (weeks === 1 ? " week ago" : " weeks ago");
    }
    return then.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  /* One toast surface for the whole app. */
  var toastTimer = null;
  function toast(message, tone) {
    var el = document.getElementById("cm-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "cm-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.className =
        "fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 z-50 cm-surface border cm-border " +
        "cm-shadow-2 rounded-md px-lg py-md max-w-[90vw] text-center font-body text-body-md cm-text";
      document.body.appendChild(el);
    }
    el.textContent = message;
    if (tone === "error") {
      el.classList.add("cm-danger-ink");
      el.style.borderColor = "var(--danger)";
    } else {
      el.classList.remove("cm-danger-ink");
      el.style.borderColor = "";
    }
    el.style.opacity = "1";
    el.style.transition = "opacity 200ms ease-out";

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = "0";
    }, 3200);
  }

  window.CMUI = {
    escapeHtml: escapeHtml,
    initials: initials,
    avatar: avatar,
    inr: inr,
    timeGreeting: timeGreeting,
    relative: relative,
    toast: toast,
  };
})();
