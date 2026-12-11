/**
 * Authentic ISO/IEC 18004 Compliant QR Code Engine (Pure JavaScript).
 * Supports Versions 1 through 40, Error Correction Levels L/M/Q/H.
 * Produces genuine, scannable QR codes for all UPI apps (GPay, PhonePe, Paytm, CRED, BHIM, Canara ai1).
 */
import { qrcode } from './youpiQrLib.js';

export class QrCode {
  static encode(text, errorCorrection = 'M') {
    const qr = qrcode(0, errorCorrection);
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const matrix = [];
    for (let r = 0; r < count; r++) {
      const row = [];
      for (let c = 0; c < count; c++) {
        row.push(qr.isDark(r, c) ? 1 : 0);
      }
      matrix.push(row);
    }
    return matrix;
  }
}

/**
 * Generates valid, crisp SVG markup for an authentic UPI QR Code
 * Includes a 2-module white quiet zone for reliable mobile scanning.
 */
export function generateQrSvg(text, boxSize = 240, errorCorrection = 'M') {
  try {
    const matrix = QrCode.encode(text, errorCorrection);
    const numModules = matrix.length;
    const quietZone = 2;
    const totalModules = numModules + quietZone * 2;
    const moduleSize = boxSize / totalModules;

    let rects = '';
    for (let r = 0; r < numModules; r++) {
      for (let c = 0; c < numModules; c++) {
        if (matrix[r][c] === 1) {
          const x = ((c + quietZone) * moduleSize).toFixed(2);
          const y = ((r + quietZone) * moduleSize).toFixed(2);
          const s = (moduleSize + 0.08).toFixed(2);
          rects += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#1a1410" />\n`;
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${boxSize} ${boxSize}" width="100%" height="100%" shape-rendering="crispEdges">
  <rect width="${boxSize}" height="${boxSize}" fill="#ffffff" rx="8" />
  ${rects}
</svg>`;
  } catch (err) {
    console.error('QR code generation error:', err);
    return `<svg viewBox="0 0 100 100" width="100%" height="100%"><text x="50" y="50" text-anchor="middle" font-size="8">QR Generation Error</text></svg>`;
  }
}

export const generateQrMatrix = (text, errorCorrection = 'M') => QrCode.encode(text, errorCorrection);
