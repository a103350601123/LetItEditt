/* Bridge the existing QR encoder for the URL to QR Code tool. */
import { encodeQr } from '../utility-tools/utility-core.js';
window.LETITEDIT_QR = { qrMatrix: function (text, level) { return encodeQr(text, level).modules; } };
document.dispatchEvent(new Event('letitedit:qr-ready'));
