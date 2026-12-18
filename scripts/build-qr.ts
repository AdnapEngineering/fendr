import { writeFile } from 'node:fs/promises';
import QRCode from 'qrcode';

// Run by hand if the address changes. Desktop visitors scan it to try Fendr on their phone.
export const SITE = 'https://fendr.adnapengineering.workers.dev/';

const svg = await QRCode.toString(SITE, {
  type: 'svg',
  errorCorrectionLevel: 'M',
  margin: 2,
  color: { dark: '#2b3136', light: '#ffffff' },
});
await writeFile('public/qr.svg', svg);
