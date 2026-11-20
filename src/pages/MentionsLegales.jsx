import { T } from "@/theme";

const SECTIONS = [
  {
    title: "Mentions légales",
    content: `SpearMeet est une application éditée par un particulier (personne physique).

Éditeur : Alexandre Péau
Email de contact : contact@spearmeet.fr
Hébergement : Vercel Inc., 340 Pine Street Suite 701, San Francisco, CA 94104, USA — vercel.com
Base de données : Supabase Inc. — supabase.com

Directeur de publication : l'éditeur.`,
  },
  {
    title: "Conditions Générales d'Utilisation",
    content: `En utilisant SpearMeet, tu acceptes les présentes CGU.

SpearMeet est une plateforme communautaire dédiée à la chasse sous-marine. Elle permet de partager des témoignages de sorties, consulter des conditions météo et marines, et accéder à des informations réglementaires.

Les données météo et marines affichées sont fournies à titre indicatif uniquement. SpearMeet ne garantit pas leur exactitude. La chasse sous-marine est une activité comportant des risques inhérents (syncope, noyade, conditions changeantes). Tu la pratiques sous ta seule et entière responsabilité.

Il t'appartient de vérifier la réglementation en vigueur dans ta zone de pratique auprès des autorités compétentes (Affaires Maritimes, OFB).

SpearMeet se réserve le droit de supprimer tout contenu ou compte ne respectant pas ces conditions, sans préavis.

Loi applicable : droit français.`,
  },
  {
    title: "Politique de confidentialité",
    content: `Données collectées : email, pseudonyme, région, niveau de pratique, photos de profil, témoignages de sorties, coordonnées GPS de spots (selon ta configuration de visibilité), adresse IP et logs techniques.

Finalités : fonctionnement du service, modération, amélioration de l'application.

Sous-traitants : Vercel (hébergement), Supabase (base de données et authentification). Ces prestataires disposent de leurs propres politiques de confidentialité.

Durée de conservation : jusqu'à suppression de ton compte, ou 3 ans après ta dernière connexion.

Tes droits (RGPD) : accès, rectification, suppression, portabilité de tes données. Pour toute demande : contact@spearmeet.fr. Tu peux également supprimer ton compte directement depuis cette page (onglet Profil → Supprimer mon compte).

Réclamation : tu peux contacter la CNIL sur cnil.fr.`,
  },
  {
    title: "Cookies et stockage local",
    content: `SpearMeet utilise :
• Des cookies de session Supabase (authentification) — strictement nécessaires, aucun consentement requis.
• Le stockage local de ton navigateur (localStorage) pour : le cache météo hors-ligne, tes spots favoris, tes préférences d'affichage. Ces données restent sur ton appareil et ne sont pas transmises à des tiers.

Aucun cookie publicitaire ni outil d'analyse tiers n'est utilisé à ce jour.`,
  },
  {
    title: "Propriété intellectuelle",
    content: `Le code, le design, la marque "SpearMeet" et la base de données sont la propriété exclusive de l'éditeur. Toute reproduction sans autorisation est interdite.

Les contenus que tu publies (photos, témoignages, données de spots) restent ta propriété. En les publiant sur SpearMeet, tu accordes à l'éditeur une licence non exclusive d'affichage et de modération pour le bon fonctionnement du service.`,
  },
  {
    title: "Avertissement sécurité",
    content: `⚠️ La chasse sous-marine est une activité de pleine nature comportant des risques sérieux pouvant entraîner des blessures graves ou la mort (syncope hypoxique, noyade, conditions météo changeantes, faune marine).

Les informations de conditions affichées dans SpearMeet sont indicatives et ne se substituent pas à une évaluation professionnelle des conditions réelles.

En cas d'urgence en mer : CROSS — 196 (gratuit, 24h/24).

SpearMeet ne peut être tenu responsable d'un accident survenu lors d'une sortie de chasse sous-marine.`,
  },
];

export default function MentionsLegales({ onBack }) {
  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 10 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.sub,
          fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1 }}>
          <i className="ti ti-arrow-left"/>
        </button>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: T.text }}>Informations légales</div>
          <div style={{ fontSize: 11, color: T.sub }}>CGU · Confidentialité · Cookies</div>
        </div>
      </div>

      <div style={{ padding: "16px 16px" }}>
        {/* Version */}
        <div style={{ fontSize: 11, color: T.muted, marginBottom: 16 }}>
          Version 1.0 · En vigueur depuis le 1er novembre 2026
        </div>

        {SECTIONS.map((s, i) => (
          <div key={i} style={{
            background: T.card, borderRadius: 14, padding: "16px",
            marginBottom: 12, border: `1px solid ${T.border}`,
          }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: T.accent, marginBottom: 10 }}>
              {s.title}
            </div>
            <div style={{ fontSize: 13, color: T.sub, lineHeight: 1.7, whiteSpace: "pre-line" }}>
              {s.content}
            </div>
          </div>
        ))}

        {/* Contact */}
        <div style={{ background: T.surface, borderRadius: 14, padding: 16,
          border: `1px solid ${T.border}`, textAlign: "center" }}>
          <div style={{ fontSize: 12, color: T.sub, marginBottom: 4 }}>
            Questions juridiques ou demande de suppression de données
          </div>
          <a href="mailto:contact@spearmeet.fr" style={{ fontSize: 13, color: T.accent, fontWeight: 700 }}>
            contact@spearmeet.fr
          </a>
        </div>
      </div>
    </div>
  );
}
