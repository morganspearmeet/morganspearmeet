import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { T, FONT } from "@/theme";

function Field({ label, type = "text", value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false);
  const isPwd = type === "password";
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, color: T.sub, fontWeight: 600, marginBottom: 5, letterSpacing: 0.3 }}>
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <input
          type={isPwd && show ? "text" : type}
          value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete}
          style={{
            display: "block", width: "100%", padding: "12px 14px",
            paddingRight: isPwd ? 44 : 14, borderRadius: 10,
            border: `1px solid ${T.border}`, background: T.surface,
            color: T.text, fontSize: 15, outline: "none", boxSizing: "border-box",
          }}
        />
        {isPwd && (
          <button type="button" onClick={() => setShow(v => !v)} style={{
            position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
            background: "none", border: "none", cursor: "pointer", color: T.muted, fontSize: 16, padding: 0,
          }}>
            <i className={`ti ${show ? "ti-eye-off" : "ti-eye"}`}/>
          </button>
        )}
      </div>
    </div>
  );
}

function Alert({ type, msg }) {
  if (!msg) return null;
  const styles = {
    error:   { background: T.dangerBg, color: "#E88080" },
    success: { background: "rgba(39,174,96,0.12)", color: "#80C8A0" },
  };
  const s = styles[type] || styles.error;
  return (
    <div style={{ ...s, borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13, lineHeight: 1.5 }}>
      {msg}
    </div>
  );
}

function Btn({ onClick, disabled, loading, children }) {
  return (
    <button onClick={onClick} disabled={disabled || loading} style={{
      display: "block", width: "100%", padding: "13px 0",
      background: loading || disabled ? T.muted : T.accent,
      color: "white", border: "none", borderRadius: 10,
      fontSize: 15, fontWeight: 700, cursor: loading || disabled ? "default" : "pointer",
      transition: "background 0.2s",
    }}>
      {loading ? "Chargement…" : children}
    </button>
  );
}

// ── Login ──
function LoginScreen({ onSwitch }) {
  const [email, setEmail] = useState("");
  const [pwd, setPwd]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const submit = async () => {
    if (!email || !pwd) { setError("Remplis tous les champs."); return; }
    setLoading(true); setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password: pwd });
    if (err) setError(err.message.includes("Invalid") ? "Email ou mot de passe incorrect." : err.message);
    setLoading(false);
  };

  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 30, fontWeight: 800, color: T.text, letterSpacing: -1 }}>
          <span style={{ color: T.accent }}>Spear</span>Meet
        </div>
        <div style={{ fontSize: 14, color: T.sub, marginTop: 6 }}>Content de te revoir 🤿</div>
      </div>
      <Alert type="error" msg={error}/>
      <Field label="EMAIL" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ton@email.com" autoComplete="email"/>
      <Field label="MOT DE PASSE" type="password" value={pwd} onChange={e => setPwd(e.target.value)} placeholder="••••••••" autoComplete="current-password"/>
      <div style={{ textAlign: "right", marginBottom: 20 }}>
        <button onClick={() => onSwitch("forgot")} style={{ background: "none", border: "none", color: T.accent, fontSize: 13, cursor: "pointer" }}>
          Mot de passe oublié ?
        </button>
      </div>
      <Btn onClick={submit} loading={loading}>Se connecter</Btn>
      <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: T.sub }}>
        Pas encore de compte ?{" "}
        <button onClick={() => onSwitch("signup")} style={{ background: "none", border: "none", color: T.accent, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
          Créer un compte
        </button>
      </div>
    </>
  );
}

// ── Signup ──
function SignupScreen({ onSwitch }) {
  const [pseudo, setPseudo]   = useState("");
  const [email, setEmail]     = useState("");
  const [pwd, setPwd]         = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const submit = async () => {
    if (!pseudo.trim())       { setError("Choisis un pseudo."); return; }
    if (!email.includes("@")) { setError("Email invalide."); return; }
    if (pwd.length < 8)       { setError("Mot de passe trop court (8 car. minimum)."); return; }
    if (pwd !== confirm)      { setError("Les mots de passe ne correspondent pas."); return; }
    setLoading(true); setError(null);
    const { error: err } = await supabase.auth.signUp({
      email, password: pwd,
      options: { data: { pseudo: pseudo.trim() } },
    });
    if (err) setError(err.message.includes("already") ? "Cet email est déjà utilisé." : err.message);
    else onSwitch("check_email");
    setLoading(false);
  };

  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ fontSize: 30, fontWeight: 800, color: T.text, letterSpacing: -1 }}>
          <span style={{ color: T.accent }}>Spear</span>Meet
        </div>
        <div style={{ fontSize: 14, color: T.sub, marginTop: 6 }}>Rejoins la communauté 🐟</div>
      </div>
      <Alert type="error" msg={error}/>
      <Field label="PSEUDO" value={pseudo} onChange={e => setPseudo(e.target.value)} placeholder="Ton pseudo de chasseur" autoComplete="username"/>
      <Field label="EMAIL" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ton@email.com" autoComplete="email"/>
      <Field label="MOT DE PASSE" type="password" value={pwd} onChange={e => setPwd(e.target.value)} placeholder="8 caractères minimum" autoComplete="new-password"/>
      <Field label="CONFIRME LE MOT DE PASSE" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="••••••••" autoComplete="new-password"/>
      <div style={{ background: T.surface, borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: T.sub, lineHeight: 1.7 }}>
        En créant un compte tu acceptes nos{" "}
        <a href="/cgu" style={{ color: T.accent }}>CGU</a> et notre{" "}
        <a href="/confidentialite" style={{ color: T.accent }}>politique de confidentialité</a>.
        Données hébergées en Europe (RGPD).
      </div>
      <Btn onClick={submit} loading={loading}>Créer mon compte</Btn>
      <div style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: T.sub }}>
        Déjà un compte ?{" "}
        <button onClick={() => onSwitch("login")} style={{ background: "none", border: "none", color: T.accent, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>
          Se connecter
        </button>
      </div>
    </>
  );
}

// ── Forgot ──
function ForgotScreen({ onSwitch }) {
  const [email, setEmail]     = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState(null);

  const submit = async () => {
    if (!email.includes("@")) { setError("Email invalide."); return; }
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (err) { setError("Erreur — vérifie l'adresse."); setLoading(false); return; }
    setSent(true); setLoading(false);
  };

  if (sent) return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>✉️</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: T.text, marginBottom: 12 }}>Email envoyé</div>
      <Alert type="success" msg={`Lien envoyé à ${email}. Vérifie aussi tes spams.`}/>
      <Btn onClick={() => onSwitch("login")}>Retour à la connexion</Btn>
    </div>
  );

  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ fontSize: 30, fontWeight: 800, color: T.text, letterSpacing: -1 }}>
          <span style={{ color: T.accent }}>Spear</span>Meet
        </div>
        <div style={{ fontSize: 14, color: T.sub, marginTop: 6 }}>Réinitialisation du mot de passe</div>
      </div>
      <Alert type="error" msg={error}/>
      <p style={{ fontSize: 14, color: T.sub, marginBottom: 18, lineHeight: 1.6 }}>
        Entre ton email — on t'envoie un lien pour choisir un nouveau mot de passe.
      </p>
      <Field label="EMAIL" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ton@email.com" autoComplete="email"/>
      <Btn onClick={submit} loading={loading}>Envoyer le lien</Btn>
      <div style={{ textAlign: "center", marginTop: 16 }}>
        <button onClick={() => onSwitch("login")} style={{ background: "none", border: "none", color: T.sub, fontSize: 13, cursor: "pointer" }}>
          ← Retour
        </button>
      </div>
    </>
  );
}

// ── CheckEmail ──
function CheckEmail({ onSwitch }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>📬</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 12 }}>Vérifie ton email</div>
      <p style={{ fontSize: 14, color: T.sub, lineHeight: 1.7, marginBottom: 24 }}>
        Un email de confirmation t'a été envoyé.<br/>
        Clique sur le lien pour activer ton compte.<br/>
        <span style={{ fontSize: 12, color: T.muted }}>(Vérifie aussi tes spams.)</span>
      </p>
      <Btn onClick={() => onSwitch("login")}>J'ai confirmé, me connecter</Btn>
    </div>
  );
}

export default function Auth() {
  const [screen, setScreen] = useState("login");
  return (
    <div style={{ minHeight: "100vh", background: T.nav, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: T.card, borderRadius: 16, padding: "32px 24px", width: "100%", maxWidth: 400, boxShadow: "0 8px 40px rgba(0,0,0,0.5)" }}>
        {screen === "login"       && <LoginScreen  onSwitch={setScreen}/>}
        {screen === "signup"      && <SignupScreen  onSwitch={setScreen}/>}
        {screen === "forgot"      && <ForgotScreen  onSwitch={setScreen}/>}
        {screen === "check_email" && <CheckEmail    onSwitch={setScreen}/>}
      </div>
    </div>
  );
}
