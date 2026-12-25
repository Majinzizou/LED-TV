const head = (t, a) => document.head.append(Object.assign(document.createElement(t), a));
document.documentElement.lang = lang;
document.title = 'LED TV';
head('meta', {name: 'viewport', content: 'width=device-width,initial-scale=1,viewport-fit=cover'});
head('meta', {name: 'apple-mobile-web-app-capable', content: 'yes'});
head('meta', {name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent'});
head('meta', {name: 'theme-color', content: '#f2f2f7', media: '(prefers-color-scheme: light)'});
head('meta', {name: 'theme-color', content: '#000000', media: '(prefers-color-scheme: dark)'});
const LOGO = rx => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="f" x2="0" y2="1"><stop stop-color="#23233a"/><stop offset="1" stop-color="#08080d"/></linearGradient><linearGradient id="l" gradientUnits="userSpaceOnUse" x1="96" y1="0" x2="416" y2="0"><stop stop-color="#19b5ff"/><stop offset=".35" stop-color="#7a5cff"/><stop offset=".68" stop-color="#ff3d9a"/><stop offset="1" stop-color="#ff9a2e"/></linearGradient><linearGradient id="e" x2="0" y2="1"><stop stop-color="#1b1b26"/><stop offset="1" stop-color="#050508"/></linearGradient><filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="34"/></filter></defs><rect width="512" height="512" rx="${rx}" fill="url(#f)"/><g fill="none" stroke="url(#l)" stroke-linecap="round" stroke-linejoin="round"><path d="M98 338V188a44 44 0 0 1 44-44h228a44 44 0 0 1 44 44v150" stroke-width="64" filter="url(#b)"/><path d="M98 338V188a44 44 0 0 1 44-44h228a44 44 0 0 1 44 44v150" stroke-width="24"/></g><rect x="134" y="180" width="244" height="160" rx="20" fill="url(#e)" stroke="#fff" stroke-opacity=".22" stroke-width="3"/><path d="M212 384h88" stroke="#fff" stroke-opacity=".85" stroke-width="16" stroke-linecap="round"/></svg>`);
document.querySelector('link[rel=icon]')?.remove();
head('link', {rel: 'icon', href: LOGO(114)});
// L'ecran d'accueil de l'iPhone veut un PNG carre : il arrondit lui-meme.
{
  const i = new Image();
  i.onload = () => {
    const c = Object.assign(document.createElement('canvas'), {width: 180, height: 180});
    c.getContext('2d').drawImage(i, 0, 0, 180, 180);
    head('link', {rel: 'apple-touch-icon', href: c.toDataURL()});
  };
  i.src = LOGO(0);
}
head('style', {textContent: `
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:root{color-scheme:light dark;--bg:#f2f2f7;--card:#fff;--sheet:#f2f2f7;--ctl:rgba(118,118,128,.14);--thumb:#fff;--tx:#000;--mut:rgba(60,60,67,.78);--sep:rgba(60,60,67,.18);--ac:#0071e3;--link:#0066cc;--red:#d70015;--glass:rgba(255,255,255,.72);--edge:rgba(255,255,255,.7);--bar:#d9d9df}
@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--sheet:#161618;--ctl:rgba(118,118,128,.3);--thumb:#636366;--tx:#fff;--mut:rgba(235,235,245,.68);--sep:rgba(120,120,128,.32);--link:#4da3ff;--red:#ff6961;--glass:rgba(44,44,48,.66);--edge:rgba(255,255,255,.16);--bar:#2c2c2e}}
html{-webkit-text-size-adjust:100%}html,.body{scrollbar-width:none}html::-webkit-scrollbar,.body::-webkit-scrollbar{display:none}
body{margin:0;background:var(--bg);color:var(--tx);font:1.0625rem/1.35 -apple-system,system-ui,sans-serif;font-optical-sizing:auto}
main{grid-template-columns:minmax(0,1fr);max-width:30rem;margin:auto;padding:max(1.25rem,env(safe-area-inset-top)) 1rem calc(7.5rem + env(safe-area-inset-bottom));display:grid;gap:1.25rem}
main>*,.view>*{min-width:0}
[hidden]{display:none!important}
header{display:flex;align-items:center;justify-content:space-between;gap:1rem}
h1,h2,h3{overflow-wrap:anywhere}
h1{font-size:2.125rem;line-height:1.1;letter-spacing:-.022em;margin:0}
h2{font-size:1.375rem;line-height:1.2;letter-spacing:-.015em;margin:0}
p{margin:0}.mut{color:var(--mut);font-size:.9375rem}
button,input,select{font:inherit;color:inherit}
button{border:0;background:var(--ctl);border-radius:.875rem;min-height:2.75rem;padding:.5rem 1rem;cursor:pointer;font-weight:500;transition:transform .35s cubic-bezier(.2,.9,.3,1),background-color .2s;touch-action:manipulation;user-select:none;-webkit-user-select:none}
button *{pointer-events:none}
button:active{transform:scale(.96);transition-duration:.08s}
button:disabled,input:disabled,select:disabled{opacity:.4;cursor:default}
:focus-visible{outline:3px solid var(--link);outline-offset:2px}
svg.i{width:1.5rem;height:1.5rem;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;display:block}
#pw{width:3.5rem;height:3.5rem;border-radius:50%;padding:0;display:grid;place-items:center;flex:none}
#pw[aria-pressed=true]{background:var(--ac);color:#fff}
#msg{background:var(--card);border-radius:1.25rem;padding:.75rem .75rem .75rem 1rem;font-size:.9375rem;display:flex;align-items:center;gap:.75rem;justify-content:space-between}
#msg button{flex:none;font-size:.9375rem}
#hdrb{position:absolute;top:.875rem;right:.875rem;padding:.1875rem .625rem;border-radius:1rem;background:#fff;color:#000;font-size:.8125rem;font-weight:700;letter-spacing:.04em;animation:in .3s ease-out}
#stage{position:relative;background:#0b0b0e;border-radius:1.75rem;overflow:hidden}
#tv{display:block;width:100%}
#tv path{fill:none}#tv path,#tv rect{transition:stroke .35s,fill .35s,opacity .35s}
#tv.ed [data-i]{cursor:pointer}#tv:not(.ed) [data-i]{pointer-events:none}
.view{display:grid;grid-template-columns:minmax(0,1fr);gap:1.75rem;animation:in .22s ease-out}
.view>section{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}
@keyframes in{from{opacity:0}}
.seg{position:relative;display:flex;background:var(--ctl);border-radius:.875rem;padding:.1875rem}
.seg button{position:relative;flex:1 1 auto;min-width:0;overflow-wrap:anywhere;background:none;border-radius:.75rem;padding:.375rem;font-size:.9375rem}
.seg [aria-pressed=true]{font-weight:600}
.th{position:absolute;left:0;top:.1875rem;bottom:.1875rem;width:0;border-radius:.75rem;background:var(--thumb);box-shadow:0 2px 8px rgba(0,0,0,.16)}
.list{background:var(--card);border-radius:1.25rem;padding:0 1rem}
.li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;min-height:3.25rem;padding:.375rem 0;width:100%;text-align:left;border-radius:0;background:none;font-weight:400}
.li+.li{border-top:1px solid var(--sep)}
button.li:active{transform:none;opacity:.55}
.li>span:first-child{flex:1 1 6rem;min-width:0}button.li{flex-wrap:nowrap}
.mood{padding:.75rem 0}.mood+.mood{border-top:1px solid var(--sep)}.mood .txt{background:var(--ctl)}.mood .row{margin-top:.25rem;flex-wrap:wrap}
.li small{display:block;color:var(--mut);font-size:.8125rem;letter-spacing:.005em}
.li svg.i{width:1.125rem;height:1.125rem;color:var(--mut);flex:none}
output{color:var(--mut);font-variant-numeric:tabular-nums}
#moods,#mine,#more{display:contents}
#tiles{display:flex;gap:.75rem;overflow-x:auto;margin:0 -1rem;padding:.25rem 1rem;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding:1rem}
#tiles::-webkit-scrollbar{display:none}
#tiles button{flex:0 0 6.25rem;scroll-snap-align:start;min-height:6rem;background:var(--card);border-radius:1.25rem;padding:.75rem;display:grid;align-content:space-between;justify-items:start;text-align:left;font-size:.9375rem;line-height:1.15;overflow:hidden;overflow-wrap:anywhere}
.dot{width:2.25rem;height:2.25rem;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35);display:grid;place-items:center;color:#fff;background:var(--c,#6e6e73)}
.dot svg.i{width:1.25rem;height:1.25rem}
#bar{position:relative;height:4rem;border-radius:1.375rem;background:var(--bar);overflow:hidden;touch-action:pan-y;cursor:pointer;user-select:none;-webkit-user-select:none}
#bar:focus-within:has(:focus-visible){outline:3px solid var(--link);outline-offset:2px}
#bar input{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;margin:0}
#fill{position:absolute;inset:0;background:#fff;transform:translateX(calc(var(--p,0)*1% - 100%));box-shadow:1px 0 6px rgba(0,0,0,.25)}
#bar .lab{position:absolute;inset:0;display:flex;align-items:center;gap:.625rem;padding:0 1.125rem;font-weight:600;color:#1c1c1e;pointer-events:none}
#bar .lab.b{color:var(--tx);clip-path:inset(0 0 0 calc(var(--p,0)*1%))}#bar .lab.a{clip-path:inset(0 calc(100% - var(--p,0)*1%) 0 0)}
#bar .lab span{margin-left:auto;font-variant-numeric:tabular-nums}
#bar.off{opacity:.4;pointer-events:none}
label.sl{display:grid;gap:.25rem;padding:.75rem 0}label.sl+label.sl{border-top:1px solid var(--sep)}
.row{display:flex;align-items:center;justify-content:space-between;gap:.75rem}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:2.25rem;margin:0;background:none;cursor:pointer;touch-action:pan-y}
input[type=range]::-webkit-slider-runnable-track{height:.375rem;border-radius:1rem;background:var(--track,linear-gradient(90deg,var(--ac) calc(var(--p)*1%),var(--ctl) 0))}
input[type=range]::-moz-range-track{height:.375rem;border-radius:1rem;background:var(--track,linear-gradient(90deg,var(--ac) calc(var(--p)*1%),var(--ctl) 0))}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:1.75rem;height:1.75rem;margin-top:-.6875rem;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25),0 4px 10px rgba(0,0,0,.2)}
input[type=range]::-moz-range-thumb{width:1.75rem;height:1.75rem;border:0;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25),0 4px 10px rgba(0,0,0,.2)}
#dh{--track:linear-gradient(90deg,#ed3b3b,#eded3b,#3bed3b,#3beded,#3b3bed,#ed3bed,#ed3b3b)}
#patch{height:7rem;border-radius:1rem;margin:1rem 0;border:1px solid var(--ctl)}
#profrow{margin-top:.625rem}
#color{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}#color[hidden]{display:none}
#tints{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.75rem .25rem;justify-items:center;padding:1rem 0}
#tints button{width:min(3rem,100%);aspect-ratio:1;min-height:0;border-radius:50%;padding:0;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35)}
#tints [aria-pressed=true]{box-shadow:0 0 0 3px var(--card),0 0 0 5.5px var(--link)}
#paint{display:grid;gap:.75rem;padding:.25rem 0 1rem}#paint div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.625rem}#paint [aria-pressed=true]{box-shadow:0 0 0 2.5px var(--link)}
/* La TV reste visible pendant qu'on choisit une couleur plus bas. */
#stage:has(.pt){position:sticky;top:min(calc(.5rem + env(safe-area-inset-top,0px)),var(--push,999px));z-index:1}
#tv [data-i]{outline:none}#tv [data-i]:focus-visible{stroke-opacity:.45}
#tv.pt{touch-action:none;user-select:none;-webkit-user-select:none}#tv.pt [data-i]{cursor:crosshair;pointer-events:stroke}
#pmove,#pdraw{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}#pdraw h3{margin:.5rem 0 0;font-size:1.0625rem}
#arts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.625rem}#arts button{display:grid;gap:.5rem;justify-items:start;padding:.75rem;font-size:.9375rem;background:var(--card);overflow-wrap:anywhere;text-align:left}#arts i{width:100%;height:1.25rem;border-radius:.5rem;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35)}
#grad{padding-top:.875rem;padding-bottom:.875rem;gap:.75rem;display:grid}#grad div{display:flex;gap:.75rem}#grad input{flex:1;min-width:0;height:2.75rem;border:0;border-radius:.75rem;background:none;padding:0}
#news{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;background:var(--card);border-radius:1.25rem;padding:.75rem 1rem}#news[hidden]{display:none}#news div{display:flex;gap:.625rem}#news a{display:grid;place-items:center;min-height:2.75rem;padding:0 1rem;border-radius:.875rem;background:var(--ctl);color:var(--link);font-weight:600;text-decoration:none}
#pick{width:3.5rem;height:2.25rem;border:0;border-radius:.75rem;background:none;padding:0}
#fx{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.625rem}
#fx button{overflow-wrap:anywhere;background:var(--card);min-height:3.25rem}
#fx [aria-pressed=true],#test.on,#marks.on{background:var(--ac);color:#fff}
.step{display:flex;align-items:center;flex:none}
.step output{width:3.9rem;text-align:center;color:var(--tx)}
.step button{width:2.75rem;padding:0;font-size:1.375rem;line-height:1;font-weight:400}
.chips{display:flex;flex-wrap:wrap;gap:.625rem}.chips button{flex:1 1 28%}
#sleep button{flex-basis:20%;padding:.5rem .25rem}
#sleep [aria-pressed=true]{background:var(--ac);color:#fff}
.sheet .chips button{background:var(--card)}
.link{color:var(--link);background:none}.del{color:var(--red);background:none;padding:.5rem}
.key{display:inline-block;width:.75rem;height:.75rem;border-radius:.25rem;margin-right:.5rem;vertical-align:-.0625rem}
table{border-collapse:collapse;width:100%;font-size:.9375rem}
td,th{padding:.75rem .25rem;text-align:left;vertical-align:top}tr+tr>*{border-top:1px solid var(--sep)}
th{font-weight:600;white-space:nowrap}td:last-child{text-align:right;color:var(--mut)}#map td:last-child{white-space:nowrap}#dg th,#map td{white-space:normal;overflow-wrap:anywhere}
ol{margin:0;padding:0;list-style:none;counter-reset:n}
ol li{counter-increment:n;display:grid;grid-template-columns:2rem 1fr;column-gap:.75rem;row-gap:.25rem;padding:1rem 0}ol li+li{border-top:1px solid var(--sep)}
ol li::before{content:counter(n);grid-row:span 2;width:2rem;height:2rem;border-radius:50%;background:var(--ctl);display:grid;place-items:center;font-weight:600;font-size:.9375rem}
ol strong{white-space:nowrap}
ol b{align-self:center;font-weight:600}
select,.txt{background:var(--ctl);border:0;border-radius:.875rem;min-height:2.75rem;padding:0 .875rem;min-width:0;max-width:100%}
.txt{width:100%;background:var(--card)}
#file{display:none}
.tm{background:var(--ctl);border:0;border-radius:.875rem;min-height:2.75rem;padding:0 .875rem}
nav{position:fixed!important;z-index:2;left:50%;bottom:max(.875rem,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(calc(100% - 2rem),24rem);border-radius:2rem!important;padding:.25rem!important;background:var(--glass)!important;-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);box-shadow:0 10px 32px rgba(0,0,0,.24),inset 0 1px 0 var(--edge)}
nav button{border-radius:1.75rem!important;font-size:.75rem!important;letter-spacing:.01em;display:grid;justify-items:center;gap:.0625rem;min-height:3.25rem;font-weight:600}
nav .th{top:.25rem;bottom:.25rem;border-radius:1.75rem;background:var(--ctl);box-shadow:none}
nav [aria-pressed=true]{color:var(--link)}
.fade{position:fixed;inset:auto 0 0;height:7rem;pointer-events:none;z-index:1;background:linear-gradient(transparent,var(--bg) 85%)}
#undo{position:fixed;z-index:5;left:50%;translate:-50%;bottom:calc(max(.875rem,env(safe-area-inset-bottom)) + 4.5rem);min-width:8rem;border-radius:2rem;background:var(--tx);color:var(--bg);box-shadow:0 6px 24px rgba(0,0,0,.3);animation:in .2s ease-out}
#warn{background:var(--card);border-radius:1.25rem;padding:.9rem 1rem;margin-bottom:1rem}
#warn div{display:flex;gap:.5rem;margin-top:.75rem}#warn button{flex:1}#warnfix{background:var(--ac);color:#fff}
#scrim{position:fixed;inset:0;z-index:3;background:rgba(0,0,0,.5);opacity:0}
.sheet{position:fixed;z-index:4;left:50%;bottom:0;width:min(100%,32rem);max-height:88dvh;display:flex;flex-direction:column;background:var(--sheet);border-radius:1.75rem 1.75rem 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.3);transform:translate(-50%,100%);outline:0}
.sheet::after{content:'';position:absolute;top:100%;left:0;right:0;height:12rem;background:var(--sheet)}
.grab{touch-action:none;cursor:grab;padding:.5rem 1rem .75rem;display:grid;grid-template-columns:1fr auto;align-items:center;gap:.5rem .75rem;user-select:none;-webkit-user-select:none}
.grab::before{content:'';grid-column:1/-1;justify-self:center;width:2.25rem;height:.3125rem;border-radius:1rem;background:var(--mut);opacity:.6}
.body{overflow-y:auto;overscroll-behavior:contain;padding:.25rem 1rem calc(2rem + env(safe-area-inset-bottom));display:grid;gap:1rem}
.body>*{min-width:0}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01s!important}button:active{transform:none;opacity:.6}.sheet{animation:in .2s!important;animation-duration:.2s!important}}
@media(prefers-reduced-transparency:reduce){nav{background:var(--card)!important;-webkit-backdrop-filter:none;backdrop-filter:none}}
@media(prefers-contrast:more){:root{--mut:var(--tx);--sep:var(--tx)}nav{background:var(--card)!important;border:1px solid var(--tx)}.list,#tiles button{outline:1px solid var(--tx)}}
`});

