var R=globalThis,I=R.ShadowRoot&&(R.ShadyCSS===void 0||R.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,j=Symbol(),et=new WeakMap,S=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==j)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(I&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=et.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&et.set(e,t))}return t}toString(){return this.cssText}},st=a=>new S(typeof a=="string"?a:a+"",void 0,j),k=(a,...t)=>{let e=a.length===1?a[0]:t.reduce((s,i,r)=>s+(n=>{if(n._$cssResult$===!0)return n.cssText;if(typeof n=="number")return n;throw Error("Value passed to 'css' function must be a 'css' function result: "+n+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+a[r+1],a[0]);return new S(e,a,j)},it=(a,t)=>{if(I)a.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=R.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,a.appendChild(s)}},B=I?a=>a:a=>a instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return st(e)})(a):a;var{is:bt,defineProperty:_t,getOwnPropertyDescriptor:xt,getOwnPropertyNames:At,getOwnPropertySymbols:Et,getPrototypeOf:wt}=Object,z=globalThis,rt=z.trustedTypes,St=rt?rt.emptyScript:"",kt=z.reactiveElementPolyfillSupport,C=(a,t)=>a,W={toAttribute(a,t){switch(t){case Boolean:a=a?St:null;break;case Object:case Array:a=a==null?a:JSON.stringify(a)}return a},fromAttribute(a,t){let e=a;switch(t){case Boolean:e=a!==null;break;case Number:e=a===null?null:Number(a);break;case Object:case Array:try{e=JSON.parse(a)}catch{e=null}}return e}},nt=(a,t)=>!bt(a,t),at={attribute:!0,type:String,converter:W,reflect:!1,useDefault:!1,hasChanged:nt};Symbol.metadata??=Symbol("metadata"),z.litPropertyMetadata??=new WeakMap;var f=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=at){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&_t(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:r}=xt(this.prototype,t)??{get(){return this[e]},set(n){this[e]=n}};return{get:i,set(n){let p=i?.call(this);r?.call(this,n),this.requestUpdate(t,p,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??at}static _$Ei(){if(this.hasOwnProperty(C("elementProperties")))return;let t=wt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(C("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(C("properties"))){let e=this.properties,s=[...At(e),...Et(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(B(i))}else t!==void 0&&e.push(B(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return it(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let r=(s.converter?.toAttribute!==void 0?s.converter:W).toAttribute(e,s.type);this._$Em=t,r==null?this.removeAttribute(i):this.setAttribute(i,r),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let r=s.getPropertyOptions(i),n=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:W;this._$Em=i;let p=n.fromAttribute(e,r.type);this[i]=p??this._$Ej?.get(i)??p,this._$Em=null}}requestUpdate(t,e,s,i=!1,r){if(t!==void 0){let n=this.constructor;if(i===!1&&(r=this[t]),s??=n.getPropertyOptions(t),!((s.hasChanged??nt)(r,e)||s.useDefault&&s.reflect&&r===this._$Ej?.get(t)&&!this.hasAttribute(n._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:r},n){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,n??e??this[t]),r!==!0||n!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,r]of this._$Ep)this[i]=r;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,r]of s){let{wrapped:n}=r,p=this[i];n!==!0||this._$AL.has(i)||p===void 0||this.C(i,void 0,r,p)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};f.elementStyles=[],f.shadowRootOptions={mode:"open"},f[C("elementProperties")]=new Map,f[C("finalized")]=new Map,kt?.({ReactiveElement:f}),(z.reactiveElementVersions??=[]).push("2.1.2");var Z=globalThis,ot=a=>a,V=Z.trustedTypes,lt=V?V.createPolicy("lit-html",{createHTML:a=>a}):void 0,mt="$lit$",$=`lit$${Math.random().toFixed(9).slice(2)}$`,gt="?"+$,Ct=`<${gt}>`,_=document,M=()=>_.createComment(""),T=a=>a===null||typeof a!="object"&&typeof a!="function",X=Array.isArray,Pt=a=>X(a)||typeof a?.[Symbol.iterator]=="function",F=`[ 	
\f\r]`,P=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ct=/-->/g,pt=/>/g,v=RegExp(`>|${F}(?:([^\\s"'>=/]+)(${F}*=${F}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),dt=/'/g,ht=/"/g,ft=/^(?:script|style|textarea|title)$/i,Q=a=>(t,...e)=>({_$litType$:a,strings:t,values:e}),l=Q(1),zt=Q(2),Vt=Q(3),x=Symbol.for("lit-noChange"),c=Symbol.for("lit-nothing"),ut=new WeakMap,b=_.createTreeWalker(_,129);function yt(a,t){if(!X(a)||!a.hasOwnProperty("raw"))throw Error("invalid template strings array");return lt!==void 0?lt.createHTML(t):t}var Mt=(a,t)=>{let e=a.length-1,s=[],i,r=t===2?"<svg>":t===3?"<math>":"",n=P;for(let p=0;p<e;p++){let o=a[p],d,u,h=-1,g=0;for(;g<o.length&&(n.lastIndex=g,u=n.exec(o),u!==null);)g=n.lastIndex,n===P?u[1]==="!--"?n=ct:u[1]!==void 0?n=pt:u[2]!==void 0?(ft.test(u[2])&&(i=RegExp("</"+u[2],"g")),n=v):u[3]!==void 0&&(n=v):n===v?u[0]===">"?(n=i??P,h=-1):u[1]===void 0?h=-2:(h=n.lastIndex-u[2].length,d=u[1],n=u[3]===void 0?v:u[3]==='"'?ht:dt):n===ht||n===dt?n=v:n===ct||n===pt?n=P:(n=v,i=void 0);let y=n===v&&a[p+1].startsWith("/>")?" ":"";r+=n===P?o+Ct:h>=0?(s.push(d),o.slice(0,h)+mt+o.slice(h)+$+y):o+$+(h===-2?p:y)}return[yt(a,r+(a[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},H=class a{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let r=0,n=0,p=t.length-1,o=this.parts,[d,u]=Mt(t,e);if(this.el=a.createElement(d,s),b.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=b.nextNode())!==null&&o.length<p;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(mt)){let g=u[n++],y=i.getAttribute(h).split($),D=/([.?@])?(.*)/.exec(g);o.push({type:1,index:r,name:D[2],strings:y,ctor:D[1]==="."?K:D[1]==="?"?G:D[1]==="@"?Y:w}),i.removeAttribute(h)}else h.startsWith($)&&(o.push({type:6,index:r}),i.removeAttribute(h));if(ft.test(i.tagName)){let h=i.textContent.split($),g=h.length-1;if(g>0){i.textContent=V?V.emptyScript:"";for(let y=0;y<g;y++)i.append(h[y],M()),b.nextNode(),o.push({type:2,index:++r});i.append(h[g],M())}}}else if(i.nodeType===8)if(i.data===gt)o.push({type:2,index:r});else{let h=-1;for(;(h=i.data.indexOf($,h+1))!==-1;)o.push({type:7,index:r}),h+=$.length-1}r++}}static createElement(t,e){let s=_.createElement("template");return s.innerHTML=t,s}};function E(a,t,e=a,s){if(t===x)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,r=T(t)?void 0:t._$litDirective$;return i?.constructor!==r&&(i?._$AO?.(!1),r===void 0?i=void 0:(i=new r(a),i._$AT(a,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=E(a,i._$AS(a,t.values),i,s)),t}var q=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??_).importNode(e,!0);b.currentNode=i;let r=b.nextNode(),n=0,p=0,o=s[0];for(;o!==void 0;){if(n===o.index){let d;o.type===2?d=new N(r,r.nextSibling,this,t):o.type===1?d=new o.ctor(r,o.name,o.strings,this,t):o.type===6&&(d=new J(r,this,t)),this._$AV.push(d),o=s[++p]}n!==o?.index&&(r=b.nextNode(),n++)}return b.currentNode=_,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},N=class a{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=c,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=E(this,t,e),T(t)?t===c||t==null||t===""?(this._$AH!==c&&this._$AR(),this._$AH=c):t!==this._$AH&&t!==x&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Pt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==c&&T(this._$AH)?this._$AA.nextSibling.data=t:this.T(_.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=H.createElement(yt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let r=new q(i,this),n=r.u(this.options);r.p(e),this.T(n),this._$AH=r}}_$AC(t){let e=ut.get(t.strings);return e===void 0&&ut.set(t.strings,e=new H(t)),e}k(t){X(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let r of t)i===e.length?e.push(s=new a(this.O(M()),this.O(M()),this,this.options)):s=e[i],s._$AI(r),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=ot(t).nextSibling;ot(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},w=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,r){this.type=1,this._$AH=c,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=r,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=c}_$AI(t,e=this,s,i){let r=this.strings,n=!1;if(r===void 0)t=E(this,t,e,0),n=!T(t)||t!==this._$AH&&t!==x,n&&(this._$AH=t);else{let p=t,o,d;for(t=r[0],o=0;o<r.length-1;o++)d=E(this,p[s+o],e,o),d===x&&(d=this._$AH[o]),n||=!T(d)||d!==this._$AH[o],d===c?t=c:t!==c&&(t+=(d??"")+r[o+1]),this._$AH[o]=d}n&&!i&&this.j(t)}j(t){t===c?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},K=class extends w{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===c?void 0:t}},G=class extends w{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==c)}},Y=class extends w{constructor(t,e,s,i,r){super(t,e,s,i,r),this.type=5}_$AI(t,e=this){if((t=E(this,t,e,0)??c)===x)return;let s=this._$AH,i=t===c&&s!==c||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,r=t!==c&&(s===c||i);i&&this.element.removeEventListener(this.name,this,s),r&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},J=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){E(this,t)}};var Tt=Z.litHtmlPolyfillSupport;Tt?.(H,N),(Z.litHtmlVersions??=[]).push("3.3.3");var $t=(a,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let r=e?.renderBefore??null;s._$litPart$=i=new N(t.insertBefore(M(),r),r,void 0,e??{})}return i._$AI(a),i};var tt=globalThis,m=class extends f{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=$t(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return x}};m._$litElement$=!0,m.finalized=!0,tt.litElementHydrateSupport?.({LitElement:m});var Ht=tt.litElementPolyfillSupport;Ht?.({LitElement:m});(tt.litElementVersions??=[]).push("4.2.2");var A=240,Nt=34,L=class extends m{constructor(){super(),this.apps=[],this.selected=0,this.scale=1.5}toDevice(t){let e=this.renderRoot.querySelector(".screen").getBoundingClientRect();return[(t.clientX-e.left)/this.scale-A/2,(t.clientY-e.top)/this.scale-A/2]}down(t,e){t.currentTarget.setPointerCapture(t.pointerId);let s=this.toDevice(t);this.drag={index:e,pointer:t.pointerId,start:s,at:s,moved:!1}}move(t){let e=this.drag;if(!e||t.pointerId!==e.pointer||!this.layout)return;let s=this.toDevice(t),i=e.moved||Math.hypot(s[0]-e.start[0],s[1]-e.start[1])>6,r=e.index;if(i){let n=this.layout.points.map(([o,d])=>Math.hypot(s[0]-o,s[1]-d)),p=n.indexOf(Math.min(...n));p!==r&&(this.dispatchEvent(new CustomEvent("reorder",{detail:{from:r,to:p}})),r=p)}this.drag={...e,index:r,at:s,moved:i}}up(t){let e=this.drag;!e||t.pointerId!==e.pointer||(this.drag=void 0,e.moved||this.dispatchEvent(new CustomEvent("select",{detail:e.index})))}render(){let t=this.scale,e=this.layout,s=this.apps[this.selected]?.label||"";return l`
      <div class="screen" style="width:${A*t}px;height:${A*t}px">
        ${e?this.apps.map((i,r)=>{let n=this.drag?.moved&&this.drag.index===r,[p,o]=n?this.drag.at:e.points[r],d=e.size*t;return l`<div
                class="icon ${r===this.selected?"on":""} ${n?"dragging":""}"
                style="width:${d}px;height:${d}px;left:${(A/2+p)*t-d/2}px;top:${(A/2+o)*t-d/2}px;background:${i.colour};border-width:${r===this.selected?4*t:0}px;--mdc-icon-size:${Nt*t}px"
                @pointerdown=${u=>this.down(u,r)}
                @pointermove=${this.move}
                @pointerup=${this.up}
                @pointercancel=${this.up}
                title=${i.label||i.entity}
              >
                <ha-icon .icon=${i.icon}></ha-icon>
              </div>`}):c}
        <div class="label" style="top:${(A/2+(e?.label_y??28))*t}px;font-size:${22*t}px">
          ${s.toUpperCase()}
        </div>
        ${this.apps.length?c:l`<div class="empty">Add an entity to start</div>`}
      </div>
    `}};L.properties={apps:{attribute:!1},layout:{attribute:!1},selected:{type:Number},scale:{type:Number},drag:{state:!0}},L.styles=k`
    .screen {
      position: relative;
      border-radius: 50%;
      background: #000;
      box-shadow:
        0 0 0 10px #2b2b2b,
        0 0 0 12px #555,
        0 8px 30px rgba(0, 0, 0, 0.5);
      overflow: hidden;
      touch-action: none;
      user-select: none;
    }
    .icon {
      position: absolute;
      box-sizing: border-box;
      border-radius: 50%;
      border: 0 solid #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      opacity: 0.5;
      cursor: grab;
      transition:
        left 0.15s,
        top 0.15s,
        opacity 0.15s;
    }
    .icon.on {
      opacity: 1;
    }
    .icon.dragging {
      transition: none;
      cursor: grabbing;
      opacity: 1;
      z-index: 1;
    }
    .label {
      position: absolute;
      left: 0;
      right: 0;
      transform: translateY(-50%);
      text-align: center;
      color: #f2e6b8;
      font-family: "Space Mono", ui-monospace, monospace;
      font-weight: 700;
      white-space: nowrap;
      pointer-events: none;
    }
    .empty {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #888;
      font-size: 14px;
    }
  `;customElements.define("dial-ring",L);var vt="dial_builder",O=a=>"#"+a.replace(/^0x/i,"").toLowerCase();function Lt(a){return{styled:!0,key:a.key,type:a.type,entity:a.entity,label:a.label,icon:a.icon,colour:O(a.colour),playlists:(a.playlists||[]).map(t=>t.uri)}}function Ut(a,t){return{enabled:!!a,satellite:a?.satellite||"",colour:O(a?.colour||t.voice_colour),frames:a?.frames||24,customAnimation:!!a?.animation&&a.gif!=="default",reset:!1}}var U=class extends m{constructor(){super();this.loaded=!1;this.dials=[],this.apps=[],this.selected=0,this.errors={},this.dirty=!1,this.saving=!1,this.message="",this.creating=!1,this.picking=!1,this.createForm={}}updated(){this.hass&&!this.loaded&&(this.loaded=!0,Promise.all(["config_subentries","selector"].map(e=>this.hass.loadBackendTranslation(e,vt))).then(()=>this.requestUpdate()),this.load())}t(e,s){return this.hass.localize(`component.${vt}.${e}`)||s}async load(e){let{dials:s,meta:i}=await this.hass.callWS({type:"dial_builder/list"});this.dials=s,this.meta=i;let r=s.find(n=>n.dial_id===(e||this.current))||s[0];r?this.open(r):this.creating=!0}open(e){this.current=e.dial_id,this.apps=e.apps.map(Lt),this.voice=Ut(e.voice,this.meta),this.selected=0,this.errors={},this.dirty=!1,this.message="",e.apps.some(s=>s.type==="media")&&this.loadPlaylists()}switchTo(e){e.dial_id!==this.current&&(this.dirty&&!confirm("Discard unsaved changes to this Dial?")||(this.creating=!1,this.open(e)))}async loadPlaylists(){this.playlists===void 0&&(this.playlists=null,this.playlists=(await this.hass.callWS({type:"dial_builder/playlists"})).playlists)}change(){this.dirty=!0,this.message=""}addApp(e){let s=this.meta.types[e];this.apps=[...this.apps,{type:e,entity:"",label:"",icon:s.icon,colour:O(s.colour),playlists:[]}],this.selected=this.apps.length-1,this.picking=!1,e==="media"&&this.loadPlaylists(),this.change()}chooseEntity(e){let s=this.apps[this.selected],i=this.meta.domain_types[e.split(".")[0]]||"",r={entity:e,type:i};if(i&&(!s.styled||i!==s.type)){let n=this.meta.types[i];r.icon=this.hass.states[e]?.attributes.icon||n.icon,r.colour=O(n.colour)}i==="media"&&this.loadPlaylists(),this.updateApp(r)}updateApp(e){this.apps=this.apps.map((s,i)=>i===this.selected?{...s,...e}:s),this.change()}removeApp(e){this.apps=this.apps.filter((s,i)=>i!==e),this.selected=Math.max(0,Math.min(this.selected,this.apps.length-1)),this.change()}moveApp(e,s){if(e===s||s<0||s>=this.apps.length)return;let i=[...this.apps];i.splice(s,0,i.splice(e,1)[0]),this.apps=i,this.selected===e?this.selected=s:e<this.selected&&s>=this.selected?this.selected-=1:e>this.selected&&s<=this.selected&&(this.selected+=1),this.change()}updateVoice(e){this.voice={...this.voice,...e},this.change()}async uploadGif(e){let s=new FormData;s.append("file",e);let i=await this.hass.fetchWithAuth("/api/file_upload",{method:"POST",body:s});if(!i.ok){this.errors={...this.errors,voice:{animation:"upload_failed"}};return}let{file_id:r}=await i.json();this.updateVoice({animation:r,animationName:e.name,reset:!1})}async save(){let e=this.voice;this.saving=!0;try{let s=await this.hass.callWS({type:"dial_builder/save",dial_id:this.current,apps:this.apps.map(({styled:r,...n})=>({...n,playlists:n.type==="media"?n.playlists:void 0})),voice:e.enabled?{satellite:e.satellite,colour:e.colour,frames:e.frames,animation:e.animation,reset_animation:e.reset}:null});if(s.errors){this.errors=s.errors;let r=Object.keys(s.errors).find(n=>/^\d+$/.test(n));r!==void 0&&(this.selected=Number(r));return}let i=this.dials.find(r=>r.dial_id===this.current);i.apps=s.apps,i.voice=s.voice??null,this.open(i),this.message="Config written. Install it from ESPHome Builder."}catch(s){this.errors={base:s?.message||String(s)}}finally{this.saving=!1}}async create(){let e=this.createForm,s=await this.hass.callWS({type:"dial_builder/create",friendly_name:e.friendly_name||"",...e.api_key?{api_key:e.api_key}:{}});if(s.errors){this.errors={create:s.errors};return}this.creating=!1,this.createForm={},this.errors={},await this.load(s.dial_id)}error(e,s="config_subentries.dial"){return e==="required"?"Choose an entity.":e==="upload_failed"?"The upload failed.":this.t(`${s}.error.${e}`,e)}entities(e){return Object.values(this.hass.states).filter(s=>e.includes(s.entity_id.split(".")[0])).sort((s,i)=>s.entity_id.localeCompare(i.entity_id))}entityList(e,s){return l`<datalist id=${e}>
      ${this.entities(s).map(i=>l`<option value=${i.entity_id}>${i.attributes.friendly_name||i.entity_id}</option>`)}
    </datalist>`}render(){return this.meta?l`
      <div class="toolbar">
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <h1>Dial Builder</h1>
      </div>
      <div class="tabs">
        ${this.dials.map(e=>l`<button
            class="tab ${!this.creating&&e.dial_id===this.current?"active":""}"
            @click=${()=>this.switchTo(e)}
          >
            ${e.title}
          </button>`)}
        <button class="tab add ${this.creating?"active":""}" @click=${()=>this.creating=!0}>
          + New Dial
        </button>
      </div>
      ${this.creating?this.renderCreate():this.renderDial()}
    `:l`<div class="loading">Loading…</div>`}renderCreate(){let e=this.createForm,s=this.errors.create||{},i=(r,n,p="")=>l`
      <label>
        ${n}
        <input
          .value=${e[r]||""}
          placeholder=${p}
          @input=${o=>this.createForm={...e,[r]:o.target.value}}
        />
        ${s[r]?l`<span class="error">${this.error(s[r])}</span>`:c}
      </label>
    `;return l`<div class="card narrow">
      <h2>New Dial</h2>
      ${i("friendly_name","Name","Kitchen Dial")}
      <p class="hint">${this.t("config_subentries.dial.step.user.data_description.friendly_name","")}</p>
      <details>
        <summary>API key</summary>
        ${i("api_key","API key secret name","generated for you")}
        <p class="hint">${this.t("config_subentries.dial.step.user.data_description.api_key","")}</p>
      </details>
      ${s.base?l`<p class="error">${this.error(s.base)}</p>`:c}
      <div class="actions">
        ${this.dials.length?l`<button class="secondary" @click=${()=>this.creating=!1}>Cancel</button>`:c}
        <button class="primary" ?disabled=${!e.friendly_name} @click=${this.create}>Create</button>
      </div>
    </div>`}renderDial(){let e=this.apps.length?this.meta.layouts[String(this.apps.length)]:void 0,s=this.errors.base;return l`
      <div class="layout">
        <div class="preview">
          <dial-ring
            .apps=${this.apps}
            .layout=${e}
            .selected=${this.selected}
            .scale=${this.narrow?1.2:1.6}
            @select=${i=>this.selected=i.detail}
            @reorder=${i=>this.moveApp(i.detail.from,i.detail.to)}
          ></dial-ring>
          <p class="hint">Drag icons around the ring to change the order. Click one to edit it.</p>
        </div>
        <div class="side">
          ${this.renderList()} ${this.apps[this.selected]?this.renderEditor():c} ${this.renderVoice()}
        </div>
      </div>
      <div class="savebar">
        ${s?l`<span class="error">${this.error(s)}</span>`:c}
        ${this.message?l`<span class="ok">${this.message}</span>`:c}
        <button class="primary" ?disabled=${!this.dirty||this.saving} @click=${this.save}>
          ${this.saving?"Saving\u2026":"Save and write config"}
        </button>
      </div>
    `}renderList(){let e=this.apps.length>=this.meta.max_apps;return l`<div class="card">
      <h2>Entities</h2>
      <ol class="list">
        ${this.apps.map((s,i)=>l`<li
            class=${i===this.selected?"selected":""}
            draggable="true"
            @dragstart=${r=>r.dataTransfer.setData("text/plain",String(i))}
            @dragover=${r=>r.preventDefault()}
            @drop=${r=>this.moveApp(Number(r.dataTransfer.getData("text/plain")),i)}
            @click=${()=>this.selected=i}
          >
            <span class="handle">⠿</span>
            <span class="swatch" style="background:${s.colour}"><ha-icon .icon=${s.icon}></ha-icon></span>
            <span class="name">${s.label||s.entity||"New entity"}</span>
            ${this.errors[String(i)]?l`<span class="badge">!</span>`:c}
            <button class="icon-btn" title="Remove" @click=${r=>(r.stopPropagation(),this.removeApp(i))}>
              ✕
            </button>
          </li>`)}
      </ol>
      ${this.picking?l`<p class="hint">What do you want to add?</p>
            <div class="types">
              ${Object.entries(this.meta.types).map(([s,i])=>l`<button class="type" @click=${()=>this.addApp(s)}>
                  <span class="swatch" style="background:${O(i.colour)}"><ha-icon .icon=${i.icon}></ha-icon></span>
                  ${this.typeName(s)}
                </button>`)}
            </div>
            <button class="secondary" @click=${()=>this.picking=!1}>Cancel</button>`:l`<button class="secondary" ?disabled=${e} @click=${()=>this.picking=!0}>+ Add entity</button>`}
    </div>`}typeName(e){return this.t(`selector.app_type.options.${e}`,e)}renderEditor(){let e=this.apps[this.selected],s=this.errors[String(this.selected)]||{},i=n=>s[n]?l`<span class="error">${this.error(s[n])}</span>`:c,r=e.entity&&!e.type;return l`<div class="card">
      <h2>${e.type?this.typeName(e.type):"New entity"}</h2>
      <label>
        Entity
        <input
          list="entities"
          .value=${e.entity}
          placeholder="Search by name or ID"
          @change=${n=>this.chooseEntity(n.target.value.trim())}
        />
        ${this.entityList("entities",this.meta.types[e.type]?.domains||Object.keys(this.meta.domain_types))}
        ${r?l`<span class="error">${this.error("unsupported_entity")}</span>`:i("entity")}
      </label>
      ${this.meta.types[e.type]?.holds?l`<p class="hint">Long-press the Dial's screen to lock or unlock. A tap only shows a hint.</p>`:c}
      <label>
        Label
        <input
          .value=${e.label}
          placeholder=${this.hass.states[e.entity]?.attributes.friendly_name||""}
          @input=${n=>this.updateApp({label:n.target.value})}
        />
      </label>
      <div class="row">
        <label class="grow">
          Icon
          <span class="with-preview">
            <ha-icon .icon=${e.icon}></ha-icon>
            <input
              .value=${e.icon}
              @change=${n=>this.updateApp({icon:n.target.value.trim(),styled:!0})}
            />
          </span>
          ${i("icon")}
        </label>
        <label>
          Colour
          <input
            type="color"
            .value=${e.colour}
            @input=${n=>this.updateApp({colour:n.target.value,styled:!0})}
          />
        </label>
      </div>
      ${e.type==="media"?this.renderPlaylists(e):c}
    </div>`}renderPlaylists(e){return this.playlists===null?l`<p class="hint">Loading playlists…</p>`:this.playlists?.length?l`<fieldset>
      <legend>Playlists</legend>
      <div class="playlists">
        ${this.playlists.map(s=>l`<label class="check">
            <input
              type="checkbox"
              .checked=${e.playlists.includes(s.uri)}
              @change=${i=>this.updateApp({playlists:i.target.checked?[...e.playlists,s.uri]:e.playlists.filter(r=>r!==s.uri)})}
            />
            ${s.name}
          </label>`)}
      </div>
    </fieldset>`:l`<p class="hint">Music Assistant playlists appear here when it is set up.</p>`}renderVoice(){let e=this.voice,s=this.errors.voice||{};return l`<div class="card">
      <h2>Voice screen</h2>
      <label class="check">
        <input
          type="checkbox"
          .checked=${e.enabled}
          @change=${i=>this.updateVoice({enabled:i.target.checked})}
        />
        Show an animation while the satellite listens, thinks and speaks
      </label>
      ${e.enabled?l`
            <label>
              Assist satellite
              <input
                list="satellites"
                .value=${e.satellite}
                placeholder="assist_satellite.…"
                @change=${i=>this.updateVoice({satellite:i.target.value.trim()})}
              />
              ${this.entityList("satellites",["assist_satellite"])}
            </label>
            <div class="row">
              <label class="grow">
                Frames: ${e.frames}
                <input
                  type="range"
                  min="4"
                  max=${this.meta.max_frames}
                  .value=${String(e.frames)}
                  @input=${i=>this.updateVoice({frames:Number(i.target.value)})}
                />
              </label>
              <label>
                Text colour
                <input
                  type="color"
                  .value=${e.colour}
                  @input=${i=>this.updateVoice({colour:i.target.value})}
                />
              </label>
            </div>
            <label>
              Animation (GIF)
              <input
                type="file"
                accept=".gif,image/gif"
                @change=${i=>{let r=i.target.files?.[0];r&&this.uploadGif(r)}}
              />
              <span class="hint">
                ${e.animationName?`Will use ${e.animationName}`:e.customAnimation&&!e.reset?"Using your uploaded animation":"Using the default animation"}
              </span>
              ${s.animation?l`<span class="error">${this.error(s.animation)}</span>`:c}
            </label>
            ${e.customAnimation||e.animation?l`<label class="check">
                  <input
                    type="checkbox"
                    .checked=${e.reset}
                    @change=${i=>this.updateVoice({reset:i.target.checked,animation:void 0,animationName:void 0})}
                  />
                  Use the default animation instead
                </label>`:c}
          `:c}
    </div>`}};U.properties={hass:{attribute:!1},narrow:{type:Boolean},dials:{state:!0},meta:{state:!0},current:{state:!0},apps:{state:!0},voice:{state:!0},selected:{state:!0},errors:{state:!0},dirty:{state:!0},saving:{state:!0},message:{state:!0},playlists:{state:!0},creating:{state:!0},picking:{state:!0},createForm:{state:!0}},U.styles=k`
    :host {
      display: block;
      min-height: 100vh;
      background: var(--primary-background-color);
      color: var(--primary-text-color);
      font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif);
    }
    .toolbar {
      display: flex;
      align-items: center;
      height: var(--header-height, 56px);
      padding: 0 12px;
      background: var(--app-header-background-color, var(--primary-color));
      color: var(--app-header-text-color, #fff);
    }
    h1 {
      font-size: 20px;
      font-weight: 400;
      margin: 0 0 0 12px;
    }
    h2 {
      font-size: 16px;
      font-weight: 500;
      margin: 0 0 12px;
    }
    .tabs {
      display: flex;
      gap: 8px;
      padding: 12px 16px 0;
      flex-wrap: wrap;
    }
    .tab {
      border: 1px solid var(--divider-color);
      background: var(--card-background-color);
      color: var(--primary-text-color);
      border-radius: 18px;
      padding: 6px 14px;
      cursor: pointer;
      font: inherit;
    }
    .tab.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .layout {
      display: flex;
      flex-wrap: wrap;
      gap: 24px;
      padding: 16px 16px 96px;
      align-items: flex-start;
    }
    .preview {
      flex: 0 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 24px;
      position: sticky;
      top: 16px;
      max-width: 100%;
      box-sizing: border-box;
    }
    .preview .hint {
      text-align: center;
      max-width: 320px;
    }
    @media (max-width: 870px) {
      .preview {
        position: static;
        width: 100%;
        padding: 16px 0;
      }
    }
    .side {
      flex: 1 1 360px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      max-width: 640px;
    }
    .card {
      background: var(--card-background-color);
      border-radius: var(--ha-card-border-radius, 12px);
      border: 1px solid var(--divider-color);
      padding: 16px;
    }
    .card.narrow {
      max-width: 480px;
      margin: 16px;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: 12px;
      font-size: 14px;
      color: var(--secondary-text-color);
    }
    label.check {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      color: var(--primary-text-color);
    }
    input:not([type="checkbox"]):not([type="color"]):not([type="range"]):not([type="file"]) {
      font: inherit;
      color: var(--primary-text-color);
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      padding: 8px 10px;
    }
    input[type="color"] {
      width: 56px;
      height: 38px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: none;
      padding: 2px;
    }
    .row {
      display: flex;
      gap: 12px;
      align-items: flex-end;
    }
    .grow {
      flex: 1;
    }
    .with-preview {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .with-preview input {
      flex: 1;
    }
    .list {
      list-style: none;
      margin: 0 0 12px;
      padding: 0;
    }
    .list li {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 8px;
      border-radius: 8px;
      cursor: pointer;
    }
    .list li.selected {
      background: var(--secondary-background-color);
    }
    .handle {
      cursor: grab;
      color: var(--secondary-text-color);
    }
    .swatch {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      --mdc-icon-size: 20px;
    }
    .name {
      flex: 1;
    }
    .types {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }
    .type {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
      text-align: left;
    }
    .type:hover {
      border-color: var(--primary-color);
    }
    .badge {
      color: var(--error-color);
      font-weight: 700;
    }
    button {
      font: inherit;
      cursor: pointer;
    }
    button.primary,
    button.secondary {
      border-radius: 18px;
      padding: 8px 16px;
      border: 1px solid var(--primary-color);
    }
    button.primary {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    button.secondary {
      background: none;
      color: var(--primary-color);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    .icon-btn {
      background: none;
      border: none;
      color: var(--secondary-text-color);
    }
    fieldset {
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      padding: 8px 12px;
    }
    legend {
      font-size: 14px;
      color: var(--secondary-text-color);
    }
    .playlists {
      max-height: 220px;
      overflow: auto;
    }
    .playlists label {
      margin-bottom: 4px;
    }
    .hint {
      font-size: 13px;
      color: var(--secondary-text-color);
    }
    .error {
      color: var(--error-color);
      font-size: 13px;
    }
    .ok {
      color: var(--success-color, #43a047);
    }
    .savebar {
      position: fixed;
      bottom: 0;
      left: var(--mdc-drawer-width, 0);
      right: 0;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 16px;
      padding: 12px 24px;
      background: var(--card-background-color);
      border-top: 1px solid var(--divider-color);
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 12px;
    }
    details summary {
      cursor: pointer;
      margin-bottom: 8px;
    }
    .loading {
      padding: 32px;
    }
  `;customElements.define("dial-builder-panel",U);
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/lit-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
