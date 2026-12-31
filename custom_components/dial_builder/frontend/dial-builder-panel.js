var z=globalThis,j=z.ShadowRoot&&(z.ShadyCSS===void 0||z.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,B=Symbol(),st=new WeakMap,S=class{constructor(e,t,i){if(this._$cssResult$=!0,i!==B)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(j&&e===void 0){let i=t!==void 0&&t.length===1;i&&(e=st.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&st.set(t,e))}return e}toString(){return this.cssText}},rt=a=>new S(typeof a=="string"?a:a+"",void 0,B),f=(a,...e)=>{let t=a.length===1?a[0]:e.reduce((i,s,r)=>i+(n=>{if(n._$cssResult$===!0)return n.cssText;if(typeof n=="number")return n;throw Error("Value passed to 'css' function must be a 'css' function result: "+n+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+a[r+1],a[0]);return new S(t,a,B)},at=(a,e)=>{if(j)a.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let i=document.createElement("style"),s=z.litNonce;s!==void 0&&i.setAttribute("nonce",s),i.textContent=t.cssText,a.appendChild(i)}},W=j?a=>a:a=>a instanceof CSSStyleSheet?(e=>{let t="";for(let i of e.cssRules)t+=i.cssText;return rt(t)})(a):a;var{is:wt,defineProperty:Et,getOwnPropertyDescriptor:At,getOwnPropertyNames:kt,getOwnPropertySymbols:St,getPrototypeOf:Ct}=Object,V=globalThis,nt=V.trustedTypes,Dt=nt?nt.emptyScript:"",Ht=V.reactiveElementPolyfillSupport,C=(a,e)=>a,F={toAttribute(a,e){switch(e){case Boolean:a=a?Dt:null;break;case Object:case Array:a=a==null?a:JSON.stringify(a)}return a},fromAttribute(a,e){let t=a;switch(e){case Boolean:t=a!==null;break;case Number:t=a===null?null:Number(a);break;case Object:case Array:try{t=JSON.parse(a)}catch{t=null}}return t}},lt=(a,e)=>!wt(a,e),ot={attribute:!0,type:String,converter:F,reflect:!1,useDefault:!1,hasChanged:lt};Symbol.metadata??=Symbol("metadata"),V.litPropertyMetadata??=new WeakMap;var v=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ot){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let i=Symbol(),s=this.getPropertyDescriptor(e,i,t);s!==void 0&&Et(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){let{get:s,set:r}=At(this.prototype,e)??{get(){return this[t]},set(n){this[t]=n}};return{get:s,set(n){let d=s?.call(this);r?.call(this,n),this.requestUpdate(e,d,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??ot}static _$Ei(){if(this.hasOwnProperty(C("elementProperties")))return;let e=Ct(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(C("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(C("properties"))){let t=this.properties,i=[...kt(t),...St(t)];for(let s of i)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[i,s]of t)this.elementProperties.set(i,s)}this._$Eh=new Map;for(let[t,i]of this.elementProperties){let s=this._$Eu(t,i);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let i=new Set(e.flat(1/0).reverse());for(let s of i)t.unshift(W(s))}else e!==void 0&&t.push(W(e));return t}static _$Eu(e,t){let i=t.attribute;return i===!1?void 0:typeof i=="string"?i:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return at(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){let i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(s!==void 0&&i.reflect===!0){let r=(i.converter?.toAttribute!==void 0?i.converter:F).toAttribute(t,i.type);this._$Em=e,r==null?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){let i=this.constructor,s=i._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let r=i.getPropertyOptions(s),n=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:F;this._$Em=s;let d=n.fromAttribute(t,r.type);this[s]=d??this._$Ej?.get(s)??d,this._$Em=null}}requestUpdate(e,t,i,s=!1,r){if(e!==void 0){let n=this.constructor;if(s===!1&&(r=this[e]),i??=n.getPropertyOptions(e),!((i.hasChanged??lt)(r,t)||i.useDefault&&i.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(n._$Eu(e,i))))return;this.C(e,t,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:r},n){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,n??t??this[e]),r!==!0||n!==void 0)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,r]of this._$Ep)this[s]=r;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[s,r]of i){let{wrapped:n}=r,d=this[s];n!==!0||this._$AL.has(s)||d===void 0||this.C(s,void 0,r,d)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(i=>i.hostUpdate?.()),this.update(t)):this._$EM()}catch(i){throw e=!1,this._$EM(),i}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};v.elementStyles=[],v.shadowRootOptions={mode:"open"},v[C("elementProperties")]=new Map,v[C("finalized")]=new Map,Ht?.({ReactiveElement:v}),(V.reactiveElementVersions??=[]).push("2.1.2");var Q=globalThis,ct=a=>a,q=Q.trustedTypes,dt=q?q.createPolicy("lit-html",{createHTML:a=>a}):void 0,ft="$lit$",b=`lit$${Math.random().toFixed(9).slice(2)}$`,vt="?"+b,Pt=`<${vt}>`,_=document,H=()=>_.createComment(""),P=a=>a===null||typeof a!="object"&&typeof a!="function",tt=Array.isArray,Tt=a=>tt(a)||typeof a?.[Symbol.iterator]=="function",K=`[ 	
\f\r]`,D=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,pt=/-->/g,ht=/>/g,$=RegExp(`>|${K}(?:([^\\s"'>=/]+)(${K}*=${K}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ut=/'/g,gt=/"/g,yt=/^(?:script|style|textarea|title)$/i,et=a=>(e,...t)=>({_$litType$:a,strings:e,values:t}),o=et(1),Yt=et(2),Jt=et(3),w=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),mt=new WeakMap,x=_.createTreeWalker(_,129);function bt(a,e){if(!tt(a)||!a.hasOwnProperty("raw"))throw Error("invalid template strings array");return dt!==void 0?dt.createHTML(e):e}var Mt=(a,e)=>{let t=a.length-1,i=[],s,r=e===2?"<svg>":e===3?"<math>":"",n=D;for(let d=0;d<t;d++){let c=a[d],p,u,h=-1,m=0;for(;m<c.length&&(n.lastIndex=m,u=n.exec(c),u!==null);)m=n.lastIndex,n===D?u[1]==="!--"?n=pt:u[1]!==void 0?n=ht:u[2]!==void 0?(yt.test(u[2])&&(s=RegExp("</"+u[2],"g")),n=$):u[3]!==void 0&&(n=$):n===$?u[0]===">"?(n=s??D,h=-1):u[1]===void 0?h=-2:(h=n.lastIndex-u[2].length,p=u[1],n=u[3]===void 0?$:u[3]==='"'?gt:ut):n===gt||n===ut?n=$:n===pt||n===ht?n=D:(n=$,s=void 0);let y=n===$&&a[d+1].startsWith("/>")?" ":"";r+=n===D?c+Pt:h>=0?(i.push(p),c.slice(0,h)+ft+c.slice(h)+b+y):c+b+(h===-2?d:y)}return[bt(a,r+(a[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),i]},T=class a{constructor({strings:e,_$litType$:t},i){let s;this.parts=[];let r=0,n=0,d=e.length-1,c=this.parts,[p,u]=Mt(e,t);if(this.el=a.createElement(p,i),x.currentNode=this.el.content,t===2||t===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(s=x.nextNode())!==null&&c.length<d;){if(s.nodeType===1){if(s.hasAttributes())for(let h of s.getAttributeNames())if(h.endsWith(ft)){let m=u[n++],y=s.getAttribute(h).split(b),R=/([.?@])?(.*)/.exec(m);c.push({type:1,index:r,name:R[2],strings:y,ctor:R[1]==="."?X:R[1]==="?"?Y:R[1]==="@"?J:k}),s.removeAttribute(h)}else h.startsWith(b)&&(c.push({type:6,index:r}),s.removeAttribute(h));if(yt.test(s.tagName)){let h=s.textContent.split(b),m=h.length-1;if(m>0){s.textContent=q?q.emptyScript:"";for(let y=0;y<m;y++)s.append(h[y],H()),x.nextNode(),c.push({type:2,index:++r});s.append(h[m],H())}}}else if(s.nodeType===8)if(s.data===vt)c.push({type:2,index:r});else{let h=-1;for(;(h=s.data.indexOf(b,h+1))!==-1;)c.push({type:7,index:r}),h+=b.length-1}r++}}static createElement(e,t){let i=_.createElement("template");return i.innerHTML=e,i}};function A(a,e,t=a,i){if(e===w)return e;let s=i!==void 0?t._$Co?.[i]:t._$Cl,r=P(e)?void 0:e._$litDirective$;return s?.constructor!==r&&(s?._$AO?.(!1),r===void 0?s=void 0:(s=new r(a),s._$AT(a,t,i)),i!==void 0?(t._$Co??=[])[i]=s:t._$Cl=s),s!==void 0&&(e=A(a,s._$AS(a,e.values),s,i)),e}var G=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??_).importNode(t,!0);x.currentNode=s;let r=x.nextNode(),n=0,d=0,c=i[0];for(;c!==void 0;){if(n===c.index){let p;c.type===2?p=new M(r,r.nextSibling,this,e):c.type===1?p=new c.ctor(r,c.name,c.strings,this,e):c.type===6&&(p=new Z(r,this,e)),this._$AV.push(p),c=i[++d]}n!==c?.index&&(r=x.nextNode(),n++)}return x.currentNode=_,s}p(e){let t=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}},M=class a{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=A(this,e,t),P(e)?e===l||e==null||e===""?(this._$AH!==l&&this._$AR(),this._$AH=l):e!==this._$AH&&e!==w&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Tt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==l&&P(this._$AH)?this._$AA.nextSibling.data=e:this.T(_.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:i}=e,s=typeof i=="number"?this._$AC(e):(i.el===void 0&&(i.el=T.createElement(bt(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{let r=new G(s,this),n=r.u(this.options);r.p(t),this.T(n),this._$AH=r}}_$AC(e){let t=mt.get(e.strings);return t===void 0&&mt.set(e.strings,t=new T(e)),t}k(e){tt(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,i,s=0;for(let r of e)s===t.length?t.push(i=new a(this.O(H()),this.O(H()),this,this.options)):i=t[s],i._$AI(r),s++;s<t.length&&(this._$AR(i&&i._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let i=ct(e).nextSibling;ct(e).remove(),e=i}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},k=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,r){this.type=1,this._$AH=l,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=l}_$AI(e,t=this,i,s){let r=this.strings,n=!1;if(r===void 0)e=A(this,e,t,0),n=!P(e)||e!==this._$AH&&e!==w,n&&(this._$AH=e);else{let d=e,c,p;for(e=r[0],c=0;c<r.length-1;c++)p=A(this,d[i+c],t,c),p===w&&(p=this._$AH[c]),n||=!P(p)||p!==this._$AH[c],p===l?e=l:e!==l&&(e+=(p??"")+r[c+1]),this._$AH[c]=p}n&&!s&&this.j(e)}j(e){e===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},X=class extends k{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===l?void 0:e}},Y=class extends k{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==l)}},J=class extends k{constructor(e,t,i,s,r){super(e,t,i,s,r),this.type=5}_$AI(e,t=this){if((e=A(this,e,t,0)??l)===w)return;let i=this._$AH,s=e===l&&i!==l||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,r=e!==l&&(i===l||s);s&&this.element.removeEventListener(this.name,this,i),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Z=class{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){A(this,e)}};var Lt=Q.litHtmlPolyfillSupport;Lt?.(T,M),(Q.litHtmlVersions??=[]).push("3.3.3");var $t=(a,e,t)=>{let i=t?.renderBefore??e,s=i._$litPart$;if(s===void 0){let r=t?.renderBefore??null;i._$litPart$=s=new M(e.insertBefore(H(),r),r,void 0,t??{})}return s._$AI(a),s};var it=globalThis,g=class extends v{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=$t(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return w}};g._$litElement$=!0,g.finalized=!0,it.litElementHydrateSupport?.({LitElement:g});var Nt=it.litElementPolyfillSupport;Nt?.({LitElement:g});(it.litElementVersions??=[]).push("4.2.2");var E=240,Ut=34,L=class extends g{constructor(){super(),this.apps=[],this.selected=0,this.scale=1.5}toDevice(e){let t=this.renderRoot.querySelector(".screen").getBoundingClientRect();return[(e.clientX-t.left)/this.scale-E/2,(e.clientY-t.top)/this.scale-E/2]}down(e,t){e.currentTarget.setPointerCapture(e.pointerId);let i=this.toDevice(e);this.drag={index:t,pointer:e.pointerId,start:i,at:i,moved:!1}}move(e){let t=this.drag;if(!t||e.pointerId!==t.pointer||!this.layout)return;let i=this.toDevice(e),s=t.moved||Math.hypot(i[0]-t.start[0],i[1]-t.start[1])>6,r=t.index;if(s){let n=this.layout.points.map(([c,p])=>Math.hypot(i[0]-c,i[1]-p)),d=n.indexOf(Math.min(...n));d!==r&&(this.dispatchEvent(new CustomEvent("reorder",{detail:{from:r,to:d}})),r=d)}this.drag={...t,index:r,at:i,moved:s}}up(e){let t=this.drag;!t||e.pointerId!==t.pointer||(this.drag=void 0,t.moved||this.dispatchEvent(new CustomEvent("select",{detail:t.index})))}render(){let e=this.scale,t=this.layout,i=this.apps[this.selected]?.label||"";return o`
      <div class="screen" style="width:${E*e}px;height:${E*e}px">
        ${t?this.apps.map((s,r)=>{let n=this.drag?.moved&&this.drag.index===r,[d,c]=n?this.drag.at:t.points[r],p=t.size*e;return o`<div
                class="icon ${r===this.selected?"on":""} ${n?"dragging":""}"
                style="width:${p}px;height:${p}px;left:${(E/2+d)*e-p/2}px;top:${(E/2+c)*e-p/2}px;background:${s.colour};border-width:${r===this.selected?4*e:0}px;--mdc-icon-size:${Ut*e}px"
                @pointerdown=${u=>this.down(u,r)}
                @pointermove=${this.move}
                @pointerup=${this.up}
                @pointercancel=${this.up}
                title=${s.label||s.entity}
              >
                <ha-icon .icon=${s.icon}></ha-icon>
              </div>`}):l}
        <div class="label" style="top:${(E/2+(t?.label_y??28))*e}px;font-size:${22*e}px">
          ${this.namesInCapitals?i.toUpperCase():i}
        </div>
        ${this.apps.length?l:o`<div class="empty">Add an entity to start</div>`}
      </div>
    `}};L.properties={apps:{attribute:!1},layout:{attribute:!1},selected:{type:Number},scale:{type:Number},drag:{state:!0}},L.styles=f`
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
  `;customElements.define("dial-ring",L);var It=50,N=class extends g{constructor(){super(),this.domains=[],this.value="",this.placeholder="Search by name or ID",this.query="",this.open=!1,this.active=0}name(e){return e.attributes.friendly_name||e.entity_id}results(){let e=this.query.toLowerCase().split(/\s+/).filter(Boolean);return Object.values(this.hass.states).filter(t=>this.domains.includes(t.entity_id.split(".")[0])).filter(t=>!this.integration||this.hass.entities[t.entity_id]?.platform===this.integration&&t.state!=="unavailable").filter(t=>{let i=`${t.entity_id} ${this.name(t)}`.toLowerCase();return e.every(s=>i.includes(s))}).sort((t,i)=>this.name(t).localeCompare(this.name(i))).slice(0,It)}pick(e){this.open=!1,this.query="",this.dispatchEvent(new CustomEvent("value-changed",{detail:e.entity_id}))}keydown(e,t){if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault(),this.open=!0;let i=e.key==="ArrowDown"?1:-1;this.active=Math.max(0,Math.min(t.length-1,this.active+i)),this.renderRoot.querySelector(`[data-index="${this.active}"]`)?.scrollIntoView({block:"nearest"})}else e.key==="Enter"&&this.open&&t[this.active]?(e.preventDefault(),this.pick(t[this.active])):e.key==="Escape"&&(this.open=!1)}render(){let e=this.hass.states[this.value],t=this.open?this.results():[];return o`
      <input
        .value=${this.open?this.query:e?`${this.name(e)} (${this.value})`:this.value}
        placeholder=${this.placeholder}
        @focus=${()=>(this.open=!0,this.query="",this.active=0)}
        @blur=${()=>this.open=!1}
        @input=${i=>(this.query=i.target.value,this.active=0,this.open=!0)}
        @keydown=${i=>this.keydown(i,t)}
      />
      ${this.open?o`<ul class="results">
            ${t.length?t.map((i,s)=>o`<li
                    data-index=${s}
                    class=${s===this.active?"active":""}
                    @mousedown=${r=>(r.preventDefault(),this.pick(i))}
                    @mouseenter=${()=>this.active=s}
                  >
                    <span class="name">${this.name(i)}</span>
                    <span class="id">${i.entity_id}</span>
                  </li>`):o`<li class="none">
                  ${this.integration==="music_assistant"?"No Music Assistant players found. Playlists need Music Assistant.":"No matching entities"}
                </li>`}
          </ul>`:l}
    `}};N.properties={hass:{attribute:!1},domains:{attribute:!1},integration:{type:String},value:{type:String},placeholder:{type:String},query:{state:!0},open:{state:!0},active:{state:!0}},N.styles=f`
    :host {
      display: block;
      position: relative;
    }
    input {
      box-sizing: border-box;
      width: 100%;
      font: inherit;
      color: var(--primary-text-color);
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      padding: 8px 10px;
    }
    input:focus {
      outline: none;
      border-color: var(--primary-color);
    }
    .results {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      z-index: 10;
      max-height: 320px;
      overflow-y: auto;
      margin: 0;
      padding: 4px;
      list-style: none;
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }
    li {
      display: flex;
      flex-direction: column;
      padding: 6px 10px;
      border-radius: 6px;
      cursor: pointer;
    }
    li.active {
      background: var(--secondary-background-color);
    }
    .name {
      color: var(--primary-text-color);
      font-weight: 500;
    }
    .id {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .none {
      color: var(--secondary-text-color);
      cursor: default;
    }
  `;customElements.define("dial-entity-picker",N);var Ot=96,Rt=["lightbulb","ceiling-light","lamp","floor-lamp","led-strip-variant","thermometer","radiator","fire","snowflake","fan","air-humidifier","water-boiler","blinds","curtains","garage","door","lock","power-plug","toggle-switch","television","speaker","playlist-music","music","sofa","bed","silverware","coffee","robot-vacuum","washing-machine","shower","weather-sunny","weather-night","gauge","valve"],xt,U=class extends g{constructor(){super(),this.value="",this.query="",this.open=!1,this.icons=[]}async load(){xt??=this.hass.callWS({type:"dial_builder/icons"}).then(e=>e.icons),this.icons=await xt}results(){let e=this.query.toLowerCase().replace(/^mdi:/,"").split(/[\s-]+/).filter(Boolean);if(!e.length)return Rt;let t=this.icons.filter(s=>e.every(r=>s.includes(r))),i=e[0];return t.sort((s,r)=>+!s.startsWith(i)-+!r.startsWith(i)||s.length-r.length),t.slice(0,Ot)}pick(e){this.open=!1,this.query="",this.dispatchEvent(new CustomEvent("value-changed",{detail:`mdi:${e}`}))}opened(){this.open=!0,this.query="",this.load()}keydown(e,t){e.key==="Enter"&&t.length?(e.preventDefault(),this.pick(t[0])):e.key==="Escape"&&(this.open=!1)}render(){let e=this.open?this.results():[];return o`
      <div class="box">
        <ha-icon .icon=${this.value}></ha-icon>
        <input
          .value=${this.open?this.query:this.value}
          placeholder="Search icons, e.g. lamp"
          @focus=${this.opened}
          @blur=${()=>this.open=!1}
          @input=${t=>this.query=t.target.value}
          @keydown=${t=>this.keydown(t,e)}
        />
      </div>
      ${this.open?o`<div class="grid">
            ${e.length?e.map(t=>o`<button
                    title=${t}
                    class=${`mdi:${t}`===this.value?"current":""}
                    @mousedown=${i=>(i.preventDefault(),this.pick(t))}
                  >
                    <ha-icon .icon=${`mdi:${t}`}></ha-icon>
                  </button>`):o`<p class="none">No matching icons</p>`}
          </div>`:l}
    `}};U.properties={hass:{attribute:!1},value:{type:String},query:{state:!0},open:{state:!0},icons:{state:!0}},U.styles=f`
    :host {
      display: block;
      position: relative;
    }
    .box {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    input {
      flex: 1;
      box-sizing: border-box;
      font: inherit;
      color: var(--primary-text-color);
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      padding: 8px 10px;
    }
    input:focus {
      outline: none;
      border-color: var(--primary-color);
    }
    .grid {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      z-index: 10;
      max-height: 280px;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
      gap: 4px;
      padding: 8px;
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }
    .grid button {
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid transparent;
      border-radius: 8px;
      background: none;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .grid button:hover {
      background: var(--secondary-background-color);
    }
    .grid button.current {
      border-color: var(--primary-color);
    }
    .none {
      grid-column: 1 / -1;
      margin: 4px;
      color: var(--secondary-text-color);
    }
  `;customElements.define("dial-icon-picker",U);var _t="dial_builder",zt={no_dashboard:"ESPHome Builder isn't linked to Home Assistant, so install from ESPHome Builder instead.",already_installing:"This Dial is already being installed.",not_in_dashboard:"ESPHome Builder doesn't list this Dial. Check that Dial Builder writes to ESPHome Builder's folder.",compile_failed:"Compiling failed. The log below shows why.",upload_failed:"The Dial didn't take the update. Check it's on and connected to Wi-Fi. A new Dial needs its first install over USB from ESPHome Builder."},jt=400,Vt=[[0,"Never"],[5,"5 seconds"],[10,"10 seconds"],[20,"20 seconds"],[30,"30 seconds"],[60,"1 minute"],[120,"2 minutes"],[300,"5 minutes"]],qt=[[0,"Never"],[15,"15 seconds"],[30,"30 seconds"],[60,"1 minute"],[120,"2 minutes"],[300,"5 minutes"],[600,"10 minutes"]],O=a=>"#"+a.replace(/^0x/i,"").toLowerCase();function Bt(a){return{styled:!0,key:a.key,type:a.type,entity:a.entity,label:a.label,icon:a.icon,colour:O(a.colour),playlists:(a.playlists||[]).map(e=>e.uri)}}function Wt(a,e){return{enabled:!!a,satellite:a?.satellite||"",colour:O(a?.colour||e.voice_colour),frames:a?.frames||24,customAnimation:!!a?.animation&&a.gif!=="default",reset:!1}}var I=class extends g{constructor(){super();this.loaded=!1;this.dials=[],this.apps=[],this.selected=0,this.errors={},this.dirty=!1,this.saving=!1,this.message="",this.creating=!1,this.picking=!1,this.createForm={}}updated(){let t=this.renderRoot.querySelector(".log");t&&(t.scrollTop=t.scrollHeight),this.hass&&!this.loaded&&(this.loaded=!0,Promise.all(["config_subentries","selector"].map(i=>this.hass.loadBackendTranslation(i,_t))).then(()=>this.requestUpdate()),this.load())}t(t,i){return this.hass.localize(`component.${_t}.${t}`)||i}async load(t){let{dials:i,meta:s}=await this.hass.callWS({type:"dial_builder/list"});this.dials=i,this.meta=s;let r=i.find(n=>n.dial_id===(t||this.current))||i[0];r?this.open(r):this.creating=!0}open(t){this.current=t.dial_id,this.apps=t.apps.map(Bt),this.voice=Wt(t.voice,this.meta),this.screen={...t.screen},this.voice.customAnimation&&this.loadStoredAnimation(t),this.selected=0,this.errors={},this.dirty=!1,this.message="",t.apps.some(i=>i.type==="media")&&this.loadPlaylists()}async loadStoredAnimation(t){let{path:i}=await this.hass.callWS({type:"auth/sign_path",path:`/api/dial_builder/animation/${t.dial_id}?v=${t.voice?.animation}`,expires:3600});this.current===t.dial_id&&this.voice&&(this.voice={...this.voice,storedUrl:i})}switchTo(t){t.dial_id!==this.current&&(this.dirty&&!confirm("Discard unsaved changes to this Dial?")||(this.creating=!1,this.open(t)))}async loadPlaylists(){this.playlists===void 0&&(this.playlists=null,this.playlists=(await this.hass.callWS({type:"dial_builder/playlists"})).playlists)}change(){this.dirty=!0,this.message=""}addApp(t){let i=this.meta.types[t];this.apps=[...this.apps,{type:t,entity:"",label:"",icon:i.icon,colour:O(i.colour),playlists:[]}],this.selected=this.apps.length-1,this.picking=!1,t==="media"&&this.loadPlaylists(),this.change()}chooseEntity(t){let i=this.apps[this.selected],s=this.meta.domain_types[t.split(".")[0]]||"",r={entity:t,type:s};if(s&&(!i.styled||s!==i.type)){let n=this.meta.types[s];r.icon=this.hass.states[t]?.attributes.icon||n.icon,r.colour=O(n.colour)}s==="media"&&this.loadPlaylists(),this.updateApp(r)}updateApp(t){this.apps=this.apps.map((i,s)=>s===this.selected?{...i,...t}:i),this.change()}removeApp(t){this.apps=this.apps.filter((i,s)=>s!==t),this.selected=Math.max(0,Math.min(this.selected,this.apps.length-1)),this.change()}moveApp(t,i){if(t===i||i<0||i>=this.apps.length)return;let s=[...this.apps];s.splice(i,0,s.splice(t,1)[0]),this.apps=s,this.selected===t?this.selected=i:t<this.selected&&i>=this.selected?this.selected-=1:t>this.selected&&i<=this.selected&&(this.selected+=1),this.change()}updateVoice(t){this.voice={...this.voice,...t},this.change()}async uploadGif(t){let i=new FormData;i.append("file",t);let s=await this.hass.fetchWithAuth("/api/file_upload",{method:"POST",body:i});if(!s.ok){this.errors={...this.errors,voice:{animation:"upload_failed"}};return}let{file_id:r}=await s.json();this.updateVoice({animation:r,animationName:t.name,previewUrl:URL.createObjectURL(t),reset:!1})}async save(){let t=this.voice;this.saving=!0;try{let i=await this.hass.callWS({type:"dial_builder/save",dial_id:this.current,apps:this.apps.map(({styled:r,...n})=>({...n,playlists:n.type==="media"?n.playlists:void 0})),voice:t.enabled?{satellite:t.satellite,colour:t.colour,frames:t.frames,animation:t.animation,reset_animation:t.reset}:null,screen:this.screen});if(i.errors){this.errors=i.errors;let r=Object.keys(i.errors).find(n=>/^\d+$/.test(n));return r!==void 0&&(this.selected=Number(r)),!1}let s=this.dials.find(r=>r.dial_id===this.current);return s.apps=i.apps,s.voice=i.voice??null,s.screen={...this.screen},this.open(s),this.message=this.meta.can_install?"Config written. Choose Install on Dial to put it on the Dial.":"Config written. Install it from ESPHome Builder.",!0}catch(i){return this.errors={base:i?.message||String(i)},!1}finally{this.saving=!1}}duplicate(){if(this.dirty&&!confirm("Discard unsaved changes to this Dial?"))return;let t=this.dials.find(i=>i.dial_id===this.current);this.createForm={friendly_name:`${t.title} copy`,copy_from:t.dial_id},this.errors={},this.creating=!0}async create(){let t=this.createForm,i=await this.hass.callWS({type:"dial_builder/create",friendly_name:t.friendly_name||"",...t.api_key?{api_key:t.api_key}:{},...t.copy_from?{copy_from:t.copy_from}:{board:t.board||"m5dial"}});if(i.errors){this.errors={create:i.errors};return}this.creating=!1,this.createForm={},this.errors={},await this.load(i.dial_id)}async startInstall(){if(this.install={stage:"saving",log:[]},this.dirty&&!await this.save()){this.install=void 0;return}this.message="",this.install={stage:"compiling",log:[]},this.unsubscribe=await this.hass.connection.subscribeMessage(t=>this.onInstallEvent(t),{type:"dial_builder/install",dial_id:this.current})}onInstallEvent(t){if(!this.install)return;let i={...this.install};t.line!==void 0&&(i.log=[...i.log,...t.line.split(/\r?\n|\r/)].slice(-jt)),t.stage&&(i.stage=t.stage),t.progress!==void 0&&(i.progress=t.progress),t.error&&(i.error=t.error),this.install=i,(t.stage==="done"||t.stage==="failed")&&this.stopListening()}stopListening(){this.unsubscribe?.(),this.unsubscribe=void 0}disconnectedCallback(){super.disconnectedCallback(),this.stopListening()}renderInstall(){let t=this.install,i=this.dials.find(n=>n.dial_id===this.current);if(!t||t.hidden||!i)return l;let s=t.stage!=="done"&&t.stage!=="failed",r={saving:"Saving the config\u2026",compiling:"Compiling the firmware. This can take a few minutes, longer the first time.",uploading:`Sending it to the Dial over Wi-Fi\u2026 ${t.progress??0}%`,done:"Installed. The Dial is restarting with the new config.",failed:zt[t.error??""]??`Install failed (${t.error}).`}[t.stage];return o`<div class="scrim">
      <div class="dialog install" role="dialog" aria-modal="true">
        <h2>Install on ${i.title}</h2>
        <p class=${t.stage==="failed"?"error":t.stage==="done"?"ok":""}>${r}</p>
        ${s?o`<div class="bar">
              <span
                class=${t.stage==="uploading"?"":"busy"}
                style=${t.stage==="uploading"?`width: ${t.progress??0}%`:""}
              ></span>
            </div>`:l}
        ${t.log.length?o`<details ?open=${t.stage==="failed"}>
              <summary>Log</summary>
              <pre class="log">${t.log.join(`
`)}</pre>
            </details>`:l}
        <div class="actions">
          <button
            class="${s?"secondary":"primary"}"
            @click=${()=>this.install=s?{...t,hidden:!0}:void 0}
          >
            ${s?"Hide":"Close"}
          </button>
        </div>
        ${s?o`<p class="small">Hiding this doesn't stop the install.</p>`:l}
      </div>
    </div>`}async deleteDial(){this.deleting={...this.deleting,busy:!0},await this.hass.callWS({type:"dial_builder/delete",dial_id:this.current,delete_files:this.deleting.deleteFiles}),this.deleting=void 0,this.current=void 0,this.dirty=!1,await this.load()}renderDelete(){let t=this.dials.find(i=>i.dial_id===this.current);return!this.deleting||!t?l:o`<div class="scrim" @click=${()=>!this.deleting?.busy&&(this.deleting=void 0)}>
      <div class="dialog" role="alertdialog" aria-modal="true" @click=${i=>i.stopPropagation()}>
        <h2>Delete ${t.title}?</h2>
        <p>
          This removes the Dial from Dial Builder. The Dial itself keeps running its current firmware until you install
          something else on it.
        </p>
        <label class="check">
          <input
            type="checkbox"
            .checked=${this.deleting.deleteFiles}
            @change=${i=>this.deleting={...this.deleting,deleteFiles:i.target.checked}}
          />
          Also delete its ESPHome files (${t.name}.yaml and dial_builder/${t.name}/, including custom.yaml)
        </label>
        <div class="actions">
          <button class="secondary" ?disabled=${this.deleting.busy} @click=${()=>this.deleting=void 0}>
            Cancel
          </button>
          <button class="danger" ?disabled=${this.deleting.busy} @click=${this.deleteDial}>
            ${this.deleting.busy?"Deleting\u2026":"Delete"}
          </button>
        </div>
      </div>
    </div>`}error(t,i="config_subentries.dial"){return t==="required"?"Choose an entity.":t==="upload_failed"?"The upload failed.":this.t(`${i}.error.${t}`,t)}render(){return this.meta?o`
      <div class="toolbar">
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <h1>Dial Builder</h1>
      </div>
      <div class="tabs">
        ${this.dials.map(t=>o`<button
            class="tab ${!this.creating&&t.dial_id===this.current?"active":""}"
            @click=${()=>this.switchTo(t)}
          >
            ${t.title}
          </button>`)}
        <button class="tab add ${this.creating?"active":""}" @click=${()=>this.creating=!0}>
          + New Dial
        </button>
        ${!this.creating&&this.current?o`<button class="link duplicate" @click=${this.duplicate}>
                <ha-icon icon="mdi:content-copy"></ha-icon> Duplicate
              </button>
              <button class="link delete" @click=${()=>this.deleting={deleteFiles:!1,busy:!1}}>
                <ha-icon icon="mdi:delete-outline"></ha-icon> Delete Dial
              </button>`:l}
      </div>
      ${this.renderDelete()} ${this.renderInstall()}
      ${this.creating?this.renderCreate():this.renderDial()}
    `:o`<div class="loading">Loading…</div>`}renderCreate(){let t=this.createForm,i=this.errors.create||{},s=(r,n,d="")=>o`
      <label>
        ${n}
        <input
          .value=${t[r]||""}
          placeholder=${d}
          @input=${c=>this.createForm={...t,[r]:c.target.value}}
        />
        ${i[r]?o`<span class="error">${this.error(i[r])}</span>`:l}
      </label>
    `;return o`<div class="card narrow">
      <h2>New Dial</h2>
      ${s("friendly_name","Name","Kitchen Dial")}
      <p class="hint">${this.t("config_subentries.dial.step.user.data_description.friendly_name","")}</p>
      ${this.dials.length?o`<label>
            Start from
            <select
              .value=${t.copy_from||""}
              @change=${r=>this.createForm={...t,copy_from:r.target.value}}
            >
              <option value="">An empty Dial</option>
              ${this.dials.map(r=>o`<option value=${r.dial_id} ?selected=${r.dial_id===t.copy_from}>
                    A copy of ${r.title}
                  </option>`)}
            </select>
          </label>`:l}
      ${t.copy_from?l:o`<label>
            Hardware
            <select
              @change=${r=>this.createForm={...t,board:r.target.value}}
            >
              ${Object.entries(this.meta.boards).map(([r,n])=>o`<option value=${r} ?selected=${r===(t.board||"m5dial")}>${n}</option>`)}
            </select>
          </label>`}
      ${i.board?o`<p class="error">${this.error(i.board)}</p>`:l}
      <details>
        <summary>API key</summary>
        ${s("api_key","API key secret name","generated for you")}
        <p class="hint">${this.t("config_subentries.dial.step.user.data_description.api_key","")}</p>
      </details>
      ${i.base?o`<p class="error">${this.error(i.base)}</p>`:l}
      <div class="actions">
        ${this.dials.length?o`<button
              class="secondary"
              @click=${()=>{this.creating=!1,this.createForm={}}}
            >
              Cancel
            </button>`:l}
        <button class="primary" ?disabled=${!t.friendly_name} @click=${this.create}>Create</button>
      </div>
    </div>`}renderDial(){let t=this.apps.length?this.meta.layouts[String(this.apps.length)]:void 0,i=this.errors.base;return o`
      <div class="layout">
        <div class="preview">
          <dial-ring
            .apps=${this.apps}
            .layout=${t}
            .selected=${this.selected}
            .scale=${this.narrow?1.2:1.6}
            .namesInCapitals=${this.meta.names_in_capitals}
            @select=${s=>this.selected=s.detail}
            @reorder=${s=>this.moveApp(s.detail.from,s.detail.to)}
          ></dial-ring>
          <p class="hint">Drag icons around the ring to change the order. Click one to edit it.</p>
          <p class="hint">Hardware: ${this.meta.boards[this.dials.find(s=>s.dial_id===this.current)?.board??""]}</p>
        </div>
        <div class="side">
          ${this.renderList()} ${this.apps[this.selected]?this.renderEditor():l} ${this.renderVoice()}
          ${this.renderScreen()}
        </div>
      </div>
      <div class="savebar">
        ${i?o`<span class="error">${this.error(i)}</span>`:l}
        ${this.message?o`<span class="ok">${this.message}</span>`:l}
        <button
          class=${this.meta.can_install?"secondary":"primary"}
          ?disabled=${!this.dirty||this.saving}
          @click=${this.save}
        >
          ${this.saving?"Saving\u2026":"Save and write config"}
        </button>
        ${this.meta.can_install?this.install?.hidden?o`<button class="primary" @click=${()=>this.install={...this.install,hidden:!1}}>
                Installing… show progress
              </button>`:o`<button class="primary" ?disabled=${this.saving||!!this.install} @click=${this.startInstall}>
                ${this.dirty?"Save and install on Dial":"Install on Dial"}
              </button>`:l}
      </div>
    `}renderList(){let t=this.apps.length>=this.meta.max_apps;return o`<div class="card">
      <h2>Entities</h2>
      <ol class="list">
        ${this.apps.map((i,s)=>o`<li
            class=${s===this.selected?"selected":""}
            draggable="true"
            @dragstart=${r=>r.dataTransfer.setData("text/plain",String(s))}
            @dragover=${r=>r.preventDefault()}
            @drop=${r=>this.moveApp(Number(r.dataTransfer.getData("text/plain")),s)}
            @click=${()=>this.selected=s}
          >
            <span class="handle">⠿</span>
            <span class="swatch" style="background:${i.colour}"><ha-icon .icon=${i.icon}></ha-icon></span>
            <span class="name">${i.label||this.hass.states[i.entity]?.attributes.friendly_name||i.entity||"New entity"}</span>
            ${this.errors[String(s)]?o`<span class="badge">!</span>`:l}
            <button class="icon-btn" title="Remove" @click=${r=>(r.stopPropagation(),this.removeApp(s))}>
              ✕
            </button>
          </li>`)}
      </ol>
      ${this.picking?o`<p class="hint">What do you want to add?</p>
            <div class="types">
              ${Object.entries(this.meta.types).map(([i,s])=>o`<button class="type" @click=${()=>this.addApp(i)}>
                  <span class="swatch" style="background:${O(s.colour)}"><ha-icon .icon=${s.icon}></ha-icon></span>
                  ${this.typeName(i)}
                </button>`)}
            </div>
            <button class="secondary" @click=${()=>this.picking=!1}>Cancel</button>`:o`<button class="secondary" ?disabled=${t} @click=${()=>this.picking=!0}>+ Add entity</button>`}
    </div>`}typeName(t){return this.t(`selector.app_type.options.${t}`,t)}renderEditor(){let t=this.apps[this.selected],i=this.errors[String(this.selected)]||{},s=n=>i[n]?o`<span class="error">${this.error(i[n])}</span>`:l,r=t.entity&&!t.type;return o`<div class="card">
      <h2>${t.type?this.typeName(t.type):"New entity"}</h2>
      <label>
        Entity
        <dial-entity-picker
          .hass=${this.hass}
          .domains=${this.meta.types[t.type]?.domains||Object.keys(this.meta.domain_types)}
          .integration=${this.meta.types[t.type]?.integration}
          .value=${t.entity}
          @value-changed=${n=>this.chooseEntity(n.detail)}
        ></dial-entity-picker>
        ${r?o`<span class="error">${this.error("unsupported_entity")}</span>`:s("entity")}
      </label>
      ${this.meta.types[t.type]?.holds?o`<p class="hint">Long-press the Dial's screen to lock or unlock. A tap only shows a hint.</p>`:l}
      <label>
        Label
        <input
          .value=${t.label}
          placeholder=${this.hass.states[t.entity]?.attributes.friendly_name||""}
          @input=${n=>this.updateApp({label:n.target.value})}
        />
      </label>
      <div class="row">
        <label class="grow">
          Icon
          <dial-icon-picker
            .hass=${this.hass}
            .value=${t.icon}
            @value-changed=${n=>this.updateApp({icon:n.detail,styled:!0})}
          ></dial-icon-picker>
          ${s("icon")}
        </label>
        <label>
          Colour
          <input
            type="color"
            .value=${t.colour}
            @input=${n=>this.updateApp({colour:n.target.value,styled:!0})}
          />
        </label>
      </div>
      ${t.type==="media"?this.renderPlaylists(t):l}
    </div>`}renderPlaylists(t){return this.playlists===null?o`<p class="hint">Loading playlists…</p>`:this.playlists?.length?o`<fieldset>
      <legend>Playlists</legend>
      <div class="playlists">
        ${this.playlists.map(i=>o`<label class="check">
            <input
              type="checkbox"
              .checked=${t.playlists.includes(i.uri)}
              @change=${s=>this.updateApp({playlists:s.target.checked?[...t.playlists,i.uri]:t.playlists.filter(r=>r!==i.uri)})}
            />
            ${i.name}
          </label>`)}
      </div>
    </fieldset>`:o`<p class="hint">Music Assistant playlists appear here when it is set up.</p>`}updateScreen(t){let i={...this.screen,...t};i.idle_brightness=Math.min(i.idle_brightness,i.brightness),this.screen=i,this.change()}renderScreen(){let t=this.screen,i=(r,n,d,c)=>o`
      <label>
        ${r}: ${t[n]?`${t[n]}%`:"Off"}
        <input
          type="range"
          min=${d}
          max=${c}
          step="5"
          .value=${String(t[n])}
          @input=${p=>this.updateScreen({[n]:Number(p.target.value)})}
        />
      </label>
    `,s=(r,n,d)=>o`
      <label>
        ${r}
        <select @change=${c=>this.updateScreen({[n]:Number(c.target.value)})}>
          ${d.map(([c,p])=>o`<option value=${c} ?selected=${c===t[n]}>${p}</option>`)}
        </select>
      </label>
    `;return o`<div class="card">
      <h2>Screen</h2>
      ${i("Brightness","brightness",10,100)}
      ${this.apps.some(r=>r.type==="media")?o`${s("While music plays, show it again after","now_playing_after",Vt)}
            <p class="hint">How long the Dial waits after you last touch it before going back to the playing track.</p>`:l}
      ${s("When idle, dim after","idle_after",qt)}
      ${t.idle_after?o`${i("Idle brightness","idle_brightness",0,t.brightness)}
            <p class="hint">
              Turning the dial, pressing the button or touching the screen wakes it. That first touch only wakes the
              screen, so nothing gets pressed by accident.
            </p>`:l}
      <p class="hint">
        These settings are also entities on the Dial's device page in Home Assistant, with a Wake screen button, so
        automations can change them. After a restart the Dial goes back to the values set here.
      </p>
    </div>`}renderVoice(){let t=this.voice,i=this.errors.voice||{};return o`<div class="card">
      <h2>Voice screen</h2>
      <label class="check">
        <input
          type="checkbox"
          .checked=${t.enabled}
          @change=${s=>this.updateVoice({enabled:s.target.checked})}
        />
        Show an animation while the satellite listens, thinks and speaks
      </label>
      ${t.enabled?o`
            <label>
              Assist satellite
              <dial-entity-picker
                .hass=${this.hass}
                .domains=${["assist_satellite"]}
                .value=${t.satellite}
                @value-changed=${s=>this.updateVoice({satellite:s.detail})}
              ></dial-entity-picker>
            </label>
            <div class="row">
              <label class="grow">
                Frames: ${t.frames}
                <input
                  type="range"
                  min="4"
                  max=${this.meta.max_frames}
                  .value=${String(t.frames)}
                  @input=${s=>this.updateVoice({frames:Number(s.target.value)})}
                />
              </label>
              <label>
                Text colour
                <input
                  type="color"
                  .value=${t.colour}
                  @input=${s=>this.updateVoice({colour:s.target.value})}
                />
              </label>
            </div>
            <div class="animation">
              <div class="anim-preview">
                ${!t.reset&&(t.previewUrl||t.storedUrl)?o`<img src=${t.previewUrl||t.storedUrl} alt="Voice animation" />`:o`<ha-icon icon="mdi:animation-play-outline"></ha-icon>`}
              </div>
              <div class="animation-info">
                <span>
                  ${t.animationName&&!t.reset?o`${t.animationName} <span class="hint">(not saved yet)</span>`:t.customAnimation&&!t.reset?"Your uploaded animation":t.reset?o`Default animation <span class="hint">(not saved yet)</span>`:"Default animation (pulsing rings)"}
                </span>
                <div class="actions-row">
                  <label class="file-button">
                    ${t.customAnimation||t.animationName?"Replace animation":"Upload animation"}
                    <input
                      type="file"
                      accept=".gif,image/gif"
                      hidden
                      @change=${s=>{let r=s.target.files?.[0];r&&this.uploadGif(r)}}
                    />
                  </label>
                  ${(t.customAnimation||t.animationName)&&!t.reset?o`<button
                        class="secondary"
                        @click=${()=>this.updateVoice({reset:!0,animation:void 0,animationName:void 0,previewUrl:void 0})}
                      >
                        Use default
                      </button>`:l}
                </div>
                ${i.animation?o`<span class="error">${this.error(i.animation)}</span>`:l}
              </div>
            </div>
          `:l}
    </div>`}};I.properties={hass:{attribute:!1},narrow:{type:Boolean},dials:{state:!0},meta:{state:!0},current:{state:!0},apps:{state:!0},voice:{state:!0},selected:{state:!0},errors:{state:!0},dirty:{state:!0},saving:{state:!0},message:{state:!0},playlists:{state:!0},creating:{state:!0},picking:{state:!0},deleting:{state:!0},install:{state:!0},screen:{state:!0},createForm:{state:!0}},I.styles=f`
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
    .link {
      display: flex;
      align-items: center;
      gap: 4px;
      background: none;
      border: none;
      cursor: pointer;
      font: inherit;
      --mdc-icon-size: 20px;
    }
    .duplicate {
      margin-left: auto;
      color: var(--primary-color);
    }
    .delete {
      color: var(--error-color);
    }
    button.danger {
      border-radius: 18px;
      padding: 8px 16px;
      border: 1px solid var(--error-color);
      background: var(--error-color);
      color: #fff;
    }
    .scrim {
      position: fixed;
      inset: 0;
      z-index: 20;
      background: rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .dialog {
      max-width: 460px;
      background: var(--card-background-color);
      border-radius: 16px;
      padding: 24px;
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
    }
    .dialog h2 {
      font-size: 20px;
    }
    .dialog p {
      color: var(--secondary-text-color);
      line-height: 1.5;
    }
    .dialog.install {
      width: 560px;
      max-width: 100%;
      box-sizing: border-box;
    }
    .bar {
      height: 6px;
      border-radius: 3px;
      background: var(--divider-color);
      overflow: hidden;
      margin: 8px 0 16px;
    }
    .bar span {
      display: block;
      height: 100%;
      background: var(--primary-color);
      transition: width 0.3s;
    }
    .bar span.busy {
      width: 30%;
      animation: slide 1.4s ease-in-out infinite;
    }
    @keyframes slide {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: translateX(340%);
      }
    }
    .log {
      max-height: 240px;
      overflow: auto;
      font-size: 11px;
      line-height: 1.4;
      background: var(--primary-background-color);
      border-radius: 8px;
      padding: 8px;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .small {
      font-size: 12px;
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
    input:not([type="checkbox"]):not([type="color"]):not([type="range"]):not([type="file"]),
    select {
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
    .animation {
      display: flex;
      gap: 16px;
      align-items: center;
    }
    .anim-preview {
      flex: 0 0 auto;
      width: 96px;
      height: 96px;
      border-radius: 50%;
      background: #000;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      color: var(--secondary-text-color);
      --mdc-icon-size: 40px;
    }
    .anim-preview img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .animation-info {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .actions-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .file-button {
      display: inline-block;
      margin: 0;
      border-radius: 18px;
      padding: 8px 16px;
      border: 1px solid var(--primary-color);
      color: var(--primary-color);
      cursor: pointer;
      font-size: inherit;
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
  `;customElements.define("dial-builder-panel",I);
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
