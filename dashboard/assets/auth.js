/* Invite-only magic-link sign-in via Supabase Auth.
 *
 * Loaded only when the build baked window.SUPABASE_CONFIG (publishable key
 * present). Fail-open: any missing piece leaves the dashboard untouched.
 * Sign-ups are disabled server-side; shouldCreateUser:false means links go
 * only to accounts already invited via the Supabase dashboard. */
(function () {
  var cfg = window.SUPABASE_CONFIG;
  var root = document.getElementById("auth-root");
  if (!cfg || !cfg.url || !cfg.key || !root || !window.SMSupabase) return;

  var sb = window.SMSupabase;  // shared client — see assets/supabase-client.js

  var signinBtn = document.getElementById("auth-signin");
  var headerForm = document.getElementById("auth-form");
  var userBox = document.getElementById("auth-user");
  var emailLabel = document.getElementById("auth-email-label");
  var signoutBtn = document.getElementById("auth-signout");

  var MSG = {
    sent: "Link sent — check your inbox.",
    notInvited: "No account for this email — access is invite-only.",
    rateLimited: "Please wait a minute and try again.",
    expired: "Link expired — request a new one.",
    error: "Sign-in failed. Try again.",
  };

  function setStatus(statusEl, key) {
    if (statusEl) statusEl.textContent = key ? MSG[key] : "";
  }

  function render(session) {
    var signedIn = !!(session && session.user);
    /* Read by the scripts that only act for an account (stops.js), so it is set
     * before the event that wakes them. */
    window.SM_SIGNED_IN = signedIn;
    document.dispatchEvent(new CustomEvent("sm:auth-changed"));
    signinBtn.hidden = signedIn;
    userBox.hidden = !signedIn;
    emailLabel.textContent = signedIn ? (session.user.email || "") : "";
    if (signedIn) headerForm.hidden = true;
  }

  signinBtn.addEventListener("click", function () {
    headerForm.hidden = !headerForm.hidden;
    if (!headerForm.hidden) {
      var inp = headerForm.querySelector(".auth-email");
      if (inp) inp.focus();
    }
  });

  // The header's magic-link form.
  var forms = Array.prototype.slice.call(document.querySelectorAll(".auth-form"));
  forms.forEach(function (form) {
    var emailInput = form.querySelector(".auth-email");
    var sendBtn = form.querySelector(".auth-send");
    var statusEl = form.querySelector(".auth-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sendBtn) sendBtn.disabled = true;
      setStatus(statusEl, null);
      sb.auth
        .signInWithOtp({
          email: emailInput.value.trim(),
          options: {
            shouldCreateUser: false,
            emailRedirectTo: window.location.origin + window.location.pathname,
          },
        })
        .then(function (res) {
          if (!res.error) { setStatus(statusEl, "sent"); return; }
          if (res.error.status === 429) setStatus(statusEl, "rateLimited");
          else if (/signup|not allowed|not found/i.test(res.error.message || "")) setStatus(statusEl, "notInvited");
          else setStatus(statusEl, "error");
        })
        .catch(function () { setStatus(statusEl, "error"); })
        .then(function () { if (sendBtn) sendBtn.disabled = false; });
    });
  });

  signoutBtn.addEventListener("click", function () {
    sb.auth.signOut().catch(function () {});
  });

  /* Sign-out reloads the page, so nothing personal (stars, stop markers, the
   * book lock, the email) can be left behind by a script that missed the event.
   *
   * Reload rules, both load-bearing:
   *   - only on SIGNED_OUT with a session seen earlier in this page's life.
   *     A signed-out load fires INITIAL_SESSION(null), and older supabase-js
   *     builds could emit SIGNED_OUT there too: reloading on a null session
   *     alone would be an infinite reload loop for every visitor.
   *   - navigate to pathname+search, dropping any hash. A magic-link redirect
   *     arrives as #access_token=…; reloading with that hash intact would let
   *     detectSessionInUrl re-consume it and sign the user straight back in.
   *     replace() also keeps the signed-in view out of the back button. */
  var _hadSession = false;

  sb.auth.onAuthStateChange(function (event, session) {
    if (session && session.user) _hadSession = true;
    if (event === "SIGNED_OUT" && _hadSession) {
      window.location.replace(window.location.pathname + window.location.search);
      return;
    }
    render(session);
  });

  /* A failed magic-link redirect (expired/invalid link) comes back with
   * #error=…&error_code=… in the URL instead of a session. */
  var hash = window.location.hash || "";
  if (hash.indexOf("error=") !== -1) {
    if (headerForm) headerForm.hidden = false;
    var hs = headerForm ? headerForm.querySelector(".auth-status") : null;
    setStatus(hs, hash.indexOf("otp_expired") !== -1 ? "expired" : "error");
  }
})();
