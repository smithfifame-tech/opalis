import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/ui/Basics';
import { getSettings } from '@/lib/settings';

const DOCS: Record<string, { title: string; sections: [string, string][] }> = {
  cgv: { title: 'Conditions générales de vente', sections: [
    ['Objet', 'Les présentes conditions régissent la vente de contenus numériques (ebooks, formations, documents) et de prestations de services proposés sur la plateforme.'],
    ['Commande', 'La commande est validée après acceptation des présentes conditions et confirmation du paiement par la passerelle SaaSPay. Un récapitulatif est envoyé par e-mail.'],
    ['Prix', 'Les prix sont indiqués en francs CFA (XOF), toutes taxes comprises. Ils peuvent être modifiés à tout moment, le prix applicable étant celui affiché lors de la commande.'],
    ['Paiement', 'Le paiement s’effectue par Mobile Money via une page hébergée et sécurisée. La plateforme ne collecte ni ne stocke aucune donnée de paiement. Chaque transaction est vérifiée auprès de la passerelle avant livraison.'],
    ['Livraison des contenus numériques', 'L’accès est ouvert dès la confirmation du paiement, dans l’espace client et par code d’accès unique envoyé par e-mail. Les contenus sont personnels et non cessibles.'],
    ['Prestations de services', 'Les prestations font l’objet d’un cadrage et d’un planning communiqués après paiement ou acceptation du devis. Les délais indiqués sont des délais ouvrés.'],
    ['Propriété intellectuelle', 'Les contenus restent la propriété de leurs auteurs. Toute reproduction, diffusion ou revente est interdite.'],
    ['Droit de rétractation', 'Conformément à la nature des contenus numériques, le client reconnaît que l’exécution commence dès la confirmation du paiement. Voir la politique de remboursement.'],
    ['Litiges', 'En cas de différend, une solution amiable sera recherchée en priorité. À défaut, les juridictions compétentes du siège de l’éditeur seront saisies.'],
  ] },
  vendeurs: { title: 'Conditions des vendeurs', sections: [
    ['Certification', 'Toute personne peut demander à vendre sur la plateforme. La boutique est ouverte après vérification de l’identité et du sérieux du projet par l’équipe. La certification peut être suspendue en cas de manquement.'],
    ['Contenus autorisés', 'Le vendeur publie uniquement des contenus dont il détient les droits : ebooks, formations, documents, modèles et prestations. Les contenus illicites, trompeurs, plagiés ou contraires aux bonnes mœurs sont interdits et retirés.'],
    ['Commission', 'La plateforme prélève une commission sur le prix payé par le client pour chaque vente (taux affiché dans l’espace vendeur au moment de la vente). Le solde revient au vendeur.'],
    ['Portefeuille et délai de sécurité', 'Chaque vente crédite le portefeuille du vendeur. Les gains deviennent retirables après un court délai de sécurité destiné à couvrir les remboursements et les litiges.'],
    ['Retraits', 'Le vendeur demande un retrait vers son numéro Mobile Money enregistré. Les retraits sont envoyés via la passerelle SaaSPay ou par l’équipe de la plateforme. Les frais éventuels de l’opérateur peuvent s’appliquer.'],
    ['Remboursements', 'En cas de remboursement d’une commande, le montant correspondant est déduit du portefeuille du vendeur.'],
    ['Engagements', 'Le vendeur répond aux questions de ses clients, livre les prestations dans les délais annoncés et maintient ses contenus à jour. Il est seul responsable de ses obligations fiscales et sociales.'],
    ['Données d’identité', 'La pièce d’identité transmise est conservée de manière privée, consultable uniquement par l’équipe chargée de la vérification, et supprimée sur demande à la fermeture de la boutique.'],
  ] },
  confidentialite: { title: 'Politique de confidentialité', sections: [
    ['Données collectées', 'Nom, adresse e-mail, numéro de téléphone (paiement Mobile Money), historique de commandes et progression de lecture.'],
    ['Finalités', 'Exécution des commandes, accès aux contenus, support client, envoi d’e-mails transactionnels et, avec consentement, de la newsletter.'],
    ['Base légale', 'Exécution du contrat pour les commandes ; consentement pour la newsletter ; intérêt légitime pour la sécurité et la prévention de la fraude.'],
    ['Destinataires', 'Prestataires techniques strictement nécessaires : hébergement, base de données, passerelle de paiement, envoi d’e-mails. Aucune revente de données.'],
    ['Durée de conservation', 'Données de compte : durée de la relation ; données de facturation : durée légale ; newsletter : jusqu’au désabonnement.'],
    ['Vos droits', 'Accès, rectification, suppression, opposition et portabilité, sur simple demande via la page Contact.'],
    ['Sécurité', 'Mots de passe chiffrés, sessions signées, contenus servis par liens temporaires, accès aux données limité aux personnes habilitées.'],
  ] },
  cookies: { title: 'Politique de cookies', sections: [
    ['Cookies strictement nécessaires', 'Un cookie de session sécurisé (httpOnly) permet de vous maintenir connecté. Il ne peut pas être désactivé sans empêcher le fonctionnement du compte.'],
    ['Stockage local', 'Le panier, le code promotionnel saisi et l’éventuel code d’affiliation sont conservés dans votre navigateur, sans transmission à des tiers.'],
    ['Mesure d’audience', 'Aucun traceur publicitaire n’est déposé par défaut.'],
    ['Gestion', 'Vous pouvez supprimer ces données à tout moment depuis les paramètres de votre navigateur.'],
  ] },
  remboursement: { title: 'Politique de remboursement', sections: [
    ['Contenus numériques', 'Un contenu consulté ou téléchargé n’est pas remboursable, sauf défaut technique empêchant son utilisation et non résolu par le support sous 7 jours.'],
    ['Paiement en double', 'Tout paiement en double détecté par nos contrôles est signalé et remboursé intégralement.'],
    ['Prestations', 'Une prestation non démarrée peut être annulée et remboursée. Une prestation démarrée est facturée au prorata du travail réalisé.'],
    ['Procédure', 'Ouvrez un ticket depuis votre espace client en indiquant la référence de commande. Les remboursements sont effectués sur le moyen de paiement d’origine.'],
  ] },
};

export const revalidate = 60;
export function generateStaticParams() { return Object.keys(DOCS).map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { return { title: DOCS[(await params).slug]?.title ?? 'Page légale' }; }

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = DOCS[slug];
  if (!doc) notFound();
  const s = await getSettings();
  return (
    <div className="container grid gap-12 py-12 lg:grid-cols-[240px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Informations légales</p>
        <nav className="flex flex-wrap gap-2 lg:flex-col">
          {Object.entries(DOCS).map(([k, d]) => <Link key={k} href={`/legal/${k}`} className={`rounded-md px-3 py-2 text-sm ${k === slug ? 'bg-violet-50 font-medium text-violet-deep' : 'hover:bg-neutral-50'}`}>{d.title}</Link>)}
        </nav>
      </aside>
      <article className="max-w-3xl">
        <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: doc.title }]} />
        <h1 className="mt-6 text-display-md">{doc.title}</h1>
        <p className="mt-3 text-sm text-neutral-500">Éditeur : {s.store_name} · {s.address} · {s.contact_email} · Dernière mise à jour : décembre 2026</p>
        <div className="mt-10 space-y-10">
          {doc.sections.map(([t, body], i) => (
            <section key={t}><h2 className="text-xl font-semibold"><span className="mr-3 font-mono text-sm text-violet">{String(i + 1).padStart(2, '0')}</span>{t}</h2><p className="mt-3 leading-relaxed text-neutral-700">{body}</p></section>
          ))}
        </div>
        <p className="mt-12 rounded-lg bg-violet-50 p-4 text-sm text-violet-deep">Modèle à faire valider par un conseil juridique et à compléter avec vos mentions d’immatriculation.</p>
      </article>
    </div>
  );
}
