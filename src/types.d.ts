declare module '*.css';
declare module 'qrcode' {
  export function toDataURL(text: string, opts?: { margin?: number; width?: number; errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'; color?: { dark?: string; light?: string } }): Promise<string>;
  const QR: { toDataURL: typeof toDataURL };
  export default QR;
}
