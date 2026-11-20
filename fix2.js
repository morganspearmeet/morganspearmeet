const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const src = __dirname; // C:\Users\alexa\OneDrive\Bureau\spearmeet-final
const tmp = 'C:\\Temp\\spearmeet-deploy';

// ── 1. Copier le projet HORS de OneDrive ────────────────────────
console.log('Copie du projet hors de OneDrive...');
if (fs.existsSync(tmp)) execSync(`rmdir /s /q "${tmp}"`, {shell:'cmd', stdio:'pipe'});
fs.mkdirSync(tmp, {recursive:true});

// robocopy copie tout sauf node_modules et dist (robocopy retourne 0-7 = succès)
try {
  execSync(
    `robocopy "${src}" "${tmp}" /E /XD node_modules dist .git /XF *.log`,
    {shell:'cmd', stdio:'pipe'}
  );
} catch(e) { /* robocopy exit code 1-7 = ok */ }

// Junction vers node_modules (pas besoin de les copier)
execSync(`mklink /J "${path.join(tmp,'node_modules')}" "${path.join(src,'node_modules')}"`, {shell:'cmd', stdio:'pipe'});
console.log('✓ Projet copié dans C:\\Temp\\spearmeet-deploy');

// ── 2. Écrire les fichiers corrigés dans le dossier TEMP ────────
fs.writeFileSync(path.join(tmp,'src/pages/Notifications.jsx'), `import { useNotifications } from "@/hooks/useNotifications";
import { T } from "@/theme";

function timeAgo(iso) {
  if (!iso) return "";
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 3600)  return \`Il y a \${Math.floor(diff / 60)} min\`;
  if (diff < 86400) return \`Il y a \${Math.floor(diff / 3600)}h\`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

const TYPE_LABELS = {
  nouvelle_sortie_spot: { icon: "ti-map-pin", color: T.accent, label: "Nouvelle sortie près d'un spot favori" },
};

export default function Notifications({ onBack }) {
  const { notifs, loading, unread, markRead, markAllRead, deleteNotif } = useNotifications();

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80, position: "fixed", inset: 0, zIndex: 200, background: T.bg, overflowY: "auto" }}>
      <div style={{
        background: T.nav, padding: "14px 16px", borderBottom: \`1px solid \${T.border}\`,
        position: "sticky", top: 0, zIndex: 50,
        display: "flex", alignItems: "center", gap: 12,
      }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.text, cursor: "pointer", fontSize: 20, padding: 0 }}>
          <i className="ti ti-chevron-left"/>
        </button>
        <div style={{ flex: 1, fontSize: 17, fontWeight: 800, color: T.text }}>Notifications</div>
        {unread > 0 && (
          <button onClick={markAllRead} style={{ background: "none", border: "none", color: T.accent, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            Tout lire
          </button>
        )}
      </div>
      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: T.sub }}>
          <i className="ti ti-loader" style={{ fontSize: 28 }}/>
        </div>
      ) : notifs.length === 0 ? (
        <div style={{ padding: "60px 24px", textAlign: "center", color: T.sub }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔔</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: T.text }}>Aucune notification</div>
          <div style={{ fontSize: 13, marginTop: 6 }}>Ajoute des spots favoris pour être alerté des nouvelles sorties à proximité.</div>
        </div>
      ) : (
        <div style={{ padding: "12px 0" }}>
          {notifs.map(n => {
            const meta = TYPE_LABELS[n.type] || { icon: "ti-bell", color: T.sub, label: n.type };
            const payload = n.payload || {};
            return (
              <div key={n.id} onClick={() => !n.read && markRead(n.id)} style={{
                display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 16px",
                background: n.read ? "transparent" : T.accentBg, borderBottom: \`1px solid \${T.border}\`,
                cursor: n.read ? "default" : "pointer",
              }}>
                <div style={{ width: 40, height: 40, borderRadius: "50%", flexShrink: 0, background: T.surface, border: \`1.5px solid \${meta.color}\`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i className={\`ti \${meta.icon}\`} style={{ fontSize: 18, color: meta.color }}/>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: n.read ? 500 : 700, color: T.text, lineHeight: 1.4 }}>{meta.label}</div>
                  {payload.spot_nom && <div style={{ fontSize: 12, color: meta.color, marginTop: 2, fontWeight: 600 }}><i className="ti ti-map-pin" style={{ fontSize: 11 }}/> {payload.favori_nom || payload.spot_nom}</div>}
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 3 }}>{timeAgo(n.created_at)}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  {!n.read && <div style={{ width: 8, height: 8, borderRadius: "50%", background: T.accent }}/>}
                  <button onClick={(e) => { e.stopPropagation(); deleteNotif(n.id); }} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 14, padding: 2 }}>
                    <i className="ti ti-x"/>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
`);
console.log('✓ Notifications.jsx corrigé');

fs.writeFileSync(path.join(tmp,'src/pages/Reglages.jsx'), `import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { T } from "@/theme";
import AdminPanel from "@/pages/AdminPanel";

const ADMIN_ID = import.meta.env.VITE_ADMIN_ID;

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: T.muted, letterSpacing: 1, textTransform: "uppercase", padding: "0 16px", marginBottom: 6 }}>{title}</div>
      <div style={{ background: T.card, borderTop: \`1px solid \${T.border}\`, borderBottom: \`1px solid \${T.border}\` }}>{children}</div>
    </div>
  );
}

function Row({ icon, label, value, onPress, danger }) {
  return (
    <button onClick={onPress} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "13px 16px", background: "none", border: "none", cursor: onPress ? "pointer" : "default", borderBottom: \`1px solid \${T.border}\`, textAlign: "left" }}>
      {icon && <i className={\`ti \${icon}\`} style={{ fontSize: 18, color: danger ? "#e74c3c" : T.sub, flexShrink: 0 }}/>}
      <span style={{ flex: 1, fontSize: 14, color: danger ? "#e74c3c" : T.text }}>{label}</span>
      {value && <span style={{ fontSize: 13, color: T.muted }}>{value}</span>}
      {onPress && <i className="ti ti-chevron-right" style={{ fontSize: 14, color: T.muted }}/>}
    </button>
  );
}

export default function Reglages({ onBack }) {
  const { user, signOut } = useAuth();
  const isAdmin = ADMIN_ID && user?.id === ADMIN_ID;
  const [showAdmin, setShowAdmin] = useState(false);

  if (showAdmin) {
    return (
      <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80, position: "fixed", inset: 0, zIndex: 200, background: T.bg, overflowY: "auto" }}>
        <div style={{ background: T.nav, padding: "14px 16px", borderBottom: \`1px solid \${T.border}\`, display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 50 }}>
          <button onClick={() => setShowAdmin(false)} style={{ background: "none", border: "none", color: T.text, cursor: "pointer", padding: 0, fontSize: 20 }}><i className="ti ti-chevron-left"/></button>
          <span style={{ fontSize: 16, fontWeight: 700, color: T.text }}>Modération</span>
        </div>
        <AdminPanel embedded/>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80, position: "fixed", inset: 0, zIndex: 200, background: T.bg, overflowY: "auto" }}>
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: \`1px solid \${T.border}\`, position: "sticky", top: 0, zIndex: 50, display: "flex", alignItems: "center", gap: 12 }}>
        {onBack && <button onClick={onBack} style={{ background: "none", border: "none", color: T.text, cursor: "pointer", padding: 0, fontSize: 20 }}><i className="ti ti-chevron-left"/></button>}
        <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>Réglages</div>
      </div>
      <div style={{ paddingTop: 20 }}>
        <Section title="Compte">
          <Row icon="ti-user-circle" label="Mon profil" onPress={onBack}/>
          <Row icon="ti-mail" label="Email" value={user?.email}/>
          <Row icon="ti-logout" label="Se déconnecter" onPress={signOut} danger/>
        </Section>
        <Section title="Application">
          <Row icon="ti-file-text" label="Mentions légales" onPress={() => {}}/>
          <Row icon="ti-shield-check" label="Politique de confidentialité" onPress={() => {}}/>
          <Row icon="ti-info-circle" label="Version" value="1.0.0"/>
        </Section>
        {isAdmin && (
          <Section title="Administration">
            <Row icon="ti-shield" label="Panel modération" onPress={() => setShowAdmin(true)}/>
          </Section>
        )}
      </div>
    </div>
  );
}
`);
console.log('✓ Reglages.jsx corrigé');

// ── 3. Deploy depuis TEMP (OneDrive ne peut pas interférer) ─────
console.log('\n=== Déploiement depuis', tmp, '===');
execSync('npx vercel --prod', { stdio: 'inherit', cwd: tmp });

console.log('\n✓ Terminé. Suppression du dossier temp...');
execSync(`rmdir /s /q "${tmp}"`, {shell:'cmd', stdio:'pipe'});
