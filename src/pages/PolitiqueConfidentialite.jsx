import { T } from "@/theme";

const SECTIONS = [
  {
    title: "Responsable du traitement",
    content: `Alexandre Péau
Email : contact@spearmeet.fr
Application : SpearMeet

En tant qu'éditeur de SpearMeet, Alexandre Péau est responsable du traitement de tes données personnelles au sens du Règlement (UE) 2016/679 (RGPD).`,
  },
  {
    title: "Données collectées",
    content: `Lors de ton inscription et utilisation de SpearMeet, les données suivantes peuvent être collectées :

• Identité et contact : adresse email, pseudonyme
• Profil de pratique : région, niveau de pratique
• Contenus publiés : photos de profil, témoignages de sorties, coordonnées GPS de spots (selon ta configuration de visibilité)
• Données techniques : adresse IP, logs de connexion, type d'appareil, version de l'application`,
  },
  {
    title: "Finalités et bases légales",
    content: `Tes données sont traitées pour les finalités suivantes :

• Fonctionnement du service (authentification, affichage de contenu) — base légale : exécution du contrat (CGU)
• Modération des contenus et sécurité de la communauté — base légale : intérêt légitime
• Amélioration de l'application (analyse des usages) — base légale : intérêt légitime
• Respect de nos obligations légales — base légale : obligation légale`,
  },
  {
    title: "Sous-traitants",
    content: `SpearMeet fait appel aux sous-traitants suivants, qui disposent chacun de leur propre politique de confidentialité :

• Vercel Inc. (340 Pine Street Suite 701, San Francisco, CA 94104, USA) — hébergement de l'application
• Supabase Inc. — base de données et authentification

Ces prestataires traitent tes données uniquement pour les besoins du service SpearMeet et dans le respect du RGPD (clauses contractuelles types pour les transferts hors UE).`,
  },
  {
    title: "Durée de conservation",
    content: `Tes données sont conservées :

• Tant que ton compte est actif
• Ou pendant 3 ans après ta dernière connexion, en l'absence d'activité

À l'issue de cette période, tes données sont supprimées ou anonymisées. En cas de suppression volontaire de ton compte, tes données personnelles sont effacées dans un délai de 30 jours, à l'exception des données nécessaires au respect d'obligations légales.`,
  },
  {
    title: "Tes droits (RGPD)",
    content: `Conformément au RGPD, tu disposes des droits suivants sur tes données :

• Droit d'accès : obtenir une copie des données que nous détenons sur toi
• Droit de rectification : corriger des données inexactes
• Droit à l'effacement : demander la suppression de tes données
• Droit à la portabilité : recevoir tes données dans un format structuré
• Droit d'opposition : t'opposer à un traitement basé sur l'intérêt légitime
• Droit à la limitation : demander la suspension temporaire d'un traitement

Pour exercer ces droits : contact@spearmeet.fr

Tu peux également supprimer ton compte directement depuis Réglages → Supprimer mon compte, ce qui entraîne l'effacement de tes données personnelles.`,
  },
  {
    title: "Cookies et stockage local",
    content: `SpearMeet utilise :

• Cookies de session Supabase (authentification) — strictement nécessaires au fonctionnement, aucun consentement requis.
• Stockage local (localStorage) pour : le cache météo hors-ligne, tes spots favoris, tes préférences d'affichage. Ces données restent sur ton appareil et ne sont pas transmises à des tiers.

Aucun cookie publicitaire ni outil d'analyse tiers (Google Analytics, etc.) n'est utilisé à ce jour.`,
  },
  {
    title: "Sécurité",
    content: `SpearMeet met en œuvre les mesures techniques et organisationnelles appropriées pour protéger tes données contre tout accès non autorisé, perte ou altération :

• Chiffrement des communications (HTTPS/TLS)
• Authentification sécurisée via Supabase (tokens JWT)
• Accès aux données limité aux seuls sous-traitants nécessaires au service`,
  },
  {
    title: "Réclamation auprès de la CNIL",
    content: `Si tu estimes que tes droits ne sont pas respectés, tu peux introduire une réclamation auprès de la Commission Nationale de l'Informatique et des Libertés (CNIL) :

cnil.fr — 3 Place de Fontenoy, 75007 Paris

Nous t'encourageons à nous contacter en premier lieu à contact@spearmeet.fr afin de trouver une solution amiable.`,
  },
];

export default function PolitiqueConfidentialite({ onBack }) {
  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 10,
      }}>
        <button onClick={onBack} style={{
          background: "none", border: "none", color: T.sub,
          fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1,
        }}>
          <i className="ti ti-arrow-left"/>
        </button>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: T.text }}>Politique de confidentialité</div>
          <div style={{ fontSize: 11, color: T.sub }}>RGPD · Données personnelles · Cookies</div>
        </div>
      </div>

      <div style={{ padding: "16px 16px" }}>
        {/* Version */}
        <div style={{ fontSize: 11, color: T.muted, marginBottom: 16 }}>
          Version 1.0 · En vigueur depuis le 1er décembre 2026
        </div>

        {/* Intro */}
        <div style={{
          background: T.accentBg, borderRadius: 14, padding: "14px 16px",
          border: `1px solid ${T.accent}22`, marginBottom: 16,
          display: "flex", gap: 10, alignItems: "flex-start",
        }}>
          <i className="ti ti-shield-lock" style={{ fontSize: 20, color: T.accent, flexShrink: 0, marginTop: 1 }}/>
          <div style={{ fontSize: 12, color: T.sub, lineHeight: 1.6 }}>
            SpearMeet respecte ta vie privée. Cette politique explique quelles données sont collectées,
            pourquoi, et comment tu peux exercer tes droits.
          </div>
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
        <div style={{
          background: T.surface, borderRadius: 14, padding: 16,
          border: `1px solid ${T.border}`, textAlign: "center",
        }}>
          <div style={{ fontSize: 12, color: T.sub, marginBottom: 4 }}>
            Demande relative à tes données personnelles
          </div>
          <a href="mailto:contact@spearmeet.fr" style={{ fontSize: 13, color: T.accent, fontWeight: 700 }}>
            contact@spearmeet.fr
          </a>
        </div>
      </div>
    </div>
  );
}
