import QRCode from "qrcode";

export async function generateQrDataUrl(token: string): Promise<String> {
  return QRCode.toDataURL(token);
}
