import { useState } from "react";
import { T } from "@/theme";

// ── Données officielles ──────────────────────────────────────────
// Sources : Règlement UE 2019/1022, Arrêté du 25/11/2020 (JORF),
//           Arrêté du 17/01/2018 Méditerranée, Code rural L.435-4
// Mise à jour : janvier 2025
// ────────────────────────────────────────────────────────────────

const ESPECES_ATLANTIQUE = [
  { nom: "Bar commun",         latin: "Dicentrarchus labrax",     min: 36, saison: null },
  { nom: "Dorade royale",      latin: "Sparus aurata",            min: 33, saison: null },
  { nom: "Dorade grise",       latin: "Spondyliosoma cantharus",  min: 23, saison: null },
  { nom: "Maigre",             latin: "Argyrosomus regius",       min: 45, saison: null },
  { nom: "Lieu jaune",         latin: "Pollachius pollachius",    min: 30, saison: null },
  { nom: "Mulet",              latin: "Mugil cephalus",           min: 25, saison: null },
  { nom: "Sar à tête noire",   latin: "Diplodus vulgaris",        min: 18, saison: null },
  { nom: "Pageau",             latin: "Pagellus bogaraveo",       min: 33, saison: null },
  { nom: "Turbot",             latin: "Scophthalmus maximus",     min: 30, saison: null },
];

const ESPECES_MEDITERRANEE = [
  { nom: "Mérou brun",         latin: "Epinephelus marginatus",   min: null, saison: "Protégé — pêche interdite" },
  { nom: "Bar commun",         latin: "Dicentrarchus labrax",     min: 36,   saison: null },
  { nom: "Dorade royale",      latin: "Sparus aurata",            min: 33,   saison: null },
  { nom: "Dentex commun",      latin: "Dentex dentex",            min: 35,   saison: null },
  { nom: "Pageot commun",      latin: "Pagellus erythrinus",      min: 15,   saison: null },
  { nom: "Sar à tête noire",   latin: "Diplodus vulgaris",        min: 18,   saison: null },
  { nom: "Loup",               latin: "Dicentrarchus labrax",     min: 36,   saison: null },
  { nom: "Poulpe",             latin: "Octopus vulgaris",         min: null, saison: "Poids min : 750 g" },
];

const ESPECES_PROTEGEES = [
  "Mérou brun (Méditerranée)",
  "Grande nacre — Pinna nobilis",
  "Hippocampe",
  "Raie guitare",
  "Requin blanc, basking shark, renard marin",
  "Tortues marines (toutes espèces)",
  "Cétacés (baleines, dauphins, marsouins)",
  "Corail rouge — Corallium rubrum (pêche interdite)",
];

const REGLES_GENERALES = [
  { icon: "ti-users", text: "La chasse sous-marine en binôme est vivement recommandée — la chasse en apnée solo est à très haut risque (syncope)" },
  { icon: "ti-clock", text: "Interdite la nuit (entre le coucher et le lever du soleil)" },
  { icon: "ti-swim", text: "Interdite dans les zones de baignade surveillées (zones délimitées par des bouées)" },
  { icon: "ti-anchor", text: "Interdite dans les ports, estuaires, 300 m autour des zones d'aquaculture" },
  { icon: "ti-license", text: "Aucun permis de pêche requis pour les ressortissants UE (pratique amateur)" },
  { icon: "ti-fish", text: "Quota individuel : 5 kg/jour + 1 poisson (sauf espèces à quota spécifique)" },
  { icon: "ti-camera", text: "Pas d'équipement respiratoire autonome (bouteilles scaphandre) lors de la pêche" },
  { icon: "ti-shield", text: "Un drapeau alpha (plongeur en activité) doit être déployé à la surface" },
];

function Badge({ color, children }) {
  return (
    <span style={{ background: color + "22", color, fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 12, letterSpacing: 0.3 }}>
      {children}
    </span>
  );
}

function EspeceRow({ e }) {
  const interdit = e.saison?.includes("Protégé") || e.saison?.includes("interdite");
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${T.border}` }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{e.nom}</div>
        <div style={{ fontSize: 10, color: T.muted, fontStyle: "italic" }}>{e.latin}</div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0, marginLeft: 8 }}>
        {interdit
          ? <Badge color={T.danger}>PROTÉGÉ</Badge>
          : e.min
            ? <Badge color={T.accent}>≥ {e.min} cm</Badge>
            : e.saison
              ? <span style={{ fontSize: 11, color: T.warn }}>{e.saison}</span>
              : null
        }
      </div>
    </div>
  );
}

export default function ReglementationSection() {
  const [open, setOpen] = useState(false);
  const [zone, setZone] = useState("atlantique");

  return (
    <div style={{ background: T.card, borderRadius: 14, marginBottom: 12, overflow: "hidden", border: `1px solid ${T.border}` }}>
      <button onClick={() => setOpen(v => !v)} style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        width: "100%", padding: "14px 16px", background: "none", border: "none",
        cursor: "pointer", color: T.text,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <i className="ti ti-scale" style={{ fontSize: 20, color: T.accent }}/>
          <div style={{ textAlign: "left" }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Réglementation</div>
            <div style={{ fontSize: 11, color: T.sub }}>Tailles légales, espèces protégées, règles</div>
          </div>
        </div>
        <i className={`ti ti-chevron-${open ? "up" : "down"}`} style={{ color: T.muted, fontSize: 18 }}/>
      </button>

      {open && (
        <div style={{ padding: "0 16px 16px", borderTop: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 11, color: T.muted, marginTop: 10, marginBottom: 12, lineHeight: 1.5 }}>
            Sources : Règl. UE 2019/1022 · Arrêté 25/11/2020 (JORF) · Arrêté 17/01/2018 Méditerranée
          </div>

          {/* Sélecteur zone */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {[["atlantique","Atlantique / Manche"], ["mediterranee","Méditerranée"]].map(([id, label]) => (
              <button key={id} onClick={() => setZone(id)} style={{
                flex: 1, padding: "8px 4px", borderRadius: 8, border: `1px solid ${zone === id ? T.accent : T.border}`,
                background: zone === id ? T.accentBg : "none", color: zone === id ? T.accent : T.sub,
                fontSize: 12, fontWeight: 600, cursor: "pointer",
              }}>{label}</button>
            ))}
          </div>

          {/* Tailles légales */}
          <div style={{ fontSize: 12, fontWeight: 700, color: T.sub, letterSpacing: 0.5, marginBottom: 8 }}>TAILLES MINIMALES</div>
          {(zone === "atlantique" ? ESPECES_ATLANTIQUE : ESPECES_MEDITERRANEE).map((e, i) => (
            <EspeceRow key={i} e={e}/>
          ))}

          {/* Espèces protégées */}
          <div style={{ fontSize: 12, fontWeight: 700, color: T.sub, letterSpacing: 0.5, marginTop: 16, marginBottom: 8 }}>ESPÈCES INTOUCHABLES</div>
          {ESPECES_PROTEGEES.map((e, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "7px 0", borderBottom: `1px solid ${T.border}` }}>
              <i className="ti ti-ban" style={{ color: T.danger, fontSize: 14, flexShrink: 0, marginTop: 1 }}/>
              <span style={{ fontSize: 13, color: T.text }}>{e}</span>
            </div>
          ))}

          {/* Règles générales */}
          <div style={{ fontSize: 12, fontWeight: 700, color: T.sub, letterSpacing: 0.5, marginTop: 16, marginBottom: 8 }}>RÈGLES ESSENTIELLES</div>
          {REGLES_GENERALES.map((r, i) => (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "7px 0", borderBottom: i < REGLES_GENERALES.length - 1 ? `1px solid ${T.border}` : "none" }}>
              <i className={`ti ${r.icon}`} style={{ color: T.accent, fontSize: 16, flexShrink: 0, marginTop: 1 }}/>
              <span style={{ fontSize: 13, color: T.sub, lineHeight: 1.5 }}>{r.text}</span>
            </div>
          ))}

          <div style={{ marginTop: 14, padding: "10px 12px", background: T.warnBg, borderRadius: 8 }}>
            <div style={{ fontSize: 12, color: T.warn, lineHeight: 1.6 }}>
              ⚠️ Ces données sont indicatives. Consulte toujours la réglementation officielle locale avant de chasser — certaines zones côtières ont des arrêtés préfectoraux spécifiques.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
