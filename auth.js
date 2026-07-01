// ============================================================
// ForEval Cubage — Authentification et licences
// Version 1.9.1
// Rôle : connexion obligatoire, licence active, 3 appareils,
//        autorisation hors ligne pendant 30 jours,
//        réinitialisation et changement de mot de passe.
// ============================================================

(function () {
  "use strict";

  const AUTH_CACHE_KEY = "foreval_auth_cache_v1";
  const DEVICE_ID_KEY = "foreval_device_id_v1";
  const CURRENT_USER_EMAIL_KEY = "foreval_current_user_email";
  const DEFAULT_OFFLINE_DAYS = 30;
  const DEFAULT_MAX_DEVICES = 3;

  let supabaseClient = null;
  let authStarted = false;
  let authListenerStarted = false;

  function getConfig() {
    const cfg = window.FOREVAL_CONFIG || {};
    return {
      supabaseUrl: cfg.SUPABASE_URL,
      supabaseKey: cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_PUBLISHABLE_KEY,
      offlineDays: Number(cfg.OFFLINE_DAYS || DEFAULT_OFFLINE_DAYS),
      maxDevices: Number(cfg.MAX_DEVICES || DEFAULT_MAX_DEVICES)
    };
  }

  function todayYMD() {
    return new Date().toISOString().slice(0, 10);
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + Number(days || 0));
    return d;
  }

  function isPastYMD(ymd) {
    if (!ymd) return true;
    return String(ymd).slice(0, 10) < todayYMD();
  }

  function safeJsonParse(raw, fallback = null) {
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function generateUuidFallback() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === "x" ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function getDeviceId() {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : generateUuidFallback();
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  }

  function getDeviceType() {
    const ua = navigator.userAgent || "";
    const isIPad = /iPad/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isTablet = isIPad || /Tablet|Android(?!.*Mobile)/i.test(ua);
    const isPhone = /Mobi|iPhone|Android.*Mobile/i.test(ua);

    if (isTablet) return "tablette";
    if (isPhone) return "telephone";
    return "ordinateur";
  }

  function getDeviceName() {
    const type = getDeviceType();
    const platform = navigator.platform || "appareil";
    return `ForEval ${type} — ${platform}`;
  }

  function getAuthScreen() {
    return document.getElementById("forevalAuthScreen");
  }

  function injectAuthStyles() {
    if (document.getElementById("forevalAuthStyles")) return;

    const style = document.createElement("style");
    style.id = "forevalAuthStyles";
    style.textContent = `
      #forevalAuthScreen {
        min-height: 100vh;
        padding: calc(28px + env(safe-area-inset-top)) 16px 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        background:
          radial-gradient(circle at 20% 10%, rgba(255,255,255,.42), transparent 28%),
          linear-gradient(180deg, #f3f6f2 0%, #ffffff 100%);
        color: #17211b;
      }
      #forevalAuthScreen.hidden {
        display: none !important;
      }
      .foreval-auth-card {
        width: min(440px, 100%);
        background: rgba(255,255,255,.96);
        border: 1px solid #dde6dc;
        border-radius: 24px;
        padding: 22px;
        box-shadow: 0 14px 38px rgba(20,32,25,.12);
      }
      .foreval-auth-brand {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
      }
      .foreval-auth-brand img {
        width: 42px;
        height: 42px;
        object-fit: contain;
      }
      .foreval-auth-card h1 {
        margin: 0;
        color: #0E3B2E;
        font-size: 25px;
        line-height: 1.05;
        letter-spacing: -0.04em;
      }
      .foreval-auth-card p {
        margin: 6px 0 0;
        color: #647064;
        font-size: 14px;
        line-height: 1.35;
      }
      .foreval-auth-card label {
        display: block;
        font-weight: 850;
        font-size: 13px;
        margin: 13px 0 6px;
        color: #344339;
      }
      .foreval-auth-card input {
        width: 100%;
        padding: 13px 14px;
        border-radius: 14px;
        border: 1px solid #dde6dc;
        font-size: 16px;
        outline: none;
        background: #fff;
      }
      .foreval-auth-card input:focus {
        border-color: #0E3B2E;
        box-shadow: 0 0 0 4px rgba(31,107,69,.12);
      }
      .foreval-auth-primary {
        width: 100%;
        min-height: 48px;
        margin-top: 16px;
        border: 0;
        border-radius: 16px;
        padding: 13px 14px;
        background: linear-gradient(135deg, #0E3B2E, #268957);
        color: white;
        font-size: 16px;
        font-weight: 900;
        cursor: pointer;
      }
      .foreval-auth-primary:disabled {
        opacity: .58;
        cursor: wait;
      }
      .foreval-auth-linkbutton {
        width: 100%;
        margin-top: 10px;
        border: 0;
        background: transparent;
        color: #0E3B2E;
        font-size: 13px;
        font-weight: 900;
        text-decoration: underline;
        cursor: pointer;
        padding: 8px 4px;
      }
      .foreval-auth-recovery {
        margin-top: 14px;
        padding: 13px;
        border-radius: 16px;
        border: 1px dashed #cddbcc;
        background: #fbfcf8;
      }
      .foreval-auth-recovery.hidden {
        display: none !important;
      }
      .foreval-auth-recovery-title {
        margin: 0 0 8px;
        color: #0E3B2E;
        font-size: 14px;
        font-weight: 900;
      }
      .foreval-auth-status {
        margin-top: 12px;
        min-height: 20px;
        font-size: 13px;
        line-height: 1.35;
        color: #647064;
      }
      .foreval-auth-status.error {
        color: #b2372f;
        font-weight: 800;
      }
      .foreval-auth-status.success {
        color: #0E3B2E;
        font-weight: 800;
      }
      .foreval-auth-note {
        margin-top: 14px;
        padding: 11px 12px;
        border-radius: 16px;
        background: #E8F2EC;
        color: #0E3B2E;
        font-size: 12.5px;
        line-height: 1.35;
      }
      .foreval-auth-user-badge {
        color: rgba(255,255,255,.9);
        font-size: 12px;
        font-weight: 850;
        padding: 7px 9px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.25);
        background: rgba(255,255,255,.10);
        max-width: 220px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureAuthScreen() {
    injectAuthStyles();

    if (getAuthScreen()) return getAuthScreen();

    const screen = document.createElement("div");
    screen.id = "forevalAuthScreen";
    screen.innerHTML = `
      <div class="foreval-auth-card">
        <div class="foreval-auth-brand">
          <img src="symbole-foreval-cubage.png" alt="ForEval">
          <div>
            <h1>ForEval Cubage</h1>
            <p>Connexion professionnelle requise.</p>
          </div>
        </div>

        <form id="forevalLoginForm" autocomplete="on">
          <label for="forevalLoginEmail">Email</label>
          <input id="forevalLoginEmail" name="email" type="email" autocomplete="username" required>

          <label for="forevalLoginPassword">Mot de passe</label>
          <input id="forevalLoginPassword" name="password" type="password" autocomplete="current-password" required>

          <button id="forevalLoginButton" class="foreval-auth-primary" type="submit">
            Se connecter
          </button>

          <button id="forevalForgotPasswordButton" class="foreval-auth-linkbutton" type="button">
            Mot de passe oublié ?
          </button>

          <div id="forevalAuthStatus" class="foreval-auth-status"></div>
        </form>

        <div id="forevalPasswordRecoveryPanel" class="foreval-auth-recovery hidden">
          <div class="foreval-auth-recovery-title">Nouveau mot de passe</div>
          <label for="forevalNewPassword">Nouveau mot de passe</label>
          <input id="forevalNewPassword" type="password" autocomplete="new-password" minlength="8">

          <label for="forevalConfirmPassword">Confirmer le mot de passe</label>
          <input id="forevalConfirmPassword" type="password" autocomplete="new-password" minlength="8">

          <button id="forevalUpdatePasswordButton" class="foreval-auth-primary" type="button">
            Enregistrer le nouveau mot de passe
          </button>
        </div>

        <div class="foreval-auth-note">
          Licence nominative : accès autorisé sur 3 appareils maximum.
          L’application reste utilisable hors ligne pendant 30 jours après vérification de la licence.
        </div>
      </div>
    `;

    document.body.prepend(screen);

    const form = screen.querySelector("#forevalLoginForm");
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const email = String(screen.querySelector("#forevalLoginEmail").value || "").trim();
      const password = String(screen.querySelector("#forevalLoginPassword").value || "");

      if (!email || !password) {
        setStatus("Veuillez saisir votre email et votre mot de passe.", "error");
        return;
      }

      await signIn(email, password);
    });

    const forgotButton = screen.querySelector("#forevalForgotPasswordButton");
    if (forgotButton) {
      forgotButton.addEventListener("click", async function () {
        const email = String(screen.querySelector("#forevalLoginEmail").value || "").trim();
        await requestPasswordReset(email);
      });
    }

    const updatePasswordButton = screen.querySelector("#forevalUpdatePasswordButton");
    if (updatePasswordButton) {
      updatePasswordButton.addEventListener("click", updatePasswordFromRecovery);
    }

    return screen;
  }

  function appShellElements() {
    const appShell = document.getElementById("appShell");
    if (appShell) return [appShell];

    // Compatibilité avec l'index actuel, avant ajout de <div id="appShell">.
    return Array.from(document.querySelectorAll("header, nav, main"));
  }

  function lockApp() {
    document.body.classList.add("foreval-auth-pending");
    appShellElements().forEach(el => {
      el.dataset.forevalPreviousDisplay = el.style.display || "";
      el.style.display = "none";
    });
  }

  function unlockApp() {
    document.body.classList.remove("foreval-auth-pending");
    const authScreen = getAuthScreen();
    if (authScreen) authScreen.classList.add("hidden");

    appShellElements().forEach(el => {
      el.style.display = el.dataset.forevalPreviousDisplay || "";
    });

    addLogoutButton();

    if (typeof window.startForEvalCubage === "function") {
      window.startForEvalCubage();
    }
  }

  function setStatus(message, type) {
    const el = document.getElementById("forevalAuthStatus");
    if (!el) return;
    el.textContent = message || "";
    el.className = "foreval-auth-status" + (type ? ` ${type}` : "");
  }

  function setLoginLoading(isLoading) {
    const button = document.getElementById("forevalLoginButton");
    if (!button) return;
    button.disabled = !!isLoading;
    button.textContent = isLoading ? "Connexion en cours…" : "Se connecter";
  }


  function setPasswordLoading(isLoading) {
    const button = document.getElementById("forevalUpdatePasswordButton");
    if (!button) return;
    button.disabled = !!isLoading;
    button.textContent = isLoading ? "Enregistrement…" : "Enregistrer le nouveau mot de passe";
  }

  function recoveryRedirectUrl() {
    // Redirige vers la même page PWA, quelle que soit l'adresse GitHub Pages ou domaine personnalisé.
    return window.location.origin + window.location.pathname;
  }

  function showPasswordRecoveryPanel(message) {
    ensureAuthScreen();
    lockApp();

    const authScreen = getAuthScreen();
    if (authScreen) authScreen.classList.remove("hidden");

    const panel = document.getElementById("forevalPasswordRecoveryPanel");
    if (panel) panel.classList.remove("hidden");

    const loginPassword = document.getElementById("forevalLoginPassword");
    if (loginPassword) loginPassword.value = "";

    setStatus(message || "Choisissez un nouveau mot de passe.", "success");
  }

  function hidePasswordRecoveryPanel() {
    const panel = document.getElementById("forevalPasswordRecoveryPanel");
    if (panel) panel.classList.add("hidden");
  }


  function getAuthHashError() {
    const hash = String(window.location.hash || "").replace(/^#/, "");
    if (!hash) return null;

    const params = new URLSearchParams(hash);
    const error = params.get("error");
    const errorCode = params.get("error_code");
    const description = params.get("error_description");

    if (!error && !errorCode && !description) return null;

    let message = description || "Le lien de connexion ou de réinitialisation est invalide.";
    message = message.replace(/\+/g, " ");

    if (errorCode === "otp_expired" || /expired/i.test(message)) {
      message = "Le lien de réinitialisation du mot de passe est expiré ou a déjà été utilisé. Veuillez saisir votre email puis demander un nouveau lien avec “Mot de passe oublié ?”.";
    }

    return { error, errorCode, description, message };
  }

  function clearAuthHash() {
    if (!window.location.hash) return;
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
    } else {
      window.location.hash = "";
    }
  }

  async function requestPasswordReset(email) {
    try {
      const cleanEmail = String(email || "").trim();
      if (!cleanEmail) {
        setStatus("Saisissez d’abord votre email, puis cliquez sur “Mot de passe oublié ?”.", "error");
        return;
      }

      setStatus("Envoi de l’email de réinitialisation…");

      const client = getSupabaseClient();
      const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: recoveryRedirectUrl()
      });

      if (error) throw error;

      setStatus("Email envoyé. Ouvrez le lien reçu pour choisir un nouveau mot de passe.", "success");
    } catch (error) {
      setStatus(error.message || "Impossible d’envoyer l’email de réinitialisation.", "error");
    }
  }

  async function updatePasswordFromRecovery() {
    try {
      const password = String(document.getElementById("forevalNewPassword")?.value || "");
      const confirm = String(document.getElementById("forevalConfirmPassword")?.value || "");

      if (password.length < 8) {
        setStatus("Le nouveau mot de passe doit contenir au moins 8 caractères.", "error");
        return;
      }

      if (password !== confirm) {
        setStatus("Les deux mots de passe ne correspondent pas.", "error");
        return;
      }

      setPasswordLoading(true);
      setStatus("Mise à jour du mot de passe…");

      const client = getSupabaseClient();
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;

      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError || !userData || !userData.user) {
        setStatus("Mot de passe modifié. Vous pouvez maintenant vous reconnecter.", "success");
        hidePasswordRecoveryPanel();
        return;
      }

      setStatus("Mot de passe modifié. Vérification de la licence…", "success");
      hidePasswordRecoveryPanel();
      await authorizeUser(userData.user);
    } catch (error) {
      setStatus(error.message || "Impossible de modifier le mot de passe.", "error");
    } finally {
      setPasswordLoading(false);
    }
  }

  async function changeCurrentPassword() {
    try {
      const first = prompt("Nouveau mot de passe ForEval Cubage — minimum 8 caractères :");
      if (first === null) return;
      const password = String(first || "");
      if (password.length < 8) {
        alert("Le mot de passe doit contenir au moins 8 caractères.");
        return;
      }

      const second = prompt("Confirmez le nouveau mot de passe :");
      if (second === null) return;
      if (password !== String(second || "")) {
        alert("Les deux mots de passe ne correspondent pas.");
        return;
      }

      const client = getSupabaseClient();
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;

      alert("Votre mot de passe ForEval Cubage a été modifié.");
    } catch (error) {
      alert(error.message || "Impossible de modifier le mot de passe.");
    }
  }

  function setupAuthStateListener() {
    if (authListenerStarted) return;
    authListenerStarted = true;

    const client = getSupabaseClient();
    client.auth.onAuthStateChange(function (event, session) {
      if (event === "PASSWORD_RECOVERY") {
        showPasswordRecoveryPanel("Lien de réinitialisation validé. Choisissez un nouveau mot de passe.");
      }
    });
  }

  function getSupabaseClient() {
    if (supabaseClient) return supabaseClient;

    const cfg = getConfig();

    if (!cfg.supabaseUrl || !cfg.supabaseKey) {
      throw new Error("Configuration Supabase manquante. Vérifiez config.js.");
    }

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("Bibliothèque Supabase absente. Vérifiez que le script Supabase est chargé avant auth.js.");
    }

    supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });

    window.forevalSupabaseClient = supabaseClient;
    return supabaseClient;
  }

  function saveOfflineCache(user, licence) {
    const cfg = getConfig();
    const verifiedAt = new Date();
    const offlineUntil = addDays(verifiedAt, cfg.offlineDays);

    const payload = {
      user_id: user.id,
      email: user.email,
      verified_at: verifiedAt.toISOString(),
      offline_until: offlineUntil.toISOString(),
      expires_at: licence.expires_at,
      offer: licence.offer,
      max_devices: licence.max_devices || cfg.maxDevices,
      device_id: getDeviceId()
    };

    localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(payload));
    localStorage.setItem(CURRENT_USER_EMAIL_KEY, user.email || "");
  }

  function getOfflineCache() {
    return safeJsonParse(localStorage.getItem(AUTH_CACHE_KEY), null);
  }

  function checkOfflineCache() {
    const cache = getOfflineCache();
    if (!cache) {
      return { allowed: false, reason: "Aucune vérification de licence récente n’a été trouvée." };
    }

    if (cache.device_id && cache.device_id !== getDeviceId()) {
      return { allowed: false, reason: "Cette autorisation hors ligne ne correspond pas à cet appareil." };
    }

    if (isPastYMD(cache.expires_at)) {
      return { allowed: false, reason: "La licence enregistrée localement est expirée." };
    }

    if (new Date(cache.offline_until).getTime() < Date.now()) {
      return { allowed: false, reason: "La vérification hors ligne a expiré. Une connexion internet est nécessaire." };
    }

    return { allowed: true, cache };
  }

  async function loadLicence(userId) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from("licences")
      .select("user_id,email,full_name,company,offer,licence_active,expires_at,max_devices")
      .eq("user_id", userId)
      .single();

    if (error || !data) {
      throw new Error("Aucune licence ForEval active n’a été trouvée pour ce compte.");
    }

    if (data.licence_active !== true) {
      throw new Error("Votre licence ForEval Cubage est inactive.");
    }

    if (isPastYMD(data.expires_at)) {
      throw new Error("Votre licence ForEval Cubage est expirée.");
    }

    return data;
  }

  async function registerDevice(userId, maxDevices) {
    const client = getSupabaseClient();
    const deviceId = getDeviceId();
    const deviceName = getDeviceName();
    const deviceType = getDeviceType();

    const { data: existingDevice, error: existingError } = await client
      .from("devices")
      .select("id,device_id")
      .eq("user_id", userId)
      .eq("device_id", deviceId)
      .maybeSingle();

    if (existingError) {
      throw new Error("Impossible de vérifier cet appareil.");
    }

    if (existingDevice) {
      const { error: updateError } = await client
        .from("devices")
        .update({
          device_name: deviceName,
          device_type: deviceType,
          last_seen: new Date().toISOString()
        })
        .eq("id", existingDevice.id);

      if (updateError) {
        throw new Error("Impossible de mettre à jour cet appareil.");
      }

      return true;
    }

    const { data: devices, error: listError } = await client
      .from("devices")
      .select("id")
      .eq("user_id", userId);

    if (listError) {
      throw new Error("Impossible de vérifier le nombre d’appareils.");
    }

    const allowedDevices = Number(maxDevices || getConfig().maxDevices || DEFAULT_MAX_DEVICES);
    if ((devices || []).length >= allowedDevices) {
      throw new Error(`La limite de ${allowedDevices} appareils autorisés est atteinte.`);
    }

    const { error: insertError } = await client
      .from("devices")
      .insert({
        user_id: userId,
        device_id: deviceId,
        device_name: deviceName,
        device_type: deviceType
      });

    if (insertError) {
      throw new Error(insertError.message || "Impossible d’enregistrer cet appareil.");
    }

    return true;
  }

  async function authorizeUser(user, options = {}) {
    if (!user || !user.id) {
      throw new Error("Utilisateur introuvable.");
    }

    setStatus("Vérification de la licence…");

    const licence = await loadLicence(user.id);

    setStatus("Vérification de l’appareil…");

    const maxDevices = Number(licence.max_devices || getConfig().maxDevices || DEFAULT_MAX_DEVICES);
    await registerDevice(user.id, maxDevices);

    saveOfflineCache(user, licence);

    setStatus("Licence validée. Ouverture de ForEval Cubage…", "success");
    unlockApp();

    return true;
  }

  async function signIn(email, password) {
    try {
      setLoginLoading(true);
      setStatus("Connexion en cours…");

      const client = getSupabaseClient();
      const { data, error } = await client.auth.signInWithPassword({ email, password });

      if (error || !data || !data.user) {
        throw new Error("Identifiants incorrects ou compte non autorisé.");
      }

      await authorizeUser(data.user);
    } catch (error) {
      setStatus(error.message || "Connexion impossible.", "error");
    } finally {
      setLoginLoading(false);
    }
  }

  async function signOut() {
    try {
      const client = getSupabaseClient();
      await client.auth.signOut();
    } catch (_) {
      // Même en cas d'erreur réseau, on supprime l'autorisation locale.
    }

    localStorage.removeItem(AUTH_CACHE_KEY);
    localStorage.removeItem(CURRENT_USER_EMAIL_KEY);

    window.location.reload();
  }

  function addLogoutButton() {
    const container = document.querySelector(".mode-toggles");
    if (!container || document.getElementById("forevalLogoutButton")) return;

    const email = localStorage.getItem(CURRENT_USER_EMAIL_KEY) || "";
    if (email) {
      const badge = document.createElement("span");
      badge.className = "foreval-auth-user-badge";
      badge.textContent = email;
      container.appendChild(badge);
    }

    const passwordButton = document.createElement("button");
    passwordButton.id = "forevalChangePasswordButton";
    passwordButton.type = "button";
    passwordButton.className = "glove-toggle";
    passwordButton.textContent = "Mot de passe";
    passwordButton.addEventListener("click", changeCurrentPassword);
    container.appendChild(passwordButton);

    const button = document.createElement("button");
    button.id = "forevalLogoutButton";
    button.type = "button";
    button.className = "glove-toggle";
    button.textContent = "Déconnexion";
    button.addEventListener("click", signOut);
    container.appendChild(button);
  }

  async function tryOnlineSession() {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.getSession();

    if (error) {
      throw new Error("Impossible de lire la session utilisateur.");
    }

    const user = data && data.session && data.session.user;
    if (!user) return false;

    await authorizeUser(user);
    return true;
  }

  function tryOfflineAccess() {
    const offline = checkOfflineCache();

    if (offline.allowed) {
      setStatus("Mode hors ligne : licence locale encore valide.", "success");
      unlockApp();
      return true;
    }

    setStatus(offline.reason, "error");
    return false;
  }

  async function initAuth() {
    if (authStarted) return;
    authStarted = true;

    ensureAuthScreen();
    lockApp();

    const hashError = getAuthHashError();
    if (hashError) {
      clearAuthHash();
      setStatus(hashError.message, "error");
      return;
    }

    // Si le navigateur annonce qu'il est hors ligne, on tente directement le cache local.
    // Cela évite de dépendre de la bibliothèque Supabase CDN lorsque l'utilisateur est en forêt.
    if (navigator.onLine === false) {
      tryOfflineAccess();
      return;
    }

    try {
      getSupabaseClient();
      setupAuthStateListener();
    } catch (error) {
      // Si la bibliothèque Supabase n'est pas disponible mais qu'une autorisation
      // locale est encore valable, on laisse l'utilisateur travailler hors ligne.
      const offlineAllowed = tryOfflineAccess();
      if (!offlineAllowed) setStatus(error.message, "error");
      return;
    }

    try {
      const sessionAllowed = await tryOnlineSession();
      if (!sessionAllowed) {
        const cachedEmail = localStorage.getItem(CURRENT_USER_EMAIL_KEY);
        if (cachedEmail) {
          const emailInput = document.getElementById("forevalLoginEmail");
          if (emailInput) emailInput.value = cachedEmail;
        }
        setStatus("Veuillez vous connecter pour accéder à ForEval Cubage.");
      }
    } catch (error) {
      // En cas de réseau instable sur le terrain, on accepte le cache local s'il est encore valable.
      const offlineAllowed = tryOfflineAccess();
      if (!offlineAllowed) {
        setStatus(error.message || "Connexion impossible. Une connexion internet est nécessaire.", "error");
      }
    }
  }

  window.ForevalAuth = {
    init: initAuth,
    signOut,
    getDeviceId,
    checkOfflineCache,
    requestPasswordReset,
    changeCurrentPassword
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuth);
  } else {
    initAuth();
  }
})();
