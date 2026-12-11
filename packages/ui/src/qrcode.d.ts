declare module 'qrcode' {
  interface Opciones { type?: 'svg'; margin?: number; errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'; color?: { dark?: string; light?: string } }
  const QRCode: { toString(texto: string, opciones?: Opciones): Promise<string> }
  export default QRCode
}
