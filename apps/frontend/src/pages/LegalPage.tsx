import {localizeChild as xaLocalize, renderChild as xaRender} from '../i18n/phraseRuntime'
/**
 * Mentions legales — full i18n via useI18n.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LINKS } from '../config/links'
import { LEGAL_ENTITY, siretLabel } from '../config/legalEntity'
import { legalFooterDisclaimer } from '../components/FooterLegal'
import { useI18n } from '../i18n/I18nContext'

type Tab = 'mentions' | 'cgu' | 'privacy' | 'risk' | 'process' | 'terms'

// FR/EN layered legal notice. No service activation or contractual approval implied.
const sections = {
  "terms": [
    [
      "Ventes et contrats",
      "Sales and contracts",
      "Avant toute commande, identifiez le vendeur contractuel (xArtists ou vendeur tiers, professionnel ou particulier), le contenu ou bien, le prix total avec taxes et frais, le délai de livraison, les conditions de garantie, la durée et les modalités de résiliation. Une annonce ou un aperçu ne constitue pas un paiement confirmé. Les conditions particulières doivent être communiquées avant consentement.",
      "Before ordering, identify the contractual seller (xArtists or a third party, a trader or private seller), the content or goods, total price including taxes and fees, delivery time, warranty, duration and cancellation conditions. A listing or preview is not a confirmed payment. Specific terms must be provided before consent."
    ],
    [
      "Rétractation, remboursements et garanties",
      "Withdrawal, refunds and guarantees",
      "Pour les contrats à distance avec un professionnel, le délai légal de rétractation est en principe de 14 jours, sous réserve des exceptions légales. Pour un contenu numérique sans support matériel payant, la perte du droit suppose notamment début d’exécution, consentement exprès préalable, reconnaissance de cette perte et confirmation requise. Une signature blockchain n’annule pas à elle seule ce droit. Les exceptions (bien réellement personnalisé, par exemple) doivent être justifiées au cas par cas. Les garanties légales applicables et le recours pour inexécution sont préservés. Demandez les modalités au vendeur ; pour les contrats relevant de l’obligation depuis le 19 juin 2026, une fonction de rétractation en ligne doit être accessible. N’achetez pas si les informations et cette fonction requise manquent.",
      "For distance contracts with traders, the statutory withdrawal period is generally 14 days, subject to statutory exceptions. For paid digital content without a physical medium, withdrawal rights are lost only under the applicable conditions, including commencement, prior express consent, acknowledgment and required confirmation. A blockchain signature alone does not remove this right. Exceptions (such as genuinely personalised goods) require case-by-case justification. Applicable statutory guarantees and remedies for non-performance remain. Ask the seller for the procedure; for contracts covered by the obligation since 19 June 2026, an online withdrawal function must be accessible. Do not purchase if required information or that function is missing."
    ],
    [
      "Paiements et frais",
      "Payments and fees",
      "Les paiements en euros et crypto-actifs suivent des circuits distincts. Vérifiez le montant serveur, la devise, le destinataire, le réseau, les frais et les conditions du prestataire avant toute validation. N’envoyez aucun fonds vers une adresse de démonstration ni pour débloquer une fonctionnalité fermée. Une transaction confirmée sur chaîne peut être techniquement irréversible ; cela ne supprime pas les recours légaux, lesquels peuvent nécessiter une restitution distincte. Un paiement tiers est soumis à ses propres conditions, sans supprimer les obligations du vendeur.",
      "Euro and crypto-asset payments use distinct flows. Verify the server quote, currency, recipient, network, fees and provider terms before confirming. Do not send funds to demo addresses or to unlock closed features. A confirmed on-chain transaction may be technically irreversible; legal remedies remain and may require a separate transfer. Third-party payments follow their own terms without removing seller obligations."
    ],
    [
      "NFT, œuvres physiques et licences",
      "NFTs, physical art and licences",
      "La détention d’un jeton ne transfère pas automatiquement les droits d’auteur, une licence commerciale, ni la propriété matérielle. Un lien RWA décrit une revendication ou documentation de provenance ; vérifiez la preuve d’authenticité, les conditions de garde, de remise et le contrat de cession. Une empreinte ou une inscription sur chaîne ne prouve pas seule l’auteur, la propriété ou l’état de l’œuvre. Une licence d’exposition n’autorise pas automatiquement reproduction, revente de copies ou exploitation commerciale.",
      "Holding a token does not automatically transfer copyright, commercial licensing or physical ownership. An RWA link describes a provenance claim or record; verify authenticity evidence, custody and delivery terms and the transfer agreement. A hash or on-chain record alone does not establish authorship, ownership or condition. A display licence does not automatically permit copying, selling copies or commercial exploitation."
    ]
  ],
  "cgu": [
    [
      "Jeu, accès et âge",
      "Game, access and age",
      "L’expérience culturelle 3D de xArtists est en développement. La visite invitée et les quêtes locales ne garantissent pas la conservation de la progression, la valeur monétaire des objets ou l’accès aux services commerciaux. Les mineurs doivent respecter l’âge légal, les règles de leur pays et les autorisations parentales nécessaires ; aucune opération financière ou mise d’argent ne leur est destinée. Les fonctions de jeu d’argent et de mise réelle sont fermées ; les simulations n’accordent pas de droit à un gain.",
      "The xArtists 3D cultural experience is under development. Guest visits and local quests do not guarantee saved progress, monetary value for items or commercial access. Minors must follow applicable age requirements, national rules and necessary parental permissions; financial transactions and real-money betting are not intended for them. Real-money gambling and staking bets are closed; simulations confer no entitlement to winnings."
    ],
    [
      "Compte et portefeuille",
      "Account and wallet",
      "Le compte et le portefeuille sont distincts. Protégez vos identifiants ; ne transmettez jamais clé privée, phrase de récupération, fichier PEM ni code de validation. Contrôlez séparément la connexion, la signature et l’autorisation d’une transaction : relisez réseau, actif, destinataire, montant et frais. Annulez si un écran est ambigu. Les services non-custodiaux ne détiennent pas vos clés ; tout service de garde distinct exige ses propres conditions vérifiées.",
      "Accounts and wallets are distinct. Protect your credentials; never share a private key, recovery phrase, PEM file or verification code. Check connection, signature and transaction authorization separately: review network, asset, recipient, amount and fees. Cancel ambiguous prompts. Non-custodial services do not hold your keys; any separate custody service requires verified terms."
    ],
    [
      "Créateurs et annonces",
      "Creators and listings",
      "Publiez uniquement des œuvres et métadonnées dont vous détenez les droits ou autorisations. Indiquez la nature du bien, le vendeur, son statut professionnel ou particulier, la provenance, les droits transmis, le prix et les obligations de livraison. Les annonces trompeuses, contrefaçons, usurpations, faux certificats, fraude, manipulation, harcèlement et abus techniques sont interdits. Respectez les droits moraux de l’auteur et les licences des médias.",
      "Publish only works and metadata you have rights or permission to use. Identify the goods, seller, trader or private status, provenance, transferred rights, price and delivery duties. Misleading listings, counterfeiting, impersonation, false certificates, fraud, manipulation, harassment and technical abuse are prohibited. Respect authors’ moral rights and media licences."
    ],
    [
      "Signalements et modération",
      "Reporting and moderation",
      "Signalez à l’éditeur un abus, une annonce illicite ou une atteinte aux droits avec URL, motif précis et justificatifs pertinents. Le dépôt GitHub est public : n’y publiez aucune pièce d’identité, secret ni donnée personnelle ; un canal confidentiel dédié reste à confirmer. Un contenu ou compte peut être limité pour des motifs légaux, de sécurité ou de violation des règles, avec information motivée et contestation lorsque la loi l’exige. Ne confondez pas retrait d’affichage et suppression d’une inscription blockchain.",
      "Report abuse, illegal listings or rights infringement to the publisher with the URL, specific reason and relevant evidence. GitHub issues are public: do not post identity documents, secrets or personal data; a dedicated confidential channel remains to be confirmed. Content or accounts may be restricted for legal, safety or rule violations, with reasons and appeal where required. Removing a display is not the same as deleting a blockchain record."
    ]
  ],
  "privacy": [
    [
      "Données et finalités",
      "Data and purposes",
      "Le jeu peut conserver localement progression et préférences. Les fonctions de compte peuvent traiter les identifiants de connexion ; le portefeuille expose des adresses et transactions publiques. Les services sollicités peuvent recevoir des données nécessaires à leur fonctionnement, à la sécurité ou aux obligations légales. Les destinataires, bases légales, durées de conservation, transferts éventuels et coordonnées du responsable doivent être précisés pour chaque traitement avant son activation ; cette notice ne remplace pas l’inventaire RGPD complet.",
      "The game may store progress and preferences locally. Account functions may process login identifiers; wallets expose public addresses and transactions. Requested services may receive data necessary for operation, security or legal obligations. Recipients, legal bases, retention, possible transfers and controller contact must be specified per processing operation before activation; this notice is not a complete GDPR inventory."
    ],
    [
      "Traceurs et choix",
      "Trackers and choices",
      "Le stockage strictement nécessaire au service demandé est distinct des traceurs facultatifs. Les traceurs non nécessaires exigent un consentement préalable libre, avec refus et retrait aussi accessibles que l’acceptation, sauf exemption légale applicable. Le navigateur permet d’effacer le stockage local, ce qui peut effacer la progression ; ceci ne remplace pas une interface de consentement requise.",
      "Storage strictly necessary for the requested service differs from optional trackers. Non-essential trackers require freely given prior consent, with refusal and withdrawal as accessible as acceptance, unless a legal exemption applies. Clearing browser storage may erase progress; this does not replace a required consent interface."
    ],
    [
      "Vos droits et limites de la chaîne",
      "Your rights and blockchain limits",
      "Selon le traitement, vous pouvez demander accès, rectification, effacement, limitation, portabilité ou opposition, et retirer un consentement sans effet rétroactif. Les inscriptions blockchain peuvent rester publiques et immuables : évitez d’y inscrire des données personnelles et demandez examen des mesures possibles au responsable. Vous pouvez saisir la CNIL. Le canal confidentiel du responsable et les durées exactes restent à confirmer ; ne communiquez pas de données sensibles dans les issues publiques.",
      "Depending on processing, you may request access, rectification, erasure, restriction, portability or objection, and withdraw consent without retroactive effect. Blockchain records may remain public and immutable: avoid posting personal data on-chain and ask the controller to assess available measures. You may complain to CNIL. The confidential controller contact and precise retention periods still require confirmation; do not share sensitive information in public issues."
    ]
  ],
  "risk": [
    [
      "xOrus / Chorus : simulation",
      "xOrus / Chorus: simulation",
      "Les analyses sont éducatives, susceptibles d’erreurs, de données manquantes ou de retard. Chorus fonctionne en mode PAPER non exécutable ; ABSTAIN signifie absence de décision exploitable, non un ordre. Aucun rendement, prix futur, résultat ni conseil personnalisé n’est garanti. La consultation n’active ni trading automatique ni ordre réel.",
      "Analyses are educational and may contain errors, missing data or delays. Chorus is non-executable PAPER; ABSTAIN is not an executable decision or order. No return, future price, outcome or personalised advice is guaranteed. Viewing does not activate automated trading or a real order."
    ],
    [
      "Risques crypto et disponibilité",
      "Crypto risks and availability",
      "Les crypto-actifs peuvent perdre toute valeur ; les risques incluent volatilité, liquidité, contrats intelligents, réseaux, fraude, interopérabilité, erreurs d’adresse et pertes de clés. Un jeton dénommé NFT n’est pas automatiquement hors réglementation ; la qualification dépend de ses caractéristiques et des services. Un bytecode mainnet, une adresse publique ou un module 3D ne prouvent ni agrément, ni audit, ni service commercial opérationnel.",
      "Crypto-assets may lose all value; risks include volatility, liquidity, smart contracts, networks, fraud, interoperability, address errors and lost keys. Calling a token an NFT does not automatically exempt it from regulation; classification depends on its characteristics and services. Mainnet bytecode, a public address or a 3D module do not establish authorization, an audit or an operational commercial service."
    ],
    [
      "Responsabilités et recours",
      "Responsibilities and remedies",
      "xArtists reste responsable de ses propres obligations, notamment de l’information et de la fourniture des services qu’il contracte, dans les limites prévues par la loi. Le vendeur tiers demeure responsable des obligations qui lui incombent ; l’intermédiation n’exclut pas les obligations propres de la plateforme. L’utilisateur répond de ses actes et des autorisations qu’il donne. Aucune clause n’écarte les droits impératifs du consommateur ni les responsabilités légalement non excluables.",
      "xArtists remains responsible for its own obligations, including information and delivery of services it contracts to provide, as provided by law. Third-party sellers remain responsible for their duties; intermediation does not remove the platform’s own obligations. Users are responsible for their acts and authorizations. Nothing excludes mandatory consumer rights or liabilities that cannot legally be excluded."
    ]
  ],
  "process": [
    [
      "Vérifier avant de confirmer",
      "Check before confirming",
      "Consultez l’état réel du module et le contrat proposé. Gardez le devis, les conditions, la référence de commande et, s’il y a lieu, le hash de transaction. Ne payez pas pour une fonction fermée. Une démonstration, un prix indicatif ou un écran de préparation n’est pas une commande.",
      "Check actual module readiness and proposed terms. Keep the quote, terms, order reference and transaction hash where applicable. Do not pay for closed features. A demo, indicative price or preparation screen is not an order."
    ],
    [
      "Réclamation et litiges",
      "Complaints and disputes",
      "Adressez votre réclamation au vendeur ou à l’éditeur selon l’obligation concernée. Les consommateurs conservent leurs recours légaux, notamment auprès du médiateur compétent après réclamation préalable lorsqu’il s’applique, et des juridictions compétentes. Les coordonnées du médiateur et un contact confidentiel doivent être confirmés avant ouverture des ventes concernées. Vous pouvez aussi consulter SignalConso et les informations officielles ci-dessous.",
      "Direct your complaint to the seller or publisher depending on the obligation. Consumers retain legal remedies, including the competent mediator after a prior complaint where applicable, and competent courts. Mediator details and a confidential contact must be confirmed before the relevant sales open. You can also consult SignalConso and the official information below."
    ]
  ]
} as const
const sources = [
  [
    "Mentions obligatoires / mandatory disclosures",
    "https://entreprendre.service-public.gouv.fr/vosdroits/F37351"
  ],
  [
    "CGV / sales terms",
    "https://entreprendre.service-public.gouv.fr/vosdroits/F33527"
  ],
  [
    "Droit de rétractation / withdrawal",
    "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006069565/LEGISCTA000032221365"
  ],
  [
    "DGCCRF marketplace",
    "https://www.economie.gouv.fr/particuliers/mes-droits-conso/eviter-les-arnaques/arnaques-sur-les-places-de-marche-en-ligne-marketplaces-comment-les-eviter"
  ],
  [
    "RGPD / GDPR",
    "https://eur-lex.europa.eu/eli/reg/2016/679/oj"
  ],
  [
    "CNIL — traceurs / trackers",
    "https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi"
  ],
  [
    "DSA",
    "https://eur-lex.europa.eu/eli/reg/2022/2065"
  ],
  [
    "MiCA",
    "https://eur-lex.europa.eu/eli/reg/2023/1114"
  ],
  [
    "Code de la propriété intellectuelle · L111-3 / copyright",
    "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000039279821/2026-09-01"
  ],
  [
    "CNIL · Blockchain et RGPD / blockchain and GDPR",
    "https://www.cnil.fr/fr/technologies/blockchain-et-rgpd-quelles-solutions-pour-un-usage-responsable-en-presence-de-donnees-personnelles"
  ],
  [
    "SignalConso",
    "https://signal.conso.gouv.fr/"
  ]
] as const

export default function LegalPage() {
  const { t, lang } = useI18n()
  const fr = lang === 'fr'
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState<Tab>('mentions')
  const year = useMemo(() => new Date().getFullYear(), [])
  const siret = siretLabel()
  const siretMissing = LEGAL_ENTITY.siretStatus !== 'ok'

  const TABS: { id: Tab; labelKey: string }[] = [
    { id: 'mentions', labelKey: 'legal.tab.mentions' },
    { id: 'terms', labelKey: 'legal.tab.terms' },
    { id: 'cgu', labelKey: 'legal.tab.cgu' },
    { id: 'privacy', labelKey: 'legal.tab.privacy' },
    { id: 'risk', labelKey: 'legal.tab.risk' },
    { id: 'process', labelKey: 'legal.tab.process' },
  ]

  useEffect(() => {
    const raw = params.get('tab') as Tab | null
    setTab(raw && TABS.some(x => x.id === raw) ? raw : 'mentions')
    if (typeof window !== 'undefined' && window.location.pathname.includes('/legal/terms')) {
      setTab('terms')
    }
  }, [params])

  return (
    <div className="xa-page animate-fade-in space-y-5 pb-12 max-w-4xl">
      <header className="space-y-1">
        <p className="section-label text-zinc-400">{xaRender(t('legal.sectionLabel'))}</p>
        <h1 className="page-title">{xaRender(t('legal.title'))}</h1>
        <p className="page-sub">{xaRender(t('legal.subtitle'))}</p>
      </header>
      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-zinc-400 leading-relaxed">
        {legalFooterDisclaimer(fr)}
      </div>
      <section className="rounded-xl border border-white/10 p-3 space-y-2" aria-label={fr ? 'Résumé essentiel' : 'Key summary'}>
        <h2 className="font-semibold">{fr ? 'À retenir' : 'At a glance'}</h2>
        <p>{fr ? 'Visiter le jeu ne signifie pas acheter un service. Les analyses xOrus/Chorus sont non exécutables (PAPER). Aucun droit de propriété physique ou d’auteur ne découle automatiquement d’un NFT. Les services payants et signatures ont des conditions distinctes. Les mises réelles sont fermées. Vos droits légaux demeurent.' : 'Visiting the game is not a purchase. xOrus/Chorus analyses are non-executable (PAPER). NFTs do not automatically convey physical ownership or copyright. Paid services and signatures have separate terms. Real-money betting is closed. Your statutory rights remain.'}</p>
        <p role="note">{fr ? 'Notice en cours de consolidation : informations opérateur et procédures à compléter ; validation juridique requise avant activation commerciale.' : 'Notice being consolidated: operator information and procedures remain incomplete; legal review required before commercial activation.'}</p>
      </section>
      {xaRender(siretMissing && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-[12px] text-amber-100/90">
          {xaRender(t('legal.siretMissing'))}
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5">
        {xaRender(TABS.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setParams(p => { const next = new URLSearchParams(p); next.set('tab', item.id); return next }, {replace:true})}
            aria-pressed={tab === item.id}
            aria-controls="xa-legal-content"
            className={`rounded-full border min-h-[44px] px-3 py-2 text-xs font-medium ${
              tab === item.id
                ? 'border-white/25 bg-white/10 text-white'
                : 'border-white/10 text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {xaRender(t(item.labelKey))}
          </button>
        )))}
      </div>
      <article id="xa-legal-content" role="region" aria-label={t('legal.title')} className="card text-sm text-zinc-400 space-y-3 leading-relaxed">
        {xaRender(tab === 'mentions' && (
          <>
            <h2 className="text-base font-semibold text-white">{xaRender(t('legal.mentions.editor'))}</h2>
            <p>
              <strong className="text-zinc-200">{xaRender(LEGAL_ENTITY.productName)}</strong> —{xaRender(' ')}
              <strong className="text-zinc-200">{xaRender(LEGAL_ENTITY.publisherName)}</strong>.
            </p>
            <p>
              <span className="text-zinc-300">{xaRender(LEGAL_ENTITY.legalForm)}</span>
            </p>
            <p>
              {fr ? 'SIRET déclaré :' : 'Declared SIRET:'}{xaRender(' ')}
              <span className={`font-mono text-[13px] ${siretMissing ? 'text-amber-300' : 'text-zinc-300'}`}>
                {xaRender(siret)}
              </span>
            </p>
            <p>
              {xaRender(LEGAL_ENTITY.country)}. {xaRender(LEGAL_ENTITY.addressLine)}.
            </p>
            <p>
              <a className="text-[color:var(--xa-accent)] hover:underline" href={LINKS.github} target="_blank" rel="noreferrer">
                {xaRender("Neltud/xArtists ")}</a>
            </p>
            <h2 className="text-base font-semibold text-white pt-2">{xaRender(t('legal.mentions.hosting'))}</h2>
            <p>
              {xaRender(LEGAL_ENTITY.hoster)}. {xaRender(t('legal.mentions.hostingBody'))} ({xaRender(LEGAL_ENTITY.chain)}).
            </p>
            <h2 className="text-base font-semibold text-white pt-2">{xaRender(t('legal.mentions.contact'))}</h2>
            <p>
              {xaRender(LEGAL_ENTITY.contact)}
              {xaRender(LEGAL_ENTITY.contactEmail ? ` · ${LEGAL_ENTITY.contactEmail}` : '')}.
            </p>
            <p role="status" className="rounded-lg border border-amber-500/30 p-3">
              {fr ? 'Informations à compléter avant mise en vente : adresse professionnelle complète, téléphone, email de contact confidentiel, coordonnées de l’hébergeur, directeur de publication, TVA selon régime, médiateur et statut réglementaire si applicable. Les identifiants ci-dessus proviennent de la configuration de l’éditeur ; leur actualité doit être vérifiée. Le dépôt GitHub est public et ne doit pas recevoir de données personnelles.' : 'Information to complete before opening relevant sales: full business address, phone, confidential contact email, hosting provider contact details, publication director, VAT if applicable, mediator and regulatory status where required. The identifiers above come from the publisher’s configuration and require verification. GitHub issues are public and must not receive personal data.'}
            </p>
            <p className="text-[11px] text-zinc-600">
              © {xaRender(year)} {xaRender(LEGAL_ENTITY.publisherName)} / {xaRender(LEGAL_ENTITY.productName)}.
            </p>
          </>
        ))}
        {tab !== 'mentions' && sections[tab].map((row, i) => <details key={row[0]} open={i === 0 || undefined} className="rounded-lg border border-white/10 p-3">
          <summary className="cursor-pointer min-h-[44px] text-base font-semibold text-white">{fr ? row[0] : row[1]}</summary>
          <p className="leading-relaxed">{fr ? row[2] : row[3]}</p>
        </details>)}
        <details className="rounded-lg border border-white/10 p-3">
          <summary className="cursor-pointer min-h-[44px] font-semibold text-white">{fr ? 'Sources officielles · consultées le 24 décembre 2026' : 'Official sources · consulted 24 December 2026'}</summary>
          <p>{fr ? 'L’application des textes dépend du service et du contrat. Les références ne valent ni avis juridique ni preuve de conformité.' : 'The application of these rules depends on the service and contract. References are not legal advice or proof of compliance.'}</p>
          <ul className="list-disc pl-5 space-y-2">{sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer" className="underline">{label}</a></li>)}</ul>
        </details>
      </article>
      <p className="text-[11px] text-zinc-600">
        <Link to="/" className="text-[color:var(--xa-accent)] hover:underline">
          {xaRender(t('legal.nav.home'))}
        </Link>
        {xaRender(' · ')}
        <Link to="/agents" className="text-[color:var(--xa-accent)] hover:underline">
          {xaRender(t('legal.nav.packs'))}
        </Link>
      </p>
    </div>
  )
}
