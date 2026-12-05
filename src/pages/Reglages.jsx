import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";
import AdminPanel from "@/pages/AdminPanel";
import ProfilChasseur from "@/pages/ProfilChasseur";
import MentionsLegales from "@/pages/MentionsLegales";
import PolitiqueConfidentialite from "@/pages/PolitiqueConfidentialite";

const ADMIN_ID = import.meta.env.VITE_ADMIN_ID;

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{
        fontSize: 11, fontWeight: 700, color: T.muted, letterSpacing: 1,
        textTransform: "uppercase", padding: "0 16px", marginBottom: 6,
      }}>{title}</div>
      <div style={{ background: T.card, borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        {children}
      </div>
    </div>
  );
}

function Row({ icon, label, value, onPress, danger }) {
  return (
    <button onClick={onPress} style={{
      width: "100%", display: "flex", alignItems: "center", gap: 12,
      padding: "13px 16px", background: "none", border: "none", cursor: onPress ? "pointer" : "default",
      borderBottom: `1px solid ${T.border}`,
      textAlign: "left",
    }}>
      {icon && <i className={`ti ${icon}`} style={{ fontSize: 18, color: danger ? "#e74c3c" : T.sub, flexShrink: 0 }}/>}
      <span style={{ flex: 1, fontSize: 14, color: danger ? "#e74c3c" : T.text }}>{label}</span>
      {value && <span style={{ fontSize: 13, color: T.muted }}>{value}</span>}
      {onPress && <i className="ti ti-chevron-right" style={{ fontSize: 14, color: T.muted }}/>}
    </button>
  );
}

function FullScreen({ children }) {
  return (
    <div style={{
      fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80,
      position: "fixed", inset: 0, zIndex: 200, background: T.bg, overflowY: "auto",
    }}>
      {children}
    </div>
  );
}

function DeleteAccountModal({ onCancel, onConfirm, loading }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 999,
      background: "rgba(0,0,0,0.6)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24,
    }}>
      <div style={{
        background: T.card, borderRadius: 16, padding: 24,
        maxWidth: 360, width: "100%",
        border: `1px solid ${T.border}`,
      }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: T.text, marginBottom: 10 }}>
          Supprimer mon compte
        </div>
        <div style={{ fontSize: 14, color: T.sub, lineHeight: 1.5, marginBottom: 24 }}>
          Cette action est <strong style={{ color: "#e74c3c" }}>irréversible</strong>. Toutes tes données (profil, spots, signalements, messages…) seront définitivement supprimées.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button
            onClick={onConfirm}
            disabled={loading}
            style={{
              background: "#e74c3c", color: "#fff", border: "none",
              borderRadius: 10, padding: "13px 0", fontSize: 14, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Suppression…" : "Oui, supprimer définitivement"}
          </button>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              background: T.surface, color: T.text, border: `1px solid ${T.border}`,
              borderRadius: 10, padding: "13px 0", fontSize: 14, fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Reglages({ onBack }) {
  const { user, signOut } = useAuth();
  const isAdmin = ADMIN_ID && user?.id === ADMIN_ID;
  const [showAdmin,    setShowAdmin]    = useState(false);
  const [showProfil,   setShowProfil]   = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const [showPrivacy,  setShowPrivacy]  = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account");
      if (error) throw error;
      await supabase.auth.signOut();
    } catch (err) {
      alert("Erreur lors de la suppression : " + (err.message || err));
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (showProfil) {
    return (
      <FullScreen>
        <div style={{
          background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
          display: "flex", alignItems: "center", gap: 12,
          position: "sticky", top: 0, zIndex: 50,
        }}>
          <button onClick={() => setShowProfil(false)} style={{
            background: "none", border: "none", color: T.text, cursor: "pointer", padding: 0, fontSize: 20,
          }}>
            <i className="ti ti-chevron-left"/>
          </button>
          <span style={{ fontSize: 16, fontWeight: 700, color: T.text }}>Mon profil</span>
        </div>
        <ProfilChasseur/>
      </FullScreen>
    );
  }

  if (showAdmin) {
    return (
      <FullScreen>
        <div style={{
          background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
          display: "flex", alignItems: "center", gap: 12,
          position: "sticky", top: 0, zIndex: 50,
        }}>
          <button onClick={() => setShowAdmin(false)} style={{
            background: "none", border: "none", color: T.text, cursor: "pointer", padding: 0, fontSize: 20,
          }}>
            <i className="ti ti-chevron-left"/>
          </button>
          <span style={{ fontSize: 16, fontWeight: 700, color: T.text }}>Modération</span>
        </div>
        <AdminPanel embedded/>
      </FullScreen>
    );
  }

  if (showMentions) {
    return (
      <FullScreen>
        <MentionsLegales
          onBack={() => setShowMentions(false)}
          onPrivacy={() => { setShowMentions(false); setShowPrivacy(true); }}
        />
      </FullScreen>
    );
  }

  if (showPrivacy) {
    return (
      <FullScreen>
        <PolitiqueConfidentialite onBack={() => setShowPrivacy(false)}/>
      </FullScreen>
    );
  }

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80, position: "fixed", inset: 0, zIndex: 200, background: T.bg, overflowY: "auto" }}>
      {showDeleteModal && (
        <DeleteAccountModal
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteAccount}
          loading={deleting}
        />
      )}

      <div style={{
        background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        position: "sticky", top: 0, zIndex: 50, display: "flex", alignItems: "center", gap: 12,
      }}>
        {onBack && (
          <button onClick={onBack} style={{ background: "none", border: "none", color: T.text, cursor: "pointer", padding: 0, fontSize: 20 }}>
            <i className="ti ti-chevron-left"/>
          </button>
        )}
        <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>Réglages</div>
      </div>

      <div style={{ paddingTop: 20 }}>
        <Section title="Compte">
          <Row icon="ti-user-circle" label="Mon profil" onPress={() => setShowProfil(true)}/>
          <Row icon="ti-mail" label="Email" value={user?.email}/>
          <Row icon="ti-logout" label="Se déconnecter" onPress={signOut} danger/>
        </Section>

        <Section title="Application">
          <Row icon="ti-file-text" label="Mentions légales" onPress={() => setShowMentions(true)}/>
          <Row icon="ti-shield-check" label="Politique de confidentialité" onPress={() => setShowPrivacy(true)}/>
          <Row icon="ti-info-circle" label="Version" value="1.0.0"/>
        </Section>

        {isAdmin && (
          <Section title="Administration">
            <Row icon="ti-shield" label="Panel modération" onPress={() => setShowAdmin(true)}/>
          </Section>
        )}

        <Section title="Données personnelles">
          <Row icon="ti-trash" label="Supprimer mon compte" onPress={() => setShowDeleteModal(true)} danger/>
        </Section>
      </div>
    </div>
  );
}
