import { Component, useState, useEffect } from "react";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { NavProvider, useNavigation } from "@/hooks/useNavigation";
import { useSwipeBack } from "@/hooks/useSwipeBack";
import { OfflineBanner } from "@/hooks/useOffline";
import { TabTransition, PageTransition } from "@/components/PageTransition";
import { SkeletonStyles } from "@/components/Skeleton";
import CookieBanner from "@/components/CookieBanner";
import OnboardingScreen from "@/components/OnboardingScreen";
import Auth from "@/pages/Auth";
import AllerChasser from "@/pages/AllerChasser";
import Decouvrir from "@/pages/Decouvrir";
import CarnetDeChasse from "@/pages/CarnetDeChasse";
import ProfilChasseur from "@/pages/ProfilChasseur";
import Communaute from "@/pages/Communaute";
import MentionsLegales from "@/pages/MentionsLegales";
import Reglages from "@/pages/Reglages";
import { T } from "@/theme";`nimport ComingSoon from "@/pages/ComingSoon";
import { supabase } from "@/lib/supabase";

/* ── ErrorBoundary global (empêche l'écran noir si un onglet plante) ─────── */
class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(e) { return { error: e }; }
  componentDidCatch(e, info) { console.error("[SpearMeet ErrorBoundary]", e, info); }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          padding: 32, fontFamily: '"Outfit",system-ui,sans-serif',
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", minHeight: "60vh", gap: 12, color: T.sub,
        }}>
          <div style={{ fontSize: 36 }}>⚠️</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>Une erreur est survenue</div>
          <div style={{ fontSize: 11, color: T.muted, maxWidth: 260, textAlign: "center" }}>
            {this.state.error?.message}
          </div>
          <button
            onClick={() => this.setState({ error: null })}
            style={{
              marginTop: 8, padding: "8px 20px", background: T.accent,
              border: "none", borderRadius: 10, color: "#fff",
              fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}
          >Réessayer</button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ── ResetPasswordScreen ─────────────────────────────────────────────────── */
function ResetPasswordScreen({ onDone }) {
  const [pwd, setPwd]         = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const [success, setSuccess] = useState(false);
  const [show, setShow]       = useState(false);

  const submit = async () => {
    if (pwd.length < 8)      { setError("8 caractères minimum."); return; }
    if (pwd !== confirm)     { setError("Les mots de passe ne correspondent pas."); return; }
    setLoading(true); setError(null);
    const { error: err } = await supabase.auth.updateUser({ password: pwd });
    if (err) { setError("Erreur : " + err.message); setLoading(false); return; }
    setSuccess(true);
    setLoading(false);
    await supabase.auth.signOut();
    setTimeout(onDone, 2500);
  };

  return (
    <div style={{ minHeight: "100vh", background: T.nav, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: T.card, borderRadius: 16, padding: "32px 24px", width: "100%", maxWidth: 400, boxShadow: "0 8px 40px rgba(0,0,0,0.5)" }}>
        {success ? (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 52, marginBottom: 16 }}>✅</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: T.text, marginBottom: 12 }}>Mot de passe mis à jour !</div>
            <p style={{ fontSize: 14, color: T.sub }}>Tu vas être redirigé vers la connexion…</p>
          </div>
        ) : (
          <>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 30, fontWeight: 800, color: T.text, letterSpacing: -1 }}>
                <span style={{ color: T.accent }}>Spear</span>Meet
              </div>
              <div style={{ fontSize: 14, color: T.sub, marginTop: 6 }}>Nouveau mot de passe</div>
            </div>
            {error && (
              <div style={{ background: T.dangerBg, color: "#E88080", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13 }}>
                {error}
              </div>
            )}
            {/* Champ nouveau mdp */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12, color: T.sub, fontWeight: 600, marginBottom: 5, letterSpacing: 0.3 }}>
                NOUVEAU MOT DE PASSE
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={show ? "text" : "password"}
                  value={pwd} onChange={e => setPwd(e.target.value)}
                  placeholder="8 caractères minimum"
                  autoComplete="new-password"
                  style={{ display: "block", width: "100%", padding: "12px 44px 12px 14px", borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 15, outline: "none", boxSizing: "border-box" }}
                />
                <button type="button" onClick={() => setShow(v => !v)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: T.muted, fontSize: 16, padding: 0 }}>
                  <i className={`ti ${show ? "ti-eye-off" : "ti-eye"}`}/>
                </button>
              </div>
            </div>
            {/* Confirmation */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12, color: T.sub, fontWeight: 600, marginBottom: 5, letterSpacing: 0.3 }}>
                CONFIRME LE MOT DE PASSE
              </label>
              <input
                type={show ? "text" : "password"}
                value={confirm} onChange={e => setConfirm(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                style={{ display: "block", width: "100%", padding: "12px 14px", borderRadius: 10, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 15, outline: "none", boxSizing: "border-box" }}
              />
            </div>
            <button onClick={submit} disabled={loading} style={{
              display: "block", width: "100%", padding: "13px 0",
              background: loading ? T.muted : T.accent,
              color: "white", border: "none", borderRadius: 10,
              fontSize: 15, fontWeight: 700, cursor: loading ? "default" : "pointer",
            }}>
              {loading ? "Chargement…" : "Enregistrer le mot de passe"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Tabs ────────────────────────────────────────────────────────────────── */
const TABS_BASE = [
  { id: "carte",      label: "Carte",      icon: "ti-map-2"       },
  { id: "carnet",     label: "Carnet",     icon: "ti-notebook"    },
  { id: "chasser",    label: "Chasser",    icon: null             },
  { id: "communaute", label: "Communauté", icon: "ti-users"       },
  { id: "profil",     label: "Profil",     icon: "ti-user-circle" },
];

function SpeargunIcon({ size = 22, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <line x1="2" y1="12" x2="18" y2="12"/>
      <polyline points="15,9 19,12 15,15"/>
      <path d="M6 12 L6 16 Q6 18 8 18 L11 18"/>
      <path d="M9 12 L9 15"/>
      <path d="M4 10 Q6 8 8 10" strokeDasharray="1.5 1"/>
    </svg>
  );
}

function BottomNav() {
  const { tab, switchTab, canGoBack } = useNavigation();
  if (canGoBack) return null;
  const TABS = TABS_BASE;
  return (
    <nav style={{
      position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100,
      background: T.nav, borderTop: `1px solid ${T.border}`,
      display: "flex", height: 58, maxWidth: 520, margin: "0 auto",
      boxShadow: "0 -2px 16px rgba(0,0,0,0.5)",
      paddingBottom: "env(safe-area-inset-bottom)",
    }}>
      {TABS.map((t) => (
        <button key={t.id} onClick={() => {
          switchTab(t.id);
          if (t.id === "communaute") window.dispatchEvent(new CustomEvent("spearmeet:reset-communaute"));
        }} style={{
          flex: 1, border: "none", background: "none", cursor: "pointer",
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", gap: 3, padding: "6px 0",
          color: tab === t.id ? T.accent : T.muted,
          position: "relative",
        }}>
          {tab === t.id && (
            <div style={{
              position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
              width: 24, height: 2, background: T.accent, borderRadius: "0 0 2px 2px",
            }}/>
          )}
          {t.icon
            ? <i className={`ti ${t.icon}`} style={{ fontSize: 22, lineHeight: 1 }}/>
            : <SpeargunIcon size={22} color={tab === t.id ? T.accent : T.muted}/>
          }
          <span style={{ fontSize: 9.5, fontWeight: tab === t.id ? 700 : 400, letterSpacing: 0.3, fontFamily: '"Outfit", system-ui, sans-serif' }}>
            {t.label}
          </span>
        </button>
      ))}
    </nav>
  );
}

function BackHeader({ title }) {
  const { goBack } = useNavigation();
  return (
    <div style={{
      position: "sticky", top: 0, zIndex: 50,
      background: T.nav, borderBottom: `1px solid ${T.border}`,
      display: "flex", alignItems: "center", gap: 12,
      padding: "12px 16px", boxShadow: "0 1px 8px rgba(0,0,0,0.3)",
    }}>
      <button onClick={goBack} style={{
        background: "none", border: "none", color: T.text,
        fontSize: 20, cursor: "pointer", padding: "4px 8px 4px 0", lineHeight: 1,
        display: "flex", alignItems: "center", gap: 4,
      }}>
        <i className="ti ti-chevron-left" style={{ fontSize: 20 }}/>
      </button>
      <span style={{ fontSize: 16, fontWeight: 700, color: T.text, flex: 1 }}>{title}</span>
    </div>
  );
}

function Router() {
  const { tab, currentPage, canGoBack, goBack } = useNavigation();
  const { page, props } = currentPage;
  useSwipeBack(goBack, canGoBack);

  if (canGoBack) {
    return (
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <PageTransition pageKey={page + JSON.stringify(props)}>
          {page === "profil_autre" && (
            <><BackHeader title={props.pseudo || "Profil"}/><ProfilChasseur targetUserId={props.userId}/></>
          )}
          {page === "mentions_legales" && (
            <MentionsLegales onBack={goBack}/>
          )}
        </PageTransition>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", paddingBottom: 58 }}>
      <TabTransition tabKey={tab}>
        {tab === "carte"      && <ErrorBoundary><Decouvrir/></ErrorBoundary>}
        {tab === "chasser"    && <AllerChasser/>}
        {tab === "carnet"     && <CarnetDeChasse/>}
        {tab === "communaute" && <Communaute/>}
        {tab === "profil"     && <ProfilChasseur/>}
      </TabTransition>
      <BottomNav/>
    </div>
  );
}

function Splash() {
  return (
    <div style={{
      minHeight: "100vh", background: T.nav,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24,
    }}>
      <div style={{ fontSize: 52, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif', letterSpacing: 3 }}>
        <span style={{ color: T.accent }}>Spear</span>Meet
      </div>
      <div style={{
        width: 26, height: 26, borderRadius: "50%",
        border: `2px solid ${T.accentBg}`, borderTop: `2px solid ${T.accent}`,
        animation: "spin 1s linear infinite",
      }}/>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const [isRecovery, setIsRecovery] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(() => {
    try { return !!localStorage.getItem("spearmeet_onboarding_done"); } catch { return true; }
  });

  // Détecte l'event PASSWORD_RECOVERY de Supabase (clic sur le lien de reset)
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  return <ComingSoon />;`n  if (loading) return <Splash/>;
  if (isRecovery) return <ResetPasswordScreen onDone={() => setIsRecovery(false)}/>;
  if (!user)   return <Auth/>;
  return (
    <div style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: T.bg, position: "relative" }}>
      <SkeletonStyles/>
      <OfflineBanner/>
      <CookieBanner/>
      {!onboardingDone && <OnboardingScreen onDone={() => setOnboardingDone(true)}/>}
      <Router/>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavProvider>
        <AppContent/>
      </NavProvider>
    </AuthProvider>
  );
}
