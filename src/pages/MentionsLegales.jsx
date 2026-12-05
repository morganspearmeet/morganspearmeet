import { T } from "@/theme";

const SECTIONS = [
  // NB: "Politique de confidentialité" et "Cookies" sont dans PolitiqueConfidentialite.jsx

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
    content: `En utilisant SpearMeet, tu acceptes les présentes CGU. Si tu n'acceptes pas ces conditions, cesse d'utiliser l'application.

SpearMeet est une plateforme communautaire dédiée à la chasse sous-marine. Elle permet de partager des témoignages de sorties, consulter des conditions météo et marines, et accéder à des informations réglementaires.

Les données météo et marines affichées sont fournies à titre indicatif uniquement. SpearMeet ne garantit pas leur exactitude. La chasse sous-marine est une activité comportant des risques inhérents (syncope, noyade, conditions changeantes). Tu la pratiques sous ta seule et entière responsabilité.

Il t'appartient de vérifier la réglementation en vigueur dans ta zone de pratique auprès des autorités compétentes (Affaires Maritimes, OFB).

SpearMeet se réserve le droit de supprimer tout contenu ou compte ne respectant pas ces conditions, sans préavis.`,
  },
  {
    title: "Limitation de responsabilité",
    content: `Dans toute la mesure permise par la loi applicable, SpearMeet et son éditeur ne sauraient être tenus responsables :

• Des dommages directs ou indirects résultant de la pratique de la chasse sous-marine, y compris en cas d'utilisation des informations fournies par l'application (conditions météo, marines, réglementation) ;
• De l'inexactitude, de l'interruption ou de l'indisponibilité des données affichées (météo, marées, webcams) ;
• Des contenus publiés par les utilisateurs (témoignages, photos, coordonnées de spots) ;
• Des pertes de données, interruptions de service ou dysfonctionnements techniques.

L'utilisation de SpearMeet ne dispense en aucun cas d'une évaluation personnelle et prudente des conditions réelles avant toute mise à l'eau.

La responsabilité de l'éditeur, si elle était retenue, serait limitée au montant éventuellement versé par l'utilisateur pour accéder au service au cours des douze mois précédant le fait générateur.`,
  },
  {
    title: "Résiliation et suspension de compte",
    content: `Tu peux supprimer ton compte à tout moment depuis Réglages → Supprimer mon compte. Cette suppression entraîne l'effacement de tes données personnelles dans les délais prévus par notre politique de confidentialité.

SpearMeet se réserve le droit de suspendre ou supprimer tout compte, sans préavis ni indemnité, en cas de :
• Violation des présentes CGU ;
• Comportement portant atteinte à l'intégrité de la communauté ou à la sécurité d'autres utilisateurs ;
• Usurpation d'identité ou fausse déclaration ;
• Utilisation de l'application à des fins illicites.

En cas de suspension que tu estimerais abusive, tu peux nous contacter à contact@spearmeet.fr.`,
  },
  {
    title: "Modification des CGU",
    content: `SpearMeet se réserve le droit de modifier les présentes CGU à tout moment, notamment pour s'adapter à l'évolution du service ou de la réglementation.

Les modifications entrent en vigueur dès leur publication dans l'application. En cas de modification substantielle, tu en seras informé par une notification dans l'application ou par email.

La poursuite de l'utilisation de SpearMeet après notification constitue une acceptation des nouvelles conditions. Si tu n'acceptes pas les modifications, tu peux supprimer ton compte.

La version en vigueur est toujours accessible depuis Réglages → Informations légales.`,
  },
  {
    title: "Droit applicable et juridiction",
    content: `Les présentes CGU sont régies par le droit français.

En cas de litige relatif à leur interprétation ou exécution, les parties s'efforceront de trouver une solution amiable. À défaut, les tribunaux compétents du ressort du domicile de l'éditeur seront seuls compétents.

Conformément aux articles L.611-1 et suivants du Code de la consommation, tu peux recourir gratuitement à un médiateur de la consommation en cas de litige non résolu. Contact : contact@spearmeet.fr`,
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

export default function MentionsLegales({ onBack, onPrivacy }) {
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
          Version 1.1 · En vigueur depuis le 1er décembre 2026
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

        {/* Lien vers politique de confidentialité */}
        {onPrivacy && (
          <button onClick={onPrivacy} style={{
            width: "100%", background: T.card, borderRadius: 14, padding: "14px 16px",
            border: `1px solid ${T.border}`, marginBottom: 12, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            textAlign: "left",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <i className="ti ti-shield-lock" style={{ fontSize: 18, color: T.accent }}/>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Politique de confidentialité</div>
                <div style={{ fontSize: 11, color: T.muted }}>RGPD · Données personnelles · Cookies</div>
              </div>
            </div>
            <i className="ti ti-chevron-right" style={{ fontSize: 16, color: T.sub }}/>
          </button>
        )}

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
