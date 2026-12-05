import { AdminTitle } from '@/components/admin/AdminShell';
import { ResourceManager } from '@/components/admin/ResourceManager';
import { RESOURCES } from '@/lib/admin/resources';
import { adminOptions } from '@/lib/admin/data';
import { store } from '@/lib/store';

export const metadata = { title: 'Catégories' };

export default async function CategoriesAdmin() {
  const [{ rows }, options, { rows: prods }] = await Promise.all([store().list('categories', { order: { column: 'sort' } }), adminOptions(), store().list('products')]);
  const def = RESOURCES.categories;
  return (
    <>
      <AdminTitle title="Catégories" intro="Organisez le catalogue par thématique. Les produits d’une catégorie supprimée restent en ligne, sans catégorie." />
      <ResourceManager def={{ ...def, columns: [...def.columns, { name: 'products', label: 'Produits' }] }} options={options} addLabel="Nouvelle catégorie"
        filterField="kind" filters={[{ value: 'ebook', label: 'Ebooks' }, { value: 'course', label: 'Formations' }, { value: 'document', label: 'Documents' }, { value: 'service', label: 'Services' }]}
        rows={rows.map((c) => ({ ...c, products: prods.filter((p) => p.category_id === c.id).length }))} />
    </>
  );
}
