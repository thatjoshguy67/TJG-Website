import type { InteractiveHtmlBlock } from './types';

export const INTERACTIVE_CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https://cdn.sanity.io; media-src https://cdn.sanity.io; connect-src 'none'; font-src data:; frame-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Only use inside sandbox="allow-scripts". Never grant same-origin access. */
export function buildInteractiveDocument(block: InteractiveHtmlBlock, dark = false, fontDataUrl = ''): string {
  const css = (block.css || '').slice(0, 100000).replace(/<\/style/gi, '<\\/style');
  const javascript = (block.javascript || '').slice(0, 100000).replace(/<\/script/gi, '<\\/script');
  const font = /^data:font\/woff2;base64,[A-Za-z0-9+/=]+$/.test(fontDataUrl) ? `@font-face{font-family:'One UI Sans APP VF';font-style:normal;font-weight:100 900;font-display:swap;src:url('${fontDataUrl}') format('woff2')}` : '';
  return `<!doctype html><html lang="en" data-theme="${dark ? 'dark' : 'light'}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${escapeAttribute(INTERACTIVE_CSP)}"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
${font}
:root{color-scheme:light;--background:transparent;--foreground:#252528;--surface:#f3f3f5;--primary:#387aff;--outline:#ccccce;--radius:28px;font-family:var(--site-font-family,'One UI Sans APP VF',system-ui,sans-serif);font-size:var(--site-font-size,16px);line-height:var(--site-line-height,1.5);color:var(--site-text-color,var(--foreground));background:var(--background)}
:root[data-theme=dark]{color-scheme:dark;--background:transparent;--foreground:#e9e9ec;--surface:#252528;--primary:#598fff;--outline:#636368}
*{box-sizing:border-box}body{margin:0;padding:0}button,input,select,textarea{font:inherit;accent-color:var(--primary)}button{border:0;border-radius:var(--radius);padding:10px 18px;background:var(--primary);color:white;cursor:pointer}input,select{max-width:100%}img,svg,canvas{max-width:100%}:focus-visible{outline:2px solid var(--primary);outline-offset:3px}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
${css}</style></head><body>${(block.html || '').slice(0, 100000)}<script>
(function(){
  let last='',scheduled=false;
  function report(force){
    const background=[getComputedStyle(document.documentElement).backgroundColor,getComputedStyle(document.body).backgroundColor];
    const serial=JSON.stringify(background);if(!force&&serial===last)return;last=serial;
    parent.postMessage({type:'tjg-frame-background',background:background},'*');
  }
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(function(){scheduled=false;report(false)})}
  addEventListener('message',function(event){if(event.source!==parent||!event.data||event.data.type!=='tjg-theme')return;
    document.documentElement.dataset.theme=event.data.dark?'dark':'light';
    const typography=event.data.typography||{};
    const styles={'--site-font-family':typography.family,'--site-font-size':typography.size,'--site-line-height':typography.lineHeight,'--site-text-color':typography.color};
    Object.keys(styles).forEach(function(key){const value=styles[key];if(typeof value==='string'&&value.length<400)document.documentElement.style.setProperty(key,value)});
    report(true);
  });
  new MutationObserver(schedule).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','data-theme']});
  addEventListener('load',schedule);addEventListener('resize',schedule);document.fonts.ready.then(schedule);schedule();
})();
${javascript}
</script></body></html>`;
}
