/* CareerMitra — sign-in page behaviour. */
(function () {
  var googleBtn = document.getElementById("google-signin");
  var googleLabel = document.getElementById("google-label");
  var previewBtn = document.getElementById("preview-btn");
  var errorEl = document.getElementById("auth-error");
  var setupNote = document.getElementById("setup-note");

  var DASHBOARD = "app/dashboard.html";

  function showError(message) {
    errorEl.textContent = message;
    errorEl.classList.remove("hidden");
  }

  function clearError() {
    errorEl.textContent = "";
    errorEl.classList.add("hidden");
  }

  function busy(isBusy, label) {
    googleBtn.disabled = isBusy;
    googleLabel.textContent = isBusy ? label : "Continue with Google";
  }

  /* Plain-language messages. No error codes reach the person signing in. */
  function friendlyError(err) {
    var code = (err && err.code) || "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return "Sign-in was closed before it finished. Try again when you are ready.";
    }
    if (code === "auth/network-request-failed") {
      return "We could not reach Google. Check your connection and try again.";
    }
    if (code === "auth/unauthorized-domain") {
      return "This web address is not allowed to sign in yet. Add it to the authorised domains in your Firebase project.";
    }
    if (code === "auth/operation-not-allowed") {
      return "Google sign-in is switched off in this Firebase project. Turn it on under Authentication → Sign-in method.";
    }
    if (code === "auth/invalid-api-key" || code === "auth/api-key-not-valid") {
      return "The Firebase API key does not look right. Check the config in assets/js/firebase.js.";
    }
    return "Something went wrong while signing in. Please try again.";
  }

  /* Firebase setup is resolved asynchronously, so the button state is decided
     once the config has actually been checked. */
  (async function () {
    var configured = window.CMFirebase ? await window.CMFirebase.init() : false;

    if (!configured) {
      googleBtn.disabled = true;
      setupNote.hidden = false;
      return;
    }

    /* Already signed in? Go straight to the app. */
    window.CMFirebase.onAuth(function (user) {
      if (user) window.location.replace(DASHBOARD);
    });
  })();

  googleBtn.addEventListener("click", async function () {
    clearError();
    busy(true, "Signing you in…");
    try {
      var user = await window.CMStore.signIn();
      /* signInWithGoogle resolves null when it fell back to a redirect. */
      if (user) window.location.replace(DASHBOARD);
    } catch (err) {
      busy(false);
      showError(friendlyError(err));
    }
  });

  previewBtn.addEventListener("click", function () {
    window.CMStore.usePreview();
    window.location.href = DASHBOARD;
  });
})();
