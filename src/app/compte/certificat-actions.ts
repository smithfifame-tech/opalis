'use server';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { issueCertificate } from '@/lib/certificates';

export async function getCertificateAction(productId: string, name: string): Promise<{ code?: string; error?: string }> {
  const u = await requireUser('/compte/formations');
  try {
    const c = await issueCertificate(u, String(productId), String(name ?? ''));
    revalidatePath('/compte/formations');
    return { code: c.code };
  } catch (e) { return { error: (e as Error).message }; }
}
