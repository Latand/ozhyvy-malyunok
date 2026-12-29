// Shared links may select a language without changing this browser's preference.
// No language setting is part of the drawings, saved progress or garden.
const LANG_KEY = 'ozhyvy-language';
function readLanguage() {
  const lang = new URLSearchParams(self.location?.search || '').get('lang');
  if (lang === 'uk' || lang === 'en') return lang;
  try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'uk'; }
  catch { return 'uk'; }
}
let language = readLanguage();
const tr = (uk, en) => language === 'en' ? en : uk;
const pictureName = id => tr(PICS[id].name, englishPictures[id] || PICS[id].name);

const langControl = document.documentElement && document.getElementById('language');
function localisePage() {
  if (!document.documentElement) return;
  document.documentElement.lang = language;
  document.title = tr('Оживи малюнок', 'Bring Your Drawing to Life');
  const description = tr('Гра для дітей: обведи малюнок за контуром, розфарбуй його або намалюй зірочками, і він оживе.',
    'Trace a picture, colour it in and play with your creation. A drawing game for children.');
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', tr('Малюнок','Draw & Play'));
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', tr('manifest.webmanifest','manifest.en.webmanifest'));
  document.getElementById('game')?.setAttribute('aria-label', tr(
    'Оживи малюнок. Малюй пальцем, розфарбовуй і грай зі своїми малюнками.',
    'Bring Your Drawing to Life. Draw with your finger, colour in and play with your pictures.'));
  if (langControl) {
    langControl.lang = tr('en','uk');
    langControl.setAttribute('aria-label',tr('Switch to English','Перейти на українську'));
    langControl.onclick = toggleLanguage;
  }
}
function toggleLanguage() {
  if (scr !== Gallery) return;
  language = tr('en','uk');
  try { localStorage.setItem(LANG_KEY, language); } catch { /* private browsing */ }
  try {
    const url = new URL(self.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang',language);
      self.history.replaceState(self.history.state,'',url);
    }
  } catch { /* embedded or local game */ }
  localisePage();
  Rest.key = '';
  Snd.pop(3);
}
localisePage();

// A target-language badge balanced against the flower on the right.
function languageButton(c, x, y, w) {
  const h = W<600 ? 36 : 42;
  const down = pressed === x+','+y;
  c.save(); c.translate(x,y); if (down) c.scale(.94,.94);
  for (const [offset,paint] of [[3,'rgba(65,31,84,.18)'],[0,'#fffcf8']]) {
    rbox(c,-w/2,-h/2+offset,w,h,h/2); c.fillStyle=paint; c.fill();
  }
  const globe = w >= 58;
  if (globe) {
    const cx = -w/2+h*.48, r=h*.235;
    c.lineWidth=1.65; c.strokeStyle='#7650c8'; c.beginPath();
    c.arc(cx,0,r,0,Math.PI*2); c.moveTo(cx+r*.43,0);
    c.ellipse(cx,0,r*.43,r,0,0,Math.PI*2);
    c.moveTo(cx-r,0); c.lineTo(cx+r,0); c.stroke();
  }
  word(c,tr('EN','УКР'),globe ? h*.31 : 0,1,h*.43,'#52368c','center',w-(globe ? h*.84+6 : 8));
  c.restore();
  return { id:'language', x,y,w,h:Math.max(h,44),tap:toggleLanguage };
}
