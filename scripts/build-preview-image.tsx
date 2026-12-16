import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { Logo } from '../src/components/Logo';
import { Silhouette } from '../src/components/Silhouette';

// Run by hand. Draws the picture that shows when someone shares a link to Fendr, from the same
// logo, font and car shapes as the app. Colors are the ones in src/styles.css.
const font = await readFile(
  'node_modules/@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2',
  'base64'
);

const css = `
  @font-face { font-family: Overpass; font-weight: 100 900;
    src: url(data:font/woff2;base64,${font}) }
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative;
    background: #cde0eb; color: #fff; font-family: Overpass }
  .road { position: absolute; inset: 440px 0 0; background: #2b3136 }
  .edge { position: absolute; inset: 14px 0 auto; height: 5px; background: #fff }
  .post { position: absolute; top: 400px; width: 18px; height: 64px; background: #4a555d }
  .tab { position: absolute; left: 720px; top: 40px; width: 360px; height: 108px;
    border-radius: 26px 26px 0 0; background: #00634a; display: grid; place-items: center }
  .tab svg { height: 62px }
  .sign { position: absolute; left: 120px; top: 140px; width: 960px; height: 272px;
    border-radius: 36px 0 36px 36px; background: #00634a; display: grid; place-items: center }
  .sign::after { content: ''; position: absolute; inset: 11px; border: 5px solid #fff;
    border-radius: 26px }
  .sign p { margin: 14px 0 0; font-size: 90px; line-height: 1; font-weight: 800;
    letter-spacing: -0.025em; white-space: nowrap }
  .cars { position: absolute; inset: auto 72px 62px; display: flex; justify-content: space-between }
  .cars svg { width: 172px }
  .lane { position: absolute; inset: auto 0 34px; height: 10px;
    background: repeating-linear-gradient(90deg, #ffcc00 0 72px, transparent 72px 108px) }
`;

const page = (
  <>
    <style dangerouslySetInnerHTML={{ __html: css }} />
    <div className="road">
      <div className="edge" />
    </div>
    <div className="post" style={{ left: 300 }} />
    <div className="post" style={{ left: 882 }} />
    <div className="tab">
      <Logo />
    </div>
    <div className="sign">
      <p>Find your kind of car</p>
    </div>
    <div className="cars">
      <Silhouette body="hatchback" />
      <Silhouette body="truck" />
      <Silhouette body="convertible" />
      <Silhouette body="off-road-suv" />
      <Silhouette body="sedan" />
    </div>
    <div className="lane" />
  </>
);

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await tab.setContent(renderToStaticMarkup(page));
await tab.evaluate(() => document.fonts.ready);
const shot = await tab.screenshot();
await browser.close();
await sharp(shot).png({ palette: true }).toFile('public/preview.png');
