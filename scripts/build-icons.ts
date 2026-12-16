import sharp from 'sharp';

// Run by hand after editing public/icons/icon.svg. The art stays inside the middle 80%, so the
// same picture also works as Android's "maskable" icon, which crops the edges.
const SIZES = { 'icon-192': 192, 'icon-512': 512, 'apple-touch-icon': 180 };
for (const [name, size] of Object.entries(SIZES)) {
  await sharp('public/icons/icon.svg').resize(size, size).png().toFile(`public/icons/${name}.png`);
}
