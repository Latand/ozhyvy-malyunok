// node build.mjs : ../index.html for the claude.ai artifact; node build.mjs site DIR : the page for GitHub Pages and for opening as a file
import fs from 'fs'; import path from 'path';
const h = path.dirname(new URL(import.meta.url).pathname);
export const code = () => ['a/00-base.js', 'a/01-art.js', ...fs.readdirSync(h + '/art').filter(f => f.endsWith('.js')).sort().map(f => 'art/' + f), ...fs.readdirSync(h + '/a').filter(f => /^(0[2-9]|[12])/.test(f)).sort().map(f => 'a/' + f)].map(f => fs.readFileSync(h + '/' + f, 'utf8')).join('\n');
export const page = (head, test = '') => fs.readFileSync(h + '/tpl.html', 'utf8').replace('<!--HEAD-->', () => head).replace('/*FONT*/', () => fs.readFileSync(h + '/shantell-700.woff2').toString('base64')).replace('/*LATIN*/', () => fs.readFileSync(h + '/shantell-latin-700.woff').toString('base64')).replace('/*TEST*/\n', () => test).replace('/*CODE*/', () => code().replace(/<\/script/g, '<\\/script'));
export const ART = '<meta name="claude:search" content="A drawing and colouring game for young children, in Ukrainian and English. A child picks a picture (animals, friendly monsters, a house, horizons), traces it along the outline with coloured markers, paints black and white pages inside the lines, or draws with glowing stars on a dark sheet. Then the finished drawing comes alive and can be played with. Bright full-screen canvas, made for a finger on a tablet or phone.">';
export const SITE = `<meta name="description" content="Гра для дітей: обведи малюнок за контуром, розфарбуй його або намалюй зірочками, і він оживе.">
<meta name="theme-color" content="#ffcb45"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Малюнок">
<link rel="icon" href="icon-180.png" type="image/png"><link rel="apple-touch-icon" href="icon-180.png"><link rel="manifest" href="manifest.webmanifest">`;
if (process.argv[1].endsWith('build.mjs')) {
  if (process.argv[2] === 'site') {
    const d = process.argv[3];
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(d + '/index.html', page(SITE));
    fs.writeFileSync(d + '/.nojekyll', '');
    const common = { scope:'./', display:'standalone', background_color:'#ffcb45', theme_color:'#ffcb45',
      icons: [180,512].map(s => ({ src:`icon-${s}.png`, sizes:`${s}x${s}`, type:'image/png' })) };
    const save = (name, props) => fs.writeFileSync(d + '/' + name, JSON.stringify({...props, ...common})+'\n');
    save('manifest.webmanifest', { name:'Оживи малюнок', short_name:'Малюнок', lang:'uk', start_url:'./' });
    save('manifest.en.webmanifest', { name:'Bring Your Drawing to Life', short_name:'Draw & Play', lang:'en', id:'./', start_url:'./?lang=en' });
  }
  else fs.writeFileSync(h + '/../index.html', page(ART));
  console.log('ok');
}
