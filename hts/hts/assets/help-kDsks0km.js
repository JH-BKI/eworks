import{H as B,ay as w,az as _,aA as O,aB as H,aC as A,aD as D,k,d as I,E as v,aE as N,aF as P,aG as C,a6 as y,aH as h,aI as S,aJ as j,aK as R,aL as F}from"./index-CDEZx4sy.js";const le="help",E="scene-help-dialog",z="sceneHelpButton",m="Help and settings",M="scene-help-tabs",q=["Description","Controls","Credits","Attributions"],G="Accessibility",K="Adjust text style and size for this activity.";let c=null,r=null,g=m,u={},b=null;function f(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function U(){const e=O();let n="";if(e){const i=N(),p=R();n=`
            <div class="scene-help-font-picker min-w-0">
                <p class="text-sm font-semibold mb-2 text-base-content">Text style</p>
                <div class="flex flex-col gap-1">${i.map(a=>{const $=a.key===p?" checked":"",L=P(a);return`
            <label class="label cursor-pointer justify-start gap-2 py-1">
                <input type="radio" name="scene-help-font" class="radio radio-sm" value="${f(a.key)}"${$} />
                <span class="label-text scene-help-font-picker__preview" style="font-family: ${f(L)}">${f(a.label)}</span>
            </label>`}).join("")}</div>
            </div>`}const o=C(),t=h()<=S,s=h()>=j,l=`
        <div class="scene-help-text-size flex flex-col items-center shrink-0" role="group" aria-label="Text size">
            <p class="text-sm font-semibold mb-2 text-base-content text-center">Text size</p>
            <div class="flex flex-col items-center gap-2">
                <div class="flex flex-wrap items-center justify-center gap-2">
                    <button type="button" class="btn btn-sm btn-square btn-ghost border border-base-300" data-text-scale="decrease" aria-label="Decrease text size"${t?" disabled":""}>−</button>
                    <span class="scene-help-text-size__label text-sm font-semibold tabular-nums min-w-12 text-center text-base-content" data-text-scale-label>${o}%</span>
                    <button type="button" class="btn btn-sm btn-square btn-ghost border border-base-300" data-text-scale="increase" aria-label="Increase text size"${s?" disabled":""}>+</button>
                </div>
                <button type="button" class="btn btn-sm btn-outline" data-text-scale="reset">Reset</button>
            </div>
        </div>`;return`
        <div class="scene-help-text-style">
            <div class="flex flex-row flex-wrap items-start justify-center gap-8 sm:gap-12">
                ${n}
                ${l}
            </div>
        </div>`}function Y(e){O()&&e.querySelectorAll('input[name="scene-help-font"]').forEach(p=>{p.addEventListener("change",async d=>{const a=d.target;a.checked&&(console.log(`[help.js]: [N/A] - [wireTextStyleControls] - fontKey has a value of ${a.value}.`),await H(a.value))})});const n=e.querySelector(".scene-help-text-size");if(!n)return;const o=n.querySelector("[data-text-scale-label]"),t=n.querySelector('[data-text-scale="decrease"]'),s=n.querySelector('[data-text-scale="increase"]'),l=()=>{const i=C();o&&(o.textContent=`${i}%`),t&&(t.disabled=h()<=S),s&&(s.disabled=h()>=j),console.log(`[help.js]: [N/A] - [refreshSizeUi] - textScalePercent has a value of ${i}.`)};n.addEventListener("click",i=>{const d=i.target.closest("[data-text-scale]");if(!(d instanceof HTMLButtonElement)||d.disabled)return;const a=d.getAttribute("data-text-scale");if(a==="decrease")A(-.05);else if(a==="increase")A(F);else if(a==="reset")D();else return;console.log(`[help.js]: [N/A] - [wireTextStyleControls] - textScaleAction has a value of ${a}.`),l()})}function V(){const e="scene-help-control-icon h-10 w-10 shrink-0 text-base-content";return`
    <div class="scene-help-controls flex flex-wrap items-start justify-center gap-8 sm:gap-12">
            <div class="scene-help-control-col flex flex-1 min-w-36 max-w-48 flex-col items-center text-center">
                ${y("icon_help_orbit",e)}
                <p class="font-bold mb-2 text-base-content">Look around</p>
                <p class="text-sm leading-snug text-base-content/80">Left click + drag or one finger drag (touch)</p>
            </div>
            <div class="scene-help-control-col flex flex-1 min-w-36 max-w-48 flex-col items-center text-center">
                ${y("icon_help_zoom",e)}
                <p class="font-bold mb-2 text-base-content">Zoom</p>
                <p class="text-sm leading-snug text-base-content/80">Mouse scroll wheel or pinch (touch)</p>
            </div>
            <div class="scene-help-control-col flex flex-1 min-w-36 max-w-48 flex-col items-center text-center">
                ${y("icon_help_pan",e)}
                <p class="font-bold mb-2 text-base-content">Pan</p>
                <p class="text-sm leading-snug text-base-content/80">Right click + drag or two fingers drag (touch)</p>
            </div>
        </div>
    `}function x(e,n={}){const o=e&&typeof e=="object"?e:{},t=[];Object.prototype.hasOwnProperty.call(o,"title")&&t.push(`<h4 class="scene-help-dialog-tab-item-title">${typeof o.title=="string"?o.title:""}</h4>`),Object.prototype.hasOwnProperty.call(o,"description")&&t.push(`<p class="scene-help-dialog-tab-item-description">${typeof o.description=="string"?o.description:""}</p>`);const s=Object.prototype.hasOwnProperty.call(o,"content"),l=typeof n.contentHtmlOverride=="string"?n.contentHtmlOverride:null;return l!==null?t.push(`<div class="scene-help-dialog-tab-item-content">${l}</div>`):s&&t.push(`<div class="scene-help-dialog-tab-item-content">${typeof o.content=="string"?o.content:""}</div>`),t.join(`
`)}function W(e,n,o,t){const s=t?" checked":"";return`
        <input type="radio" name="${M}" class="tab" aria-label="${f(n)}" id="${f(e)}"${s} />
        <div class="tab-content border-base-300 bg-base-100 p-4">${o}</div>
    `}function X(){const e=[],n=x({title:G,description:K},{contentHtmlOverride:U()});e.push({id:"scene-help-tab-accessibility",label:"Accessibility",panelHtml:n});for(const t of q){if(!Object.prototype.hasOwnProperty.call(u,t))continue;const s=u[t],l=s&&typeof s=="object"?s:{};if(t==="Controls"){const i={};Object.prototype.hasOwnProperty.call(l,"title")&&(i.title=l.title),Object.prototype.hasOwnProperty.call(l,"description")&&(i.description=l.description);const p=typeof l.content=="string"?l.content:"";e.push({id:`scene-help-tab-${t.toLowerCase()}`,label:t,panelHtml:x(i,{contentHtmlOverride:`${V()}${p}`})});continue}e.push({id:`scene-help-tab-${t.toLowerCase()}`,label:t,panelHtml:x(s)})}const o=e.map((t,s)=>W(t.id,t.label,t.panelHtml,s===0)).join("");return console.log(`[help.js]: [N/A] - [buildDialogBodyHtml] - tabCount has a value of ${e.length}, tabLabels has a value of ${e.map(t=>t.label).join(", ")}.`),`
        <div class="scene-help-tabs-root">
            <div class="tabs tabs-lift w-full">${o}</div>
        </div>
    `}function T(e){const n=document.getElementById("debugPerformanceOverlay"),o=!!n&&!n.classList.contains("hidden");e.textContent=o?"DEBUG OFF":"DEBUG ON",e.setAttribute("aria-label",o?"Turn debug UI off":"Turn debug UI on")}function J(e){if(!k())return;const o=e.getDialogElement()?.querySelector(".generic-dialog-panel-close-form");if(!(o instanceof HTMLFormElement))return;const t=document.createElement("button");t.type="button",t.className="scene-help-debug-toggle btn btn-md btn-outline",T(t),t.addEventListener("click",()=>{I(v.TOGGLE_PERFORMANCE_OVERLAY),console.log("[help.js]: [N/A] - [addDebugToggleButton] - debugToggleClicked has a value of true.")}),b=()=>{queueMicrotask(()=>T(t))},window.addEventListener(v.TOGGLE_PERFORMANCE_OVERLAY,b),o.before(t)}function Z(){const e=document.getElementById("onboarding-dialog");e&&(e.remove(),console.log("[help.js]: [N/A] - [ensureDialogApi] - legacyOnboardingRemoved has a value of true."));const n=document.getElementById("scene-attributions-dialog");return n&&(n.remove(),console.log("[help.js]: [N/A] - [ensureDialogApi] - legacyAttributionsRemoved has a value of true.")),c||(c=_({id:E,title:m,allowBackdropClose:!0,closeOnEscape:!0,footerAlign:"end"}),J(c),console.log(`[help.js]: [N/A] - [ensureDialogApi] - dialogApi has a value of ${E}.`)),c}function Q(){Z().open({title:g,bodyHtml:X(),footerHtml:"",bind:({bodyEl:n,footerEl:o})=>{Y(n);const t=w("scene-help-close","neutral",{iconName:"",iconOnly:!1,iconPosition:"before"},{text:"Close",tooltipPosition:"top"},null);t.setAttribute("data-action","close"),o.appendChild(t)}}),console.log(`[help.js]: [N/A] - [openHelpDialog] - dialogTitle has a value of ${g}, jsonTabKeys has a value of ${Object.keys(u).join(", ")}.`)}function ee(){if(B()){console.log("[help.js]: [N/A] - [buildButton] - help-plugin - Skipping HUD button because WebXR is active.");return}const e=document.getElementById("uiContainer-footer-start");if(!e){console.warn("[help.js]: [N/A] - [buildButton] - help-plugin - uiContainer-footer-start not found; button not added.");return}r=w(z,"primary",{iconName:"icon_help",iconOnly:!0},{text:"Help",tooltipPosition:"top"},()=>{const o=r?.querySelector("button");o?.classList.contains("btn-ping")&&(o.classList.remove("btn-ping"),console.log("[help.js]: [N/A] - [buildButton] - btnPingRemoved has a value of true.")),Q()});const n=r.querySelector("button");n&&n.classList.add("btn-ping"),e.appendChild(r)}function te(){r&&(r.remove(),r=null)}function ne(){b&&(window.removeEventListener(v.TOGGLE_PERFORMANCE_OVERLAY,b),b=null),c&&(c.close(),c.dispose(),c=null)}function oe(e,n){const o=n&&typeof n=="object"?n:e?.config&&typeof e.config=="object"?e.config:{};g=(typeof o.title=="string"?o.title.trim():"")||m;const s=e?.["tab-content"];u=s&&typeof s=="object"&&!Array.isArray(s)?{...s}:{},console.log(`[help.js]: [N/A] - [readHelpConfigFromEntry] - dialogTitle has a value of ${g}, tabContentKeyCount has a value of ${Object.keys(u).length}.`)}async function ae(e){const n=e?.pluginConfig?.showHudButton!==!1;oe(e?.pluginEntry,e?.pluginConfig),n&&ee()}async function ie(){te(),ne(),g=m,u={}}export{ie as dispose,le as id,ae as init};
