/* Modèle de données OPALIS — identique au schéma SQL (supabase/migrations/001_schema.sql). */

export type ProductType = 'ebook' | 'course' | 'document' | 'service';
export type Role = 'customer' | 'admin' | 'superadmin';

export interface User {
  id: string; email: string; name: string; phone: string | null; password_hash: string; role: Role;
  status: 'active' | 'blocked'; newsletter: boolean; avatar_seed: number; created_at: string; last_login_at: string | null;
  /** Incrémenté pour déconnecter toutes les sessions ouvertes (changement de mot de passe, alerte de sécurité). */
  session_version?: number; locked_until?: string | null;
  /** Double authentification (application d'authentification, code à 6 chiffres) */
  totp_secret?: string | null; totp_enabled?: boolean; recovery_codes?: string[] | null;
  /** Identifiant Google (connexion avec Google) */
  google_sub?: string | null;
}

export interface Category {
  id: string; slug: string; name: string; description: string; kind: ProductType; sort: number; created_at: string;
}

export interface CurriculumModule { title: string; lessons: { title: string; duration: string }[] }
export interface VideoChapter { title: string; start: number }
export interface QA { q: string; a: string }

export interface Product {
  id: string; slug: string; type: ProductType; title: string; subtitle: string; description: string;
  category_id: string | null; price: number; compare_at_price: number | null; currency: string;
  cover_variant: number; cover_image: string | null; preview_path: string | null; seller_id: string | null; badge: string | null; featured: boolean; bestseller: boolean;
  status: 'published' | 'draft'; format: string | null; pages: number | null; duration: string | null;
  level: 'Débutant' | 'Intermédiaire' | 'Avancé' | null; language: string;
  features: string[]; includes: string[]; curriculum: CurriculumModule[]; faq: QA[];
  file_path: string | null; file_name: string | null; video_chapters: VideoChapter[];
  delivery_days: number | null; rating: number; reviews_count: number; sales_count: number;
  views: number; boosted_until: string | null;
  created_at: string; updated_at: string;
}

export interface Review {
  id: string; product_id: string; user_id: string | null; author: string; rating: number; title: string; body: string;
  verified: boolean; status: 'published' | 'pending' | 'hidden'; created_at: string;
}

export type OrderStatus = 'pending_payment' | 'paid' | 'failed' | 'refunded' | 'cancelled';
export interface Order {
  id: string; number: string; user_id: string | null; email: string; name: string; phone: string;
  status: OrderStatus; payment_status: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';
  subtotal: number; discount: number; total: number; currency: string; coupon_code: string | null;
  affiliate_code: string | null; access_token: string; is_test: boolean;
  gift_name: string | null; gift_email: string | null; gift_message: string | null; paid_at: string | null; created_at: string; updated_at: string;
  /** 'products' : achat classique · 'boost' : mise en avant payée par un vendeur */
  kind: 'products' | 'boost' | 'pro'; boost_id: string | null; subscription_id?: string | null;
}
export interface OrderItem {
  id: string; order_id: string; product_id: string; title: string; type: ProductType; unit_price: number; quantity: number;
  seller_id: string | null; commission: number; seller_amount: number;
}
export type SellerStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export interface Seller {
  id: string; user_id: string; shop_name: string; slug: string; bio: string; specialty: string; logo: string | null; banner: string | null;
  legal_name: string; phone: string; network: string; country: string; id_document: string | null;
  status: SellerStatus; review_note: string | null; commission_percent: number | null; approved_at: string | null; created_at: string; updated_at: string;
  /** Part de chaque vente reversée à l'ambassadeur qui l'a apportée (null = taux par défaut du site) */
  ambassador_percent?: number | null; whatsapp?: string | null;
  /** Page Facebook liée (adresse publique, jamais d'identifiants) et sa mise en avant payée sur le site */
  facebook_page_url?: string | null; facebook_page_name?: string | null; facebook_boosted_until?: string | null;
  /** Mini-site gratuit du vendeur (/s/[slug]) : apparence et contenus réglés depuis son tableau de bord */
  site?: SellerSite | null;
  /** Offre : 'free' (gratuite) ou 'pro' (assistant IA) tant que pro_until est dans le futur */
  plan?: 'free' | 'pro'; pro_until?: string | null;
}
export interface SellerSite {
  /** Modèle choisi (voir site-templates.ts). Couleur, fond et style d'écriture vides = ceux du modèle. */
  template?: string;
  tagline?: string; color?: string; theme?: 'light' | 'dark'; font?: 'moderne' | 'elegant' | 'arrondi' | 'affiche' | 'classique';
  about?: string; announcement?: string; whatsapp?: string; instagram?: string; tiktok?: string; email?: string;
  featured_product_id?: string | null; show_reviews?: boolean; hero_title?: string; cta_label?: string;
}
export interface SellerSubscription {
  id: string; seller_id: string; plan: 'pro'; months: number; price: number; status: 'pending' | 'active' | 'expired' | 'cancelled';
  paid_with: 'wallet' | 'mobile_money' | 'admin' | null; order_id: string | null; starts_at: string | null; ends_at: string | null; created_at: string;
}
export interface SellerLedgerEntry {
  id: string; seller_id: string; kind: 'sale' | 'refund' | 'withdrawal' | 'withdrawal_reversal' | 'adjustment'; amount: number;
  order_id: string | null; order_item_id: string | null; withdrawal_id: string | null; available_at: string; note: string | null; created_at: string;
}
export interface Boost {
  /** 'product' : produit à la une · 'facebook' : page Facebook du vendeur · 'social' : page d'un réseau social (table social_pages) */
  target?: 'product' | 'facebook' | 'social'; social_page_id?: string | null; user_id?: string | null;
  id: string; product_id: string | null; seller_id: string | null; days: number; price: number;
  status: 'pending' | 'active' | 'expired' | 'cancelled'; paid_with: 'wallet' | 'mobile_money' | 'admin' | null; order_id: string | null;
  starts_at: string | null; ends_at: string | null; views_at_start: number; sales_at_start: number; created_at: string;
}
/** Page ou profil public d'un utilisateur sur un réseau social (seul le lien public est enregistré). */
export interface SocialPage {
  id: string; user_id: string; seller_id: string | null; network: string; url: string; handle: string;
  display_name: string | null; boosted_until: string | null; created_at: string; updated_at: string;
}
export interface BoostPackage { days: number; price: number }
export interface Withdrawal {
  id: string; seller_id: string | null; user_id?: string | null; country?: string; amount: number; phone: string; network: string; status: 'requested' | 'processing' | 'paid' | 'rejected' | 'failed';
  provider_payout_id: string | null; idempotency_key: string; reference: string | null; note: string | null; processed_at: string | null; created_at: string; updated_at: string;
  /** Retenu par la sécurité : jamais payé tant que ce motif est présent. */
  held_reason?: string | null;
}

export interface PaymentTransaction {
  id: string; public_id: string; order_id: string; provider: 'saspay' | 'test'; provider_tx_id: string | null;
  checkout_url: string | null; status: 'created' | 'pending' | 'succeeded' | 'failed' | 'cancelled';
  amount: number; currency: string; failure_reason: string | null; raw: unknown; created_at: string; updated_at: string;
}

export interface AccessCode {
  id: string; code: string; order_id: string | null; product_id: string; email: string; user_id: string | null;
  status: 'active' | 'redeemed' | 'revoked'; redeemed_at: string | null; created_at: string; note: string | null;
}
export interface Entitlement { id: string; user_id: string; product_id: string; order_id: string | null; source: 'purchase' | 'code' | 'admin'; created_at: string; downloads?: number; watermarked_path?: string | null }
export interface Progress { id: string; user_id: string; product_id: string; position: number; percent: number; updated_at: string }

export interface Coupon {
  id: string; code: string; type: 'percent' | 'fixed'; value: number; min_total: number; max_uses: number | null; uses: number;
  expires_at: string | null; active: boolean; created_at: string;
}
export interface Promotion {
  id: string; name: string; percent: number; product_ids: string[]; starts_at: string | null; ends_at: string | null; active: boolean; created_at: string;
  /** Vente flash créée par un vendeur (null = promotion de la plateforme) */
  seller_id?: string | null;
}
export interface Affiliate {
  id: string; name: string; email: string; code: string; commission_percent: number; clicks: number; conversions: number;
  earnings: number; active: boolean; created_at: string;
  /** Ambassadeur : compte utilisateur lié (les commissions vont dans son portefeuille) */
  user_id?: string | null;
}
export interface UserLedgerEntry {
  id: string; user_id: string; kind: 'commission' | 'commission_reversal' | 'withdrawal' | 'withdrawal_reversal' | 'adjustment'; amount: number;
  order_id: string | null; order_item_id: string | null; withdrawal_id: string | null; available_at: string; note: string | null; created_at: string;
}
export interface ServiceRequest {
  id: string; service_id: string | null; name: string; email: string; phone: string | null; message: string; budget: string | null;
  status: 'new' | 'in_progress' | 'done' | 'archived'; created_at: string;
}
export interface Ticket {
  id: string; user_id: string | null; email: string; subject: string; status: 'open' | 'answered' | 'closed';
  priority: 'low' | 'normal' | 'high'; created_at: string; updated_at: string;
}
export interface TicketMessage { id: string; ticket_id: string; author: 'customer' | 'admin'; body: string; created_at: string }
export interface Notification { id: string; user_id: string; title: string; body: string; link: string | null; read: boolean; created_at: string }
export interface EmailLog { id: string; to_email: string; subject: string; template: string; status: 'sent' | 'simulated' | 'failed'; error: string | null; created_at: string }
export interface NewsletterSub { id: string; email: string; consent_at: string; created_at: string }
export interface ContactMessage { id: string; name: string; email: string; subject: string; message: string; read: boolean; created_at: string }
export interface Testimonial { id: string; name: string; role: string; body: string; rating: number; photo: string | null; featured: boolean; created_at: string }
export interface Faq { id: string; question: string; answer: string; scope: 'general' | 'services' | 'contact' | 'payment'; sort: number; created_at: string }
export interface WebhookEvent { id: string; provider: string; event_id: string; payload: unknown; processed_at: string | null; created_at: string }

export interface StoreSettings {
  store_name: string; tagline: string; contact_email: string; contact_phone: string; address: string;
  currency: string; announcement: { enabled: boolean; text: string; link_label: string; link_href: string };
  socials: { label: string; href: string }[]; payments_test_mode: boolean; maintenance: boolean;
  marketplace?: { enabled: boolean; commission_percent: number; hold_days: number; min_withdrawal: number; ambassador_percent?: number; download_limit?: number; boost_enabled?: boolean; boost_packages?: BoostPackage[]; pro_price?: number };
}
/* ── Messagerie clients ↔ vendeurs ── */
export interface Conversation {
  id: string; seller_id: string; customer_id: string; product_id: string | null; subject: string;
  last_message: string; last_sender: 'customer' | 'seller'; last_message_at: string;
  customer_unread: number; seller_unread: number; created_at: string; updated_at: string;
}
export interface ConversationMessage { id: string; conversation_id: string; sender: 'customer' | 'seller'; sender_user_id: string; body: string; created_at: string }

/* ── Assistant IA de surveillance ── */
export type IssueKind = 'js_error' | 'server_error' | 'broken_image' | 'page_error' | 'slow_page' | 'data' | 'improvement' | 'config' | 'payment' | 'security';
export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export interface SiteIssue {
  id: string; fingerprint: string; kind: IssueKind; severity: IssueSeverity; source: 'client' | 'server' | 'scan' | 'ai';
  title: string; message: string; path: string | null; detail: unknown; occurrences: number;
  status: 'open' | 'auto_fixed' | 'fixed' | 'ignored'; resolution: string | null;
  ai_diagnosis: string | null; ai_fix: string | null; notified: boolean;
  first_seen: string; last_seen: string; created_at: string; updated_at: string;
}
export interface MonitorRun {
  id: string; trigger: 'cron' | 'admin' | 'auto'; pages_checked: number; issues_found: number; auto_fixed: number;
  health_score: number; summary: string; ai_used: boolean; duration_ms: number; created_at: string;
}

export interface SecurityEvent { id: string; kind: string; ip: string | null; email: string | null; user_id: string | null; detail: Record<string, unknown> | null; created_at: string }
export interface IpBlock { id: string; ip: string; reason: string; until: string | null; created_by: string; created_at: string }
export interface Certificate { id: string; code: string; user_id: string; product_id: string; holder_name: string; course_title: string; seller_name: string | null; issued_at: string }

export interface SettingsRow { id: string; data: StoreSettings; updated_at: string }

export interface Tables {
  users: User; categories: Category; products: Product; reviews: Review; orders: Order; order_items: OrderItem;
  payment_transactions: PaymentTransaction; access_codes: AccessCode; entitlements: Entitlement; progress: Progress;
  coupons: Coupon; promotions: Promotion; affiliates: Affiliate; service_requests: ServiceRequest; tickets: Ticket;
  ticket_messages: TicketMessage; notifications: Notification; email_logs: EmailLog; newsletter: NewsletterSub;
  contact_messages: ContactMessage; testimonials: Testimonial; faqs: Faq; settings: SettingsRow; webhook_events: WebhookEvent;
  sellers: Seller; seller_ledger: SellerLedgerEntry; withdrawals: Withdrawal; boosts: Boost;
  conversations: Conversation; conversation_messages: ConversationMessage; site_issues: SiteIssue; monitor_runs: MonitorRun;
  seller_subscriptions: SellerSubscription; social_pages: SocialPage; user_ledger: UserLedgerEntry;
  security_events: SecurityEvent; ip_blocks: IpBlock; certificates: Certificate;
}
export type TableName = keyof Tables;
