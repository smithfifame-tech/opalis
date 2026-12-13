import bcrypt from 'bcryptjs';
import type {
  AccessCode, Affiliate, Category, ContactMessage, Coupon, EmailLog, Entitlement, Faq, Notification, Order, OrderItem,
  PaymentTransaction, Product, Promotion, Review, Seller, SellerLedgerEntry, ServiceRequest, SettingsRow, StoreSettings, Testimonial, Ticket, TicketMessage, User, Withdrawal, Boost,
} from './types';

/* Données de démonstration — utilisées par le mode démo et par `npm run db:seed`. */

export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@opalis.demo', password: 'Admin2026!' },
  customer: { email: 'client@opalis.demo', password: 'Client2026!' },
  seller: { email: 'vendeur@opalis.demo', password: 'Vendeur2026!' },
};

export const DEFAULT_SETTINGS: StoreSettings = {
  store_name: 'OPALIS',
  tagline: 'Le savoir qui fait avancer.',
  contact_email: 'bonjour@opalis.store',
  contact_phone: '+229 01 00 00 00 00',
  address: 'Cotonou, Bénin',
  currency: 'XOF',
  announcement: { enabled: true, text: 'Nouveau : la formation « Next.js pour entrepreneurs » est disponible.', link_label: 'Voir les offres', link_href: '/boutique?tri=nouveautes' },
  marketplace: { enabled: true, commission_percent: 4, hold_days: 3, min_withdrawal: 2000, boost_enabled: true, boost_packages: [{ days: 3, price: 1500 }, { days: 7, price: 3000 }, { days: 30, price: 10000 }] },
  socials: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com' },
    { label: 'Instagram', href: 'https://www.instagram.com' },
    { label: 'YouTube', href: 'https://www.youtube.com' },
    { label: 'Facebook', href: 'https://www.facebook.com' },
  ],
  payments_test_mode: true,
  maintenance: false,
};

// PRNG déterministe pour un jeu de données stable
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
const uid = () => crypto.randomUUID();
const daysAgo = (d: number, h = 10) => { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, (d * 7) % 60, 0, 0); return t.toISOString(); };
const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function buildSeed() {
  const now = new Date().toISOString();
  const r = rng(42);

  const cat = (name: string, kind: Category['kind'], description: string, sort: number): Category =>
    ({ id: uid(), slug: slugify(name), name, kind, description, sort, created_at: now });
  const categories = [
    cat('Business & Entrepreneuriat', 'ebook', 'Stratégies concrètes pour lancer et développer une activité.', 1),
    cat('Marketing & Vente', 'ebook', 'Attirer, convaincre et fidéliser vos clients.', 2),
    cat('Développement personnel', 'ebook', 'Méthodes pour mieux travailler et mieux décider.', 3),
    cat('Design & Création', 'course', 'Formations vidéo aux outils de création modernes.', 4),
    cat('Tech & Développement', 'course', 'Apprendre à construire des produits numériques.', 5),
    cat('Data & Productivité', 'course', 'Analyser, automatiser, organiser.', 6),
    cat('Modèles & Kits', 'document', 'Documents prêts à l’emploi, modifiables.', 7),
    cat('Prestations', 'service', 'Accompagnement et réalisations sur mesure.', 8),
  ];
  const C = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

  const base = {
    currency: 'XOF', status: 'published' as const, language: 'Français', cover_image: null as string | null, preview_path: null as string | null, seller_id: null as string | null, file_path: null, file_name: null, video_chapters: [],
    compare_at_price: null, badge: null, featured: false, bestseller: false, format: null, pages: null, duration: null, level: null,
    curriculum: [], faq: [], delivery_days: null, created_at: now, updated_at: now,
  };
  const p = (o: Partial<Product> & Pick<Product, 'title' | 'type' | 'price'>): Product => {
    const sales = Math.round(40 + r() * 900);
    return {
      ...base, id: uid(), slug: slugify(o.title), subtitle: '', description: '', category_id: null, cover_variant: 0,
      features: [], includes: [], rating: Math.round((4.4 + r() * 0.6) * 10) / 10, reviews_count: Math.round(8 + r() * 140), sales_count: sales, views: Math.round(sales * (14 + r() * 30)), boosted_until: null,
      ...o,
    };
  };
  const ebookFaq = [
    { q: 'Sous quel format est livré l’ebook ?', a: 'En PDF haute définition, lisible dans le lecteur sécurisé de votre espace client, sur ordinateur, tablette et mobile.' },
    { q: 'Quand puis-je y accéder ?', a: 'Immédiatement après la confirmation de votre paiement par la passerelle. Vous recevez aussi un code d’accès unique par e-mail.' },
    { q: 'Les mises à jour sont-elles incluses ?', a: 'Oui, chaque nouvelle édition est ajoutée automatiquement à votre bibliothèque, sans frais.' },
  ];
  const courseFaq = [
    { q: 'Combien de temps ai-je accès à la formation ?', a: 'L’accès est illimité dans le temps, y compris aux futures mises à jour.' },
    { q: 'Faut-il des prérequis ?', a: 'Le niveau requis est indiqué sur la fiche. Chaque module commence par les fondamentaux nécessaires.' },
    { q: 'Puis-je reprendre là où je me suis arrêté ?', a: 'Oui, le lecteur mémorise votre progression et reprend automatiquement au bon moment.' },
  ];
  const chapters = [{ title: 'Introduction', start: 0 }, { title: 'Les fondamentaux', start: 12 }, { title: 'Mise en pratique', start: 26 }, { title: 'Synthèse', start: 40 }];
  const demoPdf = { file_path: 'demo:ebook-demo.pdf', file_name: 'ebook.pdf' };
  const demoVideo = { file_path: 'demo:video-demo.mp4', file_name: 'lecon.mp4', video_chapters: chapters };

  const products: Product[] = [
    p({ title: 'Le Système Freelance', type: 'ebook', price: 9900, compare_at_price: 14900, category_id: C['business-entrepreneuriat'], cover_variant: 0, badge: 'Meilleure vente', featured: true, bestseller: true,
      subtitle: 'Trouver ses clients, fixer ses prix et vivre de son expertise.', format: 'PDF', pages: 184, level: 'Débutant', ...demoPdf, faq: ebookFaq,
      description: 'Un guide méthodique pour transformer une compétence en activité indépendante rentable. De la définition de votre offre à la négociation de vos premiers contrats, chaque chapitre se termine par une action concrète.',
      features: ['12 chapitres structurés', '40 modèles de messages de prospection', 'Grille de tarification prête à l’emploi', 'Études de cas réelles'],
      includes: ['Ebook PDF 184 pages', 'Classeur de tarification', 'Accès aux mises à jour'] }),
    p({ title: 'Marketing Digital Essentiel', type: 'ebook', price: 7900, category_id: C['marketing-vente'], cover_variant: 1, featured: true, bestseller: true, badge: 'Populaire',
      subtitle: 'Le socle complet pour attirer des clients en ligne.', format: 'PDF', pages: 152, level: 'Débutant', ...demoPdf, faq: ebookFaq,
      description: 'Positionnement, contenu, réseaux sociaux, e-mail, publicité : l’essentiel du marketing numérique expliqué simplement, avec un plan d’action sur 90 jours.',
      features: ['Plan d’action sur 90 jours', 'Calendrier éditorial', 'Checklists par canal'], includes: ['Ebook PDF 152 pages', 'Calendrier éditorial'] }),
    p({ title: 'Copywriting qui convertit', type: 'ebook', price: 6900, category_id: C['marketing-vente'], cover_variant: 2, bestseller: true,
      subtitle: 'Écrire des pages et des messages qui font agir.', format: 'PDF', pages: 128, level: 'Intermédiaire', ...demoPdf, faq: ebookFaq,
      description: 'Les structures persuasives éprouvées, appliquées aux pages de vente, aux e-mails et aux publications. Plus de 60 exemples annotés.',
      features: ['60 exemples annotés', '15 structures de texte', 'Banque d’accroches'], includes: ['Ebook PDF 128 pages'] }),
    p({ title: 'Finances personnelles, la méthode claire', type: 'ebook', price: 5900, category_id: C['developpement-personnel'], cover_variant: 3,
      subtitle: 'Budget, épargne et investissement sans jargon.', format: 'PDF', pages: 112, level: 'Débutant', ...demoPdf, faq: ebookFaq,
      description: 'Une méthode simple pour reprendre le contrôle de son budget, constituer une épargne de précaution et préparer ses projets.',
      features: ['Méthode en 5 étapes', 'Tableau budgétaire'], includes: ['Ebook PDF 112 pages', 'Tableau budgétaire'] }),
    p({ title: 'Productivité profonde', type: 'ebook', price: 4900, category_id: C['developpement-personnel'], cover_variant: 4,
      subtitle: 'Faire moins, mais mieux.', format: 'PDF', pages: 96, level: 'Débutant', ...demoPdf, faq: ebookFaq,
      description: 'Organiser ses journées autour de l’essentiel, protéger sa concentration et réduire la charge mentale.',
      features: ['Rituels hebdomadaires', 'Matrice des priorités'], includes: ['Ebook PDF 96 pages'] }),
    p({ title: 'Lancer sa boutique en ligne', type: 'ebook', price: 11900, category_id: C['business-entrepreneuriat'], cover_variant: 5, featured: true, badge: 'Nouveau',
      subtitle: 'Du produit à la première vente, étape par étape.', format: 'PDF', pages: 208, level: 'Intermédiaire', ...demoPdf, faq: ebookFaq,
      description: 'Choisir sa niche, construire son catalogue, mettre en place le paiement mobile, la livraison et le service client.',
      features: ['Checklist de lancement', 'Modèles de fiches produits', 'Guide paiement mobile'], includes: ['Ebook PDF 208 pages', 'Checklist de lancement'] }),
    p({ title: 'Maîtriser Figma de A à Z', type: 'course', price: 39000, compare_at_price: 49000, category_id: C['design-creation'], cover_variant: 6, featured: true, bestseller: true, badge: '-20 %',
      subtitle: 'Concevoir des interfaces professionnelles.', format: 'Vidéo HD', duration: '9 h 30', level: 'Débutant', ...demoVideo, faq: courseFaq,
      description: 'Une formation complète pour concevoir des maquettes, des systèmes de design et des prototypes interactifs comme les équipes produit.',
      features: ['42 leçons vidéo', 'Fichiers sources fournis', 'Projet final corrigé', 'Certificat de réussite'],
      includes: ['9 h 30 de vidéo', 'Fichiers Figma', 'Accès illimité'],
      curriculum: [
        { title: 'Prise en main', lessons: [{ title: 'L’interface', duration: '08:12' }, { title: 'Cadres et grilles', duration: '11:40' }] },
        { title: 'Composants & variantes', lessons: [{ title: 'Créer un composant', duration: '14:05' }, { title: 'Auto layout', duration: '18:22' }] },
        { title: 'Prototypage', lessons: [{ title: 'Interactions', duration: '12:30' }, { title: 'Smart animate', duration: '09:48' }] },
      ] }),
    p({ title: 'Next.js pour entrepreneurs', type: 'course', price: 59000, category_id: C['tech-developpement'], cover_variant: 7, featured: true, badge: 'Nouveau',
      subtitle: 'Construire et mettre en ligne son produit web.', format: 'Vidéo HD', duration: '14 h', level: 'Intermédiaire', ...demoVideo, faq: courseFaq,
      description: 'De la page d’accueil au paiement en ligne : construire une application moderne avec Next.js, une base de données et un déploiement en production.',
      features: ['58 leçons', 'Code source complet', 'Déploiement guidé'], includes: ['14 h de vidéo', 'Code source', 'Accès illimité'],
      curriculum: [
        { title: 'Fondations', lessons: [{ title: 'Routes et pages', duration: '15:10' }, { title: 'Composants serveur', duration: '17:45' }] },
        { title: 'Données', lessons: [{ title: 'Base de données', duration: '21:00' }, { title: 'Authentification', duration: '19:30' }] },
        { title: 'Production', lessons: [{ title: 'Paiement en ligne', duration: '16:20' }, { title: 'Mise en ligne', duration: '10:05' }] },
      ] }),
    p({ title: 'Publicité Meta Ads performante', type: 'course', price: 45000, category_id: C['design-creation'], cover_variant: 8, bestseller: true,
      subtitle: 'Des campagnes rentables, mesurées et pilotées.', format: 'Vidéo HD', duration: '7 h 15', level: 'Intermédiaire', ...demoVideo, faq: courseFaq,
      description: 'Structurer ses campagnes, créer des visuels efficaces, lire les indicateurs et optimiser son budget publicitaire.',
      features: ['31 leçons', 'Modèles de campagnes', 'Tableau de suivi'], includes: ['7 h 15 de vidéo', 'Tableau de suivi'],
      curriculum: [{ title: 'Stratégie', lessons: [{ title: 'Objectifs et audiences', duration: '13:00' }] }, { title: 'Optimisation', lessons: [{ title: 'Lire les résultats', duration: '15:30' }] }] }),
    p({ title: 'Excel & analyse de données', type: 'course', price: 29000, category_id: C['data-productivite'], cover_variant: 9,
      subtitle: 'Des tableaux aux tableaux de bord.', format: 'Vidéo HD', duration: '6 h', level: 'Débutant', ...demoVideo, faq: courseFaq,
      description: 'Formules, tableaux croisés dynamiques et tableaux de bord pour piloter une activité avec des chiffres fiables.',
      features: ['26 leçons', 'Fichiers d’exercices'], includes: ['6 h de vidéo', 'Exercices corrigés'],
      curriculum: [{ title: 'Bases', lessons: [{ title: 'Formules essentielles', duration: '12:40' }] }, { title: 'Analyse', lessons: [{ title: 'TCD', duration: '16:10' }] }] }),
    p({ title: 'Pack contrats freelance', type: 'document', price: 9900, category_id: C['modeles-kits'], cover_variant: 10, bestseller: true,
      subtitle: '8 modèles de contrats et devis modifiables.', format: 'DOCX + PDF', pages: 46, ...demoPdf,
      description: 'Contrat de prestation, devis, conditions générales, accord de confidentialité : des modèles clairs, à adapter à votre activité.',
      features: ['8 modèles', 'Formats Word et PDF', 'Notice d’utilisation'], includes: ['8 documents modifiables'] }),
    p({ title: 'Business plan modèle', type: 'document', price: 7900, category_id: C['modeles-kits'], cover_variant: 11,
      subtitle: 'Un plan complet, prêt à présenter.', format: 'DOCX + XLSX', pages: 32, ...demoPdf,
      description: 'Trame rédigée, prévisionnel financier automatisé sur 3 ans et exemples commentés.',
      features: ['Prévisionnel automatisé', 'Trame rédigée'], includes: ['Document Word', 'Classeur financier'] }),
    p({ title: 'Kit Notion organisation', type: 'document', price: 3900, category_id: C['modeles-kits'], cover_variant: 12,
      subtitle: 'Un espace de travail clé en main.', format: 'Modèle Notion + PDF', pages: 12, ...demoPdf,
      description: 'Projets, clients, contenus et finances réunis dans un seul espace, prêt à dupliquer.',
      features: ['6 bases connectées', 'Guide vidéo'], includes: ['Lien de duplication', 'Guide PDF'] }),
    p({ title: 'Création de site vitrine', type: 'service', price: 250000, category_id: C['prestations'], cover_variant: 13, featured: true, delivery_days: 14,
      subtitle: 'Un site professionnel, rapide et optimisé.', format: 'Prestation',
      description: 'Conception et développement d’un site vitrine de 5 pages : design sur mesure, version mobile, référencement de base et mise en ligne.',
      features: ['Design sur mesure', '5 pages', 'Optimisé mobile et SEO', '2 cycles de retouches'], includes: ['Maquette', 'Développement', 'Mise en ligne', '30 jours de support'] }),
    p({ title: 'Identité visuelle complète', type: 'service', price: 175000, category_id: C['prestations'], cover_variant: 14, delivery_days: 10,
      subtitle: 'Logo, palette, typographies et charte.', format: 'Prestation',
      description: 'Création d’une identité cohérente : logo et déclinaisons, palette, typographies, charte graphique et supports essentiels.',
      features: ['3 pistes créatives', 'Charte graphique PDF', 'Fichiers sources'], includes: ['Logo', 'Charte', 'Cartes de visite'] }),
    p({ title: 'Audit marketing & stratégie', type: 'service', price: 95000, category_id: C['prestations'], cover_variant: 15, delivery_days: 7,
      subtitle: 'Un diagnostic précis et un plan d’action priorisé.', format: 'Prestation',
      description: 'Analyse de votre présence en ligne, de vos canaux et de vos concurrents, restituée en visioconférence avec un plan d’action sur 90 jours.',
      features: ['Rapport détaillé', 'Restitution de 60 min', 'Plan sur 90 jours'], includes: ['Rapport PDF', 'Visioconférence'] }),
  ];
  const P = Object.fromEntries(products.map((x) => [x.slug, x]));

  const hash = (pw: string) => bcrypt.hashSync(pw, 10);
  const mkUser = (name: string, email: string, role: User['role'], pw: string | null, d: number): User => ({
    id: uid(), email, name, phone: null, password_hash: pw ? hash(pw) : '!', role, status: 'active', newsletter: r() > 0.5,
    avatar_seed: Math.floor(r() * 6), created_at: daysAgo(d), last_login_at: null,
  });
  const admin = mkUser('Administrateur OPALIS', DEMO_ACCOUNTS.admin.email, 'superadmin', DEMO_ACCOUNTS.admin.password, 60);
  const customer = { ...mkUser('Aïcha Dossou', DEMO_ACCOUNTS.customer.email, 'customer', DEMO_ACCOUNTS.customer.password, 40), phone: '+2290197000000' };
  const names = ['Koffi Mensah', 'Fatou Diallo', 'Jean Agossou', 'Mariam Traoré', 'Serge Hounkpè', 'Awa Ndiaye', 'Paul Zinsou', 'Nadia Kouassi', 'Ibrahim Sow', 'Clarisse Adjovi', 'Yannick Gbaguidi', 'Sophie Tchibozo'];
  const others = names.map((n, i) => mkUser(n, `${slugify(n).replace('-', '.')}@exemple.com`, 'customer', null, 3 + i * 2));
  const sellerUser = { ...mkUser('Rodrigue Akplogan', DEMO_ACCOUNTS.seller.email, 'customer', DEMO_ACCOUNTS.seller.password, 30), phone: '+2290196112233' };
  const users = [admin, customer, sellerUser, ...others];
  // Vendeur certifié de démonstration, propriétaire de deux produits
  const demoSeller: Seller = {
    id: uid(), user_id: sellerUser.id, shop_name: 'Studio Akplogan', slug: 'studio-akplogan', bio: 'Designer et formateur basé à Cotonou. Je partage mes méthodes pour créer des visuels professionnels et vendre ses services en ligne.',
    specialty: 'Design & freelance', logo: null, banner: null, legal_name: 'Rodrigue Akplogan', phone: '+2290196112233', network: 'mtn_bj', country: 'BJ', id_document: null,
    status: 'approved', review_note: null, commission_percent: null, approved_at: daysAgo(28), created_at: daysAgo(30), updated_at: daysAgo(28),
  };
  for (const slug of ['le-systeme-freelance', 'pack-contrats-freelance']) if (P[slug]) P[slug].seller_id = demoSeller.id;
  const ledger: SellerLedgerEntry[] = []; const withdrawals: Withdrawal[] = [];
  // Démo : un produit du vendeur est boosté (visible dans « À la une »)
  const boosts: Boost[] = [];
  const boosted = P['le-systeme-freelance'];
  if (boosted) {
    const ends = new Date(Date.now() + 5 * 86_400_000).toISOString();
    boosted.boosted_until = ends;
    boosts.push({ id: uid(), product_id: boosted.id, seller_id: demoSeller.id, days: 7, price: 3000, status: 'active', paid_with: 'wallet', order_id: null, starts_at: daysAgo(2), ends_at: ends, views_at_start: Math.max(0, boosted.views - 180), sales_at_start: Math.max(0, boosted.sales_count - 6), created_at: daysAgo(2) });
    ledger.push({ id: uid(), seller_id: demoSeller.id, kind: 'adjustment', amount: -3000, order_id: null, order_item_id: null, withdrawal_id: null, available_at: daysAgo(2), note: `Boost 7 jours — ${boosted.title}`, created_at: daysAgo(2) });
  }

  // Commandes payées réparties sur 30 jours (statistiques réalistes)
  const orders: Order[] = []; const items: OrderItem[] = []; const txs: PaymentTransaction[] = [];
  const codes: AccessCode[] = []; const ents: Entitlement[] = [];
  const sellable = products.filter((x) => x.type !== 'service');
  let n = 1000;
  const mkOrder = (u: User, prods: Product[], d: number, status: Order['status'] = 'paid') => {
    const subtotal = prods.reduce((s, x) => s + x.price, 0);
    const o: Order = {
      id: uid(), number: `OPL-${++n}`, user_id: u.id, email: u.email, name: u.name, phone: u.phone ?? '+2290196000000',
      status, payment_status: status === 'paid' ? 'paid' : status === 'failed' ? 'failed' : 'pending',
      subtotal, discount: 0, total: subtotal, currency: 'XOF', coupon_code: null, affiliate_code: r() > 0.8 ? 'AMINA10' : null,
      access_token: uid().replace(/-/g, ''), is_test: true, kind: 'products', boost_id: null, gift_name: null, gift_email: null, gift_message: null, paid_at: status === 'paid' ? daysAgo(d) : null, created_at: daysAgo(d), updated_at: daysAgo(d),
    };
    orders.push(o);
    for (const pr of prods) {
      const commission = pr.seller_id ? Math.round(pr.price * 0.04) : 0;
      const it: OrderItem = { id: uid(), order_id: o.id, product_id: pr.id, title: pr.title, type: pr.type, unit_price: pr.price, quantity: 1, seller_id: pr.seller_id, commission, seller_amount: pr.seller_id ? pr.price - commission : 0 };
      items.push(it);
      if (pr.seller_id && status === 'paid') ledger.push({ id: uid(), seller_id: pr.seller_id, kind: 'sale', amount: it.seller_amount, order_id: o.id, order_item_id: it.id, withdrawal_id: null, available_at: daysAgo(Math.max(0, d - 3)), note: `Vente ${o.number}`, created_at: daysAgo(d) });
      if (status === 'paid') {
        const code = `OPL-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        codes.push({ id: uid(), code, order_id: o.id, product_id: pr.id, email: u.email, user_id: u.id, status: 'redeemed', redeemed_at: daysAgo(d), created_at: daysAgo(d), note: null });
        if (!ents.some((e) => e.user_id === u.id && e.product_id === pr.id))
          ents.push({ id: uid(), user_id: u.id, product_id: pr.id, order_id: o.id, source: 'purchase', created_at: daysAgo(d) });
      }
    }
    txs.push({ id: uid(), public_id: `TX${uid().replace(/-/g, '').slice(0, 16).toUpperCase()}`, order_id: o.id, provider: 'test', provider_tx_id: `test_${n}`,
      checkout_url: null, status: status === 'paid' ? 'succeeded' : status === 'failed' ? 'failed' : 'pending', amount: o.total, currency: 'XOF',
      failure_reason: status === 'failed' ? 'Paiement refusé par l’opérateur' : null, raw: null, created_at: daysAgo(d), updated_at: daysAgo(d) });
    return o;
  };
  mkOrder(customer, [P['le-systeme-freelance'], P['maitriser-figma-de-a-a-z']], 12);
  mkOrder(customer, [P['marketing-digital-essentiel'], P['pack-contrats-freelance']], 5);
  for (let d = 29; d >= 0; d--) {
    const count = Math.floor(r() * 3) + (d % 7 === 2 ? 2 : 0);
    for (let k = 0; k < count; k++) {
      const u = others[Math.floor(r() * others.length)];
      const pick = [sellable[Math.floor(r() * sellable.length)]];
      if (r() > 0.7) { const b = sellable[Math.floor(r() * sellable.length)]; if (b.id !== pick[0].id) pick.push(b); }
      mkOrder(u, pick, d, r() > 0.92 ? 'failed' : 'paid');
    }
  }
  mkOrder(others[1], [P['excel-analyse-de-donnees']], 0, 'pending_payment');

  const reviews: Review[] = [];
  const reviewBodies = [
    ['Clair et directement applicable', 'Chaque chapitre se termine par une action. J’ai signé deux clients dès le premier mois.'],
    ['Exactement ce qu’il me fallait', 'Le contenu est dense mais très bien structuré, on progresse vite.'],
    ['Excellent rapport qualité-prix', 'Des exemples concrets, adaptés à notre marché. Je recommande.'],
    ['Très professionnel', 'Accès immédiat après le paiement, lecteur agréable, rien à redire.'],
  ];
  for (const pr of products) for (let i = 0; i < 3; i++) {
    const [title, body] = reviewBodies[(i + pr.cover_variant) % reviewBodies.length];
    reviews.push({ id: uid(), product_id: pr.id, user_id: null, author: names[(i * 3 + pr.cover_variant) % names.length], rating: i === 2 ? 4 : 5, title, body, verified: true, status: 'published', created_at: daysAgo(3 + i * 5) });
  }

  const ph = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=400&h=400&q=80`;
  const testimonials: Testimonial[] = [
    { id: uid(), name: 'Mariam Traoré', role: 'Consultante RH', rating: 5, featured: true, photo: ph('photo-1604438893858-783650500626'), created_at: now,
      body: 'Le Système Freelance m’a donné une méthode. En trois mois, j’ai doublé mon tarif journalier sans perdre un seul client.' },
    { id: uid(), name: 'Koffi Mensah', role: 'Designer produit', rating: 5, featured: true, photo: ph('photo-1612608793250-bc47d93e6178'), created_at: now,
      body: 'La formation Figma est la plus complète que j’ai suivie. Le lecteur reprend exactement là où je m’étais arrêté.' },
    { id: uid(), name: 'Clarisse Adjovi', role: 'Fondatrice, boutique en ligne', rating: 5, featured: true, photo: ph('photo-1550856741-ecb42c594950'), created_at: now,
      body: 'Paiement simple par Mobile Money, accès immédiat, support réactif. Une expérience digne des grandes plateformes.' },
    { id: uid(), name: 'Serge Hounkpè', role: 'Responsable marketing', rating: 4, featured: true, photo: ph('photo-1551625864-3e291c567ab2'), created_at: now,
      body: 'L’audit marketing a remis nos priorités dans le bon ordre. Le plan sur 90 jours est concret et chiffré.' },
  ];

  const faq = (question: string, answer: string, scope: Faq['scope'], sort: number): Faq => ({ id: uid(), question, answer, scope, sort, created_at: now });
  const faqs: Faq[] = [
    faq('Comment accéder à mes achats ?', 'Dès que la passerelle confirme votre paiement, vos produits apparaissent dans la Bibliothèque de votre espace client. Vous recevez également un code d’accès unique par e-mail, utilisable sur la page Déblocage.', 'general', 1),
    faq('Quels moyens de paiement acceptez-vous ?', 'Le Mobile Money (MTN MoMo, Moov Money, Celtiis Cash…) via notre passerelle sécurisée SaaSPay. Vous êtes redirigé vers une page de paiement hébergée et sécurisée.', 'payment', 2),
    faq('Mon paiement est-il sécurisé ?', 'Oui. Nous ne voyons ni ne stockons jamais vos informations de paiement. Chaque transaction est vérifiée directement auprès de la passerelle avant toute livraison.', 'payment', 3),
    faq('Puis-je lire mes ebooks sur mobile ?', 'Oui, le lecteur sécurisé fonctionne sur ordinateur, tablette et smartphone, avec zoom, navigation et plein écran.', 'general', 4),
    faq('Que faire si je n’ai pas reçu mon code ?', 'Vérifiez vos courriers indésirables, puis connectez-vous : vos achats sont aussi rattachés à votre compte. Sinon, ouvrez une demande au support.', 'general', 5),
    faq('Proposez-vous des remboursements ?', 'Les contenus numériques consultés ne sont pas remboursables, sauf défaut technique. Consultez notre politique de remboursement pour le détail.', 'general', 6),
    faq('Comment se déroule une prestation ?', 'Vous envoyez votre demande, nous vous recontactons sous 24 h ouvrées pour cadrer le besoin, puis vous recevez un devis et un planning.', 'services', 7),
    faq('Quels sont les délais de réalisation ?', 'Ils dépendent de la prestation (7 à 14 jours en moyenne) et sont confirmés dans le devis.', 'services', 8),
    faq('Puis-je demander des modifications ?', 'Oui, chaque prestation inclut des cycles de retouches précisés dans l’offre.', 'services', 9),
    faq('Sous quel délai répondez-vous ?', 'Notre équipe répond sous 24 h ouvrées, du lundi au vendredi.', 'contact', 10),
  ];

  const coupons: Coupon[] = [
    { id: uid(), code: 'BIENVENUE10', type: 'percent', value: 10, min_total: 0, max_uses: null, uses: 24, expires_at: null, active: true, created_at: now },
    { id: uid(), code: 'PACK5000', type: 'fixed', value: 5000, min_total: 30000, max_uses: 200, uses: 12, expires_at: null, active: true, created_at: now },
    { id: uid(), code: 'NOEL25', type: 'percent', value: 25, min_total: 0, max_uses: 100, uses: 100, expires_at: daysAgo(-20), active: false, created_at: now },
  ];
  const promotions: Promotion[] = [
    { id: uid(), name: 'Semaine du design', percent: 20, product_ids: [P['maitriser-figma-de-a-a-z'].id], starts_at: null, ends_at: null, active: false, created_at: now },
  ];
  const affiliates: Affiliate[] = [
    { id: uid(), name: 'Amina K.', email: 'amina@exemple.com', code: 'AMINA10', commission_percent: 10, clicks: 412, conversions: orders.filter((o) => o.affiliate_code === 'AMINA10').length, earnings: 0, active: true, created_at: now },
    { id: uid(), name: 'Studio Créatif', email: 'contact@studio.exemple.com', code: 'STUDIO15', commission_percent: 15, clicks: 96, conversions: 0, earnings: 0, active: true, created_at: now },
  ];
  affiliates[0].earnings = Math.round(orders.filter((o) => o.affiliate_code === 'AMINA10' && o.status === 'paid').reduce((s, o) => s + o.total, 0) * 0.1);

  const serviceRequests: ServiceRequest[] = [
    { id: uid(), service_id: P['creation-de-site-vitrine'].id, name: 'Paul Zinsou', email: 'paul.zinsou@exemple.com', phone: '+2290190000000', message: 'Site pour mon cabinet comptable, 5 pages, bilingue si possible.', budget: '250 000 – 400 000 FCFA', status: 'new', created_at: daysAgo(1) },
    { id: uid(), service_id: P['identite-visuelle-complete'].id, name: 'Nadia Kouassi', email: 'nadia.kouassi@exemple.com', phone: null, message: 'Refonte du logo de ma marque de cosmétiques.', budget: '150 000 – 250 000 FCFA', status: 'in_progress', created_at: daysAgo(6) },
  ];

  const t1: Ticket = { id: uid(), user_id: customer.id, email: customer.email, subject: 'Téléchargement des fichiers Figma', status: 'answered', priority: 'normal', created_at: daysAgo(4), updated_at: daysAgo(3) };
  const t2: Ticket = { id: uid(), user_id: others[0].id, email: others[0].email, subject: 'Paiement débité mais commande en attente', status: 'open', priority: 'high', created_at: daysAgo(0, 9), updated_at: daysAgo(0, 9) };
  const tickets = [t1, t2];
  const ticketMessages: TicketMessage[] = [
    { id: uid(), ticket_id: t1.id, author: 'customer', body: 'Bonjour, où trouver les fichiers sources de la formation Figma ?', created_at: daysAgo(4) },
    { id: uid(), ticket_id: t1.id, author: 'admin', body: 'Bonjour Aïcha, ils sont dans l’onglet « Ressources » sous la vidéo, chapitre 1. Bonne formation !', created_at: daysAgo(3) },
    { id: uid(), ticket_id: t2.id, author: 'customer', body: 'J’ai payé par MoMo il y a 10 minutes, la commande indique toujours « en attente ».', created_at: daysAgo(0, 9) },
  ];

  const notifications: Notification[] = [
    { id: uid(), user_id: customer.id, title: 'Paiement confirmé', body: 'Votre commande OPL-1002 est confirmée. Vos produits sont disponibles.', link: '/compte/bibliotheque', read: false, created_at: daysAgo(5) },
    { id: uid(), user_id: customer.id, title: 'Réponse du support', body: 'Nous avons répondu à votre demande « Téléchargement des fichiers Figma ».', link: '/compte/support', read: false, created_at: daysAgo(3) },
    { id: uid(), user_id: customer.id, title: 'Nouvelle formation disponible', body: 'Découvrez « Next.js pour entrepreneurs ».', link: '/produit/next-js-pour-entrepreneurs', read: true, created_at: daysAgo(2) },
  ];

  const emailLogs: EmailLog[] = orders.filter((o) => o.status === 'paid').slice(-6).map((o) => ({
    id: uid(), to_email: o.email, subject: `Votre commande ${o.number} est confirmée`, template: 'order_paid', status: 'simulated', error: null, created_at: o.created_at,
  }));

  const contactMessages: ContactMessage[] = [
    { id: uid(), name: 'Ibrahim Sow', email: 'ibrahim.sow@exemple.com', subject: 'Partenariat', message: 'Bonjour, je souhaiterais proposer une formation sur votre plateforme.', read: false, created_at: daysAgo(2) },
  ];

  const settings: SettingsRow[] = [{ id: '00000000-0000-0000-0000-000000000001', data: DEFAULT_SETTINGS, updated_at: now }];
  const progress = [
    { id: uid(), user_id: customer.id, product_id: P['le-systeme-freelance'].id, position: 3, percent: 38, updated_at: daysAgo(1) },
    { id: uid(), user_id: customer.id, product_id: P['maitriser-figma-de-a-a-z'].id, position: 22, percent: 46, updated_at: daysAgo(1) },
  ];

  const wd: Withdrawal = { id: uid(), seller_id: demoSeller.id, amount: 20000, phone: demoSeller.phone, network: 'mtn_bj', status: 'paid', provider_payout_id: null, idempotency_key: uid(), reference: 'Démo', note: null, processed_at: daysAgo(5), created_at: daysAgo(6), updated_at: daysAgo(5) };
  if (ledger.reduce((t, l) => t + l.amount, 0) >= 20000) { withdrawals.push(wd); ledger.push({ id: uid(), seller_id: demoSeller.id, kind: 'withdrawal', amount: -20000, order_id: null, order_item_id: null, withdrawal_id: wd.id, available_at: daysAgo(6), note: 'Retrait Mobile Money', created_at: daysAgo(6) }); }
  return {
    sellers: [demoSeller], seller_ledger: ledger, withdrawals, boosts,
    conversations: [], conversation_messages: [], site_issues: [], monitor_runs: [], seller_subscriptions: [], social_pages: [], user_ledger: [], security_events: [], ip_blocks: [], certificates: [],
    users, categories, products, reviews, orders, order_items: items, payment_transactions: txs, access_codes: codes, entitlements: ents,
    progress, coupons, promotions, affiliates, service_requests: serviceRequests, tickets, ticket_messages: ticketMessages, notifications,
    email_logs: emailLogs, newsletter: [], contact_messages: contactMessages, testimonials, faqs, settings, webhook_events: [],
  };
}
