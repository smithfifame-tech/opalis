import type { TableName } from '../types';

/* Back-office piloté par schéma : chaque ressource décrit ses champs une seule fois ;
   le formulaire, la validation serveur et la table d'administration en découlent. */

export type FieldType = 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'list' | 'json' | 'datetime' | 'multiselect' | 'email' | 'password';
export interface FieldDef {
  name: string; label: string; type: FieldType; required?: boolean; hint?: string; options?: { value: string; label: string }[];
  optionsFrom?: 'categories' | 'products' | 'services'; min?: number; max?: number; colSpan?: 1 | 2; placeholder?: string; uppercase?: boolean;
}
export interface ResourceDef {
  key: string; table: TableName; label: string; singular: string; fields: FieldDef[];
  columns: { name: string; label: string; kind?: 'price' | 'date' | 'status' | 'bool' | 'percent' | 'text' | 'mono' }[];
  search: string[]; defaults?: Record<string, unknown>; fixed?: Record<string, unknown>; slugFrom?: string;
}

const productFields: FieldDef[] = [
  { name: 'title', label: 'Titre', type: 'text', required: true, colSpan: 2 },
  { name: 'subtitle', label: 'Sous-titre', type: 'text', colSpan: 2 },
  { name: 'type', label: 'Type', type: 'select', required: true, options: [{ value: 'ebook', label: 'Ebook' }, { value: 'course', label: 'Formation' }, { value: 'document', label: 'Document' }, { value: 'service', label: 'Service' }] },
  { name: 'category_id', label: 'Catégorie', type: 'select', optionsFrom: 'categories' },
  { name: 'price', label: 'Prix (FCFA)', type: 'number', required: true, min: 0 },
  { name: 'compare_at_price', label: 'Prix barré (FCFA)', type: 'number', min: 0, hint: 'Laisser vide si aucune promotion.' },
  { name: 'status', label: 'Statut', type: 'select', options: [{ value: 'published', label: 'Publié' }, { value: 'draft', label: 'Brouillon' }] },
  { name: 'badge', label: 'Badge', type: 'text', placeholder: 'Nouveau, Populaire…' },
  { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 },
  { name: 'format', label: 'Format', type: 'text', placeholder: 'PDF, Vidéo HD…' },
  { name: 'pages', label: 'Pages', type: 'number', min: 0 },
  { name: 'duration', label: 'Durée', type: 'text', placeholder: '9 h 30' },
  { name: 'level', label: 'Niveau', type: 'select', options: [{ value: '', label: '—' }, { value: 'Débutant', label: 'Débutant' }, { value: 'Intermédiaire', label: 'Intermédiaire' }, { value: 'Avancé', label: 'Avancé' }] },
  { name: 'delivery_days', label: 'Délai (jours, services)', type: 'number', min: 0 },
  { name: 'cover_variant', label: 'Illustration par défaut (0–15), affichée sans photo de couverture', type: 'number', min: 0, max: 15 },
  { name: 'features', label: 'Caractéristiques (une par ligne)', type: 'list', colSpan: 2 },
  { name: 'includes', label: 'Contenu inclus (une par ligne)', type: 'list', colSpan: 2 },
  { name: 'curriculum', label: 'Programme (JSON)', type: 'json', colSpan: 2, hint: '[{"title":"Module","lessons":[{"title":"Leçon","duration":"10:00"}]}]' },
  { name: 'video_chapters', label: 'Chapitres vidéo (JSON)', type: 'json', colSpan: 2, hint: '[{"title":"Introduction","start":0}] — start en secondes' },
  { name: 'faq', label: 'FAQ produit (JSON)', type: 'json', colSpan: 2, hint: '[{"q":"Question ?","a":"Réponse."}]' },
  { name: 'featured', label: 'Mettre en vedette', type: 'checkbox' },
  { name: 'bestseller', label: 'Meilleure vente', type: 'checkbox' },
];

export const RESOURCES: Record<string, ResourceDef> = {
  products: {
    key: 'products', table: 'products', label: 'Produits', singular: 'produit', fields: productFields, slugFrom: 'title',
    columns: [{ name: 'title', label: 'Produit' }, { name: 'type', label: 'Type' }, { name: 'price', label: 'Prix', kind: 'price' }, { name: 'sales_count', label: 'Ventes' }, { name: 'status', label: 'Statut', kind: 'status' }],
    search: ['title', 'slug'], defaults: { status: 'draft', type: 'ebook', currency: 'XOF', language: 'Français', cover_variant: 0, features: [], includes: [], curriculum: [], faq: [], video_chapters: [], rating: 5, reviews_count: 0, sales_count: 0, featured: false, bestseller: false },
  },
  services: {
    key: 'services', table: 'products', label: 'Services', singular: 'service', slugFrom: 'title', fixed: { type: 'service' },
    fields: productFields.filter((f) => !['type', 'pages', 'duration', 'level', 'curriculum', 'video_chapters', 'format'].includes(f.name)),
    columns: [{ name: 'title', label: 'Prestation' }, { name: 'price', label: 'À partir de', kind: 'price' }, { name: 'delivery_days', label: 'Délai (j)' }, { name: 'sales_count', label: 'Commandes' }, { name: 'status', label: 'Statut', kind: 'status' }],
    search: ['title'], defaults: { status: 'published', currency: 'XOF', language: 'Français', format: 'Prestation', cover_variant: 13, features: [], includes: [], curriculum: [], faq: [], video_chapters: [], rating: 5, reviews_count: 0, sales_count: 0, featured: false, bestseller: false },
  },
  categories: {
    key: 'categories', table: 'categories', label: 'Catégories', singular: 'catégorie', slugFrom: 'name',
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true },
      { name: 'kind', label: 'Type de produits', type: 'select', required: true, options: [{ value: 'ebook', label: 'Ebooks' }, { value: 'course', label: 'Formations' }, { value: 'document', label: 'Documents' }, { value: 'service', label: 'Services' }] },
      { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 },
      { name: 'sort', label: 'Ordre d’affichage', type: 'number', min: 0 },
    ],
    columns: [{ name: 'name', label: 'Nom' }, { name: 'kind', label: 'Type' }, { name: 'slug', label: 'Slug', kind: 'mono' }, { name: 'sort', label: 'Ordre' }],
    search: ['name', 'slug'], defaults: { sort: 0, description: '' },
  },
  coupons: {
    key: 'coupons', table: 'coupons', label: 'Coupons', singular: 'coupon',
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true, uppercase: true, placeholder: 'BIENVENUE10' },
      { name: 'type', label: 'Type de remise', type: 'select', options: [{ value: 'percent', label: 'Pourcentage' }, { value: 'fixed', label: 'Montant fixe (FCFA)' }] },
      { name: 'value', label: 'Valeur', type: 'number', required: true, min: 1 },
      { name: 'min_total', label: 'Montant minimum (FCFA)', type: 'number', min: 0 },
      { name: 'max_uses', label: 'Utilisations max.', type: 'number', min: 1, hint: 'Vide = illimité' },
      { name: 'expires_at', label: 'Expire le', type: 'datetime' },
      { name: 'active', label: 'Actif', type: 'checkbox' },
    ],
    columns: [{ name: 'code', label: 'Code', kind: 'mono' }, { name: 'value', label: 'Valeur' }, { name: 'type', label: 'Type' }, { name: 'uses', label: 'Utilisations' }, { name: 'expires_at', label: 'Expiration', kind: 'date' }, { name: 'active', label: 'Actif', kind: 'bool' }],
    search: ['code'], defaults: { type: 'percent', min_total: 0, uses: 0, active: true },
  },
  promotions: {
    key: 'promotions', table: 'promotions', label: 'Promotions', singular: 'promotion',
    fields: [
      { name: 'name', label: 'Nom de la campagne', type: 'text', required: true },
      { name: 'percent', label: 'Remise (%)', type: 'number', required: true, min: 1, max: 90 },
      { name: 'starts_at', label: 'Début', type: 'datetime' },
      { name: 'ends_at', label: 'Fin', type: 'datetime' },
      { name: 'product_ids', label: 'Produits concernés', type: 'multiselect', optionsFrom: 'products', colSpan: 2 },
      { name: 'active', label: 'Active', type: 'checkbox' },
    ],
    columns: [{ name: 'name', label: 'Campagne' }, { name: 'percent', label: 'Remise', kind: 'percent' }, { name: 'starts_at', label: 'Début', kind: 'date' }, { name: 'ends_at', label: 'Fin', kind: 'date' }, { name: 'active', label: 'Active', kind: 'bool' }],
    search: ['name'], defaults: { active: true, product_ids: [] },
  },
  affiliates: {
    key: 'affiliates', table: 'affiliates', label: 'Affiliations', singular: 'affilié',
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true },
      { name: 'email', label: 'E-mail', type: 'email', required: true },
      { name: 'code', label: 'Code de parrainage', type: 'text', required: true, uppercase: true, hint: 'Lien : https://votre-site/?ref=CODE' },
      { name: 'commission_percent', label: 'Commission (%)', type: 'number', min: 0, max: 80 },
      { name: 'active', label: 'Actif', type: 'checkbox' },
    ],
    columns: [{ name: 'name', label: 'Affilié' }, { name: 'code', label: 'Code', kind: 'mono' }, { name: 'clicks', label: 'Clics' }, { name: 'conversions', label: 'Ventes' }, { name: 'earnings', label: 'Commissions', kind: 'price' }, { name: 'active', label: 'Actif', kind: 'bool' }],
    search: ['name', 'code', 'email'], defaults: { commission_percent: 10, clicks: 0, conversions: 0, earnings: 0, active: true },
  },
  testimonials: {
    key: 'testimonials', table: 'testimonials', label: 'Témoignages', singular: 'témoignage',
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true }, { name: 'role', label: 'Fonction', type: 'text' },
      { name: 'body', label: 'Témoignage', type: 'textarea', required: true, colSpan: 2 }, { name: 'rating', label: 'Note (1–5)', type: 'number', min: 1, max: 5 },
      { name: 'photo', label: 'URL de la photo', type: 'text' }, { name: 'featured', label: 'Afficher sur l’accueil', type: 'checkbox' },
    ],
    columns: [{ name: 'name', label: 'Nom' }, { name: 'role', label: 'Fonction' }, { name: 'rating', label: 'Note' }, { name: 'featured', label: 'Accueil', kind: 'bool' }],
    search: ['name', 'body'], defaults: { rating: 5, featured: true },
  },
  faqs: {
    key: 'faqs', table: 'faqs', label: 'FAQ', singular: 'question',
    fields: [
      { name: 'question', label: 'Question', type: 'text', required: true, colSpan: 2 }, { name: 'answer', label: 'Réponse', type: 'textarea', required: true, colSpan: 2 },
      { name: 'scope', label: 'Rubrique', type: 'select', options: [{ value: 'general', label: 'Générale' }, { value: 'payment', label: 'Paiement' }, { value: 'services', label: 'Services' }, { value: 'contact', label: 'Contact' }] },
      { name: 'sort', label: 'Ordre', type: 'number', min: 0 },
    ],
    columns: [{ name: 'question', label: 'Question' }, { name: 'scope', label: 'Rubrique' }, { name: 'sort', label: 'Ordre' }],
    search: ['question', 'answer'], defaults: { scope: 'general', sort: 0 },
  },
};
