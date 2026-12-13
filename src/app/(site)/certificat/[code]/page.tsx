import Link from 'next/link';
import { Award, BadgeCheck, Download, XCircle } from 'lucide-react';
import { store } from '@/lib/store';
import { normalizeCertCode } from '@/lib/certificates';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vérification de certificat', robots: { index: false } };

/** Page publique : n'importe qui (employeur, client) peut vérifier qu'un certificat OPALIS est authentique. */
export default async function VerifyCertificate({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCertCode((await params).code);
  const c = code ? await store().findOne('certificates', { code }) : null;
  const product = c ? await store().get('products', c.product_id) : null;
  return (
    <div className="container max-w-2xl py-16 md:py-24">
      {c ? (
        <div className="card overflow-hidden">
          <div className="flex items-center gap-3 bg-violet px-6 py-4 text-white"><BadgeCheck size={22} /><p className="font-semibold">Certificat authentique, délivré par OPALIS</p></div>
          <div className="p-6 md:p-10">
            <Award size={40} className="text-violet" />
            <p className="mt-4 text-sm text-neutral-500">Ce certificat de réussite a été décerné à</p>
            <h1 className="font-display mt-1 text-3xl font-semibold md:text-4xl">{c.holder_name}</h1>
            <p className="mt-4 text-sm text-neutral-500">pour la formation</p>
            <p className="mt-1 text-xl font-semibold">{product ? <Link href={`/produit/${product.slug}`} className="hover:text-violet">{c.course_title}</Link> : c.course_title}</p>
            {c.seller_name && <p className="mt-1 text-neutral-600">proposée par {c.seller_name}</p>}
            <dl className="mt-8 grid gap-4 border-t hairline pt-6 text-sm sm:grid-cols-2">
              <div><dt className="text-neutral-500">Date de délivrance</dt><dd className="font-medium">{new Date(c.issued_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' })}</dd></div>
              <div><dt className="text-neutral-500">Code du certificat</dt><dd className="font-mono font-medium">{c.code}</dd></div>
            </dl>
            <a href={`/api/certificat/${c.code}`} className="btn-outline mt-8"><Download size={16} />Télécharger le PDF</a>
          </div>
        </div>
      ) : (
        <div className="card p-8 text-center">
          <XCircle size={40} className="mx-auto text-neutral-400" />
          <h1 className="mt-4 text-2xl font-semibold">Certificat introuvable</h1>
          <p className="mt-2 text-neutral-600">Aucun certificat OPALIS ne correspond à ce code. Vérifiez qu’il a été recopié sans erreur (format CRT-XXXX-XXXX).</p>
          <Link href="/formations" className="btn-primary mt-6">Voir les formations</Link>
        </div>
      )}
    </div>
  );
}
