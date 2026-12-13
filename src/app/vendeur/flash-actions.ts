'use server';
import { revalidatePath } from 'next/cache';
import { requireSeller } from '@/lib/marketplace';
import { createFlashSale, endFlashSale } from '@/lib/flash';

type R = { ok?: boolean; error?: string; message?: string } | null;

export async function createFlashAction(_: R, fd: FormData): Promise<R> {
  const { seller } = await requireSeller();
  try {
    const p = await createFlashSale(seller, { percent: Number(fd.get('percent')), hours: Number(fd.get('hours')), productIds: fd.getAll('product').map(String), name: String(fd.get('name') ?? '') });
    revalidatePath('/vendeur/ventes-flash'); revalidatePath('/', 'layout');
    return { ok: true, message: `Vente flash -${p.percent} % lancée sur ${p.product_ids.length} produit(s).` };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function endFlashAction(id: string): Promise<R> {
  const { seller } = await requireSeller();
  try { await endFlashSale(seller, id); revalidatePath('/vendeur/ventes-flash'); revalidatePath('/', 'layout'); return { ok: true, message: 'Vente flash terminée.' }; }
  catch (e) { return { error: (e as Error).message }; }
}
