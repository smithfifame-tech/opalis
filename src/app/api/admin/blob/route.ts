import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';

const FILE_TYPES = ['application/pdf', 'video/mp4', 'video/webm', 'video/quicktime', 'application/zip', 'application/epub+zip',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
const IMAGE_TYPES = ['image/webp', 'image/jpeg', 'image/png', 'image/avif'];

/** Jetons d'envoi direct navigateur → magasin privé, délivrés uniquement aux administrateurs. */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser();
        if (!user || (user.role !== 'admin' && user.role !== 'superadmin')) throw new Error('Réservé aux administrateurs.');
        const isCover = /^covers\/[0-9a-f-]{36}\//.test(pathname);
        const isFile = /^(products|previews)\/[0-9a-f-]{36}\//.test(pathname);
        if (!isCover && !isFile) throw new Error('Dossier non autorisé.');
        return {
          allowedContentTypes: isCover ? IMAGE_TYPES : FILE_TYPES,
          maximumSizeInBytes: isCover ? 8 * 1024 * 1024 : pathname.startsWith('previews/') ? 300 * 1024 * 1024 : 2 * 1024 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
