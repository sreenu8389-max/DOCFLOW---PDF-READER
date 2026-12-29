(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))s(o);new MutationObserver(o=>{for(const u of o)if(u.type==="childList")for(const h of u.addedNodes)h.tagName==="LINK"&&h.rel==="modulepreload"&&s(h)}).observe(document,{childList:!0,subtree:!0});function t(o){const u={};return o.integrity&&(u.integrity=o.integrity),o.referrerPolicy&&(u.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?u.credentials="include":o.crossOrigin==="anonymous"?u.credentials="omit":u.credentials="same-origin",u}function s(o){if(o.ep)return;o.ep=!0;const u=t(o);fetch(o.href,u)}})();function My(i){return i&&i.__esModule&&Object.prototype.hasOwnProperty.call(i,"default")?i.default:i}var nd={exports:{}},Pa={},rd={exports:{}},Oe={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var qm;function yw(){if(qm)return Oe;qm=1;var i=Symbol.for("react.element"),e=Symbol.for("react.portal"),t=Symbol.for("react.fragment"),s=Symbol.for("react.strict_mode"),o=Symbol.for("react.profiler"),u=Symbol.for("react.provider"),h=Symbol.for("react.context"),m=Symbol.for("react.forward_ref"),g=Symbol.for("react.suspense"),_=Symbol.for("react.memo"),w=Symbol.for("react.lazy"),I=Symbol.iterator;function R(x){return x===null||typeof x!="object"?null:(x=I&&x[I]||x["@@iterator"],typeof x=="function"?x:null)}var z={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},G=Object.assign,Y={};function U(x,B,de){this.props=x,this.context=B,this.refs=Y,this.updater=de||z}U.prototype.isReactComponent={},U.prototype.setState=function(x,B){if(typeof x!="object"&&typeof x!="function"&&x!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,x,B,"setState")},U.prototype.forceUpdate=function(x){this.updater.enqueueForceUpdate(this,x,"forceUpdate")};function Ee(){}Ee.prototype=U.prototype;function he(x,B,de){this.props=x,this.context=B,this.refs=Y,this.updater=de||z}var X=he.prototype=new Ee;X.constructor=he,G(X,U.prototype),X.isPureReactComponent=!0;var me=Array.isArray,qe=Object.prototype.hasOwnProperty,pe={current:null},N={key:!0,ref:!0,__self:!0,__source:!0};function T(x,B,de){var Ae,Re={},Pe=null,Ne=null;if(B!=null)for(Ae in B.ref!==void 0&&(Ne=B.ref),B.key!==void 0&&(Pe=""+B.key),B)qe.call(B,Ae)&&!N.hasOwnProperty(Ae)&&(Re[Ae]=B[Ae]);var xe=arguments.length-2;if(xe===1)Re.children=de;else if(1<xe){for(var He=Array(xe),Ye=0;Ye<xe;Ye++)He[Ye]=arguments[Ye+2];Re.children=He}if(x&&x.defaultProps)for(Ae in xe=x.defaultProps,xe)Re[Ae]===void 0&&(Re[Ae]=xe[Ae]);return{$$typeof:i,type:x,key:Pe,ref:Ne,props:Re,_owner:pe.current}}function C(x,B){return{$$typeof:i,type:x.type,key:B,ref:x.ref,props:x.props,_owner:x._owner}}function k(x){return typeof x=="object"&&x!==null&&x.$$typeof===i}function O(x){var B={"=":"=0",":":"=2"};return"$"+x.replace(/[=:]/g,function(de){return B[de]})}var V=/\/+/g;function A(x,B){return typeof x=="object"&&x!==null&&x.key!=null?O(""+x.key):B.toString(36)}function be(x,B,de,Ae,Re){var Pe=typeof x;(Pe==="undefined"||Pe==="boolean")&&(x=null);var Ne=!1;if(x===null)Ne=!0;else switch(Pe){case"string":case"number":Ne=!0;break;case"object":switch(x.$$typeof){case i:case e:Ne=!0}}if(Ne)return Ne=x,Re=Re(Ne),x=Ae===""?"."+A(Ne,0):Ae,me(Re)?(de="",x!=null&&(de=x.replace(V,"$&/")+"/"),be(Re,B,de,"",function(Ye){return Ye})):Re!=null&&(k(Re)&&(Re=C(Re,de+(!Re.key||Ne&&Ne.key===Re.key?"":(""+Re.key).replace(V,"$&/")+"/")+x)),B.push(Re)),1;if(Ne=0,Ae=Ae===""?".":Ae+":",me(x))for(var xe=0;xe<x.length;xe++){Pe=x[xe];var He=Ae+A(Pe,xe);Ne+=be(Pe,B,de,He,Re)}else if(He=R(x),typeof He=="function")for(x=He.call(x),xe=0;!(Pe=x.next()).done;)Pe=Pe.value,He=Ae+A(Pe,xe++),Ne+=be(Pe,B,de,He,Re);else if(Pe==="object")throw B=String(x),Error("Objects are not valid as a React child (found: "+(B==="[object Object]"?"object with keys {"+Object.keys(x).join(", ")+"}":B)+"). If you meant to render a collection of children, use an array instead.");return Ne}function Ke(x,B,de){if(x==null)return x;var Ae=[],Re=0;return be(x,Ae,"","",function(Pe){return B.call(de,Pe,Re++)}),Ae}function it(x){if(x._status===-1){var B=x._result;B=B(),B.then(function(de){(x._status===0||x._status===-1)&&(x._status=1,x._result=de)},function(de){(x._status===0||x._status===-1)&&(x._status=2,x._result=de)}),x._status===-1&&(x._status=0,x._result=B)}if(x._status===1)return x._result.default;throw x._result}var Fe={current:null},ee={transition:null},fe={ReactCurrentDispatcher:Fe,ReactCurrentBatchConfig:ee,ReactCurrentOwner:pe};function ne(){throw Error("act(...) is not supported in production builds of React.")}return Oe.Children={map:Ke,forEach:function(x,B,de){Ke(x,function(){B.apply(this,arguments)},de)},count:function(x){var B=0;return Ke(x,function(){B++}),B},toArray:function(x){return Ke(x,function(B){return B})||[]},only:function(x){if(!k(x))throw Error("React.Children.only expected to receive a single React element child.");return x}},Oe.Component=U,Oe.Fragment=t,Oe.Profiler=o,Oe.PureComponent=he,Oe.StrictMode=s,Oe.Suspense=g,Oe.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=fe,Oe.act=ne,Oe.cloneElement=function(x,B,de){if(x==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+x+".");var Ae=G({},x.props),Re=x.key,Pe=x.ref,Ne=x._owner;if(B!=null){if(B.ref!==void 0&&(Pe=B.ref,Ne=pe.current),B.key!==void 0&&(Re=""+B.key),x.type&&x.type.defaultProps)var xe=x.type.defaultProps;for(He in B)qe.call(B,He)&&!N.hasOwnProperty(He)&&(Ae[He]=B[He]===void 0&&xe!==void 0?xe[He]:B[He])}var He=arguments.length-2;if(He===1)Ae.children=de;else if(1<He){xe=Array(He);for(var Ye=0;Ye<He;Ye++)xe[Ye]=arguments[Ye+2];Ae.children=xe}return{$$typeof:i,type:x.type,key:Re,ref:Pe,props:Ae,_owner:Ne}},Oe.createContext=function(x){return x={$$typeof:h,_currentValue:x,_currentValue2:x,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},x.Provider={$$typeof:u,_context:x},x.Consumer=x},Oe.createElement=T,Oe.createFactory=function(x){var B=T.bind(null,x);return B.type=x,B},Oe.createRef=function(){return{current:null}},Oe.forwardRef=function(x){return{$$typeof:m,render:x}},Oe.isValidElement=k,Oe.lazy=function(x){return{$$typeof:w,_payload:{_status:-1,_result:x},_init:it}},Oe.memo=function(x,B){return{$$typeof:_,type:x,compare:B===void 0?null:B}},Oe.startTransition=function(x){var B=ee.transition;ee.transition={};try{x()}finally{ee.transition=B}},Oe.unstable_act=ne,Oe.useCallback=function(x,B){return Fe.current.useCallback(x,B)},Oe.useContext=function(x){return Fe.current.useContext(x)},Oe.useDebugValue=function(){},Oe.useDeferredValue=function(x){return Fe.current.useDeferredValue(x)},Oe.useEffect=function(x,B){return Fe.current.useEffect(x,B)},Oe.useId=function(){return Fe.current.useId()},Oe.useImperativeHandle=function(x,B,de){return Fe.current.useImperativeHandle(x,B,de)},Oe.useInsertionEffect=function(x,B){return Fe.current.useInsertionEffect(x,B)},Oe.useLayoutEffect=function(x,B){return Fe.current.useLayoutEffect(x,B)},Oe.useMemo=function(x,B){return Fe.current.useMemo(x,B)},Oe.useReducer=function(x,B,de){return Fe.current.useReducer(x,B,de)},Oe.useRef=function(x){return Fe.current.useRef(x)},Oe.useState=function(x){return Fe.current.useState(x)},Oe.useSyncExternalStore=function(x,B,de){return Fe.current.useSyncExternalStore(x,B,de)},Oe.useTransition=function(){return Fe.current.useTransition()},Oe.version="18.3.1",Oe}var Gm;function Wd(){return Gm||(Gm=1,rd.exports=yw()),rd.exports}/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Km;function _w(){if(Km)return Pa;Km=1;var i=Wd(),e=Symbol.for("react.element"),t=Symbol.for("react.fragment"),s=Object.prototype.hasOwnProperty,o=i.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,u={key:!0,ref:!0,__self:!0,__source:!0};function h(m,g,_){var w,I={},R=null,z=null;_!==void 0&&(R=""+_),g.key!==void 0&&(R=""+g.key),g.ref!==void 0&&(z=g.ref);for(w in g)s.call(g,w)&&!u.hasOwnProperty(w)&&(I[w]=g[w]);if(m&&m.defaultProps)for(w in g=m.defaultProps,g)I[w]===void 0&&(I[w]=g[w]);return{$$typeof:e,type:m,key:R,ref:z,props:I,_owner:o.current}}return Pa.Fragment=t,Pa.jsx=h,Pa.jsxs=h,Pa}var Qm;function vw(){return Qm||(Qm=1,nd.exports=_w()),nd.exports}var te=vw(),Ce=Wd();const Ew=My(Ce);var wu={},id={exports:{}},dn={},sd={exports:{}},od={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Ym;function ww(){return Ym||(Ym=1,(function(i){function e(ee,fe){var ne=ee.length;ee.push(fe);e:for(;0<ne;){var x=ne-1>>>1,B=ee[x];if(0<o(B,fe))ee[x]=fe,ee[ne]=B,ne=x;else break e}}function t(ee){return ee.length===0?null:ee[0]}function s(ee){if(ee.length===0)return null;var fe=ee[0],ne=ee.pop();if(ne!==fe){ee[0]=ne;e:for(var x=0,B=ee.length,de=B>>>1;x<de;){var Ae=2*(x+1)-1,Re=ee[Ae],Pe=Ae+1,Ne=ee[Pe];if(0>o(Re,ne))Pe<B&&0>o(Ne,Re)?(ee[x]=Ne,ee[Pe]=ne,x=Pe):(ee[x]=Re,ee[Ae]=ne,x=Ae);else if(Pe<B&&0>o(Ne,ne))ee[x]=Ne,ee[Pe]=ne,x=Pe;else break e}}return fe}function o(ee,fe){var ne=ee.sortIndex-fe.sortIndex;return ne!==0?ne:ee.id-fe.id}if(typeof performance=="object"&&typeof performance.now=="function"){var u=performance;i.unstable_now=function(){return u.now()}}else{var h=Date,m=h.now();i.unstable_now=function(){return h.now()-m}}var g=[],_=[],w=1,I=null,R=3,z=!1,G=!1,Y=!1,U=typeof setTimeout=="function"?setTimeout:null,Ee=typeof clearTimeout=="function"?clearTimeout:null,he=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function X(ee){for(var fe=t(_);fe!==null;){if(fe.callback===null)s(_);else if(fe.startTime<=ee)s(_),fe.sortIndex=fe.expirationTime,e(g,fe);else break;fe=t(_)}}function me(ee){if(Y=!1,X(ee),!G)if(t(g)!==null)G=!0,it(qe);else{var fe=t(_);fe!==null&&Fe(me,fe.startTime-ee)}}function qe(ee,fe){G=!1,Y&&(Y=!1,Ee(T),T=-1),z=!0;var ne=R;try{for(X(fe),I=t(g);I!==null&&(!(I.expirationTime>fe)||ee&&!O());){var x=I.callback;if(typeof x=="function"){I.callback=null,R=I.priorityLevel;var B=x(I.expirationTime<=fe);fe=i.unstable_now(),typeof B=="function"?I.callback=B:I===t(g)&&s(g),X(fe)}else s(g);I=t(g)}if(I!==null)var de=!0;else{var Ae=t(_);Ae!==null&&Fe(me,Ae.startTime-fe),de=!1}return de}finally{I=null,R=ne,z=!1}}var pe=!1,N=null,T=-1,C=5,k=-1;function O(){return!(i.unstable_now()-k<C)}function V(){if(N!==null){var ee=i.unstable_now();k=ee;var fe=!0;try{fe=N(!0,ee)}finally{fe?A():(pe=!1,N=null)}}else pe=!1}var A;if(typeof he=="function")A=function(){he(V)};else if(typeof MessageChannel<"u"){var be=new MessageChannel,Ke=be.port2;be.port1.onmessage=V,A=function(){Ke.postMessage(null)}}else A=function(){U(V,0)};function it(ee){N=ee,pe||(pe=!0,A())}function Fe(ee,fe){T=U(function(){ee(i.unstable_now())},fe)}i.unstable_IdlePriority=5,i.unstable_ImmediatePriority=1,i.unstable_LowPriority=4,i.unstable_NormalPriority=3,i.unstable_Profiling=null,i.unstable_UserBlockingPriority=2,i.unstable_cancelCallback=function(ee){ee.callback=null},i.unstable_continueExecution=function(){G||z||(G=!0,it(qe))},i.unstable_forceFrameRate=function(ee){0>ee||125<ee?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):C=0<ee?Math.floor(1e3/ee):5},i.unstable_getCurrentPriorityLevel=function(){return R},i.unstable_getFirstCallbackNode=function(){return t(g)},i.unstable_next=function(ee){switch(R){case 1:case 2:case 3:var fe=3;break;default:fe=R}var ne=R;R=fe;try{return ee()}finally{R=ne}},i.unstable_pauseExecution=function(){},i.unstable_requestPaint=function(){},i.unstable_runWithPriority=function(ee,fe){switch(ee){case 1:case 2:case 3:case 4:case 5:break;default:ee=3}var ne=R;R=ee;try{return fe()}finally{R=ne}},i.unstable_scheduleCallback=function(ee,fe,ne){var x=i.unstable_now();switch(typeof ne=="object"&&ne!==null?(ne=ne.delay,ne=typeof ne=="number"&&0<ne?x+ne:x):ne=x,ee){case 1:var B=-1;break;case 2:B=250;break;case 5:B=1073741823;break;case 4:B=1e4;break;default:B=5e3}return B=ne+B,ee={id:w++,callback:fe,priorityLevel:ee,startTime:ne,expirationTime:B,sortIndex:-1},ne>x?(ee.sortIndex=ne,e(_,ee),t(g)===null&&ee===t(_)&&(Y?(Ee(T),T=-1):Y=!0,Fe(me,ne-x))):(ee.sortIndex=B,e(g,ee),G||z||(G=!0,it(qe))),ee},i.unstable_shouldYield=O,i.unstable_wrapCallback=function(ee){var fe=R;return function(){var ne=R;R=fe;try{return ee.apply(this,arguments)}finally{R=ne}}}})(od)),od}var Xm;function Tw(){return Xm||(Xm=1,sd.exports=ww()),sd.exports}/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Jm;function Iw(){if(Jm)return dn;Jm=1;var i=Wd(),e=Tw();function t(n){for(var r="https://reactjs.org/docs/error-decoder.html?invariant="+n,a=1;a<arguments.length;a++)r+="&args[]="+encodeURIComponent(arguments[a]);return"Minified React error #"+n+"; visit "+r+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var s=new Set,o={};function u(n,r){h(n,r),h(n+"Capture",r)}function h(n,r){for(o[n]=r,n=0;n<r.length;n++)s.add(r[n])}var m=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),g=Object.prototype.hasOwnProperty,_=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,w={},I={};function R(n){return g.call(I,n)?!0:g.call(w,n)?!1:_.test(n)?I[n]=!0:(w[n]=!0,!1)}function z(n,r,a,c){if(a!==null&&a.type===0)return!1;switch(typeof r){case"function":case"symbol":return!0;case"boolean":return c?!1:a!==null?!a.acceptsBooleans:(n=n.toLowerCase().slice(0,5),n!=="data-"&&n!=="aria-");default:return!1}}function G(n,r,a,c){if(r===null||typeof r>"u"||z(n,r,a,c))return!0;if(c)return!1;if(a!==null)switch(a.type){case 3:return!r;case 4:return r===!1;case 5:return isNaN(r);case 6:return isNaN(r)||1>r}return!1}function Y(n,r,a,c,d,p,v){this.acceptsBooleans=r===2||r===3||r===4,this.attributeName=c,this.attributeNamespace=d,this.mustUseProperty=a,this.propertyName=n,this.type=r,this.sanitizeURL=p,this.removeEmptyString=v}var U={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(n){U[n]=new Y(n,0,!1,n,null,!1,!1)}),[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(n){var r=n[0];U[r]=new Y(r,1,!1,n[1],null,!1,!1)}),["contentEditable","draggable","spellCheck","value"].forEach(function(n){U[n]=new Y(n,2,!1,n.toLowerCase(),null,!1,!1)}),["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(n){U[n]=new Y(n,2,!1,n,null,!1,!1)}),"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(n){U[n]=new Y(n,3,!1,n.toLowerCase(),null,!1,!1)}),["checked","multiple","muted","selected"].forEach(function(n){U[n]=new Y(n,3,!0,n,null,!1,!1)}),["capture","download"].forEach(function(n){U[n]=new Y(n,4,!1,n,null,!1,!1)}),["cols","rows","size","span"].forEach(function(n){U[n]=new Y(n,6,!1,n,null,!1,!1)}),["rowSpan","start"].forEach(function(n){U[n]=new Y(n,5,!1,n.toLowerCase(),null,!1,!1)});var Ee=/[\-:]([a-z])/g;function he(n){return n[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(n){var r=n.replace(Ee,he);U[r]=new Y(r,1,!1,n,null,!1,!1)}),"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(n){var r=n.replace(Ee,he);U[r]=new Y(r,1,!1,n,"http://www.w3.org/1999/xlink",!1,!1)}),["xml:base","xml:lang","xml:space"].forEach(function(n){var r=n.replace(Ee,he);U[r]=new Y(r,1,!1,n,"http://www.w3.org/XML/1998/namespace",!1,!1)}),["tabIndex","crossOrigin"].forEach(function(n){U[n]=new Y(n,1,!1,n.toLowerCase(),null,!1,!1)}),U.xlinkHref=new Y("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1),["src","href","action","formAction"].forEach(function(n){U[n]=new Y(n,1,!1,n.toLowerCase(),null,!0,!0)});function X(n,r,a,c){var d=U.hasOwnProperty(r)?U[r]:null;(d!==null?d.type!==0:c||!(2<r.length)||r[0]!=="o"&&r[0]!=="O"||r[1]!=="n"&&r[1]!=="N")&&(G(r,a,d,c)&&(a=null),c||d===null?R(r)&&(a===null?n.removeAttribute(r):n.setAttribute(r,""+a)):d.mustUseProperty?n[d.propertyName]=a===null?d.type===3?!1:"":a:(r=d.attributeName,c=d.attributeNamespace,a===null?n.removeAttribute(r):(d=d.type,a=d===3||d===4&&a===!0?"":""+a,c?n.setAttributeNS(c,r,a):n.setAttribute(r,a))))}var me=i.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,qe=Symbol.for("react.element"),pe=Symbol.for("react.portal"),N=Symbol.for("react.fragment"),T=Symbol.for("react.strict_mode"),C=Symbol.for("react.profiler"),k=Symbol.for("react.provider"),O=Symbol.for("react.context"),V=Symbol.for("react.forward_ref"),A=Symbol.for("react.suspense"),be=Symbol.for("react.suspense_list"),Ke=Symbol.for("react.memo"),it=Symbol.for("react.lazy"),Fe=Symbol.for("react.offscreen"),ee=Symbol.iterator;function fe(n){return n===null||typeof n!="object"?null:(n=ee&&n[ee]||n["@@iterator"],typeof n=="function"?n:null)}var ne=Object.assign,x;function B(n){if(x===void 0)try{throw Error()}catch(a){var r=a.stack.trim().match(/\n( *(at )?)/);x=r&&r[1]||""}return`
`+x+n}var de=!1;function Ae(n,r){if(!n||de)return"";de=!0;var a=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(r)if(r=function(){throw Error()},Object.defineProperty(r.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(r,[])}catch(F){var c=F}Reflect.construct(n,[],r)}else{try{r.call()}catch(F){c=F}n.call(r.prototype)}else{try{throw Error()}catch(F){c=F}n()}}catch(F){if(F&&c&&typeof F.stack=="string"){for(var d=F.stack.split(`
`),p=c.stack.split(`
`),v=d.length-1,S=p.length-1;1<=v&&0<=S&&d[v]!==p[S];)S--;for(;1<=v&&0<=S;v--,S--)if(d[v]!==p[S]){if(v!==1||S!==1)do if(v--,S--,0>S||d[v]!==p[S]){var P=`
`+d[v].replace(" at new "," at ");return n.displayName&&P.includes("<anonymous>")&&(P=P.replace("<anonymous>",n.displayName)),P}while(1<=v&&0<=S);break}}}finally{de=!1,Error.prepareStackTrace=a}return(n=n?n.displayName||n.name:"")?B(n):""}function Re(n){switch(n.tag){case 5:return B(n.type);case 16:return B("Lazy");case 13:return B("Suspense");case 19:return B("SuspenseList");case 0:case 2:case 15:return n=Ae(n.type,!1),n;case 11:return n=Ae(n.type.render,!1),n;case 1:return n=Ae(n.type,!0),n;default:return""}}function Pe(n){if(n==null)return null;if(typeof n=="function")return n.displayName||n.name||null;if(typeof n=="string")return n;switch(n){case N:return"Fragment";case pe:return"Portal";case C:return"Profiler";case T:return"StrictMode";case A:return"Suspense";case be:return"SuspenseList"}if(typeof n=="object")switch(n.$$typeof){case O:return(n.displayName||"Context")+".Consumer";case k:return(n._context.displayName||"Context")+".Provider";case V:var r=n.render;return n=n.displayName,n||(n=r.displayName||r.name||"",n=n!==""?"ForwardRef("+n+")":"ForwardRef"),n;case Ke:return r=n.displayName||null,r!==null?r:Pe(n.type)||"Memo";case it:r=n._payload,n=n._init;try{return Pe(n(r))}catch{}}return null}function Ne(n){var r=n.type;switch(n.tag){case 24:return"Cache";case 9:return(r.displayName||"Context")+".Consumer";case 10:return(r._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return n=r.render,n=n.displayName||n.name||"",r.displayName||(n!==""?"ForwardRef("+n+")":"ForwardRef");case 7:return"Fragment";case 5:return r;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return Pe(r);case 8:return r===T?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof r=="function")return r.displayName||r.name||null;if(typeof r=="string")return r}return null}function xe(n){switch(typeof n){case"boolean":case"number":case"string":case"undefined":return n;case"object":return n;default:return""}}function He(n){var r=n.type;return(n=n.nodeName)&&n.toLowerCase()==="input"&&(r==="checkbox"||r==="radio")}function Ye(n){var r=He(n)?"checked":"value",a=Object.getOwnPropertyDescriptor(n.constructor.prototype,r),c=""+n[r];if(!n.hasOwnProperty(r)&&typeof a<"u"&&typeof a.get=="function"&&typeof a.set=="function"){var d=a.get,p=a.set;return Object.defineProperty(n,r,{configurable:!0,get:function(){return d.call(this)},set:function(v){c=""+v,p.call(this,v)}}),Object.defineProperty(n,r,{enumerable:a.enumerable}),{getValue:function(){return c},setValue:function(v){c=""+v},stopTracking:function(){n._valueTracker=null,delete n[r]}}}}function pn(n){n._valueTracker||(n._valueTracker=Ye(n))}function Pr(n){if(!n)return!1;var r=n._valueTracker;if(!r)return!0;var a=r.getValue(),c="";return n&&(c=He(n)?n.checked?"true":"false":n.value),n=c,n!==a?(r.setValue(n),!0):!1}function Qt(n){if(n=n||(typeof document<"u"?document:void 0),typeof n>"u")return null;try{return n.activeElement||n.body}catch{return n.body}}function Tt(n,r){var a=r.checked;return ne({},r,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:a??n._wrapperState.initialChecked})}function Fn(n,r){var a=r.defaultValue==null?"":r.defaultValue,c=r.checked!=null?r.checked:r.defaultChecked;a=xe(r.value!=null?r.value:a),n._wrapperState={initialChecked:c,initialValue:a,controlled:r.type==="checkbox"||r.type==="radio"?r.checked!=null:r.value!=null}}function Xi(n,r){r=r.checked,r!=null&&X(n,"checked",r,!1)}function Rn(n,r){Xi(n,r);var a=xe(r.value),c=r.type;if(a!=null)c==="number"?(a===0&&n.value===""||n.value!=a)&&(n.value=""+a):n.value!==""+a&&(n.value=""+a);else if(c==="submit"||c==="reset"){n.removeAttribute("value");return}r.hasOwnProperty("value")?ri(n,r.type,a):r.hasOwnProperty("defaultValue")&&ri(n,r.type,xe(r.defaultValue)),r.checked==null&&r.defaultChecked!=null&&(n.defaultChecked=!!r.defaultChecked)}function Fs(n,r,a){if(r.hasOwnProperty("value")||r.hasOwnProperty("defaultValue")){var c=r.type;if(!(c!=="submit"&&c!=="reset"||r.value!==void 0&&r.value!==null))return;r=""+n._wrapperState.initialValue,a||r===n.value||(n.value=r),n.defaultValue=r}a=n.name,a!==""&&(n.name=""),n.defaultChecked=!!n._wrapperState.initialChecked,a!==""&&(n.name=a)}function ri(n,r,a){(r!=="number"||Qt(n.ownerDocument)!==n)&&(a==null?n.defaultValue=""+n._wrapperState.initialValue:n.defaultValue!==""+a&&(n.defaultValue=""+a))}var mn=Array.isArray;function Cn(n,r,a,c){if(n=n.options,r){r={};for(var d=0;d<a.length;d++)r["$"+a[d]]=!0;for(a=0;a<n.length;a++)d=r.hasOwnProperty("$"+n[a].value),n[a].selected!==d&&(n[a].selected=d),d&&c&&(n[a].defaultSelected=!0)}else{for(a=""+xe(a),r=null,d=0;d<n.length;d++){if(n[d].value===a){n[d].selected=!0,c&&(n[d].defaultSelected=!0);return}r!==null||n[d].disabled||(r=n[d])}r!==null&&(r.selected=!0)}}function Ji(n,r){if(r.dangerouslySetInnerHTML!=null)throw Error(t(91));return ne({},r,{value:void 0,defaultValue:void 0,children:""+n._wrapperState.initialValue})}function ii(n,r){var a=r.value;if(a==null){if(a=r.children,r=r.defaultValue,a!=null){if(r!=null)throw Error(t(92));if(mn(a)){if(1<a.length)throw Error(t(93));a=a[0]}r=a}r==null&&(r=""),a=r}n._wrapperState={initialValue:xe(a)}}function si(n,r){var a=xe(r.value),c=xe(r.defaultValue);a!=null&&(a=""+a,a!==n.value&&(n.value=a),r.defaultValue==null&&n.defaultValue!==a&&(n.defaultValue=a)),c!=null&&(n.defaultValue=""+c)}function Zi(n){var r=n.textContent;r===n._wrapperState.initialValue&&r!==""&&r!==null&&(n.value=r)}function ft(n){switch(n){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function lt(n,r){return n==null||n==="http://www.w3.org/1999/xhtml"?ft(r):n==="http://www.w3.org/2000/svg"&&r==="foreignObject"?"http://www.w3.org/1999/xhtml":n}var Un,or=(function(n){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(r,a,c,d){MSApp.execUnsafeLocalFunction(function(){return n(r,a,c,d)})}:n})(function(n,r){if(n.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in n)n.innerHTML=r;else{for(Un=Un||document.createElement("div"),Un.innerHTML="<svg>"+r.valueOf().toString()+"</svg>",r=Un.firstChild;n.firstChild;)n.removeChild(n.firstChild);for(;r.firstChild;)n.appendChild(r.firstChild)}});function jn(n,r){if(r){var a=n.firstChild;if(a&&a===n.lastChild&&a.nodeType===3){a.nodeValue=r;return}}n.textContent=r}var ar={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},kr=["Webkit","ms","Moz","O"];Object.keys(ar).forEach(function(n){kr.forEach(function(r){r=r+n.charAt(0).toUpperCase()+n.substring(1),ar[r]=ar[n]})});function oi(n,r,a){return r==null||typeof r=="boolean"||r===""?"":a||typeof r!="number"||r===0||ar.hasOwnProperty(n)&&ar[n]?(""+r).trim():r+"px"}function es(n,r){n=n.style;for(var a in r)if(r.hasOwnProperty(a)){var c=a.indexOf("--")===0,d=oi(a,r[a],c);a==="float"&&(a="cssFloat"),c?n.setProperty(a,d):n[a]=d}}var ts=ne({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function ns(n,r){if(r){if(ts[n]&&(r.children!=null||r.dangerouslySetInnerHTML!=null))throw Error(t(137,n));if(r.dangerouslySetInnerHTML!=null){if(r.children!=null)throw Error(t(60));if(typeof r.dangerouslySetInnerHTML!="object"||!("__html"in r.dangerouslySetInnerHTML))throw Error(t(61))}if(r.style!=null&&typeof r.style!="object")throw Error(t(62))}}function rs(n,r){if(n.indexOf("-")===-1)return typeof r.is=="string";switch(n){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var Nr=null;function ai(n){return n=n.target||n.srcElement||window,n.correspondingUseElement&&(n=n.correspondingUseElement),n.nodeType===3?n.parentNode:n}var Dr=null,H=null,oe=null;function De(n){if(n=fa(n)){if(typeof Dr!="function")throw Error(t(280));var r=n.stateNode;r&&(r=Ml(r),Dr(n.stateNode,n.type,r))}}function Ue(n){H?oe?oe.push(n):oe=[n]:H=n}function st(){if(H){var n=H,r=oe;if(oe=H=null,De(n),r)for(n=0;n<r.length;n++)De(r[n])}}function rn(n,r){return n(r)}function Or(){}var Pn=!1;function xr(n,r,a){if(Pn)return n(r,a);Pn=!0;try{return rn(n,r,a)}finally{Pn=!1,(H!==null||oe!==null)&&(Or(),st())}}function Xe(n,r){var a=n.stateNode;if(a===null)return null;var c=Ml(a);if(c===null)return null;a=c[r];e:switch(r){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(c=!c.disabled)||(n=n.type,c=!(n==="button"||n==="input"||n==="select"||n==="textarea")),n=!c;break e;default:n=!1}if(n)return null;if(a&&typeof a!="function")throw Error(t(231,r,typeof a));return a}var pt=!1;if(m)try{var Yt={};Object.defineProperty(Yt,"passive",{get:function(){pt=!0}}),window.addEventListener("test",Yt,Yt),window.removeEventListener("test",Yt,Yt)}catch{pt=!1}function Vr(n,r,a,c,d,p,v,S,P){var F=Array.prototype.slice.call(arguments,3);try{r.apply(a,F)}catch(K){this.onError(K)}}var lr=!1,li=null,zn=!1,Go=null,Nc={onError:function(n){lr=!0,li=n}};function Us(n,r,a,c,d,p,v,S,P){lr=!1,li=null,Vr.apply(Nc,arguments)}function al(n,r,a,c,d,p,v,S,P){if(Us.apply(this,arguments),lr){if(lr){var F=li;lr=!1,li=null}else throw Error(t(198));zn||(zn=!0,Go=F)}}function Bn(n){var r=n,a=n;if(n.alternate)for(;r.return;)r=r.return;else{n=r;do r=n,(r.flags&4098)!==0&&(a=r.return),n=r.return;while(n)}return r.tag===3?a:null}function is(n){if(n.tag===13){var r=n.memoizedState;if(r===null&&(n=n.alternate,n!==null&&(r=n.memoizedState)),r!==null)return r.dehydrated}return null}function $n(n){if(Bn(n)!==n)throw Error(t(188))}function ll(n){var r=n.alternate;if(!r){if(r=Bn(n),r===null)throw Error(t(188));return r!==n?null:n}for(var a=n,c=r;;){var d=a.return;if(d===null)break;var p=d.alternate;if(p===null){if(c=d.return,c!==null){a=c;continue}break}if(d.child===p.child){for(p=d.child;p;){if(p===a)return $n(d),n;if(p===c)return $n(d),r;p=p.sibling}throw Error(t(188))}if(a.return!==c.return)a=d,c=p;else{for(var v=!1,S=d.child;S;){if(S===a){v=!0,a=d,c=p;break}if(S===c){v=!0,c=d,a=p;break}S=S.sibling}if(!v){for(S=p.child;S;){if(S===a){v=!0,a=p,c=d;break}if(S===c){v=!0,c=p,a=d;break}S=S.sibling}if(!v)throw Error(t(189))}}if(a.alternate!==c)throw Error(t(190))}if(a.tag!==3)throw Error(t(188));return a.stateNode.current===a?n:r}function Ko(n){return n=ll(n),n!==null?js(n):null}function js(n){if(n.tag===5||n.tag===6)return n;for(n=n.child;n!==null;){var r=js(n);if(r!==null)return r;n=n.sibling}return null}var zs=e.unstable_scheduleCallback,Qo=e.unstable_cancelCallback,ul=e.unstable_shouldYield,Dc=e.unstable_requestPaint,Je=e.unstable_now,cl=e.unstable_getCurrentPriorityLevel,ss=e.unstable_ImmediatePriority,ui=e.unstable_UserBlockingPriority,kn=e.unstable_NormalPriority,Yo=e.unstable_LowPriority,hl=e.unstable_IdlePriority,os=null,gn=null;function dl(n){if(gn&&typeof gn.onCommitFiberRoot=="function")try{gn.onCommitFiberRoot(os,n,void 0,(n.current.flags&128)===128)}catch{}}var Xt=Math.clz32?Math.clz32:pl,Xo=Math.log,fl=Math.LN2;function pl(n){return n>>>=0,n===0?32:31-(Xo(n)/fl|0)|0}var Bs=64,$s=4194304;function ci(n){switch(n&-n){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return n&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return n&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return n}}function as(n,r){var a=n.pendingLanes;if(a===0)return 0;var c=0,d=n.suspendedLanes,p=n.pingedLanes,v=a&268435455;if(v!==0){var S=v&~d;S!==0?c=ci(S):(p&=v,p!==0&&(c=ci(p)))}else v=a&~d,v!==0?c=ci(v):p!==0&&(c=ci(p));if(c===0)return 0;if(r!==0&&r!==c&&(r&d)===0&&(d=c&-c,p=r&-r,d>=p||d===16&&(p&4194240)!==0))return r;if((c&4)!==0&&(c|=a&16),r=n.entangledLanes,r!==0)for(n=n.entanglements,r&=c;0<r;)a=31-Xt(r),d=1<<a,c|=n[a],r&=~d;return c}function Oc(n,r){switch(n){case 1:case 2:case 4:return r+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return r+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function Lr(n,r){for(var a=n.suspendedLanes,c=n.pingedLanes,d=n.expirationTimes,p=n.pendingLanes;0<p;){var v=31-Xt(p),S=1<<v,P=d[v];P===-1?((S&a)===0||(S&c)!==0)&&(d[v]=Oc(S,r)):P<=r&&(n.expiredLanes|=S),p&=~S}}function yn(n){return n=n.pendingLanes&-1073741825,n!==0?n:n&1073741824?1073741824:0}function ls(){var n=Bs;return Bs<<=1,(Bs&4194240)===0&&(Bs=64),n}function hi(n){for(var r=[],a=0;31>a;a++)r.push(n);return r}function di(n,r,a){n.pendingLanes|=r,r!==536870912&&(n.suspendedLanes=0,n.pingedLanes=0),n=n.eventTimes,r=31-Xt(r),n[r]=a}function Qe(n,r){var a=n.pendingLanes&~r;n.pendingLanes=r,n.suspendedLanes=0,n.pingedLanes=0,n.expiredLanes&=r,n.mutableReadLanes&=r,n.entangledLanes&=r,r=n.entanglements;var c=n.eventTimes;for(n=n.expirationTimes;0<a;){var d=31-Xt(a),p=1<<d;r[d]=0,c[d]=-1,n[d]=-1,a&=~p}}function fi(n,r){var a=n.entangledLanes|=r;for(n=n.entanglements;a;){var c=31-Xt(a),d=1<<c;d&r|n[c]&r&&(n[c]|=r),a&=~d}}var Me=0;function pi(n){return n&=-n,1<n?4<n?(n&268435455)!==0?16:536870912:4:1}var ml,Hs,gl,yl,_l,Jo=!1,ur=[],Vt=null,Hn=null,Wn=null,mi=new Map,Nn=new Map,cr=[],xc="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function vl(n,r){switch(n){case"focusin":case"focusout":Vt=null;break;case"dragenter":case"dragleave":Hn=null;break;case"mouseover":case"mouseout":Wn=null;break;case"pointerover":case"pointerout":mi.delete(r.pointerId);break;case"gotpointercapture":case"lostpointercapture":Nn.delete(r.pointerId)}}function sn(n,r,a,c,d,p){return n===null||n.nativeEvent!==p?(n={blockedOn:r,domEventName:a,eventSystemFlags:c,nativeEvent:p,targetContainers:[d]},r!==null&&(r=fa(r),r!==null&&Hs(r)),n):(n.eventSystemFlags|=c,r=n.targetContainers,d!==null&&r.indexOf(d)===-1&&r.push(d),n)}function Vc(n,r,a,c,d){switch(r){case"focusin":return Vt=sn(Vt,n,r,a,c,d),!0;case"dragenter":return Hn=sn(Hn,n,r,a,c,d),!0;case"mouseover":return Wn=sn(Wn,n,r,a,c,d),!0;case"pointerover":var p=d.pointerId;return mi.set(p,sn(mi.get(p)||null,n,r,a,c,d)),!0;case"gotpointercapture":return p=d.pointerId,Nn.set(p,sn(Nn.get(p)||null,n,r,a,c,d)),!0}return!1}function El(n){var r=fs(n.target);if(r!==null){var a=Bn(r);if(a!==null){if(r=a.tag,r===13){if(r=is(a),r!==null){n.blockedOn=r,_l(n.priority,function(){gl(a)});return}}else if(r===3&&a.stateNode.current.memoizedState.isDehydrated){n.blockedOn=a.tag===3?a.stateNode.containerInfo:null;return}}}n.blockedOn=null}function Mr(n){if(n.blockedOn!==null)return!1;for(var r=n.targetContainers;0<r.length;){var a=Ws(n.domEventName,n.eventSystemFlags,r[0],n.nativeEvent);if(a===null){a=n.nativeEvent;var c=new a.constructor(a.type,a);Nr=c,a.target.dispatchEvent(c),Nr=null}else return r=fa(a),r!==null&&Hs(r),n.blockedOn=a,!1;r.shift()}return!0}function us(n,r,a){Mr(n)&&a.delete(r)}function wl(){Jo=!1,Vt!==null&&Mr(Vt)&&(Vt=null),Hn!==null&&Mr(Hn)&&(Hn=null),Wn!==null&&Mr(Wn)&&(Wn=null),mi.forEach(us),Nn.forEach(us)}function qn(n,r){n.blockedOn===r&&(n.blockedOn=null,Jo||(Jo=!0,e.unstable_scheduleCallback(e.unstable_NormalPriority,wl)))}function Gn(n){function r(d){return qn(d,n)}if(0<ur.length){qn(ur[0],n);for(var a=1;a<ur.length;a++){var c=ur[a];c.blockedOn===n&&(c.blockedOn=null)}}for(Vt!==null&&qn(Vt,n),Hn!==null&&qn(Hn,n),Wn!==null&&qn(Wn,n),mi.forEach(r),Nn.forEach(r),a=0;a<cr.length;a++)c=cr[a],c.blockedOn===n&&(c.blockedOn=null);for(;0<cr.length&&(a=cr[0],a.blockedOn===null);)El(a),a.blockedOn===null&&cr.shift()}var br=me.ReactCurrentBatchConfig,gi=!0;function ot(n,r,a,c){var d=Me,p=br.transition;br.transition=null;try{Me=1,Zo(n,r,a,c)}finally{Me=d,br.transition=p}}function Lc(n,r,a,c){var d=Me,p=br.transition;br.transition=null;try{Me=4,Zo(n,r,a,c)}finally{Me=d,br.transition=p}}function Zo(n,r,a,c){if(gi){var d=Ws(n,r,a,c);if(d===null)qc(n,r,c,cs,a),vl(n,c);else if(Vc(d,n,r,a,c))c.stopPropagation();else if(vl(n,c),r&4&&-1<xc.indexOf(n)){for(;d!==null;){var p=fa(d);if(p!==null&&ml(p),p=Ws(n,r,a,c),p===null&&qc(n,r,c,cs,a),p===d)break;d=p}d!==null&&c.stopPropagation()}else qc(n,r,c,null,a)}}var cs=null;function Ws(n,r,a,c){if(cs=null,n=ai(c),n=fs(n),n!==null)if(r=Bn(n),r===null)n=null;else if(a=r.tag,a===13){if(n=is(r),n!==null)return n;n=null}else if(a===3){if(r.stateNode.current.memoizedState.isDehydrated)return r.tag===3?r.stateNode.containerInfo:null;n=null}else r!==n&&(n=null);return cs=n,null}function ea(n){switch(n){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch(cl()){case ss:return 1;case ui:return 4;case kn:case Yo:return 16;case hl:return 536870912;default:return 16}default:return 16}}var _n=null,qs=null,on=null;function ta(){if(on)return on;var n,r=qs,a=r.length,c,d="value"in _n?_n.value:_n.textContent,p=d.length;for(n=0;n<a&&r[n]===d[n];n++);var v=a-n;for(c=1;c<=v&&r[a-c]===d[p-c];c++);return on=d.slice(n,1<c?1-c:void 0)}function Gs(n){var r=n.keyCode;return"charCode"in n?(n=n.charCode,n===0&&r===13&&(n=13)):n=r,n===10&&(n=13),32<=n||n===13?n:0}function hr(){return!0}function na(){return!1}function Lt(n){function r(a,c,d,p,v){this._reactName=a,this._targetInst=d,this.type=c,this.nativeEvent=p,this.target=v,this.currentTarget=null;for(var S in n)n.hasOwnProperty(S)&&(a=n[S],this[S]=a?a(p):p[S]);return this.isDefaultPrevented=(p.defaultPrevented!=null?p.defaultPrevented:p.returnValue===!1)?hr:na,this.isPropagationStopped=na,this}return ne(r.prototype,{preventDefault:function(){this.defaultPrevented=!0;var a=this.nativeEvent;a&&(a.preventDefault?a.preventDefault():typeof a.returnValue!="unknown"&&(a.returnValue=!1),this.isDefaultPrevented=hr)},stopPropagation:function(){var a=this.nativeEvent;a&&(a.stopPropagation?a.stopPropagation():typeof a.cancelBubble!="unknown"&&(a.cancelBubble=!0),this.isPropagationStopped=hr)},persist:function(){},isPersistent:hr}),r}var Kn={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(n){return n.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Ks=Lt(Kn),dr=ne({},Kn,{view:0,detail:0}),Mc=Lt(dr),Qs,Fr,yi,hs=ne({},dr,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:fr,button:0,buttons:0,relatedTarget:function(n){return n.relatedTarget===void 0?n.fromElement===n.srcElement?n.toElement:n.fromElement:n.relatedTarget},movementX:function(n){return"movementX"in n?n.movementX:(n!==yi&&(yi&&n.type==="mousemove"?(Qs=n.screenX-yi.screenX,Fr=n.screenY-yi.screenY):Fr=Qs=0,yi=n),Qs)},movementY:function(n){return"movementY"in n?n.movementY:Fr}}),Ys=Lt(hs),ra=ne({},hs,{dataTransfer:0}),Tl=Lt(ra),Xs=ne({},dr,{relatedTarget:0}),Js=Lt(Xs),Il=ne({},Kn,{animationName:0,elapsedTime:0,pseudoElement:0}),Ur=Lt(Il),Sl=ne({},Kn,{clipboardData:function(n){return"clipboardData"in n?n.clipboardData:window.clipboardData}}),Al=Lt(Sl),Rl=ne({},Kn,{data:0}),ia=Lt(Rl),Zs={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},Jt={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},Cl={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function Pl(n){var r=this.nativeEvent;return r.getModifierState?r.getModifierState(n):(n=Cl[n])?!!r[n]:!1}function fr(){return Pl}var l=ne({},dr,{key:function(n){if(n.key){var r=Zs[n.key]||n.key;if(r!=="Unidentified")return r}return n.type==="keypress"?(n=Gs(n),n===13?"Enter":String.fromCharCode(n)):n.type==="keydown"||n.type==="keyup"?Jt[n.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:fr,charCode:function(n){return n.type==="keypress"?Gs(n):0},keyCode:function(n){return n.type==="keydown"||n.type==="keyup"?n.keyCode:0},which:function(n){return n.type==="keypress"?Gs(n):n.type==="keydown"||n.type==="keyup"?n.keyCode:0}}),f=Lt(l),y=ne({},hs,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),E=Lt(y),L=ne({},dr,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:fr}),j=Lt(L),Z=ne({},Kn,{propertyName:0,elapsedTime:0,pseudoElement:0}),Ge=Lt(Z),It=ne({},hs,{deltaX:function(n){return"deltaX"in n?n.deltaX:"wheelDeltaX"in n?-n.wheelDeltaX:0},deltaY:function(n){return"deltaY"in n?n.deltaY:"wheelDeltaY"in n?-n.wheelDeltaY:"wheelDelta"in n?-n.wheelDelta:0},deltaZ:0,deltaMode:0}),je=Lt(It),Pt=[9,13,27,32],yt=m&&"CompositionEvent"in window,Dn=null;m&&"documentMode"in document&&(Dn=document.documentMode);var vn=m&&"TextEvent"in window&&!Dn,ds=m&&(!yt||Dn&&8<Dn&&11>=Dn),eo=" ",jf=!1;function zf(n,r){switch(n){case"keyup":return Pt.indexOf(r.keyCode)!==-1;case"keydown":return r.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Bf(n){return n=n.detail,typeof n=="object"&&"data"in n?n.data:null}var to=!1;function pE(n,r){switch(n){case"compositionend":return Bf(r);case"keypress":return r.which!==32?null:(jf=!0,eo);case"textInput":return n=r.data,n===eo&&jf?null:n;default:return null}}function mE(n,r){if(to)return n==="compositionend"||!yt&&zf(n,r)?(n=ta(),on=qs=_n=null,to=!1,n):null;switch(n){case"paste":return null;case"keypress":if(!(r.ctrlKey||r.altKey||r.metaKey)||r.ctrlKey&&r.altKey){if(r.char&&1<r.char.length)return r.char;if(r.which)return String.fromCharCode(r.which)}return null;case"compositionend":return ds&&r.locale!=="ko"?null:r.data;default:return null}}var gE={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function $f(n){var r=n&&n.nodeName&&n.nodeName.toLowerCase();return r==="input"?!!gE[n.type]:r==="textarea"}function Hf(n,r,a,c){Ue(c),r=xl(r,"onChange"),0<r.length&&(a=new Ks("onChange","change",null,a,c),n.push({event:a,listeners:r}))}var sa=null,oa=null;function yE(n){lp(n,0)}function kl(n){var r=oo(n);if(Pr(r))return n}function _E(n,r){if(n==="change")return r}var Wf=!1;if(m){var bc;if(m){var Fc="oninput"in document;if(!Fc){var qf=document.createElement("div");qf.setAttribute("oninput","return;"),Fc=typeof qf.oninput=="function"}bc=Fc}else bc=!1;Wf=bc&&(!document.documentMode||9<document.documentMode)}function Gf(){sa&&(sa.detachEvent("onpropertychange",Kf),oa=sa=null)}function Kf(n){if(n.propertyName==="value"&&kl(oa)){var r=[];Hf(r,oa,n,ai(n)),xr(yE,r)}}function vE(n,r,a){n==="focusin"?(Gf(),sa=r,oa=a,sa.attachEvent("onpropertychange",Kf)):n==="focusout"&&Gf()}function EE(n){if(n==="selectionchange"||n==="keyup"||n==="keydown")return kl(oa)}function wE(n,r){if(n==="click")return kl(r)}function TE(n,r){if(n==="input"||n==="change")return kl(r)}function IE(n,r){return n===r&&(n!==0||1/n===1/r)||n!==n&&r!==r}var Qn=typeof Object.is=="function"?Object.is:IE;function aa(n,r){if(Qn(n,r))return!0;if(typeof n!="object"||n===null||typeof r!="object"||r===null)return!1;var a=Object.keys(n),c=Object.keys(r);if(a.length!==c.length)return!1;for(c=0;c<a.length;c++){var d=a[c];if(!g.call(r,d)||!Qn(n[d],r[d]))return!1}return!0}function Qf(n){for(;n&&n.firstChild;)n=n.firstChild;return n}function Yf(n,r){var a=Qf(n);n=0;for(var c;a;){if(a.nodeType===3){if(c=n+a.textContent.length,n<=r&&c>=r)return{node:a,offset:r-n};n=c}e:{for(;a;){if(a.nextSibling){a=a.nextSibling;break e}a=a.parentNode}a=void 0}a=Qf(a)}}function Xf(n,r){return n&&r?n===r?!0:n&&n.nodeType===3?!1:r&&r.nodeType===3?Xf(n,r.parentNode):"contains"in n?n.contains(r):n.compareDocumentPosition?!!(n.compareDocumentPosition(r)&16):!1:!1}function Jf(){for(var n=window,r=Qt();r instanceof n.HTMLIFrameElement;){try{var a=typeof r.contentWindow.location.href=="string"}catch{a=!1}if(a)n=r.contentWindow;else break;r=Qt(n.document)}return r}function Uc(n){var r=n&&n.nodeName&&n.nodeName.toLowerCase();return r&&(r==="input"&&(n.type==="text"||n.type==="search"||n.type==="tel"||n.type==="url"||n.type==="password")||r==="textarea"||n.contentEditable==="true")}function SE(n){var r=Jf(),a=n.focusedElem,c=n.selectionRange;if(r!==a&&a&&a.ownerDocument&&Xf(a.ownerDocument.documentElement,a)){if(c!==null&&Uc(a)){if(r=c.start,n=c.end,n===void 0&&(n=r),"selectionStart"in a)a.selectionStart=r,a.selectionEnd=Math.min(n,a.value.length);else if(n=(r=a.ownerDocument||document)&&r.defaultView||window,n.getSelection){n=n.getSelection();var d=a.textContent.length,p=Math.min(c.start,d);c=c.end===void 0?p:Math.min(c.end,d),!n.extend&&p>c&&(d=c,c=p,p=d),d=Yf(a,p);var v=Yf(a,c);d&&v&&(n.rangeCount!==1||n.anchorNode!==d.node||n.anchorOffset!==d.offset||n.focusNode!==v.node||n.focusOffset!==v.offset)&&(r=r.createRange(),r.setStart(d.node,d.offset),n.removeAllRanges(),p>c?(n.addRange(r),n.extend(v.node,v.offset)):(r.setEnd(v.node,v.offset),n.addRange(r)))}}for(r=[],n=a;n=n.parentNode;)n.nodeType===1&&r.push({element:n,left:n.scrollLeft,top:n.scrollTop});for(typeof a.focus=="function"&&a.focus(),a=0;a<r.length;a++)n=r[a],n.element.scrollLeft=n.left,n.element.scrollTop=n.top}}var AE=m&&"documentMode"in document&&11>=document.documentMode,no=null,jc=null,la=null,zc=!1;function Zf(n,r,a){var c=a.window===a?a.document:a.nodeType===9?a:a.ownerDocument;zc||no==null||no!==Qt(c)||(c=no,"selectionStart"in c&&Uc(c)?c={start:c.selectionStart,end:c.selectionEnd}:(c=(c.ownerDocument&&c.ownerDocument.defaultView||window).getSelection(),c={anchorNode:c.anchorNode,anchorOffset:c.anchorOffset,focusNode:c.focusNode,focusOffset:c.focusOffset}),la&&aa(la,c)||(la=c,c=xl(jc,"onSelect"),0<c.length&&(r=new Ks("onSelect","select",null,r,a),n.push({event:r,listeners:c}),r.target=no)))}function Nl(n,r){var a={};return a[n.toLowerCase()]=r.toLowerCase(),a["Webkit"+n]="webkit"+r,a["Moz"+n]="moz"+r,a}var ro={animationend:Nl("Animation","AnimationEnd"),animationiteration:Nl("Animation","AnimationIteration"),animationstart:Nl("Animation","AnimationStart"),transitionend:Nl("Transition","TransitionEnd")},Bc={},ep={};m&&(ep=document.createElement("div").style,"AnimationEvent"in window||(delete ro.animationend.animation,delete ro.animationiteration.animation,delete ro.animationstart.animation),"TransitionEvent"in window||delete ro.transitionend.transition);function Dl(n){if(Bc[n])return Bc[n];if(!ro[n])return n;var r=ro[n],a;for(a in r)if(r.hasOwnProperty(a)&&a in ep)return Bc[n]=r[a];return n}var tp=Dl("animationend"),np=Dl("animationiteration"),rp=Dl("animationstart"),ip=Dl("transitionend"),sp=new Map,op="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function _i(n,r){sp.set(n,r),u(r,[n])}for(var $c=0;$c<op.length;$c++){var Hc=op[$c],RE=Hc.toLowerCase(),CE=Hc[0].toUpperCase()+Hc.slice(1);_i(RE,"on"+CE)}_i(tp,"onAnimationEnd"),_i(np,"onAnimationIteration"),_i(rp,"onAnimationStart"),_i("dblclick","onDoubleClick"),_i("focusin","onFocus"),_i("focusout","onBlur"),_i(ip,"onTransitionEnd"),h("onMouseEnter",["mouseout","mouseover"]),h("onMouseLeave",["mouseout","mouseover"]),h("onPointerEnter",["pointerout","pointerover"]),h("onPointerLeave",["pointerout","pointerover"]),u("onChange","change click focusin focusout input keydown keyup selectionchange".split(" ")),u("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")),u("onBeforeInput",["compositionend","keypress","textInput","paste"]),u("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" ")),u("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" ")),u("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var ua="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),PE=new Set("cancel close invalid load scroll toggle".split(" ").concat(ua));function ap(n,r,a){var c=n.type||"unknown-event";n.currentTarget=a,al(c,r,void 0,n),n.currentTarget=null}function lp(n,r){r=(r&4)!==0;for(var a=0;a<n.length;a++){var c=n[a],d=c.event;c=c.listeners;e:{var p=void 0;if(r)for(var v=c.length-1;0<=v;v--){var S=c[v],P=S.instance,F=S.currentTarget;if(S=S.listener,P!==p&&d.isPropagationStopped())break e;ap(d,S,F),p=P}else for(v=0;v<c.length;v++){if(S=c[v],P=S.instance,F=S.currentTarget,S=S.listener,P!==p&&d.isPropagationStopped())break e;ap(d,S,F),p=P}}}if(zn)throw n=Go,zn=!1,Go=null,n}function et(n,r){var a=r[Jc];a===void 0&&(a=r[Jc]=new Set);var c=n+"__bubble";a.has(c)||(up(r,n,2,!1),a.add(c))}function Wc(n,r,a){var c=0;r&&(c|=4),up(a,n,c,r)}var Ol="_reactListening"+Math.random().toString(36).slice(2);function ca(n){if(!n[Ol]){n[Ol]=!0,s.forEach(function(a){a!=="selectionchange"&&(PE.has(a)||Wc(a,!1,n),Wc(a,!0,n))});var r=n.nodeType===9?n:n.ownerDocument;r===null||r[Ol]||(r[Ol]=!0,Wc("selectionchange",!1,r))}}function up(n,r,a,c){switch(ea(r)){case 1:var d=ot;break;case 4:d=Lc;break;default:d=Zo}a=d.bind(null,r,a,n),d=void 0,!pt||r!=="touchstart"&&r!=="touchmove"&&r!=="wheel"||(d=!0),c?d!==void 0?n.addEventListener(r,a,{capture:!0,passive:d}):n.addEventListener(r,a,!0):d!==void 0?n.addEventListener(r,a,{passive:d}):n.addEventListener(r,a,!1)}function qc(n,r,a,c,d){var p=c;if((r&1)===0&&(r&2)===0&&c!==null)e:for(;;){if(c===null)return;var v=c.tag;if(v===3||v===4){var S=c.stateNode.containerInfo;if(S===d||S.nodeType===8&&S.parentNode===d)break;if(v===4)for(v=c.return;v!==null;){var P=v.tag;if((P===3||P===4)&&(P=v.stateNode.containerInfo,P===d||P.nodeType===8&&P.parentNode===d))return;v=v.return}for(;S!==null;){if(v=fs(S),v===null)return;if(P=v.tag,P===5||P===6){c=p=v;continue e}S=S.parentNode}}c=c.return}xr(function(){var F=p,K=ai(a),Q=[];e:{var q=sp.get(n);if(q!==void 0){var re=Ks,ae=n;switch(n){case"keypress":if(Gs(a)===0)break e;case"keydown":case"keyup":re=f;break;case"focusin":ae="focus",re=Js;break;case"focusout":ae="blur",re=Js;break;case"beforeblur":case"afterblur":re=Js;break;case"click":if(a.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":re=Ys;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":re=Tl;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":re=j;break;case tp:case np:case rp:re=Ur;break;case ip:re=Ge;break;case"scroll":re=Mc;break;case"wheel":re=je;break;case"copy":case"cut":case"paste":re=Al;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":re=E}var ue=(r&4)!==0,mt=!ue&&n==="scroll",M=ue?q!==null?q+"Capture":null:q;ue=[];for(var D=F,b;D!==null;){b=D;var J=b.stateNode;if(b.tag===5&&J!==null&&(b=J,M!==null&&(J=Xe(D,M),J!=null&&ue.push(ha(D,J,b)))),mt)break;D=D.return}0<ue.length&&(q=new re(q,ae,null,a,K),Q.push({event:q,listeners:ue}))}}if((r&7)===0){e:{if(q=n==="mouseover"||n==="pointerover",re=n==="mouseout"||n==="pointerout",q&&a!==Nr&&(ae=a.relatedTarget||a.fromElement)&&(fs(ae)||ae[jr]))break e;if((re||q)&&(q=K.window===K?K:(q=K.ownerDocument)?q.defaultView||q.parentWindow:window,re?(ae=a.relatedTarget||a.toElement,re=F,ae=ae?fs(ae):null,ae!==null&&(mt=Bn(ae),ae!==mt||ae.tag!==5&&ae.tag!==6)&&(ae=null)):(re=null,ae=F),re!==ae)){if(ue=Ys,J="onMouseLeave",M="onMouseEnter",D="mouse",(n==="pointerout"||n==="pointerover")&&(ue=E,J="onPointerLeave",M="onPointerEnter",D="pointer"),mt=re==null?q:oo(re),b=ae==null?q:oo(ae),q=new ue(J,D+"leave",re,a,K),q.target=mt,q.relatedTarget=b,J=null,fs(K)===F&&(ue=new ue(M,D+"enter",ae,a,K),ue.target=b,ue.relatedTarget=mt,J=ue),mt=J,re&&ae)t:{for(ue=re,M=ae,D=0,b=ue;b;b=io(b))D++;for(b=0,J=M;J;J=io(J))b++;for(;0<D-b;)ue=io(ue),D--;for(;0<b-D;)M=io(M),b--;for(;D--;){if(ue===M||M!==null&&ue===M.alternate)break t;ue=io(ue),M=io(M)}ue=null}else ue=null;re!==null&&cp(Q,q,re,ue,!1),ae!==null&&mt!==null&&cp(Q,mt,ae,ue,!0)}}e:{if(q=F?oo(F):window,re=q.nodeName&&q.nodeName.toLowerCase(),re==="select"||re==="input"&&q.type==="file")var ce=_E;else if($f(q))if(Wf)ce=TE;else{ce=EE;var _e=vE}else(re=q.nodeName)&&re.toLowerCase()==="input"&&(q.type==="checkbox"||q.type==="radio")&&(ce=wE);if(ce&&(ce=ce(n,F))){Hf(Q,ce,a,K);break e}_e&&_e(n,q,F),n==="focusout"&&(_e=q._wrapperState)&&_e.controlled&&q.type==="number"&&ri(q,"number",q.value)}switch(_e=F?oo(F):window,n){case"focusin":($f(_e)||_e.contentEditable==="true")&&(no=_e,jc=F,la=null);break;case"focusout":la=jc=no=null;break;case"mousedown":zc=!0;break;case"contextmenu":case"mouseup":case"dragend":zc=!1,Zf(Q,a,K);break;case"selectionchange":if(AE)break;case"keydown":case"keyup":Zf(Q,a,K)}var ve;if(yt)e:{switch(n){case"compositionstart":var Te="onCompositionStart";break e;case"compositionend":Te="onCompositionEnd";break e;case"compositionupdate":Te="onCompositionUpdate";break e}Te=void 0}else to?zf(n,a)&&(Te="onCompositionEnd"):n==="keydown"&&a.keyCode===229&&(Te="onCompositionStart");Te&&(ds&&a.locale!=="ko"&&(to||Te!=="onCompositionStart"?Te==="onCompositionEnd"&&to&&(ve=ta()):(_n=K,qs="value"in _n?_n.value:_n.textContent,to=!0)),_e=xl(F,Te),0<_e.length&&(Te=new ia(Te,n,null,a,K),Q.push({event:Te,listeners:_e}),ve?Te.data=ve:(ve=Bf(a),ve!==null&&(Te.data=ve)))),(ve=vn?pE(n,a):mE(n,a))&&(F=xl(F,"onBeforeInput"),0<F.length&&(K=new ia("onBeforeInput","beforeinput",null,a,K),Q.push({event:K,listeners:F}),K.data=ve))}lp(Q,r)})}function ha(n,r,a){return{instance:n,listener:r,currentTarget:a}}function xl(n,r){for(var a=r+"Capture",c=[];n!==null;){var d=n,p=d.stateNode;d.tag===5&&p!==null&&(d=p,p=Xe(n,a),p!=null&&c.unshift(ha(n,p,d)),p=Xe(n,r),p!=null&&c.push(ha(n,p,d))),n=n.return}return c}function io(n){if(n===null)return null;do n=n.return;while(n&&n.tag!==5);return n||null}function cp(n,r,a,c,d){for(var p=r._reactName,v=[];a!==null&&a!==c;){var S=a,P=S.alternate,F=S.stateNode;if(P!==null&&P===c)break;S.tag===5&&F!==null&&(S=F,d?(P=Xe(a,p),P!=null&&v.unshift(ha(a,P,S))):d||(P=Xe(a,p),P!=null&&v.push(ha(a,P,S)))),a=a.return}v.length!==0&&n.push({event:r,listeners:v})}var kE=/\r\n?/g,NE=/\u0000|\uFFFD/g;function hp(n){return(typeof n=="string"?n:""+n).replace(kE,`
`).replace(NE,"")}function Vl(n,r,a){if(r=hp(r),hp(n)!==r&&a)throw Error(t(425))}function Ll(){}var Gc=null,Kc=null;function Qc(n,r){return n==="textarea"||n==="noscript"||typeof r.children=="string"||typeof r.children=="number"||typeof r.dangerouslySetInnerHTML=="object"&&r.dangerouslySetInnerHTML!==null&&r.dangerouslySetInnerHTML.__html!=null}var Yc=typeof setTimeout=="function"?setTimeout:void 0,DE=typeof clearTimeout=="function"?clearTimeout:void 0,dp=typeof Promise=="function"?Promise:void 0,OE=typeof queueMicrotask=="function"?queueMicrotask:typeof dp<"u"?function(n){return dp.resolve(null).then(n).catch(xE)}:Yc;function xE(n){setTimeout(function(){throw n})}function Xc(n,r){var a=r,c=0;do{var d=a.nextSibling;if(n.removeChild(a),d&&d.nodeType===8)if(a=d.data,a==="/$"){if(c===0){n.removeChild(d),Gn(r);return}c--}else a!=="$"&&a!=="$?"&&a!=="$!"||c++;a=d}while(a);Gn(r)}function vi(n){for(;n!=null;n=n.nextSibling){var r=n.nodeType;if(r===1||r===3)break;if(r===8){if(r=n.data,r==="$"||r==="$!"||r==="$?")break;if(r==="/$")return null}}return n}function fp(n){n=n.previousSibling;for(var r=0;n;){if(n.nodeType===8){var a=n.data;if(a==="$"||a==="$!"||a==="$?"){if(r===0)return n;r--}else a==="/$"&&r++}n=n.previousSibling}return null}var so=Math.random().toString(36).slice(2),pr="__reactFiber$"+so,da="__reactProps$"+so,jr="__reactContainer$"+so,Jc="__reactEvents$"+so,VE="__reactListeners$"+so,LE="__reactHandles$"+so;function fs(n){var r=n[pr];if(r)return r;for(var a=n.parentNode;a;){if(r=a[jr]||a[pr]){if(a=r.alternate,r.child!==null||a!==null&&a.child!==null)for(n=fp(n);n!==null;){if(a=n[pr])return a;n=fp(n)}return r}n=a,a=n.parentNode}return null}function fa(n){return n=n[pr]||n[jr],!n||n.tag!==5&&n.tag!==6&&n.tag!==13&&n.tag!==3?null:n}function oo(n){if(n.tag===5||n.tag===6)return n.stateNode;throw Error(t(33))}function Ml(n){return n[da]||null}var Zc=[],ao=-1;function Ei(n){return{current:n}}function tt(n){0>ao||(n.current=Zc[ao],Zc[ao]=null,ao--)}function Ze(n,r){ao++,Zc[ao]=n.current,n.current=r}var wi={},Bt=Ei(wi),an=Ei(!1),ps=wi;function lo(n,r){var a=n.type.contextTypes;if(!a)return wi;var c=n.stateNode;if(c&&c.__reactInternalMemoizedUnmaskedChildContext===r)return c.__reactInternalMemoizedMaskedChildContext;var d={},p;for(p in a)d[p]=r[p];return c&&(n=n.stateNode,n.__reactInternalMemoizedUnmaskedChildContext=r,n.__reactInternalMemoizedMaskedChildContext=d),d}function ln(n){return n=n.childContextTypes,n!=null}function bl(){tt(an),tt(Bt)}function pp(n,r,a){if(Bt.current!==wi)throw Error(t(168));Ze(Bt,r),Ze(an,a)}function mp(n,r,a){var c=n.stateNode;if(r=r.childContextTypes,typeof c.getChildContext!="function")return a;c=c.getChildContext();for(var d in c)if(!(d in r))throw Error(t(108,Ne(n)||"Unknown",d));return ne({},a,c)}function Fl(n){return n=(n=n.stateNode)&&n.__reactInternalMemoizedMergedChildContext||wi,ps=Bt.current,Ze(Bt,n),Ze(an,an.current),!0}function gp(n,r,a){var c=n.stateNode;if(!c)throw Error(t(169));a?(n=mp(n,r,ps),c.__reactInternalMemoizedMergedChildContext=n,tt(an),tt(Bt),Ze(Bt,n)):tt(an),Ze(an,a)}var zr=null,Ul=!1,eh=!1;function yp(n){zr===null?zr=[n]:zr.push(n)}function ME(n){Ul=!0,yp(n)}function Ti(){if(!eh&&zr!==null){eh=!0;var n=0,r=Me;try{var a=zr;for(Me=1;n<a.length;n++){var c=a[n];do c=c(!0);while(c!==null)}zr=null,Ul=!1}catch(d){throw zr!==null&&(zr=zr.slice(n+1)),zs(ss,Ti),d}finally{Me=r,eh=!1}}return null}var uo=[],co=0,jl=null,zl=0,On=[],xn=0,ms=null,Br=1,$r="";function gs(n,r){uo[co++]=zl,uo[co++]=jl,jl=n,zl=r}function _p(n,r,a){On[xn++]=Br,On[xn++]=$r,On[xn++]=ms,ms=n;var c=Br;n=$r;var d=32-Xt(c)-1;c&=~(1<<d),a+=1;var p=32-Xt(r)+d;if(30<p){var v=d-d%5;p=(c&(1<<v)-1).toString(32),c>>=v,d-=v,Br=1<<32-Xt(r)+d|a<<d|c,$r=p+n}else Br=1<<p|a<<d|c,$r=n}function th(n){n.return!==null&&(gs(n,1),_p(n,1,0))}function nh(n){for(;n===jl;)jl=uo[--co],uo[co]=null,zl=uo[--co],uo[co]=null;for(;n===ms;)ms=On[--xn],On[xn]=null,$r=On[--xn],On[xn]=null,Br=On[--xn],On[xn]=null}var En=null,wn=null,at=!1,Yn=null;function vp(n,r){var a=bn(5,null,null,0);a.elementType="DELETED",a.stateNode=r,a.return=n,r=n.deletions,r===null?(n.deletions=[a],n.flags|=16):r.push(a)}function Ep(n,r){switch(n.tag){case 5:var a=n.type;return r=r.nodeType!==1||a.toLowerCase()!==r.nodeName.toLowerCase()?null:r,r!==null?(n.stateNode=r,En=n,wn=vi(r.firstChild),!0):!1;case 6:return r=n.pendingProps===""||r.nodeType!==3?null:r,r!==null?(n.stateNode=r,En=n,wn=null,!0):!1;case 13:return r=r.nodeType!==8?null:r,r!==null?(a=ms!==null?{id:Br,overflow:$r}:null,n.memoizedState={dehydrated:r,treeContext:a,retryLane:1073741824},a=bn(18,null,null,0),a.stateNode=r,a.return=n,n.child=a,En=n,wn=null,!0):!1;default:return!1}}function rh(n){return(n.mode&1)!==0&&(n.flags&128)===0}function ih(n){if(at){var r=wn;if(r){var a=r;if(!Ep(n,r)){if(rh(n))throw Error(t(418));r=vi(a.nextSibling);var c=En;r&&Ep(n,r)?vp(c,a):(n.flags=n.flags&-4097|2,at=!1,En=n)}}else{if(rh(n))throw Error(t(418));n.flags=n.flags&-4097|2,at=!1,En=n}}}function wp(n){for(n=n.return;n!==null&&n.tag!==5&&n.tag!==3&&n.tag!==13;)n=n.return;En=n}function Bl(n){if(n!==En)return!1;if(!at)return wp(n),at=!0,!1;var r;if((r=n.tag!==3)&&!(r=n.tag!==5)&&(r=n.type,r=r!=="head"&&r!=="body"&&!Qc(n.type,n.memoizedProps)),r&&(r=wn)){if(rh(n))throw Tp(),Error(t(418));for(;r;)vp(n,r),r=vi(r.nextSibling)}if(wp(n),n.tag===13){if(n=n.memoizedState,n=n!==null?n.dehydrated:null,!n)throw Error(t(317));e:{for(n=n.nextSibling,r=0;n;){if(n.nodeType===8){var a=n.data;if(a==="/$"){if(r===0){wn=vi(n.nextSibling);break e}r--}else a!=="$"&&a!=="$!"&&a!=="$?"||r++}n=n.nextSibling}wn=null}}else wn=En?vi(n.stateNode.nextSibling):null;return!0}function Tp(){for(var n=wn;n;)n=vi(n.nextSibling)}function ho(){wn=En=null,at=!1}function sh(n){Yn===null?Yn=[n]:Yn.push(n)}var bE=me.ReactCurrentBatchConfig;function pa(n,r,a){if(n=a.ref,n!==null&&typeof n!="function"&&typeof n!="object"){if(a._owner){if(a=a._owner,a){if(a.tag!==1)throw Error(t(309));var c=a.stateNode}if(!c)throw Error(t(147,n));var d=c,p=""+n;return r!==null&&r.ref!==null&&typeof r.ref=="function"&&r.ref._stringRef===p?r.ref:(r=function(v){var S=d.refs;v===null?delete S[p]:S[p]=v},r._stringRef=p,r)}if(typeof n!="string")throw Error(t(284));if(!a._owner)throw Error(t(290,n))}return n}function $l(n,r){throw n=Object.prototype.toString.call(r),Error(t(31,n==="[object Object]"?"object with keys {"+Object.keys(r).join(", ")+"}":n))}function Ip(n){var r=n._init;return r(n._payload)}function Sp(n){function r(M,D){if(n){var b=M.deletions;b===null?(M.deletions=[D],M.flags|=16):b.push(D)}}function a(M,D){if(!n)return null;for(;D!==null;)r(M,D),D=D.sibling;return null}function c(M,D){for(M=new Map;D!==null;)D.key!==null?M.set(D.key,D):M.set(D.index,D),D=D.sibling;return M}function d(M,D){return M=Ni(M,D),M.index=0,M.sibling=null,M}function p(M,D,b){return M.index=b,n?(b=M.alternate,b!==null?(b=b.index,b<D?(M.flags|=2,D):b):(M.flags|=2,D)):(M.flags|=1048576,D)}function v(M){return n&&M.alternate===null&&(M.flags|=2),M}function S(M,D,b,J){return D===null||D.tag!==6?(D=Yh(b,M.mode,J),D.return=M,D):(D=d(D,b),D.return=M,D)}function P(M,D,b,J){var ce=b.type;return ce===N?K(M,D,b.props.children,J,b.key):D!==null&&(D.elementType===ce||typeof ce=="object"&&ce!==null&&ce.$$typeof===it&&Ip(ce)===D.type)?(J=d(D,b.props),J.ref=pa(M,D,b),J.return=M,J):(J=fu(b.type,b.key,b.props,null,M.mode,J),J.ref=pa(M,D,b),J.return=M,J)}function F(M,D,b,J){return D===null||D.tag!==4||D.stateNode.containerInfo!==b.containerInfo||D.stateNode.implementation!==b.implementation?(D=Xh(b,M.mode,J),D.return=M,D):(D=d(D,b.children||[]),D.return=M,D)}function K(M,D,b,J,ce){return D===null||D.tag!==7?(D=Ss(b,M.mode,J,ce),D.return=M,D):(D=d(D,b),D.return=M,D)}function Q(M,D,b){if(typeof D=="string"&&D!==""||typeof D=="number")return D=Yh(""+D,M.mode,b),D.return=M,D;if(typeof D=="object"&&D!==null){switch(D.$$typeof){case qe:return b=fu(D.type,D.key,D.props,null,M.mode,b),b.ref=pa(M,null,D),b.return=M,b;case pe:return D=Xh(D,M.mode,b),D.return=M,D;case it:var J=D._init;return Q(M,J(D._payload),b)}if(mn(D)||fe(D))return D=Ss(D,M.mode,b,null),D.return=M,D;$l(M,D)}return null}function q(M,D,b,J){var ce=D!==null?D.key:null;if(typeof b=="string"&&b!==""||typeof b=="number")return ce!==null?null:S(M,D,""+b,J);if(typeof b=="object"&&b!==null){switch(b.$$typeof){case qe:return b.key===ce?P(M,D,b,J):null;case pe:return b.key===ce?F(M,D,b,J):null;case it:return ce=b._init,q(M,D,ce(b._payload),J)}if(mn(b)||fe(b))return ce!==null?null:K(M,D,b,J,null);$l(M,b)}return null}function re(M,D,b,J,ce){if(typeof J=="string"&&J!==""||typeof J=="number")return M=M.get(b)||null,S(D,M,""+J,ce);if(typeof J=="object"&&J!==null){switch(J.$$typeof){case qe:return M=M.get(J.key===null?b:J.key)||null,P(D,M,J,ce);case pe:return M=M.get(J.key===null?b:J.key)||null,F(D,M,J,ce);case it:var _e=J._init;return re(M,D,b,_e(J._payload),ce)}if(mn(J)||fe(J))return M=M.get(b)||null,K(D,M,J,ce,null);$l(D,J)}return null}function ae(M,D,b,J){for(var ce=null,_e=null,ve=D,Te=D=0,Dt=null;ve!==null&&Te<b.length;Te++){ve.index>Te?(Dt=ve,ve=null):Dt=ve.sibling;var We=q(M,ve,b[Te],J);if(We===null){ve===null&&(ve=Dt);break}n&&ve&&We.alternate===null&&r(M,ve),D=p(We,D,Te),_e===null?ce=We:_e.sibling=We,_e=We,ve=Dt}if(Te===b.length)return a(M,ve),at&&gs(M,Te),ce;if(ve===null){for(;Te<b.length;Te++)ve=Q(M,b[Te],J),ve!==null&&(D=p(ve,D,Te),_e===null?ce=ve:_e.sibling=ve,_e=ve);return at&&gs(M,Te),ce}for(ve=c(M,ve);Te<b.length;Te++)Dt=re(ve,M,Te,b[Te],J),Dt!==null&&(n&&Dt.alternate!==null&&ve.delete(Dt.key===null?Te:Dt.key),D=p(Dt,D,Te),_e===null?ce=Dt:_e.sibling=Dt,_e=Dt);return n&&ve.forEach(function(Di){return r(M,Di)}),at&&gs(M,Te),ce}function ue(M,D,b,J){var ce=fe(b);if(typeof ce!="function")throw Error(t(150));if(b=ce.call(b),b==null)throw Error(t(151));for(var _e=ce=null,ve=D,Te=D=0,Dt=null,We=b.next();ve!==null&&!We.done;Te++,We=b.next()){ve.index>Te?(Dt=ve,ve=null):Dt=ve.sibling;var Di=q(M,ve,We.value,J);if(Di===null){ve===null&&(ve=Dt);break}n&&ve&&Di.alternate===null&&r(M,ve),D=p(Di,D,Te),_e===null?ce=Di:_e.sibling=Di,_e=Di,ve=Dt}if(We.done)return a(M,ve),at&&gs(M,Te),ce;if(ve===null){for(;!We.done;Te++,We=b.next())We=Q(M,We.value,J),We!==null&&(D=p(We,D,Te),_e===null?ce=We:_e.sibling=We,_e=We);return at&&gs(M,Te),ce}for(ve=c(M,ve);!We.done;Te++,We=b.next())We=re(ve,M,Te,We.value,J),We!==null&&(n&&We.alternate!==null&&ve.delete(We.key===null?Te:We.key),D=p(We,D,Te),_e===null?ce=We:_e.sibling=We,_e=We);return n&&ve.forEach(function(gw){return r(M,gw)}),at&&gs(M,Te),ce}function mt(M,D,b,J){if(typeof b=="object"&&b!==null&&b.type===N&&b.key===null&&(b=b.props.children),typeof b=="object"&&b!==null){switch(b.$$typeof){case qe:e:{for(var ce=b.key,_e=D;_e!==null;){if(_e.key===ce){if(ce=b.type,ce===N){if(_e.tag===7){a(M,_e.sibling),D=d(_e,b.props.children),D.return=M,M=D;break e}}else if(_e.elementType===ce||typeof ce=="object"&&ce!==null&&ce.$$typeof===it&&Ip(ce)===_e.type){a(M,_e.sibling),D=d(_e,b.props),D.ref=pa(M,_e,b),D.return=M,M=D;break e}a(M,_e);break}else r(M,_e);_e=_e.sibling}b.type===N?(D=Ss(b.props.children,M.mode,J,b.key),D.return=M,M=D):(J=fu(b.type,b.key,b.props,null,M.mode,J),J.ref=pa(M,D,b),J.return=M,M=J)}return v(M);case pe:e:{for(_e=b.key;D!==null;){if(D.key===_e)if(D.tag===4&&D.stateNode.containerInfo===b.containerInfo&&D.stateNode.implementation===b.implementation){a(M,D.sibling),D=d(D,b.children||[]),D.return=M,M=D;break e}else{a(M,D);break}else r(M,D);D=D.sibling}D=Xh(b,M.mode,J),D.return=M,M=D}return v(M);case it:return _e=b._init,mt(M,D,_e(b._payload),J)}if(mn(b))return ae(M,D,b,J);if(fe(b))return ue(M,D,b,J);$l(M,b)}return typeof b=="string"&&b!==""||typeof b=="number"?(b=""+b,D!==null&&D.tag===6?(a(M,D.sibling),D=d(D,b),D.return=M,M=D):(a(M,D),D=Yh(b,M.mode,J),D.return=M,M=D),v(M)):a(M,D)}return mt}var fo=Sp(!0),Ap=Sp(!1),Hl=Ei(null),Wl=null,po=null,oh=null;function ah(){oh=po=Wl=null}function lh(n){var r=Hl.current;tt(Hl),n._currentValue=r}function uh(n,r,a){for(;n!==null;){var c=n.alternate;if((n.childLanes&r)!==r?(n.childLanes|=r,c!==null&&(c.childLanes|=r)):c!==null&&(c.childLanes&r)!==r&&(c.childLanes|=r),n===a)break;n=n.return}}function mo(n,r){Wl=n,oh=po=null,n=n.dependencies,n!==null&&n.firstContext!==null&&((n.lanes&r)!==0&&(un=!0),n.firstContext=null)}function Vn(n){var r=n._currentValue;if(oh!==n)if(n={context:n,memoizedValue:r,next:null},po===null){if(Wl===null)throw Error(t(308));po=n,Wl.dependencies={lanes:0,firstContext:n}}else po=po.next=n;return r}var ys=null;function ch(n){ys===null?ys=[n]:ys.push(n)}function Rp(n,r,a,c){var d=r.interleaved;return d===null?(a.next=a,ch(r)):(a.next=d.next,d.next=a),r.interleaved=a,Hr(n,c)}function Hr(n,r){n.lanes|=r;var a=n.alternate;for(a!==null&&(a.lanes|=r),a=n,n=n.return;n!==null;)n.childLanes|=r,a=n.alternate,a!==null&&(a.childLanes|=r),a=n,n=n.return;return a.tag===3?a.stateNode:null}var Ii=!1;function hh(n){n.updateQueue={baseState:n.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function Cp(n,r){n=n.updateQueue,r.updateQueue===n&&(r.updateQueue={baseState:n.baseState,firstBaseUpdate:n.firstBaseUpdate,lastBaseUpdate:n.lastBaseUpdate,shared:n.shared,effects:n.effects})}function Wr(n,r){return{eventTime:n,lane:r,tag:0,payload:null,callback:null,next:null}}function Si(n,r,a){var c=n.updateQueue;if(c===null)return null;if(c=c.shared,($e&2)!==0){var d=c.pending;return d===null?r.next=r:(r.next=d.next,d.next=r),c.pending=r,Hr(n,a)}return d=c.interleaved,d===null?(r.next=r,ch(c)):(r.next=d.next,d.next=r),c.interleaved=r,Hr(n,a)}function ql(n,r,a){if(r=r.updateQueue,r!==null&&(r=r.shared,(a&4194240)!==0)){var c=r.lanes;c&=n.pendingLanes,a|=c,r.lanes=a,fi(n,a)}}function Pp(n,r){var a=n.updateQueue,c=n.alternate;if(c!==null&&(c=c.updateQueue,a===c)){var d=null,p=null;if(a=a.firstBaseUpdate,a!==null){do{var v={eventTime:a.eventTime,lane:a.lane,tag:a.tag,payload:a.payload,callback:a.callback,next:null};p===null?d=p=v:p=p.next=v,a=a.next}while(a!==null);p===null?d=p=r:p=p.next=r}else d=p=r;a={baseState:c.baseState,firstBaseUpdate:d,lastBaseUpdate:p,shared:c.shared,effects:c.effects},n.updateQueue=a;return}n=a.lastBaseUpdate,n===null?a.firstBaseUpdate=r:n.next=r,a.lastBaseUpdate=r}function Gl(n,r,a,c){var d=n.updateQueue;Ii=!1;var p=d.firstBaseUpdate,v=d.lastBaseUpdate,S=d.shared.pending;if(S!==null){d.shared.pending=null;var P=S,F=P.next;P.next=null,v===null?p=F:v.next=F,v=P;var K=n.alternate;K!==null&&(K=K.updateQueue,S=K.lastBaseUpdate,S!==v&&(S===null?K.firstBaseUpdate=F:S.next=F,K.lastBaseUpdate=P))}if(p!==null){var Q=d.baseState;v=0,K=F=P=null,S=p;do{var q=S.lane,re=S.eventTime;if((c&q)===q){K!==null&&(K=K.next={eventTime:re,lane:0,tag:S.tag,payload:S.payload,callback:S.callback,next:null});e:{var ae=n,ue=S;switch(q=r,re=a,ue.tag){case 1:if(ae=ue.payload,typeof ae=="function"){Q=ae.call(re,Q,q);break e}Q=ae;break e;case 3:ae.flags=ae.flags&-65537|128;case 0:if(ae=ue.payload,q=typeof ae=="function"?ae.call(re,Q,q):ae,q==null)break e;Q=ne({},Q,q);break e;case 2:Ii=!0}}S.callback!==null&&S.lane!==0&&(n.flags|=64,q=d.effects,q===null?d.effects=[S]:q.push(S))}else re={eventTime:re,lane:q,tag:S.tag,payload:S.payload,callback:S.callback,next:null},K===null?(F=K=re,P=Q):K=K.next=re,v|=q;if(S=S.next,S===null){if(S=d.shared.pending,S===null)break;q=S,S=q.next,q.next=null,d.lastBaseUpdate=q,d.shared.pending=null}}while(!0);if(K===null&&(P=Q),d.baseState=P,d.firstBaseUpdate=F,d.lastBaseUpdate=K,r=d.shared.interleaved,r!==null){d=r;do v|=d.lane,d=d.next;while(d!==r)}else p===null&&(d.shared.lanes=0);Es|=v,n.lanes=v,n.memoizedState=Q}}function kp(n,r,a){if(n=r.effects,r.effects=null,n!==null)for(r=0;r<n.length;r++){var c=n[r],d=c.callback;if(d!==null){if(c.callback=null,c=a,typeof d!="function")throw Error(t(191,d));d.call(c)}}}var ma={},mr=Ei(ma),ga=Ei(ma),ya=Ei(ma);function _s(n){if(n===ma)throw Error(t(174));return n}function dh(n,r){switch(Ze(ya,r),Ze(ga,n),Ze(mr,ma),n=r.nodeType,n){case 9:case 11:r=(r=r.documentElement)?r.namespaceURI:lt(null,"");break;default:n=n===8?r.parentNode:r,r=n.namespaceURI||null,n=n.tagName,r=lt(r,n)}tt(mr),Ze(mr,r)}function go(){tt(mr),tt(ga),tt(ya)}function Np(n){_s(ya.current);var r=_s(mr.current),a=lt(r,n.type);r!==a&&(Ze(ga,n),Ze(mr,a))}function fh(n){ga.current===n&&(tt(mr),tt(ga))}var ut=Ei(0);function Kl(n){for(var r=n;r!==null;){if(r.tag===13){var a=r.memoizedState;if(a!==null&&(a=a.dehydrated,a===null||a.data==="$?"||a.data==="$!"))return r}else if(r.tag===19&&r.memoizedProps.revealOrder!==void 0){if((r.flags&128)!==0)return r}else if(r.child!==null){r.child.return=r,r=r.child;continue}if(r===n)break;for(;r.sibling===null;){if(r.return===null||r.return===n)return null;r=r.return}r.sibling.return=r.return,r=r.sibling}return null}var ph=[];function mh(){for(var n=0;n<ph.length;n++)ph[n]._workInProgressVersionPrimary=null;ph.length=0}var Ql=me.ReactCurrentDispatcher,gh=me.ReactCurrentBatchConfig,vs=0,ct=null,St=null,kt=null,Yl=!1,_a=!1,va=0,FE=0;function $t(){throw Error(t(321))}function yh(n,r){if(r===null)return!1;for(var a=0;a<r.length&&a<n.length;a++)if(!Qn(n[a],r[a]))return!1;return!0}function _h(n,r,a,c,d,p){if(vs=p,ct=r,r.memoizedState=null,r.updateQueue=null,r.lanes=0,Ql.current=n===null||n.memoizedState===null?BE:$E,n=a(c,d),_a){p=0;do{if(_a=!1,va=0,25<=p)throw Error(t(301));p+=1,kt=St=null,r.updateQueue=null,Ql.current=HE,n=a(c,d)}while(_a)}if(Ql.current=Zl,r=St!==null&&St.next!==null,vs=0,kt=St=ct=null,Yl=!1,r)throw Error(t(300));return n}function vh(){var n=va!==0;return va=0,n}function gr(){var n={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return kt===null?ct.memoizedState=kt=n:kt=kt.next=n,kt}function Ln(){if(St===null){var n=ct.alternate;n=n!==null?n.memoizedState:null}else n=St.next;var r=kt===null?ct.memoizedState:kt.next;if(r!==null)kt=r,St=n;else{if(n===null)throw Error(t(310));St=n,n={memoizedState:St.memoizedState,baseState:St.baseState,baseQueue:St.baseQueue,queue:St.queue,next:null},kt===null?ct.memoizedState=kt=n:kt=kt.next=n}return kt}function Ea(n,r){return typeof r=="function"?r(n):r}function Eh(n){var r=Ln(),a=r.queue;if(a===null)throw Error(t(311));a.lastRenderedReducer=n;var c=St,d=c.baseQueue,p=a.pending;if(p!==null){if(d!==null){var v=d.next;d.next=p.next,p.next=v}c.baseQueue=d=p,a.pending=null}if(d!==null){p=d.next,c=c.baseState;var S=v=null,P=null,F=p;do{var K=F.lane;if((vs&K)===K)P!==null&&(P=P.next={lane:0,action:F.action,hasEagerState:F.hasEagerState,eagerState:F.eagerState,next:null}),c=F.hasEagerState?F.eagerState:n(c,F.action);else{var Q={lane:K,action:F.action,hasEagerState:F.hasEagerState,eagerState:F.eagerState,next:null};P===null?(S=P=Q,v=c):P=P.next=Q,ct.lanes|=K,Es|=K}F=F.next}while(F!==null&&F!==p);P===null?v=c:P.next=S,Qn(c,r.memoizedState)||(un=!0),r.memoizedState=c,r.baseState=v,r.baseQueue=P,a.lastRenderedState=c}if(n=a.interleaved,n!==null){d=n;do p=d.lane,ct.lanes|=p,Es|=p,d=d.next;while(d!==n)}else d===null&&(a.lanes=0);return[r.memoizedState,a.dispatch]}function wh(n){var r=Ln(),a=r.queue;if(a===null)throw Error(t(311));a.lastRenderedReducer=n;var c=a.dispatch,d=a.pending,p=r.memoizedState;if(d!==null){a.pending=null;var v=d=d.next;do p=n(p,v.action),v=v.next;while(v!==d);Qn(p,r.memoizedState)||(un=!0),r.memoizedState=p,r.baseQueue===null&&(r.baseState=p),a.lastRenderedState=p}return[p,c]}function Dp(){}function Op(n,r){var a=ct,c=Ln(),d=r(),p=!Qn(c.memoizedState,d);if(p&&(c.memoizedState=d,un=!0),c=c.queue,Th(Lp.bind(null,a,c,n),[n]),c.getSnapshot!==r||p||kt!==null&&kt.memoizedState.tag&1){if(a.flags|=2048,wa(9,Vp.bind(null,a,c,d,r),void 0,null),Nt===null)throw Error(t(349));(vs&30)!==0||xp(a,r,d)}return d}function xp(n,r,a){n.flags|=16384,n={getSnapshot:r,value:a},r=ct.updateQueue,r===null?(r={lastEffect:null,stores:null},ct.updateQueue=r,r.stores=[n]):(a=r.stores,a===null?r.stores=[n]:a.push(n))}function Vp(n,r,a,c){r.value=a,r.getSnapshot=c,Mp(r)&&bp(n)}function Lp(n,r,a){return a(function(){Mp(r)&&bp(n)})}function Mp(n){var r=n.getSnapshot;n=n.value;try{var a=r();return!Qn(n,a)}catch{return!0}}function bp(n){var r=Hr(n,1);r!==null&&er(r,n,1,-1)}function Fp(n){var r=gr();return typeof n=="function"&&(n=n()),r.memoizedState=r.baseState=n,n={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:Ea,lastRenderedState:n},r.queue=n,n=n.dispatch=zE.bind(null,ct,n),[r.memoizedState,n]}function wa(n,r,a,c){return n={tag:n,create:r,destroy:a,deps:c,next:null},r=ct.updateQueue,r===null?(r={lastEffect:null,stores:null},ct.updateQueue=r,r.lastEffect=n.next=n):(a=r.lastEffect,a===null?r.lastEffect=n.next=n:(c=a.next,a.next=n,n.next=c,r.lastEffect=n)),n}function Up(){return Ln().memoizedState}function Xl(n,r,a,c){var d=gr();ct.flags|=n,d.memoizedState=wa(1|r,a,void 0,c===void 0?null:c)}function Jl(n,r,a,c){var d=Ln();c=c===void 0?null:c;var p=void 0;if(St!==null){var v=St.memoizedState;if(p=v.destroy,c!==null&&yh(c,v.deps)){d.memoizedState=wa(r,a,p,c);return}}ct.flags|=n,d.memoizedState=wa(1|r,a,p,c)}function jp(n,r){return Xl(8390656,8,n,r)}function Th(n,r){return Jl(2048,8,n,r)}function zp(n,r){return Jl(4,2,n,r)}function Bp(n,r){return Jl(4,4,n,r)}function $p(n,r){if(typeof r=="function")return n=n(),r(n),function(){r(null)};if(r!=null)return n=n(),r.current=n,function(){r.current=null}}function Hp(n,r,a){return a=a!=null?a.concat([n]):null,Jl(4,4,$p.bind(null,r,n),a)}function Ih(){}function Wp(n,r){var a=Ln();r=r===void 0?null:r;var c=a.memoizedState;return c!==null&&r!==null&&yh(r,c[1])?c[0]:(a.memoizedState=[n,r],n)}function qp(n,r){var a=Ln();r=r===void 0?null:r;var c=a.memoizedState;return c!==null&&r!==null&&yh(r,c[1])?c[0]:(n=n(),a.memoizedState=[n,r],n)}function Gp(n,r,a){return(vs&21)===0?(n.baseState&&(n.baseState=!1,un=!0),n.memoizedState=a):(Qn(a,r)||(a=ls(),ct.lanes|=a,Es|=a,n.baseState=!0),r)}function UE(n,r){var a=Me;Me=a!==0&&4>a?a:4,n(!0);var c=gh.transition;gh.transition={};try{n(!1),r()}finally{Me=a,gh.transition=c}}function Kp(){return Ln().memoizedState}function jE(n,r,a){var c=Pi(n);if(a={lane:c,action:a,hasEagerState:!1,eagerState:null,next:null},Qp(n))Yp(r,a);else if(a=Rp(n,r,a,c),a!==null){var d=en();er(a,n,c,d),Xp(a,r,c)}}function zE(n,r,a){var c=Pi(n),d={lane:c,action:a,hasEagerState:!1,eagerState:null,next:null};if(Qp(n))Yp(r,d);else{var p=n.alternate;if(n.lanes===0&&(p===null||p.lanes===0)&&(p=r.lastRenderedReducer,p!==null))try{var v=r.lastRenderedState,S=p(v,a);if(d.hasEagerState=!0,d.eagerState=S,Qn(S,v)){var P=r.interleaved;P===null?(d.next=d,ch(r)):(d.next=P.next,P.next=d),r.interleaved=d;return}}catch{}finally{}a=Rp(n,r,d,c),a!==null&&(d=en(),er(a,n,c,d),Xp(a,r,c))}}function Qp(n){var r=n.alternate;return n===ct||r!==null&&r===ct}function Yp(n,r){_a=Yl=!0;var a=n.pending;a===null?r.next=r:(r.next=a.next,a.next=r),n.pending=r}function Xp(n,r,a){if((a&4194240)!==0){var c=r.lanes;c&=n.pendingLanes,a|=c,r.lanes=a,fi(n,a)}}var Zl={readContext:Vn,useCallback:$t,useContext:$t,useEffect:$t,useImperativeHandle:$t,useInsertionEffect:$t,useLayoutEffect:$t,useMemo:$t,useReducer:$t,useRef:$t,useState:$t,useDebugValue:$t,useDeferredValue:$t,useTransition:$t,useMutableSource:$t,useSyncExternalStore:$t,useId:$t,unstable_isNewReconciler:!1},BE={readContext:Vn,useCallback:function(n,r){return gr().memoizedState=[n,r===void 0?null:r],n},useContext:Vn,useEffect:jp,useImperativeHandle:function(n,r,a){return a=a!=null?a.concat([n]):null,Xl(4194308,4,$p.bind(null,r,n),a)},useLayoutEffect:function(n,r){return Xl(4194308,4,n,r)},useInsertionEffect:function(n,r){return Xl(4,2,n,r)},useMemo:function(n,r){var a=gr();return r=r===void 0?null:r,n=n(),a.memoizedState=[n,r],n},useReducer:function(n,r,a){var c=gr();return r=a!==void 0?a(r):r,c.memoizedState=c.baseState=r,n={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:n,lastRenderedState:r},c.queue=n,n=n.dispatch=jE.bind(null,ct,n),[c.memoizedState,n]},useRef:function(n){var r=gr();return n={current:n},r.memoizedState=n},useState:Fp,useDebugValue:Ih,useDeferredValue:function(n){return gr().memoizedState=n},useTransition:function(){var n=Fp(!1),r=n[0];return n=UE.bind(null,n[1]),gr().memoizedState=n,[r,n]},useMutableSource:function(){},useSyncExternalStore:function(n,r,a){var c=ct,d=gr();if(at){if(a===void 0)throw Error(t(407));a=a()}else{if(a=r(),Nt===null)throw Error(t(349));(vs&30)!==0||xp(c,r,a)}d.memoizedState=a;var p={value:a,getSnapshot:r};return d.queue=p,jp(Lp.bind(null,c,p,n),[n]),c.flags|=2048,wa(9,Vp.bind(null,c,p,a,r),void 0,null),a},useId:function(){var n=gr(),r=Nt.identifierPrefix;if(at){var a=$r,c=Br;a=(c&~(1<<32-Xt(c)-1)).toString(32)+a,r=":"+r+"R"+a,a=va++,0<a&&(r+="H"+a.toString(32)),r+=":"}else a=FE++,r=":"+r+"r"+a.toString(32)+":";return n.memoizedState=r},unstable_isNewReconciler:!1},$E={readContext:Vn,useCallback:Wp,useContext:Vn,useEffect:Th,useImperativeHandle:Hp,useInsertionEffect:zp,useLayoutEffect:Bp,useMemo:qp,useReducer:Eh,useRef:Up,useState:function(){return Eh(Ea)},useDebugValue:Ih,useDeferredValue:function(n){var r=Ln();return Gp(r,St.memoizedState,n)},useTransition:function(){var n=Eh(Ea)[0],r=Ln().memoizedState;return[n,r]},useMutableSource:Dp,useSyncExternalStore:Op,useId:Kp,unstable_isNewReconciler:!1},HE={readContext:Vn,useCallback:Wp,useContext:Vn,useEffect:Th,useImperativeHandle:Hp,useInsertionEffect:zp,useLayoutEffect:Bp,useMemo:qp,useReducer:wh,useRef:Up,useState:function(){return wh(Ea)},useDebugValue:Ih,useDeferredValue:function(n){var r=Ln();return St===null?r.memoizedState=n:Gp(r,St.memoizedState,n)},useTransition:function(){var n=wh(Ea)[0],r=Ln().memoizedState;return[n,r]},useMutableSource:Dp,useSyncExternalStore:Op,useId:Kp,unstable_isNewReconciler:!1};function Xn(n,r){if(n&&n.defaultProps){r=ne({},r),n=n.defaultProps;for(var a in n)r[a]===void 0&&(r[a]=n[a]);return r}return r}function Sh(n,r,a,c){r=n.memoizedState,a=a(c,r),a=a==null?r:ne({},r,a),n.memoizedState=a,n.lanes===0&&(n.updateQueue.baseState=a)}var eu={isMounted:function(n){return(n=n._reactInternals)?Bn(n)===n:!1},enqueueSetState:function(n,r,a){n=n._reactInternals;var c=en(),d=Pi(n),p=Wr(c,d);p.payload=r,a!=null&&(p.callback=a),r=Si(n,p,d),r!==null&&(er(r,n,d,c),ql(r,n,d))},enqueueReplaceState:function(n,r,a){n=n._reactInternals;var c=en(),d=Pi(n),p=Wr(c,d);p.tag=1,p.payload=r,a!=null&&(p.callback=a),r=Si(n,p,d),r!==null&&(er(r,n,d,c),ql(r,n,d))},enqueueForceUpdate:function(n,r){n=n._reactInternals;var a=en(),c=Pi(n),d=Wr(a,c);d.tag=2,r!=null&&(d.callback=r),r=Si(n,d,c),r!==null&&(er(r,n,c,a),ql(r,n,c))}};function Jp(n,r,a,c,d,p,v){return n=n.stateNode,typeof n.shouldComponentUpdate=="function"?n.shouldComponentUpdate(c,p,v):r.prototype&&r.prototype.isPureReactComponent?!aa(a,c)||!aa(d,p):!0}function Zp(n,r,a){var c=!1,d=wi,p=r.contextType;return typeof p=="object"&&p!==null?p=Vn(p):(d=ln(r)?ps:Bt.current,c=r.contextTypes,p=(c=c!=null)?lo(n,d):wi),r=new r(a,p),n.memoizedState=r.state!==null&&r.state!==void 0?r.state:null,r.updater=eu,n.stateNode=r,r._reactInternals=n,c&&(n=n.stateNode,n.__reactInternalMemoizedUnmaskedChildContext=d,n.__reactInternalMemoizedMaskedChildContext=p),r}function em(n,r,a,c){n=r.state,typeof r.componentWillReceiveProps=="function"&&r.componentWillReceiveProps(a,c),typeof r.UNSAFE_componentWillReceiveProps=="function"&&r.UNSAFE_componentWillReceiveProps(a,c),r.state!==n&&eu.enqueueReplaceState(r,r.state,null)}function Ah(n,r,a,c){var d=n.stateNode;d.props=a,d.state=n.memoizedState,d.refs={},hh(n);var p=r.contextType;typeof p=="object"&&p!==null?d.context=Vn(p):(p=ln(r)?ps:Bt.current,d.context=lo(n,p)),d.state=n.memoizedState,p=r.getDerivedStateFromProps,typeof p=="function"&&(Sh(n,r,p,a),d.state=n.memoizedState),typeof r.getDerivedStateFromProps=="function"||typeof d.getSnapshotBeforeUpdate=="function"||typeof d.UNSAFE_componentWillMount!="function"&&typeof d.componentWillMount!="function"||(r=d.state,typeof d.componentWillMount=="function"&&d.componentWillMount(),typeof d.UNSAFE_componentWillMount=="function"&&d.UNSAFE_componentWillMount(),r!==d.state&&eu.enqueueReplaceState(d,d.state,null),Gl(n,a,d,c),d.state=n.memoizedState),typeof d.componentDidMount=="function"&&(n.flags|=4194308)}function yo(n,r){try{var a="",c=r;do a+=Re(c),c=c.return;while(c);var d=a}catch(p){d=`
Error generating stack: `+p.message+`
`+p.stack}return{value:n,source:r,stack:d,digest:null}}function Rh(n,r,a){return{value:n,source:null,stack:a??null,digest:r??null}}function Ch(n,r){try{console.error(r.value)}catch(a){setTimeout(function(){throw a})}}var WE=typeof WeakMap=="function"?WeakMap:Map;function tm(n,r,a){a=Wr(-1,a),a.tag=3,a.payload={element:null};var c=r.value;return a.callback=function(){au||(au=!0,Bh=c),Ch(n,r)},a}function nm(n,r,a){a=Wr(-1,a),a.tag=3;var c=n.type.getDerivedStateFromError;if(typeof c=="function"){var d=r.value;a.payload=function(){return c(d)},a.callback=function(){Ch(n,r)}}var p=n.stateNode;return p!==null&&typeof p.componentDidCatch=="function"&&(a.callback=function(){Ch(n,r),typeof c!="function"&&(Ri===null?Ri=new Set([this]):Ri.add(this));var v=r.stack;this.componentDidCatch(r.value,{componentStack:v!==null?v:""})}),a}function rm(n,r,a){var c=n.pingCache;if(c===null){c=n.pingCache=new WE;var d=new Set;c.set(r,d)}else d=c.get(r),d===void 0&&(d=new Set,c.set(r,d));d.has(a)||(d.add(a),n=sw.bind(null,n,r,a),r.then(n,n))}function im(n){do{var r;if((r=n.tag===13)&&(r=n.memoizedState,r=r!==null?r.dehydrated!==null:!0),r)return n;n=n.return}while(n!==null);return null}function sm(n,r,a,c,d){return(n.mode&1)===0?(n===r?n.flags|=65536:(n.flags|=128,a.flags|=131072,a.flags&=-52805,a.tag===1&&(a.alternate===null?a.tag=17:(r=Wr(-1,1),r.tag=2,Si(a,r,1))),a.lanes|=1),n):(n.flags|=65536,n.lanes=d,n)}var qE=me.ReactCurrentOwner,un=!1;function Zt(n,r,a,c){r.child=n===null?Ap(r,null,a,c):fo(r,n.child,a,c)}function om(n,r,a,c,d){a=a.render;var p=r.ref;return mo(r,d),c=_h(n,r,a,c,p,d),a=vh(),n!==null&&!un?(r.updateQueue=n.updateQueue,r.flags&=-2053,n.lanes&=~d,qr(n,r,d)):(at&&a&&th(r),r.flags|=1,Zt(n,r,c,d),r.child)}function am(n,r,a,c,d){if(n===null){var p=a.type;return typeof p=="function"&&!Qh(p)&&p.defaultProps===void 0&&a.compare===null&&a.defaultProps===void 0?(r.tag=15,r.type=p,lm(n,r,p,c,d)):(n=fu(a.type,null,c,r,r.mode,d),n.ref=r.ref,n.return=r,r.child=n)}if(p=n.child,(n.lanes&d)===0){var v=p.memoizedProps;if(a=a.compare,a=a!==null?a:aa,a(v,c)&&n.ref===r.ref)return qr(n,r,d)}return r.flags|=1,n=Ni(p,c),n.ref=r.ref,n.return=r,r.child=n}function lm(n,r,a,c,d){if(n!==null){var p=n.memoizedProps;if(aa(p,c)&&n.ref===r.ref)if(un=!1,r.pendingProps=c=p,(n.lanes&d)!==0)(n.flags&131072)!==0&&(un=!0);else return r.lanes=n.lanes,qr(n,r,d)}return Ph(n,r,a,c,d)}function um(n,r,a){var c=r.pendingProps,d=c.children,p=n!==null?n.memoizedState:null;if(c.mode==="hidden")if((r.mode&1)===0)r.memoizedState={baseLanes:0,cachePool:null,transitions:null},Ze(vo,Tn),Tn|=a;else{if((a&1073741824)===0)return n=p!==null?p.baseLanes|a:a,r.lanes=r.childLanes=1073741824,r.memoizedState={baseLanes:n,cachePool:null,transitions:null},r.updateQueue=null,Ze(vo,Tn),Tn|=n,null;r.memoizedState={baseLanes:0,cachePool:null,transitions:null},c=p!==null?p.baseLanes:a,Ze(vo,Tn),Tn|=c}else p!==null?(c=p.baseLanes|a,r.memoizedState=null):c=a,Ze(vo,Tn),Tn|=c;return Zt(n,r,d,a),r.child}function cm(n,r){var a=r.ref;(n===null&&a!==null||n!==null&&n.ref!==a)&&(r.flags|=512,r.flags|=2097152)}function Ph(n,r,a,c,d){var p=ln(a)?ps:Bt.current;return p=lo(r,p),mo(r,d),a=_h(n,r,a,c,p,d),c=vh(),n!==null&&!un?(r.updateQueue=n.updateQueue,r.flags&=-2053,n.lanes&=~d,qr(n,r,d)):(at&&c&&th(r),r.flags|=1,Zt(n,r,a,d),r.child)}function hm(n,r,a,c,d){if(ln(a)){var p=!0;Fl(r)}else p=!1;if(mo(r,d),r.stateNode===null)nu(n,r),Zp(r,a,c),Ah(r,a,c,d),c=!0;else if(n===null){var v=r.stateNode,S=r.memoizedProps;v.props=S;var P=v.context,F=a.contextType;typeof F=="object"&&F!==null?F=Vn(F):(F=ln(a)?ps:Bt.current,F=lo(r,F));var K=a.getDerivedStateFromProps,Q=typeof K=="function"||typeof v.getSnapshotBeforeUpdate=="function";Q||typeof v.UNSAFE_componentWillReceiveProps!="function"&&typeof v.componentWillReceiveProps!="function"||(S!==c||P!==F)&&em(r,v,c,F),Ii=!1;var q=r.memoizedState;v.state=q,Gl(r,c,v,d),P=r.memoizedState,S!==c||q!==P||an.current||Ii?(typeof K=="function"&&(Sh(r,a,K,c),P=r.memoizedState),(S=Ii||Jp(r,a,S,c,q,P,F))?(Q||typeof v.UNSAFE_componentWillMount!="function"&&typeof v.componentWillMount!="function"||(typeof v.componentWillMount=="function"&&v.componentWillMount(),typeof v.UNSAFE_componentWillMount=="function"&&v.UNSAFE_componentWillMount()),typeof v.componentDidMount=="function"&&(r.flags|=4194308)):(typeof v.componentDidMount=="function"&&(r.flags|=4194308),r.memoizedProps=c,r.memoizedState=P),v.props=c,v.state=P,v.context=F,c=S):(typeof v.componentDidMount=="function"&&(r.flags|=4194308),c=!1)}else{v=r.stateNode,Cp(n,r),S=r.memoizedProps,F=r.type===r.elementType?S:Xn(r.type,S),v.props=F,Q=r.pendingProps,q=v.context,P=a.contextType,typeof P=="object"&&P!==null?P=Vn(P):(P=ln(a)?ps:Bt.current,P=lo(r,P));var re=a.getDerivedStateFromProps;(K=typeof re=="function"||typeof v.getSnapshotBeforeUpdate=="function")||typeof v.UNSAFE_componentWillReceiveProps!="function"&&typeof v.componentWillReceiveProps!="function"||(S!==Q||q!==P)&&em(r,v,c,P),Ii=!1,q=r.memoizedState,v.state=q,Gl(r,c,v,d);var ae=r.memoizedState;S!==Q||q!==ae||an.current||Ii?(typeof re=="function"&&(Sh(r,a,re,c),ae=r.memoizedState),(F=Ii||Jp(r,a,F,c,q,ae,P)||!1)?(K||typeof v.UNSAFE_componentWillUpdate!="function"&&typeof v.componentWillUpdate!="function"||(typeof v.componentWillUpdate=="function"&&v.componentWillUpdate(c,ae,P),typeof v.UNSAFE_componentWillUpdate=="function"&&v.UNSAFE_componentWillUpdate(c,ae,P)),typeof v.componentDidUpdate=="function"&&(r.flags|=4),typeof v.getSnapshotBeforeUpdate=="function"&&(r.flags|=1024)):(typeof v.componentDidUpdate!="function"||S===n.memoizedProps&&q===n.memoizedState||(r.flags|=4),typeof v.getSnapshotBeforeUpdate!="function"||S===n.memoizedProps&&q===n.memoizedState||(r.flags|=1024),r.memoizedProps=c,r.memoizedState=ae),v.props=c,v.state=ae,v.context=P,c=F):(typeof v.componentDidUpdate!="function"||S===n.memoizedProps&&q===n.memoizedState||(r.flags|=4),typeof v.getSnapshotBeforeUpdate!="function"||S===n.memoizedProps&&q===n.memoizedState||(r.flags|=1024),c=!1)}return kh(n,r,a,c,p,d)}function kh(n,r,a,c,d,p){cm(n,r);var v=(r.flags&128)!==0;if(!c&&!v)return d&&gp(r,a,!1),qr(n,r,p);c=r.stateNode,qE.current=r;var S=v&&typeof a.getDerivedStateFromError!="function"?null:c.render();return r.flags|=1,n!==null&&v?(r.child=fo(r,n.child,null,p),r.child=fo(r,null,S,p)):Zt(n,r,S,p),r.memoizedState=c.state,d&&gp(r,a,!0),r.child}function dm(n){var r=n.stateNode;r.pendingContext?pp(n,r.pendingContext,r.pendingContext!==r.context):r.context&&pp(n,r.context,!1),dh(n,r.containerInfo)}function fm(n,r,a,c,d){return ho(),sh(d),r.flags|=256,Zt(n,r,a,c),r.child}var Nh={dehydrated:null,treeContext:null,retryLane:0};function Dh(n){return{baseLanes:n,cachePool:null,transitions:null}}function pm(n,r,a){var c=r.pendingProps,d=ut.current,p=!1,v=(r.flags&128)!==0,S;if((S=v)||(S=n!==null&&n.memoizedState===null?!1:(d&2)!==0),S?(p=!0,r.flags&=-129):(n===null||n.memoizedState!==null)&&(d|=1),Ze(ut,d&1),n===null)return ih(r),n=r.memoizedState,n!==null&&(n=n.dehydrated,n!==null)?((r.mode&1)===0?r.lanes=1:n.data==="$!"?r.lanes=8:r.lanes=1073741824,null):(v=c.children,n=c.fallback,p?(c=r.mode,p=r.child,v={mode:"hidden",children:v},(c&1)===0&&p!==null?(p.childLanes=0,p.pendingProps=v):p=pu(v,c,0,null),n=Ss(n,c,a,null),p.return=r,n.return=r,p.sibling=n,r.child=p,r.child.memoizedState=Dh(a),r.memoizedState=Nh,n):Oh(r,v));if(d=n.memoizedState,d!==null&&(S=d.dehydrated,S!==null))return GE(n,r,v,c,S,d,a);if(p){p=c.fallback,v=r.mode,d=n.child,S=d.sibling;var P={mode:"hidden",children:c.children};return(v&1)===0&&r.child!==d?(c=r.child,c.childLanes=0,c.pendingProps=P,r.deletions=null):(c=Ni(d,P),c.subtreeFlags=d.subtreeFlags&14680064),S!==null?p=Ni(S,p):(p=Ss(p,v,a,null),p.flags|=2),p.return=r,c.return=r,c.sibling=p,r.child=c,c=p,p=r.child,v=n.child.memoizedState,v=v===null?Dh(a):{baseLanes:v.baseLanes|a,cachePool:null,transitions:v.transitions},p.memoizedState=v,p.childLanes=n.childLanes&~a,r.memoizedState=Nh,c}return p=n.child,n=p.sibling,c=Ni(p,{mode:"visible",children:c.children}),(r.mode&1)===0&&(c.lanes=a),c.return=r,c.sibling=null,n!==null&&(a=r.deletions,a===null?(r.deletions=[n],r.flags|=16):a.push(n)),r.child=c,r.memoizedState=null,c}function Oh(n,r){return r=pu({mode:"visible",children:r},n.mode,0,null),r.return=n,n.child=r}function tu(n,r,a,c){return c!==null&&sh(c),fo(r,n.child,null,a),n=Oh(r,r.pendingProps.children),n.flags|=2,r.memoizedState=null,n}function GE(n,r,a,c,d,p,v){if(a)return r.flags&256?(r.flags&=-257,c=Rh(Error(t(422))),tu(n,r,v,c)):r.memoizedState!==null?(r.child=n.child,r.flags|=128,null):(p=c.fallback,d=r.mode,c=pu({mode:"visible",children:c.children},d,0,null),p=Ss(p,d,v,null),p.flags|=2,c.return=r,p.return=r,c.sibling=p,r.child=c,(r.mode&1)!==0&&fo(r,n.child,null,v),r.child.memoizedState=Dh(v),r.memoizedState=Nh,p);if((r.mode&1)===0)return tu(n,r,v,null);if(d.data==="$!"){if(c=d.nextSibling&&d.nextSibling.dataset,c)var S=c.dgst;return c=S,p=Error(t(419)),c=Rh(p,c,void 0),tu(n,r,v,c)}if(S=(v&n.childLanes)!==0,un||S){if(c=Nt,c!==null){switch(v&-v){case 4:d=2;break;case 16:d=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:d=32;break;case 536870912:d=268435456;break;default:d=0}d=(d&(c.suspendedLanes|v))!==0?0:d,d!==0&&d!==p.retryLane&&(p.retryLane=d,Hr(n,d),er(c,n,d,-1))}return Kh(),c=Rh(Error(t(421))),tu(n,r,v,c)}return d.data==="$?"?(r.flags|=128,r.child=n.child,r=ow.bind(null,n),d._reactRetry=r,null):(n=p.treeContext,wn=vi(d.nextSibling),En=r,at=!0,Yn=null,n!==null&&(On[xn++]=Br,On[xn++]=$r,On[xn++]=ms,Br=n.id,$r=n.overflow,ms=r),r=Oh(r,c.children),r.flags|=4096,r)}function mm(n,r,a){n.lanes|=r;var c=n.alternate;c!==null&&(c.lanes|=r),uh(n.return,r,a)}function xh(n,r,a,c,d){var p=n.memoizedState;p===null?n.memoizedState={isBackwards:r,rendering:null,renderingStartTime:0,last:c,tail:a,tailMode:d}:(p.isBackwards=r,p.rendering=null,p.renderingStartTime=0,p.last=c,p.tail=a,p.tailMode=d)}function gm(n,r,a){var c=r.pendingProps,d=c.revealOrder,p=c.tail;if(Zt(n,r,c.children,a),c=ut.current,(c&2)!==0)c=c&1|2,r.flags|=128;else{if(n!==null&&(n.flags&128)!==0)e:for(n=r.child;n!==null;){if(n.tag===13)n.memoizedState!==null&&mm(n,a,r);else if(n.tag===19)mm(n,a,r);else if(n.child!==null){n.child.return=n,n=n.child;continue}if(n===r)break e;for(;n.sibling===null;){if(n.return===null||n.return===r)break e;n=n.return}n.sibling.return=n.return,n=n.sibling}c&=1}if(Ze(ut,c),(r.mode&1)===0)r.memoizedState=null;else switch(d){case"forwards":for(a=r.child,d=null;a!==null;)n=a.alternate,n!==null&&Kl(n)===null&&(d=a),a=a.sibling;a=d,a===null?(d=r.child,r.child=null):(d=a.sibling,a.sibling=null),xh(r,!1,d,a,p);break;case"backwards":for(a=null,d=r.child,r.child=null;d!==null;){if(n=d.alternate,n!==null&&Kl(n)===null){r.child=d;break}n=d.sibling,d.sibling=a,a=d,d=n}xh(r,!0,a,null,p);break;case"together":xh(r,!1,null,null,void 0);break;default:r.memoizedState=null}return r.child}function nu(n,r){(r.mode&1)===0&&n!==null&&(n.alternate=null,r.alternate=null,r.flags|=2)}function qr(n,r,a){if(n!==null&&(r.dependencies=n.dependencies),Es|=r.lanes,(a&r.childLanes)===0)return null;if(n!==null&&r.child!==n.child)throw Error(t(153));if(r.child!==null){for(n=r.child,a=Ni(n,n.pendingProps),r.child=a,a.return=r;n.sibling!==null;)n=n.sibling,a=a.sibling=Ni(n,n.pendingProps),a.return=r;a.sibling=null}return r.child}function KE(n,r,a){switch(r.tag){case 3:dm(r),ho();break;case 5:Np(r);break;case 1:ln(r.type)&&Fl(r);break;case 4:dh(r,r.stateNode.containerInfo);break;case 10:var c=r.type._context,d=r.memoizedProps.value;Ze(Hl,c._currentValue),c._currentValue=d;break;case 13:if(c=r.memoizedState,c!==null)return c.dehydrated!==null?(Ze(ut,ut.current&1),r.flags|=128,null):(a&r.child.childLanes)!==0?pm(n,r,a):(Ze(ut,ut.current&1),n=qr(n,r,a),n!==null?n.sibling:null);Ze(ut,ut.current&1);break;case 19:if(c=(a&r.childLanes)!==0,(n.flags&128)!==0){if(c)return gm(n,r,a);r.flags|=128}if(d=r.memoizedState,d!==null&&(d.rendering=null,d.tail=null,d.lastEffect=null),Ze(ut,ut.current),c)break;return null;case 22:case 23:return r.lanes=0,um(n,r,a)}return qr(n,r,a)}var ym,Vh,_m,vm;ym=function(n,r){for(var a=r.child;a!==null;){if(a.tag===5||a.tag===6)n.appendChild(a.stateNode);else if(a.tag!==4&&a.child!==null){a.child.return=a,a=a.child;continue}if(a===r)break;for(;a.sibling===null;){if(a.return===null||a.return===r)return;a=a.return}a.sibling.return=a.return,a=a.sibling}},Vh=function(){},_m=function(n,r,a,c){var d=n.memoizedProps;if(d!==c){n=r.stateNode,_s(mr.current);var p=null;switch(a){case"input":d=Tt(n,d),c=Tt(n,c),p=[];break;case"select":d=ne({},d,{value:void 0}),c=ne({},c,{value:void 0}),p=[];break;case"textarea":d=Ji(n,d),c=Ji(n,c),p=[];break;default:typeof d.onClick!="function"&&typeof c.onClick=="function"&&(n.onclick=Ll)}ns(a,c);var v;a=null;for(F in d)if(!c.hasOwnProperty(F)&&d.hasOwnProperty(F)&&d[F]!=null)if(F==="style"){var S=d[F];for(v in S)S.hasOwnProperty(v)&&(a||(a={}),a[v]="")}else F!=="dangerouslySetInnerHTML"&&F!=="children"&&F!=="suppressContentEditableWarning"&&F!=="suppressHydrationWarning"&&F!=="autoFocus"&&(o.hasOwnProperty(F)?p||(p=[]):(p=p||[]).push(F,null));for(F in c){var P=c[F];if(S=d!=null?d[F]:void 0,c.hasOwnProperty(F)&&P!==S&&(P!=null||S!=null))if(F==="style")if(S){for(v in S)!S.hasOwnProperty(v)||P&&P.hasOwnProperty(v)||(a||(a={}),a[v]="");for(v in P)P.hasOwnProperty(v)&&S[v]!==P[v]&&(a||(a={}),a[v]=P[v])}else a||(p||(p=[]),p.push(F,a)),a=P;else F==="dangerouslySetInnerHTML"?(P=P?P.__html:void 0,S=S?S.__html:void 0,P!=null&&S!==P&&(p=p||[]).push(F,P)):F==="children"?typeof P!="string"&&typeof P!="number"||(p=p||[]).push(F,""+P):F!=="suppressContentEditableWarning"&&F!=="suppressHydrationWarning"&&(o.hasOwnProperty(F)?(P!=null&&F==="onScroll"&&et("scroll",n),p||S===P||(p=[])):(p=p||[]).push(F,P))}a&&(p=p||[]).push("style",a);var F=p;(r.updateQueue=F)&&(r.flags|=4)}},vm=function(n,r,a,c){a!==c&&(r.flags|=4)};function Ta(n,r){if(!at)switch(n.tailMode){case"hidden":r=n.tail;for(var a=null;r!==null;)r.alternate!==null&&(a=r),r=r.sibling;a===null?n.tail=null:a.sibling=null;break;case"collapsed":a=n.tail;for(var c=null;a!==null;)a.alternate!==null&&(c=a),a=a.sibling;c===null?r||n.tail===null?n.tail=null:n.tail.sibling=null:c.sibling=null}}function Ht(n){var r=n.alternate!==null&&n.alternate.child===n.child,a=0,c=0;if(r)for(var d=n.child;d!==null;)a|=d.lanes|d.childLanes,c|=d.subtreeFlags&14680064,c|=d.flags&14680064,d.return=n,d=d.sibling;else for(d=n.child;d!==null;)a|=d.lanes|d.childLanes,c|=d.subtreeFlags,c|=d.flags,d.return=n,d=d.sibling;return n.subtreeFlags|=c,n.childLanes=a,r}function QE(n,r,a){var c=r.pendingProps;switch(nh(r),r.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return Ht(r),null;case 1:return ln(r.type)&&bl(),Ht(r),null;case 3:return c=r.stateNode,go(),tt(an),tt(Bt),mh(),c.pendingContext&&(c.context=c.pendingContext,c.pendingContext=null),(n===null||n.child===null)&&(Bl(r)?r.flags|=4:n===null||n.memoizedState.isDehydrated&&(r.flags&256)===0||(r.flags|=1024,Yn!==null&&(Wh(Yn),Yn=null))),Vh(n,r),Ht(r),null;case 5:fh(r);var d=_s(ya.current);if(a=r.type,n!==null&&r.stateNode!=null)_m(n,r,a,c,d),n.ref!==r.ref&&(r.flags|=512,r.flags|=2097152);else{if(!c){if(r.stateNode===null)throw Error(t(166));return Ht(r),null}if(n=_s(mr.current),Bl(r)){c=r.stateNode,a=r.type;var p=r.memoizedProps;switch(c[pr]=r,c[da]=p,n=(r.mode&1)!==0,a){case"dialog":et("cancel",c),et("close",c);break;case"iframe":case"object":case"embed":et("load",c);break;case"video":case"audio":for(d=0;d<ua.length;d++)et(ua[d],c);break;case"source":et("error",c);break;case"img":case"image":case"link":et("error",c),et("load",c);break;case"details":et("toggle",c);break;case"input":Fn(c,p),et("invalid",c);break;case"select":c._wrapperState={wasMultiple:!!p.multiple},et("invalid",c);break;case"textarea":ii(c,p),et("invalid",c)}ns(a,p),d=null;for(var v in p)if(p.hasOwnProperty(v)){var S=p[v];v==="children"?typeof S=="string"?c.textContent!==S&&(p.suppressHydrationWarning!==!0&&Vl(c.textContent,S,n),d=["children",S]):typeof S=="number"&&c.textContent!==""+S&&(p.suppressHydrationWarning!==!0&&Vl(c.textContent,S,n),d=["children",""+S]):o.hasOwnProperty(v)&&S!=null&&v==="onScroll"&&et("scroll",c)}switch(a){case"input":pn(c),Fs(c,p,!0);break;case"textarea":pn(c),Zi(c);break;case"select":case"option":break;default:typeof p.onClick=="function"&&(c.onclick=Ll)}c=d,r.updateQueue=c,c!==null&&(r.flags|=4)}else{v=d.nodeType===9?d:d.ownerDocument,n==="http://www.w3.org/1999/xhtml"&&(n=ft(a)),n==="http://www.w3.org/1999/xhtml"?a==="script"?(n=v.createElement("div"),n.innerHTML="<script><\/script>",n=n.removeChild(n.firstChild)):typeof c.is=="string"?n=v.createElement(a,{is:c.is}):(n=v.createElement(a),a==="select"&&(v=n,c.multiple?v.multiple=!0:c.size&&(v.size=c.size))):n=v.createElementNS(n,a),n[pr]=r,n[da]=c,ym(n,r,!1,!1),r.stateNode=n;e:{switch(v=rs(a,c),a){case"dialog":et("cancel",n),et("close",n),d=c;break;case"iframe":case"object":case"embed":et("load",n),d=c;break;case"video":case"audio":for(d=0;d<ua.length;d++)et(ua[d],n);d=c;break;case"source":et("error",n),d=c;break;case"img":case"image":case"link":et("error",n),et("load",n),d=c;break;case"details":et("toggle",n),d=c;break;case"input":Fn(n,c),d=Tt(n,c),et("invalid",n);break;case"option":d=c;break;case"select":n._wrapperState={wasMultiple:!!c.multiple},d=ne({},c,{value:void 0}),et("invalid",n);break;case"textarea":ii(n,c),d=Ji(n,c),et("invalid",n);break;default:d=c}ns(a,d),S=d;for(p in S)if(S.hasOwnProperty(p)){var P=S[p];p==="style"?es(n,P):p==="dangerouslySetInnerHTML"?(P=P?P.__html:void 0,P!=null&&or(n,P)):p==="children"?typeof P=="string"?(a!=="textarea"||P!=="")&&jn(n,P):typeof P=="number"&&jn(n,""+P):p!=="suppressContentEditableWarning"&&p!=="suppressHydrationWarning"&&p!=="autoFocus"&&(o.hasOwnProperty(p)?P!=null&&p==="onScroll"&&et("scroll",n):P!=null&&X(n,p,P,v))}switch(a){case"input":pn(n),Fs(n,c,!1);break;case"textarea":pn(n),Zi(n);break;case"option":c.value!=null&&n.setAttribute("value",""+xe(c.value));break;case"select":n.multiple=!!c.multiple,p=c.value,p!=null?Cn(n,!!c.multiple,p,!1):c.defaultValue!=null&&Cn(n,!!c.multiple,c.defaultValue,!0);break;default:typeof d.onClick=="function"&&(n.onclick=Ll)}switch(a){case"button":case"input":case"select":case"textarea":c=!!c.autoFocus;break e;case"img":c=!0;break e;default:c=!1}}c&&(r.flags|=4)}r.ref!==null&&(r.flags|=512,r.flags|=2097152)}return Ht(r),null;case 6:if(n&&r.stateNode!=null)vm(n,r,n.memoizedProps,c);else{if(typeof c!="string"&&r.stateNode===null)throw Error(t(166));if(a=_s(ya.current),_s(mr.current),Bl(r)){if(c=r.stateNode,a=r.memoizedProps,c[pr]=r,(p=c.nodeValue!==a)&&(n=En,n!==null))switch(n.tag){case 3:Vl(c.nodeValue,a,(n.mode&1)!==0);break;case 5:n.memoizedProps.suppressHydrationWarning!==!0&&Vl(c.nodeValue,a,(n.mode&1)!==0)}p&&(r.flags|=4)}else c=(a.nodeType===9?a:a.ownerDocument).createTextNode(c),c[pr]=r,r.stateNode=c}return Ht(r),null;case 13:if(tt(ut),c=r.memoizedState,n===null||n.memoizedState!==null&&n.memoizedState.dehydrated!==null){if(at&&wn!==null&&(r.mode&1)!==0&&(r.flags&128)===0)Tp(),ho(),r.flags|=98560,p=!1;else if(p=Bl(r),c!==null&&c.dehydrated!==null){if(n===null){if(!p)throw Error(t(318));if(p=r.memoizedState,p=p!==null?p.dehydrated:null,!p)throw Error(t(317));p[pr]=r}else ho(),(r.flags&128)===0&&(r.memoizedState=null),r.flags|=4;Ht(r),p=!1}else Yn!==null&&(Wh(Yn),Yn=null),p=!0;if(!p)return r.flags&65536?r:null}return(r.flags&128)!==0?(r.lanes=a,r):(c=c!==null,c!==(n!==null&&n.memoizedState!==null)&&c&&(r.child.flags|=8192,(r.mode&1)!==0&&(n===null||(ut.current&1)!==0?At===0&&(At=3):Kh())),r.updateQueue!==null&&(r.flags|=4),Ht(r),null);case 4:return go(),Vh(n,r),n===null&&ca(r.stateNode.containerInfo),Ht(r),null;case 10:return lh(r.type._context),Ht(r),null;case 17:return ln(r.type)&&bl(),Ht(r),null;case 19:if(tt(ut),p=r.memoizedState,p===null)return Ht(r),null;if(c=(r.flags&128)!==0,v=p.rendering,v===null)if(c)Ta(p,!1);else{if(At!==0||n!==null&&(n.flags&128)!==0)for(n=r.child;n!==null;){if(v=Kl(n),v!==null){for(r.flags|=128,Ta(p,!1),c=v.updateQueue,c!==null&&(r.updateQueue=c,r.flags|=4),r.subtreeFlags=0,c=a,a=r.child;a!==null;)p=a,n=c,p.flags&=14680066,v=p.alternate,v===null?(p.childLanes=0,p.lanes=n,p.child=null,p.subtreeFlags=0,p.memoizedProps=null,p.memoizedState=null,p.updateQueue=null,p.dependencies=null,p.stateNode=null):(p.childLanes=v.childLanes,p.lanes=v.lanes,p.child=v.child,p.subtreeFlags=0,p.deletions=null,p.memoizedProps=v.memoizedProps,p.memoizedState=v.memoizedState,p.updateQueue=v.updateQueue,p.type=v.type,n=v.dependencies,p.dependencies=n===null?null:{lanes:n.lanes,firstContext:n.firstContext}),a=a.sibling;return Ze(ut,ut.current&1|2),r.child}n=n.sibling}p.tail!==null&&Je()>Eo&&(r.flags|=128,c=!0,Ta(p,!1),r.lanes=4194304)}else{if(!c)if(n=Kl(v),n!==null){if(r.flags|=128,c=!0,a=n.updateQueue,a!==null&&(r.updateQueue=a,r.flags|=4),Ta(p,!0),p.tail===null&&p.tailMode==="hidden"&&!v.alternate&&!at)return Ht(r),null}else 2*Je()-p.renderingStartTime>Eo&&a!==1073741824&&(r.flags|=128,c=!0,Ta(p,!1),r.lanes=4194304);p.isBackwards?(v.sibling=r.child,r.child=v):(a=p.last,a!==null?a.sibling=v:r.child=v,p.last=v)}return p.tail!==null?(r=p.tail,p.rendering=r,p.tail=r.sibling,p.renderingStartTime=Je(),r.sibling=null,a=ut.current,Ze(ut,c?a&1|2:a&1),r):(Ht(r),null);case 22:case 23:return Gh(),c=r.memoizedState!==null,n!==null&&n.memoizedState!==null!==c&&(r.flags|=8192),c&&(r.mode&1)!==0?(Tn&1073741824)!==0&&(Ht(r),r.subtreeFlags&6&&(r.flags|=8192)):Ht(r),null;case 24:return null;case 25:return null}throw Error(t(156,r.tag))}function YE(n,r){switch(nh(r),r.tag){case 1:return ln(r.type)&&bl(),n=r.flags,n&65536?(r.flags=n&-65537|128,r):null;case 3:return go(),tt(an),tt(Bt),mh(),n=r.flags,(n&65536)!==0&&(n&128)===0?(r.flags=n&-65537|128,r):null;case 5:return fh(r),null;case 13:if(tt(ut),n=r.memoizedState,n!==null&&n.dehydrated!==null){if(r.alternate===null)throw Error(t(340));ho()}return n=r.flags,n&65536?(r.flags=n&-65537|128,r):null;case 19:return tt(ut),null;case 4:return go(),null;case 10:return lh(r.type._context),null;case 22:case 23:return Gh(),null;case 24:return null;default:return null}}var ru=!1,Wt=!1,XE=typeof WeakSet=="function"?WeakSet:Set,se=null;function _o(n,r){var a=n.ref;if(a!==null)if(typeof a=="function")try{a(null)}catch(c){dt(n,r,c)}else a.current=null}function Lh(n,r,a){try{a()}catch(c){dt(n,r,c)}}var Em=!1;function JE(n,r){if(Gc=gi,n=Jf(),Uc(n)){if("selectionStart"in n)var a={start:n.selectionStart,end:n.selectionEnd};else e:{a=(a=n.ownerDocument)&&a.defaultView||window;var c=a.getSelection&&a.getSelection();if(c&&c.rangeCount!==0){a=c.anchorNode;var d=c.anchorOffset,p=c.focusNode;c=c.focusOffset;try{a.nodeType,p.nodeType}catch{a=null;break e}var v=0,S=-1,P=-1,F=0,K=0,Q=n,q=null;t:for(;;){for(var re;Q!==a||d!==0&&Q.nodeType!==3||(S=v+d),Q!==p||c!==0&&Q.nodeType!==3||(P=v+c),Q.nodeType===3&&(v+=Q.nodeValue.length),(re=Q.firstChild)!==null;)q=Q,Q=re;for(;;){if(Q===n)break t;if(q===a&&++F===d&&(S=v),q===p&&++K===c&&(P=v),(re=Q.nextSibling)!==null)break;Q=q,q=Q.parentNode}Q=re}a=S===-1||P===-1?null:{start:S,end:P}}else a=null}a=a||{start:0,end:0}}else a=null;for(Kc={focusedElem:n,selectionRange:a},gi=!1,se=r;se!==null;)if(r=se,n=r.child,(r.subtreeFlags&1028)!==0&&n!==null)n.return=r,se=n;else for(;se!==null;){r=se;try{var ae=r.alternate;if((r.flags&1024)!==0)switch(r.tag){case 0:case 11:case 15:break;case 1:if(ae!==null){var ue=ae.memoizedProps,mt=ae.memoizedState,M=r.stateNode,D=M.getSnapshotBeforeUpdate(r.elementType===r.type?ue:Xn(r.type,ue),mt);M.__reactInternalSnapshotBeforeUpdate=D}break;case 3:var b=r.stateNode.containerInfo;b.nodeType===1?b.textContent="":b.nodeType===9&&b.documentElement&&b.removeChild(b.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(t(163))}}catch(J){dt(r,r.return,J)}if(n=r.sibling,n!==null){n.return=r.return,se=n;break}se=r.return}return ae=Em,Em=!1,ae}function Ia(n,r,a){var c=r.updateQueue;if(c=c!==null?c.lastEffect:null,c!==null){var d=c=c.next;do{if((d.tag&n)===n){var p=d.destroy;d.destroy=void 0,p!==void 0&&Lh(r,a,p)}d=d.next}while(d!==c)}}function iu(n,r){if(r=r.updateQueue,r=r!==null?r.lastEffect:null,r!==null){var a=r=r.next;do{if((a.tag&n)===n){var c=a.create;a.destroy=c()}a=a.next}while(a!==r)}}function Mh(n){var r=n.ref;if(r!==null){var a=n.stateNode;switch(n.tag){case 5:n=a;break;default:n=a}typeof r=="function"?r(n):r.current=n}}function wm(n){var r=n.alternate;r!==null&&(n.alternate=null,wm(r)),n.child=null,n.deletions=null,n.sibling=null,n.tag===5&&(r=n.stateNode,r!==null&&(delete r[pr],delete r[da],delete r[Jc],delete r[VE],delete r[LE])),n.stateNode=null,n.return=null,n.dependencies=null,n.memoizedProps=null,n.memoizedState=null,n.pendingProps=null,n.stateNode=null,n.updateQueue=null}function Tm(n){return n.tag===5||n.tag===3||n.tag===4}function Im(n){e:for(;;){for(;n.sibling===null;){if(n.return===null||Tm(n.return))return null;n=n.return}for(n.sibling.return=n.return,n=n.sibling;n.tag!==5&&n.tag!==6&&n.tag!==18;){if(n.flags&2||n.child===null||n.tag===4)continue e;n.child.return=n,n=n.child}if(!(n.flags&2))return n.stateNode}}function bh(n,r,a){var c=n.tag;if(c===5||c===6)n=n.stateNode,r?a.nodeType===8?a.parentNode.insertBefore(n,r):a.insertBefore(n,r):(a.nodeType===8?(r=a.parentNode,r.insertBefore(n,a)):(r=a,r.appendChild(n)),a=a._reactRootContainer,a!=null||r.onclick!==null||(r.onclick=Ll));else if(c!==4&&(n=n.child,n!==null))for(bh(n,r,a),n=n.sibling;n!==null;)bh(n,r,a),n=n.sibling}function Fh(n,r,a){var c=n.tag;if(c===5||c===6)n=n.stateNode,r?a.insertBefore(n,r):a.appendChild(n);else if(c!==4&&(n=n.child,n!==null))for(Fh(n,r,a),n=n.sibling;n!==null;)Fh(n,r,a),n=n.sibling}var Mt=null,Jn=!1;function Ai(n,r,a){for(a=a.child;a!==null;)Sm(n,r,a),a=a.sibling}function Sm(n,r,a){if(gn&&typeof gn.onCommitFiberUnmount=="function")try{gn.onCommitFiberUnmount(os,a)}catch{}switch(a.tag){case 5:Wt||_o(a,r);case 6:var c=Mt,d=Jn;Mt=null,Ai(n,r,a),Mt=c,Jn=d,Mt!==null&&(Jn?(n=Mt,a=a.stateNode,n.nodeType===8?n.parentNode.removeChild(a):n.removeChild(a)):Mt.removeChild(a.stateNode));break;case 18:Mt!==null&&(Jn?(n=Mt,a=a.stateNode,n.nodeType===8?Xc(n.parentNode,a):n.nodeType===1&&Xc(n,a),Gn(n)):Xc(Mt,a.stateNode));break;case 4:c=Mt,d=Jn,Mt=a.stateNode.containerInfo,Jn=!0,Ai(n,r,a),Mt=c,Jn=d;break;case 0:case 11:case 14:case 15:if(!Wt&&(c=a.updateQueue,c!==null&&(c=c.lastEffect,c!==null))){d=c=c.next;do{var p=d,v=p.destroy;p=p.tag,v!==void 0&&((p&2)!==0||(p&4)!==0)&&Lh(a,r,v),d=d.next}while(d!==c)}Ai(n,r,a);break;case 1:if(!Wt&&(_o(a,r),c=a.stateNode,typeof c.componentWillUnmount=="function"))try{c.props=a.memoizedProps,c.state=a.memoizedState,c.componentWillUnmount()}catch(S){dt(a,r,S)}Ai(n,r,a);break;case 21:Ai(n,r,a);break;case 22:a.mode&1?(Wt=(c=Wt)||a.memoizedState!==null,Ai(n,r,a),Wt=c):Ai(n,r,a);break;default:Ai(n,r,a)}}function Am(n){var r=n.updateQueue;if(r!==null){n.updateQueue=null;var a=n.stateNode;a===null&&(a=n.stateNode=new XE),r.forEach(function(c){var d=aw.bind(null,n,c);a.has(c)||(a.add(c),c.then(d,d))})}}function Zn(n,r){var a=r.deletions;if(a!==null)for(var c=0;c<a.length;c++){var d=a[c];try{var p=n,v=r,S=v;e:for(;S!==null;){switch(S.tag){case 5:Mt=S.stateNode,Jn=!1;break e;case 3:Mt=S.stateNode.containerInfo,Jn=!0;break e;case 4:Mt=S.stateNode.containerInfo,Jn=!0;break e}S=S.return}if(Mt===null)throw Error(t(160));Sm(p,v,d),Mt=null,Jn=!1;var P=d.alternate;P!==null&&(P.return=null),d.return=null}catch(F){dt(d,r,F)}}if(r.subtreeFlags&12854)for(r=r.child;r!==null;)Rm(r,n),r=r.sibling}function Rm(n,r){var a=n.alternate,c=n.flags;switch(n.tag){case 0:case 11:case 14:case 15:if(Zn(r,n),yr(n),c&4){try{Ia(3,n,n.return),iu(3,n)}catch(ue){dt(n,n.return,ue)}try{Ia(5,n,n.return)}catch(ue){dt(n,n.return,ue)}}break;case 1:Zn(r,n),yr(n),c&512&&a!==null&&_o(a,a.return);break;case 5:if(Zn(r,n),yr(n),c&512&&a!==null&&_o(a,a.return),n.flags&32){var d=n.stateNode;try{jn(d,"")}catch(ue){dt(n,n.return,ue)}}if(c&4&&(d=n.stateNode,d!=null)){var p=n.memoizedProps,v=a!==null?a.memoizedProps:p,S=n.type,P=n.updateQueue;if(n.updateQueue=null,P!==null)try{S==="input"&&p.type==="radio"&&p.name!=null&&Xi(d,p),rs(S,v);var F=rs(S,p);for(v=0;v<P.length;v+=2){var K=P[v],Q=P[v+1];K==="style"?es(d,Q):K==="dangerouslySetInnerHTML"?or(d,Q):K==="children"?jn(d,Q):X(d,K,Q,F)}switch(S){case"input":Rn(d,p);break;case"textarea":si(d,p);break;case"select":var q=d._wrapperState.wasMultiple;d._wrapperState.wasMultiple=!!p.multiple;var re=p.value;re!=null?Cn(d,!!p.multiple,re,!1):q!==!!p.multiple&&(p.defaultValue!=null?Cn(d,!!p.multiple,p.defaultValue,!0):Cn(d,!!p.multiple,p.multiple?[]:"",!1))}d[da]=p}catch(ue){dt(n,n.return,ue)}}break;case 6:if(Zn(r,n),yr(n),c&4){if(n.stateNode===null)throw Error(t(162));d=n.stateNode,p=n.memoizedProps;try{d.nodeValue=p}catch(ue){dt(n,n.return,ue)}}break;case 3:if(Zn(r,n),yr(n),c&4&&a!==null&&a.memoizedState.isDehydrated)try{Gn(r.containerInfo)}catch(ue){dt(n,n.return,ue)}break;case 4:Zn(r,n),yr(n);break;case 13:Zn(r,n),yr(n),d=n.child,d.flags&8192&&(p=d.memoizedState!==null,d.stateNode.isHidden=p,!p||d.alternate!==null&&d.alternate.memoizedState!==null||(zh=Je())),c&4&&Am(n);break;case 22:if(K=a!==null&&a.memoizedState!==null,n.mode&1?(Wt=(F=Wt)||K,Zn(r,n),Wt=F):Zn(r,n),yr(n),c&8192){if(F=n.memoizedState!==null,(n.stateNode.isHidden=F)&&!K&&(n.mode&1)!==0)for(se=n,K=n.child;K!==null;){for(Q=se=K;se!==null;){switch(q=se,re=q.child,q.tag){case 0:case 11:case 14:case 15:Ia(4,q,q.return);break;case 1:_o(q,q.return);var ae=q.stateNode;if(typeof ae.componentWillUnmount=="function"){c=q,a=q.return;try{r=c,ae.props=r.memoizedProps,ae.state=r.memoizedState,ae.componentWillUnmount()}catch(ue){dt(c,a,ue)}}break;case 5:_o(q,q.return);break;case 22:if(q.memoizedState!==null){km(Q);continue}}re!==null?(re.return=q,se=re):km(Q)}K=K.sibling}e:for(K=null,Q=n;;){if(Q.tag===5){if(K===null){K=Q;try{d=Q.stateNode,F?(p=d.style,typeof p.setProperty=="function"?p.setProperty("display","none","important"):p.display="none"):(S=Q.stateNode,P=Q.memoizedProps.style,v=P!=null&&P.hasOwnProperty("display")?P.display:null,S.style.display=oi("display",v))}catch(ue){dt(n,n.return,ue)}}}else if(Q.tag===6){if(K===null)try{Q.stateNode.nodeValue=F?"":Q.memoizedProps}catch(ue){dt(n,n.return,ue)}}else if((Q.tag!==22&&Q.tag!==23||Q.memoizedState===null||Q===n)&&Q.child!==null){Q.child.return=Q,Q=Q.child;continue}if(Q===n)break e;for(;Q.sibling===null;){if(Q.return===null||Q.return===n)break e;K===Q&&(K=null),Q=Q.return}K===Q&&(K=null),Q.sibling.return=Q.return,Q=Q.sibling}}break;case 19:Zn(r,n),yr(n),c&4&&Am(n);break;case 21:break;default:Zn(r,n),yr(n)}}function yr(n){var r=n.flags;if(r&2){try{e:{for(var a=n.return;a!==null;){if(Tm(a)){var c=a;break e}a=a.return}throw Error(t(160))}switch(c.tag){case 5:var d=c.stateNode;c.flags&32&&(jn(d,""),c.flags&=-33);var p=Im(n);Fh(n,p,d);break;case 3:case 4:var v=c.stateNode.containerInfo,S=Im(n);bh(n,S,v);break;default:throw Error(t(161))}}catch(P){dt(n,n.return,P)}n.flags&=-3}r&4096&&(n.flags&=-4097)}function ZE(n,r,a){se=n,Cm(n)}function Cm(n,r,a){for(var c=(n.mode&1)!==0;se!==null;){var d=se,p=d.child;if(d.tag===22&&c){var v=d.memoizedState!==null||ru;if(!v){var S=d.alternate,P=S!==null&&S.memoizedState!==null||Wt;S=ru;var F=Wt;if(ru=v,(Wt=P)&&!F)for(se=d;se!==null;)v=se,P=v.child,v.tag===22&&v.memoizedState!==null?Nm(d):P!==null?(P.return=v,se=P):Nm(d);for(;p!==null;)se=p,Cm(p),p=p.sibling;se=d,ru=S,Wt=F}Pm(n)}else(d.subtreeFlags&8772)!==0&&p!==null?(p.return=d,se=p):Pm(n)}}function Pm(n){for(;se!==null;){var r=se;if((r.flags&8772)!==0){var a=r.alternate;try{if((r.flags&8772)!==0)switch(r.tag){case 0:case 11:case 15:Wt||iu(5,r);break;case 1:var c=r.stateNode;if(r.flags&4&&!Wt)if(a===null)c.componentDidMount();else{var d=r.elementType===r.type?a.memoizedProps:Xn(r.type,a.memoizedProps);c.componentDidUpdate(d,a.memoizedState,c.__reactInternalSnapshotBeforeUpdate)}var p=r.updateQueue;p!==null&&kp(r,p,c);break;case 3:var v=r.updateQueue;if(v!==null){if(a=null,r.child!==null)switch(r.child.tag){case 5:a=r.child.stateNode;break;case 1:a=r.child.stateNode}kp(r,v,a)}break;case 5:var S=r.stateNode;if(a===null&&r.flags&4){a=S;var P=r.memoizedProps;switch(r.type){case"button":case"input":case"select":case"textarea":P.autoFocus&&a.focus();break;case"img":P.src&&(a.src=P.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(r.memoizedState===null){var F=r.alternate;if(F!==null){var K=F.memoizedState;if(K!==null){var Q=K.dehydrated;Q!==null&&Gn(Q)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(t(163))}Wt||r.flags&512&&Mh(r)}catch(q){dt(r,r.return,q)}}if(r===n){se=null;break}if(a=r.sibling,a!==null){a.return=r.return,se=a;break}se=r.return}}function km(n){for(;se!==null;){var r=se;if(r===n){se=null;break}var a=r.sibling;if(a!==null){a.return=r.return,se=a;break}se=r.return}}function Nm(n){for(;se!==null;){var r=se;try{switch(r.tag){case 0:case 11:case 15:var a=r.return;try{iu(4,r)}catch(P){dt(r,a,P)}break;case 1:var c=r.stateNode;if(typeof c.componentDidMount=="function"){var d=r.return;try{c.componentDidMount()}catch(P){dt(r,d,P)}}var p=r.return;try{Mh(r)}catch(P){dt(r,p,P)}break;case 5:var v=r.return;try{Mh(r)}catch(P){dt(r,v,P)}}}catch(P){dt(r,r.return,P)}if(r===n){se=null;break}var S=r.sibling;if(S!==null){S.return=r.return,se=S;break}se=r.return}}var ew=Math.ceil,su=me.ReactCurrentDispatcher,Uh=me.ReactCurrentOwner,Mn=me.ReactCurrentBatchConfig,$e=0,Nt=null,_t=null,bt=0,Tn=0,vo=Ei(0),At=0,Sa=null,Es=0,ou=0,jh=0,Aa=null,cn=null,zh=0,Eo=1/0,Gr=null,au=!1,Bh=null,Ri=null,lu=!1,Ci=null,uu=0,Ra=0,$h=null,cu=-1,hu=0;function en(){return($e&6)!==0?Je():cu!==-1?cu:cu=Je()}function Pi(n){return(n.mode&1)===0?1:($e&2)!==0&&bt!==0?bt&-bt:bE.transition!==null?(hu===0&&(hu=ls()),hu):(n=Me,n!==0||(n=window.event,n=n===void 0?16:ea(n.type)),n)}function er(n,r,a,c){if(50<Ra)throw Ra=0,$h=null,Error(t(185));di(n,a,c),(($e&2)===0||n!==Nt)&&(n===Nt&&(($e&2)===0&&(ou|=a),At===4&&ki(n,bt)),hn(n,c),a===1&&$e===0&&(r.mode&1)===0&&(Eo=Je()+500,Ul&&Ti()))}function hn(n,r){var a=n.callbackNode;Lr(n,r);var c=as(n,n===Nt?bt:0);if(c===0)a!==null&&Qo(a),n.callbackNode=null,n.callbackPriority=0;else if(r=c&-c,n.callbackPriority!==r){if(a!=null&&Qo(a),r===1)n.tag===0?ME(Om.bind(null,n)):yp(Om.bind(null,n)),OE(function(){($e&6)===0&&Ti()}),a=null;else{switch(pi(c)){case 1:a=ss;break;case 4:a=ui;break;case 16:a=kn;break;case 536870912:a=hl;break;default:a=kn}a=jm(a,Dm.bind(null,n))}n.callbackPriority=r,n.callbackNode=a}}function Dm(n,r){if(cu=-1,hu=0,($e&6)!==0)throw Error(t(327));var a=n.callbackNode;if(wo()&&n.callbackNode!==a)return null;var c=as(n,n===Nt?bt:0);if(c===0)return null;if((c&30)!==0||(c&n.expiredLanes)!==0||r)r=du(n,c);else{r=c;var d=$e;$e|=2;var p=Vm();(Nt!==n||bt!==r)&&(Gr=null,Eo=Je()+500,Ts(n,r));do try{rw();break}catch(S){xm(n,S)}while(!0);ah(),su.current=p,$e=d,_t!==null?r=0:(Nt=null,bt=0,r=At)}if(r!==0){if(r===2&&(d=yn(n),d!==0&&(c=d,r=Hh(n,d))),r===1)throw a=Sa,Ts(n,0),ki(n,c),hn(n,Je()),a;if(r===6)ki(n,c);else{if(d=n.current.alternate,(c&30)===0&&!tw(d)&&(r=du(n,c),r===2&&(p=yn(n),p!==0&&(c=p,r=Hh(n,p))),r===1))throw a=Sa,Ts(n,0),ki(n,c),hn(n,Je()),a;switch(n.finishedWork=d,n.finishedLanes=c,r){case 0:case 1:throw Error(t(345));case 2:Is(n,cn,Gr);break;case 3:if(ki(n,c),(c&130023424)===c&&(r=zh+500-Je(),10<r)){if(as(n,0)!==0)break;if(d=n.suspendedLanes,(d&c)!==c){en(),n.pingedLanes|=n.suspendedLanes&d;break}n.timeoutHandle=Yc(Is.bind(null,n,cn,Gr),r);break}Is(n,cn,Gr);break;case 4:if(ki(n,c),(c&4194240)===c)break;for(r=n.eventTimes,d=-1;0<c;){var v=31-Xt(c);p=1<<v,v=r[v],v>d&&(d=v),c&=~p}if(c=d,c=Je()-c,c=(120>c?120:480>c?480:1080>c?1080:1920>c?1920:3e3>c?3e3:4320>c?4320:1960*ew(c/1960))-c,10<c){n.timeoutHandle=Yc(Is.bind(null,n,cn,Gr),c);break}Is(n,cn,Gr);break;case 5:Is(n,cn,Gr);break;default:throw Error(t(329))}}}return hn(n,Je()),n.callbackNode===a?Dm.bind(null,n):null}function Hh(n,r){var a=Aa;return n.current.memoizedState.isDehydrated&&(Ts(n,r).flags|=256),n=du(n,r),n!==2&&(r=cn,cn=a,r!==null&&Wh(r)),n}function Wh(n){cn===null?cn=n:cn.push.apply(cn,n)}function tw(n){for(var r=n;;){if(r.flags&16384){var a=r.updateQueue;if(a!==null&&(a=a.stores,a!==null))for(var c=0;c<a.length;c++){var d=a[c],p=d.getSnapshot;d=d.value;try{if(!Qn(p(),d))return!1}catch{return!1}}}if(a=r.child,r.subtreeFlags&16384&&a!==null)a.return=r,r=a;else{if(r===n)break;for(;r.sibling===null;){if(r.return===null||r.return===n)return!0;r=r.return}r.sibling.return=r.return,r=r.sibling}}return!0}function ki(n,r){for(r&=~jh,r&=~ou,n.suspendedLanes|=r,n.pingedLanes&=~r,n=n.expirationTimes;0<r;){var a=31-Xt(r),c=1<<a;n[a]=-1,r&=~c}}function Om(n){if(($e&6)!==0)throw Error(t(327));wo();var r=as(n,0);if((r&1)===0)return hn(n,Je()),null;var a=du(n,r);if(n.tag!==0&&a===2){var c=yn(n);c!==0&&(r=c,a=Hh(n,c))}if(a===1)throw a=Sa,Ts(n,0),ki(n,r),hn(n,Je()),a;if(a===6)throw Error(t(345));return n.finishedWork=n.current.alternate,n.finishedLanes=r,Is(n,cn,Gr),hn(n,Je()),null}function qh(n,r){var a=$e;$e|=1;try{return n(r)}finally{$e=a,$e===0&&(Eo=Je()+500,Ul&&Ti())}}function ws(n){Ci!==null&&Ci.tag===0&&($e&6)===0&&wo();var r=$e;$e|=1;var a=Mn.transition,c=Me;try{if(Mn.transition=null,Me=1,n)return n()}finally{Me=c,Mn.transition=a,$e=r,($e&6)===0&&Ti()}}function Gh(){Tn=vo.current,tt(vo)}function Ts(n,r){n.finishedWork=null,n.finishedLanes=0;var a=n.timeoutHandle;if(a!==-1&&(n.timeoutHandle=-1,DE(a)),_t!==null)for(a=_t.return;a!==null;){var c=a;switch(nh(c),c.tag){case 1:c=c.type.childContextTypes,c!=null&&bl();break;case 3:go(),tt(an),tt(Bt),mh();break;case 5:fh(c);break;case 4:go();break;case 13:tt(ut);break;case 19:tt(ut);break;case 10:lh(c.type._context);break;case 22:case 23:Gh()}a=a.return}if(Nt=n,_t=n=Ni(n.current,null),bt=Tn=r,At=0,Sa=null,jh=ou=Es=0,cn=Aa=null,ys!==null){for(r=0;r<ys.length;r++)if(a=ys[r],c=a.interleaved,c!==null){a.interleaved=null;var d=c.next,p=a.pending;if(p!==null){var v=p.next;p.next=d,c.next=v}a.pending=c}ys=null}return n}function xm(n,r){do{var a=_t;try{if(ah(),Ql.current=Zl,Yl){for(var c=ct.memoizedState;c!==null;){var d=c.queue;d!==null&&(d.pending=null),c=c.next}Yl=!1}if(vs=0,kt=St=ct=null,_a=!1,va=0,Uh.current=null,a===null||a.return===null){At=1,Sa=r,_t=null;break}e:{var p=n,v=a.return,S=a,P=r;if(r=bt,S.flags|=32768,P!==null&&typeof P=="object"&&typeof P.then=="function"){var F=P,K=S,Q=K.tag;if((K.mode&1)===0&&(Q===0||Q===11||Q===15)){var q=K.alternate;q?(K.updateQueue=q.updateQueue,K.memoizedState=q.memoizedState,K.lanes=q.lanes):(K.updateQueue=null,K.memoizedState=null)}var re=im(v);if(re!==null){re.flags&=-257,sm(re,v,S,p,r),re.mode&1&&rm(p,F,r),r=re,P=F;var ae=r.updateQueue;if(ae===null){var ue=new Set;ue.add(P),r.updateQueue=ue}else ae.add(P);break e}else{if((r&1)===0){rm(p,F,r),Kh();break e}P=Error(t(426))}}else if(at&&S.mode&1){var mt=im(v);if(mt!==null){(mt.flags&65536)===0&&(mt.flags|=256),sm(mt,v,S,p,r),sh(yo(P,S));break e}}p=P=yo(P,S),At!==4&&(At=2),Aa===null?Aa=[p]:Aa.push(p),p=v;do{switch(p.tag){case 3:p.flags|=65536,r&=-r,p.lanes|=r;var M=tm(p,P,r);Pp(p,M);break e;case 1:S=P;var D=p.type,b=p.stateNode;if((p.flags&128)===0&&(typeof D.getDerivedStateFromError=="function"||b!==null&&typeof b.componentDidCatch=="function"&&(Ri===null||!Ri.has(b)))){p.flags|=65536,r&=-r,p.lanes|=r;var J=nm(p,S,r);Pp(p,J);break e}}p=p.return}while(p!==null)}Mm(a)}catch(ce){r=ce,_t===a&&a!==null&&(_t=a=a.return);continue}break}while(!0)}function Vm(){var n=su.current;return su.current=Zl,n===null?Zl:n}function Kh(){(At===0||At===3||At===2)&&(At=4),Nt===null||(Es&268435455)===0&&(ou&268435455)===0||ki(Nt,bt)}function du(n,r){var a=$e;$e|=2;var c=Vm();(Nt!==n||bt!==r)&&(Gr=null,Ts(n,r));do try{nw();break}catch(d){xm(n,d)}while(!0);if(ah(),$e=a,su.current=c,_t!==null)throw Error(t(261));return Nt=null,bt=0,At}function nw(){for(;_t!==null;)Lm(_t)}function rw(){for(;_t!==null&&!ul();)Lm(_t)}function Lm(n){var r=Um(n.alternate,n,Tn);n.memoizedProps=n.pendingProps,r===null?Mm(n):_t=r,Uh.current=null}function Mm(n){var r=n;do{var a=r.alternate;if(n=r.return,(r.flags&32768)===0){if(a=QE(a,r,Tn),a!==null){_t=a;return}}else{if(a=YE(a,r),a!==null){a.flags&=32767,_t=a;return}if(n!==null)n.flags|=32768,n.subtreeFlags=0,n.deletions=null;else{At=6,_t=null;return}}if(r=r.sibling,r!==null){_t=r;return}_t=r=n}while(r!==null);At===0&&(At=5)}function Is(n,r,a){var c=Me,d=Mn.transition;try{Mn.transition=null,Me=1,iw(n,r,a,c)}finally{Mn.transition=d,Me=c}return null}function iw(n,r,a,c){do wo();while(Ci!==null);if(($e&6)!==0)throw Error(t(327));a=n.finishedWork;var d=n.finishedLanes;if(a===null)return null;if(n.finishedWork=null,n.finishedLanes=0,a===n.current)throw Error(t(177));n.callbackNode=null,n.callbackPriority=0;var p=a.lanes|a.childLanes;if(Qe(n,p),n===Nt&&(_t=Nt=null,bt=0),(a.subtreeFlags&2064)===0&&(a.flags&2064)===0||lu||(lu=!0,jm(kn,function(){return wo(),null})),p=(a.flags&15990)!==0,(a.subtreeFlags&15990)!==0||p){p=Mn.transition,Mn.transition=null;var v=Me;Me=1;var S=$e;$e|=4,Uh.current=null,JE(n,a),Rm(a,n),SE(Kc),gi=!!Gc,Kc=Gc=null,n.current=a,ZE(a),Dc(),$e=S,Me=v,Mn.transition=p}else n.current=a;if(lu&&(lu=!1,Ci=n,uu=d),p=n.pendingLanes,p===0&&(Ri=null),dl(a.stateNode),hn(n,Je()),r!==null)for(c=n.onRecoverableError,a=0;a<r.length;a++)d=r[a],c(d.value,{componentStack:d.stack,digest:d.digest});if(au)throw au=!1,n=Bh,Bh=null,n;return(uu&1)!==0&&n.tag!==0&&wo(),p=n.pendingLanes,(p&1)!==0?n===$h?Ra++:(Ra=0,$h=n):Ra=0,Ti(),null}function wo(){if(Ci!==null){var n=pi(uu),r=Mn.transition,a=Me;try{if(Mn.transition=null,Me=16>n?16:n,Ci===null)var c=!1;else{if(n=Ci,Ci=null,uu=0,($e&6)!==0)throw Error(t(331));var d=$e;for($e|=4,se=n.current;se!==null;){var p=se,v=p.child;if((se.flags&16)!==0){var S=p.deletions;if(S!==null){for(var P=0;P<S.length;P++){var F=S[P];for(se=F;se!==null;){var K=se;switch(K.tag){case 0:case 11:case 15:Ia(8,K,p)}var Q=K.child;if(Q!==null)Q.return=K,se=Q;else for(;se!==null;){K=se;var q=K.sibling,re=K.return;if(wm(K),K===F){se=null;break}if(q!==null){q.return=re,se=q;break}se=re}}}var ae=p.alternate;if(ae!==null){var ue=ae.child;if(ue!==null){ae.child=null;do{var mt=ue.sibling;ue.sibling=null,ue=mt}while(ue!==null)}}se=p}}if((p.subtreeFlags&2064)!==0&&v!==null)v.return=p,se=v;else e:for(;se!==null;){if(p=se,(p.flags&2048)!==0)switch(p.tag){case 0:case 11:case 15:Ia(9,p,p.return)}var M=p.sibling;if(M!==null){M.return=p.return,se=M;break e}se=p.return}}var D=n.current;for(se=D;se!==null;){v=se;var b=v.child;if((v.subtreeFlags&2064)!==0&&b!==null)b.return=v,se=b;else e:for(v=D;se!==null;){if(S=se,(S.flags&2048)!==0)try{switch(S.tag){case 0:case 11:case 15:iu(9,S)}}catch(ce){dt(S,S.return,ce)}if(S===v){se=null;break e}var J=S.sibling;if(J!==null){J.return=S.return,se=J;break e}se=S.return}}if($e=d,Ti(),gn&&typeof gn.onPostCommitFiberRoot=="function")try{gn.onPostCommitFiberRoot(os,n)}catch{}c=!0}return c}finally{Me=a,Mn.transition=r}}return!1}function bm(n,r,a){r=yo(a,r),r=tm(n,r,1),n=Si(n,r,1),r=en(),n!==null&&(di(n,1,r),hn(n,r))}function dt(n,r,a){if(n.tag===3)bm(n,n,a);else for(;r!==null;){if(r.tag===3){bm(r,n,a);break}else if(r.tag===1){var c=r.stateNode;if(typeof r.type.getDerivedStateFromError=="function"||typeof c.componentDidCatch=="function"&&(Ri===null||!Ri.has(c))){n=yo(a,n),n=nm(r,n,1),r=Si(r,n,1),n=en(),r!==null&&(di(r,1,n),hn(r,n));break}}r=r.return}}function sw(n,r,a){var c=n.pingCache;c!==null&&c.delete(r),r=en(),n.pingedLanes|=n.suspendedLanes&a,Nt===n&&(bt&a)===a&&(At===4||At===3&&(bt&130023424)===bt&&500>Je()-zh?Ts(n,0):jh|=a),hn(n,r)}function Fm(n,r){r===0&&((n.mode&1)===0?r=1:(r=$s,$s<<=1,($s&130023424)===0&&($s=4194304)));var a=en();n=Hr(n,r),n!==null&&(di(n,r,a),hn(n,a))}function ow(n){var r=n.memoizedState,a=0;r!==null&&(a=r.retryLane),Fm(n,a)}function aw(n,r){var a=0;switch(n.tag){case 13:var c=n.stateNode,d=n.memoizedState;d!==null&&(a=d.retryLane);break;case 19:c=n.stateNode;break;default:throw Error(t(314))}c!==null&&c.delete(r),Fm(n,a)}var Um;Um=function(n,r,a){if(n!==null)if(n.memoizedProps!==r.pendingProps||an.current)un=!0;else{if((n.lanes&a)===0&&(r.flags&128)===0)return un=!1,KE(n,r,a);un=(n.flags&131072)!==0}else un=!1,at&&(r.flags&1048576)!==0&&_p(r,zl,r.index);switch(r.lanes=0,r.tag){case 2:var c=r.type;nu(n,r),n=r.pendingProps;var d=lo(r,Bt.current);mo(r,a),d=_h(null,r,c,n,d,a);var p=vh();return r.flags|=1,typeof d=="object"&&d!==null&&typeof d.render=="function"&&d.$$typeof===void 0?(r.tag=1,r.memoizedState=null,r.updateQueue=null,ln(c)?(p=!0,Fl(r)):p=!1,r.memoizedState=d.state!==null&&d.state!==void 0?d.state:null,hh(r),d.updater=eu,r.stateNode=d,d._reactInternals=r,Ah(r,c,n,a),r=kh(null,r,c,!0,p,a)):(r.tag=0,at&&p&&th(r),Zt(null,r,d,a),r=r.child),r;case 16:c=r.elementType;e:{switch(nu(n,r),n=r.pendingProps,d=c._init,c=d(c._payload),r.type=c,d=r.tag=uw(c),n=Xn(c,n),d){case 0:r=Ph(null,r,c,n,a);break e;case 1:r=hm(null,r,c,n,a);break e;case 11:r=om(null,r,c,n,a);break e;case 14:r=am(null,r,c,Xn(c.type,n),a);break e}throw Error(t(306,c,""))}return r;case 0:return c=r.type,d=r.pendingProps,d=r.elementType===c?d:Xn(c,d),Ph(n,r,c,d,a);case 1:return c=r.type,d=r.pendingProps,d=r.elementType===c?d:Xn(c,d),hm(n,r,c,d,a);case 3:e:{if(dm(r),n===null)throw Error(t(387));c=r.pendingProps,p=r.memoizedState,d=p.element,Cp(n,r),Gl(r,c,null,a);var v=r.memoizedState;if(c=v.element,p.isDehydrated)if(p={element:c,isDehydrated:!1,cache:v.cache,pendingSuspenseBoundaries:v.pendingSuspenseBoundaries,transitions:v.transitions},r.updateQueue.baseState=p,r.memoizedState=p,r.flags&256){d=yo(Error(t(423)),r),r=fm(n,r,c,a,d);break e}else if(c!==d){d=yo(Error(t(424)),r),r=fm(n,r,c,a,d);break e}else for(wn=vi(r.stateNode.containerInfo.firstChild),En=r,at=!0,Yn=null,a=Ap(r,null,c,a),r.child=a;a;)a.flags=a.flags&-3|4096,a=a.sibling;else{if(ho(),c===d){r=qr(n,r,a);break e}Zt(n,r,c,a)}r=r.child}return r;case 5:return Np(r),n===null&&ih(r),c=r.type,d=r.pendingProps,p=n!==null?n.memoizedProps:null,v=d.children,Qc(c,d)?v=null:p!==null&&Qc(c,p)&&(r.flags|=32),cm(n,r),Zt(n,r,v,a),r.child;case 6:return n===null&&ih(r),null;case 13:return pm(n,r,a);case 4:return dh(r,r.stateNode.containerInfo),c=r.pendingProps,n===null?r.child=fo(r,null,c,a):Zt(n,r,c,a),r.child;case 11:return c=r.type,d=r.pendingProps,d=r.elementType===c?d:Xn(c,d),om(n,r,c,d,a);case 7:return Zt(n,r,r.pendingProps,a),r.child;case 8:return Zt(n,r,r.pendingProps.children,a),r.child;case 12:return Zt(n,r,r.pendingProps.children,a),r.child;case 10:e:{if(c=r.type._context,d=r.pendingProps,p=r.memoizedProps,v=d.value,Ze(Hl,c._currentValue),c._currentValue=v,p!==null)if(Qn(p.value,v)){if(p.children===d.children&&!an.current){r=qr(n,r,a);break e}}else for(p=r.child,p!==null&&(p.return=r);p!==null;){var S=p.dependencies;if(S!==null){v=p.child;for(var P=S.firstContext;P!==null;){if(P.context===c){if(p.tag===1){P=Wr(-1,a&-a),P.tag=2;var F=p.updateQueue;if(F!==null){F=F.shared;var K=F.pending;K===null?P.next=P:(P.next=K.next,K.next=P),F.pending=P}}p.lanes|=a,P=p.alternate,P!==null&&(P.lanes|=a),uh(p.return,a,r),S.lanes|=a;break}P=P.next}}else if(p.tag===10)v=p.type===r.type?null:p.child;else if(p.tag===18){if(v=p.return,v===null)throw Error(t(341));v.lanes|=a,S=v.alternate,S!==null&&(S.lanes|=a),uh(v,a,r),v=p.sibling}else v=p.child;if(v!==null)v.return=p;else for(v=p;v!==null;){if(v===r){v=null;break}if(p=v.sibling,p!==null){p.return=v.return,v=p;break}v=v.return}p=v}Zt(n,r,d.children,a),r=r.child}return r;case 9:return d=r.type,c=r.pendingProps.children,mo(r,a),d=Vn(d),c=c(d),r.flags|=1,Zt(n,r,c,a),r.child;case 14:return c=r.type,d=Xn(c,r.pendingProps),d=Xn(c.type,d),am(n,r,c,d,a);case 15:return lm(n,r,r.type,r.pendingProps,a);case 17:return c=r.type,d=r.pendingProps,d=r.elementType===c?d:Xn(c,d),nu(n,r),r.tag=1,ln(c)?(n=!0,Fl(r)):n=!1,mo(r,a),Zp(r,c,d),Ah(r,c,d,a),kh(null,r,c,!0,n,a);case 19:return gm(n,r,a);case 22:return um(n,r,a)}throw Error(t(156,r.tag))};function jm(n,r){return zs(n,r)}function lw(n,r,a,c){this.tag=n,this.key=a,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=r,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=c,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function bn(n,r,a,c){return new lw(n,r,a,c)}function Qh(n){return n=n.prototype,!(!n||!n.isReactComponent)}function uw(n){if(typeof n=="function")return Qh(n)?1:0;if(n!=null){if(n=n.$$typeof,n===V)return 11;if(n===Ke)return 14}return 2}function Ni(n,r){var a=n.alternate;return a===null?(a=bn(n.tag,r,n.key,n.mode),a.elementType=n.elementType,a.type=n.type,a.stateNode=n.stateNode,a.alternate=n,n.alternate=a):(a.pendingProps=r,a.type=n.type,a.flags=0,a.subtreeFlags=0,a.deletions=null),a.flags=n.flags&14680064,a.childLanes=n.childLanes,a.lanes=n.lanes,a.child=n.child,a.memoizedProps=n.memoizedProps,a.memoizedState=n.memoizedState,a.updateQueue=n.updateQueue,r=n.dependencies,a.dependencies=r===null?null:{lanes:r.lanes,firstContext:r.firstContext},a.sibling=n.sibling,a.index=n.index,a.ref=n.ref,a}function fu(n,r,a,c,d,p){var v=2;if(c=n,typeof n=="function")Qh(n)&&(v=1);else if(typeof n=="string")v=5;else e:switch(n){case N:return Ss(a.children,d,p,r);case T:v=8,d|=8;break;case C:return n=bn(12,a,r,d|2),n.elementType=C,n.lanes=p,n;case A:return n=bn(13,a,r,d),n.elementType=A,n.lanes=p,n;case be:return n=bn(19,a,r,d),n.elementType=be,n.lanes=p,n;case Fe:return pu(a,d,p,r);default:if(typeof n=="object"&&n!==null)switch(n.$$typeof){case k:v=10;break e;case O:v=9;break e;case V:v=11;break e;case Ke:v=14;break e;case it:v=16,c=null;break e}throw Error(t(130,n==null?n:typeof n,""))}return r=bn(v,a,r,d),r.elementType=n,r.type=c,r.lanes=p,r}function Ss(n,r,a,c){return n=bn(7,n,c,r),n.lanes=a,n}function pu(n,r,a,c){return n=bn(22,n,c,r),n.elementType=Fe,n.lanes=a,n.stateNode={isHidden:!1},n}function Yh(n,r,a){return n=bn(6,n,null,r),n.lanes=a,n}function Xh(n,r,a){return r=bn(4,n.children!==null?n.children:[],n.key,r),r.lanes=a,r.stateNode={containerInfo:n.containerInfo,pendingChildren:null,implementation:n.implementation},r}function cw(n,r,a,c,d){this.tag=r,this.containerInfo=n,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=hi(0),this.expirationTimes=hi(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=hi(0),this.identifierPrefix=c,this.onRecoverableError=d,this.mutableSourceEagerHydrationData=null}function Jh(n,r,a,c,d,p,v,S,P){return n=new cw(n,r,a,S,P),r===1?(r=1,p===!0&&(r|=8)):r=0,p=bn(3,null,null,r),n.current=p,p.stateNode=n,p.memoizedState={element:c,isDehydrated:a,cache:null,transitions:null,pendingSuspenseBoundaries:null},hh(p),n}function hw(n,r,a){var c=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:pe,key:c==null?null:""+c,children:n,containerInfo:r,implementation:a}}function zm(n){if(!n)return wi;n=n._reactInternals;e:{if(Bn(n)!==n||n.tag!==1)throw Error(t(170));var r=n;do{switch(r.tag){case 3:r=r.stateNode.context;break e;case 1:if(ln(r.type)){r=r.stateNode.__reactInternalMemoizedMergedChildContext;break e}}r=r.return}while(r!==null);throw Error(t(171))}if(n.tag===1){var a=n.type;if(ln(a))return mp(n,a,r)}return r}function Bm(n,r,a,c,d,p,v,S,P){return n=Jh(a,c,!0,n,d,p,v,S,P),n.context=zm(null),a=n.current,c=en(),d=Pi(a),p=Wr(c,d),p.callback=r??null,Si(a,p,d),n.current.lanes=d,di(n,d,c),hn(n,c),n}function mu(n,r,a,c){var d=r.current,p=en(),v=Pi(d);return a=zm(a),r.context===null?r.context=a:r.pendingContext=a,r=Wr(p,v),r.payload={element:n},c=c===void 0?null:c,c!==null&&(r.callback=c),n=Si(d,r,v),n!==null&&(er(n,d,v,p),ql(n,d,v)),v}function gu(n){if(n=n.current,!n.child)return null;switch(n.child.tag){case 5:return n.child.stateNode;default:return n.child.stateNode}}function $m(n,r){if(n=n.memoizedState,n!==null&&n.dehydrated!==null){var a=n.retryLane;n.retryLane=a!==0&&a<r?a:r}}function Zh(n,r){$m(n,r),(n=n.alternate)&&$m(n,r)}function dw(){return null}var Hm=typeof reportError=="function"?reportError:function(n){console.error(n)};function ed(n){this._internalRoot=n}yu.prototype.render=ed.prototype.render=function(n){var r=this._internalRoot;if(r===null)throw Error(t(409));mu(n,r,null,null)},yu.prototype.unmount=ed.prototype.unmount=function(){var n=this._internalRoot;if(n!==null){this._internalRoot=null;var r=n.containerInfo;ws(function(){mu(null,n,null,null)}),r[jr]=null}};function yu(n){this._internalRoot=n}yu.prototype.unstable_scheduleHydration=function(n){if(n){var r=yl();n={blockedOn:null,target:n,priority:r};for(var a=0;a<cr.length&&r!==0&&r<cr[a].priority;a++);cr.splice(a,0,n),a===0&&El(n)}};function td(n){return!(!n||n.nodeType!==1&&n.nodeType!==9&&n.nodeType!==11)}function _u(n){return!(!n||n.nodeType!==1&&n.nodeType!==9&&n.nodeType!==11&&(n.nodeType!==8||n.nodeValue!==" react-mount-point-unstable "))}function Wm(){}function fw(n,r,a,c,d){if(d){if(typeof c=="function"){var p=c;c=function(){var F=gu(v);p.call(F)}}var v=Bm(r,c,n,0,null,!1,!1,"",Wm);return n._reactRootContainer=v,n[jr]=v.current,ca(n.nodeType===8?n.parentNode:n),ws(),v}for(;d=n.lastChild;)n.removeChild(d);if(typeof c=="function"){var S=c;c=function(){var F=gu(P);S.call(F)}}var P=Jh(n,0,!1,null,null,!1,!1,"",Wm);return n._reactRootContainer=P,n[jr]=P.current,ca(n.nodeType===8?n.parentNode:n),ws(function(){mu(r,P,a,c)}),P}function vu(n,r,a,c,d){var p=a._reactRootContainer;if(p){var v=p;if(typeof d=="function"){var S=d;d=function(){var P=gu(v);S.call(P)}}mu(r,v,n,d)}else v=fw(a,r,n,d,c);return gu(v)}ml=function(n){switch(n.tag){case 3:var r=n.stateNode;if(r.current.memoizedState.isDehydrated){var a=ci(r.pendingLanes);a!==0&&(fi(r,a|1),hn(r,Je()),($e&6)===0&&(Eo=Je()+500,Ti()))}break;case 13:ws(function(){var c=Hr(n,1);if(c!==null){var d=en();er(c,n,1,d)}}),Zh(n,1)}},Hs=function(n){if(n.tag===13){var r=Hr(n,134217728);if(r!==null){var a=en();er(r,n,134217728,a)}Zh(n,134217728)}},gl=function(n){if(n.tag===13){var r=Pi(n),a=Hr(n,r);if(a!==null){var c=en();er(a,n,r,c)}Zh(n,r)}},yl=function(){return Me},_l=function(n,r){var a=Me;try{return Me=n,r()}finally{Me=a}},Dr=function(n,r,a){switch(r){case"input":if(Rn(n,a),r=a.name,a.type==="radio"&&r!=null){for(a=n;a.parentNode;)a=a.parentNode;for(a=a.querySelectorAll("input[name="+JSON.stringify(""+r)+'][type="radio"]'),r=0;r<a.length;r++){var c=a[r];if(c!==n&&c.form===n.form){var d=Ml(c);if(!d)throw Error(t(90));Pr(c),Rn(c,d)}}}break;case"textarea":si(n,a);break;case"select":r=a.value,r!=null&&Cn(n,!!a.multiple,r,!1)}},rn=qh,Or=ws;var pw={usingClientEntryPoint:!1,Events:[fa,oo,Ml,Ue,st,qh]},Ca={findFiberByHostInstance:fs,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},mw={bundleType:Ca.bundleType,version:Ca.version,rendererPackageName:Ca.rendererPackageName,rendererConfig:Ca.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:me.ReactCurrentDispatcher,findHostInstanceByFiber:function(n){return n=Ko(n),n===null?null:n.stateNode},findFiberByHostInstance:Ca.findFiberByHostInstance||dw,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Eu=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Eu.isDisabled&&Eu.supportsFiber)try{os=Eu.inject(mw),gn=Eu}catch{}}return dn.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=pw,dn.createPortal=function(n,r){var a=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!td(r))throw Error(t(200));return hw(n,r,null,a)},dn.createRoot=function(n,r){if(!td(n))throw Error(t(299));var a=!1,c="",d=Hm;return r!=null&&(r.unstable_strictMode===!0&&(a=!0),r.identifierPrefix!==void 0&&(c=r.identifierPrefix),r.onRecoverableError!==void 0&&(d=r.onRecoverableError)),r=Jh(n,1,!1,null,null,a,!1,c,d),n[jr]=r.current,ca(n.nodeType===8?n.parentNode:n),new ed(r)},dn.findDOMNode=function(n){if(n==null)return null;if(n.nodeType===1)return n;var r=n._reactInternals;if(r===void 0)throw typeof n.render=="function"?Error(t(188)):(n=Object.keys(n).join(","),Error(t(268,n)));return n=Ko(r),n=n===null?null:n.stateNode,n},dn.flushSync=function(n){return ws(n)},dn.hydrate=function(n,r,a){if(!_u(r))throw Error(t(200));return vu(null,n,r,!0,a)},dn.hydrateRoot=function(n,r,a){if(!td(n))throw Error(t(405));var c=a!=null&&a.hydratedSources||null,d=!1,p="",v=Hm;if(a!=null&&(a.unstable_strictMode===!0&&(d=!0),a.identifierPrefix!==void 0&&(p=a.identifierPrefix),a.onRecoverableError!==void 0&&(v=a.onRecoverableError)),r=Bm(r,null,n,1,a??null,d,!1,p,v),n[jr]=r.current,ca(n),c)for(n=0;n<c.length;n++)a=c[n],d=a._getVersion,d=d(a._source),r.mutableSourceEagerHydrationData==null?r.mutableSourceEagerHydrationData=[a,d]:r.mutableSourceEagerHydrationData.push(a,d);return new yu(r)},dn.render=function(n,r,a){if(!_u(r))throw Error(t(200));return vu(null,n,r,!1,a)},dn.unmountComponentAtNode=function(n){if(!_u(n))throw Error(t(40));return n._reactRootContainer?(ws(function(){vu(null,null,n,!1,function(){n._reactRootContainer=null,n[jr]=null})}),!0):!1},dn.unstable_batchedUpdates=qh,dn.unstable_renderSubtreeIntoContainer=function(n,r,a,c){if(!_u(a))throw Error(t(200));if(n==null||n._reactInternals===void 0)throw Error(t(38));return vu(n,r,a,!1,c)},dn.version="18.3.1-next-f1338f8080-20240426",dn}var Zm;function Sw(){if(Zm)return id.exports;Zm=1;function i(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(i)}catch(e){console.error(e)}}return i(),id.exports=Iw(),id.exports}var eg;function Aw(){if(eg)return wu;eg=1;var i=Sw();return wu.createRoot=i.createRoot,wu.hydrateRoot=i.hydrateRoot,wu}var Rw=Aw();const Cw=My(Rw),Pw=()=>{};var tg={};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const by=function(i){const e=[];let t=0;for(let s=0;s<i.length;s++){let o=i.charCodeAt(s);o<128?e[t++]=o:o<2048?(e[t++]=o>>6|192,e[t++]=o&63|128):(o&64512)===55296&&s+1<i.length&&(i.charCodeAt(s+1)&64512)===56320?(o=65536+((o&1023)<<10)+(i.charCodeAt(++s)&1023),e[t++]=o>>18|240,e[t++]=o>>12&63|128,e[t++]=o>>6&63|128,e[t++]=o&63|128):(e[t++]=o>>12|224,e[t++]=o>>6&63|128,e[t++]=o&63|128)}return e},kw=function(i){const e=[];let t=0,s=0;for(;t<i.length;){const o=i[t++];if(o<128)e[s++]=String.fromCharCode(o);else if(o>191&&o<224){const u=i[t++];e[s++]=String.fromCharCode((o&31)<<6|u&63)}else if(o>239&&o<365){const u=i[t++],h=i[t++],m=i[t++],g=((o&7)<<18|(u&63)<<12|(h&63)<<6|m&63)-65536;e[s++]=String.fromCharCode(55296+(g>>10)),e[s++]=String.fromCharCode(56320+(g&1023))}else{const u=i[t++],h=i[t++];e[s++]=String.fromCharCode((o&15)<<12|(u&63)<<6|h&63)}}return e.join("")},Fy={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(i,e){if(!Array.isArray(i))throw Error("encodeByteArray takes an array as a parameter");this.init_();const t=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,s=[];for(let o=0;o<i.length;o+=3){const u=i[o],h=o+1<i.length,m=h?i[o+1]:0,g=o+2<i.length,_=g?i[o+2]:0,w=u>>2,I=(u&3)<<4|m>>4;let R=(m&15)<<2|_>>6,z=_&63;g||(z=64,h||(R=64)),s.push(t[w],t[I],t[R],t[z])}return s.join("")},encodeString(i,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(i):this.encodeByteArray(by(i),e)},decodeString(i,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(i):kw(this.decodeStringToByteArray(i,e))},decodeStringToByteArray(i,e){this.init_();const t=e?this.charToByteMapWebSafe_:this.charToByteMap_,s=[];for(let o=0;o<i.length;){const u=t[i.charAt(o++)],m=o<i.length?t[i.charAt(o)]:0;++o;const _=o<i.length?t[i.charAt(o)]:64;++o;const I=o<i.length?t[i.charAt(o)]:64;if(++o,u==null||m==null||_==null||I==null)throw new Nw;const R=u<<2|m>>4;if(s.push(R),_!==64){const z=m<<4&240|_>>2;if(s.push(z),I!==64){const G=_<<6&192|I;s.push(G)}}}return s},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let i=0;i<this.ENCODED_VALS.length;i++)this.byteToCharMap_[i]=this.ENCODED_VALS.charAt(i),this.charToByteMap_[this.byteToCharMap_[i]]=i,this.byteToCharMapWebSafe_[i]=this.ENCODED_VALS_WEBSAFE.charAt(i),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[i]]=i,i>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(i)]=i,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(i)]=i)}}};class Nw extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const Dw=function(i){const e=by(i);return Fy.encodeByteArray(e,!0)},Uu=function(i){return Dw(i).replace(/\./g,"")},Uy=function(i){try{return Fy.decodeString(i,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ow(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const xw=()=>Ow().__FIREBASE_DEFAULTS__,Vw=()=>{if(typeof process>"u"||typeof tg>"u")return;const i=tg.__FIREBASE_DEFAULTS__;if(i)return JSON.parse(i)},Lw=()=>{if(typeof document>"u")return;let i;try{i=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=i&&Uy(i[1]);return e&&JSON.parse(e)},oc=()=>{try{return Pw()||xw()||Vw()||Lw()}catch(i){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${i}`);return}},jy=i=>{var e,t;return(t=(e=oc())===null||e===void 0?void 0:e.emulatorHosts)===null||t===void 0?void 0:t[i]},Mw=i=>{const e=jy(i);if(!e)return;const t=e.lastIndexOf(":");if(t<=0||t+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const s=parseInt(e.substring(t+1),10);return e[0]==="["?[e.substring(1,t-1),s]:[e.substring(0,t),s]},zy=()=>{var i;return(i=oc())===null||i===void 0?void 0:i.config},By=i=>{var e;return(e=oc())===null||e===void 0?void 0:e[`_${i}`]};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class bw{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}wrapCallback(e){return(t,s)=>{t?this.reject(t):this.resolve(s),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(t):e(t,s))}}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function jo(i){try{return(i.startsWith("http://")||i.startsWith("https://")?new URL(i).hostname:i).endsWith(".cloudworkstations.dev")}catch{return!1}}async function $y(i){return(await fetch(i,{credentials:"include"})).ok}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Fw(i,e){if(i.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const t={alg:"none",type:"JWT"},s=e||"demo-project",o=i.iat||0,u=i.sub||i.user_id;if(!u)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const h=Object.assign({iss:`https://securetoken.google.com/${s}`,aud:s,iat:o,exp:o+3600,auth_time:o,sub:u,user_id:u,firebase:{sign_in_provider:"custom",identities:{}}},i);return[Uu(JSON.stringify(t)),Uu(JSON.stringify(h)),""].join(".")}const xa={};function Uw(){const i={prod:[],emulator:[]};for(const e of Object.keys(xa))xa[e]?i.emulator.push(e):i.prod.push(e);return i}function jw(i){let e=document.getElementById(i),t=!1;return e||(e=document.createElement("div"),e.setAttribute("id",i),t=!0),{created:t,element:e}}let ng=!1;function Hy(i,e){if(typeof window>"u"||typeof document>"u"||!jo(window.location.host)||xa[i]===e||xa[i]||ng)return;xa[i]=e;function t(R){return`__firebase__banner__${R}`}const s="__firebase__banner",u=Uw().prod.length>0;function h(){const R=document.getElementById(s);R&&R.remove()}function m(R){R.style.display="flex",R.style.background="#7faaf0",R.style.position="fixed",R.style.bottom="5px",R.style.left="5px",R.style.padding=".5em",R.style.borderRadius="5px",R.style.alignItems="center"}function g(R,z){R.setAttribute("width","24"),R.setAttribute("id",z),R.setAttribute("height","24"),R.setAttribute("viewBox","0 0 24 24"),R.setAttribute("fill","none"),R.style.marginLeft="-6px"}function _(){const R=document.createElement("span");return R.style.cursor="pointer",R.style.marginLeft="16px",R.style.fontSize="24px",R.innerHTML=" &times;",R.onclick=()=>{ng=!0,h()},R}function w(R,z){R.setAttribute("id",z),R.innerText="Learn more",R.href="https://firebase.google.com/docs/studio/preview-apps#preview-backend",R.setAttribute("target","__blank"),R.style.paddingLeft="5px",R.style.textDecoration="underline"}function I(){const R=jw(s),z=t("text"),G=document.getElementById(z)||document.createElement("span"),Y=t("learnmore"),U=document.getElementById(Y)||document.createElement("a"),Ee=t("preprendIcon"),he=document.getElementById(Ee)||document.createElementNS("http://www.w3.org/2000/svg","svg");if(R.created){const X=R.element;m(X),w(U,Y);const me=_();g(he,Ee),X.append(he,G,U,me),document.body.appendChild(X)}u?(G.innerText="Preview backend disconnected.",he.innerHTML=`<g clip-path="url(#clip0_6013_33858)">
<path d="M4.8 17.6L12 5.6L19.2 17.6H4.8ZM6.91667 16.4H17.0833L12 7.93333L6.91667 16.4ZM12 15.6C12.1667 15.6 12.3056 15.5444 12.4167 15.4333C12.5389 15.3111 12.6 15.1667 12.6 15C12.6 14.8333 12.5389 14.6944 12.4167 14.5833C12.3056 14.4611 12.1667 14.4 12 14.4C11.8333 14.4 11.6889 14.4611 11.5667 14.5833C11.4556 14.6944 11.4 14.8333 11.4 15C11.4 15.1667 11.4556 15.3111 11.5667 15.4333C11.6889 15.5444 11.8333 15.6 12 15.6ZM11.4 13.6H12.6V10.4H11.4V13.6Z" fill="#212121"/>
</g>
<defs>
<clipPath id="clip0_6013_33858">
<rect width="24" height="24" fill="white"/>
</clipPath>
</defs>`):(he.innerHTML=`<g clip-path="url(#clip0_6083_34804)">
<path d="M11.4 15.2H12.6V11.2H11.4V15.2ZM12 10C12.1667 10 12.3056 9.94444 12.4167 9.83333C12.5389 9.71111 12.6 9.56667 12.6 9.4C12.6 9.23333 12.5389 9.09444 12.4167 8.98333C12.3056 8.86111 12.1667 8.8 12 8.8C11.8333 8.8 11.6889 8.86111 11.5667 8.98333C11.4556 9.09444 11.4 9.23333 11.4 9.4C11.4 9.56667 11.4556 9.71111 11.5667 9.83333C11.6889 9.94444 11.8333 10 12 10ZM12 18.4C11.1222 18.4 10.2944 18.2333 9.51667 17.9C8.73889 17.5667 8.05556 17.1111 7.46667 16.5333C6.88889 15.9444 6.43333 15.2611 6.1 14.4833C5.76667 13.7056 5.6 12.8778 5.6 12C5.6 11.1111 5.76667 10.2833 6.1 9.51667C6.43333 8.73889 6.88889 8.06111 7.46667 7.48333C8.05556 6.89444 8.73889 6.43333 9.51667 6.1C10.2944 5.76667 11.1222 5.6 12 5.6C12.8889 5.6 13.7167 5.76667 14.4833 6.1C15.2611 6.43333 15.9389 6.89444 16.5167 7.48333C17.1056 8.06111 17.5667 8.73889 17.9 9.51667C18.2333 10.2833 18.4 11.1111 18.4 12C18.4 12.8778 18.2333 13.7056 17.9 14.4833C17.5667 15.2611 17.1056 15.9444 16.5167 16.5333C15.9389 17.1111 15.2611 17.5667 14.4833 17.9C13.7167 18.2333 12.8889 18.4 12 18.4ZM12 17.2C13.4444 17.2 14.6722 16.6944 15.6833 15.6833C16.6944 14.6722 17.2 13.4444 17.2 12C17.2 10.5556 16.6944 9.32778 15.6833 8.31667C14.6722 7.30555 13.4444 6.8 12 6.8C10.5556 6.8 9.32778 7.30555 8.31667 8.31667C7.30556 9.32778 6.8 10.5556 6.8 12C6.8 13.4444 7.30556 14.6722 8.31667 15.6833C9.32778 16.6944 10.5556 17.2 12 17.2Z" fill="#212121"/>
</g>
<defs>
<clipPath id="clip0_6083_34804">
<rect width="24" height="24" fill="white"/>
</clipPath>
</defs>`,G.innerText="Preview backend running in this workspace."),G.setAttribute("id",z)}document.readyState==="loading"?window.addEventListener("DOMContentLoaded",I):I()}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Kt(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function zw(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Kt())}function Bw(){var i;const e=(i=oc())===null||i===void 0?void 0:i.forceEnvironment;if(e==="node")return!0;if(e==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function $w(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function Hw(){const i=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof i=="object"&&i.id!==void 0}function Ww(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function qw(){const i=Kt();return i.indexOf("MSIE ")>=0||i.indexOf("Trident/")>=0}function Gw(){return!Bw()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function Kw(){try{return typeof indexedDB=="object"}catch{return!1}}function Qw(){return new Promise((i,e)=>{try{let t=!0;const s="validate-browser-context-for-indexeddb-analytics-module",o=self.indexedDB.open(s);o.onsuccess=()=>{o.result.close(),t||self.indexedDB.deleteDatabase(s),i(!0)},o.onupgradeneeded=()=>{t=!1},o.onerror=()=>{var u;e(((u=o.error)===null||u===void 0?void 0:u.message)||"")}}catch(t){e(t)}})}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Yw="FirebaseError";class ni extends Error{constructor(e,t,s){super(t),this.code=e,this.customData=s,this.name=Yw,Object.setPrototypeOf(this,ni.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,Ya.prototype.create)}}class Ya{constructor(e,t,s){this.service=e,this.serviceName=t,this.errors=s}create(e,...t){const s=t[0]||{},o=`${this.service}/${e}`,u=this.errors[e],h=u?Xw(u,s):"Error",m=`${this.serviceName}: ${h} (${o}).`;return new ni(o,m,s)}}function Xw(i,e){return i.replace(Jw,(t,s)=>{const o=e[s];return o!=null?String(o):`<${s}?>`})}const Jw=/\{\$([^}]+)}/g;function Zw(i){for(const e in i)if(Object.prototype.hasOwnProperty.call(i,e))return!1;return!0}function Ns(i,e){if(i===e)return!0;const t=Object.keys(i),s=Object.keys(e);for(const o of t){if(!s.includes(o))return!1;const u=i[o],h=e[o];if(rg(u)&&rg(h)){if(!Ns(u,h))return!1}else if(u!==h)return!1}for(const o of s)if(!t.includes(o))return!1;return!0}function rg(i){return i!==null&&typeof i=="object"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Xa(i){const e=[];for(const[t,s]of Object.entries(i))Array.isArray(s)?s.forEach(o=>{e.push(encodeURIComponent(t)+"="+encodeURIComponent(o))}):e.push(encodeURIComponent(t)+"="+encodeURIComponent(s));return e.length?"&"+e.join("&"):""}function e0(i,e){const t=new t0(i,e);return t.subscribe.bind(t)}class t0{constructor(e,t){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=t,this.task.then(()=>{e(this)}).catch(s=>{this.error(s)})}next(e){this.forEachObserver(t=>{t.next(e)})}error(e){this.forEachObserver(t=>{t.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,t,s){let o;if(e===void 0&&t===void 0&&s===void 0)throw new Error("Missing Observer.");n0(e,["next","error","complete"])?o=e:o={next:e,error:t,complete:s},o.next===void 0&&(o.next=ad),o.error===void 0&&(o.error=ad),o.complete===void 0&&(o.complete=ad);const u=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?o.error(this.finalError):o.complete()}catch{}}),this.observers.push(o),u}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let t=0;t<this.observers.length;t++)this.sendOne(t,e)}sendOne(e,t){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{t(this.observers[e])}catch(s){typeof console<"u"&&console.error&&console.error(s)}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function n0(i,e){if(typeof i!="object"||i===null)return!1;for(const t of e)if(t in i&&typeof i[t]=="function")return!0;return!1}function ad(){}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function jt(i){return i&&i._delegate?i._delegate:i}class Ds{constructor(e,t,s){this.name=e,this.instanceFactory=t,this.type=s,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const As="[DEFAULT]";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class r0{constructor(e,t){this.name=e,this.container=t,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const t=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(t)){const s=new bw;if(this.instancesDeferred.set(t,s),this.isInitialized(t)||this.shouldAutoInitialize())try{const o=this.getOrInitializeService({instanceIdentifier:t});o&&s.resolve(o)}catch{}}return this.instancesDeferred.get(t).promise}getImmediate(e){var t;const s=this.normalizeInstanceIdentifier(e==null?void 0:e.identifier),o=(t=e==null?void 0:e.optional)!==null&&t!==void 0?t:!1;if(this.isInitialized(s)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:s})}catch(u){if(o)return null;throw u}else{if(o)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(s0(e))try{this.getOrInitializeService({instanceIdentifier:As})}catch{}for(const[t,s]of this.instancesDeferred.entries()){const o=this.normalizeInstanceIdentifier(t);try{const u=this.getOrInitializeService({instanceIdentifier:o});s.resolve(u)}catch{}}}}clearInstance(e=As){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(t=>"INTERNAL"in t).map(t=>t.INTERNAL.delete()),...e.filter(t=>"_delete"in t).map(t=>t._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=As){return this.instances.has(e)}getOptions(e=As){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:t={}}=e,s=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(s))throw Error(`${this.name}(${s}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const o=this.getOrInitializeService({instanceIdentifier:s,options:t});for(const[u,h]of this.instancesDeferred.entries()){const m=this.normalizeInstanceIdentifier(u);s===m&&h.resolve(o)}return o}onInit(e,t){var s;const o=this.normalizeInstanceIdentifier(t),u=(s=this.onInitCallbacks.get(o))!==null&&s!==void 0?s:new Set;u.add(e),this.onInitCallbacks.set(o,u);const h=this.instances.get(o);return h&&e(h,o),()=>{u.delete(e)}}invokeOnInitCallbacks(e,t){const s=this.onInitCallbacks.get(t);if(s)for(const o of s)try{o(e,t)}catch{}}getOrInitializeService({instanceIdentifier:e,options:t={}}){let s=this.instances.get(e);if(!s&&this.component&&(s=this.component.instanceFactory(this.container,{instanceIdentifier:i0(e),options:t}),this.instances.set(e,s),this.instancesOptions.set(e,t),this.invokeOnInitCallbacks(s,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,s)}catch{}return s||null}normalizeInstanceIdentifier(e=As){return this.component?this.component.multipleInstances?e:As:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function i0(i){return i===As?void 0:i}function s0(i){return i.instantiationMode==="EAGER"}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class o0{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const t=this.getProvider(e.name);if(t.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);t.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const t=new r0(e,this);return this.providers.set(e,t),t}getProviders(){return Array.from(this.providers.values())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var Ve;(function(i){i[i.DEBUG=0]="DEBUG",i[i.VERBOSE=1]="VERBOSE",i[i.INFO=2]="INFO",i[i.WARN=3]="WARN",i[i.ERROR=4]="ERROR",i[i.SILENT=5]="SILENT"})(Ve||(Ve={}));const a0={debug:Ve.DEBUG,verbose:Ve.VERBOSE,info:Ve.INFO,warn:Ve.WARN,error:Ve.ERROR,silent:Ve.SILENT},l0=Ve.INFO,u0={[Ve.DEBUG]:"log",[Ve.VERBOSE]:"log",[Ve.INFO]:"info",[Ve.WARN]:"warn",[Ve.ERROR]:"error"},c0=(i,e,...t)=>{if(e<i.logLevel)return;const s=new Date().toISOString(),o=u0[e];if(o)console[o](`[${s}]  ${i.name}:`,...t);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class qd{constructor(e){this.name=e,this._logLevel=l0,this._logHandler=c0,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in Ve))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?a0[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,Ve.DEBUG,...e),this._logHandler(this,Ve.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,Ve.VERBOSE,...e),this._logHandler(this,Ve.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,Ve.INFO,...e),this._logHandler(this,Ve.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,Ve.WARN,...e),this._logHandler(this,Ve.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,Ve.ERROR,...e),this._logHandler(this,Ve.ERROR,...e)}}const h0=(i,e)=>e.some(t=>i instanceof t);let ig,sg;function d0(){return ig||(ig=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function f0(){return sg||(sg=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const Wy=new WeakMap,vd=new WeakMap,qy=new WeakMap,ld=new WeakMap,Gd=new WeakMap;function p0(i){const e=new Promise((t,s)=>{const o=()=>{i.removeEventListener("success",u),i.removeEventListener("error",h)},u=()=>{t(bi(i.result)),o()},h=()=>{s(i.error),o()};i.addEventListener("success",u),i.addEventListener("error",h)});return e.then(t=>{t instanceof IDBCursor&&Wy.set(t,i)}).catch(()=>{}),Gd.set(e,i),e}function m0(i){if(vd.has(i))return;const e=new Promise((t,s)=>{const o=()=>{i.removeEventListener("complete",u),i.removeEventListener("error",h),i.removeEventListener("abort",h)},u=()=>{t(),o()},h=()=>{s(i.error||new DOMException("AbortError","AbortError")),o()};i.addEventListener("complete",u),i.addEventListener("error",h),i.addEventListener("abort",h)});vd.set(i,e)}let Ed={get(i,e,t){if(i instanceof IDBTransaction){if(e==="done")return vd.get(i);if(e==="objectStoreNames")return i.objectStoreNames||qy.get(i);if(e==="store")return t.objectStoreNames[1]?void 0:t.objectStore(t.objectStoreNames[0])}return bi(i[e])},set(i,e,t){return i[e]=t,!0},has(i,e){return i instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in i}};function g0(i){Ed=i(Ed)}function y0(i){return i===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...t){const s=i.call(ud(this),e,...t);return qy.set(s,e.sort?e.sort():[e]),bi(s)}:f0().includes(i)?function(...e){return i.apply(ud(this),e),bi(Wy.get(this))}:function(...e){return bi(i.apply(ud(this),e))}}function _0(i){return typeof i=="function"?y0(i):(i instanceof IDBTransaction&&m0(i),h0(i,d0())?new Proxy(i,Ed):i)}function bi(i){if(i instanceof IDBRequest)return p0(i);if(ld.has(i))return ld.get(i);const e=_0(i);return e!==i&&(ld.set(i,e),Gd.set(e,i)),e}const ud=i=>Gd.get(i);function v0(i,e,{blocked:t,upgrade:s,blocking:o,terminated:u}={}){const h=indexedDB.open(i,e),m=bi(h);return s&&h.addEventListener("upgradeneeded",g=>{s(bi(h.result),g.oldVersion,g.newVersion,bi(h.transaction),g)}),t&&h.addEventListener("blocked",g=>t(g.oldVersion,g.newVersion,g)),m.then(g=>{u&&g.addEventListener("close",()=>u()),o&&g.addEventListener("versionchange",_=>o(_.oldVersion,_.newVersion,_))}).catch(()=>{}),m}const E0=["get","getKey","getAll","getAllKeys","count"],w0=["put","add","delete","clear"],cd=new Map;function og(i,e){if(!(i instanceof IDBDatabase&&!(e in i)&&typeof e=="string"))return;if(cd.get(e))return cd.get(e);const t=e.replace(/FromIndex$/,""),s=e!==t,o=w0.includes(t);if(!(t in(s?IDBIndex:IDBObjectStore).prototype)||!(o||E0.includes(t)))return;const u=async function(h,...m){const g=this.transaction(h,o?"readwrite":"readonly");let _=g.store;return s&&(_=_.index(m.shift())),(await Promise.all([_[t](...m),o&&g.done]))[0]};return cd.set(e,u),u}g0(i=>({...i,get:(e,t,s)=>og(e,t)||i.get(e,t,s),has:(e,t)=>!!og(e,t)||i.has(e,t)}));/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class T0{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(t=>{if(I0(t)){const s=t.getImmediate();return`${s.library}/${s.version}`}else return null}).filter(t=>t).join(" ")}}function I0(i){const e=i.getComponent();return(e==null?void 0:e.type)==="VERSION"}const wd="@firebase/app",ag="0.13.2";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Jr=new qd("@firebase/app"),S0="@firebase/app-compat",A0="@firebase/analytics-compat",R0="@firebase/analytics",C0="@firebase/app-check-compat",P0="@firebase/app-check",k0="@firebase/auth",N0="@firebase/auth-compat",D0="@firebase/database",O0="@firebase/data-connect",x0="@firebase/database-compat",V0="@firebase/functions",L0="@firebase/functions-compat",M0="@firebase/installations",b0="@firebase/installations-compat",F0="@firebase/messaging",U0="@firebase/messaging-compat",j0="@firebase/performance",z0="@firebase/performance-compat",B0="@firebase/remote-config",$0="@firebase/remote-config-compat",H0="@firebase/storage",W0="@firebase/storage-compat",q0="@firebase/firestore",G0="@firebase/ai",K0="@firebase/firestore-compat",Q0="firebase",Y0="11.10.0";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Td="[DEFAULT]",X0={[wd]:"fire-core",[S0]:"fire-core-compat",[R0]:"fire-analytics",[A0]:"fire-analytics-compat",[P0]:"fire-app-check",[C0]:"fire-app-check-compat",[k0]:"fire-auth",[N0]:"fire-auth-compat",[D0]:"fire-rtdb",[O0]:"fire-data-connect",[x0]:"fire-rtdb-compat",[V0]:"fire-fn",[L0]:"fire-fn-compat",[M0]:"fire-iid",[b0]:"fire-iid-compat",[F0]:"fire-fcm",[U0]:"fire-fcm-compat",[j0]:"fire-perf",[z0]:"fire-perf-compat",[B0]:"fire-rc",[$0]:"fire-rc-compat",[H0]:"fire-gcs",[W0]:"fire-gcs-compat",[q0]:"fire-fst",[K0]:"fire-fst-compat",[G0]:"fire-vertex","fire-js":"fire-js",[Q0]:"fire-js-all"};/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ju=new Map,J0=new Map,Id=new Map;function lg(i,e){try{i.container.addComponent(e)}catch(t){Jr.debug(`Component ${e.name} failed to register with FirebaseApp ${i.name}`,t)}}function xo(i){const e=i.name;if(Id.has(e))return Jr.debug(`There were multiple attempts to register component ${e}.`),!1;Id.set(e,i);for(const t of ju.values())lg(t,i);for(const t of J0.values())lg(t,i);return!0}function Kd(i,e){const t=i.container.getProvider("heartbeat").getImmediate({optional:!0});return t&&t.triggerHeartbeat(),i.container.getProvider(e)}function rr(i){return i==null?!1:i.settings!==void 0}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Z0={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},Fi=new Ya("app","Firebase",Z0);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class eT{constructor(e,t,s){this._isDeleted=!1,this._options=Object.assign({},e),this._config=Object.assign({},t),this._name=t.name,this._automaticDataCollectionEnabled=t.automaticDataCollectionEnabled,this._container=s,this.container.addComponent(new Ds("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw Fi.create("app-deleted",{appName:this._name})}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zo=Y0;function Gy(i,e={}){let t=i;typeof e!="object"&&(e={name:e});const s=Object.assign({name:Td,automaticDataCollectionEnabled:!0},e),o=s.name;if(typeof o!="string"||!o)throw Fi.create("bad-app-name",{appName:String(o)});if(t||(t=zy()),!t)throw Fi.create("no-options");const u=ju.get(o);if(u){if(Ns(t,u.options)&&Ns(s,u.config))return u;throw Fi.create("duplicate-app",{appName:o})}const h=new o0(o);for(const g of Id.values())h.addComponent(g);const m=new eT(t,s,h);return ju.set(o,m),m}function Ky(i=Td){const e=ju.get(i);if(!e&&i===Td&&zy())return Gy();if(!e)throw Fi.create("no-app",{appName:i});return e}function Ui(i,e,t){var s;let o=(s=X0[i])!==null&&s!==void 0?s:i;t&&(o+=`-${t}`);const u=o.match(/\s|\//),h=e.match(/\s|\//);if(u||h){const m=[`Unable to register library "${o}" with version "${e}":`];u&&m.push(`library name "${o}" contains illegal characters (whitespace or "/")`),u&&h&&m.push("and"),h&&m.push(`version name "${e}" contains illegal characters (whitespace or "/")`),Jr.warn(m.join(" "));return}xo(new Ds(`${o}-version`,()=>({library:o,version:e}),"VERSION"))}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const tT="firebase-heartbeat-database",nT=1,ja="firebase-heartbeat-store";let hd=null;function Qy(){return hd||(hd=v0(tT,nT,{upgrade:(i,e)=>{switch(e){case 0:try{i.createObjectStore(ja)}catch(t){console.warn(t)}}}}).catch(i=>{throw Fi.create("idb-open",{originalErrorMessage:i.message})})),hd}async function rT(i){try{const t=(await Qy()).transaction(ja),s=await t.objectStore(ja).get(Yy(i));return await t.done,s}catch(e){if(e instanceof ni)Jr.warn(e.message);else{const t=Fi.create("idb-get",{originalErrorMessage:e==null?void 0:e.message});Jr.warn(t.message)}}}async function ug(i,e){try{const s=(await Qy()).transaction(ja,"readwrite");await s.objectStore(ja).put(e,Yy(i)),await s.done}catch(t){if(t instanceof ni)Jr.warn(t.message);else{const s=Fi.create("idb-set",{originalErrorMessage:t==null?void 0:t.message});Jr.warn(s.message)}}}function Yy(i){return`${i.name}!${i.options.appId}`}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const iT=1024,sT=30;class oT{constructor(e){this.container=e,this._heartbeatsCache=null;const t=this.container.getProvider("app").getImmediate();this._storage=new lT(t),this._heartbeatsCachePromise=this._storage.read().then(s=>(this._heartbeatsCache=s,s))}async triggerHeartbeat(){var e,t;try{const o=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),u=cg();if(((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,((t=this._heartbeatsCache)===null||t===void 0?void 0:t.heartbeats)==null)||this._heartbeatsCache.lastSentHeartbeatDate===u||this._heartbeatsCache.heartbeats.some(h=>h.date===u))return;if(this._heartbeatsCache.heartbeats.push({date:u,agent:o}),this._heartbeatsCache.heartbeats.length>sT){const h=uT(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(h,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(s){Jr.warn(s)}}async getHeartbeatsHeader(){var e;try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null||this._heartbeatsCache.heartbeats.length===0)return"";const t=cg(),{heartbeatsToSend:s,unsentEntries:o}=aT(this._heartbeatsCache.heartbeats),u=Uu(JSON.stringify({version:2,heartbeats:s}));return this._heartbeatsCache.lastSentHeartbeatDate=t,o.length>0?(this._heartbeatsCache.heartbeats=o,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),u}catch(t){return Jr.warn(t),""}}}function cg(){return new Date().toISOString().substring(0,10)}function aT(i,e=iT){const t=[];let s=i.slice();for(const o of i){const u=t.find(h=>h.agent===o.agent);if(u){if(u.dates.push(o.date),hg(t)>e){u.dates.pop();break}}else if(t.push({agent:o.agent,dates:[o.date]}),hg(t)>e){t.pop();break}s=s.slice(1)}return{heartbeatsToSend:t,unsentEntries:s}}class lT{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return Kw()?Qw().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const t=await rT(this.app);return t!=null&&t.heartbeats?t:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){var t;if(await this._canUseIndexedDBPromise){const o=await this.read();return ug(this.app,{lastSentHeartbeatDate:(t=e.lastSentHeartbeatDate)!==null&&t!==void 0?t:o.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){var t;if(await this._canUseIndexedDBPromise){const o=await this.read();return ug(this.app,{lastSentHeartbeatDate:(t=e.lastSentHeartbeatDate)!==null&&t!==void 0?t:o.lastSentHeartbeatDate,heartbeats:[...o.heartbeats,...e.heartbeats]})}else return}}function hg(i){return Uu(JSON.stringify({version:2,heartbeats:i})).length}function uT(i){if(i.length===0)return-1;let e=0,t=i[0].date;for(let s=1;s<i.length;s++)i[s].date<t&&(t=i[s].date,e=s);return e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function cT(i){xo(new Ds("platform-logger",e=>new T0(e),"PRIVATE")),xo(new Ds("heartbeat",e=>new oT(e),"PRIVATE")),Ui(wd,ag,i),Ui(wd,ag,"esm2017"),Ui("fire-js","")}cT("");function Qd(i,e){var t={};for(var s in i)Object.prototype.hasOwnProperty.call(i,s)&&e.indexOf(s)<0&&(t[s]=i[s]);if(i!=null&&typeof Object.getOwnPropertySymbols=="function")for(var o=0,s=Object.getOwnPropertySymbols(i);o<s.length;o++)e.indexOf(s[o])<0&&Object.prototype.propertyIsEnumerable.call(i,s[o])&&(t[s[o]]=i[s[o]]);return t}function Xy(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const hT=Xy,Jy=new Ya("auth","Firebase",Xy());/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zu=new qd("@firebase/auth");function dT(i,...e){zu.logLevel<=Ve.WARN&&zu.warn(`Auth (${zo}): ${i}`,...e)}function Pu(i,...e){zu.logLevel<=Ve.ERROR&&zu.error(`Auth (${zo}): ${i}`,...e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ar(i,...e){throw Xd(i,...e)}function sr(i,...e){return Xd(i,...e)}function Yd(i,e,t){const s=Object.assign(Object.assign({},hT()),{[e]:t});return new Ya("auth","Firebase",s).create(e,{appName:i.name})}function ks(i){return Yd(i,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function fT(i,e,t){const s=t;if(!(e instanceof s))throw s.name!==e.constructor.name&&Ar(i,"argument-error"),Yd(i,"argument-error",`Type of ${e.constructor.name} does not match expected instance.Did you pass a reference from a different Auth SDK?`)}function Xd(i,...e){if(typeof i!="string"){const t=e[0],s=[...e.slice(1)];return s[0]&&(s[0].appName=i.name),i._errorFactory.create(t,...s)}return Jy.create(i,...e)}function Ie(i,e,...t){if(!i)throw Xd(e,...t)}function Qr(i){const e="INTERNAL ASSERTION FAILED: "+i;throw Pu(e),new Error(e)}function Zr(i,e){i||Qr(e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Sd(){var i;return typeof self<"u"&&((i=self.location)===null||i===void 0?void 0:i.href)||""}function pT(){return dg()==="http:"||dg()==="https:"}function dg(){var i;return typeof self<"u"&&((i=self.location)===null||i===void 0?void 0:i.protocol)||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function mT(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(pT()||Hw()||"connection"in navigator)?navigator.onLine:!0}function gT(){if(typeof navigator>"u")return null;const i=navigator;return i.languages&&i.languages[0]||i.language||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ja{constructor(e,t){this.shortDelay=e,this.longDelay=t,Zr(t>e,"Short delay should be less than long delay!"),this.isMobile=zw()||Ww()}get(){return mT()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Jd(i,e){Zr(i.emulator,"Emulator should always be set here");const{url:t}=i.emulator;return e?`${t}${e.startsWith("/")?e.slice(1):e}`:t}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zy{static initialize(e,t,s){this.fetchImpl=e,t&&(this.headersImpl=t),s&&(this.responseImpl=s)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;Qr("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;Qr("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;Qr("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const yT={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const _T=["/v1/accounts:signInWithCustomToken","/v1/accounts:signInWithEmailLink","/v1/accounts:signInWithIdp","/v1/accounts:signInWithPassword","/v1/accounts:signInWithPhoneNumber","/v1/token"],vT=new Ja(3e4,6e4);function Zd(i,e){return i.tenantId&&!e.tenantId?Object.assign(Object.assign({},e),{tenantId:i.tenantId}):e}async function Bo(i,e,t,s,o={}){return e_(i,o,async()=>{let u={},h={};s&&(e==="GET"?h=s:u={body:JSON.stringify(s)});const m=Xa(Object.assign({key:i.config.apiKey},h)).slice(1),g=await i._getAdditionalHeaders();g["Content-Type"]="application/json",i.languageCode&&(g["X-Firebase-Locale"]=i.languageCode);const _=Object.assign({method:e,headers:g},u);return $w()||(_.referrerPolicy="no-referrer"),i.emulatorConfig&&jo(i.emulatorConfig.host)&&(_.credentials="include"),Zy.fetch()(await t_(i,i.config.apiHost,t,m),_)})}async function e_(i,e,t){i._canInitEmulator=!1;const s=Object.assign(Object.assign({},yT),e);try{const o=new wT(i),u=await Promise.race([t(),o.promise]);o.clearNetworkTimeout();const h=await u.json();if("needConfirmation"in h)throw Tu(i,"account-exists-with-different-credential",h);if(u.ok&&!("errorMessage"in h))return h;{const m=u.ok?h.errorMessage:h.error.message,[g,_]=m.split(" : ");if(g==="FEDERATED_USER_ID_ALREADY_LINKED")throw Tu(i,"credential-already-in-use",h);if(g==="EMAIL_EXISTS")throw Tu(i,"email-already-in-use",h);if(g==="USER_DISABLED")throw Tu(i,"user-disabled",h);const w=s[g]||g.toLowerCase().replace(/[_\s]+/g,"-");if(_)throw Yd(i,w,_);Ar(i,w)}}catch(o){if(o instanceof ni)throw o;Ar(i,"network-request-failed",{message:String(o)})}}async function ET(i,e,t,s,o={}){const u=await Bo(i,e,t,s,o);return"mfaPendingCredential"in u&&Ar(i,"multi-factor-auth-required",{_serverResponse:u}),u}async function t_(i,e,t,s){const o=`${e}${t}?${s}`,u=i,h=u.config.emulator?Jd(i.config,o):`${i.config.apiScheme}://${o}`;return _T.includes(t)&&(await u._persistenceManagerAvailable,u._getPersistenceType()==="COOKIE")?u._getPersistence()._getFinalTarget(h).toString():h}class wT{clearNetworkTimeout(){clearTimeout(this.timer)}constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((t,s)=>{this.timer=setTimeout(()=>s(sr(this.auth,"network-request-failed")),vT.get())})}}function Tu(i,e,t){const s={appName:i.name};t.email&&(s.email=t.email),t.phoneNumber&&(s.phoneNumber=t.phoneNumber);const o=sr(i,e,s);return o.customData._tokenResponse=t,o}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function TT(i,e){return Bo(i,"POST","/v1/accounts:delete",e)}async function Bu(i,e){return Bo(i,"POST","/v1/accounts:lookup",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Va(i){if(i)try{const e=new Date(Number(i));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function IT(i,e=!1){const t=jt(i),s=await t.getIdToken(e),o=ef(s);Ie(o&&o.exp&&o.auth_time&&o.iat,t.auth,"internal-error");const u=typeof o.firebase=="object"?o.firebase:void 0,h=u==null?void 0:u.sign_in_provider;return{claims:o,token:s,authTime:Va(dd(o.auth_time)),issuedAtTime:Va(dd(o.iat)),expirationTime:Va(dd(o.exp)),signInProvider:h||null,signInSecondFactor:(u==null?void 0:u.sign_in_second_factor)||null}}function dd(i){return Number(i)*1e3}function ef(i){const[e,t,s]=i.split(".");if(e===void 0||t===void 0||s===void 0)return Pu("JWT malformed, contained fewer than 3 sections"),null;try{const o=Uy(t);return o?JSON.parse(o):(Pu("Failed to decode base64 JWT payload"),null)}catch(o){return Pu("Caught error parsing JWT payload as JSON",o==null?void 0:o.toString()),null}}function fg(i){const e=ef(i);return Ie(e,"internal-error"),Ie(typeof e.exp<"u","internal-error"),Ie(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function za(i,e,t=!1){if(t)return e;try{return await e}catch(s){throw s instanceof ni&&ST(s)&&i.auth.currentUser===i&&await i.auth.signOut(),s}}function ST({code:i}){return i==="auth/user-disabled"||i==="auth/user-token-expired"}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class AT{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){var t;if(e){const s=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),s}else{this.errorBackoff=3e4;const o=((t=this.user.stsTokenManager.expirationTime)!==null&&t!==void 0?t:0)-Date.now()-3e5;return Math.max(0,o)}}schedule(e=!1){if(!this.isRunning)return;const t=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},t)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){(e==null?void 0:e.code)==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ad{constructor(e,t){this.createdAt=e,this.lastLoginAt=t,this._initializeTime()}_initializeTime(){this.lastSignInTime=Va(this.lastLoginAt),this.creationTime=Va(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function $u(i){var e;const t=i.auth,s=await i.getIdToken(),o=await za(i,Bu(t,{idToken:s}));Ie(o==null?void 0:o.users.length,t,"internal-error");const u=o.users[0];i._notifyReloadListener(u);const h=!((e=u.providerUserInfo)===null||e===void 0)&&e.length?n_(u.providerUserInfo):[],m=CT(i.providerData,h),g=i.isAnonymous,_=!(i.email&&u.passwordHash)&&!(m!=null&&m.length),w=g?_:!1,I={uid:u.localId,displayName:u.displayName||null,photoURL:u.photoUrl||null,email:u.email||null,emailVerified:u.emailVerified||!1,phoneNumber:u.phoneNumber||null,tenantId:u.tenantId||null,providerData:m,metadata:new Ad(u.createdAt,u.lastLoginAt),isAnonymous:w};Object.assign(i,I)}async function RT(i){const e=jt(i);await $u(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function CT(i,e){return[...i.filter(s=>!e.some(o=>o.providerId===s.providerId)),...e]}function n_(i){return i.map(e=>{var{providerId:t}=e,s=Qd(e,["providerId"]);return{providerId:t,uid:s.rawId||"",displayName:s.displayName||null,email:s.email||null,phoneNumber:s.phoneNumber||null,photoURL:s.photoUrl||null}})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function PT(i,e){const t=await e_(i,{},async()=>{const s=Xa({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:o,apiKey:u}=i.config,h=await t_(i,o,"/v1/token",`key=${u}`),m=await i._getAdditionalHeaders();m["Content-Type"]="application/x-www-form-urlencoded";const g={method:"POST",headers:m,body:s};return i.emulatorConfig&&jo(i.emulatorConfig.host)&&(g.credentials="include"),Zy.fetch()(h,g)});return{accessToken:t.access_token,expiresIn:t.expires_in,refreshToken:t.refresh_token}}async function kT(i,e){return Bo(i,"POST","/v2/accounts:revokeToken",Zd(i,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Co{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){Ie(e.idToken,"internal-error"),Ie(typeof e.idToken<"u","internal-error"),Ie(typeof e.refreshToken<"u","internal-error");const t="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):fg(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,t)}updateFromIdToken(e){Ie(e.length!==0,"internal-error");const t=fg(e);this.updateTokensAndExpiration(e,null,t)}async getToken(e,t=!1){return!t&&this.accessToken&&!this.isExpired?this.accessToken:(Ie(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,t){const{accessToken:s,refreshToken:o,expiresIn:u}=await PT(e,t);this.updateTokensAndExpiration(s,o,Number(u))}updateTokensAndExpiration(e,t,s){this.refreshToken=t||null,this.accessToken=e||null,this.expirationTime=Date.now()+s*1e3}static fromJSON(e,t){const{refreshToken:s,accessToken:o,expirationTime:u}=t,h=new Co;return s&&(Ie(typeof s=="string","internal-error",{appName:e}),h.refreshToken=s),o&&(Ie(typeof o=="string","internal-error",{appName:e}),h.accessToken=o),u&&(Ie(typeof u=="number","internal-error",{appName:e}),h.expirationTime=u),h}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new Co,this.toJSON())}_performRefresh(){return Qr("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Oi(i,e){Ie(typeof i=="string"||typeof i>"u","internal-error",{appName:e})}class ir{constructor(e){var{uid:t,auth:s,stsTokenManager:o}=e,u=Qd(e,["uid","auth","stsTokenManager"]);this.providerId="firebase",this.proactiveRefresh=new AT(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=t,this.auth=s,this.stsTokenManager=o,this.accessToken=o.accessToken,this.displayName=u.displayName||null,this.email=u.email||null,this.emailVerified=u.emailVerified||!1,this.phoneNumber=u.phoneNumber||null,this.photoURL=u.photoURL||null,this.isAnonymous=u.isAnonymous||!1,this.tenantId=u.tenantId||null,this.providerData=u.providerData?[...u.providerData]:[],this.metadata=new Ad(u.createdAt||void 0,u.lastLoginAt||void 0)}async getIdToken(e){const t=await za(this,this.stsTokenManager.getToken(this.auth,e));return Ie(t,this.auth,"internal-error"),this.accessToken!==t&&(this.accessToken=t,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),t}getIdTokenResult(e){return IT(this,e)}reload(){return RT(this)}_assign(e){this!==e&&(Ie(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(t=>Object.assign({},t)),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const t=new ir(Object.assign(Object.assign({},this),{auth:e,stsTokenManager:this.stsTokenManager._clone()}));return t.metadata._copy(this.metadata),t}_onReload(e){Ie(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,t=!1){let s=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),s=!0),t&&await $u(this),await this.auth._persistUserIfCurrent(this),s&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(rr(this.auth.app))return Promise.reject(ks(this.auth));const e=await this.getIdToken();return await za(this,TT(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return Object.assign(Object.assign({uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>Object.assign({},e)),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId},this.metadata.toJSON()),{apiKey:this.auth.config.apiKey,appName:this.auth.name})}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,t){var s,o,u,h,m,g,_,w;const I=(s=t.displayName)!==null&&s!==void 0?s:void 0,R=(o=t.email)!==null&&o!==void 0?o:void 0,z=(u=t.phoneNumber)!==null&&u!==void 0?u:void 0,G=(h=t.photoURL)!==null&&h!==void 0?h:void 0,Y=(m=t.tenantId)!==null&&m!==void 0?m:void 0,U=(g=t._redirectEventId)!==null&&g!==void 0?g:void 0,Ee=(_=t.createdAt)!==null&&_!==void 0?_:void 0,he=(w=t.lastLoginAt)!==null&&w!==void 0?w:void 0,{uid:X,emailVerified:me,isAnonymous:qe,providerData:pe,stsTokenManager:N}=t;Ie(X&&N,e,"internal-error");const T=Co.fromJSON(this.name,N);Ie(typeof X=="string",e,"internal-error"),Oi(I,e.name),Oi(R,e.name),Ie(typeof me=="boolean",e,"internal-error"),Ie(typeof qe=="boolean",e,"internal-error"),Oi(z,e.name),Oi(G,e.name),Oi(Y,e.name),Oi(U,e.name),Oi(Ee,e.name),Oi(he,e.name);const C=new ir({uid:X,auth:e,email:R,emailVerified:me,displayName:I,isAnonymous:qe,photoURL:G,phoneNumber:z,tenantId:Y,stsTokenManager:T,createdAt:Ee,lastLoginAt:he});return pe&&Array.isArray(pe)&&(C.providerData=pe.map(k=>Object.assign({},k))),U&&(C._redirectEventId=U),C}static async _fromIdTokenResponse(e,t,s=!1){const o=new Co;o.updateFromServerResponse(t);const u=new ir({uid:t.localId,auth:e,stsTokenManager:o,isAnonymous:s});return await $u(u),u}static async _fromGetAccountInfoResponse(e,t,s){const o=t.users[0];Ie(o.localId!==void 0,"internal-error");const u=o.providerUserInfo!==void 0?n_(o.providerUserInfo):[],h=!(o.email&&o.passwordHash)&&!(u!=null&&u.length),m=new Co;m.updateFromIdToken(s);const g=new ir({uid:o.localId,auth:e,stsTokenManager:m,isAnonymous:h}),_={uid:o.localId,displayName:o.displayName||null,photoURL:o.photoUrl||null,email:o.email||null,emailVerified:o.emailVerified||!1,phoneNumber:o.phoneNumber||null,tenantId:o.tenantId||null,providerData:u,metadata:new Ad(o.createdAt,o.lastLoginAt),isAnonymous:!(o.email&&o.passwordHash)&&!(u!=null&&u.length)};return Object.assign(g,_),g}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const pg=new Map;function Yr(i){Zr(i instanceof Function,"Expected a class definition");let e=pg.get(i);return e?(Zr(e instanceof i,"Instance stored in cache mismatched with class"),e):(e=new i,pg.set(i,e),e)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class r_{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,t){this.storage[e]=t}async _get(e){const t=this.storage[e];return t===void 0?null:t}async _remove(e){delete this.storage[e]}_addListener(e,t){}_removeListener(e,t){}}r_.type="NONE";const mg=r_;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ku(i,e,t){return`firebase:${i}:${e}:${t}`}class Po{constructor(e,t,s){this.persistence=e,this.auth=t,this.userKey=s;const{config:o,name:u}=this.auth;this.fullUserKey=ku(this.userKey,o.apiKey,u),this.fullPersistenceKey=ku("persistence",o.apiKey,u),this.boundEventHandler=t._onStorageEvent.bind(t),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);if(!e)return null;if(typeof e=="string"){const t=await Bu(this.auth,{idToken:e}).catch(()=>{});return t?ir._fromGetAccountInfoResponse(this.auth,t,e):null}return ir._fromJSON(this.auth,e)}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const t=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,t)return this.setCurrentUser(t)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,t,s="authUser"){if(!t.length)return new Po(Yr(mg),e,s);const o=(await Promise.all(t.map(async _=>{if(await _._isAvailable())return _}))).filter(_=>_);let u=o[0]||Yr(mg);const h=ku(s,e.config.apiKey,e.name);let m=null;for(const _ of t)try{const w=await _._get(h);if(w){let I;if(typeof w=="string"){const R=await Bu(e,{idToken:w}).catch(()=>{});if(!R)break;I=await ir._fromGetAccountInfoResponse(e,R,w)}else I=ir._fromJSON(e,w);_!==u&&(m=I),u=_;break}}catch{}const g=o.filter(_=>_._shouldAllowMigration);return!u._shouldAllowMigration||!g.length?new Po(u,e,s):(u=g[0],m&&await u._set(h,m.toJSON()),await Promise.all(t.map(async _=>{if(_!==u)try{await _._remove(h)}catch{}})),new Po(u,e,s))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function gg(i){const e=i.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(a_(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(i_(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(u_(e))return"Blackberry";if(c_(e))return"Webos";if(s_(e))return"Safari";if((e.includes("chrome/")||o_(e))&&!e.includes("edge/"))return"Chrome";if(l_(e))return"Android";{const t=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,s=i.match(t);if((s==null?void 0:s.length)===2)return s[1]}return"Other"}function i_(i=Kt()){return/firefox\//i.test(i)}function s_(i=Kt()){const e=i.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function o_(i=Kt()){return/crios\//i.test(i)}function a_(i=Kt()){return/iemobile/i.test(i)}function l_(i=Kt()){return/android/i.test(i)}function u_(i=Kt()){return/blackberry/i.test(i)}function c_(i=Kt()){return/webos/i.test(i)}function tf(i=Kt()){return/iphone|ipad|ipod/i.test(i)||/macintosh/i.test(i)&&/mobile/i.test(i)}function NT(i=Kt()){var e;return tf(i)&&!!(!((e=window.navigator)===null||e===void 0)&&e.standalone)}function DT(){return qw()&&document.documentMode===10}function h_(i=Kt()){return tf(i)||l_(i)||c_(i)||u_(i)||/windows phone/i.test(i)||a_(i)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function d_(i,e=[]){let t;switch(i){case"Browser":t=gg(Kt());break;case"Worker":t=`${gg(Kt())}-${i}`;break;default:t=i}const s=e.length?e.join(","):"FirebaseCore-web";return`${t}/JsCore/${zo}/${s}`}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class OT{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,t){const s=u=>new Promise((h,m)=>{try{const g=e(u);h(g)}catch(g){m(g)}});s.onAbort=t,this.queue.push(s);const o=this.queue.length-1;return()=>{this.queue[o]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const t=[];try{for(const s of this.queue)await s(e),s.onAbort&&t.push(s.onAbort)}catch(s){t.reverse();for(const o of t)try{o()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:s==null?void 0:s.message})}}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function xT(i,e={}){return Bo(i,"GET","/v2/passwordPolicy",Zd(i,e))}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const VT=6;class LT{constructor(e){var t,s,o,u;const h=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=(t=h.minPasswordLength)!==null&&t!==void 0?t:VT,h.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=h.maxPasswordLength),h.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=h.containsLowercaseCharacter),h.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=h.containsUppercaseCharacter),h.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=h.containsNumericCharacter),h.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=h.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=(o=(s=e.allowedNonAlphanumericCharacters)===null||s===void 0?void 0:s.join(""))!==null&&o!==void 0?o:"",this.forceUpgradeOnSignin=(u=e.forceUpgradeOnSignin)!==null&&u!==void 0?u:!1,this.schemaVersion=e.schemaVersion}validatePassword(e){var t,s,o,u,h,m;const g={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,g),this.validatePasswordCharacterOptions(e,g),g.isValid&&(g.isValid=(t=g.meetsMinPasswordLength)!==null&&t!==void 0?t:!0),g.isValid&&(g.isValid=(s=g.meetsMaxPasswordLength)!==null&&s!==void 0?s:!0),g.isValid&&(g.isValid=(o=g.containsLowercaseLetter)!==null&&o!==void 0?o:!0),g.isValid&&(g.isValid=(u=g.containsUppercaseLetter)!==null&&u!==void 0?u:!0),g.isValid&&(g.isValid=(h=g.containsNumericCharacter)!==null&&h!==void 0?h:!0),g.isValid&&(g.isValid=(m=g.containsNonAlphanumericCharacter)!==null&&m!==void 0?m:!0),g}validatePasswordLengthOptions(e,t){const s=this.customStrengthOptions.minPasswordLength,o=this.customStrengthOptions.maxPasswordLength;s&&(t.meetsMinPasswordLength=e.length>=s),o&&(t.meetsMaxPasswordLength=e.length<=o)}validatePasswordCharacterOptions(e,t){this.updatePasswordCharacterOptionsStatuses(t,!1,!1,!1,!1);let s;for(let o=0;o<e.length;o++)s=e.charAt(o),this.updatePasswordCharacterOptionsStatuses(t,s>="a"&&s<="z",s>="A"&&s<="Z",s>="0"&&s<="9",this.allowedNonAlphanumericCharacters.includes(s))}updatePasswordCharacterOptionsStatuses(e,t,s,o,u){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=t)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=s)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=o)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=u))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class MT{constructor(e,t,s,o){this.app=e,this.heartbeatServiceProvider=t,this.appCheckServiceProvider=s,this.config=o,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new yg(this),this.idTokenSubscription=new yg(this),this.beforeStateQueue=new OT(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=Jy,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this._resolvePersistenceManagerAvailable=void 0,this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=o.sdkClientVersion,this._persistenceManagerAvailable=new Promise(u=>this._resolvePersistenceManagerAvailable=u)}_initializeWithPersistence(e,t){return t&&(this._popupRedirectResolver=Yr(t)),this._initializationPromise=this.queue(async()=>{var s,o,u;if(!this._deleted&&(this.persistenceManager=await Po.create(this,e),(s=this._resolvePersistenceManagerAvailable)===null||s===void 0||s.call(this),!this._deleted)){if(!((o=this._popupRedirectResolver)===null||o===void 0)&&o._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(t),this.lastNotifiedUid=((u=this.currentUser)===null||u===void 0?void 0:u.uid)||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const t=await Bu(this,{idToken:e}),s=await ir._fromGetAccountInfoResponse(this,t,e);await this.directlySetCurrentUser(s)}catch(t){console.warn("FirebaseServerApp could not login user with provided authIdToken: ",t),await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){var t;if(rr(this.app)){const h=this.app.settings.authIdToken;return h?new Promise(m=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(h).then(m,m))}):this.directlySetCurrentUser(null)}const s=await this.assertedPersistence.getCurrentUser();let o=s,u=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const h=(t=this.redirectUser)===null||t===void 0?void 0:t._redirectEventId,m=o==null?void 0:o._redirectEventId,g=await this.tryRedirectSignIn(e);(!h||h===m)&&(g!=null&&g.user)&&(o=g.user,u=!0)}if(!o)return this.directlySetCurrentUser(null);if(!o._redirectEventId){if(u)try{await this.beforeStateQueue.runMiddleware(o)}catch(h){o=s,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(h))}return o?this.reloadAndSetCurrentUserOrClear(o):this.directlySetCurrentUser(null)}return Ie(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===o._redirectEventId?this.directlySetCurrentUser(o):this.reloadAndSetCurrentUserOrClear(o)}async tryRedirectSignIn(e){let t=null;try{t=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return t}async reloadAndSetCurrentUserOrClear(e){try{await $u(e)}catch(t){if((t==null?void 0:t.code)!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=gT()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(rr(this.app))return Promise.reject(ks(this));const t=e?jt(e):null;return t&&Ie(t.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(t&&t._clone(this))}async _updateCurrentUser(e,t=!1){if(!this._deleted)return e&&Ie(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),t||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return rr(this.app)?Promise.reject(ks(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return rr(this.app)?Promise.reject(ks(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(Yr(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const t=this._getPasswordPolicyInternal();return t.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):t.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await xT(this),t=new LT(e);this.tenantId===null?this._projectPasswordPolicy=t:this._tenantPasswordPolicies[this.tenantId]=t}_getPersistenceType(){return this.assertedPersistence.persistence.type}_getPersistence(){return this.assertedPersistence.persistence}_updateErrorMap(e){this._errorFactory=new Ya("auth","Firebase",e())}onAuthStateChanged(e,t,s){return this.registerStateListener(this.authStateSubscription,e,t,s)}beforeAuthStateChanged(e,t){return this.beforeStateQueue.pushCallback(e,t)}onIdTokenChanged(e,t,s){return this.registerStateListener(this.idTokenSubscription,e,t,s)}authStateReady(){return new Promise((e,t)=>{if(this.currentUser)e();else{const s=this.onAuthStateChanged(()=>{s(),e()},t)}})}async revokeAccessToken(e){if(this.currentUser){const t=await this.currentUser.getIdToken(),s={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:t};this.tenantId!=null&&(s.tenantId=this.tenantId),await kT(this,s)}}toJSON(){var e;return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:(e=this._currentUser)===null||e===void 0?void 0:e.toJSON()}}async _setRedirectUser(e,t){const s=await this.getOrInitRedirectPersistenceManager(t);return e===null?s.removeCurrentUser():s.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const t=e&&Yr(e)||this._popupRedirectResolver;Ie(t,this,"argument-error"),this.redirectPersistenceManager=await Po.create(this,[Yr(t._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){var t,s;return this._isInitialized&&await this.queue(async()=>{}),((t=this._currentUser)===null||t===void 0?void 0:t._redirectEventId)===e?this._currentUser:((s=this.redirectUser)===null||s===void 0?void 0:s._redirectEventId)===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){var e,t;if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const s=(t=(e=this.currentUser)===null||e===void 0?void 0:e.uid)!==null&&t!==void 0?t:null;this.lastNotifiedUid!==s&&(this.lastNotifiedUid=s,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,t,s,o){if(this._deleted)return()=>{};const u=typeof t=="function"?t:t.next.bind(t);let h=!1;const m=this._isInitialized?Promise.resolve():this._initializationPromise;if(Ie(m,this,"internal-error"),m.then(()=>{h||u(this.currentUser)}),typeof t=="function"){const g=e.addObserver(t,s,o);return()=>{h=!0,g()}}else{const g=e.addObserver(t);return()=>{h=!0,g()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return Ie(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=d_(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){var e;const t={"X-Client-Version":this.clientVersion};this.app.options.appId&&(t["X-Firebase-gmpid"]=this.app.options.appId);const s=await((e=this.heartbeatServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getHeartbeatsHeader());s&&(t["X-Firebase-Client"]=s);const o=await this._getAppCheckToken();return o&&(t["X-Firebase-AppCheck"]=o),t}async _getAppCheckToken(){var e;if(rr(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const t=await((e=this.appCheckServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getToken());return t!=null&&t.error&&dT(`Error while retrieving App Check token: ${t.error}`),t==null?void 0:t.token}}function ac(i){return jt(i)}class yg{constructor(e){this.auth=e,this.observer=null,this.addObserver=e0(t=>this.observer=t)}get next(){return Ie(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let nf={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function bT(i){nf=i}function FT(i){return nf.loadJS(i)}function UT(){return nf.gapiScript}function jT(i){return`__${i}${Math.floor(Math.random()*1e6)}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function zT(i,e){const t=Kd(i,"auth");if(t.isInitialized()){const o=t.getImmediate(),u=t.getOptions();if(Ns(u,e??{}))return o;Ar(o,"already-initialized")}return t.initialize({options:e})}function BT(i,e){const t=(e==null?void 0:e.persistence)||[],s=(Array.isArray(t)?t:[t]).map(Yr);e!=null&&e.errorMap&&i._updateErrorMap(e.errorMap),i._initializeWithPersistence(s,e==null?void 0:e.popupRedirectResolver)}function $T(i,e,t){const s=ac(i);Ie(/^https?:\/\//.test(e),s,"invalid-emulator-scheme");const o=!1,u=f_(e),{host:h,port:m}=HT(e),g=m===null?"":`:${m}`,_={url:`${u}//${h}${g}/`},w=Object.freeze({host:h,port:m,protocol:u.replace(":",""),options:Object.freeze({disableWarnings:o})});if(!s._canInitEmulator){Ie(s.config.emulator&&s.emulatorConfig,s,"emulator-config-failed"),Ie(Ns(_,s.config.emulator)&&Ns(w,s.emulatorConfig),s,"emulator-config-failed");return}s.config.emulator=_,s.emulatorConfig=w,s.settings.appVerificationDisabledForTesting=!0,jo(h)?($y(`${u}//${h}${g}`),Hy("Auth",!0)):WT()}function f_(i){const e=i.indexOf(":");return e<0?"":i.substr(0,e+1)}function HT(i){const e=f_(i),t=/(\/\/)?([^?#/]+)/.exec(i.substr(e.length));if(!t)return{host:"",port:null};const s=t[2].split("@").pop()||"",o=/^(\[[^\]]+\])(:|$)/.exec(s);if(o){const u=o[1];return{host:u,port:_g(s.substr(u.length+1))}}else{const[u,h]=s.split(":");return{host:u,port:_g(h)}}}function _g(i){if(!i)return null;const e=Number(i);return isNaN(e)?null:e}function WT(){function i(){const e=document.createElement("p"),t=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",t.position="fixed",t.width="100%",t.backgroundColor="#ffffff",t.border=".1em solid #000000",t.color="#b50000",t.bottom="0px",t.left="0px",t.margin="0px",t.zIndex="10000",t.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof console<"u"&&typeof console.info=="function"&&console.info("WARNING: You are using the Auth Emulator, which is intended for local testing only.  Do not use with production credentials."),typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",i):i())}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class p_{constructor(e,t){this.providerId=e,this.signInMethod=t}toJSON(){return Qr("not implemented")}_getIdTokenResponse(e){return Qr("not implemented")}_linkToIdToken(e,t){return Qr("not implemented")}_getReauthenticationResolver(e){return Qr("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ko(i,e){return ET(i,"POST","/v1/accounts:signInWithIdp",Zd(i,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qT="http://localhost";class Os extends p_{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const t=new Os(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(t.idToken=e.idToken),e.accessToken&&(t.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(t.nonce=e.nonce),e.pendingToken&&(t.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(t.accessToken=e.oauthToken,t.secret=e.oauthTokenSecret):Ar("argument-error"),t}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e,{providerId:s,signInMethod:o}=t,u=Qd(t,["providerId","signInMethod"]);if(!s||!o)return null;const h=new Os(s,o);return h.idToken=u.idToken||void 0,h.accessToken=u.accessToken||void 0,h.secret=u.secret,h.nonce=u.nonce,h.pendingToken=u.pendingToken||null,h}_getIdTokenResponse(e){const t=this.buildRequest();return ko(e,t)}_linkToIdToken(e,t){const s=this.buildRequest();return s.idToken=t,ko(e,s)}_getReauthenticationResolver(e){const t=this.buildRequest();return t.autoCreate=!1,ko(e,t)}buildRequest(){const e={requestUri:qT,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const t={};this.idToken&&(t.id_token=this.idToken),this.accessToken&&(t.access_token=this.accessToken),this.secret&&(t.oauth_token_secret=this.secret),t.providerId=this.providerId,this.nonce&&!this.pendingToken&&(t.nonce=this.nonce),e.postBody=Xa(t)}return e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rf{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Za extends rf{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xi extends Za{constructor(){super("facebook.com")}static credential(e){return Os._fromParams({providerId:xi.PROVIDER_ID,signInMethod:xi.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return xi.credentialFromTaggedObject(e)}static credentialFromError(e){return xi.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return xi.credential(e.oauthAccessToken)}catch{return null}}}xi.FACEBOOK_SIGN_IN_METHOD="facebook.com";xi.PROVIDER_ID="facebook.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Kr extends Za{constructor(){super("google.com"),this.addScope("profile")}static credential(e,t){return Os._fromParams({providerId:Kr.PROVIDER_ID,signInMethod:Kr.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:t})}static credentialFromResult(e){return Kr.credentialFromTaggedObject(e)}static credentialFromError(e){return Kr.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:s}=e;if(!t&&!s)return null;try{return Kr.credential(t,s)}catch{return null}}}Kr.GOOGLE_SIGN_IN_METHOD="google.com";Kr.PROVIDER_ID="google.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Vi extends Za{constructor(){super("github.com")}static credential(e){return Os._fromParams({providerId:Vi.PROVIDER_ID,signInMethod:Vi.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Vi.credentialFromTaggedObject(e)}static credentialFromError(e){return Vi.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Vi.credential(e.oauthAccessToken)}catch{return null}}}Vi.GITHUB_SIGN_IN_METHOD="github.com";Vi.PROVIDER_ID="github.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Li extends Za{constructor(){super("twitter.com")}static credential(e,t){return Os._fromParams({providerId:Li.PROVIDER_ID,signInMethod:Li.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:t})}static credentialFromResult(e){return Li.credentialFromTaggedObject(e)}static credentialFromError(e){return Li.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:t,oauthTokenSecret:s}=e;if(!t||!s)return null;try{return Li.credential(t,s)}catch{return null}}}Li.TWITTER_SIGN_IN_METHOD="twitter.com";Li.PROVIDER_ID="twitter.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Vo{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,t,s,o=!1){const u=await ir._fromIdTokenResponse(e,s,o),h=vg(s);return new Vo({user:u,providerId:h,_tokenResponse:s,operationType:t})}static async _forOperation(e,t,s){await e._updateTokensIfNecessary(s,!0);const o=vg(s);return new Vo({user:e,providerId:o,_tokenResponse:s,operationType:t})}}function vg(i){return i.providerId?i.providerId:"phoneNumber"in i?"phone":null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Hu extends ni{constructor(e,t,s,o){var u;super(t.code,t.message),this.operationType=s,this.user=o,Object.setPrototypeOf(this,Hu.prototype),this.customData={appName:e.name,tenantId:(u=e.tenantId)!==null&&u!==void 0?u:void 0,_serverResponse:t.customData._serverResponse,operationType:s}}static _fromErrorAndOperation(e,t,s,o){return new Hu(e,t,s,o)}}function m_(i,e,t,s){return(e==="reauthenticate"?t._getReauthenticationResolver(i):t._getIdTokenResponse(i)).catch(u=>{throw u.code==="auth/multi-factor-auth-required"?Hu._fromErrorAndOperation(i,u,e,s):u})}async function GT(i,e,t=!1){const s=await za(i,e._linkToIdToken(i.auth,await i.getIdToken()),t);return Vo._forOperation(i,"link",s)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function KT(i,e,t=!1){const{auth:s}=i;if(rr(s.app))return Promise.reject(ks(s));const o="reauthenticate";try{const u=await za(i,m_(s,o,e,i),t);Ie(u.idToken,s,"internal-error");const h=ef(u.idToken);Ie(h,s,"internal-error");const{sub:m}=h;return Ie(i.uid===m,s,"user-mismatch"),Vo._forOperation(i,o,u)}catch(u){throw(u==null?void 0:u.code)==="auth/user-not-found"&&Ar(s,"user-mismatch"),u}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function QT(i,e,t=!1){if(rr(i.app))return Promise.reject(ks(i));const s="signIn",o=await m_(i,s,e),u=await Vo._fromIdTokenResponse(i,s,o);return t||await i._updateCurrentUser(u.user),u}function YT(i,e,t,s){return jt(i).onIdTokenChanged(e,t,s)}function XT(i,e,t){return jt(i).beforeAuthStateChanged(e,t)}function JT(i,e,t,s){return jt(i).onAuthStateChanged(e,t,s)}function fd(i){return jt(i).signOut()}const Wu="__sak";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class g_{constructor(e,t){this.storageRetriever=e,this.type=t}_isAvailable(){try{return this.storage?(this.storage.setItem(Wu,"1"),this.storage.removeItem(Wu),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,t){return this.storage.setItem(e,JSON.stringify(t)),Promise.resolve()}_get(e){const t=this.storage.getItem(e);return Promise.resolve(t?JSON.parse(t):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ZT=1e3,eI=10;class y_ extends g_{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,t)=>this.onStorageEvent(e,t),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=h_(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const t of Object.keys(this.listeners)){const s=this.storage.getItem(t),o=this.localCache[t];s!==o&&e(t,o,s)}}onStorageEvent(e,t=!1){if(!e.key){this.forAllChangedKeys((h,m,g)=>{this.notifyListeners(h,g)});return}const s=e.key;t?this.detachListener():this.stopPolling();const o=()=>{const h=this.storage.getItem(s);!t&&this.localCache[s]===h||this.notifyListeners(s,h)},u=this.storage.getItem(s);DT()&&u!==e.newValue&&e.newValue!==e.oldValue?setTimeout(o,eI):o()}notifyListeners(e,t){this.localCache[e]=t;const s=this.listeners[e];if(s)for(const o of Array.from(s))o(t&&JSON.parse(t))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,t,s)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:t,newValue:s}),!0)})},ZT)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,t){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,t){await super._set(e,t),this.localCache[e]=JSON.stringify(t)}async _get(e){const t=await super._get(e);return this.localCache[e]=JSON.stringify(t),t}async _remove(e){await super._remove(e),delete this.localCache[e]}}y_.type="LOCAL";const tI=y_;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class __ extends g_{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,t){}_removeListener(e,t){}}__.type="SESSION";const v_=__;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function nI(i){return Promise.all(i.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(t){return{fulfilled:!1,reason:t}}}))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lc{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const t=this.receivers.find(o=>o.isListeningto(e));if(t)return t;const s=new lc(e);return this.receivers.push(s),s}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const t=e,{eventId:s,eventType:o,data:u}=t.data,h=this.handlersMap[o];if(!(h!=null&&h.size))return;t.ports[0].postMessage({status:"ack",eventId:s,eventType:o});const m=Array.from(h).map(async _=>_(t.origin,u)),g=await nI(m);t.ports[0].postMessage({status:"done",eventId:s,eventType:o,response:g})}_subscribe(e,t){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(t)}_unsubscribe(e,t){this.handlersMap[e]&&t&&this.handlersMap[e].delete(t),(!t||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}lc.receivers=[];/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function sf(i="",e=10){let t="";for(let s=0;s<e;s++)t+=Math.floor(Math.random()*10);return i+t}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rI{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,t,s=50){const o=typeof MessageChannel<"u"?new MessageChannel:null;if(!o)throw new Error("connection_unavailable");let u,h;return new Promise((m,g)=>{const _=sf("",20);o.port1.start();const w=setTimeout(()=>{g(new Error("unsupported_event"))},s);h={messageChannel:o,onMessage(I){const R=I;if(R.data.eventId===_)switch(R.data.status){case"ack":clearTimeout(w),u=setTimeout(()=>{g(new Error("timeout"))},3e3);break;case"done":clearTimeout(u),m(R.data.response);break;default:clearTimeout(w),clearTimeout(u),g(new Error("invalid_response"));break}}},this.handlers.add(h),o.port1.addEventListener("message",h.onMessage),this.target.postMessage({eventType:e,eventId:_,data:t},[o.port2])}).finally(()=>{h&&this.removeMessageHandler(h)})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vr(){return window}function iI(i){vr().location.href=i}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function E_(){return typeof vr().WorkerGlobalScope<"u"&&typeof vr().importScripts=="function"}async function sI(){if(!(navigator!=null&&navigator.serviceWorker))return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function oI(){var i;return((i=navigator==null?void 0:navigator.serviceWorker)===null||i===void 0?void 0:i.controller)||null}function aI(){return E_()?self:null}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const w_="firebaseLocalStorageDb",lI=1,qu="firebaseLocalStorage",T_="fbase_key";class el{constructor(e){this.request=e}toPromise(){return new Promise((e,t)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{t(this.request.error)})})}}function uc(i,e){return i.transaction([qu],e?"readwrite":"readonly").objectStore(qu)}function uI(){const i=indexedDB.deleteDatabase(w_);return new el(i).toPromise()}function Rd(){const i=indexedDB.open(w_,lI);return new Promise((e,t)=>{i.addEventListener("error",()=>{t(i.error)}),i.addEventListener("upgradeneeded",()=>{const s=i.result;try{s.createObjectStore(qu,{keyPath:T_})}catch(o){t(o)}}),i.addEventListener("success",async()=>{const s=i.result;s.objectStoreNames.contains(qu)?e(s):(s.close(),await uI(),e(await Rd()))})})}async function Eg(i,e,t){const s=uc(i,!0).put({[T_]:e,value:t});return new el(s).toPromise()}async function cI(i,e){const t=uc(i,!1).get(e),s=await new el(t).toPromise();return s===void 0?null:s.value}function wg(i,e){const t=uc(i,!0).delete(e);return new el(t).toPromise()}const hI=800,dI=3;class I_{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await Rd(),this.db)}async _withRetries(e){let t=0;for(;;)try{const s=await this._openDb();return await e(s)}catch(s){if(t++>dI)throw s;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return E_()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=lc._getInstance(aI()),this.receiver._subscribe("keyChanged",async(e,t)=>({keyProcessed:(await this._poll()).includes(t.key)})),this.receiver._subscribe("ping",async(e,t)=>["keyChanged"])}async initializeSender(){var e,t;if(this.activeServiceWorker=await sI(),!this.activeServiceWorker)return;this.sender=new rI(this.activeServiceWorker);const s=await this.sender._send("ping",{},800);s&&!((e=s[0])===null||e===void 0)&&e.fulfilled&&!((t=s[0])===null||t===void 0)&&t.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||oI()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await Rd();return await Eg(e,Wu,"1"),await wg(e,Wu),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,t){return this._withPendingWrite(async()=>(await this._withRetries(s=>Eg(s,e,t)),this.localCache[e]=t,this.notifyServiceWorker(e)))}async _get(e){const t=await this._withRetries(s=>cI(s,e));return this.localCache[e]=t,t}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(t=>wg(t,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(o=>{const u=uc(o,!1).getAll();return new el(u).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const t=[],s=new Set;if(e.length!==0)for(const{fbase_key:o,value:u}of e)s.add(o),JSON.stringify(this.localCache[o])!==JSON.stringify(u)&&(this.notifyListeners(o,u),t.push(o));for(const o of Object.keys(this.localCache))this.localCache[o]&&!s.has(o)&&(this.notifyListeners(o,null),t.push(o));return t}notifyListeners(e,t){this.localCache[e]=t;const s=this.listeners[e];if(s)for(const o of Array.from(s))o(t)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),hI)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,t){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}I_.type="LOCAL";const fI=I_;new Ja(3e4,6e4);/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function S_(i,e){return e?Yr(e):(Ie(i._popupRedirectResolver,i,"argument-error"),i._popupRedirectResolver)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class of extends p_{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return ko(e,this._buildIdpRequest())}_linkToIdToken(e,t){return ko(e,this._buildIdpRequest(t))}_getReauthenticationResolver(e){return ko(e,this._buildIdpRequest())}_buildIdpRequest(e){const t={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(t.idToken=e),t}}function pI(i){return QT(i.auth,new of(i),i.bypassAuthState)}function mI(i){const{auth:e,user:t}=i;return Ie(t,e,"internal-error"),KT(t,new of(i),i.bypassAuthState)}async function gI(i){const{auth:e,user:t}=i;return Ie(t,e,"internal-error"),GT(t,new of(i),i.bypassAuthState)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class A_{constructor(e,t,s,o,u=!1){this.auth=e,this.resolver=s,this.user=o,this.bypassAuthState=u,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(t)?t:[t]}execute(){return new Promise(async(e,t)=>{this.pendingPromise={resolve:e,reject:t};try{this.eventManager=await this.resolver._initialize(this.auth),await this.onExecution(),this.eventManager.registerConsumer(this)}catch(s){this.reject(s)}})}async onAuthEvent(e){const{urlResponse:t,sessionId:s,postBody:o,tenantId:u,error:h,type:m}=e;if(h){this.reject(h);return}const g={auth:this.auth,requestUri:t,sessionId:s,tenantId:u||void 0,postBody:o||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(m)(g))}catch(_){this.reject(_)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return pI;case"linkViaPopup":case"linkViaRedirect":return gI;case"reauthViaPopup":case"reauthViaRedirect":return mI;default:Ar(this.auth,"internal-error")}}resolve(e){Zr(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){Zr(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const yI=new Ja(2e3,1e4);async function _I(i,e,t){if(rr(i.app))return Promise.reject(sr(i,"operation-not-supported-in-this-environment"));const s=ac(i);fT(i,e,rf);const o=S_(s,t);return new Rs(s,"signInViaPopup",e,o).executeNotNull()}class Rs extends A_{constructor(e,t,s,o,u){super(e,t,o,u),this.provider=s,this.authWindow=null,this.pollId=null,Rs.currentPopupAction&&Rs.currentPopupAction.cancel(),Rs.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return Ie(e,this.auth,"internal-error"),e}async onExecution(){Zr(this.filter.length===1,"Popup operations only handle one event");const e=sf();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(t=>{this.reject(t)}),this.resolver._isIframeWebStorageSupported(this.auth,t=>{t||this.reject(sr(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){var e;return((e=this.authWindow)===null||e===void 0?void 0:e.associatedEvent)||null}cancel(){this.reject(sr(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,Rs.currentPopupAction=null}pollUserCancellation(){const e=()=>{var t,s;if(!((s=(t=this.authWindow)===null||t===void 0?void 0:t.window)===null||s===void 0)&&s.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(sr(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,yI.get())};e()}}Rs.currentPopupAction=null;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const vI="pendingRedirect",Nu=new Map;class EI extends A_{constructor(e,t,s=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],t,void 0,s),this.eventId=null}async execute(){let e=Nu.get(this.auth._key());if(!e){try{const s=await wI(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(s)}catch(t){e=()=>Promise.reject(t)}Nu.set(this.auth._key(),e)}return this.bypassAuthState||Nu.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const t=await this.auth._redirectUserForId(e.eventId);if(t)return this.user=t,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function wI(i,e){const t=SI(e),s=II(i);if(!await s._isAvailable())return!1;const o=await s._get(t)==="true";return await s._remove(t),o}function TI(i,e){Nu.set(i._key(),e)}function II(i){return Yr(i._redirectPersistence)}function SI(i){return ku(vI,i.config.apiKey,i.name)}async function AI(i,e,t=!1){if(rr(i.app))return Promise.reject(ks(i));const s=ac(i),o=S_(s,e),h=await new EI(s,o,t).execute();return h&&!t&&(delete h.user._redirectEventId,await s._persistUserIfCurrent(h.user),await s._setRedirectUser(null,e)),h}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const RI=600*1e3;class CI{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let t=!1;return this.consumers.forEach(s=>{this.isEventForConsumer(e,s)&&(t=!0,this.sendToConsumer(e,s),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!PI(e)||(this.hasHandledPotentialRedirect=!0,t||(this.queuedRedirectEvent=e,t=!0)),t}sendToConsumer(e,t){var s;if(e.error&&!R_(e)){const o=((s=e.error.code)===null||s===void 0?void 0:s.split("auth/")[1])||"internal-error";t.onError(sr(this.auth,o))}else t.onAuthEvent(e)}isEventForConsumer(e,t){const s=t.eventId===null||!!e.eventId&&e.eventId===t.eventId;return t.filter.includes(e.type)&&s}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=RI&&this.cachedEventUids.clear(),this.cachedEventUids.has(Tg(e))}saveEventToCache(e){this.cachedEventUids.add(Tg(e)),this.lastProcessedEventTime=Date.now()}}function Tg(i){return[i.type,i.eventId,i.sessionId,i.tenantId].filter(e=>e).join("-")}function R_({type:i,error:e}){return i==="unknown"&&(e==null?void 0:e.code)==="auth/no-auth-event"}function PI(i){switch(i.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return R_(i);default:return!1}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function kI(i,e={}){return Bo(i,"GET","/v1/projects",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const NI=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,DI=/^https?/;async function OI(i){if(i.config.emulator)return;const{authorizedDomains:e}=await kI(i);for(const t of e)try{if(xI(t))return}catch{}Ar(i,"unauthorized-domain")}function xI(i){const e=Sd(),{protocol:t,hostname:s}=new URL(e);if(i.startsWith("chrome-extension://")){const h=new URL(i);return h.hostname===""&&s===""?t==="chrome-extension:"&&i.replace("chrome-extension://","")===e.replace("chrome-extension://",""):t==="chrome-extension:"&&h.hostname===s}if(!DI.test(t))return!1;if(NI.test(i))return s===i;const o=i.replace(/\./g,"\\.");return new RegExp("^(.+\\."+o+"|"+o+")$","i").test(s)}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const VI=new Ja(3e4,6e4);function Ig(){const i=vr().___jsl;if(i!=null&&i.H){for(const e of Object.keys(i.H))if(i.H[e].r=i.H[e].r||[],i.H[e].L=i.H[e].L||[],i.H[e].r=[...i.H[e].L],i.CP)for(let t=0;t<i.CP.length;t++)i.CP[t]=null}}function LI(i){return new Promise((e,t)=>{var s,o,u;function h(){Ig(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{Ig(),t(sr(i,"network-request-failed"))},timeout:VI.get()})}if(!((o=(s=vr().gapi)===null||s===void 0?void 0:s.iframes)===null||o===void 0)&&o.Iframe)e(gapi.iframes.getContext());else if(!((u=vr().gapi)===null||u===void 0)&&u.load)h();else{const m=jT("iframefcb");return vr()[m]=()=>{gapi.load?h():t(sr(i,"network-request-failed"))},FT(`${UT()}?onload=${m}`).catch(g=>t(g))}}).catch(e=>{throw Du=null,e})}let Du=null;function MI(i){return Du=Du||LI(i),Du}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const bI=new Ja(5e3,15e3),FI="__/auth/iframe",UI="emulator/auth/iframe",jI={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},zI=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function BI(i){const e=i.config;Ie(e.authDomain,i,"auth-domain-config-required");const t=e.emulator?Jd(e,UI):`https://${i.config.authDomain}/${FI}`,s={apiKey:e.apiKey,appName:i.name,v:zo},o=zI.get(i.config.apiHost);o&&(s.eid=o);const u=i._getFrameworks();return u.length&&(s.fw=u.join(",")),`${t}?${Xa(s).slice(1)}`}async function $I(i){const e=await MI(i),t=vr().gapi;return Ie(t,i,"internal-error"),e.open({where:document.body,url:BI(i),messageHandlersFilter:t.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:jI,dontclear:!0},s=>new Promise(async(o,u)=>{await s.restyle({setHideOnLeave:!1});const h=sr(i,"network-request-failed"),m=vr().setTimeout(()=>{u(h)},bI.get());function g(){vr().clearTimeout(m),o(s)}s.ping(g).then(g,()=>{u(h)})}))}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const HI={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},WI=500,qI=600,GI="_blank",KI="http://localhost";class Sg{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function QI(i,e,t,s=WI,o=qI){const u=Math.max((window.screen.availHeight-o)/2,0).toString(),h=Math.max((window.screen.availWidth-s)/2,0).toString();let m="";const g=Object.assign(Object.assign({},HI),{width:s.toString(),height:o.toString(),top:u,left:h}),_=Kt().toLowerCase();t&&(m=o_(_)?GI:t),i_(_)&&(e=e||KI,g.scrollbars="yes");const w=Object.entries(g).reduce((R,[z,G])=>`${R}${z}=${G},`,"");if(NT(_)&&m!=="_self")return YI(e||"",m),new Sg(null);const I=window.open(e||"",m,w);Ie(I,i,"popup-blocked");try{I.focus()}catch{}return new Sg(I)}function YI(i,e){const t=document.createElement("a");t.href=i,t.target=e;const s=document.createEvent("MouseEvent");s.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),t.dispatchEvent(s)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const XI="__/auth/handler",JI="emulator/auth/handler",ZI=encodeURIComponent("fac");async function Ag(i,e,t,s,o,u){Ie(i.config.authDomain,i,"auth-domain-config-required"),Ie(i.config.apiKey,i,"invalid-api-key");const h={apiKey:i.config.apiKey,appName:i.name,authType:t,redirectUrl:s,v:zo,eventId:o};if(e instanceof rf){e.setDefaultLanguage(i.languageCode),h.providerId=e.providerId||"",Zw(e.getCustomParameters())||(h.customParameters=JSON.stringify(e.getCustomParameters()));for(const[w,I]of Object.entries({}))h[w]=I}if(e instanceof Za){const w=e.getScopes().filter(I=>I!=="");w.length>0&&(h.scopes=w.join(","))}i.tenantId&&(h.tid=i.tenantId);const m=h;for(const w of Object.keys(m))m[w]===void 0&&delete m[w];const g=await i._getAppCheckToken(),_=g?`#${ZI}=${encodeURIComponent(g)}`:"";return`${eS(i)}?${Xa(m).slice(1)}${_}`}function eS({config:i}){return i.emulator?Jd(i,JI):`https://${i.authDomain}/${XI}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const pd="webStorageSupport";class tS{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=v_,this._completeRedirectFn=AI,this._overrideRedirectResult=TI}async _openPopup(e,t,s,o){var u;Zr((u=this.eventManagers[e._key()])===null||u===void 0?void 0:u.manager,"_initialize() not called before _openPopup()");const h=await Ag(e,t,s,Sd(),o);return QI(e,h,sf())}async _openRedirect(e,t,s,o){await this._originValidation(e);const u=await Ag(e,t,s,Sd(),o);return iI(u),new Promise(()=>{})}_initialize(e){const t=e._key();if(this.eventManagers[t]){const{manager:o,promise:u}=this.eventManagers[t];return o?Promise.resolve(o):(Zr(u,"If manager is not set, promise should be"),u)}const s=this.initAndGetManager(e);return this.eventManagers[t]={promise:s},s.catch(()=>{delete this.eventManagers[t]}),s}async initAndGetManager(e){const t=await $I(e),s=new CI(e);return t.register("authEvent",o=>(Ie(o==null?void 0:o.authEvent,e,"invalid-auth-event"),{status:s.onEvent(o.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:s},this.iframes[e._key()]=t,s}_isIframeWebStorageSupported(e,t){this.iframes[e._key()].send(pd,{type:pd},o=>{var u;const h=(u=o==null?void 0:o[0])===null||u===void 0?void 0:u[pd];h!==void 0&&t(!!h),Ar(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const t=e._key();return this.originValidationPromises[t]||(this.originValidationPromises[t]=OI(e)),this.originValidationPromises[t]}get _shouldInitProactively(){return h_()||s_()||tf()}}const nS=tS;var Rg="@firebase/auth",Cg="1.10.8";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rS{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){var e;return this.assertAuthConfigured(),((e=this.auth.currentUser)===null||e===void 0?void 0:e.uid)||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const t=this.auth.onIdTokenChanged(s=>{e((s==null?void 0:s.stsTokenManager.accessToken)||null)});this.internalListeners.set(e,t),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const t=this.internalListeners.get(e);t&&(this.internalListeners.delete(e),t(),this.updateProactiveRefresh())}assertAuthConfigured(){Ie(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function iS(i){switch(i){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function sS(i){xo(new Ds("auth",(e,{options:t})=>{const s=e.getProvider("app").getImmediate(),o=e.getProvider("heartbeat"),u=e.getProvider("app-check-internal"),{apiKey:h,authDomain:m}=s.options;Ie(h&&!h.includes(":"),"invalid-api-key",{appName:s.name});const g={apiKey:h,authDomain:m,clientPlatform:i,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:d_(i)},_=new MT(s,o,u,g);return BT(_,t),_},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,s)=>{e.getProvider("auth-internal").initialize()})),xo(new Ds("auth-internal",e=>{const t=ac(e.getProvider("auth").getImmediate());return(s=>new rS(s))(t)},"PRIVATE").setInstantiationMode("EXPLICIT")),Ui(Rg,Cg,iS(i)),Ui(Rg,Cg,"esm2017")}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const oS=300,aS=By("authIdTokenMaxAge")||oS;let Pg=null;const lS=i=>async e=>{const t=e&&await e.getIdTokenResult(),s=t&&(new Date().getTime()-Date.parse(t.issuedAtTime))/1e3;if(s&&s>aS)return;const o=t==null?void 0:t.token;Pg!==o&&(Pg=o,await fetch(i,{method:o?"POST":"DELETE",headers:o?{Authorization:`Bearer ${o}`}:{}}))};function uS(i=Ky()){const e=Kd(i,"auth");if(e.isInitialized())return e.getImmediate();const t=zT(i,{popupRedirectResolver:nS,persistence:[fI,tI,v_]}),s=By("authTokenSyncURL");if(s&&typeof isSecureContext=="boolean"&&isSecureContext){const u=new URL(s,location.origin);if(location.origin===u.origin){const h=lS(u.toString());XT(t,h,()=>h(t.currentUser)),YT(t,m=>h(m))}}const o=jy("auth");return o&&$T(t,`http://${o}`),t}function cS(){var i,e;return(e=(i=document.getElementsByTagName("head"))===null||i===void 0?void 0:i[0])!==null&&e!==void 0?e:document}bT({loadJS(i){return new Promise((e,t)=>{const s=document.createElement("script");s.setAttribute("src",i),s.onload=e,s.onerror=o=>{const u=sr("internal-error");u.customData=o,t(u)},s.type="text/javascript",s.charset="UTF-8",cS().appendChild(s)})},gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});sS("Browser");var hS="firebase",dS="11.10.0";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */Ui(hS,dS,"app");var kg=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var ji,C_;(function(){var i;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(N,T){function C(){}C.prototype=T.prototype,N.D=T.prototype,N.prototype=new C,N.prototype.constructor=N,N.C=function(k,O,V){for(var A=Array(arguments.length-2),be=2;be<arguments.length;be++)A[be-2]=arguments[be];return T.prototype[O].apply(k,A)}}function t(){this.blockSize=-1}function s(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.B=Array(this.blockSize),this.o=this.h=0,this.s()}e(s,t),s.prototype.s=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function o(N,T,C){C||(C=0);var k=Array(16);if(typeof T=="string")for(var O=0;16>O;++O)k[O]=T.charCodeAt(C++)|T.charCodeAt(C++)<<8|T.charCodeAt(C++)<<16|T.charCodeAt(C++)<<24;else for(O=0;16>O;++O)k[O]=T[C++]|T[C++]<<8|T[C++]<<16|T[C++]<<24;T=N.g[0],C=N.g[1],O=N.g[2];var V=N.g[3],A=T+(V^C&(O^V))+k[0]+3614090360&4294967295;T=C+(A<<7&4294967295|A>>>25),A=V+(O^T&(C^O))+k[1]+3905402710&4294967295,V=T+(A<<12&4294967295|A>>>20),A=O+(C^V&(T^C))+k[2]+606105819&4294967295,O=V+(A<<17&4294967295|A>>>15),A=C+(T^O&(V^T))+k[3]+3250441966&4294967295,C=O+(A<<22&4294967295|A>>>10),A=T+(V^C&(O^V))+k[4]+4118548399&4294967295,T=C+(A<<7&4294967295|A>>>25),A=V+(O^T&(C^O))+k[5]+1200080426&4294967295,V=T+(A<<12&4294967295|A>>>20),A=O+(C^V&(T^C))+k[6]+2821735955&4294967295,O=V+(A<<17&4294967295|A>>>15),A=C+(T^O&(V^T))+k[7]+4249261313&4294967295,C=O+(A<<22&4294967295|A>>>10),A=T+(V^C&(O^V))+k[8]+1770035416&4294967295,T=C+(A<<7&4294967295|A>>>25),A=V+(O^T&(C^O))+k[9]+2336552879&4294967295,V=T+(A<<12&4294967295|A>>>20),A=O+(C^V&(T^C))+k[10]+4294925233&4294967295,O=V+(A<<17&4294967295|A>>>15),A=C+(T^O&(V^T))+k[11]+2304563134&4294967295,C=O+(A<<22&4294967295|A>>>10),A=T+(V^C&(O^V))+k[12]+1804603682&4294967295,T=C+(A<<7&4294967295|A>>>25),A=V+(O^T&(C^O))+k[13]+4254626195&4294967295,V=T+(A<<12&4294967295|A>>>20),A=O+(C^V&(T^C))+k[14]+2792965006&4294967295,O=V+(A<<17&4294967295|A>>>15),A=C+(T^O&(V^T))+k[15]+1236535329&4294967295,C=O+(A<<22&4294967295|A>>>10),A=T+(O^V&(C^O))+k[1]+4129170786&4294967295,T=C+(A<<5&4294967295|A>>>27),A=V+(C^O&(T^C))+k[6]+3225465664&4294967295,V=T+(A<<9&4294967295|A>>>23),A=O+(T^C&(V^T))+k[11]+643717713&4294967295,O=V+(A<<14&4294967295|A>>>18),A=C+(V^T&(O^V))+k[0]+3921069994&4294967295,C=O+(A<<20&4294967295|A>>>12),A=T+(O^V&(C^O))+k[5]+3593408605&4294967295,T=C+(A<<5&4294967295|A>>>27),A=V+(C^O&(T^C))+k[10]+38016083&4294967295,V=T+(A<<9&4294967295|A>>>23),A=O+(T^C&(V^T))+k[15]+3634488961&4294967295,O=V+(A<<14&4294967295|A>>>18),A=C+(V^T&(O^V))+k[4]+3889429448&4294967295,C=O+(A<<20&4294967295|A>>>12),A=T+(O^V&(C^O))+k[9]+568446438&4294967295,T=C+(A<<5&4294967295|A>>>27),A=V+(C^O&(T^C))+k[14]+3275163606&4294967295,V=T+(A<<9&4294967295|A>>>23),A=O+(T^C&(V^T))+k[3]+4107603335&4294967295,O=V+(A<<14&4294967295|A>>>18),A=C+(V^T&(O^V))+k[8]+1163531501&4294967295,C=O+(A<<20&4294967295|A>>>12),A=T+(O^V&(C^O))+k[13]+2850285829&4294967295,T=C+(A<<5&4294967295|A>>>27),A=V+(C^O&(T^C))+k[2]+4243563512&4294967295,V=T+(A<<9&4294967295|A>>>23),A=O+(T^C&(V^T))+k[7]+1735328473&4294967295,O=V+(A<<14&4294967295|A>>>18),A=C+(V^T&(O^V))+k[12]+2368359562&4294967295,C=O+(A<<20&4294967295|A>>>12),A=T+(C^O^V)+k[5]+4294588738&4294967295,T=C+(A<<4&4294967295|A>>>28),A=V+(T^C^O)+k[8]+2272392833&4294967295,V=T+(A<<11&4294967295|A>>>21),A=O+(V^T^C)+k[11]+1839030562&4294967295,O=V+(A<<16&4294967295|A>>>16),A=C+(O^V^T)+k[14]+4259657740&4294967295,C=O+(A<<23&4294967295|A>>>9),A=T+(C^O^V)+k[1]+2763975236&4294967295,T=C+(A<<4&4294967295|A>>>28),A=V+(T^C^O)+k[4]+1272893353&4294967295,V=T+(A<<11&4294967295|A>>>21),A=O+(V^T^C)+k[7]+4139469664&4294967295,O=V+(A<<16&4294967295|A>>>16),A=C+(O^V^T)+k[10]+3200236656&4294967295,C=O+(A<<23&4294967295|A>>>9),A=T+(C^O^V)+k[13]+681279174&4294967295,T=C+(A<<4&4294967295|A>>>28),A=V+(T^C^O)+k[0]+3936430074&4294967295,V=T+(A<<11&4294967295|A>>>21),A=O+(V^T^C)+k[3]+3572445317&4294967295,O=V+(A<<16&4294967295|A>>>16),A=C+(O^V^T)+k[6]+76029189&4294967295,C=O+(A<<23&4294967295|A>>>9),A=T+(C^O^V)+k[9]+3654602809&4294967295,T=C+(A<<4&4294967295|A>>>28),A=V+(T^C^O)+k[12]+3873151461&4294967295,V=T+(A<<11&4294967295|A>>>21),A=O+(V^T^C)+k[15]+530742520&4294967295,O=V+(A<<16&4294967295|A>>>16),A=C+(O^V^T)+k[2]+3299628645&4294967295,C=O+(A<<23&4294967295|A>>>9),A=T+(O^(C|~V))+k[0]+4096336452&4294967295,T=C+(A<<6&4294967295|A>>>26),A=V+(C^(T|~O))+k[7]+1126891415&4294967295,V=T+(A<<10&4294967295|A>>>22),A=O+(T^(V|~C))+k[14]+2878612391&4294967295,O=V+(A<<15&4294967295|A>>>17),A=C+(V^(O|~T))+k[5]+4237533241&4294967295,C=O+(A<<21&4294967295|A>>>11),A=T+(O^(C|~V))+k[12]+1700485571&4294967295,T=C+(A<<6&4294967295|A>>>26),A=V+(C^(T|~O))+k[3]+2399980690&4294967295,V=T+(A<<10&4294967295|A>>>22),A=O+(T^(V|~C))+k[10]+4293915773&4294967295,O=V+(A<<15&4294967295|A>>>17),A=C+(V^(O|~T))+k[1]+2240044497&4294967295,C=O+(A<<21&4294967295|A>>>11),A=T+(O^(C|~V))+k[8]+1873313359&4294967295,T=C+(A<<6&4294967295|A>>>26),A=V+(C^(T|~O))+k[15]+4264355552&4294967295,V=T+(A<<10&4294967295|A>>>22),A=O+(T^(V|~C))+k[6]+2734768916&4294967295,O=V+(A<<15&4294967295|A>>>17),A=C+(V^(O|~T))+k[13]+1309151649&4294967295,C=O+(A<<21&4294967295|A>>>11),A=T+(O^(C|~V))+k[4]+4149444226&4294967295,T=C+(A<<6&4294967295|A>>>26),A=V+(C^(T|~O))+k[11]+3174756917&4294967295,V=T+(A<<10&4294967295|A>>>22),A=O+(T^(V|~C))+k[2]+718787259&4294967295,O=V+(A<<15&4294967295|A>>>17),A=C+(V^(O|~T))+k[9]+3951481745&4294967295,N.g[0]=N.g[0]+T&4294967295,N.g[1]=N.g[1]+(O+(A<<21&4294967295|A>>>11))&4294967295,N.g[2]=N.g[2]+O&4294967295,N.g[3]=N.g[3]+V&4294967295}s.prototype.u=function(N,T){T===void 0&&(T=N.length);for(var C=T-this.blockSize,k=this.B,O=this.h,V=0;V<T;){if(O==0)for(;V<=C;)o(this,N,V),V+=this.blockSize;if(typeof N=="string"){for(;V<T;)if(k[O++]=N.charCodeAt(V++),O==this.blockSize){o(this,k),O=0;break}}else for(;V<T;)if(k[O++]=N[V++],O==this.blockSize){o(this,k),O=0;break}}this.h=O,this.o+=T},s.prototype.v=function(){var N=Array((56>this.h?this.blockSize:2*this.blockSize)-this.h);N[0]=128;for(var T=1;T<N.length-8;++T)N[T]=0;var C=8*this.o;for(T=N.length-8;T<N.length;++T)N[T]=C&255,C/=256;for(this.u(N),N=Array(16),T=C=0;4>T;++T)for(var k=0;32>k;k+=8)N[C++]=this.g[T]>>>k&255;return N};function u(N,T){var C=m;return Object.prototype.hasOwnProperty.call(C,N)?C[N]:C[N]=T(N)}function h(N,T){this.h=T;for(var C=[],k=!0,O=N.length-1;0<=O;O--){var V=N[O]|0;k&&V==T||(C[O]=V,k=!1)}this.g=C}var m={};function g(N){return-128<=N&&128>N?u(N,function(T){return new h([T|0],0>T?-1:0)}):new h([N|0],0>N?-1:0)}function _(N){if(isNaN(N)||!isFinite(N))return I;if(0>N)return U(_(-N));for(var T=[],C=1,k=0;N>=C;k++)T[k]=N/C|0,C*=4294967296;return new h(T,0)}function w(N,T){if(N.length==0)throw Error("number format error: empty string");if(T=T||10,2>T||36<T)throw Error("radix out of range: "+T);if(N.charAt(0)=="-")return U(w(N.substring(1),T));if(0<=N.indexOf("-"))throw Error('number format error: interior "-" character');for(var C=_(Math.pow(T,8)),k=I,O=0;O<N.length;O+=8){var V=Math.min(8,N.length-O),A=parseInt(N.substring(O,O+V),T);8>V?(V=_(Math.pow(T,V)),k=k.j(V).add(_(A))):(k=k.j(C),k=k.add(_(A)))}return k}var I=g(0),R=g(1),z=g(16777216);i=h.prototype,i.m=function(){if(Y(this))return-U(this).m();for(var N=0,T=1,C=0;C<this.g.length;C++){var k=this.i(C);N+=(0<=k?k:4294967296+k)*T,T*=4294967296}return N},i.toString=function(N){if(N=N||10,2>N||36<N)throw Error("radix out of range: "+N);if(G(this))return"0";if(Y(this))return"-"+U(this).toString(N);for(var T=_(Math.pow(N,6)),C=this,k="";;){var O=me(C,T).g;C=Ee(C,O.j(T));var V=((0<C.g.length?C.g[0]:C.h)>>>0).toString(N);if(C=O,G(C))return V+k;for(;6>V.length;)V="0"+V;k=V+k}},i.i=function(N){return 0>N?0:N<this.g.length?this.g[N]:this.h};function G(N){if(N.h!=0)return!1;for(var T=0;T<N.g.length;T++)if(N.g[T]!=0)return!1;return!0}function Y(N){return N.h==-1}i.l=function(N){return N=Ee(this,N),Y(N)?-1:G(N)?0:1};function U(N){for(var T=N.g.length,C=[],k=0;k<T;k++)C[k]=~N.g[k];return new h(C,~N.h).add(R)}i.abs=function(){return Y(this)?U(this):this},i.add=function(N){for(var T=Math.max(this.g.length,N.g.length),C=[],k=0,O=0;O<=T;O++){var V=k+(this.i(O)&65535)+(N.i(O)&65535),A=(V>>>16)+(this.i(O)>>>16)+(N.i(O)>>>16);k=A>>>16,V&=65535,A&=65535,C[O]=A<<16|V}return new h(C,C[C.length-1]&-2147483648?-1:0)};function Ee(N,T){return N.add(U(T))}i.j=function(N){if(G(this)||G(N))return I;if(Y(this))return Y(N)?U(this).j(U(N)):U(U(this).j(N));if(Y(N))return U(this.j(U(N)));if(0>this.l(z)&&0>N.l(z))return _(this.m()*N.m());for(var T=this.g.length+N.g.length,C=[],k=0;k<2*T;k++)C[k]=0;for(k=0;k<this.g.length;k++)for(var O=0;O<N.g.length;O++){var V=this.i(k)>>>16,A=this.i(k)&65535,be=N.i(O)>>>16,Ke=N.i(O)&65535;C[2*k+2*O]+=A*Ke,he(C,2*k+2*O),C[2*k+2*O+1]+=V*Ke,he(C,2*k+2*O+1),C[2*k+2*O+1]+=A*be,he(C,2*k+2*O+1),C[2*k+2*O+2]+=V*be,he(C,2*k+2*O+2)}for(k=0;k<T;k++)C[k]=C[2*k+1]<<16|C[2*k];for(k=T;k<2*T;k++)C[k]=0;return new h(C,0)};function he(N,T){for(;(N[T]&65535)!=N[T];)N[T+1]+=N[T]>>>16,N[T]&=65535,T++}function X(N,T){this.g=N,this.h=T}function me(N,T){if(G(T))throw Error("division by zero");if(G(N))return new X(I,I);if(Y(N))return T=me(U(N),T),new X(U(T.g),U(T.h));if(Y(T))return T=me(N,U(T)),new X(U(T.g),T.h);if(30<N.g.length){if(Y(N)||Y(T))throw Error("slowDivide_ only works with positive integers.");for(var C=R,k=T;0>=k.l(N);)C=qe(C),k=qe(k);var O=pe(C,1),V=pe(k,1);for(k=pe(k,2),C=pe(C,2);!G(k);){var A=V.add(k);0>=A.l(N)&&(O=O.add(C),V=A),k=pe(k,1),C=pe(C,1)}return T=Ee(N,O.j(T)),new X(O,T)}for(O=I;0<=N.l(T);){for(C=Math.max(1,Math.floor(N.m()/T.m())),k=Math.ceil(Math.log(C)/Math.LN2),k=48>=k?1:Math.pow(2,k-48),V=_(C),A=V.j(T);Y(A)||0<A.l(N);)C-=k,V=_(C),A=V.j(T);G(V)&&(V=R),O=O.add(V),N=Ee(N,A)}return new X(O,N)}i.A=function(N){return me(this,N).h},i.and=function(N){for(var T=Math.max(this.g.length,N.g.length),C=[],k=0;k<T;k++)C[k]=this.i(k)&N.i(k);return new h(C,this.h&N.h)},i.or=function(N){for(var T=Math.max(this.g.length,N.g.length),C=[],k=0;k<T;k++)C[k]=this.i(k)|N.i(k);return new h(C,this.h|N.h)},i.xor=function(N){for(var T=Math.max(this.g.length,N.g.length),C=[],k=0;k<T;k++)C[k]=this.i(k)^N.i(k);return new h(C,this.h^N.h)};function qe(N){for(var T=N.g.length+1,C=[],k=0;k<T;k++)C[k]=N.i(k)<<1|N.i(k-1)>>>31;return new h(C,N.h)}function pe(N,T){var C=T>>5;T%=32;for(var k=N.g.length-C,O=[],V=0;V<k;V++)O[V]=0<T?N.i(V+C)>>>T|N.i(V+C+1)<<32-T:N.i(V+C);return new h(O,N.h)}s.prototype.digest=s.prototype.v,s.prototype.reset=s.prototype.s,s.prototype.update=s.prototype.u,C_=s,h.prototype.add=h.prototype.add,h.prototype.multiply=h.prototype.j,h.prototype.modulo=h.prototype.A,h.prototype.compare=h.prototype.l,h.prototype.toNumber=h.prototype.m,h.prototype.toString=h.prototype.toString,h.prototype.getBits=h.prototype.i,h.fromNumber=_,h.fromString=w,ji=h}).apply(typeof kg<"u"?kg:typeof self<"u"?self:typeof window<"u"?window:{});var Iu=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var P_,ka,k_,Ou,Cd,N_,D_,O_;(function(){var i,e=typeof Object.defineProperties=="function"?Object.defineProperty:function(l,f,y){return l==Array.prototype||l==Object.prototype||(l[f]=y.value),l};function t(l){l=[typeof globalThis=="object"&&globalThis,l,typeof window=="object"&&window,typeof self=="object"&&self,typeof Iu=="object"&&Iu];for(var f=0;f<l.length;++f){var y=l[f];if(y&&y.Math==Math)return y}throw Error("Cannot find global object")}var s=t(this);function o(l,f){if(f)e:{var y=s;l=l.split(".");for(var E=0;E<l.length-1;E++){var L=l[E];if(!(L in y))break e;y=y[L]}l=l[l.length-1],E=y[l],f=f(E),f!=E&&f!=null&&e(y,l,{configurable:!0,writable:!0,value:f})}}function u(l,f){l instanceof String&&(l+="");var y=0,E=!1,L={next:function(){if(!E&&y<l.length){var j=y++;return{value:f(j,l[j]),done:!1}}return E=!0,{done:!0,value:void 0}}};return L[Symbol.iterator]=function(){return L},L}o("Array.prototype.values",function(l){return l||function(){return u(this,function(f,y){return y})}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var h=h||{},m=this||self;function g(l){var f=typeof l;return f=f!="object"?f:l?Array.isArray(l)?"array":f:"null",f=="array"||f=="object"&&typeof l.length=="number"}function _(l){var f=typeof l;return f=="object"&&l!=null||f=="function"}function w(l,f,y){return l.call.apply(l.bind,arguments)}function I(l,f,y){if(!l)throw Error();if(2<arguments.length){var E=Array.prototype.slice.call(arguments,2);return function(){var L=Array.prototype.slice.call(arguments);return Array.prototype.unshift.apply(L,E),l.apply(f,L)}}return function(){return l.apply(f,arguments)}}function R(l,f,y){return R=Function.prototype.bind&&Function.prototype.bind.toString().indexOf("native code")!=-1?w:I,R.apply(null,arguments)}function z(l,f){var y=Array.prototype.slice.call(arguments,1);return function(){var E=y.slice();return E.push.apply(E,arguments),l.apply(this,E)}}function G(l,f){function y(){}y.prototype=f.prototype,l.aa=f.prototype,l.prototype=new y,l.prototype.constructor=l,l.Qb=function(E,L,j){for(var Z=Array(arguments.length-2),Ge=2;Ge<arguments.length;Ge++)Z[Ge-2]=arguments[Ge];return f.prototype[L].apply(E,Z)}}function Y(l){const f=l.length;if(0<f){const y=Array(f);for(let E=0;E<f;E++)y[E]=l[E];return y}return[]}function U(l,f){for(let y=1;y<arguments.length;y++){const E=arguments[y];if(g(E)){const L=l.length||0,j=E.length||0;l.length=L+j;for(let Z=0;Z<j;Z++)l[L+Z]=E[Z]}else l.push(E)}}class Ee{constructor(f,y){this.i=f,this.j=y,this.h=0,this.g=null}get(){let f;return 0<this.h?(this.h--,f=this.g,this.g=f.next,f.next=null):f=this.i(),f}}function he(l){return/^[\s\xa0]*$/.test(l)}function X(){var l=m.navigator;return l&&(l=l.userAgent)?l:""}function me(l){return me[" "](l),l}me[" "]=function(){};var qe=X().indexOf("Gecko")!=-1&&!(X().toLowerCase().indexOf("webkit")!=-1&&X().indexOf("Edge")==-1)&&!(X().indexOf("Trident")!=-1||X().indexOf("MSIE")!=-1)&&X().indexOf("Edge")==-1;function pe(l,f,y){for(const E in l)f.call(y,l[E],E,l)}function N(l,f){for(const y in l)f.call(void 0,l[y],y,l)}function T(l){const f={};for(const y in l)f[y]=l[y];return f}const C="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function k(l,f){let y,E;for(let L=1;L<arguments.length;L++){E=arguments[L];for(y in E)l[y]=E[y];for(let j=0;j<C.length;j++)y=C[j],Object.prototype.hasOwnProperty.call(E,y)&&(l[y]=E[y])}}function O(l){var f=1;l=l.split(":");const y=[];for(;0<f&&l.length;)y.push(l.shift()),f--;return l.length&&y.push(l.join(":")),y}function V(l){m.setTimeout(()=>{throw l},0)}function A(){var l=fe;let f=null;return l.g&&(f=l.g,l.g=l.g.next,l.g||(l.h=null),f.next=null),f}class be{constructor(){this.h=this.g=null}add(f,y){const E=Ke.get();E.set(f,y),this.h?this.h.next=E:this.g=E,this.h=E}}var Ke=new Ee(()=>new it,l=>l.reset());class it{constructor(){this.next=this.g=this.h=null}set(f,y){this.h=f,this.g=y,this.next=null}reset(){this.next=this.g=this.h=null}}let Fe,ee=!1,fe=new be,ne=()=>{const l=m.Promise.resolve(void 0);Fe=()=>{l.then(x)}};var x=()=>{for(var l;l=A();){try{l.h.call(l.g)}catch(y){V(y)}var f=Ke;f.j(l),100>f.h&&(f.h++,l.next=f.g,f.g=l)}ee=!1};function B(){this.s=this.s,this.C=this.C}B.prototype.s=!1,B.prototype.ma=function(){this.s||(this.s=!0,this.N())},B.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function de(l,f){this.type=l,this.g=this.target=f,this.defaultPrevented=!1}de.prototype.h=function(){this.defaultPrevented=!0};var Ae=(function(){if(!m.addEventListener||!Object.defineProperty)return!1;var l=!1,f=Object.defineProperty({},"passive",{get:function(){l=!0}});try{const y=()=>{};m.addEventListener("test",y,f),m.removeEventListener("test",y,f)}catch{}return l})();function Re(l,f){if(de.call(this,l?l.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,l){var y=this.type=l.type,E=l.changedTouches&&l.changedTouches.length?l.changedTouches[0]:null;if(this.target=l.target||l.srcElement,this.g=f,f=l.relatedTarget){if(qe){e:{try{me(f.nodeName);var L=!0;break e}catch{}L=!1}L||(f=null)}}else y=="mouseover"?f=l.fromElement:y=="mouseout"&&(f=l.toElement);this.relatedTarget=f,E?(this.clientX=E.clientX!==void 0?E.clientX:E.pageX,this.clientY=E.clientY!==void 0?E.clientY:E.pageY,this.screenX=E.screenX||0,this.screenY=E.screenY||0):(this.clientX=l.clientX!==void 0?l.clientX:l.pageX,this.clientY=l.clientY!==void 0?l.clientY:l.pageY,this.screenX=l.screenX||0,this.screenY=l.screenY||0),this.button=l.button,this.key=l.key||"",this.ctrlKey=l.ctrlKey,this.altKey=l.altKey,this.shiftKey=l.shiftKey,this.metaKey=l.metaKey,this.pointerId=l.pointerId||0,this.pointerType=typeof l.pointerType=="string"?l.pointerType:Pe[l.pointerType]||"",this.state=l.state,this.i=l,l.defaultPrevented&&Re.aa.h.call(this)}}G(Re,de);var Pe={2:"touch",3:"pen",4:"mouse"};Re.prototype.h=function(){Re.aa.h.call(this);var l=this.i;l.preventDefault?l.preventDefault():l.returnValue=!1};var Ne="closure_listenable_"+(1e6*Math.random()|0),xe=0;function He(l,f,y,E,L){this.listener=l,this.proxy=null,this.src=f,this.type=y,this.capture=!!E,this.ha=L,this.key=++xe,this.da=this.fa=!1}function Ye(l){l.da=!0,l.listener=null,l.proxy=null,l.src=null,l.ha=null}function pn(l){this.src=l,this.g={},this.h=0}pn.prototype.add=function(l,f,y,E,L){var j=l.toString();l=this.g[j],l||(l=this.g[j]=[],this.h++);var Z=Qt(l,f,E,L);return-1<Z?(f=l[Z],y||(f.fa=!1)):(f=new He(f,this.src,j,!!E,L),f.fa=y,l.push(f)),f};function Pr(l,f){var y=f.type;if(y in l.g){var E=l.g[y],L=Array.prototype.indexOf.call(E,f,void 0),j;(j=0<=L)&&Array.prototype.splice.call(E,L,1),j&&(Ye(f),l.g[y].length==0&&(delete l.g[y],l.h--))}}function Qt(l,f,y,E){for(var L=0;L<l.length;++L){var j=l[L];if(!j.da&&j.listener==f&&j.capture==!!y&&j.ha==E)return L}return-1}var Tt="closure_lm_"+(1e6*Math.random()|0),Fn={};function Xi(l,f,y,E,L){if(Array.isArray(f)){for(var j=0;j<f.length;j++)Xi(l,f[j],y,E,L);return null}return y=Zi(y),l&&l[Ne]?l.K(f,y,_(E)?!!E.capture:!1,L):Rn(l,f,y,!1,E,L)}function Rn(l,f,y,E,L,j){if(!f)throw Error("Invalid event type");var Z=_(L)?!!L.capture:!!L,Ge=ii(l);if(Ge||(l[Tt]=Ge=new pn(l)),y=Ge.add(f,y,E,Z,j),y.proxy)return y;if(E=Fs(),y.proxy=E,E.src=l,E.listener=y,l.addEventListener)Ae||(L=Z),L===void 0&&(L=!1),l.addEventListener(f.toString(),E,L);else if(l.attachEvent)l.attachEvent(Cn(f.toString()),E);else if(l.addListener&&l.removeListener)l.addListener(E);else throw Error("addEventListener and attachEvent are unavailable.");return y}function Fs(){function l(y){return f.call(l.src,l.listener,y)}const f=Ji;return l}function ri(l,f,y,E,L){if(Array.isArray(f))for(var j=0;j<f.length;j++)ri(l,f[j],y,E,L);else E=_(E)?!!E.capture:!!E,y=Zi(y),l&&l[Ne]?(l=l.i,f=String(f).toString(),f in l.g&&(j=l.g[f],y=Qt(j,y,E,L),-1<y&&(Ye(j[y]),Array.prototype.splice.call(j,y,1),j.length==0&&(delete l.g[f],l.h--)))):l&&(l=ii(l))&&(f=l.g[f.toString()],l=-1,f&&(l=Qt(f,y,E,L)),(y=-1<l?f[l]:null)&&mn(y))}function mn(l){if(typeof l!="number"&&l&&!l.da){var f=l.src;if(f&&f[Ne])Pr(f.i,l);else{var y=l.type,E=l.proxy;f.removeEventListener?f.removeEventListener(y,E,l.capture):f.detachEvent?f.detachEvent(Cn(y),E):f.addListener&&f.removeListener&&f.removeListener(E),(y=ii(f))?(Pr(y,l),y.h==0&&(y.src=null,f[Tt]=null)):Ye(l)}}}function Cn(l){return l in Fn?Fn[l]:Fn[l]="on"+l}function Ji(l,f){if(l.da)l=!0;else{f=new Re(f,this);var y=l.listener,E=l.ha||l.src;l.fa&&mn(l),l=y.call(E,f)}return l}function ii(l){return l=l[Tt],l instanceof pn?l:null}var si="__closure_events_fn_"+(1e9*Math.random()>>>0);function Zi(l){return typeof l=="function"?l:(l[si]||(l[si]=function(f){return l.handleEvent(f)}),l[si])}function ft(){B.call(this),this.i=new pn(this),this.M=this,this.F=null}G(ft,B),ft.prototype[Ne]=!0,ft.prototype.removeEventListener=function(l,f,y,E){ri(this,l,f,y,E)};function lt(l,f){var y,E=l.F;if(E)for(y=[];E;E=E.F)y.push(E);if(l=l.M,E=f.type||f,typeof f=="string")f=new de(f,l);else if(f instanceof de)f.target=f.target||l;else{var L=f;f=new de(E,l),k(f,L)}if(L=!0,y)for(var j=y.length-1;0<=j;j--){var Z=f.g=y[j];L=Un(Z,E,!0,f)&&L}if(Z=f.g=l,L=Un(Z,E,!0,f)&&L,L=Un(Z,E,!1,f)&&L,y)for(j=0;j<y.length;j++)Z=f.g=y[j],L=Un(Z,E,!1,f)&&L}ft.prototype.N=function(){if(ft.aa.N.call(this),this.i){var l=this.i,f;for(f in l.g){for(var y=l.g[f],E=0;E<y.length;E++)Ye(y[E]);delete l.g[f],l.h--}}this.F=null},ft.prototype.K=function(l,f,y,E){return this.i.add(String(l),f,!1,y,E)},ft.prototype.L=function(l,f,y,E){return this.i.add(String(l),f,!0,y,E)};function Un(l,f,y,E){if(f=l.i.g[String(f)],!f)return!0;f=f.concat();for(var L=!0,j=0;j<f.length;++j){var Z=f[j];if(Z&&!Z.da&&Z.capture==y){var Ge=Z.listener,It=Z.ha||Z.src;Z.fa&&Pr(l.i,Z),L=Ge.call(It,E)!==!1&&L}}return L&&!E.defaultPrevented}function or(l,f,y){if(typeof l=="function")y&&(l=R(l,y));else if(l&&typeof l.handleEvent=="function")l=R(l.handleEvent,l);else throw Error("Invalid listener argument");return 2147483647<Number(f)?-1:m.setTimeout(l,f||0)}function jn(l){l.g=or(()=>{l.g=null,l.i&&(l.i=!1,jn(l))},l.l);const f=l.h;l.h=null,l.m.apply(null,f)}class ar extends B{constructor(f,y){super(),this.m=f,this.l=y,this.h=null,this.i=!1,this.g=null}j(f){this.h=arguments,this.g?this.i=!0:jn(this)}N(){super.N(),this.g&&(m.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function kr(l){B.call(this),this.h=l,this.g={}}G(kr,B);var oi=[];function es(l){pe(l.g,function(f,y){this.g.hasOwnProperty(y)&&mn(f)},l),l.g={}}kr.prototype.N=function(){kr.aa.N.call(this),es(this)},kr.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var ts=m.JSON.stringify,ns=m.JSON.parse,rs=class{stringify(l){return m.JSON.stringify(l,void 0)}parse(l){return m.JSON.parse(l,void 0)}};function Nr(){}Nr.prototype.h=null;function ai(l){return l.h||(l.h=l.i())}function Dr(){}var H={OPEN:"a",kb:"b",Ja:"c",wb:"d"};function oe(){de.call(this,"d")}G(oe,de);function De(){de.call(this,"c")}G(De,de);var Ue={},st=null;function rn(){return st=st||new ft}Ue.La="serverreachability";function Or(l){de.call(this,Ue.La,l)}G(Or,de);function Pn(l){const f=rn();lt(f,new Or(f))}Ue.STAT_EVENT="statevent";function xr(l,f){de.call(this,Ue.STAT_EVENT,l),this.stat=f}G(xr,de);function Xe(l){const f=rn();lt(f,new xr(f,l))}Ue.Ma="timingevent";function pt(l,f){de.call(this,Ue.Ma,l),this.size=f}G(pt,de);function Yt(l,f){if(typeof l!="function")throw Error("Fn must not be null and must be a function");return m.setTimeout(function(){l()},f)}function Vr(){this.g=!0}Vr.prototype.xa=function(){this.g=!1};function lr(l,f,y,E,L,j){l.info(function(){if(l.g)if(j)for(var Z="",Ge=j.split("&"),It=0;It<Ge.length;It++){var je=Ge[It].split("=");if(1<je.length){var Pt=je[0];je=je[1];var yt=Pt.split("_");Z=2<=yt.length&&yt[1]=="type"?Z+(Pt+"="+je+"&"):Z+(Pt+"=redacted&")}}else Z=null;else Z=j;return"XMLHTTP REQ ("+E+") [attempt "+L+"]: "+f+`
`+y+`
`+Z})}function li(l,f,y,E,L,j,Z){l.info(function(){return"XMLHTTP RESP ("+E+") [ attempt "+L+"]: "+f+`
`+y+`
`+j+" "+Z})}function zn(l,f,y,E){l.info(function(){return"XMLHTTP TEXT ("+f+"): "+Nc(l,y)+(E?" "+E:"")})}function Go(l,f){l.info(function(){return"TIMEOUT: "+f})}Vr.prototype.info=function(){};function Nc(l,f){if(!l.g)return f;if(!f)return null;try{var y=JSON.parse(f);if(y){for(l=0;l<y.length;l++)if(Array.isArray(y[l])){var E=y[l];if(!(2>E.length)){var L=E[1];if(Array.isArray(L)&&!(1>L.length)){var j=L[0];if(j!="noop"&&j!="stop"&&j!="close")for(var Z=1;Z<L.length;Z++)L[Z]=""}}}}return ts(y)}catch{return f}}var Us={NO_ERROR:0,gb:1,tb:2,sb:3,nb:4,rb:5,ub:6,Ia:7,TIMEOUT:8,xb:9},al={lb:"complete",Hb:"success",Ja:"error",Ia:"abort",zb:"ready",Ab:"readystatechange",TIMEOUT:"timeout",vb:"incrementaldata",yb:"progress",ob:"downloadprogress",Pb:"uploadprogress"},Bn;function is(){}G(is,Nr),is.prototype.g=function(){return new XMLHttpRequest},is.prototype.i=function(){return{}},Bn=new is;function $n(l,f,y,E){this.j=l,this.i=f,this.l=y,this.R=E||1,this.U=new kr(this),this.I=45e3,this.H=null,this.o=!1,this.m=this.A=this.v=this.L=this.F=this.S=this.B=null,this.D=[],this.g=null,this.C=0,this.s=this.u=null,this.X=-1,this.J=!1,this.O=0,this.M=null,this.W=this.K=this.T=this.P=!1,this.h=new ll}function ll(){this.i=null,this.g="",this.h=!1}var Ko={},js={};function zs(l,f,y){l.L=1,l.v=fi(yn(f)),l.m=y,l.P=!0,Qo(l,null)}function Qo(l,f){l.F=Date.now(),Je(l),l.A=yn(l.v);var y=l.A,E=l.R;Array.isArray(E)||(E=[String(E)]),mi(y.i,"t",E),l.C=0,y=l.j.J,l.h=new ll,l.g=Rl(l.j,y?f:null,!l.m),0<l.O&&(l.M=new ar(R(l.Y,l,l.g),l.O)),f=l.U,y=l.g,E=l.ca;var L="readystatechange";Array.isArray(L)||(L&&(oi[0]=L.toString()),L=oi);for(var j=0;j<L.length;j++){var Z=Xi(y,L[j],E||f.handleEvent,!1,f.h||f);if(!Z)break;f.g[Z.key]=Z}f=l.H?T(l.H):{},l.m?(l.u||(l.u="POST"),f["Content-Type"]="application/x-www-form-urlencoded",l.g.ea(l.A,l.u,l.m,f)):(l.u="GET",l.g.ea(l.A,l.u,null,f)),Pn(),lr(l.i,l.u,l.A,l.l,l.R,l.m)}$n.prototype.ca=function(l){l=l.target;const f=this.M;f&&on(l)==3?f.j():this.Y(l)},$n.prototype.Y=function(l){try{if(l==this.g)e:{const yt=on(this.g);var f=this.g.Ba();const Dn=this.g.Z();if(!(3>yt)&&(yt!=3||this.g&&(this.h.h||this.g.oa()||ta(this.g)))){this.J||yt!=4||f==7||(f==8||0>=Dn?Pn(3):Pn(2)),ss(this);var y=this.g.Z();this.X=y;t:if(ul(this)){var E=ta(this.g);l="";var L=E.length,j=on(this.g)==4;if(!this.h.i){if(typeof TextDecoder>"u"){kn(this),ui(this);var Z="";break t}this.h.i=new m.TextDecoder}for(f=0;f<L;f++)this.h.h=!0,l+=this.h.i.decode(E[f],{stream:!(j&&f==L-1)});E.length=0,this.h.g+=l,this.C=0,Z=this.h.g}else Z=this.g.oa();if(this.o=y==200,li(this.i,this.u,this.A,this.l,this.R,yt,y),this.o){if(this.T&&!this.K){t:{if(this.g){var Ge,It=this.g;if((Ge=It.g?It.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!he(Ge)){var je=Ge;break t}}je=null}if(y=je)zn(this.i,this.l,y,"Initial handshake response via X-HTTP-Initial-Response"),this.K=!0,Yo(this,y);else{this.o=!1,this.s=3,Xe(12),kn(this),ui(this);break e}}if(this.P){y=!0;let vn;for(;!this.J&&this.C<Z.length;)if(vn=Dc(this,Z),vn==js){yt==4&&(this.s=4,Xe(14),y=!1),zn(this.i,this.l,null,"[Incomplete Response]");break}else if(vn==Ko){this.s=4,Xe(15),zn(this.i,this.l,Z,"[Invalid Chunk]"),y=!1;break}else zn(this.i,this.l,vn,null),Yo(this,vn);if(ul(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),yt!=4||Z.length!=0||this.h.h||(this.s=1,Xe(16),y=!1),this.o=this.o&&y,!y)zn(this.i,this.l,Z,"[Invalid Chunked Response]"),kn(this),ui(this);else if(0<Z.length&&!this.W){this.W=!0;var Pt=this.j;Pt.g==this&&Pt.ba&&!Pt.M&&(Pt.j.info("Great, no buffering proxy detected. Bytes received: "+Z.length),ra(Pt),Pt.M=!0,Xe(11))}}else zn(this.i,this.l,Z,null),Yo(this,Z);yt==4&&kn(this),this.o&&!this.J&&(yt==4?Js(this.j,this):(this.o=!1,Je(this)))}else Gs(this.g),y==400&&0<Z.indexOf("Unknown SID")?(this.s=3,Xe(12)):(this.s=0,Xe(13)),kn(this),ui(this)}}}catch{}finally{}};function ul(l){return l.g?l.u=="GET"&&l.L!=2&&l.j.Ca:!1}function Dc(l,f){var y=l.C,E=f.indexOf(`
`,y);return E==-1?js:(y=Number(f.substring(y,E)),isNaN(y)?Ko:(E+=1,E+y>f.length?js:(f=f.slice(E,E+y),l.C=E+y,f)))}$n.prototype.cancel=function(){this.J=!0,kn(this)};function Je(l){l.S=Date.now()+l.I,cl(l,l.I)}function cl(l,f){if(l.B!=null)throw Error("WatchDog timer not null");l.B=Yt(R(l.ba,l),f)}function ss(l){l.B&&(m.clearTimeout(l.B),l.B=null)}$n.prototype.ba=function(){this.B=null;const l=Date.now();0<=l-this.S?(Go(this.i,this.A),this.L!=2&&(Pn(),Xe(17)),kn(this),this.s=2,ui(this)):cl(this,this.S-l)};function ui(l){l.j.G==0||l.J||Js(l.j,l)}function kn(l){ss(l);var f=l.M;f&&typeof f.ma=="function"&&f.ma(),l.M=null,es(l.U),l.g&&(f=l.g,l.g=null,f.abort(),f.ma())}function Yo(l,f){try{var y=l.j;if(y.G!=0&&(y.g==l||Xt(y.h,l))){if(!l.K&&Xt(y.h,l)&&y.G==3){try{var E=y.Da.g.parse(f)}catch{E=null}if(Array.isArray(E)&&E.length==3){var L=E;if(L[0]==0){e:if(!y.u){if(y.g)if(y.g.F+3e3<l.F)Xs(y),Kn(y);else break e;Ys(y),Xe(18)}}else y.za=L[1],0<y.za-y.T&&37500>L[2]&&y.F&&y.v==0&&!y.C&&(y.C=Yt(R(y.Za,y),6e3));if(1>=dl(y.h)&&y.ca){try{y.ca()}catch{}y.ca=void 0}}else Ur(y,11)}else if((l.K||y.g==l)&&Xs(y),!he(f))for(L=y.Da.g.parse(f),f=0;f<L.length;f++){let je=L[f];if(y.T=je[0],je=je[1],y.G==2)if(je[0]=="c"){y.K=je[1],y.ia=je[2];const Pt=je[3];Pt!=null&&(y.la=Pt,y.j.info("VER="+y.la));const yt=je[4];yt!=null&&(y.Aa=yt,y.j.info("SVER="+y.Aa));const Dn=je[5];Dn!=null&&typeof Dn=="number"&&0<Dn&&(E=1.5*Dn,y.L=E,y.j.info("backChannelRequestTimeoutMs_="+E)),E=y;const vn=l.g;if(vn){const ds=vn.g?vn.g.getResponseHeader("X-Client-Wire-Protocol"):null;if(ds){var j=E.h;j.g||ds.indexOf("spdy")==-1&&ds.indexOf("quic")==-1&&ds.indexOf("h2")==-1||(j.j=j.l,j.g=new Set,j.h&&(Xo(j,j.h),j.h=null))}if(E.D){const eo=vn.g?vn.g.getResponseHeader("X-HTTP-Session-Id"):null;eo&&(E.ya=eo,Qe(E.I,E.D,eo))}}y.G=3,y.l&&y.l.ua(),y.ba&&(y.R=Date.now()-l.F,y.j.info("Handshake RTT: "+y.R+"ms")),E=y;var Z=l;if(E.qa=Al(E,E.J?E.ia:null,E.W),Z.K){fl(E.h,Z);var Ge=Z,It=E.L;It&&(Ge.I=It),Ge.B&&(ss(Ge),Je(Ge)),E.g=Z}else hs(E);0<y.i.length&&dr(y)}else je[0]!="stop"&&je[0]!="close"||Ur(y,7);else y.G==3&&(je[0]=="stop"||je[0]=="close"?je[0]=="stop"?Ur(y,7):Lt(y):je[0]!="noop"&&y.l&&y.l.ta(je),y.v=0)}}Pn(4)}catch{}}var hl=class{constructor(l,f){this.g=l,this.map=f}};function os(l){this.l=l||10,m.PerformanceNavigationTiming?(l=m.performance.getEntriesByType("navigation"),l=0<l.length&&(l[0].nextHopProtocol=="hq"||l[0].nextHopProtocol=="h2")):l=!!(m.chrome&&m.chrome.loadTimes&&m.chrome.loadTimes()&&m.chrome.loadTimes().wasFetchedViaSpdy),this.j=l?this.l:1,this.g=null,1<this.j&&(this.g=new Set),this.h=null,this.i=[]}function gn(l){return l.h?!0:l.g?l.g.size>=l.j:!1}function dl(l){return l.h?1:l.g?l.g.size:0}function Xt(l,f){return l.h?l.h==f:l.g?l.g.has(f):!1}function Xo(l,f){l.g?l.g.add(f):l.h=f}function fl(l,f){l.h&&l.h==f?l.h=null:l.g&&l.g.has(f)&&l.g.delete(f)}os.prototype.cancel=function(){if(this.i=pl(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const l of this.g.values())l.cancel();this.g.clear()}};function pl(l){if(l.h!=null)return l.i.concat(l.h.D);if(l.g!=null&&l.g.size!==0){let f=l.i;for(const y of l.g.values())f=f.concat(y.D);return f}return Y(l.i)}function Bs(l){if(l.V&&typeof l.V=="function")return l.V();if(typeof Map<"u"&&l instanceof Map||typeof Set<"u"&&l instanceof Set)return Array.from(l.values());if(typeof l=="string")return l.split("");if(g(l)){for(var f=[],y=l.length,E=0;E<y;E++)f.push(l[E]);return f}f=[],y=0;for(E in l)f[y++]=l[E];return f}function $s(l){if(l.na&&typeof l.na=="function")return l.na();if(!l.V||typeof l.V!="function"){if(typeof Map<"u"&&l instanceof Map)return Array.from(l.keys());if(!(typeof Set<"u"&&l instanceof Set)){if(g(l)||typeof l=="string"){var f=[];l=l.length;for(var y=0;y<l;y++)f.push(y);return f}f=[],y=0;for(const E in l)f[y++]=E;return f}}}function ci(l,f){if(l.forEach&&typeof l.forEach=="function")l.forEach(f,void 0);else if(g(l)||typeof l=="string")Array.prototype.forEach.call(l,f,void 0);else for(var y=$s(l),E=Bs(l),L=E.length,j=0;j<L;j++)f.call(void 0,E[j],y&&y[j],l)}var as=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function Oc(l,f){if(l){l=l.split("&");for(var y=0;y<l.length;y++){var E=l[y].indexOf("="),L=null;if(0<=E){var j=l[y].substring(0,E);L=l[y].substring(E+1)}else j=l[y];f(j,L?decodeURIComponent(L.replace(/\+/g," ")):"")}}}function Lr(l){if(this.g=this.o=this.j="",this.s=null,this.m=this.l="",this.h=!1,l instanceof Lr){this.h=l.h,ls(this,l.j),this.o=l.o,this.g=l.g,hi(this,l.s),this.l=l.l;var f=l.i,y=new ur;y.i=f.i,f.g&&(y.g=new Map(f.g),y.h=f.h),di(this,y),this.m=l.m}else l&&(f=String(l).match(as))?(this.h=!1,ls(this,f[1]||"",!0),this.o=Me(f[2]||""),this.g=Me(f[3]||"",!0),hi(this,f[4]),this.l=Me(f[5]||"",!0),di(this,f[6]||"",!0),this.m=Me(f[7]||"")):(this.h=!1,this.i=new ur(null,this.h))}Lr.prototype.toString=function(){var l=[],f=this.j;f&&l.push(pi(f,Hs,!0),":");var y=this.g;return(y||f=="file")&&(l.push("//"),(f=this.o)&&l.push(pi(f,Hs,!0),"@"),l.push(encodeURIComponent(String(y)).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),y=this.s,y!=null&&l.push(":",String(y))),(y=this.l)&&(this.g&&y.charAt(0)!="/"&&l.push("/"),l.push(pi(y,y.charAt(0)=="/"?yl:gl,!0))),(y=this.i.toString())&&l.push("?",y),(y=this.m)&&l.push("#",pi(y,Jo)),l.join("")};function yn(l){return new Lr(l)}function ls(l,f,y){l.j=y?Me(f,!0):f,l.j&&(l.j=l.j.replace(/:$/,""))}function hi(l,f){if(f){if(f=Number(f),isNaN(f)||0>f)throw Error("Bad port number "+f);l.s=f}else l.s=null}function di(l,f,y){f instanceof ur?(l.i=f,cr(l.i,l.h)):(y||(f=pi(f,_l)),l.i=new ur(f,l.h))}function Qe(l,f,y){l.i.set(f,y)}function fi(l){return Qe(l,"zx",Math.floor(2147483648*Math.random()).toString(36)+Math.abs(Math.floor(2147483648*Math.random())^Date.now()).toString(36)),l}function Me(l,f){return l?f?decodeURI(l.replace(/%25/g,"%2525")):decodeURIComponent(l):""}function pi(l,f,y){return typeof l=="string"?(l=encodeURI(l).replace(f,ml),y&&(l=l.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),l):null}function ml(l){return l=l.charCodeAt(0),"%"+(l>>4&15).toString(16)+(l&15).toString(16)}var Hs=/[#\/\?@]/g,gl=/[#\?:]/g,yl=/[#\?]/g,_l=/[#\?@]/g,Jo=/#/g;function ur(l,f){this.h=this.g=null,this.i=l||null,this.j=!!f}function Vt(l){l.g||(l.g=new Map,l.h=0,l.i&&Oc(l.i,function(f,y){l.add(decodeURIComponent(f.replace(/\+/g," ")),y)}))}i=ur.prototype,i.add=function(l,f){Vt(this),this.i=null,l=Nn(this,l);var y=this.g.get(l);return y||this.g.set(l,y=[]),y.push(f),this.h+=1,this};function Hn(l,f){Vt(l),f=Nn(l,f),l.g.has(f)&&(l.i=null,l.h-=l.g.get(f).length,l.g.delete(f))}function Wn(l,f){return Vt(l),f=Nn(l,f),l.g.has(f)}i.forEach=function(l,f){Vt(this),this.g.forEach(function(y,E){y.forEach(function(L){l.call(f,L,E,this)},this)},this)},i.na=function(){Vt(this);const l=Array.from(this.g.values()),f=Array.from(this.g.keys()),y=[];for(let E=0;E<f.length;E++){const L=l[E];for(let j=0;j<L.length;j++)y.push(f[E])}return y},i.V=function(l){Vt(this);let f=[];if(typeof l=="string")Wn(this,l)&&(f=f.concat(this.g.get(Nn(this,l))));else{l=Array.from(this.g.values());for(let y=0;y<l.length;y++)f=f.concat(l[y])}return f},i.set=function(l,f){return Vt(this),this.i=null,l=Nn(this,l),Wn(this,l)&&(this.h-=this.g.get(l).length),this.g.set(l,[f]),this.h+=1,this},i.get=function(l,f){return l?(l=this.V(l),0<l.length?String(l[0]):f):f};function mi(l,f,y){Hn(l,f),0<y.length&&(l.i=null,l.g.set(Nn(l,f),Y(y)),l.h+=y.length)}i.toString=function(){if(this.i)return this.i;if(!this.g)return"";const l=[],f=Array.from(this.g.keys());for(var y=0;y<f.length;y++){var E=f[y];const j=encodeURIComponent(String(E)),Z=this.V(E);for(E=0;E<Z.length;E++){var L=j;Z[E]!==""&&(L+="="+encodeURIComponent(String(Z[E]))),l.push(L)}}return this.i=l.join("&")};function Nn(l,f){return f=String(f),l.j&&(f=f.toLowerCase()),f}function cr(l,f){f&&!l.j&&(Vt(l),l.i=null,l.g.forEach(function(y,E){var L=E.toLowerCase();E!=L&&(Hn(this,E),mi(this,L,y))},l)),l.j=f}function xc(l,f){const y=new Vr;if(m.Image){const E=new Image;E.onload=z(sn,y,"TestLoadImage: loaded",!0,f,E),E.onerror=z(sn,y,"TestLoadImage: error",!1,f,E),E.onabort=z(sn,y,"TestLoadImage: abort",!1,f,E),E.ontimeout=z(sn,y,"TestLoadImage: timeout",!1,f,E),m.setTimeout(function(){E.ontimeout&&E.ontimeout()},1e4),E.src=l}else f(!1)}function vl(l,f){const y=new Vr,E=new AbortController,L=setTimeout(()=>{E.abort(),sn(y,"TestPingServer: timeout",!1,f)},1e4);fetch(l,{signal:E.signal}).then(j=>{clearTimeout(L),j.ok?sn(y,"TestPingServer: ok",!0,f):sn(y,"TestPingServer: server error",!1,f)}).catch(()=>{clearTimeout(L),sn(y,"TestPingServer: error",!1,f)})}function sn(l,f,y,E,L){try{L&&(L.onload=null,L.onerror=null,L.onabort=null,L.ontimeout=null),E(y)}catch{}}function Vc(){this.g=new rs}function El(l,f,y){const E=y||"";try{ci(l,function(L,j){let Z=L;_(L)&&(Z=ts(L)),f.push(E+j+"="+encodeURIComponent(Z))})}catch(L){throw f.push(E+"type="+encodeURIComponent("_badmap")),L}}function Mr(l){this.l=l.Ub||null,this.j=l.eb||!1}G(Mr,Nr),Mr.prototype.g=function(){return new us(this.l,this.j)},Mr.prototype.i=(function(l){return function(){return l}})({});function us(l,f){ft.call(this),this.D=l,this.o=f,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.u=new Headers,this.h=null,this.B="GET",this.A="",this.g=!1,this.v=this.j=this.l=null}G(us,ft),i=us.prototype,i.open=function(l,f){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.B=l,this.A=f,this.readyState=1,Gn(this)},i.send=function(l){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");this.g=!0;const f={headers:this.u,method:this.B,credentials:this.m,cache:void 0};l&&(f.body=l),(this.D||m).fetch(new Request(this.A,f)).then(this.Sa.bind(this),this.ga.bind(this))},i.abort=function(){this.response=this.responseText="",this.u=new Headers,this.status=0,this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),1<=this.readyState&&this.g&&this.readyState!=4&&(this.g=!1,qn(this)),this.readyState=0},i.Sa=function(l){if(this.g&&(this.l=l,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=l.headers,this.readyState=2,Gn(this)),this.g&&(this.readyState=3,Gn(this),this.g)))if(this.responseType==="arraybuffer")l.arrayBuffer().then(this.Qa.bind(this),this.ga.bind(this));else if(typeof m.ReadableStream<"u"&&"body"in l){if(this.j=l.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.v=new TextDecoder;wl(this)}else l.text().then(this.Ra.bind(this),this.ga.bind(this))};function wl(l){l.j.read().then(l.Pa.bind(l)).catch(l.ga.bind(l))}i.Pa=function(l){if(this.g){if(this.o&&l.value)this.response.push(l.value);else if(!this.o){var f=l.value?l.value:new Uint8Array(0);(f=this.v.decode(f,{stream:!l.done}))&&(this.response=this.responseText+=f)}l.done?qn(this):Gn(this),this.readyState==3&&wl(this)}},i.Ra=function(l){this.g&&(this.response=this.responseText=l,qn(this))},i.Qa=function(l){this.g&&(this.response=l,qn(this))},i.ga=function(){this.g&&qn(this)};function qn(l){l.readyState=4,l.l=null,l.j=null,l.v=null,Gn(l)}i.setRequestHeader=function(l,f){this.u.append(l,f)},i.getResponseHeader=function(l){return this.h&&this.h.get(l.toLowerCase())||""},i.getAllResponseHeaders=function(){if(!this.h)return"";const l=[],f=this.h.entries();for(var y=f.next();!y.done;)y=y.value,l.push(y[0]+": "+y[1]),y=f.next();return l.join(`\r
`)};function Gn(l){l.onreadystatechange&&l.onreadystatechange.call(l)}Object.defineProperty(us.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(l){this.m=l?"include":"same-origin"}});function br(l){let f="";return pe(l,function(y,E){f+=E,f+=":",f+=y,f+=`\r
`}),f}function gi(l,f,y){e:{for(E in y){var E=!1;break e}E=!0}E||(y=br(y),typeof l=="string"?y!=null&&encodeURIComponent(String(y)):Qe(l,f,y))}function ot(l){ft.call(this),this.headers=new Map,this.o=l||null,this.h=!1,this.v=this.g=null,this.D="",this.m=0,this.l="",this.j=this.B=this.u=this.A=!1,this.I=null,this.H="",this.J=!1}G(ot,ft);var Lc=/^https?$/i,Zo=["POST","PUT"];i=ot.prototype,i.Ha=function(l){this.J=l},i.ea=function(l,f,y,E){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+l);f=f?f.toUpperCase():"GET",this.D=l,this.l="",this.m=0,this.A=!1,this.h=!0,this.g=this.o?this.o.g():Bn.g(),this.v=this.o?ai(this.o):ai(Bn),this.g.onreadystatechange=R(this.Ea,this);try{this.B=!0,this.g.open(f,String(l),!0),this.B=!1}catch(j){cs(this,j);return}if(l=y||"",y=new Map(this.headers),E)if(Object.getPrototypeOf(E)===Object.prototype)for(var L in E)y.set(L,E[L]);else if(typeof E.keys=="function"&&typeof E.get=="function")for(const j of E.keys())y.set(j,E.get(j));else throw Error("Unknown input type for opt_headers: "+String(E));E=Array.from(y.keys()).find(j=>j.toLowerCase()=="content-type"),L=m.FormData&&l instanceof m.FormData,!(0<=Array.prototype.indexOf.call(Zo,f,void 0))||E||L||y.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[j,Z]of y)this.g.setRequestHeader(j,Z);this.H&&(this.g.responseType=this.H),"withCredentials"in this.g&&this.g.withCredentials!==this.J&&(this.g.withCredentials=this.J);try{qs(this),this.u=!0,this.g.send(l),this.u=!1}catch(j){cs(this,j)}};function cs(l,f){l.h=!1,l.g&&(l.j=!0,l.g.abort(),l.j=!1),l.l=f,l.m=5,Ws(l),_n(l)}function Ws(l){l.A||(l.A=!0,lt(l,"complete"),lt(l,"error"))}i.abort=function(l){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.m=l||7,lt(this,"complete"),lt(this,"abort"),_n(this))},i.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),_n(this,!0)),ot.aa.N.call(this)},i.Ea=function(){this.s||(this.B||this.u||this.j?ea(this):this.bb())},i.bb=function(){ea(this)};function ea(l){if(l.h&&typeof h<"u"&&(!l.v[1]||on(l)!=4||l.Z()!=2)){if(l.u&&on(l)==4)or(l.Ea,0,l);else if(lt(l,"readystatechange"),on(l)==4){l.h=!1;try{const Z=l.Z();e:switch(Z){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var f=!0;break e;default:f=!1}var y;if(!(y=f)){var E;if(E=Z===0){var L=String(l.D).match(as)[1]||null;!L&&m.self&&m.self.location&&(L=m.self.location.protocol.slice(0,-1)),E=!Lc.test(L?L.toLowerCase():"")}y=E}if(y)lt(l,"complete"),lt(l,"success");else{l.m=6;try{var j=2<on(l)?l.g.statusText:""}catch{j=""}l.l=j+" ["+l.Z()+"]",Ws(l)}}finally{_n(l)}}}}function _n(l,f){if(l.g){qs(l);const y=l.g,E=l.v[0]?()=>{}:null;l.g=null,l.v=null,f||lt(l,"ready");try{y.onreadystatechange=E}catch{}}}function qs(l){l.I&&(m.clearTimeout(l.I),l.I=null)}i.isActive=function(){return!!this.g};function on(l){return l.g?l.g.readyState:0}i.Z=function(){try{return 2<on(this)?this.g.status:-1}catch{return-1}},i.oa=function(){try{return this.g?this.g.responseText:""}catch{return""}},i.Oa=function(l){if(this.g){var f=this.g.responseText;return l&&f.indexOf(l)==0&&(f=f.substring(l.length)),ns(f)}};function ta(l){try{if(!l.g)return null;if("response"in l.g)return l.g.response;switch(l.H){case"":case"text":return l.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in l.g)return l.g.mozResponseArrayBuffer}return null}catch{return null}}function Gs(l){const f={};l=(l.g&&2<=on(l)&&l.g.getAllResponseHeaders()||"").split(`\r
`);for(let E=0;E<l.length;E++){if(he(l[E]))continue;var y=O(l[E]);const L=y[0];if(y=y[1],typeof y!="string")continue;y=y.trim();const j=f[L]||[];f[L]=j,j.push(y)}N(f,function(E){return E.join(", ")})}i.Ba=function(){return this.m},i.Ka=function(){return typeof this.l=="string"?this.l:String(this.l)};function hr(l,f,y){return y&&y.internalChannelParams&&y.internalChannelParams[l]||f}function na(l){this.Aa=0,this.i=[],this.j=new Vr,this.ia=this.qa=this.I=this.W=this.g=this.ya=this.D=this.H=this.m=this.S=this.o=null,this.Ya=this.U=0,this.Va=hr("failFast",!1,l),this.F=this.C=this.u=this.s=this.l=null,this.X=!0,this.za=this.T=-1,this.Y=this.v=this.B=0,this.Ta=hr("baseRetryDelayMs",5e3,l),this.cb=hr("retryDelaySeedMs",1e4,l),this.Wa=hr("forwardChannelMaxRetries",2,l),this.wa=hr("forwardChannelRequestTimeoutMs",2e4,l),this.pa=l&&l.xmlHttpFactory||void 0,this.Xa=l&&l.Tb||void 0,this.Ca=l&&l.useFetchStreams||!1,this.L=void 0,this.J=l&&l.supportsCrossDomainXhr||!1,this.K="",this.h=new os(l&&l.concurrentRequestLimit),this.Da=new Vc,this.P=l&&l.fastHandshake||!1,this.O=l&&l.encodeInitMessageHeaders||!1,this.P&&this.O&&(this.O=!1),this.Ua=l&&l.Rb||!1,l&&l.xa&&this.j.xa(),l&&l.forceLongPolling&&(this.X=!1),this.ba=!this.P&&this.X&&l&&l.detectBufferingProxy||!1,this.ja=void 0,l&&l.longPollingTimeout&&0<l.longPollingTimeout&&(this.ja=l.longPollingTimeout),this.ca=void 0,this.R=0,this.M=!1,this.ka=this.A=null}i=na.prototype,i.la=8,i.G=1,i.connect=function(l,f,y,E){Xe(0),this.W=l,this.H=f||{},y&&E!==void 0&&(this.H.OSID=y,this.H.OAID=E),this.F=this.X,this.I=Al(this,null,this.W),dr(this)};function Lt(l){if(Ks(l),l.G==3){var f=l.U++,y=yn(l.I);if(Qe(y,"SID",l.K),Qe(y,"RID",f),Qe(y,"TYPE","terminate"),Fr(l,y),f=new $n(l,l.j,f),f.L=2,f.v=fi(yn(y)),y=!1,m.navigator&&m.navigator.sendBeacon)try{y=m.navigator.sendBeacon(f.v.toString(),"")}catch{}!y&&m.Image&&(new Image().src=f.v,y=!0),y||(f.g=Rl(f.j,null),f.g.ea(f.v)),f.F=Date.now(),Je(f)}Sl(l)}function Kn(l){l.g&&(ra(l),l.g.cancel(),l.g=null)}function Ks(l){Kn(l),l.u&&(m.clearTimeout(l.u),l.u=null),Xs(l),l.h.cancel(),l.s&&(typeof l.s=="number"&&m.clearTimeout(l.s),l.s=null)}function dr(l){if(!gn(l.h)&&!l.s){l.s=!0;var f=l.Ga;Fe||ne(),ee||(Fe(),ee=!0),fe.add(f,l),l.B=0}}function Mc(l,f){return dl(l.h)>=l.h.j-(l.s?1:0)?!1:l.s?(l.i=f.D.concat(l.i),!0):l.G==1||l.G==2||l.B>=(l.Va?0:l.Wa)?!1:(l.s=Yt(R(l.Ga,l,f),Il(l,l.B)),l.B++,!0)}i.Ga=function(l){if(this.s)if(this.s=null,this.G==1){if(!l){this.U=Math.floor(1e5*Math.random()),l=this.U++;const L=new $n(this,this.j,l);let j=this.o;if(this.S&&(j?(j=T(j),k(j,this.S)):j=this.S),this.m!==null||this.O||(L.H=j,j=null),this.P)e:{for(var f=0,y=0;y<this.i.length;y++){t:{var E=this.i[y];if("__data__"in E.map&&(E=E.map.__data__,typeof E=="string")){E=E.length;break t}E=void 0}if(E===void 0)break;if(f+=E,4096<f){f=y;break e}if(f===4096||y===this.i.length-1){f=y+1;break e}}f=1e3}else f=1e3;f=yi(this,L,f),y=yn(this.I),Qe(y,"RID",l),Qe(y,"CVER",22),this.D&&Qe(y,"X-HTTP-Session-Id",this.D),Fr(this,y),j&&(this.O?f="headers="+encodeURIComponent(String(br(j)))+"&"+f:this.m&&gi(y,this.m,j)),Xo(this.h,L),this.Ua&&Qe(y,"TYPE","init"),this.P?(Qe(y,"$req",f),Qe(y,"SID","null"),L.T=!0,zs(L,y,null)):zs(L,y,f),this.G=2}}else this.G==3&&(l?Qs(this,l):this.i.length==0||gn(this.h)||Qs(this))};function Qs(l,f){var y;f?y=f.l:y=l.U++;const E=yn(l.I);Qe(E,"SID",l.K),Qe(E,"RID",y),Qe(E,"AID",l.T),Fr(l,E),l.m&&l.o&&gi(E,l.m,l.o),y=new $n(l,l.j,y,l.B+1),l.m===null&&(y.H=l.o),f&&(l.i=f.D.concat(l.i)),f=yi(l,y,1e3),y.I=Math.round(.5*l.wa)+Math.round(.5*l.wa*Math.random()),Xo(l.h,y),zs(y,E,f)}function Fr(l,f){l.H&&pe(l.H,function(y,E){Qe(f,E,y)}),l.l&&ci({},function(y,E){Qe(f,E,y)})}function yi(l,f,y){y=Math.min(l.i.length,y);var E=l.l?R(l.l.Na,l.l,l):null;e:{var L=l.i;let j=-1;for(;;){const Z=["count="+y];j==-1?0<y?(j=L[0].g,Z.push("ofs="+j)):j=0:Z.push("ofs="+j);let Ge=!0;for(let It=0;It<y;It++){let je=L[It].g;const Pt=L[It].map;if(je-=j,0>je)j=Math.max(0,L[It].g-100),Ge=!1;else try{El(Pt,Z,"req"+je+"_")}catch{E&&E(Pt)}}if(Ge){E=Z.join("&");break e}}}return l=l.i.splice(0,y),f.D=l,E}function hs(l){if(!l.g&&!l.u){l.Y=1;var f=l.Fa;Fe||ne(),ee||(Fe(),ee=!0),fe.add(f,l),l.v=0}}function Ys(l){return l.g||l.u||3<=l.v?!1:(l.Y++,l.u=Yt(R(l.Fa,l),Il(l,l.v)),l.v++,!0)}i.Fa=function(){if(this.u=null,Tl(this),this.ba&&!(this.M||this.g==null||0>=this.R)){var l=2*this.R;this.j.info("BP detection timer enabled: "+l),this.A=Yt(R(this.ab,this),l)}},i.ab=function(){this.A&&(this.A=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.M=!0,Xe(10),Kn(this),Tl(this))};function ra(l){l.A!=null&&(m.clearTimeout(l.A),l.A=null)}function Tl(l){l.g=new $n(l,l.j,"rpc",l.Y),l.m===null&&(l.g.H=l.o),l.g.O=0;var f=yn(l.qa);Qe(f,"RID","rpc"),Qe(f,"SID",l.K),Qe(f,"AID",l.T),Qe(f,"CI",l.F?"0":"1"),!l.F&&l.ja&&Qe(f,"TO",l.ja),Qe(f,"TYPE","xmlhttp"),Fr(l,f),l.m&&l.o&&gi(f,l.m,l.o),l.L&&(l.g.I=l.L);var y=l.g;l=l.ia,y.L=1,y.v=fi(yn(f)),y.m=null,y.P=!0,Qo(y,l)}i.Za=function(){this.C!=null&&(this.C=null,Kn(this),Ys(this),Xe(19))};function Xs(l){l.C!=null&&(m.clearTimeout(l.C),l.C=null)}function Js(l,f){var y=null;if(l.g==f){Xs(l),ra(l),l.g=null;var E=2}else if(Xt(l.h,f))y=f.D,fl(l.h,f),E=1;else return;if(l.G!=0){if(f.o)if(E==1){y=f.m?f.m.length:0,f=Date.now()-f.F;var L=l.B;E=rn(),lt(E,new pt(E,y)),dr(l)}else hs(l);else if(L=f.s,L==3||L==0&&0<f.X||!(E==1&&Mc(l,f)||E==2&&Ys(l)))switch(y&&0<y.length&&(f=l.h,f.i=f.i.concat(y)),L){case 1:Ur(l,5);break;case 4:Ur(l,10);break;case 3:Ur(l,6);break;default:Ur(l,2)}}}function Il(l,f){let y=l.Ta+Math.floor(Math.random()*l.cb);return l.isActive()||(y*=2),y*f}function Ur(l,f){if(l.j.info("Error code "+f),f==2){var y=R(l.fb,l),E=l.Xa;const L=!E;E=new Lr(E||"//www.google.com/images/cleardot.gif"),m.location&&m.location.protocol=="http"||ls(E,"https"),fi(E),L?xc(E.toString(),y):vl(E.toString(),y)}else Xe(2);l.G=0,l.l&&l.l.sa(f),Sl(l),Ks(l)}i.fb=function(l){l?(this.j.info("Successfully pinged google.com"),Xe(2)):(this.j.info("Failed to ping google.com"),Xe(1))};function Sl(l){if(l.G=0,l.ka=[],l.l){const f=pl(l.h);(f.length!=0||l.i.length!=0)&&(U(l.ka,f),U(l.ka,l.i),l.h.i.length=0,Y(l.i),l.i.length=0),l.l.ra()}}function Al(l,f,y){var E=y instanceof Lr?yn(y):new Lr(y);if(E.g!="")f&&(E.g=f+"."+E.g),hi(E,E.s);else{var L=m.location;E=L.protocol,f=f?f+"."+L.hostname:L.hostname,L=+L.port;var j=new Lr(null);E&&ls(j,E),f&&(j.g=f),L&&hi(j,L),y&&(j.l=y),E=j}return y=l.D,f=l.ya,y&&f&&Qe(E,y,f),Qe(E,"VER",l.la),Fr(l,E),E}function Rl(l,f,y){if(f&&!l.J)throw Error("Can't create secondary domain capable XhrIo object.");return f=l.Ca&&!l.pa?new ot(new Mr({eb:y})):new ot(l.pa),f.Ha(l.J),f}i.isActive=function(){return!!this.l&&this.l.isActive(this)};function ia(){}i=ia.prototype,i.ua=function(){},i.ta=function(){},i.sa=function(){},i.ra=function(){},i.isActive=function(){return!0},i.Na=function(){};function Zs(){}Zs.prototype.g=function(l,f){return new Jt(l,f)};function Jt(l,f){ft.call(this),this.g=new na(f),this.l=l,this.h=f&&f.messageUrlParams||null,l=f&&f.messageHeaders||null,f&&f.clientProtocolHeaderRequired&&(l?l["X-Client-Protocol"]="webchannel":l={"X-Client-Protocol":"webchannel"}),this.g.o=l,l=f&&f.initMessageHeaders||null,f&&f.messageContentType&&(l?l["X-WebChannel-Content-Type"]=f.messageContentType:l={"X-WebChannel-Content-Type":f.messageContentType}),f&&f.va&&(l?l["X-WebChannel-Client-Profile"]=f.va:l={"X-WebChannel-Client-Profile":f.va}),this.g.S=l,(l=f&&f.Sb)&&!he(l)&&(this.g.m=l),this.v=f&&f.supportsCrossDomainXhr||!1,this.u=f&&f.sendRawJson||!1,(f=f&&f.httpSessionIdParam)&&!he(f)&&(this.g.D=f,l=this.h,l!==null&&f in l&&(l=this.h,f in l&&delete l[f])),this.j=new fr(this)}G(Jt,ft),Jt.prototype.m=function(){this.g.l=this.j,this.v&&(this.g.J=!0),this.g.connect(this.l,this.h||void 0)},Jt.prototype.close=function(){Lt(this.g)},Jt.prototype.o=function(l){var f=this.g;if(typeof l=="string"){var y={};y.__data__=l,l=y}else this.u&&(y={},y.__data__=ts(l),l=y);f.i.push(new hl(f.Ya++,l)),f.G==3&&dr(f)},Jt.prototype.N=function(){this.g.l=null,delete this.j,Lt(this.g),delete this.g,Jt.aa.N.call(this)};function Cl(l){oe.call(this),l.__headers__&&(this.headers=l.__headers__,this.statusCode=l.__status__,delete l.__headers__,delete l.__status__);var f=l.__sm__;if(f){e:{for(const y in f){l=y;break e}l=void 0}(this.i=l)&&(l=this.i,f=f!==null&&l in f?f[l]:void 0),this.data=f}else this.data=l}G(Cl,oe);function Pl(){De.call(this),this.status=1}G(Pl,De);function fr(l){this.g=l}G(fr,ia),fr.prototype.ua=function(){lt(this.g,"a")},fr.prototype.ta=function(l){lt(this.g,new Cl(l))},fr.prototype.sa=function(l){lt(this.g,new Pl)},fr.prototype.ra=function(){lt(this.g,"b")},Zs.prototype.createWebChannel=Zs.prototype.g,Jt.prototype.send=Jt.prototype.o,Jt.prototype.open=Jt.prototype.m,Jt.prototype.close=Jt.prototype.close,O_=function(){return new Zs},D_=function(){return rn()},N_=Ue,Cd={mb:0,pb:1,qb:2,Jb:3,Ob:4,Lb:5,Mb:6,Kb:7,Ib:8,Nb:9,PROXY:10,NOPROXY:11,Gb:12,Cb:13,Db:14,Bb:15,Eb:16,Fb:17,ib:18,hb:19,jb:20},Us.NO_ERROR=0,Us.TIMEOUT=8,Us.HTTP_ERROR=6,Ou=Us,al.COMPLETE="complete",k_=al,Dr.EventType=H,H.OPEN="a",H.CLOSE="b",H.ERROR="c",H.MESSAGE="d",ft.prototype.listen=ft.prototype.K,ka=Dr,ot.prototype.listenOnce=ot.prototype.L,ot.prototype.getLastError=ot.prototype.Ka,ot.prototype.getLastErrorCode=ot.prototype.Ba,ot.prototype.getStatus=ot.prototype.Z,ot.prototype.getResponseJson=ot.prototype.Oa,ot.prototype.getResponseText=ot.prototype.oa,ot.prototype.send=ot.prototype.ea,ot.prototype.setWithCredentials=ot.prototype.Ha,P_=ot}).apply(typeof Iu<"u"?Iu:typeof self<"u"?self:typeof window<"u"?window:{});const Ng="@firebase/firestore",Dg="4.8.0";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Gt{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}Gt.UNAUTHENTICATED=new Gt(null),Gt.GOOGLE_CREDENTIALS=new Gt("google-credentials-uid"),Gt.FIRST_PARTY=new Gt("first-party-uid"),Gt.MOCK_USER=new Gt("mock-user");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let $o="11.10.0";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const xs=new qd("@firebase/firestore");function To(){return xs.logLevel}function ie(i,...e){if(xs.logLevel<=Ve.DEBUG){const t=e.map(af);xs.debug(`Firestore (${$o}): ${i}`,...t)}}function ei(i,...e){if(xs.logLevel<=Ve.ERROR){const t=e.map(af);xs.error(`Firestore (${$o}): ${i}`,...t)}}function Bi(i,...e){if(xs.logLevel<=Ve.WARN){const t=e.map(af);xs.warn(`Firestore (${$o}): ${i}`,...t)}}function af(i){if(typeof i=="string")return i;try{/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/return(function(t){return JSON.stringify(t)})(i)}catch{return i}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ge(i,e,t){let s="Unexpected state";typeof e=="string"?s=e:t=e,x_(i,s,t)}function x_(i,e,t){let s=`FIRESTORE (${$o}) INTERNAL ASSERTION FAILED: ${e} (ID: ${i.toString(16)})`;if(t!==void 0)try{s+=" CONTEXT: "+JSON.stringify(t)}catch{s+=" CONTEXT: "+t}throw ei(s),new Error(s)}function Be(i,e,t,s){let o="Unexpected state";typeof t=="string"?o=t:s=t,i||x_(e,o,s)}function Se(i,e){return i}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const W={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class le extends ni{constructor(e,t){super(e,t),this.code=e,this.message=t,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Xr{constructor(){this.promise=new Promise(((e,t)=>{this.resolve=e,this.reject=t}))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class V_{constructor(e,t){this.user=t,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class fS{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,t){e.enqueueRetryable((()=>t(Gt.UNAUTHENTICATED)))}shutdown(){}}class pS{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,t){this.changeListener=t,e.enqueueRetryable((()=>t(this.token.user)))}shutdown(){this.changeListener=null}}class mS{constructor(e){this.t=e,this.currentUser=Gt.UNAUTHENTICATED,this.i=0,this.forceRefresh=!1,this.auth=null}start(e,t){Be(this.o===void 0,42304);let s=this.i;const o=g=>this.i!==s?(s=this.i,t(g)):Promise.resolve();let u=new Xr;this.o=()=>{this.i++,this.currentUser=this.u(),u.resolve(),u=new Xr,e.enqueueRetryable((()=>o(this.currentUser)))};const h=()=>{const g=u;e.enqueueRetryable((async()=>{await g.promise,await o(this.currentUser)}))},m=g=>{ie("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=g,this.o&&(this.auth.addAuthTokenListener(this.o),h())};this.t.onInit((g=>m(g))),setTimeout((()=>{if(!this.auth){const g=this.t.getImmediate({optional:!0});g?m(g):(ie("FirebaseAuthCredentialsProvider","Auth not yet detected"),u.resolve(),u=new Xr)}}),0),h()}getToken(){const e=this.i,t=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(t).then((s=>this.i!==e?(ie("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):s?(Be(typeof s.accessToken=="string",31837,{l:s}),new V_(s.accessToken,this.currentUser)):null)):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.o&&this.auth.removeAuthTokenListener(this.o),this.o=void 0}u(){const e=this.auth&&this.auth.getUid();return Be(e===null||typeof e=="string",2055,{h:e}),new Gt(e)}}class gS{constructor(e,t,s){this.P=e,this.T=t,this.I=s,this.type="FirstParty",this.user=Gt.FIRST_PARTY,this.A=new Map}R(){return this.I?this.I():null}get headers(){this.A.set("X-Goog-AuthUser",this.P);const e=this.R();return e&&this.A.set("Authorization",e),this.T&&this.A.set("X-Goog-Iam-Authorization-Token",this.T),this.A}}class yS{constructor(e,t,s){this.P=e,this.T=t,this.I=s}getToken(){return Promise.resolve(new gS(this.P,this.T,this.I))}start(e,t){e.enqueueRetryable((()=>t(Gt.FIRST_PARTY)))}shutdown(){}invalidateToken(){}}class Og{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class _S{constructor(e,t){this.V=t,this.forceRefresh=!1,this.appCheck=null,this.m=null,this.p=null,rr(e)&&e.settings.appCheckToken&&(this.p=e.settings.appCheckToken)}start(e,t){Be(this.o===void 0,3512);const s=u=>{u.error!=null&&ie("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${u.error.message}`);const h=u.token!==this.m;return this.m=u.token,ie("FirebaseAppCheckTokenProvider",`Received ${h?"new":"existing"} token.`),h?t(u.token):Promise.resolve()};this.o=u=>{e.enqueueRetryable((()=>s(u)))};const o=u=>{ie("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=u,this.o&&this.appCheck.addTokenListener(this.o)};this.V.onInit((u=>o(u))),setTimeout((()=>{if(!this.appCheck){const u=this.V.getImmediate({optional:!0});u?o(u):ie("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}}),0)}getToken(){if(this.p)return Promise.resolve(new Og(this.p));const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then((t=>t?(Be(typeof t.token=="string",44558,{tokenResult:t}),this.m=t.token,new Og(t.token)):null)):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.o&&this.appCheck.removeTokenListener(this.o),this.o=void 0}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vS(i){const e=typeof self<"u"&&(self.crypto||self.msCrypto),t=new Uint8Array(i);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(t);else for(let s=0;s<i;s++)t[s]=Math.floor(256*Math.random());return t}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function L_(){return new TextEncoder}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lf{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",t=62*Math.floor(4.129032258064516);let s="";for(;s.length<20;){const o=vS(40);for(let u=0;u<o.length;++u)s.length<20&&o[u]<t&&(s+=e.charAt(o[u]%62))}return s}}function ke(i,e){return i<e?-1:i>e?1:0}function Pd(i,e){let t=0;for(;t<i.length&&t<e.length;){const s=i.codePointAt(t),o=e.codePointAt(t);if(s!==o){if(s<128&&o<128)return ke(s,o);{const u=L_(),h=ES(u.encode(xg(i,t)),u.encode(xg(e,t)));return h!==0?h:ke(s,o)}}t+=s>65535?2:1}return ke(i.length,e.length)}function xg(i,e){return i.codePointAt(e)>65535?i.substring(e,e+2):i.substring(e,e+1)}function ES(i,e){for(let t=0;t<i.length&&t<e.length;++t)if(i[t]!==e[t])return ke(i[t],e[t]);return ke(i.length,e.length)}function Lo(i,e,t){return i.length===e.length&&i.every(((s,o)=>t(s,e[o])))}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Vg="__name__";class _r{constructor(e,t,s){t===void 0?t=0:t>e.length&&ge(637,{offset:t,range:e.length}),s===void 0?s=e.length-t:s>e.length-t&&ge(1746,{length:s,range:e.length-t}),this.segments=e,this.offset=t,this.len=s}get length(){return this.len}isEqual(e){return _r.comparator(this,e)===0}child(e){const t=this.segments.slice(this.offset,this.limit());return e instanceof _r?e.forEach((s=>{t.push(s)})):t.push(e),this.construct(t)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}forEach(e){for(let t=this.offset,s=this.limit();t<s;t++)e(this.segments[t])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,t){const s=Math.min(e.length,t.length);for(let o=0;o<s;o++){const u=_r.compareSegments(e.get(o),t.get(o));if(u!==0)return u}return ke(e.length,t.length)}static compareSegments(e,t){const s=_r.isNumericId(e),o=_r.isNumericId(t);return s&&!o?-1:!s&&o?1:s&&o?_r.extractNumericId(e).compare(_r.extractNumericId(t)):Pd(e,t)}static isNumericId(e){return e.startsWith("__id")&&e.endsWith("__")}static extractNumericId(e){return ji.fromString(e.substring(4,e.length-2))}}class nt extends _r{construct(e,t,s){return new nt(e,t,s)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const t=[];for(const s of e){if(s.indexOf("//")>=0)throw new le(W.INVALID_ARGUMENT,`Invalid segment (${s}). Paths must not contain // in them.`);t.push(...s.split("/").filter((o=>o.length>0)))}return new nt(t)}static emptyPath(){return new nt([])}}const wS=/^[_a-zA-Z][_a-zA-Z0-9]*$/;class Ut extends _r{construct(e,t,s){return new Ut(e,t,s)}static isValidIdentifier(e){return wS.test(e)}canonicalString(){return this.toArray().map((e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),Ut.isValidIdentifier(e)||(e="`"+e+"`"),e))).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)===Vg}static keyField(){return new Ut([Vg])}static fromServerFormat(e){const t=[];let s="",o=0;const u=()=>{if(s.length===0)throw new le(W.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);t.push(s),s=""};let h=!1;for(;o<e.length;){const m=e[o];if(m==="\\"){if(o+1===e.length)throw new le(W.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const g=e[o+1];if(g!=="\\"&&g!=="."&&g!=="`")throw new le(W.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);s+=g,o+=2}else m==="`"?(h=!h,o++):m!=="."||h?(s+=m,o++):(u(),o++)}if(u(),h)throw new le(W.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new Ut(t)}static emptyPath(){return new Ut([])}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ye{constructor(e){this.path=e}static fromPath(e){return new ye(nt.fromString(e))}static fromName(e){return new ye(nt.fromString(e).popFirst(5))}static empty(){return new ye(nt.emptyPath())}get collectionGroup(){return this.path.popLast().lastSegment()}hasCollectionId(e){return this.path.length>=2&&this.path.get(this.path.length-2)===e}getCollectionGroup(){return this.path.get(this.path.length-2)}getCollectionPath(){return this.path.popLast()}isEqual(e){return e!==null&&nt.comparator(this.path,e.path)===0}toString(){return this.path.toString()}static comparator(e,t){return nt.comparator(e.path,t.path)}static isDocumentKey(e){return e.length%2==0}static fromSegments(e){return new ye(new nt(e.slice()))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function TS(i,e,t){if(!t)throw new le(W.INVALID_ARGUMENT,`Function ${i}() cannot be called with an empty ${e}.`)}function IS(i,e,t,s){if(e===!0&&s===!0)throw new le(W.INVALID_ARGUMENT,`${i} and ${t} cannot be used together.`)}function Lg(i){if(!ye.isDocumentKey(i))throw new le(W.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${i} has ${i.length}.`)}function M_(i){return typeof i=="object"&&i!==null&&(Object.getPrototypeOf(i)===Object.prototype||Object.getPrototypeOf(i)===null)}function uf(i){if(i===void 0)return"undefined";if(i===null)return"null";if(typeof i=="string")return i.length>20&&(i=`${i.substring(0,20)}...`),JSON.stringify(i);if(typeof i=="number"||typeof i=="boolean")return""+i;if(typeof i=="object"){if(i instanceof Array)return"an array";{const e=(function(s){return s.constructor?s.constructor.name:null})(i);return e?`a custom ${e} object`:"an object"}}return typeof i=="function"?"a function":ge(12329,{type:typeof i})}function Er(i,e){if("_delegate"in i&&(i=i._delegate),!(i instanceof e)){if(e.name===i.constructor.name)throw new le(W.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const t=uf(i);throw new le(W.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${t}`)}}return i}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Et(i,e){const t={typeString:i};return e&&(t.value=e),t}function tl(i,e){if(!M_(i))throw new le(W.INVALID_ARGUMENT,"JSON must be an object");let t;for(const s in e)if(e[s]){const o=e[s].typeString,u="value"in e[s]?{value:e[s].value}:void 0;if(!(s in i)){t=`JSON missing required field: '${s}'`;break}const h=i[s];if(o&&typeof h!==o){t=`JSON field '${s}' must be a ${o}.`;break}if(u!==void 0&&h!==u.value){t=`Expected '${s}' field to equal '${u.value}'`;break}}if(t)throw new le(W.INVALID_ARGUMENT,t);return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Mg=-62135596800,bg=1e6;class rt{static now(){return rt.fromMillis(Date.now())}static fromDate(e){return rt.fromMillis(e.getTime())}static fromMillis(e){const t=Math.floor(e/1e3),s=Math.floor((e-1e3*t)*bg);return new rt(t,s)}constructor(e,t){if(this.seconds=e,this.nanoseconds=t,t<0)throw new le(W.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(t>=1e9)throw new le(W.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(e<Mg)throw new le(W.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new le(W.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/bg}_compareTo(e){return this.seconds===e.seconds?ke(this.nanoseconds,e.nanoseconds):ke(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{type:rt._jsonSchemaVersion,seconds:this.seconds,nanoseconds:this.nanoseconds}}static fromJSON(e){if(tl(e,rt._jsonSchema))return new rt(e.seconds,e.nanoseconds)}valueOf(){const e=this.seconds-Mg;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}rt._jsonSchemaVersion="firestore/timestamp/1.0",rt._jsonSchema={type:Et("string",rt._jsonSchemaVersion),seconds:Et("number"),nanoseconds:Et("number")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class we{static fromTimestamp(e){return new we(e)}static min(){return new we(new rt(0,0))}static max(){return new we(new rt(253402300799,999999999))}constructor(e){this.timestamp=e}compareTo(e){return this.timestamp._compareTo(e.timestamp)}isEqual(e){return this.timestamp.isEqual(e.timestamp)}toMicroseconds(){return 1e6*this.timestamp.seconds+this.timestamp.nanoseconds/1e3}toString(){return"SnapshotVersion("+this.timestamp.toString()+")"}toTimestamp(){return this.timestamp}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ba=-1;function SS(i,e){const t=i.toTimestamp().seconds,s=i.toTimestamp().nanoseconds+1,o=we.fromTimestamp(s===1e9?new rt(t+1,0):new rt(t,s));return new $i(o,ye.empty(),e)}function AS(i){return new $i(i.readTime,i.key,Ba)}class $i{constructor(e,t,s){this.readTime=e,this.documentKey=t,this.largestBatchId=s}static min(){return new $i(we.min(),ye.empty(),Ba)}static max(){return new $i(we.max(),ye.empty(),Ba)}}function RS(i,e){let t=i.readTime.compareTo(e.readTime);return t!==0?t:(t=ye.comparator(i.documentKey,e.documentKey),t!==0?t:ke(i.largestBatchId,e.largestBatchId))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const CS="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class PS{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach((e=>e()))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Ho(i){if(i.code!==W.FAILED_PRECONDITION||i.message!==CS)throw i;ie("LocalStore","Unexpectedly lost primary lease")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ${constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e((t=>{this.isDone=!0,this.result=t,this.nextCallback&&this.nextCallback(t)}),(t=>{this.isDone=!0,this.error=t,this.catchCallback&&this.catchCallback(t)}))}catch(e){return this.next(void 0,e)}next(e,t){return this.callbackAttached&&ge(59440),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(t,this.error):this.wrapSuccess(e,this.result):new $(((s,o)=>{this.nextCallback=u=>{this.wrapSuccess(e,u).next(s,o)},this.catchCallback=u=>{this.wrapFailure(t,u).next(s,o)}}))}toPromise(){return new Promise(((e,t)=>{this.next(e,t)}))}wrapUserFunction(e){try{const t=e();return t instanceof $?t:$.resolve(t)}catch(t){return $.reject(t)}}wrapSuccess(e,t){return e?this.wrapUserFunction((()=>e(t))):$.resolve(t)}wrapFailure(e,t){return e?this.wrapUserFunction((()=>e(t))):$.reject(t)}static resolve(e){return new $(((t,s)=>{t(e)}))}static reject(e){return new $(((t,s)=>{s(e)}))}static waitFor(e){return new $(((t,s)=>{let o=0,u=0,h=!1;e.forEach((m=>{++o,m.next((()=>{++u,h&&u===o&&t()}),(g=>s(g)))})),h=!0,u===o&&t()}))}static or(e){let t=$.resolve(!1);for(const s of e)t=t.next((o=>o?$.resolve(o):s()));return t}static forEach(e,t){const s=[];return e.forEach(((o,u)=>{s.push(t.call(this,o,u))})),this.waitFor(s)}static mapArray(e,t){return new $(((s,o)=>{const u=e.length,h=new Array(u);let m=0;for(let g=0;g<u;g++){const _=g;t(e[_]).next((w=>{h[_]=w,++m,m===u&&s(h)}),(w=>o(w)))}}))}static doWhile(e,t){return new $(((s,o)=>{const u=()=>{e()===!0?t().next((()=>{u()}),o):s()};u()}))}}function kS(i){const e=i.match(/Android ([\d.]+)/i),t=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(t)}function Wo(i){return i.name==="IndexedDbTransactionError"}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cc{constructor(e,t){this.previousValue=e,t&&(t.sequenceNumberHandler=s=>this._e(s),this.ae=s=>t.writeSequenceNumber(s))}_e(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.ae&&this.ae(e),e}}cc.ue=-1;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const cf=-1;function nl(i){return i==null}function Gu(i){return i===0&&1/i==-1/0}function NS(i){return typeof i=="number"&&Number.isInteger(i)&&!Gu(i)&&i<=Number.MAX_SAFE_INTEGER&&i>=Number.MIN_SAFE_INTEGER}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const b_="";function DS(i){let e="";for(let t=0;t<i.length;t++)e.length>0&&(e=Fg(e)),e=OS(i.get(t),e);return Fg(e)}function OS(i,e){let t=e;const s=i.length;for(let o=0;o<s;o++){const u=i.charAt(o);switch(u){case"\0":t+="";break;case b_:t+="";break;default:t+=u}}return t}function Fg(i){return i+b_+""}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ug(i){let e=0;for(const t in i)Object.prototype.hasOwnProperty.call(i,t)&&e++;return e}function Qi(i,e){for(const t in i)Object.prototype.hasOwnProperty.call(i,t)&&e(t,i[t])}function F_(i){for(const e in i)if(Object.prototype.hasOwnProperty.call(i,e))return!1;return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ht{constructor(e,t){this.comparator=e,this.root=t||Ft.EMPTY}insert(e,t){return new ht(this.comparator,this.root.insert(e,t,this.comparator).copy(null,null,Ft.BLACK,null,null))}remove(e){return new ht(this.comparator,this.root.remove(e,this.comparator).copy(null,null,Ft.BLACK,null,null))}get(e){let t=this.root;for(;!t.isEmpty();){const s=this.comparator(e,t.key);if(s===0)return t.value;s<0?t=t.left:s>0&&(t=t.right)}return null}indexOf(e){let t=0,s=this.root;for(;!s.isEmpty();){const o=this.comparator(e,s.key);if(o===0)return t+s.left.size;o<0?s=s.left:(t+=s.left.size+1,s=s.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal(((t,s)=>(e(t,s),!1)))}toString(){const e=[];return this.inorderTraversal(((t,s)=>(e.push(`${t}:${s}`),!1))),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new Su(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new Su(this.root,e,this.comparator,!1)}getReverseIterator(){return new Su(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new Su(this.root,e,this.comparator,!0)}}class Su{constructor(e,t,s,o){this.isReverse=o,this.nodeStack=[];let u=1;for(;!e.isEmpty();)if(u=t?s(e.key,t):1,t&&o&&(u*=-1),u<0)e=this.isReverse?e.left:e.right;else{if(u===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const t={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return t}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}}class Ft{constructor(e,t,s,o,u){this.key=e,this.value=t,this.color=s??Ft.RED,this.left=o??Ft.EMPTY,this.right=u??Ft.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,t,s,o,u){return new Ft(e??this.key,t??this.value,s??this.color,o??this.left,u??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,t,s){let o=this;const u=s(e,o.key);return o=u<0?o.copy(null,null,null,o.left.insert(e,t,s),null):u===0?o.copy(null,t,null,null,null):o.copy(null,null,null,null,o.right.insert(e,t,s)),o.fixUp()}removeMin(){if(this.left.isEmpty())return Ft.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,t){let s,o=this;if(t(e,o.key)<0)o.left.isEmpty()||o.left.isRed()||o.left.left.isRed()||(o=o.moveRedLeft()),o=o.copy(null,null,null,o.left.remove(e,t),null);else{if(o.left.isRed()&&(o=o.rotateRight()),o.right.isEmpty()||o.right.isRed()||o.right.left.isRed()||(o=o.moveRedRight()),t(e,o.key)===0){if(o.right.isEmpty())return Ft.EMPTY;s=o.right.min(),o=o.copy(s.key,s.value,null,null,o.right.removeMin())}o=o.copy(null,null,null,null,o.right.remove(e,t))}return o.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,Ft.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,Ft.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),t=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,t)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed())throw ge(43730,{key:this.key,value:this.value});if(this.right.isRed())throw ge(14113,{key:this.key,value:this.value});const e=this.left.check();if(e!==this.right.check())throw ge(27949);return e+(this.isRed()?0:1)}}Ft.EMPTY=null,Ft.RED=!0,Ft.BLACK=!1;Ft.EMPTY=new class{constructor(){this.size=0}get key(){throw ge(57766)}get value(){throw ge(16141)}get color(){throw ge(16727)}get left(){throw ge(29726)}get right(){throw ge(36894)}copy(e,t,s,o,u){return this}insert(e,t,s){return new Ft(e,t)}remove(e,t){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ct{constructor(e){this.comparator=e,this.data=new ht(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal(((t,s)=>(e(t),!1)))}forEachInRange(e,t){const s=this.data.getIteratorFrom(e[0]);for(;s.hasNext();){const o=s.getNext();if(this.comparator(o.key,e[1])>=0)return;t(o.key)}}forEachWhile(e,t){let s;for(s=t!==void 0?this.data.getIteratorFrom(t):this.data.getIterator();s.hasNext();)if(!e(s.getNext().key))return}firstAfterOrEqual(e){const t=this.data.getIteratorFrom(e);return t.hasNext()?t.getNext().key:null}getIterator(){return new jg(this.data.getIterator())}getIteratorFrom(e){return new jg(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let t=this;return t.size<e.size&&(t=e,e=this),e.forEach((s=>{t=t.add(s)})),t}isEqual(e){if(!(e instanceof Ct)||this.size!==e.size)return!1;const t=this.data.getIterator(),s=e.data.getIterator();for(;t.hasNext();){const o=t.getNext().key,u=s.getNext().key;if(this.comparator(o,u)!==0)return!1}return!0}toArray(){const e=[];return this.forEach((t=>{e.push(t)})),e}toString(){const e=[];return this.forEach((t=>e.push(t))),"SortedSet("+e.toString()+")"}copy(e){const t=new Ct(this.comparator);return t.data=e,t}}class jg{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sn{constructor(e){this.fields=e,e.sort(Ut.comparator)}static empty(){return new Sn([])}unionWith(e){let t=new Ct(Ut.comparator);for(const s of this.fields)t=t.add(s);for(const s of e)t=t.add(s);return new Sn(t.toArray())}covers(e){for(const t of this.fields)if(t.isPrefixOf(e))return!0;return!1}isEqual(e){return Lo(this.fields,e.fields,((t,s)=>t.isEqual(s)))}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class U_ extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class zt{constructor(e){this.binaryString=e}static fromBase64String(e){const t=(function(o){try{return atob(o)}catch(u){throw typeof DOMException<"u"&&u instanceof DOMException?new U_("Invalid base64 string: "+u):u}})(e);return new zt(t)}static fromUint8Array(e){const t=(function(o){let u="";for(let h=0;h<o.length;++h)u+=String.fromCharCode(o[h]);return u})(e);return new zt(t)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return(function(t){return btoa(t)})(this.binaryString)}toUint8Array(){return(function(t){const s=new Uint8Array(t.length);for(let o=0;o<t.length;o++)s[o]=t.charCodeAt(o);return s})(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return ke(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}zt.EMPTY_BYTE_STRING=new zt("");const xS=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function Hi(i){if(Be(!!i,39018),typeof i=="string"){let e=0;const t=xS.exec(i);if(Be(!!t,46558,{timestamp:i}),t[1]){let o=t[1];o=(o+"000000000").substr(0,9),e=Number(o)}const s=new Date(i);return{seconds:Math.floor(s.getTime()/1e3),nanos:e}}return{seconds:gt(i.seconds),nanos:gt(i.nanos)}}function gt(i){return typeof i=="number"?i:typeof i=="string"?Number(i):0}function Wi(i){return typeof i=="string"?zt.fromBase64String(i):zt.fromUint8Array(i)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const j_="server_timestamp",z_="__type__",B_="__previous_value__",$_="__local_write_time__";function hf(i){var e,t;return((t=(((e=i==null?void 0:i.mapValue)===null||e===void 0?void 0:e.fields)||{})[z_])===null||t===void 0?void 0:t.stringValue)===j_}function hc(i){const e=i.mapValue.fields[B_];return hf(e)?hc(e):e}function $a(i){const e=Hi(i.mapValue.fields[$_].timestampValue);return new rt(e.seconds,e.nanos)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class VS{constructor(e,t,s,o,u,h,m,g,_,w){this.databaseId=e,this.appId=t,this.persistenceKey=s,this.host=o,this.ssl=u,this.forceLongPolling=h,this.autoDetectLongPolling=m,this.longPollingOptions=g,this.useFetchStreams=_,this.isUsingEmulator=w}}const kd="(default)";class Ha{constructor(e,t){this.projectId=e,this.database=t||kd}static empty(){return new Ha("","")}get isDefaultDatabase(){return this.database===kd}isEqual(e){return e instanceof Ha&&e.projectId===this.projectId&&e.database===this.database}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const H_="__type__",LS="__max__",Au={mapValue:{}},W_="__vector__",Ku="value";function qi(i){return"nullValue"in i?0:"booleanValue"in i?1:"integerValue"in i||"doubleValue"in i?2:"timestampValue"in i?3:"stringValue"in i?5:"bytesValue"in i?6:"referenceValue"in i?7:"geoPointValue"in i?8:"arrayValue"in i?9:"mapValue"in i?hf(i)?4:bS(i)?9007199254740991:MS(i)?10:11:ge(28295,{value:i})}function Rr(i,e){if(i===e)return!0;const t=qi(i);if(t!==qi(e))return!1;switch(t){case 0:case 9007199254740991:return!0;case 1:return i.booleanValue===e.booleanValue;case 4:return $a(i).isEqual($a(e));case 3:return(function(o,u){if(typeof o.timestampValue=="string"&&typeof u.timestampValue=="string"&&o.timestampValue.length===u.timestampValue.length)return o.timestampValue===u.timestampValue;const h=Hi(o.timestampValue),m=Hi(u.timestampValue);return h.seconds===m.seconds&&h.nanos===m.nanos})(i,e);case 5:return i.stringValue===e.stringValue;case 6:return(function(o,u){return Wi(o.bytesValue).isEqual(Wi(u.bytesValue))})(i,e);case 7:return i.referenceValue===e.referenceValue;case 8:return(function(o,u){return gt(o.geoPointValue.latitude)===gt(u.geoPointValue.latitude)&&gt(o.geoPointValue.longitude)===gt(u.geoPointValue.longitude)})(i,e);case 2:return(function(o,u){if("integerValue"in o&&"integerValue"in u)return gt(o.integerValue)===gt(u.integerValue);if("doubleValue"in o&&"doubleValue"in u){const h=gt(o.doubleValue),m=gt(u.doubleValue);return h===m?Gu(h)===Gu(m):isNaN(h)&&isNaN(m)}return!1})(i,e);case 9:return Lo(i.arrayValue.values||[],e.arrayValue.values||[],Rr);case 10:case 11:return(function(o,u){const h=o.mapValue.fields||{},m=u.mapValue.fields||{};if(Ug(h)!==Ug(m))return!1;for(const g in h)if(h.hasOwnProperty(g)&&(m[g]===void 0||!Rr(h[g],m[g])))return!1;return!0})(i,e);default:return ge(52216,{left:i})}}function Wa(i,e){return(i.values||[]).find((t=>Rr(t,e)))!==void 0}function Mo(i,e){if(i===e)return 0;const t=qi(i),s=qi(e);if(t!==s)return ke(t,s);switch(t){case 0:case 9007199254740991:return 0;case 1:return ke(i.booleanValue,e.booleanValue);case 2:return(function(u,h){const m=gt(u.integerValue||u.doubleValue),g=gt(h.integerValue||h.doubleValue);return m<g?-1:m>g?1:m===g?0:isNaN(m)?isNaN(g)?0:-1:1})(i,e);case 3:return zg(i.timestampValue,e.timestampValue);case 4:return zg($a(i),$a(e));case 5:return Pd(i.stringValue,e.stringValue);case 6:return(function(u,h){const m=Wi(u),g=Wi(h);return m.compareTo(g)})(i.bytesValue,e.bytesValue);case 7:return(function(u,h){const m=u.split("/"),g=h.split("/");for(let _=0;_<m.length&&_<g.length;_++){const w=ke(m[_],g[_]);if(w!==0)return w}return ke(m.length,g.length)})(i.referenceValue,e.referenceValue);case 8:return(function(u,h){const m=ke(gt(u.latitude),gt(h.latitude));return m!==0?m:ke(gt(u.longitude),gt(h.longitude))})(i.geoPointValue,e.geoPointValue);case 9:return Bg(i.arrayValue,e.arrayValue);case 10:return(function(u,h){var m,g,_,w;const I=u.fields||{},R=h.fields||{},z=(m=I[Ku])===null||m===void 0?void 0:m.arrayValue,G=(g=R[Ku])===null||g===void 0?void 0:g.arrayValue,Y=ke(((_=z==null?void 0:z.values)===null||_===void 0?void 0:_.length)||0,((w=G==null?void 0:G.values)===null||w===void 0?void 0:w.length)||0);return Y!==0?Y:Bg(z,G)})(i.mapValue,e.mapValue);case 11:return(function(u,h){if(u===Au.mapValue&&h===Au.mapValue)return 0;if(u===Au.mapValue)return 1;if(h===Au.mapValue)return-1;const m=u.fields||{},g=Object.keys(m),_=h.fields||{},w=Object.keys(_);g.sort(),w.sort();for(let I=0;I<g.length&&I<w.length;++I){const R=Pd(g[I],w[I]);if(R!==0)return R;const z=Mo(m[g[I]],_[w[I]]);if(z!==0)return z}return ke(g.length,w.length)})(i.mapValue,e.mapValue);default:throw ge(23264,{le:t})}}function zg(i,e){if(typeof i=="string"&&typeof e=="string"&&i.length===e.length)return ke(i,e);const t=Hi(i),s=Hi(e),o=ke(t.seconds,s.seconds);return o!==0?o:ke(t.nanos,s.nanos)}function Bg(i,e){const t=i.values||[],s=e.values||[];for(let o=0;o<t.length&&o<s.length;++o){const u=Mo(t[o],s[o]);if(u)return u}return ke(t.length,s.length)}function bo(i){return Nd(i)}function Nd(i){return"nullValue"in i?"null":"booleanValue"in i?""+i.booleanValue:"integerValue"in i?""+i.integerValue:"doubleValue"in i?""+i.doubleValue:"timestampValue"in i?(function(t){const s=Hi(t);return`time(${s.seconds},${s.nanos})`})(i.timestampValue):"stringValue"in i?i.stringValue:"bytesValue"in i?(function(t){return Wi(t).toBase64()})(i.bytesValue):"referenceValue"in i?(function(t){return ye.fromName(t).toString()})(i.referenceValue):"geoPointValue"in i?(function(t){return`geo(${t.latitude},${t.longitude})`})(i.geoPointValue):"arrayValue"in i?(function(t){let s="[",o=!0;for(const u of t.values||[])o?o=!1:s+=",",s+=Nd(u);return s+"]"})(i.arrayValue):"mapValue"in i?(function(t){const s=Object.keys(t.fields||{}).sort();let o="{",u=!0;for(const h of s)u?u=!1:o+=",",o+=`${h}:${Nd(t.fields[h])}`;return o+"}"})(i.mapValue):ge(61005,{value:i})}function xu(i){switch(qi(i)){case 0:case 1:return 4;case 2:return 8;case 3:case 8:return 16;case 4:const e=hc(i);return e?16+xu(e):16;case 5:return 2*i.stringValue.length;case 6:return Wi(i.bytesValue).approximateByteSize();case 7:return i.referenceValue.length;case 9:return(function(s){return(s.values||[]).reduce(((o,u)=>o+xu(u)),0)})(i.arrayValue);case 10:case 11:return(function(s){let o=0;return Qi(s.fields,((u,h)=>{o+=u.length+xu(h)})),o})(i.mapValue);default:throw ge(13486,{value:i})}}function Dd(i){return!!i&&"integerValue"in i}function df(i){return!!i&&"arrayValue"in i}function $g(i){return!!i&&"nullValue"in i}function Hg(i){return!!i&&"doubleValue"in i&&isNaN(Number(i.doubleValue))}function Vu(i){return!!i&&"mapValue"in i}function MS(i){var e,t;return((t=(((e=i==null?void 0:i.mapValue)===null||e===void 0?void 0:e.fields)||{})[H_])===null||t===void 0?void 0:t.stringValue)===W_}function La(i){if(i.geoPointValue)return{geoPointValue:Object.assign({},i.geoPointValue)};if(i.timestampValue&&typeof i.timestampValue=="object")return{timestampValue:Object.assign({},i.timestampValue)};if(i.mapValue){const e={mapValue:{fields:{}}};return Qi(i.mapValue.fields,((t,s)=>e.mapValue.fields[t]=La(s))),e}if(i.arrayValue){const e={arrayValue:{values:[]}};for(let t=0;t<(i.arrayValue.values||[]).length;++t)e.arrayValue.values[t]=La(i.arrayValue.values[t]);return e}return Object.assign({},i)}function bS(i){return(((i.mapValue||{}).fields||{}).__type__||{}).stringValue===LS}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class tn{constructor(e){this.value=e}static empty(){return new tn({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let t=this.value;for(let s=0;s<e.length-1;++s)if(t=(t.mapValue.fields||{})[e.get(s)],!Vu(t))return null;return t=(t.mapValue.fields||{})[e.lastSegment()],t||null}}set(e,t){this.getFieldsMap(e.popLast())[e.lastSegment()]=La(t)}setAll(e){let t=Ut.emptyPath(),s={},o=[];e.forEach(((h,m)=>{if(!t.isImmediateParentOf(m)){const g=this.getFieldsMap(t);this.applyChanges(g,s,o),s={},o=[],t=m.popLast()}h?s[m.lastSegment()]=La(h):o.push(m.lastSegment())}));const u=this.getFieldsMap(t);this.applyChanges(u,s,o)}delete(e){const t=this.field(e.popLast());Vu(t)&&t.mapValue.fields&&delete t.mapValue.fields[e.lastSegment()]}isEqual(e){return Rr(this.value,e.value)}getFieldsMap(e){let t=this.value;t.mapValue.fields||(t.mapValue={fields:{}});for(let s=0;s<e.length;++s){let o=t.mapValue.fields[e.get(s)];Vu(o)&&o.mapValue.fields||(o={mapValue:{fields:{}}},t.mapValue.fields[e.get(s)]=o),t=o}return t.mapValue.fields}applyChanges(e,t,s){Qi(t,((o,u)=>e[o]=u));for(const o of s)delete e[o]}clone(){return new tn(La(this.value))}}function q_(i){const e=[];return Qi(i.fields,((t,s)=>{const o=new Ut([t]);if(Vu(s)){const u=q_(s.mapValue).fields;if(u.length===0)e.push(o);else for(const h of u)e.push(o.child(h))}else e.push(o)})),new Sn(e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xt{constructor(e,t,s,o,u,h,m){this.key=e,this.documentType=t,this.version=s,this.readTime=o,this.createTime=u,this.data=h,this.documentState=m}static newInvalidDocument(e){return new xt(e,0,we.min(),we.min(),we.min(),tn.empty(),0)}static newFoundDocument(e,t,s,o){return new xt(e,1,t,we.min(),s,o,0)}static newNoDocument(e,t){return new xt(e,2,t,we.min(),we.min(),tn.empty(),0)}static newUnknownDocument(e,t){return new xt(e,3,t,we.min(),we.min(),tn.empty(),2)}convertToFoundDocument(e,t){return!this.createTime.isEqual(we.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=t,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=tn.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=tn.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=we.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof xt&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new xt(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Qu{constructor(e,t){this.position=e,this.inclusive=t}}function Wg(i,e,t){let s=0;for(let o=0;o<i.position.length;o++){const u=e[o],h=i.position[o];if(u.field.isKeyField()?s=ye.comparator(ye.fromName(h.referenceValue),t.key):s=Mo(h,t.data.field(u.field)),u.dir==="desc"&&(s*=-1),s!==0)break}return s}function qg(i,e){if(i===null)return e===null;if(e===null||i.inclusive!==e.inclusive||i.position.length!==e.position.length)return!1;for(let t=0;t<i.position.length;t++)if(!Rr(i.position[t],e.position[t]))return!1;return!0}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yu{constructor(e,t="asc"){this.field=e,this.dir=t}}function FS(i,e){return i.dir===e.dir&&i.field.isEqual(e.field)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class G_{}class Rt extends G_{constructor(e,t,s){super(),this.field=e,this.op=t,this.value=s}static create(e,t,s){return e.isKeyField()?t==="in"||t==="not-in"?this.createKeyFieldInFilter(e,t,s):new jS(e,t,s):t==="array-contains"?new $S(e,s):t==="in"?new HS(e,s):t==="not-in"?new WS(e,s):t==="array-contains-any"?new qS(e,s):new Rt(e,t,s)}static createKeyFieldInFilter(e,t,s){return t==="in"?new zS(e,s):new BS(e,s)}matches(e){const t=e.data.field(this.field);return this.op==="!="?t!==null&&t.nullValue===void 0&&this.matchesComparison(Mo(t,this.value)):t!==null&&qi(this.value)===qi(t)&&this.matchesComparison(Mo(t,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return ge(47266,{operator:this.op})}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class Cr extends G_{constructor(e,t){super(),this.filters=e,this.op=t,this.he=null}static create(e,t){return new Cr(e,t)}matches(e){return K_(this)?this.filters.find((t=>!t.matches(e)))===void 0:this.filters.find((t=>t.matches(e)))!==void 0}getFlattenedFilters(){return this.he!==null||(this.he=this.filters.reduce(((e,t)=>e.concat(t.getFlattenedFilters())),[])),this.he}getFilters(){return Object.assign([],this.filters)}}function K_(i){return i.op==="and"}function Q_(i){return US(i)&&K_(i)}function US(i){for(const e of i.filters)if(e instanceof Cr)return!1;return!0}function Od(i){if(i instanceof Rt)return i.field.canonicalString()+i.op.toString()+bo(i.value);if(Q_(i))return i.filters.map((e=>Od(e))).join(",");{const e=i.filters.map((t=>Od(t))).join(",");return`${i.op}(${e})`}}function Y_(i,e){return i instanceof Rt?(function(s,o){return o instanceof Rt&&s.op===o.op&&s.field.isEqual(o.field)&&Rr(s.value,o.value)})(i,e):i instanceof Cr?(function(s,o){return o instanceof Cr&&s.op===o.op&&s.filters.length===o.filters.length?s.filters.reduce(((u,h,m)=>u&&Y_(h,o.filters[m])),!0):!1})(i,e):void ge(19439)}function X_(i){return i instanceof Rt?(function(t){return`${t.field.canonicalString()} ${t.op} ${bo(t.value)}`})(i):i instanceof Cr?(function(t){return t.op.toString()+" {"+t.getFilters().map(X_).join(" ,")+"}"})(i):"Filter"}class jS extends Rt{constructor(e,t,s){super(e,t,s),this.key=ye.fromName(s.referenceValue)}matches(e){const t=ye.comparator(e.key,this.key);return this.matchesComparison(t)}}class zS extends Rt{constructor(e,t){super(e,"in",t),this.keys=J_("in",t)}matches(e){return this.keys.some((t=>t.isEqual(e.key)))}}class BS extends Rt{constructor(e,t){super(e,"not-in",t),this.keys=J_("not-in",t)}matches(e){return!this.keys.some((t=>t.isEqual(e.key)))}}function J_(i,e){var t;return(((t=e.arrayValue)===null||t===void 0?void 0:t.values)||[]).map((s=>ye.fromName(s.referenceValue)))}class $S extends Rt{constructor(e,t){super(e,"array-contains",t)}matches(e){const t=e.data.field(this.field);return df(t)&&Wa(t.arrayValue,this.value)}}class HS extends Rt{constructor(e,t){super(e,"in",t)}matches(e){const t=e.data.field(this.field);return t!==null&&Wa(this.value.arrayValue,t)}}class WS extends Rt{constructor(e,t){super(e,"not-in",t)}matches(e){if(Wa(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const t=e.data.field(this.field);return t!==null&&t.nullValue===void 0&&!Wa(this.value.arrayValue,t)}}class qS extends Rt{constructor(e,t){super(e,"array-contains-any",t)}matches(e){const t=e.data.field(this.field);return!(!df(t)||!t.arrayValue.values)&&t.arrayValue.values.some((s=>Wa(this.value.arrayValue,s)))}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class GS{constructor(e,t=null,s=[],o=[],u=null,h=null,m=null){this.path=e,this.collectionGroup=t,this.orderBy=s,this.filters=o,this.limit=u,this.startAt=h,this.endAt=m,this.Pe=null}}function Gg(i,e=null,t=[],s=[],o=null,u=null,h=null){return new GS(i,e,t,s,o,u,h)}function ff(i){const e=Se(i);if(e.Pe===null){let t=e.path.canonicalString();e.collectionGroup!==null&&(t+="|cg:"+e.collectionGroup),t+="|f:",t+=e.filters.map((s=>Od(s))).join(","),t+="|ob:",t+=e.orderBy.map((s=>(function(u){return u.field.canonicalString()+u.dir})(s))).join(","),nl(e.limit)||(t+="|l:",t+=e.limit),e.startAt&&(t+="|lb:",t+=e.startAt.inclusive?"b:":"a:",t+=e.startAt.position.map((s=>bo(s))).join(",")),e.endAt&&(t+="|ub:",t+=e.endAt.inclusive?"a:":"b:",t+=e.endAt.position.map((s=>bo(s))).join(",")),e.Pe=t}return e.Pe}function pf(i,e){if(i.limit!==e.limit||i.orderBy.length!==e.orderBy.length)return!1;for(let t=0;t<i.orderBy.length;t++)if(!FS(i.orderBy[t],e.orderBy[t]))return!1;if(i.filters.length!==e.filters.length)return!1;for(let t=0;t<i.filters.length;t++)if(!Y_(i.filters[t],e.filters[t]))return!1;return i.collectionGroup===e.collectionGroup&&!!i.path.isEqual(e.path)&&!!qg(i.startAt,e.startAt)&&qg(i.endAt,e.endAt)}function xd(i){return ye.isDocumentKey(i.path)&&i.collectionGroup===null&&i.filters.length===0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class dc{constructor(e,t=null,s=[],o=[],u=null,h="F",m=null,g=null){this.path=e,this.collectionGroup=t,this.explicitOrderBy=s,this.filters=o,this.limit=u,this.limitType=h,this.startAt=m,this.endAt=g,this.Te=null,this.Ie=null,this.de=null,this.startAt,this.endAt}}function KS(i,e,t,s,o,u,h,m){return new dc(i,e,t,s,o,u,h,m)}function fc(i){return new dc(i)}function Kg(i){return i.filters.length===0&&i.limit===null&&i.startAt==null&&i.endAt==null&&(i.explicitOrderBy.length===0||i.explicitOrderBy.length===1&&i.explicitOrderBy[0].field.isKeyField())}function QS(i){return i.collectionGroup!==null}function Ma(i){const e=Se(i);if(e.Te===null){e.Te=[];const t=new Set;for(const u of e.explicitOrderBy)e.Te.push(u),t.add(u.field.canonicalString());const s=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(h){let m=new Ct(Ut.comparator);return h.filters.forEach((g=>{g.getFlattenedFilters().forEach((_=>{_.isInequality()&&(m=m.add(_.field))}))})),m})(e).forEach((u=>{t.has(u.canonicalString())||u.isKeyField()||e.Te.push(new Yu(u,s))})),t.has(Ut.keyField().canonicalString())||e.Te.push(new Yu(Ut.keyField(),s))}return e.Te}function wr(i){const e=Se(i);return e.Ie||(e.Ie=YS(e,Ma(i))),e.Ie}function YS(i,e){if(i.limitType==="F")return Gg(i.path,i.collectionGroup,e,i.filters,i.limit,i.startAt,i.endAt);{e=e.map((o=>{const u=o.dir==="desc"?"asc":"desc";return new Yu(o.field,u)}));const t=i.endAt?new Qu(i.endAt.position,i.endAt.inclusive):null,s=i.startAt?new Qu(i.startAt.position,i.startAt.inclusive):null;return Gg(i.path,i.collectionGroup,e,i.filters,i.limit,t,s)}}function Vd(i,e,t){return new dc(i.path,i.collectionGroup,i.explicitOrderBy.slice(),i.filters.slice(),e,t,i.startAt,i.endAt)}function pc(i,e){return pf(wr(i),wr(e))&&i.limitType===e.limitType}function Z_(i){return`${ff(wr(i))}|lt:${i.limitType}`}function Io(i){return`Query(target=${(function(t){let s=t.path.canonicalString();return t.collectionGroup!==null&&(s+=" collectionGroup="+t.collectionGroup),t.filters.length>0&&(s+=`, filters: [${t.filters.map((o=>X_(o))).join(", ")}]`),nl(t.limit)||(s+=", limit: "+t.limit),t.orderBy.length>0&&(s+=`, orderBy: [${t.orderBy.map((o=>(function(h){return`${h.field.canonicalString()} (${h.dir})`})(o))).join(", ")}]`),t.startAt&&(s+=", startAt: ",s+=t.startAt.inclusive?"b:":"a:",s+=t.startAt.position.map((o=>bo(o))).join(",")),t.endAt&&(s+=", endAt: ",s+=t.endAt.inclusive?"a:":"b:",s+=t.endAt.position.map((o=>bo(o))).join(",")),`Target(${s})`})(wr(i))}; limitType=${i.limitType})`}function mc(i,e){return e.isFoundDocument()&&(function(s,o){const u=o.key.path;return s.collectionGroup!==null?o.key.hasCollectionId(s.collectionGroup)&&s.path.isPrefixOf(u):ye.isDocumentKey(s.path)?s.path.isEqual(u):s.path.isImmediateParentOf(u)})(i,e)&&(function(s,o){for(const u of Ma(s))if(!u.field.isKeyField()&&o.data.field(u.field)===null)return!1;return!0})(i,e)&&(function(s,o){for(const u of s.filters)if(!u.matches(o))return!1;return!0})(i,e)&&(function(s,o){return!(s.startAt&&!(function(h,m,g){const _=Wg(h,m,g);return h.inclusive?_<=0:_<0})(s.startAt,Ma(s),o)||s.endAt&&!(function(h,m,g){const _=Wg(h,m,g);return h.inclusive?_>=0:_>0})(s.endAt,Ma(s),o))})(i,e)}function XS(i){return i.collectionGroup||(i.path.length%2==1?i.path.lastSegment():i.path.get(i.path.length-2))}function ev(i){return(e,t)=>{let s=!1;for(const o of Ma(i)){const u=JS(o,e,t);if(u!==0)return u;s=s||o.field.isKeyField()}return 0}}function JS(i,e,t){const s=i.field.isKeyField()?ye.comparator(e.key,t.key):(function(u,h,m){const g=h.data.field(u),_=m.data.field(u);return g!==null&&_!==null?Mo(g,_):ge(42886)})(i.field,e,t);switch(i.dir){case"asc":return s;case"desc":return-1*s;default:return ge(19790,{direction:i.dir})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ms{constructor(e,t){this.mapKeyFn=e,this.equalsFn=t,this.inner={},this.innerSize=0}get(e){const t=this.mapKeyFn(e),s=this.inner[t];if(s!==void 0){for(const[o,u]of s)if(this.equalsFn(o,e))return u}}has(e){return this.get(e)!==void 0}set(e,t){const s=this.mapKeyFn(e),o=this.inner[s];if(o===void 0)return this.inner[s]=[[e,t]],void this.innerSize++;for(let u=0;u<o.length;u++)if(this.equalsFn(o[u][0],e))return void(o[u]=[e,t]);o.push([e,t]),this.innerSize++}delete(e){const t=this.mapKeyFn(e),s=this.inner[t];if(s===void 0)return!1;for(let o=0;o<s.length;o++)if(this.equalsFn(s[o][0],e))return s.length===1?delete this.inner[t]:s.splice(o,1),this.innerSize--,!0;return!1}forEach(e){Qi(this.inner,((t,s)=>{for(const[o,u]of s)e(o,u)}))}isEmpty(){return F_(this.inner)}size(){return this.innerSize}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ZS=new ht(ye.comparator);function ti(){return ZS}const tv=new ht(ye.comparator);function Na(...i){let e=tv;for(const t of i)e=e.insert(t.key,t);return e}function nv(i){let e=tv;return i.forEach(((t,s)=>e=e.insert(t,s.overlayedDocument))),e}function Cs(){return ba()}function rv(){return ba()}function ba(){return new Ms((i=>i.toString()),((i,e)=>i.isEqual(e)))}const e1=new ht(ye.comparator),t1=new Ct(ye.comparator);function Le(...i){let e=t1;for(const t of i)e=e.add(t);return e}const n1=new Ct(ke);function r1(){return n1}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function mf(i,e){if(i.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:Gu(e)?"-0":e}}function iv(i){return{integerValue:""+i}}function i1(i,e){return NS(e)?iv(e):mf(i,e)}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gc{constructor(){this._=void 0}}function s1(i,e,t){return i instanceof qa?(function(o,u){const h={fields:{[z_]:{stringValue:j_},[$_]:{timestampValue:{seconds:o.seconds,nanos:o.nanoseconds}}}};return u&&hf(u)&&(u=hc(u)),u&&(h.fields[B_]=u),{mapValue:h}})(t,e):i instanceof Ga?ov(i,e):i instanceof Ka?av(i,e):(function(o,u){const h=sv(o,u),m=Qg(h)+Qg(o.Ee);return Dd(h)&&Dd(o.Ee)?iv(m):mf(o.serializer,m)})(i,e)}function o1(i,e,t){return i instanceof Ga?ov(i,e):i instanceof Ka?av(i,e):t}function sv(i,e){return i instanceof Xu?(function(s){return Dd(s)||(function(u){return!!u&&"doubleValue"in u})(s)})(e)?e:{integerValue:0}:null}class qa extends gc{}class Ga extends gc{constructor(e){super(),this.elements=e}}function ov(i,e){const t=lv(e);for(const s of i.elements)t.some((o=>Rr(o,s)))||t.push(s);return{arrayValue:{values:t}}}class Ka extends gc{constructor(e){super(),this.elements=e}}function av(i,e){let t=lv(e);for(const s of i.elements)t=t.filter((o=>!Rr(o,s)));return{arrayValue:{values:t}}}class Xu extends gc{constructor(e,t){super(),this.serializer=e,this.Ee=t}}function Qg(i){return gt(i.integerValue||i.doubleValue)}function lv(i){return df(i)&&i.arrayValue.values?i.arrayValue.values.slice():[]}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class a1{constructor(e,t){this.field=e,this.transform=t}}function l1(i,e){return i.field.isEqual(e.field)&&(function(s,o){return s instanceof Ga&&o instanceof Ga||s instanceof Ka&&o instanceof Ka?Lo(s.elements,o.elements,Rr):s instanceof Xu&&o instanceof Xu?Rr(s.Ee,o.Ee):s instanceof qa&&o instanceof qa})(i.transform,e.transform)}class u1{constructor(e,t){this.version=e,this.transformResults=t}}class nn{constructor(e,t){this.updateTime=e,this.exists=t}static none(){return new nn}static exists(e){return new nn(void 0,e)}static updateTime(e){return new nn(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function Lu(i,e){return i.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(i.updateTime):i.exists===void 0||i.exists===e.isFoundDocument()}class yc{}function uv(i,e){if(!i.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return i.isNoDocument()?new _c(i.key,nn.none()):new rl(i.key,i.data,nn.none());{const t=i.data,s=tn.empty();let o=new Ct(Ut.comparator);for(let u of e.fields)if(!o.has(u)){let h=t.field(u);h===null&&u.length>1&&(u=u.popLast(),h=t.field(u)),h===null?s.delete(u):s.set(u,h),o=o.add(u)}return new Yi(i.key,s,new Sn(o.toArray()),nn.none())}}function c1(i,e,t){i instanceof rl?(function(o,u,h){const m=o.value.clone(),g=Xg(o.fieldTransforms,u,h.transformResults);m.setAll(g),u.convertToFoundDocument(h.version,m).setHasCommittedMutations()})(i,e,t):i instanceof Yi?(function(o,u,h){if(!Lu(o.precondition,u))return void u.convertToUnknownDocument(h.version);const m=Xg(o.fieldTransforms,u,h.transformResults),g=u.data;g.setAll(cv(o)),g.setAll(m),u.convertToFoundDocument(h.version,g).setHasCommittedMutations()})(i,e,t):(function(o,u,h){u.convertToNoDocument(h.version).setHasCommittedMutations()})(0,e,t)}function Fa(i,e,t,s){return i instanceof rl?(function(u,h,m,g){if(!Lu(u.precondition,h))return m;const _=u.value.clone(),w=Jg(u.fieldTransforms,g,h);return _.setAll(w),h.convertToFoundDocument(h.version,_).setHasLocalMutations(),null})(i,e,t,s):i instanceof Yi?(function(u,h,m,g){if(!Lu(u.precondition,h))return m;const _=Jg(u.fieldTransforms,g,h),w=h.data;return w.setAll(cv(u)),w.setAll(_),h.convertToFoundDocument(h.version,w).setHasLocalMutations(),m===null?null:m.unionWith(u.fieldMask.fields).unionWith(u.fieldTransforms.map((I=>I.field)))})(i,e,t,s):(function(u,h,m){return Lu(u.precondition,h)?(h.convertToNoDocument(h.version).setHasLocalMutations(),null):m})(i,e,t)}function h1(i,e){let t=null;for(const s of i.fieldTransforms){const o=e.data.field(s.field),u=sv(s.transform,o||null);u!=null&&(t===null&&(t=tn.empty()),t.set(s.field,u))}return t||null}function Yg(i,e){return i.type===e.type&&!!i.key.isEqual(e.key)&&!!i.precondition.isEqual(e.precondition)&&!!(function(s,o){return s===void 0&&o===void 0||!(!s||!o)&&Lo(s,o,((u,h)=>l1(u,h)))})(i.fieldTransforms,e.fieldTransforms)&&(i.type===0?i.value.isEqual(e.value):i.type!==1||i.data.isEqual(e.data)&&i.fieldMask.isEqual(e.fieldMask))}class rl extends yc{constructor(e,t,s,o=[]){super(),this.key=e,this.value=t,this.precondition=s,this.fieldTransforms=o,this.type=0}getFieldMask(){return null}}class Yi extends yc{constructor(e,t,s,o,u=[]){super(),this.key=e,this.data=t,this.fieldMask=s,this.precondition=o,this.fieldTransforms=u,this.type=1}getFieldMask(){return this.fieldMask}}function cv(i){const e=new Map;return i.fieldMask.fields.forEach((t=>{if(!t.isEmpty()){const s=i.data.field(t);e.set(t,s)}})),e}function Xg(i,e,t){const s=new Map;Be(i.length===t.length,32656,{Ae:t.length,Re:i.length});for(let o=0;o<t.length;o++){const u=i[o],h=u.transform,m=e.data.field(u.field);s.set(u.field,o1(h,m,t[o]))}return s}function Jg(i,e,t){const s=new Map;for(const o of i){const u=o.transform,h=t.data.field(o.field);s.set(o.field,s1(u,h,e))}return s}class _c extends yc{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class hv extends yc{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class d1{constructor(e,t,s,o){this.batchId=e,this.localWriteTime=t,this.baseMutations=s,this.mutations=o}applyToRemoteDocument(e,t){const s=t.mutationResults;for(let o=0;o<this.mutations.length;o++){const u=this.mutations[o];u.key.isEqual(e.key)&&c1(u,e,s[o])}}applyToLocalView(e,t){for(const s of this.baseMutations)s.key.isEqual(e.key)&&(t=Fa(s,e,t,this.localWriteTime));for(const s of this.mutations)s.key.isEqual(e.key)&&(t=Fa(s,e,t,this.localWriteTime));return t}applyToLocalDocumentSet(e,t){const s=rv();return this.mutations.forEach((o=>{const u=e.get(o.key),h=u.overlayedDocument;let m=this.applyToLocalView(h,u.mutatedFields);m=t.has(o.key)?null:m;const g=uv(h,m);g!==null&&s.set(o.key,g),h.isValidDocument()||h.convertToNoDocument(we.min())})),s}keys(){return this.mutations.reduce(((e,t)=>e.add(t.key)),Le())}isEqual(e){return this.batchId===e.batchId&&Lo(this.mutations,e.mutations,((t,s)=>Yg(t,s)))&&Lo(this.baseMutations,e.baseMutations,((t,s)=>Yg(t,s)))}}class gf{constructor(e,t,s,o){this.batch=e,this.commitVersion=t,this.mutationResults=s,this.docVersions=o}static from(e,t,s){Be(e.mutations.length===s.length,58842,{Ve:e.mutations.length,me:s.length});let o=(function(){return e1})();const u=e.mutations;for(let h=0;h<u.length;h++)o=o.insert(u[h].key,s[h].version);return new gf(e,t,s,o)}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class f1{constructor(e,t){this.largestBatchId=e,this.mutation=t}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
      largestBatchId: ${this.largestBatchId},
      mutation: ${this.mutation.toString()}
    }`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class p1{constructor(e,t){this.count=e,this.unchangedNames=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var vt,ze;function dv(i){switch(i){case W.OK:return ge(64938);case W.CANCELLED:case W.UNKNOWN:case W.DEADLINE_EXCEEDED:case W.RESOURCE_EXHAUSTED:case W.INTERNAL:case W.UNAVAILABLE:case W.UNAUTHENTICATED:return!1;case W.INVALID_ARGUMENT:case W.NOT_FOUND:case W.ALREADY_EXISTS:case W.PERMISSION_DENIED:case W.FAILED_PRECONDITION:case W.ABORTED:case W.OUT_OF_RANGE:case W.UNIMPLEMENTED:case W.DATA_LOSS:return!0;default:return ge(15467,{code:i})}}function fv(i){if(i===void 0)return ei("GRPC error has no .code"),W.UNKNOWN;switch(i){case vt.OK:return W.OK;case vt.CANCELLED:return W.CANCELLED;case vt.UNKNOWN:return W.UNKNOWN;case vt.DEADLINE_EXCEEDED:return W.DEADLINE_EXCEEDED;case vt.RESOURCE_EXHAUSTED:return W.RESOURCE_EXHAUSTED;case vt.INTERNAL:return W.INTERNAL;case vt.UNAVAILABLE:return W.UNAVAILABLE;case vt.UNAUTHENTICATED:return W.UNAUTHENTICATED;case vt.INVALID_ARGUMENT:return W.INVALID_ARGUMENT;case vt.NOT_FOUND:return W.NOT_FOUND;case vt.ALREADY_EXISTS:return W.ALREADY_EXISTS;case vt.PERMISSION_DENIED:return W.PERMISSION_DENIED;case vt.FAILED_PRECONDITION:return W.FAILED_PRECONDITION;case vt.ABORTED:return W.ABORTED;case vt.OUT_OF_RANGE:return W.OUT_OF_RANGE;case vt.UNIMPLEMENTED:return W.UNIMPLEMENTED;case vt.DATA_LOSS:return W.DATA_LOSS;default:return ge(39323,{code:i})}}(ze=vt||(vt={}))[ze.OK=0]="OK",ze[ze.CANCELLED=1]="CANCELLED",ze[ze.UNKNOWN=2]="UNKNOWN",ze[ze.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",ze[ze.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",ze[ze.NOT_FOUND=5]="NOT_FOUND",ze[ze.ALREADY_EXISTS=6]="ALREADY_EXISTS",ze[ze.PERMISSION_DENIED=7]="PERMISSION_DENIED",ze[ze.UNAUTHENTICATED=16]="UNAUTHENTICATED",ze[ze.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",ze[ze.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",ze[ze.ABORTED=10]="ABORTED",ze[ze.OUT_OF_RANGE=11]="OUT_OF_RANGE",ze[ze.UNIMPLEMENTED=12]="UNIMPLEMENTED",ze[ze.INTERNAL=13]="INTERNAL",ze[ze.UNAVAILABLE=14]="UNAVAILABLE",ze[ze.DATA_LOSS=15]="DATA_LOSS";/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const m1=new ji([4294967295,4294967295],0);function Zg(i){const e=L_().encode(i),t=new C_;return t.update(e),new Uint8Array(t.digest())}function ey(i){const e=new DataView(i.buffer),t=e.getUint32(0,!0),s=e.getUint32(4,!0),o=e.getUint32(8,!0),u=e.getUint32(12,!0);return[new ji([t,s],0),new ji([o,u],0)]}class yf{constructor(e,t,s){if(this.bitmap=e,this.padding=t,this.hashCount=s,t<0||t>=8)throw new Da(`Invalid padding: ${t}`);if(s<0)throw new Da(`Invalid hash count: ${s}`);if(e.length>0&&this.hashCount===0)throw new Da(`Invalid hash count: ${s}`);if(e.length===0&&t!==0)throw new Da(`Invalid padding when bitmap length is 0: ${t}`);this.fe=8*e.length-t,this.ge=ji.fromNumber(this.fe)}pe(e,t,s){let o=e.add(t.multiply(ji.fromNumber(s)));return o.compare(m1)===1&&(o=new ji([o.getBits(0),o.getBits(1)],0)),o.modulo(this.ge).toNumber()}ye(e){return!!(this.bitmap[Math.floor(e/8)]&1<<e%8)}mightContain(e){if(this.fe===0)return!1;const t=Zg(e),[s,o]=ey(t);for(let u=0;u<this.hashCount;u++){const h=this.pe(s,o,u);if(!this.ye(h))return!1}return!0}static create(e,t,s){const o=e%8==0?0:8-e%8,u=new Uint8Array(Math.ceil(e/8)),h=new yf(u,o,t);return s.forEach((m=>h.insert(m))),h}insert(e){if(this.fe===0)return;const t=Zg(e),[s,o]=ey(t);for(let u=0;u<this.hashCount;u++){const h=this.pe(s,o,u);this.we(h)}}we(e){const t=Math.floor(e/8),s=e%8;this.bitmap[t]|=1<<s}}class Da extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class vc{constructor(e,t,s,o,u){this.snapshotVersion=e,this.targetChanges=t,this.targetMismatches=s,this.documentUpdates=o,this.resolvedLimboDocuments=u}static createSynthesizedRemoteEventForCurrentChange(e,t,s){const o=new Map;return o.set(e,il.createSynthesizedTargetChangeForCurrentChange(e,t,s)),new vc(we.min(),o,new ht(ke),ti(),Le())}}class il{constructor(e,t,s,o,u){this.resumeToken=e,this.current=t,this.addedDocuments=s,this.modifiedDocuments=o,this.removedDocuments=u}static createSynthesizedTargetChangeForCurrentChange(e,t,s){return new il(s,t,Le(),Le(),Le())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Mu{constructor(e,t,s,o){this.Se=e,this.removedTargetIds=t,this.key=s,this.be=o}}class pv{constructor(e,t){this.targetId=e,this.De=t}}class mv{constructor(e,t,s=zt.EMPTY_BYTE_STRING,o=null){this.state=e,this.targetIds=t,this.resumeToken=s,this.cause=o}}class ty{constructor(){this.ve=0,this.Ce=ny(),this.Fe=zt.EMPTY_BYTE_STRING,this.Me=!1,this.xe=!0}get current(){return this.Me}get resumeToken(){return this.Fe}get Oe(){return this.ve!==0}get Ne(){return this.xe}Be(e){e.approximateByteSize()>0&&(this.xe=!0,this.Fe=e)}Le(){let e=Le(),t=Le(),s=Le();return this.Ce.forEach(((o,u)=>{switch(u){case 0:e=e.add(o);break;case 2:t=t.add(o);break;case 1:s=s.add(o);break;default:ge(38017,{changeType:u})}})),new il(this.Fe,this.Me,e,t,s)}ke(){this.xe=!1,this.Ce=ny()}qe(e,t){this.xe=!0,this.Ce=this.Ce.insert(e,t)}Qe(e){this.xe=!0,this.Ce=this.Ce.remove(e)}$e(){this.ve+=1}Ue(){this.ve-=1,Be(this.ve>=0,3241,{ve:this.ve})}Ke(){this.xe=!0,this.Me=!0}}class g1{constructor(e){this.We=e,this.Ge=new Map,this.ze=ti(),this.je=Ru(),this.Je=Ru(),this.He=new ht(ke)}Ye(e){for(const t of e.Se)e.be&&e.be.isFoundDocument()?this.Ze(t,e.be):this.Xe(t,e.key,e.be);for(const t of e.removedTargetIds)this.Xe(t,e.key,e.be)}et(e){this.forEachTarget(e,(t=>{const s=this.tt(t);switch(e.state){case 0:this.nt(t)&&s.Be(e.resumeToken);break;case 1:s.Ue(),s.Oe||s.ke(),s.Be(e.resumeToken);break;case 2:s.Ue(),s.Oe||this.removeTarget(t);break;case 3:this.nt(t)&&(s.Ke(),s.Be(e.resumeToken));break;case 4:this.nt(t)&&(this.rt(t),s.Be(e.resumeToken));break;default:ge(56790,{state:e.state})}}))}forEachTarget(e,t){e.targetIds.length>0?e.targetIds.forEach(t):this.Ge.forEach(((s,o)=>{this.nt(o)&&t(o)}))}it(e){const t=e.targetId,s=e.De.count,o=this.st(t);if(o){const u=o.target;if(xd(u))if(s===0){const h=new ye(u.path);this.Xe(t,h,xt.newNoDocument(h,we.min()))}else Be(s===1,20013,{expectedCount:s});else{const h=this.ot(t);if(h!==s){const m=this._t(e),g=m?this.ut(m,e,h):1;if(g!==0){this.rt(t);const _=g===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.He=this.He.insert(t,_)}}}}}_t(e){const t=e.De.unchangedNames;if(!t||!t.bits)return null;const{bits:{bitmap:s="",padding:o=0},hashCount:u=0}=t;let h,m;try{h=Wi(s).toUint8Array()}catch(g){if(g instanceof U_)return Bi("Decoding the base64 bloom filter in existence filter failed ("+g.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw g}try{m=new yf(h,o,u)}catch(g){return Bi(g instanceof Da?"BloomFilter error: ":"Applying bloom filter failed: ",g),null}return m.fe===0?null:m}ut(e,t,s){return t.De.count===s-this.ht(e,t.targetId)?0:2}ht(e,t){const s=this.We.getRemoteKeysForTarget(t);let o=0;return s.forEach((u=>{const h=this.We.lt(),m=`projects/${h.projectId}/databases/${h.database}/documents/${u.path.canonicalString()}`;e.mightContain(m)||(this.Xe(t,u,null),o++)})),o}Pt(e){const t=new Map;this.Ge.forEach(((u,h)=>{const m=this.st(h);if(m){if(u.current&&xd(m.target)){const g=new ye(m.target.path);this.Tt(g).has(h)||this.It(h,g)||this.Xe(h,g,xt.newNoDocument(g,e))}u.Ne&&(t.set(h,u.Le()),u.ke())}}));let s=Le();this.Je.forEach(((u,h)=>{let m=!0;h.forEachWhile((g=>{const _=this.st(g);return!_||_.purpose==="TargetPurposeLimboResolution"||(m=!1,!1)})),m&&(s=s.add(u))})),this.ze.forEach(((u,h)=>h.setReadTime(e)));const o=new vc(e,t,this.He,this.ze,s);return this.ze=ti(),this.je=Ru(),this.Je=Ru(),this.He=new ht(ke),o}Ze(e,t){if(!this.nt(e))return;const s=this.It(e,t.key)?2:0;this.tt(e).qe(t.key,s),this.ze=this.ze.insert(t.key,t),this.je=this.je.insert(t.key,this.Tt(t.key).add(e)),this.Je=this.Je.insert(t.key,this.dt(t.key).add(e))}Xe(e,t,s){if(!this.nt(e))return;const o=this.tt(e);this.It(e,t)?o.qe(t,1):o.Qe(t),this.Je=this.Je.insert(t,this.dt(t).delete(e)),this.Je=this.Je.insert(t,this.dt(t).add(e)),s&&(this.ze=this.ze.insert(t,s))}removeTarget(e){this.Ge.delete(e)}ot(e){const t=this.tt(e).Le();return this.We.getRemoteKeysForTarget(e).size+t.addedDocuments.size-t.removedDocuments.size}$e(e){this.tt(e).$e()}tt(e){let t=this.Ge.get(e);return t||(t=new ty,this.Ge.set(e,t)),t}dt(e){let t=this.Je.get(e);return t||(t=new Ct(ke),this.Je=this.Je.insert(e,t)),t}Tt(e){let t=this.je.get(e);return t||(t=new Ct(ke),this.je=this.je.insert(e,t)),t}nt(e){const t=this.st(e)!==null;return t||ie("WatchChangeAggregator","Detected inactive target",e),t}st(e){const t=this.Ge.get(e);return t&&t.Oe?null:this.We.Et(e)}rt(e){this.Ge.set(e,new ty),this.We.getRemoteKeysForTarget(e).forEach((t=>{this.Xe(e,t,null)}))}It(e,t){return this.We.getRemoteKeysForTarget(e).has(t)}}function Ru(){return new ht(ye.comparator)}function ny(){return new ht(ye.comparator)}const y1={asc:"ASCENDING",desc:"DESCENDING"},_1={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},v1={and:"AND",or:"OR"};class E1{constructor(e,t){this.databaseId=e,this.useProto3Json=t}}function Ld(i,e){return i.useProto3Json||nl(e)?e:{value:e}}function Ju(i,e){return i.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function gv(i,e){return i.useProto3Json?e.toBase64():e.toUint8Array()}function w1(i,e){return Ju(i,e.toTimestamp())}function An(i){return Be(!!i,49232),we.fromTimestamp((function(t){const s=Hi(t);return new rt(s.seconds,s.nanos)})(i))}function _f(i,e){return Md(i,e).canonicalString()}function Md(i,e){const t=(function(o){return new nt(["projects",o.projectId,"databases",o.database])})(i).child("documents");return e===void 0?t:t.child(e)}function yv(i){const e=nt.fromString(i);return Be(Iv(e),10190,{key:e.toString()}),e}function Zu(i,e){return _f(i.databaseId,e.path)}function Ua(i,e){const t=yv(e);if(t.get(1)!==i.databaseId.projectId)throw new le(W.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+t.get(1)+" vs "+i.databaseId.projectId);if(t.get(3)!==i.databaseId.database)throw new le(W.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+t.get(3)+" vs "+i.databaseId.database);return new ye(vv(t))}function _v(i,e){return _f(i.databaseId,e)}function T1(i){const e=yv(i);return e.length===4?nt.emptyPath():vv(e)}function bd(i){return new nt(["projects",i.databaseId.projectId,"databases",i.databaseId.database]).canonicalString()}function vv(i){return Be(i.length>4&&i.get(4)==="documents",29091,{key:i.toString()}),i.popFirst(5)}function ry(i,e,t){return{name:Zu(i,e),fields:t.value.mapValue.fields}}function I1(i,e){return"found"in e?(function(s,o){Be(!!o.found,43571),o.found.name,o.found.updateTime;const u=Ua(s,o.found.name),h=An(o.found.updateTime),m=o.found.createTime?An(o.found.createTime):we.min(),g=new tn({mapValue:{fields:o.found.fields}});return xt.newFoundDocument(u,h,m,g)})(i,e):"missing"in e?(function(s,o){Be(!!o.missing,3894),Be(!!o.readTime,22933);const u=Ua(s,o.missing),h=An(o.readTime);return xt.newNoDocument(u,h)})(i,e):ge(7234,{result:e})}function S1(i,e){let t;if("targetChange"in e){e.targetChange;const s=(function(_){return _==="NO_CHANGE"?0:_==="ADD"?1:_==="REMOVE"?2:_==="CURRENT"?3:_==="RESET"?4:ge(39313,{state:_})})(e.targetChange.targetChangeType||"NO_CHANGE"),o=e.targetChange.targetIds||[],u=(function(_,w){return _.useProto3Json?(Be(w===void 0||typeof w=="string",58123),zt.fromBase64String(w||"")):(Be(w===void 0||w instanceof Buffer||w instanceof Uint8Array,16193),zt.fromUint8Array(w||new Uint8Array))})(i,e.targetChange.resumeToken),h=e.targetChange.cause,m=h&&(function(_){const w=_.code===void 0?W.UNKNOWN:fv(_.code);return new le(w,_.message||"")})(h);t=new mv(s,o,u,m||null)}else if("documentChange"in e){e.documentChange;const s=e.documentChange;s.document,s.document.name,s.document.updateTime;const o=Ua(i,s.document.name),u=An(s.document.updateTime),h=s.document.createTime?An(s.document.createTime):we.min(),m=new tn({mapValue:{fields:s.document.fields}}),g=xt.newFoundDocument(o,u,h,m),_=s.targetIds||[],w=s.removedTargetIds||[];t=new Mu(_,w,g.key,g)}else if("documentDelete"in e){e.documentDelete;const s=e.documentDelete;s.document;const o=Ua(i,s.document),u=s.readTime?An(s.readTime):we.min(),h=xt.newNoDocument(o,u),m=s.removedTargetIds||[];t=new Mu([],m,h.key,h)}else if("documentRemove"in e){e.documentRemove;const s=e.documentRemove;s.document;const o=Ua(i,s.document),u=s.removedTargetIds||[];t=new Mu([],u,o,null)}else{if(!("filter"in e))return ge(11601,{At:e});{e.filter;const s=e.filter;s.targetId;const{count:o=0,unchangedNames:u}=s,h=new p1(o,u),m=s.targetId;t=new pv(m,h)}}return t}function Ev(i,e){let t;if(e instanceof rl)t={update:ry(i,e.key,e.value)};else if(e instanceof _c)t={delete:Zu(i,e.key)};else if(e instanceof Yi)t={update:ry(i,e.key,e.data),updateMask:x1(e.fieldMask)};else{if(!(e instanceof hv))return ge(16599,{Rt:e.type});t={verify:Zu(i,e.key)}}return e.fieldTransforms.length>0&&(t.updateTransforms=e.fieldTransforms.map((s=>(function(u,h){const m=h.transform;if(m instanceof qa)return{fieldPath:h.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(m instanceof Ga)return{fieldPath:h.field.canonicalString(),appendMissingElements:{values:m.elements}};if(m instanceof Ka)return{fieldPath:h.field.canonicalString(),removeAllFromArray:{values:m.elements}};if(m instanceof Xu)return{fieldPath:h.field.canonicalString(),increment:m.Ee};throw ge(20930,{transform:h.transform})})(0,s)))),e.precondition.isNone||(t.currentDocument=(function(o,u){return u.updateTime!==void 0?{updateTime:w1(o,u.updateTime)}:u.exists!==void 0?{exists:u.exists}:ge(27497)})(i,e.precondition)),t}function A1(i,e){return i&&i.length>0?(Be(e!==void 0,14353),i.map((t=>(function(o,u){let h=o.updateTime?An(o.updateTime):An(u);return h.isEqual(we.min())&&(h=An(u)),new u1(h,o.transformResults||[])})(t,e)))):[]}function R1(i,e){return{documents:[_v(i,e.path)]}}function C1(i,e){const t={structuredQuery:{}},s=e.path;let o;e.collectionGroup!==null?(o=s,t.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(o=s.popLast(),t.structuredQuery.from=[{collectionId:s.lastSegment()}]),t.parent=_v(i,o);const u=(function(_){if(_.length!==0)return Tv(Cr.create(_,"and"))})(e.filters);u&&(t.structuredQuery.where=u);const h=(function(_){if(_.length!==0)return _.map((w=>(function(R){return{field:So(R.field),direction:N1(R.dir)}})(w)))})(e.orderBy);h&&(t.structuredQuery.orderBy=h);const m=Ld(i,e.limit);return m!==null&&(t.structuredQuery.limit=m),e.startAt&&(t.structuredQuery.startAt=(function(_){return{before:_.inclusive,values:_.position}})(e.startAt)),e.endAt&&(t.structuredQuery.endAt=(function(_){return{before:!_.inclusive,values:_.position}})(e.endAt)),{Vt:t,parent:o}}function P1(i){let e=T1(i.parent);const t=i.structuredQuery,s=t.from?t.from.length:0;let o=null;if(s>0){Be(s===1,65062);const w=t.from[0];w.allDescendants?o=w.collectionId:e=e.child(w.collectionId)}let u=[];t.where&&(u=(function(I){const R=wv(I);return R instanceof Cr&&Q_(R)?R.getFilters():[R]})(t.where));let h=[];t.orderBy&&(h=(function(I){return I.map((R=>(function(G){return new Yu(Ao(G.field),(function(U){switch(U){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}})(G.direction))})(R)))})(t.orderBy));let m=null;t.limit&&(m=(function(I){let R;return R=typeof I=="object"?I.value:I,nl(R)?null:R})(t.limit));let g=null;t.startAt&&(g=(function(I){const R=!!I.before,z=I.values||[];return new Qu(z,R)})(t.startAt));let _=null;return t.endAt&&(_=(function(I){const R=!I.before,z=I.values||[];return new Qu(z,R)})(t.endAt)),KS(e,o,h,u,m,"F",g,_)}function k1(i,e){const t=(function(o){switch(o){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return ge(28987,{purpose:o})}})(e.purpose);return t==null?null:{"goog-listen-tags":t}}function wv(i){return i.unaryFilter!==void 0?(function(t){switch(t.unaryFilter.op){case"IS_NAN":const s=Ao(t.unaryFilter.field);return Rt.create(s,"==",{doubleValue:NaN});case"IS_NULL":const o=Ao(t.unaryFilter.field);return Rt.create(o,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const u=Ao(t.unaryFilter.field);return Rt.create(u,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const h=Ao(t.unaryFilter.field);return Rt.create(h,"!=",{nullValue:"NULL_VALUE"});case"OPERATOR_UNSPECIFIED":return ge(61313);default:return ge(60726)}})(i):i.fieldFilter!==void 0?(function(t){return Rt.create(Ao(t.fieldFilter.field),(function(o){switch(o){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";case"OPERATOR_UNSPECIFIED":return ge(58110);default:return ge(50506)}})(t.fieldFilter.op),t.fieldFilter.value)})(i):i.compositeFilter!==void 0?(function(t){return Cr.create(t.compositeFilter.filters.map((s=>wv(s))),(function(o){switch(o){case"AND":return"and";case"OR":return"or";default:return ge(1026)}})(t.compositeFilter.op))})(i):ge(30097,{filter:i})}function N1(i){return y1[i]}function D1(i){return _1[i]}function O1(i){return v1[i]}function So(i){return{fieldPath:i.canonicalString()}}function Ao(i){return Ut.fromServerFormat(i.fieldPath)}function Tv(i){return i instanceof Rt?(function(t){if(t.op==="=="){if(Hg(t.value))return{unaryFilter:{field:So(t.field),op:"IS_NAN"}};if($g(t.value))return{unaryFilter:{field:So(t.field),op:"IS_NULL"}}}else if(t.op==="!="){if(Hg(t.value))return{unaryFilter:{field:So(t.field),op:"IS_NOT_NAN"}};if($g(t.value))return{unaryFilter:{field:So(t.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:So(t.field),op:D1(t.op),value:t.value}}})(i):i instanceof Cr?(function(t){const s=t.getFilters().map((o=>Tv(o)));return s.length===1?s[0]:{compositeFilter:{op:O1(t.op),filters:s}}})(i):ge(54877,{filter:i})}function x1(i){const e=[];return i.fields.forEach((t=>e.push(t.canonicalString()))),{fieldPaths:e}}function Iv(i){return i.length>=4&&i.get(0)==="projects"&&i.get(2)==="databases"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Mi{constructor(e,t,s,o,u=we.min(),h=we.min(),m=zt.EMPTY_BYTE_STRING,g=null){this.target=e,this.targetId=t,this.purpose=s,this.sequenceNumber=o,this.snapshotVersion=u,this.lastLimboFreeSnapshotVersion=h,this.resumeToken=m,this.expectedCount=g}withSequenceNumber(e){return new Mi(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,t){return new Mi(this.target,this.targetId,this.purpose,this.sequenceNumber,t,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new Mi(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new Mi(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class V1{constructor(e){this.gt=e}}function L1(i){const e=P1({parent:i.parent,structuredQuery:i.structuredQuery});return i.limitType==="LAST"?Vd(e,e.limit,"L"):e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class M1{constructor(){this.Dn=new b1}addToCollectionParentIndex(e,t){return this.Dn.add(t),$.resolve()}getCollectionParents(e,t){return $.resolve(this.Dn.getEntries(t))}addFieldIndex(e,t){return $.resolve()}deleteFieldIndex(e,t){return $.resolve()}deleteAllFieldIndexes(e){return $.resolve()}createTargetIndexes(e,t){return $.resolve()}getDocumentsMatchingTarget(e,t){return $.resolve(null)}getIndexType(e,t){return $.resolve(0)}getFieldIndexes(e,t){return $.resolve([])}getNextCollectionGroupToUpdate(e){return $.resolve(null)}getMinOffset(e,t){return $.resolve($i.min())}getMinOffsetFromCollectionGroup(e,t){return $.resolve($i.min())}updateCollectionGroup(e,t,s){return $.resolve()}updateIndexEntries(e,t){return $.resolve()}}class b1{constructor(){this.index={}}add(e){const t=e.lastSegment(),s=e.popLast(),o=this.index[t]||new Ct(nt.comparator),u=!o.has(s);return this.index[t]=o.add(s),u}has(e){const t=e.lastSegment(),s=e.popLast(),o=this.index[t];return o&&o.has(s)}getEntries(e){return(this.index[e]||new Ct(nt.comparator)).toArray()}}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const iy={didRun:!1,sequenceNumbersCollected:0,targetsRemoved:0,documentsRemoved:0},Sv=41943040;class fn{static withCacheSize(e){return new fn(e,fn.DEFAULT_COLLECTION_PERCENTILE,fn.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT)}constructor(e,t,s){this.cacheSizeCollectionThreshold=e,this.percentileToCollect=t,this.maximumSequenceNumbersToCollect=s}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */fn.DEFAULT_COLLECTION_PERCENTILE=10,fn.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT=1e3,fn.DEFAULT=new fn(Sv,fn.DEFAULT_COLLECTION_PERCENTILE,fn.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT),fn.DISABLED=new fn(-1,0,0);/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Fo{constructor(e){this._r=e}next(){return this._r+=2,this._r}static ar(){return new Fo(0)}static ur(){return new Fo(-1)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sy="LruGarbageCollector",F1=1048576;function oy([i,e],[t,s]){const o=ke(i,t);return o===0?ke(e,s):o}class U1{constructor(e){this.Tr=e,this.buffer=new Ct(oy),this.Ir=0}dr(){return++this.Ir}Er(e){const t=[e,this.dr()];if(this.buffer.size<this.Tr)this.buffer=this.buffer.add(t);else{const s=this.buffer.last();oy(t,s)<0&&(this.buffer=this.buffer.delete(s).add(t))}}get maxValue(){return this.buffer.last()[0]}}class j1{constructor(e,t,s){this.garbageCollector=e,this.asyncQueue=t,this.localStore=s,this.Ar=null}start(){this.garbageCollector.params.cacheSizeCollectionThreshold!==-1&&this.Rr(6e4)}stop(){this.Ar&&(this.Ar.cancel(),this.Ar=null)}get started(){return this.Ar!==null}Rr(e){ie(sy,`Garbage collection scheduled in ${e}ms`),this.Ar=this.asyncQueue.enqueueAfterDelay("lru_garbage_collection",e,(async()=>{this.Ar=null;try{await this.localStore.collectGarbage(this.garbageCollector)}catch(t){Wo(t)?ie(sy,"Ignoring IndexedDB error during garbage collection: ",t):await Ho(t)}await this.Rr(3e5)}))}}class z1{constructor(e,t){this.Vr=e,this.params=t}calculateTargetCount(e,t){return this.Vr.mr(e).next((s=>Math.floor(t/100*s)))}nthSequenceNumber(e,t){if(t===0)return $.resolve(cc.ue);const s=new U1(t);return this.Vr.forEachTarget(e,(o=>s.Er(o.sequenceNumber))).next((()=>this.Vr.gr(e,(o=>s.Er(o))))).next((()=>s.maxValue))}removeTargets(e,t,s){return this.Vr.removeTargets(e,t,s)}removeOrphanedDocuments(e,t){return this.Vr.removeOrphanedDocuments(e,t)}collect(e,t){return this.params.cacheSizeCollectionThreshold===-1?(ie("LruGarbageCollector","Garbage collection skipped; disabled"),$.resolve(iy)):this.getCacheSize(e).next((s=>s<this.params.cacheSizeCollectionThreshold?(ie("LruGarbageCollector",`Garbage collection skipped; Cache size ${s} is lower than threshold ${this.params.cacheSizeCollectionThreshold}`),iy):this.pr(e,t)))}getCacheSize(e){return this.Vr.getCacheSize(e)}pr(e,t){let s,o,u,h,m,g,_;const w=Date.now();return this.calculateTargetCount(e,this.params.percentileToCollect).next((I=>(I>this.params.maximumSequenceNumbersToCollect?(ie("LruGarbageCollector",`Capping sequence numbers to collect down to the maximum of ${this.params.maximumSequenceNumbersToCollect} from ${I}`),o=this.params.maximumSequenceNumbersToCollect):o=I,h=Date.now(),this.nthSequenceNumber(e,o)))).next((I=>(s=I,m=Date.now(),this.removeTargets(e,s,t)))).next((I=>(u=I,g=Date.now(),this.removeOrphanedDocuments(e,s)))).next((I=>(_=Date.now(),To()<=Ve.DEBUG&&ie("LruGarbageCollector",`LRU Garbage Collection
	Counted targets in ${h-w}ms
	Determined least recently used ${o} in `+(m-h)+`ms
	Removed ${u} targets in `+(g-m)+`ms
	Removed ${I} documents in `+(_-g)+`ms
Total Duration: ${_-w}ms`),$.resolve({didRun:!0,sequenceNumbersCollected:o,targetsRemoved:u,documentsRemoved:I}))))}}function B1(i,e){return new z1(i,e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $1{constructor(){this.changes=new Ms((e=>e.toString()),((e,t)=>e.isEqual(t))),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,t){this.assertNotApplied(),this.changes.set(e,xt.newInvalidDocument(e).setReadTime(t))}getEntry(e,t){this.assertNotApplied();const s=this.changes.get(t);return s!==void 0?$.resolve(s):this.getFromCache(e,t)}getEntries(e,t){return this.getAllFromCache(e,t)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class H1{constructor(e,t){this.overlayedDocument=e,this.mutatedFields=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class W1{constructor(e,t,s,o){this.remoteDocumentCache=e,this.mutationQueue=t,this.documentOverlayCache=s,this.indexManager=o}getDocument(e,t){let s=null;return this.documentOverlayCache.getOverlay(e,t).next((o=>(s=o,this.remoteDocumentCache.getEntry(e,t)))).next((o=>(s!==null&&Fa(s.mutation,o,Sn.empty(),rt.now()),o)))}getDocuments(e,t){return this.remoteDocumentCache.getEntries(e,t).next((s=>this.getLocalViewOfDocuments(e,s,Le()).next((()=>s))))}getLocalViewOfDocuments(e,t,s=Le()){const o=Cs();return this.populateOverlays(e,o,t).next((()=>this.computeViews(e,t,o,s).next((u=>{let h=Na();return u.forEach(((m,g)=>{h=h.insert(m,g.overlayedDocument)})),h}))))}getOverlayedDocuments(e,t){const s=Cs();return this.populateOverlays(e,s,t).next((()=>this.computeViews(e,t,s,Le())))}populateOverlays(e,t,s){const o=[];return s.forEach((u=>{t.has(u)||o.push(u)})),this.documentOverlayCache.getOverlays(e,o).next((u=>{u.forEach(((h,m)=>{t.set(h,m)}))}))}computeViews(e,t,s,o){let u=ti();const h=ba(),m=(function(){return ba()})();return t.forEach(((g,_)=>{const w=s.get(_.key);o.has(_.key)&&(w===void 0||w.mutation instanceof Yi)?u=u.insert(_.key,_):w!==void 0?(h.set(_.key,w.mutation.getFieldMask()),Fa(w.mutation,_,w.mutation.getFieldMask(),rt.now())):h.set(_.key,Sn.empty())})),this.recalculateAndSaveOverlays(e,u).next((g=>(g.forEach(((_,w)=>h.set(_,w))),t.forEach(((_,w)=>{var I;return m.set(_,new H1(w,(I=h.get(_))!==null&&I!==void 0?I:null))})),m)))}recalculateAndSaveOverlays(e,t){const s=ba();let o=new ht(((h,m)=>h-m)),u=Le();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,t).next((h=>{for(const m of h)m.keys().forEach((g=>{const _=t.get(g);if(_===null)return;let w=s.get(g)||Sn.empty();w=m.applyToLocalView(_,w),s.set(g,w);const I=(o.get(m.batchId)||Le()).add(g);o=o.insert(m.batchId,I)}))})).next((()=>{const h=[],m=o.getReverseIterator();for(;m.hasNext();){const g=m.getNext(),_=g.key,w=g.value,I=rv();w.forEach((R=>{if(!u.has(R)){const z=uv(t.get(R),s.get(R));z!==null&&I.set(R,z),u=u.add(R)}})),h.push(this.documentOverlayCache.saveOverlays(e,_,I))}return $.waitFor(h)})).next((()=>s))}recalculateAndSaveOverlaysForDocumentKeys(e,t){return this.remoteDocumentCache.getEntries(e,t).next((s=>this.recalculateAndSaveOverlays(e,s)))}getDocumentsMatchingQuery(e,t,s,o){return(function(h){return ye.isDocumentKey(h.path)&&h.collectionGroup===null&&h.filters.length===0})(t)?this.getDocumentsMatchingDocumentQuery(e,t.path):QS(t)?this.getDocumentsMatchingCollectionGroupQuery(e,t,s,o):this.getDocumentsMatchingCollectionQuery(e,t,s,o)}getNextDocuments(e,t,s,o){return this.remoteDocumentCache.getAllFromCollectionGroup(e,t,s,o).next((u=>{const h=o-u.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,t,s.largestBatchId,o-u.size):$.resolve(Cs());let m=Ba,g=u;return h.next((_=>$.forEach(_,((w,I)=>(m<I.largestBatchId&&(m=I.largestBatchId),u.get(w)?$.resolve():this.remoteDocumentCache.getEntry(e,w).next((R=>{g=g.insert(w,R)}))))).next((()=>this.populateOverlays(e,_,u))).next((()=>this.computeViews(e,g,_,Le()))).next((w=>({batchId:m,changes:nv(w)})))))}))}getDocumentsMatchingDocumentQuery(e,t){return this.getDocument(e,new ye(t)).next((s=>{let o=Na();return s.isFoundDocument()&&(o=o.insert(s.key,s)),o}))}getDocumentsMatchingCollectionGroupQuery(e,t,s,o){const u=t.collectionGroup;let h=Na();return this.indexManager.getCollectionParents(e,u).next((m=>$.forEach(m,(g=>{const _=(function(I,R){return new dc(R,null,I.explicitOrderBy.slice(),I.filters.slice(),I.limit,I.limitType,I.startAt,I.endAt)})(t,g.child(u));return this.getDocumentsMatchingCollectionQuery(e,_,s,o).next((w=>{w.forEach(((I,R)=>{h=h.insert(I,R)}))}))})).next((()=>h))))}getDocumentsMatchingCollectionQuery(e,t,s,o){let u;return this.documentOverlayCache.getOverlaysForCollection(e,t.path,s.largestBatchId).next((h=>(u=h,this.remoteDocumentCache.getDocumentsMatchingQuery(e,t,s,u,o)))).next((h=>{u.forEach(((g,_)=>{const w=_.getKey();h.get(w)===null&&(h=h.insert(w,xt.newInvalidDocument(w)))}));let m=Na();return h.forEach(((g,_)=>{const w=u.get(g);w!==void 0&&Fa(w.mutation,_,Sn.empty(),rt.now()),mc(t,_)&&(m=m.insert(g,_))})),m}))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class q1{constructor(e){this.serializer=e,this.Br=new Map,this.Lr=new Map}getBundleMetadata(e,t){return $.resolve(this.Br.get(t))}saveBundleMetadata(e,t){return this.Br.set(t.id,(function(o){return{id:o.id,version:o.version,createTime:An(o.createTime)}})(t)),$.resolve()}getNamedQuery(e,t){return $.resolve(this.Lr.get(t))}saveNamedQuery(e,t){return this.Lr.set(t.name,(function(o){return{name:o.name,query:L1(o.bundledQuery),readTime:An(o.readTime)}})(t)),$.resolve()}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class G1{constructor(){this.overlays=new ht(ye.comparator),this.kr=new Map}getOverlay(e,t){return $.resolve(this.overlays.get(t))}getOverlays(e,t){const s=Cs();return $.forEach(t,(o=>this.getOverlay(e,o).next((u=>{u!==null&&s.set(o,u)})))).next((()=>s))}saveOverlays(e,t,s){return s.forEach(((o,u)=>{this.wt(e,t,u)})),$.resolve()}removeOverlaysForBatchId(e,t,s){const o=this.kr.get(s);return o!==void 0&&(o.forEach((u=>this.overlays=this.overlays.remove(u))),this.kr.delete(s)),$.resolve()}getOverlaysForCollection(e,t,s){const o=Cs(),u=t.length+1,h=new ye(t.child("")),m=this.overlays.getIteratorFrom(h);for(;m.hasNext();){const g=m.getNext().value,_=g.getKey();if(!t.isPrefixOf(_.path))break;_.path.length===u&&g.largestBatchId>s&&o.set(g.getKey(),g)}return $.resolve(o)}getOverlaysForCollectionGroup(e,t,s,o){let u=new ht(((_,w)=>_-w));const h=this.overlays.getIterator();for(;h.hasNext();){const _=h.getNext().value;if(_.getKey().getCollectionGroup()===t&&_.largestBatchId>s){let w=u.get(_.largestBatchId);w===null&&(w=Cs(),u=u.insert(_.largestBatchId,w)),w.set(_.getKey(),_)}}const m=Cs(),g=u.getIterator();for(;g.hasNext()&&(g.getNext().value.forEach(((_,w)=>m.set(_,w))),!(m.size()>=o)););return $.resolve(m)}wt(e,t,s){const o=this.overlays.get(s.key);if(o!==null){const h=this.kr.get(o.largestBatchId).delete(s.key);this.kr.set(o.largestBatchId,h)}this.overlays=this.overlays.insert(s.key,new f1(t,s));let u=this.kr.get(t);u===void 0&&(u=Le(),this.kr.set(t,u)),this.kr.set(t,u.add(s.key))}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class K1{constructor(){this.sessionToken=zt.EMPTY_BYTE_STRING}getSessionToken(e){return $.resolve(this.sessionToken)}setSessionToken(e,t){return this.sessionToken=t,$.resolve()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class vf{constructor(){this.qr=new Ct(Ot.Qr),this.$r=new Ct(Ot.Ur)}isEmpty(){return this.qr.isEmpty()}addReference(e,t){const s=new Ot(e,t);this.qr=this.qr.add(s),this.$r=this.$r.add(s)}Kr(e,t){e.forEach((s=>this.addReference(s,t)))}removeReference(e,t){this.Wr(new Ot(e,t))}Gr(e,t){e.forEach((s=>this.removeReference(s,t)))}zr(e){const t=new ye(new nt([])),s=new Ot(t,e),o=new Ot(t,e+1),u=[];return this.$r.forEachInRange([s,o],(h=>{this.Wr(h),u.push(h.key)})),u}jr(){this.qr.forEach((e=>this.Wr(e)))}Wr(e){this.qr=this.qr.delete(e),this.$r=this.$r.delete(e)}Jr(e){const t=new ye(new nt([])),s=new Ot(t,e),o=new Ot(t,e+1);let u=Le();return this.$r.forEachInRange([s,o],(h=>{u=u.add(h.key)})),u}containsKey(e){const t=new Ot(e,0),s=this.qr.firstAfterOrEqual(t);return s!==null&&e.isEqual(s.key)}}class Ot{constructor(e,t){this.key=e,this.Hr=t}static Qr(e,t){return ye.comparator(e.key,t.key)||ke(e.Hr,t.Hr)}static Ur(e,t){return ke(e.Hr,t.Hr)||ye.comparator(e.key,t.key)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Q1{constructor(e,t){this.indexManager=e,this.referenceDelegate=t,this.mutationQueue=[],this.er=1,this.Yr=new Ct(Ot.Qr)}checkEmpty(e){return $.resolve(this.mutationQueue.length===0)}addMutationBatch(e,t,s,o){const u=this.er;this.er++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const h=new d1(u,t,s,o);this.mutationQueue.push(h);for(const m of o)this.Yr=this.Yr.add(new Ot(m.key,u)),this.indexManager.addToCollectionParentIndex(e,m.key.path.popLast());return $.resolve(h)}lookupMutationBatch(e,t){return $.resolve(this.Zr(t))}getNextMutationBatchAfterBatchId(e,t){const s=t+1,o=this.Xr(s),u=o<0?0:o;return $.resolve(this.mutationQueue.length>u?this.mutationQueue[u]:null)}getHighestUnacknowledgedBatchId(){return $.resolve(this.mutationQueue.length===0?cf:this.er-1)}getAllMutationBatches(e){return $.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,t){const s=new Ot(t,0),o=new Ot(t,Number.POSITIVE_INFINITY),u=[];return this.Yr.forEachInRange([s,o],(h=>{const m=this.Zr(h.Hr);u.push(m)})),$.resolve(u)}getAllMutationBatchesAffectingDocumentKeys(e,t){let s=new Ct(ke);return t.forEach((o=>{const u=new Ot(o,0),h=new Ot(o,Number.POSITIVE_INFINITY);this.Yr.forEachInRange([u,h],(m=>{s=s.add(m.Hr)}))})),$.resolve(this.ei(s))}getAllMutationBatchesAffectingQuery(e,t){const s=t.path,o=s.length+1;let u=s;ye.isDocumentKey(u)||(u=u.child(""));const h=new Ot(new ye(u),0);let m=new Ct(ke);return this.Yr.forEachWhile((g=>{const _=g.key.path;return!!s.isPrefixOf(_)&&(_.length===o&&(m=m.add(g.Hr)),!0)}),h),$.resolve(this.ei(m))}ei(e){const t=[];return e.forEach((s=>{const o=this.Zr(s);o!==null&&t.push(o)})),t}removeMutationBatch(e,t){Be(this.ti(t.batchId,"removed")===0,55003),this.mutationQueue.shift();let s=this.Yr;return $.forEach(t.mutations,(o=>{const u=new Ot(o.key,t.batchId);return s=s.delete(u),this.referenceDelegate.markPotentiallyOrphaned(e,o.key)})).next((()=>{this.Yr=s}))}rr(e){}containsKey(e,t){const s=new Ot(t,0),o=this.Yr.firstAfterOrEqual(s);return $.resolve(t.isEqual(o&&o.key))}performConsistencyCheck(e){return this.mutationQueue.length,$.resolve()}ti(e,t){return this.Xr(e)}Xr(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}Zr(e){const t=this.Xr(e);return t<0||t>=this.mutationQueue.length?null:this.mutationQueue[t]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Y1{constructor(e){this.ni=e,this.docs=(function(){return new ht(ye.comparator)})(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,t){const s=t.key,o=this.docs.get(s),u=o?o.size:0,h=this.ni(t);return this.docs=this.docs.insert(s,{document:t.mutableCopy(),size:h}),this.size+=h-u,this.indexManager.addToCollectionParentIndex(e,s.path.popLast())}removeEntry(e){const t=this.docs.get(e);t&&(this.docs=this.docs.remove(e),this.size-=t.size)}getEntry(e,t){const s=this.docs.get(t);return $.resolve(s?s.document.mutableCopy():xt.newInvalidDocument(t))}getEntries(e,t){let s=ti();return t.forEach((o=>{const u=this.docs.get(o);s=s.insert(o,u?u.document.mutableCopy():xt.newInvalidDocument(o))})),$.resolve(s)}getDocumentsMatchingQuery(e,t,s,o){let u=ti();const h=t.path,m=new ye(h.child("__id-9223372036854775808__")),g=this.docs.getIteratorFrom(m);for(;g.hasNext();){const{key:_,value:{document:w}}=g.getNext();if(!h.isPrefixOf(_.path))break;_.path.length>h.length+1||RS(AS(w),s)<=0||(o.has(w.key)||mc(t,w))&&(u=u.insert(w.key,w.mutableCopy()))}return $.resolve(u)}getAllFromCollectionGroup(e,t,s,o){ge(9500)}ri(e,t){return $.forEach(this.docs,(s=>t(s)))}newChangeBuffer(e){return new X1(this)}getSize(e){return $.resolve(this.size)}}class X1 extends $1{constructor(e){super(),this.Or=e}applyChanges(e){const t=[];return this.changes.forEach(((s,o)=>{o.isValidDocument()?t.push(this.Or.addEntry(e,o)):this.Or.removeEntry(s)})),$.waitFor(t)}getFromCache(e,t){return this.Or.getEntry(e,t)}getAllFromCache(e,t){return this.Or.getEntries(e,t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class J1{constructor(e){this.persistence=e,this.ii=new Ms((t=>ff(t)),pf),this.lastRemoteSnapshotVersion=we.min(),this.highestTargetId=0,this.si=0,this.oi=new vf,this.targetCount=0,this._i=Fo.ar()}forEachTarget(e,t){return this.ii.forEach(((s,o)=>t(o))),$.resolve()}getLastRemoteSnapshotVersion(e){return $.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return $.resolve(this.si)}allocateTargetId(e){return this.highestTargetId=this._i.next(),$.resolve(this.highestTargetId)}setTargetsMetadata(e,t,s){return s&&(this.lastRemoteSnapshotVersion=s),t>this.si&&(this.si=t),$.resolve()}hr(e){this.ii.set(e.target,e);const t=e.targetId;t>this.highestTargetId&&(this._i=new Fo(t),this.highestTargetId=t),e.sequenceNumber>this.si&&(this.si=e.sequenceNumber)}addTargetData(e,t){return this.hr(t),this.targetCount+=1,$.resolve()}updateTargetData(e,t){return this.hr(t),$.resolve()}removeTargetData(e,t){return this.ii.delete(t.target),this.oi.zr(t.targetId),this.targetCount-=1,$.resolve()}removeTargets(e,t,s){let o=0;const u=[];return this.ii.forEach(((h,m)=>{m.sequenceNumber<=t&&s.get(m.targetId)===null&&(this.ii.delete(h),u.push(this.removeMatchingKeysForTargetId(e,m.targetId)),o++)})),$.waitFor(u).next((()=>o))}getTargetCount(e){return $.resolve(this.targetCount)}getTargetData(e,t){const s=this.ii.get(t)||null;return $.resolve(s)}addMatchingKeys(e,t,s){return this.oi.Kr(t,s),$.resolve()}removeMatchingKeys(e,t,s){this.oi.Gr(t,s);const o=this.persistence.referenceDelegate,u=[];return o&&t.forEach((h=>{u.push(o.markPotentiallyOrphaned(e,h))})),$.waitFor(u)}removeMatchingKeysForTargetId(e,t){return this.oi.zr(t),$.resolve()}getMatchingKeysForTargetId(e,t){const s=this.oi.Jr(t);return $.resolve(s)}containsKey(e,t){return $.resolve(this.oi.containsKey(t))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Av{constructor(e,t){this.ai={},this.overlays={},this.ui=new cc(0),this.ci=!1,this.ci=!0,this.li=new K1,this.referenceDelegate=e(this),this.hi=new J1(this),this.indexManager=new M1,this.remoteDocumentCache=(function(o){return new Y1(o)})((s=>this.referenceDelegate.Pi(s))),this.serializer=new V1(t),this.Ti=new q1(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.ci=!1,Promise.resolve()}get started(){return this.ci}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let t=this.overlays[e.toKey()];return t||(t=new G1,this.overlays[e.toKey()]=t),t}getMutationQueue(e,t){let s=this.ai[e.toKey()];return s||(s=new Q1(t,this.referenceDelegate),this.ai[e.toKey()]=s),s}getGlobalsCache(){return this.li}getTargetCache(){return this.hi}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.Ti}runTransaction(e,t,s){ie("MemoryPersistence","Starting transaction:",e);const o=new Z1(this.ui.next());return this.referenceDelegate.Ii(),s(o).next((u=>this.referenceDelegate.di(o).next((()=>u)))).toPromise().then((u=>(o.raiseOnCommittedEvent(),u)))}Ei(e,t){return $.or(Object.values(this.ai).map((s=>()=>s.containsKey(e,t))))}}class Z1 extends PS{constructor(e){super(),this.currentSequenceNumber=e}}class Ef{constructor(e){this.persistence=e,this.Ai=new vf,this.Ri=null}static Vi(e){return new Ef(e)}get mi(){if(this.Ri)return this.Ri;throw ge(60996)}addReference(e,t,s){return this.Ai.addReference(s,t),this.mi.delete(s.toString()),$.resolve()}removeReference(e,t,s){return this.Ai.removeReference(s,t),this.mi.add(s.toString()),$.resolve()}markPotentiallyOrphaned(e,t){return this.mi.add(t.toString()),$.resolve()}removeTarget(e,t){this.Ai.zr(t.targetId).forEach((o=>this.mi.add(o.toString())));const s=this.persistence.getTargetCache();return s.getMatchingKeysForTargetId(e,t.targetId).next((o=>{o.forEach((u=>this.mi.add(u.toString())))})).next((()=>s.removeTargetData(e,t)))}Ii(){this.Ri=new Set}di(e){const t=this.persistence.getRemoteDocumentCache().newChangeBuffer();return $.forEach(this.mi,(s=>{const o=ye.fromPath(s);return this.fi(e,o).next((u=>{u||t.removeEntry(o,we.min())}))})).next((()=>(this.Ri=null,t.apply(e))))}updateLimboDocument(e,t){return this.fi(e,t).next((s=>{s?this.mi.delete(t.toString()):this.mi.add(t.toString())}))}Pi(e){return 0}fi(e,t){return $.or([()=>$.resolve(this.Ai.containsKey(t)),()=>this.persistence.getTargetCache().containsKey(e,t),()=>this.persistence.Ei(e,t)])}}class ec{constructor(e,t){this.persistence=e,this.gi=new Ms((s=>DS(s.path)),((s,o)=>s.isEqual(o))),this.garbageCollector=B1(this,t)}static Vi(e,t){return new ec(e,t)}Ii(){}di(e){return $.resolve()}forEachTarget(e,t){return this.persistence.getTargetCache().forEachTarget(e,t)}mr(e){const t=this.yr(e);return this.persistence.getTargetCache().getTargetCount(e).next((s=>t.next((o=>s+o))))}yr(e){let t=0;return this.gr(e,(s=>{t++})).next((()=>t))}gr(e,t){return $.forEach(this.gi,((s,o)=>this.Sr(e,s,o).next((u=>u?$.resolve():t(o)))))}removeTargets(e,t,s){return this.persistence.getTargetCache().removeTargets(e,t,s)}removeOrphanedDocuments(e,t){let s=0;const o=this.persistence.getRemoteDocumentCache(),u=o.newChangeBuffer();return o.ri(e,(h=>this.Sr(e,h,t).next((m=>{m||(s++,u.removeEntry(h,we.min()))})))).next((()=>u.apply(e))).next((()=>s))}markPotentiallyOrphaned(e,t){return this.gi.set(t,e.currentSequenceNumber),$.resolve()}removeTarget(e,t){const s=t.withSequenceNumber(e.currentSequenceNumber);return this.persistence.getTargetCache().updateTargetData(e,s)}addReference(e,t,s){return this.gi.set(s,e.currentSequenceNumber),$.resolve()}removeReference(e,t,s){return this.gi.set(s,e.currentSequenceNumber),$.resolve()}updateLimboDocument(e,t){return this.gi.set(t,e.currentSequenceNumber),$.resolve()}Pi(e){let t=e.key.toString().length;return e.isFoundDocument()&&(t+=xu(e.data.value)),t}Sr(e,t,s){return $.or([()=>this.persistence.Ei(e,t),()=>this.persistence.getTargetCache().containsKey(e,t),()=>{const o=this.gi.get(t);return $.resolve(o!==void 0&&o>s)}])}getCacheSize(e){return this.persistence.getRemoteDocumentCache().getSize(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wf{constructor(e,t,s,o){this.targetId=e,this.fromCache=t,this.Is=s,this.ds=o}static Es(e,t){let s=Le(),o=Le();for(const u of t.docChanges)switch(u.type){case 0:s=s.add(u.doc.key);break;case 1:o=o.add(u.doc.key)}return new wf(e,t.fromCache,s,o)}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class eA{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class tA{constructor(){this.As=!1,this.Rs=!1,this.Vs=100,this.fs=(function(){return Gw()?8:kS(Kt())>0?6:4})()}initialize(e,t){this.gs=e,this.indexManager=t,this.As=!0}getDocumentsMatchingQuery(e,t,s,o){const u={result:null};return this.ps(e,t).next((h=>{u.result=h})).next((()=>{if(!u.result)return this.ys(e,t,o,s).next((h=>{u.result=h}))})).next((()=>{if(u.result)return;const h=new eA;return this.ws(e,t,h).next((m=>{if(u.result=m,this.Rs)return this.Ss(e,t,h,m.size)}))})).next((()=>u.result))}Ss(e,t,s,o){return s.documentReadCount<this.Vs?(To()<=Ve.DEBUG&&ie("QueryEngine","SDK will not create cache indexes for query:",Io(t),"since it only creates cache indexes for collection contains","more than or equal to",this.Vs,"documents"),$.resolve()):(To()<=Ve.DEBUG&&ie("QueryEngine","Query:",Io(t),"scans",s.documentReadCount,"local documents and returns",o,"documents as results."),s.documentReadCount>this.fs*o?(To()<=Ve.DEBUG&&ie("QueryEngine","The SDK decides to create cache indexes for query:",Io(t),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,wr(t))):$.resolve())}ps(e,t){if(Kg(t))return $.resolve(null);let s=wr(t);return this.indexManager.getIndexType(e,s).next((o=>o===0?null:(t.limit!==null&&o===1&&(t=Vd(t,null,"F"),s=wr(t)),this.indexManager.getDocumentsMatchingTarget(e,s).next((u=>{const h=Le(...u);return this.gs.getDocuments(e,h).next((m=>this.indexManager.getMinOffset(e,s).next((g=>{const _=this.bs(t,m);return this.Ds(t,_,h,g.readTime)?this.ps(e,Vd(t,null,"F")):this.vs(e,_,t,g)}))))})))))}ys(e,t,s,o){return Kg(t)||o.isEqual(we.min())?$.resolve(null):this.gs.getDocuments(e,s).next((u=>{const h=this.bs(t,u);return this.Ds(t,h,s,o)?$.resolve(null):(To()<=Ve.DEBUG&&ie("QueryEngine","Re-using previous result from %s to execute query: %s",o.toString(),Io(t)),this.vs(e,h,t,SS(o,Ba)).next((m=>m)))}))}bs(e,t){let s=new Ct(ev(e));return t.forEach(((o,u)=>{mc(e,u)&&(s=s.add(u))})),s}Ds(e,t,s,o){if(e.limit===null)return!1;if(s.size!==t.size)return!0;const u=e.limitType==="F"?t.last():t.first();return!!u&&(u.hasPendingWrites||u.version.compareTo(o)>0)}ws(e,t,s){return To()<=Ve.DEBUG&&ie("QueryEngine","Using full collection scan to execute query:",Io(t)),this.gs.getDocumentsMatchingQuery(e,t,$i.min(),s)}vs(e,t,s,o){return this.gs.getDocumentsMatchingQuery(e,s,o).next((u=>(t.forEach((h=>{u=u.insert(h.key,h)})),u)))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Tf="LocalStore",nA=3e8;class rA{constructor(e,t,s,o){this.persistence=e,this.Cs=t,this.serializer=o,this.Fs=new ht(ke),this.Ms=new Ms((u=>ff(u)),pf),this.xs=new Map,this.Os=e.getRemoteDocumentCache(),this.hi=e.getTargetCache(),this.Ti=e.getBundleCache(),this.Ns(s)}Ns(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new W1(this.Os,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.Os.setIndexManager(this.indexManager),this.Cs.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",(t=>e.collect(t,this.Fs)))}}function iA(i,e,t,s){return new rA(i,e,t,s)}async function Rv(i,e){const t=Se(i);return await t.persistence.runTransaction("Handle user change","readonly",(s=>{let o;return t.mutationQueue.getAllMutationBatches(s).next((u=>(o=u,t.Ns(e),t.mutationQueue.getAllMutationBatches(s)))).next((u=>{const h=[],m=[];let g=Le();for(const _ of o){h.push(_.batchId);for(const w of _.mutations)g=g.add(w.key)}for(const _ of u){m.push(_.batchId);for(const w of _.mutations)g=g.add(w.key)}return t.localDocuments.getDocuments(s,g).next((_=>({Bs:_,removedBatchIds:h,addedBatchIds:m})))}))}))}function sA(i,e){const t=Se(i);return t.persistence.runTransaction("Acknowledge batch","readwrite-primary",(s=>{const o=e.batch.keys(),u=t.Os.newChangeBuffer({trackRemovals:!0});return(function(m,g,_,w){const I=_.batch,R=I.keys();let z=$.resolve();return R.forEach((G=>{z=z.next((()=>w.getEntry(g,G))).next((Y=>{const U=_.docVersions.get(G);Be(U!==null,48541),Y.version.compareTo(U)<0&&(I.applyToRemoteDocument(Y,_),Y.isValidDocument()&&(Y.setReadTime(_.commitVersion),w.addEntry(Y)))}))})),z.next((()=>m.mutationQueue.removeMutationBatch(g,I)))})(t,s,e,u).next((()=>u.apply(s))).next((()=>t.mutationQueue.performConsistencyCheck(s))).next((()=>t.documentOverlayCache.removeOverlaysForBatchId(s,o,e.batch.batchId))).next((()=>t.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(s,(function(m){let g=Le();for(let _=0;_<m.mutationResults.length;++_)m.mutationResults[_].transformResults.length>0&&(g=g.add(m.batch.mutations[_].key));return g})(e)))).next((()=>t.localDocuments.getDocuments(s,o)))}))}function Cv(i){const e=Se(i);return e.persistence.runTransaction("Get last remote snapshot version","readonly",(t=>e.hi.getLastRemoteSnapshotVersion(t)))}function oA(i,e){const t=Se(i),s=e.snapshotVersion;let o=t.Fs;return t.persistence.runTransaction("Apply remote event","readwrite-primary",(u=>{const h=t.Os.newChangeBuffer({trackRemovals:!0});o=t.Fs;const m=[];e.targetChanges.forEach(((w,I)=>{const R=o.get(I);if(!R)return;m.push(t.hi.removeMatchingKeys(u,w.removedDocuments,I).next((()=>t.hi.addMatchingKeys(u,w.addedDocuments,I))));let z=R.withSequenceNumber(u.currentSequenceNumber);e.targetMismatches.get(I)!==null?z=z.withResumeToken(zt.EMPTY_BYTE_STRING,we.min()).withLastLimboFreeSnapshotVersion(we.min()):w.resumeToken.approximateByteSize()>0&&(z=z.withResumeToken(w.resumeToken,s)),o=o.insert(I,z),(function(Y,U,Ee){return Y.resumeToken.approximateByteSize()===0||U.snapshotVersion.toMicroseconds()-Y.snapshotVersion.toMicroseconds()>=nA?!0:Ee.addedDocuments.size+Ee.modifiedDocuments.size+Ee.removedDocuments.size>0})(R,z,w)&&m.push(t.hi.updateTargetData(u,z))}));let g=ti(),_=Le();if(e.documentUpdates.forEach((w=>{e.resolvedLimboDocuments.has(w)&&m.push(t.persistence.referenceDelegate.updateLimboDocument(u,w))})),m.push(aA(u,h,e.documentUpdates).next((w=>{g=w.Ls,_=w.ks}))),!s.isEqual(we.min())){const w=t.hi.getLastRemoteSnapshotVersion(u).next((I=>t.hi.setTargetsMetadata(u,u.currentSequenceNumber,s)));m.push(w)}return $.waitFor(m).next((()=>h.apply(u))).next((()=>t.localDocuments.getLocalViewOfDocuments(u,g,_))).next((()=>g))})).then((u=>(t.Fs=o,u)))}function aA(i,e,t){let s=Le(),o=Le();return t.forEach((u=>s=s.add(u))),e.getEntries(i,s).next((u=>{let h=ti();return t.forEach(((m,g)=>{const _=u.get(m);g.isFoundDocument()!==_.isFoundDocument()&&(o=o.add(m)),g.isNoDocument()&&g.version.isEqual(we.min())?(e.removeEntry(m,g.readTime),h=h.insert(m,g)):!_.isValidDocument()||g.version.compareTo(_.version)>0||g.version.compareTo(_.version)===0&&_.hasPendingWrites?(e.addEntry(g),h=h.insert(m,g)):ie(Tf,"Ignoring outdated watch update for ",m,". Current version:",_.version," Watch version:",g.version)})),{Ls:h,ks:o}}))}function lA(i,e){const t=Se(i);return t.persistence.runTransaction("Get next mutation batch","readonly",(s=>(e===void 0&&(e=cf),t.mutationQueue.getNextMutationBatchAfterBatchId(s,e))))}function uA(i,e){const t=Se(i);return t.persistence.runTransaction("Allocate target","readwrite",(s=>{let o;return t.hi.getTargetData(s,e).next((u=>u?(o=u,$.resolve(o)):t.hi.allocateTargetId(s).next((h=>(o=new Mi(e,h,"TargetPurposeListen",s.currentSequenceNumber),t.hi.addTargetData(s,o).next((()=>o)))))))})).then((s=>{const o=t.Fs.get(s.targetId);return(o===null||s.snapshotVersion.compareTo(o.snapshotVersion)>0)&&(t.Fs=t.Fs.insert(s.targetId,s),t.Ms.set(e,s.targetId)),s}))}async function Fd(i,e,t){const s=Se(i),o=s.Fs.get(e),u=t?"readwrite":"readwrite-primary";try{t||await s.persistence.runTransaction("Release target",u,(h=>s.persistence.referenceDelegate.removeTarget(h,o)))}catch(h){if(!Wo(h))throw h;ie(Tf,`Failed to update sequence numbers for target ${e}: ${h}`)}s.Fs=s.Fs.remove(e),s.Ms.delete(o.target)}function ay(i,e,t){const s=Se(i);let o=we.min(),u=Le();return s.persistence.runTransaction("Execute query","readwrite",(h=>(function(g,_,w){const I=Se(g),R=I.Ms.get(w);return R!==void 0?$.resolve(I.Fs.get(R)):I.hi.getTargetData(_,w)})(s,h,wr(e)).next((m=>{if(m)return o=m.lastLimboFreeSnapshotVersion,s.hi.getMatchingKeysForTargetId(h,m.targetId).next((g=>{u=g}))})).next((()=>s.Cs.getDocumentsMatchingQuery(h,e,t?o:we.min(),t?u:Le()))).next((m=>(cA(s,XS(e),m),{documents:m,qs:u})))))}function cA(i,e,t){let s=i.xs.get(e)||we.min();t.forEach(((o,u)=>{u.readTime.compareTo(s)>0&&(s=u.readTime)})),i.xs.set(e,s)}class ly{constructor(){this.activeTargetIds=r1()}Gs(e){this.activeTargetIds=this.activeTargetIds.add(e)}zs(e){this.activeTargetIds=this.activeTargetIds.delete(e)}Ws(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class hA{constructor(){this.Fo=new ly,this.Mo={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,t,s){}addLocalQueryTarget(e,t=!0){return t&&this.Fo.Gs(e),this.Mo[e]||"not-current"}updateQueryState(e,t,s){this.Mo[e]=t}removeLocalQueryTarget(e){this.Fo.zs(e)}isLocalQueryTarget(e){return this.Fo.activeTargetIds.has(e)}clearQueryState(e){delete this.Mo[e]}getAllActiveQueryTargets(){return this.Fo.activeTargetIds}isActiveQueryTarget(e){return this.Fo.activeTargetIds.has(e)}start(){return this.Fo=new ly,Promise.resolve()}handleUserChange(e,t,s){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class dA{xo(e){}shutdown(){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const uy="ConnectivityMonitor";class cy{constructor(){this.Oo=()=>this.No(),this.Bo=()=>this.Lo(),this.ko=[],this.qo()}xo(e){this.ko.push(e)}shutdown(){window.removeEventListener("online",this.Oo),window.removeEventListener("offline",this.Bo)}qo(){window.addEventListener("online",this.Oo),window.addEventListener("offline",this.Bo)}No(){ie(uy,"Network connectivity changed: AVAILABLE");for(const e of this.ko)e(0)}Lo(){ie(uy,"Network connectivity changed: UNAVAILABLE");for(const e of this.ko)e(1)}static C(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Cu=null;function Ud(){return Cu===null?Cu=(function(){return 268435456+Math.round(2147483648*Math.random())})():Cu++,"0x"+Cu.toString(16)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const md="RestConnection",fA={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery"};class pA{get Qo(){return!1}constructor(e){this.databaseInfo=e,this.databaseId=e.databaseId;const t=e.ssl?"https":"http",s=encodeURIComponent(this.databaseId.projectId),o=encodeURIComponent(this.databaseId.database);this.$o=t+"://"+e.host,this.Uo=`projects/${s}/databases/${o}`,this.Ko=this.databaseId.database===kd?`project_id=${s}`:`project_id=${s}&database_id=${o}`}Wo(e,t,s,o,u){const h=Ud(),m=this.Go(e,t.toUriEncodedString());ie(md,`Sending RPC '${e}' ${h}:`,m,s);const g={"google-cloud-resource-prefix":this.Uo,"x-goog-request-params":this.Ko};this.zo(g,o,u);const{host:_}=new URL(m),w=jo(_);return this.jo(e,m,g,s,w).then((I=>(ie(md,`Received RPC '${e}' ${h}: `,I),I)),(I=>{throw Bi(md,`RPC '${e}' ${h} failed with error: `,I,"url: ",m,"request:",s),I}))}Jo(e,t,s,o,u,h){return this.Wo(e,t,s,o,u)}zo(e,t,s){e["X-Goog-Api-Client"]=(function(){return"gl-js/ fire/"+$o})(),e["Content-Type"]="text/plain",this.databaseInfo.appId&&(e["X-Firebase-GMPID"]=this.databaseInfo.appId),t&&t.headers.forEach(((o,u)=>e[u]=o)),s&&s.headers.forEach(((o,u)=>e[u]=o))}Go(e,t){const s=fA[e];return`${this.$o}/v1/${t}:${s}`}terminate(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class mA{constructor(e){this.Ho=e.Ho,this.Yo=e.Yo}Zo(e){this.Xo=e}e_(e){this.t_=e}n_(e){this.r_=e}onMessage(e){this.i_=e}close(){this.Yo()}send(e){this.Ho(e)}s_(){this.Xo()}o_(){this.t_()}__(e){this.r_(e)}a_(e){this.i_(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qt="WebChannelConnection";class gA extends pA{constructor(e){super(e),this.u_=[],this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}jo(e,t,s,o,u){const h=Ud();return new Promise(((m,g)=>{const _=new P_;_.setWithCredentials(!0),_.listenOnce(k_.COMPLETE,(()=>{try{switch(_.getLastErrorCode()){case Ou.NO_ERROR:const I=_.getResponseJson();ie(qt,`XHR for RPC '${e}' ${h} received:`,JSON.stringify(I)),m(I);break;case Ou.TIMEOUT:ie(qt,`RPC '${e}' ${h} timed out`),g(new le(W.DEADLINE_EXCEEDED,"Request time out"));break;case Ou.HTTP_ERROR:const R=_.getStatus();if(ie(qt,`RPC '${e}' ${h} failed with status:`,R,"response text:",_.getResponseText()),R>0){let z=_.getResponseJson();Array.isArray(z)&&(z=z[0]);const G=z==null?void 0:z.error;if(G&&G.status&&G.message){const Y=(function(Ee){const he=Ee.toLowerCase().replace(/_/g,"-");return Object.values(W).indexOf(he)>=0?he:W.UNKNOWN})(G.status);g(new le(Y,G.message))}else g(new le(W.UNKNOWN,"Server responded with status "+_.getStatus()))}else g(new le(W.UNAVAILABLE,"Connection failed."));break;default:ge(9055,{c_:e,streamId:h,l_:_.getLastErrorCode(),h_:_.getLastError()})}}finally{ie(qt,`RPC '${e}' ${h} completed.`)}}));const w=JSON.stringify(o);ie(qt,`RPC '${e}' ${h} sending request:`,o),_.send(t,"POST",w,s,15)}))}P_(e,t,s){const o=Ud(),u=[this.$o,"/","google.firestore.v1.Firestore","/",e,"/channel"],h=O_(),m=D_(),g={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},_=this.longPollingOptions.timeoutSeconds;_!==void 0&&(g.longPollingTimeout=Math.round(1e3*_)),this.useFetchStreams&&(g.useFetchStreams=!0),this.zo(g.initMessageHeaders,t,s),g.encodeInitMessageHeaders=!0;const w=u.join("");ie(qt,`Creating RPC '${e}' stream ${o}: ${w}`,g);const I=h.createWebChannel(w,g);this.T_(I);let R=!1,z=!1;const G=new mA({Ho:U=>{z?ie(qt,`Not sending because RPC '${e}' stream ${o} is closed:`,U):(R||(ie(qt,`Opening RPC '${e}' stream ${o} transport.`),I.open(),R=!0),ie(qt,`RPC '${e}' stream ${o} sending:`,U),I.send(U))},Yo:()=>I.close()}),Y=(U,Ee,he)=>{U.listen(Ee,(X=>{try{he(X)}catch(me){setTimeout((()=>{throw me}),0)}}))};return Y(I,ka.EventType.OPEN,(()=>{z||(ie(qt,`RPC '${e}' stream ${o} transport opened.`),G.s_())})),Y(I,ka.EventType.CLOSE,(()=>{z||(z=!0,ie(qt,`RPC '${e}' stream ${o} transport closed`),G.__(),this.I_(I))})),Y(I,ka.EventType.ERROR,(U=>{z||(z=!0,Bi(qt,`RPC '${e}' stream ${o} transport errored. Name:`,U.name,"Message:",U.message),G.__(new le(W.UNAVAILABLE,"The operation could not be completed")))})),Y(I,ka.EventType.MESSAGE,(U=>{var Ee;if(!z){const he=U.data[0];Be(!!he,16349);const X=he,me=(X==null?void 0:X.error)||((Ee=X[0])===null||Ee===void 0?void 0:Ee.error);if(me){ie(qt,`RPC '${e}' stream ${o} received error:`,me);const qe=me.status;let pe=(function(C){const k=vt[C];if(k!==void 0)return fv(k)})(qe),N=me.message;pe===void 0&&(pe=W.INTERNAL,N="Unknown error status: "+qe+" with message "+me.message),z=!0,G.__(new le(pe,N)),I.close()}else ie(qt,`RPC '${e}' stream ${o} received:`,he),G.a_(he)}})),Y(m,N_.STAT_EVENT,(U=>{U.stat===Cd.PROXY?ie(qt,`RPC '${e}' stream ${o} detected buffering proxy`):U.stat===Cd.NOPROXY&&ie(qt,`RPC '${e}' stream ${o} detected no buffering proxy`)})),setTimeout((()=>{G.o_()}),0),G}terminate(){this.u_.forEach((e=>e.close())),this.u_=[]}T_(e){this.u_.push(e)}I_(e){this.u_=this.u_.filter((t=>t===e))}}function gd(){return typeof document<"u"?document:null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ec(i){return new E1(i,!0)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class If{constructor(e,t,s=1e3,o=1.5,u=6e4){this.Fi=e,this.timerId=t,this.d_=s,this.E_=o,this.A_=u,this.R_=0,this.V_=null,this.m_=Date.now(),this.reset()}reset(){this.R_=0}f_(){this.R_=this.A_}g_(e){this.cancel();const t=Math.floor(this.R_+this.p_()),s=Math.max(0,Date.now()-this.m_),o=Math.max(0,t-s);o>0&&ie("ExponentialBackoff",`Backing off for ${o} ms (base delay: ${this.R_} ms, delay with jitter: ${t} ms, last attempt: ${s} ms ago)`),this.V_=this.Fi.enqueueAfterDelay(this.timerId,o,(()=>(this.m_=Date.now(),e()))),this.R_*=this.E_,this.R_<this.d_&&(this.R_=this.d_),this.R_>this.A_&&(this.R_=this.A_)}y_(){this.V_!==null&&(this.V_.skipDelay(),this.V_=null)}cancel(){this.V_!==null&&(this.V_.cancel(),this.V_=null)}p_(){return(Math.random()-.5)*this.R_}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const hy="PersistentStream";class Pv{constructor(e,t,s,o,u,h,m,g){this.Fi=e,this.w_=s,this.S_=o,this.connection=u,this.authCredentialsProvider=h,this.appCheckCredentialsProvider=m,this.listener=g,this.state=0,this.b_=0,this.D_=null,this.v_=null,this.stream=null,this.C_=0,this.F_=new If(e,t)}M_(){return this.state===1||this.state===5||this.x_()}x_(){return this.state===2||this.state===3}start(){this.C_=0,this.state!==4?this.auth():this.O_()}async stop(){this.M_()&&await this.close(0)}N_(){this.state=0,this.F_.reset()}B_(){this.x_()&&this.D_===null&&(this.D_=this.Fi.enqueueAfterDelay(this.w_,6e4,(()=>this.L_())))}k_(e){this.q_(),this.stream.send(e)}async L_(){if(this.x_())return this.close(0)}q_(){this.D_&&(this.D_.cancel(),this.D_=null)}Q_(){this.v_&&(this.v_.cancel(),this.v_=null)}async close(e,t){this.q_(),this.Q_(),this.F_.cancel(),this.b_++,e!==4?this.F_.reset():t&&t.code===W.RESOURCE_EXHAUSTED?(ei(t.toString()),ei("Using maximum backoff delay to prevent overloading the backend."),this.F_.f_()):t&&t.code===W.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.U_(),this.stream.close(),this.stream=null),this.state=e,await this.listener.n_(t)}U_(){}auth(){this.state=1;const e=this.K_(this.b_),t=this.b_;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then((([s,o])=>{this.b_===t&&this.W_(s,o)}),(s=>{e((()=>{const o=new le(W.UNKNOWN,"Fetching auth token failed: "+s.message);return this.G_(o)}))}))}W_(e,t){const s=this.K_(this.b_);this.stream=this.z_(e,t),this.stream.Zo((()=>{s((()=>this.listener.Zo()))})),this.stream.e_((()=>{s((()=>(this.state=2,this.v_=this.Fi.enqueueAfterDelay(this.S_,1e4,(()=>(this.x_()&&(this.state=3),Promise.resolve()))),this.listener.e_())))})),this.stream.n_((o=>{s((()=>this.G_(o)))})),this.stream.onMessage((o=>{s((()=>++this.C_==1?this.j_(o):this.onNext(o)))}))}O_(){this.state=5,this.F_.g_((async()=>{this.state=0,this.start()}))}G_(e){return ie(hy,`close with error: ${e}`),this.stream=null,this.close(4,e)}K_(e){return t=>{this.Fi.enqueueAndForget((()=>this.b_===e?t():(ie(hy,"stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve())))}}}class yA extends Pv{constructor(e,t,s,o,u,h){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",t,s,o,h),this.serializer=u}z_(e,t){return this.connection.P_("Listen",e,t)}j_(e){return this.onNext(e)}onNext(e){this.F_.reset();const t=S1(this.serializer,e),s=(function(u){if(!("targetChange"in u))return we.min();const h=u.targetChange;return h.targetIds&&h.targetIds.length?we.min():h.readTime?An(h.readTime):we.min()})(e);return this.listener.J_(t,s)}H_(e){const t={};t.database=bd(this.serializer),t.addTarget=(function(u,h){let m;const g=h.target;if(m=xd(g)?{documents:R1(u,g)}:{query:C1(u,g).Vt},m.targetId=h.targetId,h.resumeToken.approximateByteSize()>0){m.resumeToken=gv(u,h.resumeToken);const _=Ld(u,h.expectedCount);_!==null&&(m.expectedCount=_)}else if(h.snapshotVersion.compareTo(we.min())>0){m.readTime=Ju(u,h.snapshotVersion.toTimestamp());const _=Ld(u,h.expectedCount);_!==null&&(m.expectedCount=_)}return m})(this.serializer,e);const s=k1(this.serializer,e);s&&(t.labels=s),this.k_(t)}Y_(e){const t={};t.database=bd(this.serializer),t.removeTarget=e,this.k_(t)}}class _A extends Pv{constructor(e,t,s,o,u,h){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",t,s,o,h),this.serializer=u}get Z_(){return this.C_>0}start(){this.lastStreamToken=void 0,super.start()}U_(){this.Z_&&this.X_([])}z_(e,t){return this.connection.P_("Write",e,t)}j_(e){return Be(!!e.streamToken,31322),this.lastStreamToken=e.streamToken,Be(!e.writeResults||e.writeResults.length===0,55816),this.listener.ea()}onNext(e){Be(!!e.streamToken,12678),this.lastStreamToken=e.streamToken,this.F_.reset();const t=A1(e.writeResults,e.commitTime),s=An(e.commitTime);return this.listener.ta(s,t)}na(){const e={};e.database=bd(this.serializer),this.k_(e)}X_(e){const t={streamToken:this.lastStreamToken,writes:e.map((s=>Ev(this.serializer,s)))};this.k_(t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class vA{}class EA extends vA{constructor(e,t,s,o){super(),this.authCredentials=e,this.appCheckCredentials=t,this.connection=s,this.serializer=o,this.ra=!1}ia(){if(this.ra)throw new le(W.FAILED_PRECONDITION,"The client has already been terminated.")}Wo(e,t,s,o){return this.ia(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then((([u,h])=>this.connection.Wo(e,Md(t,s),o,u,h))).catch((u=>{throw u.name==="FirebaseError"?(u.code===W.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),u):new le(W.UNKNOWN,u.toString())}))}Jo(e,t,s,o,u){return this.ia(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then((([h,m])=>this.connection.Jo(e,Md(t,s),o,h,m,u))).catch((h=>{throw h.name==="FirebaseError"?(h.code===W.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),h):new le(W.UNKNOWN,h.toString())}))}terminate(){this.ra=!0,this.connection.terminate()}}class wA{constructor(e,t){this.asyncQueue=e,this.onlineStateHandler=t,this.state="Unknown",this.sa=0,this.oa=null,this._a=!0}aa(){this.sa===0&&(this.ua("Unknown"),this.oa=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,(()=>(this.oa=null,this.ca("Backend didn't respond within 10 seconds."),this.ua("Offline"),Promise.resolve()))))}la(e){this.state==="Online"?this.ua("Unknown"):(this.sa++,this.sa>=1&&(this.ha(),this.ca(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.ua("Offline")))}set(e){this.ha(),this.sa=0,e==="Online"&&(this._a=!1),this.ua(e)}ua(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}ca(e){const t=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this._a?(ei(t),this._a=!1):ie("OnlineStateTracker",t)}ha(){this.oa!==null&&(this.oa.cancel(),this.oa=null)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Vs="RemoteStore";class TA{constructor(e,t,s,o,u){this.localStore=e,this.datastore=t,this.asyncQueue=s,this.remoteSyncer={},this.Pa=[],this.Ta=new Map,this.Ia=new Set,this.da=[],this.Ea=u,this.Ea.xo((h=>{s.enqueueAndForget((async()=>{bs(this)&&(ie(Vs,"Restarting streams for network reachability change."),await(async function(g){const _=Se(g);_.Ia.add(4),await sl(_),_.Aa.set("Unknown"),_.Ia.delete(4),await wc(_)})(this))}))})),this.Aa=new wA(s,o)}}async function wc(i){if(bs(i))for(const e of i.da)await e(!0)}async function sl(i){for(const e of i.da)await e(!1)}function kv(i,e){const t=Se(i);t.Ta.has(e.targetId)||(t.Ta.set(e.targetId,e),Cf(t)?Rf(t):qo(t).x_()&&Af(t,e))}function Sf(i,e){const t=Se(i),s=qo(t);t.Ta.delete(e),s.x_()&&Nv(t,e),t.Ta.size===0&&(s.x_()?s.B_():bs(t)&&t.Aa.set("Unknown"))}function Af(i,e){if(i.Ra.$e(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(we.min())>0){const t=i.remoteSyncer.getRemoteKeysForTarget(e.targetId).size;e=e.withExpectedCount(t)}qo(i).H_(e)}function Nv(i,e){i.Ra.$e(e),qo(i).Y_(e)}function Rf(i){i.Ra=new g1({getRemoteKeysForTarget:e=>i.remoteSyncer.getRemoteKeysForTarget(e),Et:e=>i.Ta.get(e)||null,lt:()=>i.datastore.serializer.databaseId}),qo(i).start(),i.Aa.aa()}function Cf(i){return bs(i)&&!qo(i).M_()&&i.Ta.size>0}function bs(i){return Se(i).Ia.size===0}function Dv(i){i.Ra=void 0}async function IA(i){i.Aa.set("Online")}async function SA(i){i.Ta.forEach(((e,t)=>{Af(i,e)}))}async function AA(i,e){Dv(i),Cf(i)?(i.Aa.la(e),Rf(i)):i.Aa.set("Unknown")}async function RA(i,e,t){if(i.Aa.set("Online"),e instanceof mv&&e.state===2&&e.cause)try{await(async function(o,u){const h=u.cause;for(const m of u.targetIds)o.Ta.has(m)&&(await o.remoteSyncer.rejectListen(m,h),o.Ta.delete(m),o.Ra.removeTarget(m))})(i,e)}catch(s){ie(Vs,"Failed to remove targets %s: %s ",e.targetIds.join(","),s),await tc(i,s)}else if(e instanceof Mu?i.Ra.Ye(e):e instanceof pv?i.Ra.it(e):i.Ra.et(e),!t.isEqual(we.min()))try{const s=await Cv(i.localStore);t.compareTo(s)>=0&&await(function(u,h){const m=u.Ra.Pt(h);return m.targetChanges.forEach(((g,_)=>{if(g.resumeToken.approximateByteSize()>0){const w=u.Ta.get(_);w&&u.Ta.set(_,w.withResumeToken(g.resumeToken,h))}})),m.targetMismatches.forEach(((g,_)=>{const w=u.Ta.get(g);if(!w)return;u.Ta.set(g,w.withResumeToken(zt.EMPTY_BYTE_STRING,w.snapshotVersion)),Nv(u,g);const I=new Mi(w.target,g,_,w.sequenceNumber);Af(u,I)})),u.remoteSyncer.applyRemoteEvent(m)})(i,t)}catch(s){ie(Vs,"Failed to raise snapshot:",s),await tc(i,s)}}async function tc(i,e,t){if(!Wo(e))throw e;i.Ia.add(1),await sl(i),i.Aa.set("Offline"),t||(t=()=>Cv(i.localStore)),i.asyncQueue.enqueueRetryable((async()=>{ie(Vs,"Retrying IndexedDB access"),await t(),i.Ia.delete(1),await wc(i)}))}function Ov(i,e){return e().catch((t=>tc(i,t,e)))}async function Tc(i){const e=Se(i),t=Gi(e);let s=e.Pa.length>0?e.Pa[e.Pa.length-1].batchId:cf;for(;CA(e);)try{const o=await lA(e.localStore,s);if(o===null){e.Pa.length===0&&t.B_();break}s=o.batchId,PA(e,o)}catch(o){await tc(e,o)}xv(e)&&Vv(e)}function CA(i){return bs(i)&&i.Pa.length<10}function PA(i,e){i.Pa.push(e);const t=Gi(i);t.x_()&&t.Z_&&t.X_(e.mutations)}function xv(i){return bs(i)&&!Gi(i).M_()&&i.Pa.length>0}function Vv(i){Gi(i).start()}async function kA(i){Gi(i).na()}async function NA(i){const e=Gi(i);for(const t of i.Pa)e.X_(t.mutations)}async function DA(i,e,t){const s=i.Pa.shift(),o=gf.from(s,e,t);await Ov(i,(()=>i.remoteSyncer.applySuccessfulWrite(o))),await Tc(i)}async function OA(i,e){e&&Gi(i).Z_&&await(async function(s,o){if((function(h){return dv(h)&&h!==W.ABORTED})(o.code)){const u=s.Pa.shift();Gi(s).N_(),await Ov(s,(()=>s.remoteSyncer.rejectFailedWrite(u.batchId,o))),await Tc(s)}})(i,e),xv(i)&&Vv(i)}async function dy(i,e){const t=Se(i);t.asyncQueue.verifyOperationInProgress(),ie(Vs,"RemoteStore received new credentials");const s=bs(t);t.Ia.add(3),await sl(t),s&&t.Aa.set("Unknown"),await t.remoteSyncer.handleCredentialChange(e),t.Ia.delete(3),await wc(t)}async function xA(i,e){const t=Se(i);e?(t.Ia.delete(2),await wc(t)):e||(t.Ia.add(2),await sl(t),t.Aa.set("Unknown"))}function qo(i){return i.Va||(i.Va=(function(t,s,o){const u=Se(t);return u.ia(),new yA(s,u.connection,u.authCredentials,u.appCheckCredentials,u.serializer,o)})(i.datastore,i.asyncQueue,{Zo:IA.bind(null,i),e_:SA.bind(null,i),n_:AA.bind(null,i),J_:RA.bind(null,i)}),i.da.push((async e=>{e?(i.Va.N_(),Cf(i)?Rf(i):i.Aa.set("Unknown")):(await i.Va.stop(),Dv(i))}))),i.Va}function Gi(i){return i.ma||(i.ma=(function(t,s,o){const u=Se(t);return u.ia(),new _A(s,u.connection,u.authCredentials,u.appCheckCredentials,u.serializer,o)})(i.datastore,i.asyncQueue,{Zo:()=>Promise.resolve(),e_:kA.bind(null,i),n_:OA.bind(null,i),ea:NA.bind(null,i),ta:DA.bind(null,i)}),i.da.push((async e=>{e?(i.ma.N_(),await Tc(i)):(await i.ma.stop(),i.Pa.length>0&&(ie(Vs,`Stopping write stream with ${i.Pa.length} pending writes`),i.Pa=[]))}))),i.ma}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pf{constructor(e,t,s,o,u){this.asyncQueue=e,this.timerId=t,this.targetTimeMs=s,this.op=o,this.removalCallback=u,this.deferred=new Xr,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch((h=>{}))}get promise(){return this.deferred.promise}static createAndSchedule(e,t,s,o,u){const h=Date.now()+s,m=new Pf(e,t,h,o,u);return m.start(s),m}start(e){this.timerHandle=setTimeout((()=>this.handleDelayElapsed()),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new le(W.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget((()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then((e=>this.deferred.resolve(e)))):Promise.resolve()))}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function kf(i,e){if(ei("AsyncQueue",`${e}: ${i}`),Wo(i))return new le(W.UNAVAILABLE,`${e}: ${i}`);throw i}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class No{static emptySet(e){return new No(e.comparator)}constructor(e){this.comparator=e?(t,s)=>e(t,s)||ye.comparator(t.key,s.key):(t,s)=>ye.comparator(t.key,s.key),this.keyedMap=Na(),this.sortedSet=new ht(this.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const t=this.keyedMap.get(e);return t?this.sortedSet.indexOf(t):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal(((t,s)=>(e(t),!1)))}add(e){const t=this.delete(e.key);return t.copy(t.keyedMap.insert(e.key,e),t.sortedSet.insert(e,null))}delete(e){const t=this.get(e);return t?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(t)):this}isEqual(e){if(!(e instanceof No)||this.size!==e.size)return!1;const t=this.sortedSet.getIterator(),s=e.sortedSet.getIterator();for(;t.hasNext();){const o=t.getNext().key,u=s.getNext().key;if(!o.isEqual(u))return!1}return!0}toString(){const e=[];return this.forEach((t=>{e.push(t.toString())})),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,t){const s=new No;return s.comparator=this.comparator,s.keyedMap=e,s.sortedSet=t,s}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fy{constructor(){this.fa=new ht(ye.comparator)}track(e){const t=e.doc.key,s=this.fa.get(t);s?e.type!==0&&s.type===3?this.fa=this.fa.insert(t,e):e.type===3&&s.type!==1?this.fa=this.fa.insert(t,{type:s.type,doc:e.doc}):e.type===2&&s.type===2?this.fa=this.fa.insert(t,{type:2,doc:e.doc}):e.type===2&&s.type===0?this.fa=this.fa.insert(t,{type:0,doc:e.doc}):e.type===1&&s.type===0?this.fa=this.fa.remove(t):e.type===1&&s.type===2?this.fa=this.fa.insert(t,{type:1,doc:s.doc}):e.type===0&&s.type===1?this.fa=this.fa.insert(t,{type:2,doc:e.doc}):ge(63341,{At:e,ga:s}):this.fa=this.fa.insert(t,e)}pa(){const e=[];return this.fa.inorderTraversal(((t,s)=>{e.push(s)})),e}}class Uo{constructor(e,t,s,o,u,h,m,g,_){this.query=e,this.docs=t,this.oldDocs=s,this.docChanges=o,this.mutatedKeys=u,this.fromCache=h,this.syncStateChanged=m,this.excludesMetadataChanges=g,this.hasCachedResults=_}static fromInitialDocuments(e,t,s,o,u){const h=[];return t.forEach((m=>{h.push({type:0,doc:m})})),new Uo(e,t,No.emptySet(t),h,s,o,!0,!1,u)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&pc(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const t=this.docChanges,s=e.docChanges;if(t.length!==s.length)return!1;for(let o=0;o<t.length;o++)if(t[o].type!==s[o].type||!t[o].doc.isEqual(s[o].doc))return!1;return!0}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class VA{constructor(){this.ya=void 0,this.wa=[]}Sa(){return this.wa.some((e=>e.ba()))}}class LA{constructor(){this.queries=py(),this.onlineState="Unknown",this.Da=new Set}terminate(){(function(t,s){const o=Se(t),u=o.queries;o.queries=py(),u.forEach(((h,m)=>{for(const g of m.wa)g.onError(s)}))})(this,new le(W.ABORTED,"Firestore shutting down"))}}function py(){return new Ms((i=>Z_(i)),pc)}async function Lv(i,e){const t=Se(i);let s=3;const o=e.query;let u=t.queries.get(o);u?!u.Sa()&&e.ba()&&(s=2):(u=new VA,s=e.ba()?0:1);try{switch(s){case 0:u.ya=await t.onListen(o,!0);break;case 1:u.ya=await t.onListen(o,!1);break;case 2:await t.onFirstRemoteStoreListen(o)}}catch(h){const m=kf(h,`Initialization of query '${Io(e.query)}' failed`);return void e.onError(m)}t.queries.set(o,u),u.wa.push(e),e.va(t.onlineState),u.ya&&e.Ca(u.ya)&&Nf(t)}async function Mv(i,e){const t=Se(i),s=e.query;let o=3;const u=t.queries.get(s);if(u){const h=u.wa.indexOf(e);h>=0&&(u.wa.splice(h,1),u.wa.length===0?o=e.ba()?0:1:!u.Sa()&&e.ba()&&(o=2))}switch(o){case 0:return t.queries.delete(s),t.onUnlisten(s,!0);case 1:return t.queries.delete(s),t.onUnlisten(s,!1);case 2:return t.onLastRemoteStoreUnlisten(s);default:return}}function MA(i,e){const t=Se(i);let s=!1;for(const o of e){const u=o.query,h=t.queries.get(u);if(h){for(const m of h.wa)m.Ca(o)&&(s=!0);h.ya=o}}s&&Nf(t)}function bA(i,e,t){const s=Se(i),o=s.queries.get(e);if(o)for(const u of o.wa)u.onError(t);s.queries.delete(e)}function Nf(i){i.Da.forEach((e=>{e.next()}))}var jd,my;(my=jd||(jd={})).Fa="default",my.Cache="cache";class bv{constructor(e,t,s){this.query=e,this.Ma=t,this.xa=!1,this.Oa=null,this.onlineState="Unknown",this.options=s||{}}Ca(e){if(!this.options.includeMetadataChanges){const s=[];for(const o of e.docChanges)o.type!==3&&s.push(o);e=new Uo(e.query,e.docs,e.oldDocs,s,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let t=!1;return this.xa?this.Na(e)&&(this.Ma.next(e),t=!0):this.Ba(e,this.onlineState)&&(this.La(e),t=!0),this.Oa=e,t}onError(e){this.Ma.error(e)}va(e){this.onlineState=e;let t=!1;return this.Oa&&!this.xa&&this.Ba(this.Oa,e)&&(this.La(this.Oa),t=!0),t}Ba(e,t){if(!e.fromCache||!this.ba())return!0;const s=t!=="Offline";return(!this.options.ka||!s)&&(!e.docs.isEmpty()||e.hasCachedResults||t==="Offline")}Na(e){if(e.docChanges.length>0)return!0;const t=this.Oa&&this.Oa.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!t)&&this.options.includeMetadataChanges===!0}La(e){e=Uo.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.xa=!0,this.Ma.next(e)}ba(){return this.options.source!==jd.Cache}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Fv{constructor(e){this.key=e}}class Uv{constructor(e){this.key=e}}class FA{constructor(e,t){this.query=e,this.Ha=t,this.Ya=null,this.hasCachedResults=!1,this.current=!1,this.Za=Le(),this.mutatedKeys=Le(),this.Xa=ev(e),this.eu=new No(this.Xa)}get tu(){return this.Ha}nu(e,t){const s=t?t.ru:new fy,o=t?t.eu:this.eu;let u=t?t.mutatedKeys:this.mutatedKeys,h=o,m=!1;const g=this.query.limitType==="F"&&o.size===this.query.limit?o.last():null,_=this.query.limitType==="L"&&o.size===this.query.limit?o.first():null;if(e.inorderTraversal(((w,I)=>{const R=o.get(w),z=mc(this.query,I)?I:null,G=!!R&&this.mutatedKeys.has(R.key),Y=!!z&&(z.hasLocalMutations||this.mutatedKeys.has(z.key)&&z.hasCommittedMutations);let U=!1;R&&z?R.data.isEqual(z.data)?G!==Y&&(s.track({type:3,doc:z}),U=!0):this.iu(R,z)||(s.track({type:2,doc:z}),U=!0,(g&&this.Xa(z,g)>0||_&&this.Xa(z,_)<0)&&(m=!0)):!R&&z?(s.track({type:0,doc:z}),U=!0):R&&!z&&(s.track({type:1,doc:R}),U=!0,(g||_)&&(m=!0)),U&&(z?(h=h.add(z),u=Y?u.add(w):u.delete(w)):(h=h.delete(w),u=u.delete(w)))})),this.query.limit!==null)for(;h.size>this.query.limit;){const w=this.query.limitType==="F"?h.last():h.first();h=h.delete(w.key),u=u.delete(w.key),s.track({type:1,doc:w})}return{eu:h,ru:s,Ds:m,mutatedKeys:u}}iu(e,t){return e.hasLocalMutations&&t.hasCommittedMutations&&!t.hasLocalMutations}applyChanges(e,t,s,o){const u=this.eu;this.eu=e.eu,this.mutatedKeys=e.mutatedKeys;const h=e.ru.pa();h.sort(((w,I)=>(function(z,G){const Y=U=>{switch(U){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return ge(20277,{At:U})}};return Y(z)-Y(G)})(w.type,I.type)||this.Xa(w.doc,I.doc))),this.su(s),o=o!=null&&o;const m=t&&!o?this.ou():[],g=this.Za.size===0&&this.current&&!o?1:0,_=g!==this.Ya;return this.Ya=g,h.length!==0||_?{snapshot:new Uo(this.query,e.eu,u,h,e.mutatedKeys,g===0,_,!1,!!s&&s.resumeToken.approximateByteSize()>0),_u:m}:{_u:m}}va(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({eu:this.eu,ru:new fy,mutatedKeys:this.mutatedKeys,Ds:!1},!1)):{_u:[]}}au(e){return!this.Ha.has(e)&&!!this.eu.has(e)&&!this.eu.get(e).hasLocalMutations}su(e){e&&(e.addedDocuments.forEach((t=>this.Ha=this.Ha.add(t))),e.modifiedDocuments.forEach((t=>{})),e.removedDocuments.forEach((t=>this.Ha=this.Ha.delete(t))),this.current=e.current)}ou(){if(!this.current)return[];const e=this.Za;this.Za=Le(),this.eu.forEach((s=>{this.au(s.key)&&(this.Za=this.Za.add(s.key))}));const t=[];return e.forEach((s=>{this.Za.has(s)||t.push(new Uv(s))})),this.Za.forEach((s=>{e.has(s)||t.push(new Fv(s))})),t}uu(e){this.Ha=e.qs,this.Za=Le();const t=this.nu(e.documents);return this.applyChanges(t,!0)}cu(){return Uo.fromInitialDocuments(this.query,this.eu,this.mutatedKeys,this.Ya===0,this.hasCachedResults)}}const Df="SyncEngine";class UA{constructor(e,t,s){this.query=e,this.targetId=t,this.view=s}}class jA{constructor(e){this.key=e,this.lu=!1}}class zA{constructor(e,t,s,o,u,h){this.localStore=e,this.remoteStore=t,this.eventManager=s,this.sharedClientState=o,this.currentUser=u,this.maxConcurrentLimboResolutions=h,this.hu={},this.Pu=new Ms((m=>Z_(m)),pc),this.Tu=new Map,this.Iu=new Set,this.du=new ht(ye.comparator),this.Eu=new Map,this.Au=new vf,this.Ru={},this.Vu=new Map,this.mu=Fo.ur(),this.onlineState="Unknown",this.fu=void 0}get isPrimaryClient(){return this.fu===!0}}async function BA(i,e,t=!0){const s=Wv(i);let o;const u=s.Pu.get(e);return u?(s.sharedClientState.addLocalQueryTarget(u.targetId),o=u.view.cu()):o=await jv(s,e,t,!0),o}async function $A(i,e){const t=Wv(i);await jv(t,e,!0,!1)}async function jv(i,e,t,s){const o=await uA(i.localStore,wr(e)),u=o.targetId,h=i.sharedClientState.addLocalQueryTarget(u,t);let m;return s&&(m=await HA(i,e,u,h==="current",o.resumeToken)),i.isPrimaryClient&&t&&kv(i.remoteStore,o),m}async function HA(i,e,t,s,o){i.gu=(I,R,z)=>(async function(Y,U,Ee,he){let X=U.view.nu(Ee);X.Ds&&(X=await ay(Y.localStore,U.query,!1).then((({documents:N})=>U.view.nu(N,X))));const me=he&&he.targetChanges.get(U.targetId),qe=he&&he.targetMismatches.get(U.targetId)!=null,pe=U.view.applyChanges(X,Y.isPrimaryClient,me,qe);return yy(Y,U.targetId,pe._u),pe.snapshot})(i,I,R,z);const u=await ay(i.localStore,e,!0),h=new FA(e,u.qs),m=h.nu(u.documents),g=il.createSynthesizedTargetChangeForCurrentChange(t,s&&i.onlineState!=="Offline",o),_=h.applyChanges(m,i.isPrimaryClient,g);yy(i,t,_._u);const w=new UA(e,t,h);return i.Pu.set(e,w),i.Tu.has(t)?i.Tu.get(t).push(e):i.Tu.set(t,[e]),_.snapshot}async function WA(i,e,t){const s=Se(i),o=s.Pu.get(e),u=s.Tu.get(o.targetId);if(u.length>1)return s.Tu.set(o.targetId,u.filter((h=>!pc(h,e)))),void s.Pu.delete(e);s.isPrimaryClient?(s.sharedClientState.removeLocalQueryTarget(o.targetId),s.sharedClientState.isActiveQueryTarget(o.targetId)||await Fd(s.localStore,o.targetId,!1).then((()=>{s.sharedClientState.clearQueryState(o.targetId),t&&Sf(s.remoteStore,o.targetId),zd(s,o.targetId)})).catch(Ho)):(zd(s,o.targetId),await Fd(s.localStore,o.targetId,!0))}async function qA(i,e){const t=Se(i),s=t.Pu.get(e),o=t.Tu.get(s.targetId);t.isPrimaryClient&&o.length===1&&(t.sharedClientState.removeLocalQueryTarget(s.targetId),Sf(t.remoteStore,s.targetId))}async function GA(i,e,t){const s=eR(i);try{const o=await(function(h,m){const g=Se(h),_=rt.now(),w=m.reduce(((z,G)=>z.add(G.key)),Le());let I,R;return g.persistence.runTransaction("Locally write mutations","readwrite",(z=>{let G=ti(),Y=Le();return g.Os.getEntries(z,w).next((U=>{G=U,G.forEach(((Ee,he)=>{he.isValidDocument()||(Y=Y.add(Ee))}))})).next((()=>g.localDocuments.getOverlayedDocuments(z,G))).next((U=>{I=U;const Ee=[];for(const he of m){const X=h1(he,I.get(he.key).overlayedDocument);X!=null&&Ee.push(new Yi(he.key,X,q_(X.value.mapValue),nn.exists(!0)))}return g.mutationQueue.addMutationBatch(z,_,Ee,m)})).next((U=>{R=U;const Ee=U.applyToLocalDocumentSet(I,Y);return g.documentOverlayCache.saveOverlays(z,U.batchId,Ee)}))})).then((()=>({batchId:R.batchId,changes:nv(I)})))})(s.localStore,e);s.sharedClientState.addPendingMutation(o.batchId),(function(h,m,g){let _=h.Ru[h.currentUser.toKey()];_||(_=new ht(ke)),_=_.insert(m,g),h.Ru[h.currentUser.toKey()]=_})(s,o.batchId,t),await ol(s,o.changes),await Tc(s.remoteStore)}catch(o){const u=kf(o,"Failed to persist write");t.reject(u)}}async function zv(i,e){const t=Se(i);try{const s=await oA(t.localStore,e);e.targetChanges.forEach(((o,u)=>{const h=t.Eu.get(u);h&&(Be(o.addedDocuments.size+o.modifiedDocuments.size+o.removedDocuments.size<=1,22616),o.addedDocuments.size>0?h.lu=!0:o.modifiedDocuments.size>0?Be(h.lu,14607):o.removedDocuments.size>0&&(Be(h.lu,42227),h.lu=!1))})),await ol(t,s,e)}catch(s){await Ho(s)}}function gy(i,e,t){const s=Se(i);if(s.isPrimaryClient&&t===0||!s.isPrimaryClient&&t===1){const o=[];s.Pu.forEach(((u,h)=>{const m=h.view.va(e);m.snapshot&&o.push(m.snapshot)})),(function(h,m){const g=Se(h);g.onlineState=m;let _=!1;g.queries.forEach(((w,I)=>{for(const R of I.wa)R.va(m)&&(_=!0)})),_&&Nf(g)})(s.eventManager,e),o.length&&s.hu.J_(o),s.onlineState=e,s.isPrimaryClient&&s.sharedClientState.setOnlineState(e)}}async function KA(i,e,t){const s=Se(i);s.sharedClientState.updateQueryState(e,"rejected",t);const o=s.Eu.get(e),u=o&&o.key;if(u){let h=new ht(ye.comparator);h=h.insert(u,xt.newNoDocument(u,we.min()));const m=Le().add(u),g=new vc(we.min(),new Map,new ht(ke),h,m);await zv(s,g),s.du=s.du.remove(u),s.Eu.delete(e),Of(s)}else await Fd(s.localStore,e,!1).then((()=>zd(s,e,t))).catch(Ho)}async function QA(i,e){const t=Se(i),s=e.batch.batchId;try{const o=await sA(t.localStore,e);$v(t,s,null),Bv(t,s),t.sharedClientState.updateMutationState(s,"acknowledged"),await ol(t,o)}catch(o){await Ho(o)}}async function YA(i,e,t){const s=Se(i);try{const o=await(function(h,m){const g=Se(h);return g.persistence.runTransaction("Reject batch","readwrite-primary",(_=>{let w;return g.mutationQueue.lookupMutationBatch(_,m).next((I=>(Be(I!==null,37113),w=I.keys(),g.mutationQueue.removeMutationBatch(_,I)))).next((()=>g.mutationQueue.performConsistencyCheck(_))).next((()=>g.documentOverlayCache.removeOverlaysForBatchId(_,w,m))).next((()=>g.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(_,w))).next((()=>g.localDocuments.getDocuments(_,w)))}))})(s.localStore,e);$v(s,e,t),Bv(s,e),s.sharedClientState.updateMutationState(e,"rejected",t),await ol(s,o)}catch(o){await Ho(o)}}function Bv(i,e){(i.Vu.get(e)||[]).forEach((t=>{t.resolve()})),i.Vu.delete(e)}function $v(i,e,t){const s=Se(i);let o=s.Ru[s.currentUser.toKey()];if(o){const u=o.get(e);u&&(t?u.reject(t):u.resolve(),o=o.remove(e)),s.Ru[s.currentUser.toKey()]=o}}function zd(i,e,t=null){i.sharedClientState.removeLocalQueryTarget(e);for(const s of i.Tu.get(e))i.Pu.delete(s),t&&i.hu.pu(s,t);i.Tu.delete(e),i.isPrimaryClient&&i.Au.zr(e).forEach((s=>{i.Au.containsKey(s)||Hv(i,s)}))}function Hv(i,e){i.Iu.delete(e.path.canonicalString());const t=i.du.get(e);t!==null&&(Sf(i.remoteStore,t),i.du=i.du.remove(e),i.Eu.delete(t),Of(i))}function yy(i,e,t){for(const s of t)s instanceof Fv?(i.Au.addReference(s.key,e),XA(i,s)):s instanceof Uv?(ie(Df,"Document no longer in limbo: "+s.key),i.Au.removeReference(s.key,e),i.Au.containsKey(s.key)||Hv(i,s.key)):ge(19791,{yu:s})}function XA(i,e){const t=e.key,s=t.path.canonicalString();i.du.get(t)||i.Iu.has(s)||(ie(Df,"New document in limbo: "+t),i.Iu.add(s),Of(i))}function Of(i){for(;i.Iu.size>0&&i.du.size<i.maxConcurrentLimboResolutions;){const e=i.Iu.values().next().value;i.Iu.delete(e);const t=new ye(nt.fromString(e)),s=i.mu.next();i.Eu.set(s,new jA(t)),i.du=i.du.insert(t,s),kv(i.remoteStore,new Mi(wr(fc(t.path)),s,"TargetPurposeLimboResolution",cc.ue))}}async function ol(i,e,t){const s=Se(i),o=[],u=[],h=[];s.Pu.isEmpty()||(s.Pu.forEach(((m,g)=>{h.push(s.gu(g,e,t).then((_=>{var w;if((_||t)&&s.isPrimaryClient){const I=_?!_.fromCache:(w=t==null?void 0:t.targetChanges.get(g.targetId))===null||w===void 0?void 0:w.current;s.sharedClientState.updateQueryState(g.targetId,I?"current":"not-current")}if(_){o.push(_);const I=wf.Es(g.targetId,_);u.push(I)}})))})),await Promise.all(h),s.hu.J_(o),await(async function(g,_){const w=Se(g);try{await w.persistence.runTransaction("notifyLocalViewChanges","readwrite",(I=>$.forEach(_,(R=>$.forEach(R.Is,(z=>w.persistence.referenceDelegate.addReference(I,R.targetId,z))).next((()=>$.forEach(R.ds,(z=>w.persistence.referenceDelegate.removeReference(I,R.targetId,z)))))))))}catch(I){if(!Wo(I))throw I;ie(Tf,"Failed to update sequence numbers: "+I)}for(const I of _){const R=I.targetId;if(!I.fromCache){const z=w.Fs.get(R),G=z.snapshotVersion,Y=z.withLastLimboFreeSnapshotVersion(G);w.Fs=w.Fs.insert(R,Y)}}})(s.localStore,u))}async function JA(i,e){const t=Se(i);if(!t.currentUser.isEqual(e)){ie(Df,"User change. New user:",e.toKey());const s=await Rv(t.localStore,e);t.currentUser=e,(function(u,h){u.Vu.forEach((m=>{m.forEach((g=>{g.reject(new le(W.CANCELLED,h))}))})),u.Vu.clear()})(t,"'waitForPendingWrites' promise is rejected due to a user change."),t.sharedClientState.handleUserChange(e,s.removedBatchIds,s.addedBatchIds),await ol(t,s.Bs)}}function ZA(i,e){const t=Se(i),s=t.Eu.get(e);if(s&&s.lu)return Le().add(s.key);{let o=Le();const u=t.Tu.get(e);if(!u)return o;for(const h of u){const m=t.Pu.get(h);o=o.unionWith(m.view.tu)}return o}}function Wv(i){const e=Se(i);return e.remoteStore.remoteSyncer.applyRemoteEvent=zv.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=ZA.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=KA.bind(null,e),e.hu.J_=MA.bind(null,e.eventManager),e.hu.pu=bA.bind(null,e.eventManager),e}function eR(i){const e=Se(i);return e.remoteStore.remoteSyncer.applySuccessfulWrite=QA.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=YA.bind(null,e),e}class nc{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=Ec(e.databaseInfo.databaseId),this.sharedClientState=this.bu(e),this.persistence=this.Du(e),await this.persistence.start(),this.localStore=this.vu(e),this.gcScheduler=this.Cu(e,this.localStore),this.indexBackfillerScheduler=this.Fu(e,this.localStore)}Cu(e,t){return null}Fu(e,t){return null}vu(e){return iA(this.persistence,new tA,e.initialUser,this.serializer)}Du(e){return new Av(Ef.Vi,this.serializer)}bu(e){return new hA}async terminate(){var e,t;(e=this.gcScheduler)===null||e===void 0||e.stop(),(t=this.indexBackfillerScheduler)===null||t===void 0||t.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}nc.provider={build:()=>new nc};class tR extends nc{constructor(e){super(),this.cacheSizeBytes=e}Cu(e,t){Be(this.persistence.referenceDelegate instanceof ec,46915);const s=this.persistence.referenceDelegate.garbageCollector;return new j1(s,e.asyncQueue,t)}Du(e){const t=this.cacheSizeBytes!==void 0?fn.withCacheSize(this.cacheSizeBytes):fn.DEFAULT;return new Av((s=>ec.Vi(s,t)),this.serializer)}}class Bd{async initialize(e,t){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(t),this.remoteStore=this.createRemoteStore(t),this.eventManager=this.createEventManager(t),this.syncEngine=this.createSyncEngine(t,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=s=>gy(this.syncEngine,s,1),this.remoteStore.remoteSyncer.handleCredentialChange=JA.bind(null,this.syncEngine),await xA(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return(function(){return new LA})()}createDatastore(e){const t=Ec(e.databaseInfo.databaseId),s=(function(u){return new gA(u)})(e.databaseInfo);return(function(u,h,m,g){return new EA(u,h,m,g)})(e.authCredentials,e.appCheckCredentials,s,t)}createRemoteStore(e){return(function(s,o,u,h,m){return new TA(s,o,u,h,m)})(this.localStore,this.datastore,e.asyncQueue,(t=>gy(this.syncEngine,t,0)),(function(){return cy.C()?new cy:new dA})())}createSyncEngine(e,t){return(function(o,u,h,m,g,_,w){const I=new zA(o,u,h,m,g,_);return w&&(I.fu=!0),I})(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,t)}async terminate(){var e,t;await(async function(o){const u=Se(o);ie(Vs,"RemoteStore shutting down."),u.Ia.add(5),await sl(u),u.Ea.shutdown(),u.Aa.set("Unknown")})(this.remoteStore),(e=this.datastore)===null||e===void 0||e.terminate(),(t=this.eventManager)===null||t===void 0||t.terminate()}}Bd.provider={build:()=>new Bd};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class qv{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.xu(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.xu(this.observer.error,e):ei("Uncaught Error in snapshot listener:",e.toString()))}Ou(){this.muted=!0}xu(e,t){setTimeout((()=>{this.muted||e(t)}),0)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nR{constructor(e){this.datastore=e,this.readVersions=new Map,this.mutations=[],this.committed=!1,this.lastTransactionError=null,this.writtenDocs=new Set}async lookup(e){if(this.ensureCommitNotCalled(),this.mutations.length>0)throw this.lastTransactionError=new le(W.INVALID_ARGUMENT,"Firestore transactions require all reads to be executed before all writes."),this.lastTransactionError;const t=await(async function(o,u){const h=Se(o),m={documents:u.map((I=>Zu(h.serializer,I)))},g=await h.Jo("BatchGetDocuments",h.serializer.databaseId,nt.emptyPath(),m,u.length),_=new Map;g.forEach((I=>{const R=I1(h.serializer,I);_.set(R.key.toString(),R)}));const w=[];return u.forEach((I=>{const R=_.get(I.toString());Be(!!R,55234,{key:I}),w.push(R)})),w})(this.datastore,e);return t.forEach((s=>this.recordVersion(s))),t}set(e,t){this.write(t.toMutation(e,this.precondition(e))),this.writtenDocs.add(e.toString())}update(e,t){try{this.write(t.toMutation(e,this.preconditionForUpdate(e)))}catch(s){this.lastTransactionError=s}this.writtenDocs.add(e.toString())}delete(e){this.write(new _c(e,this.precondition(e))),this.writtenDocs.add(e.toString())}async commit(){if(this.ensureCommitNotCalled(),this.lastTransactionError)throw this.lastTransactionError;const e=this.readVersions;this.mutations.forEach((t=>{e.delete(t.key.toString())})),e.forEach(((t,s)=>{const o=ye.fromPath(s);this.mutations.push(new hv(o,this.precondition(o)))})),await(async function(s,o){const u=Se(s),h={writes:o.map((m=>Ev(u.serializer,m)))};await u.Wo("Commit",u.serializer.databaseId,nt.emptyPath(),h)})(this.datastore,this.mutations),this.committed=!0}recordVersion(e){let t;if(e.isFoundDocument())t=e.version;else{if(!e.isNoDocument())throw ge(50498,{Wu:e.constructor.name});t=we.min()}const s=this.readVersions.get(e.key.toString());if(s){if(!t.isEqual(s))throw new le(W.ABORTED,"Document version changed between two reads.")}else this.readVersions.set(e.key.toString(),t)}precondition(e){const t=this.readVersions.get(e.toString());return!this.writtenDocs.has(e.toString())&&t?t.isEqual(we.min())?nn.exists(!1):nn.updateTime(t):nn.none()}preconditionForUpdate(e){const t=this.readVersions.get(e.toString());if(!this.writtenDocs.has(e.toString())&&t){if(t.isEqual(we.min()))throw new le(W.INVALID_ARGUMENT,"Can't update a document that doesn't exist.");return nn.updateTime(t)}return nn.exists(!0)}write(e){this.ensureCommitNotCalled(),this.mutations.push(e)}ensureCommitNotCalled(){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rR{constructor(e,t,s,o,u){this.asyncQueue=e,this.datastore=t,this.options=s,this.updateFunction=o,this.deferred=u,this.Gu=s.maxAttempts,this.F_=new If(this.asyncQueue,"transaction_retry")}zu(){this.Gu-=1,this.ju()}ju(){this.F_.g_((async()=>{const e=new nR(this.datastore),t=this.Ju(e);t&&t.then((s=>{this.asyncQueue.enqueueAndForget((()=>e.commit().then((()=>{this.deferred.resolve(s)})).catch((o=>{this.Hu(o)}))))})).catch((s=>{this.Hu(s)}))}))}Ju(e){try{const t=this.updateFunction(e);return!nl(t)&&t.catch&&t.then?t:(this.deferred.reject(Error("Transaction callback must return a Promise")),null)}catch(t){return this.deferred.reject(t),null}}Hu(e){this.Gu>0&&this.Yu(e)?(this.Gu-=1,this.asyncQueue.enqueueAndForget((()=>(this.ju(),Promise.resolve())))):this.deferred.reject(e)}Yu(e){if(e.name==="FirebaseError"){const t=e.code;return t==="aborted"||t==="failed-precondition"||t==="already-exists"||!dv(t)}return!1}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ki="FirestoreClient";class iR{constructor(e,t,s,o,u){this.authCredentials=e,this.appCheckCredentials=t,this.asyncQueue=s,this.databaseInfo=o,this.user=Gt.UNAUTHENTICATED,this.clientId=lf.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=u,this.authCredentials.start(s,(async h=>{ie(Ki,"Received user=",h.uid),await this.authCredentialListener(h),this.user=h})),this.appCheckCredentials.start(s,(h=>(ie(Ki,"Received new app check token=",h),this.appCheckCredentialListener(h,this.user))))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this.databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new Xr;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted((async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(t){const s=kf(t,"Failed to shutdown persistence");e.reject(s)}})),e.promise}}async function yd(i,e){i.asyncQueue.verifyOperationInProgress(),ie(Ki,"Initializing OfflineComponentProvider");const t=i.configuration;await e.initialize(t);let s=t.initialUser;i.setCredentialChangeListener((async o=>{s.isEqual(o)||(await Rv(e.localStore,o),s=o)})),e.persistence.setDatabaseDeletedListener((()=>{Bi("Terminating Firestore due to IndexedDb database deletion"),i.terminate().then((()=>{ie("Terminating Firestore due to IndexedDb database deletion completed successfully")})).catch((o=>{Bi("Terminating Firestore due to IndexedDb database deletion failed",o)}))})),i._offlineComponents=e}async function _y(i,e){i.asyncQueue.verifyOperationInProgress();const t=await sR(i);ie(Ki,"Initializing OnlineComponentProvider"),await e.initialize(t,i.configuration),i.setCredentialChangeListener((s=>dy(e.remoteStore,s))),i.setAppCheckTokenChangeListener(((s,o)=>dy(e.remoteStore,o))),i._onlineComponents=e}async function sR(i){if(!i._offlineComponents)if(i._uninitializedComponentsProvider){ie(Ki,"Using user provided OfflineComponentProvider");try{await yd(i,i._uninitializedComponentsProvider._offline)}catch(e){const t=e;if(!(function(o){return o.name==="FirebaseError"?o.code===W.FAILED_PRECONDITION||o.code===W.UNIMPLEMENTED:!(typeof DOMException<"u"&&o instanceof DOMException)||o.code===22||o.code===20||o.code===11})(t))throw t;Bi("Error using user provided cache. Falling back to memory cache: "+t),await yd(i,new nc)}}else ie(Ki,"Using default OfflineComponentProvider"),await yd(i,new tR(void 0));return i._offlineComponents}async function xf(i){return i._onlineComponents||(i._uninitializedComponentsProvider?(ie(Ki,"Using user provided OnlineComponentProvider"),await _y(i,i._uninitializedComponentsProvider._online)):(ie(Ki,"Using default OnlineComponentProvider"),await _y(i,new Bd))),i._onlineComponents}function oR(i){return xf(i).then((e=>e.syncEngine))}function aR(i){return xf(i).then((e=>e.datastore))}async function $d(i){const e=await xf(i),t=e.eventManager;return t.onListen=BA.bind(null,e.syncEngine),t.onUnlisten=WA.bind(null,e.syncEngine),t.onFirstRemoteStoreListen=$A.bind(null,e.syncEngine),t.onLastRemoteStoreUnlisten=qA.bind(null,e.syncEngine),t}function lR(i,e,t={}){const s=new Xr;return i.asyncQueue.enqueueAndForget((async()=>(function(u,h,m,g,_){const w=new qv({next:R=>{w.Ou(),h.enqueueAndForget((()=>Mv(u,I)));const z=R.docs.has(m);!z&&R.fromCache?_.reject(new le(W.UNAVAILABLE,"Failed to get document because the client is offline.")):z&&R.fromCache&&g&&g.source==="server"?_.reject(new le(W.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):_.resolve(R)},error:R=>_.reject(R)}),I=new bv(fc(m.path),w,{includeMetadataChanges:!0,ka:!0});return Lv(u,I)})(await $d(i),i.asyncQueue,e,t,s))),s.promise}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Gv(i){const e={};return i.timeoutSeconds!==void 0&&(e.timeoutSeconds=i.timeoutSeconds),e}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const vy=new Map;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Kv="firestore.googleapis.com",Ey=!0;class wy{constructor(e){var t,s;if(e.host===void 0){if(e.ssl!==void 0)throw new le(W.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host=Kv,this.ssl=Ey}else this.host=e.host,this.ssl=(t=e.ssl)!==null&&t!==void 0?t:Ey;if(this.isUsingEmulator=e.emulatorOptions!==void 0,this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e.cacheSizeBytes===void 0)this.cacheSizeBytes=Sv;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<F1)throw new le(W.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}IS("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=Gv((s=e.experimentalLongPollingOptions)!==null&&s!==void 0?s:{}),(function(u){if(u.timeoutSeconds!==void 0){if(isNaN(u.timeoutSeconds))throw new le(W.INVALID_ARGUMENT,`invalid long polling timeout: ${u.timeoutSeconds} (must not be NaN)`);if(u.timeoutSeconds<5)throw new le(W.INVALID_ARGUMENT,`invalid long polling timeout: ${u.timeoutSeconds} (minimum allowed value is 5)`);if(u.timeoutSeconds>30)throw new le(W.INVALID_ARGUMENT,`invalid long polling timeout: ${u.timeoutSeconds} (maximum allowed value is 30)`)}})(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&(function(s,o){return s.timeoutSeconds===o.timeoutSeconds})(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams}}class Vf{constructor(e,t,s,o){this._authCredentials=e,this._appCheckCredentials=t,this._databaseId=s,this._app=o,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new wy({}),this._settingsFrozen=!1,this._emulatorOptions={},this._terminateTask="notTerminated"}get app(){if(!this._app)throw new le(W.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new le(W.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new wy(e),this._emulatorOptions=e.emulatorOptions||{},e.credentials!==void 0&&(this._authCredentials=(function(s){if(!s)return new fS;switch(s.type){case"firstParty":return new yS(s.sessionIndex||"0",s.iamToken||null,s.authTokenFactory||null);case"provider":return s.client;default:throw new le(W.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}})(e.credentials))}_getSettings(){return this._settings}_getEmulatorOptions(){return this._emulatorOptions}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return(function(t){const s=vy.get(t);s&&(ie("ComponentProvider","Removing Datastore"),vy.delete(t),s.terminate())})(this),Promise.resolve()}}function uR(i,e,t,s={}){var o;i=Er(i,Vf);const u=jo(e),h=i._getSettings(),m=Object.assign(Object.assign({},h),{emulatorOptions:i._getEmulatorOptions()}),g=`${e}:${t}`;u&&($y(`https://${g}`),Hy("Firestore",!0)),h.host!==Kv&&h.host!==g&&Bi("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used.");const _=Object.assign(Object.assign({},h),{host:g,ssl:u,emulatorOptions:s});if(!Ns(_,m)&&(i._setSettings(_),s.mockUserToken)){let w,I;if(typeof s.mockUserToken=="string")w=s.mockUserToken,I=Gt.MOCK_USER;else{w=Fw(s.mockUserToken,(o=i._app)===null||o===void 0?void 0:o.options.projectId);const R=s.mockUserToken.sub||s.mockUserToken.user_id;if(!R)throw new le(W.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");I=new Gt(R)}i._authCredentials=new pS(new V_(w,I))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ic{constructor(e,t,s){this.converter=t,this._query=s,this.type="query",this.firestore=e}withConverter(e){return new Ic(this.firestore,e,this._query)}}class wt{constructor(e,t,s){this.converter=t,this._key=s,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new Qa(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new wt(this.firestore,e,this._key)}toJSON(){return{type:wt._jsonSchemaVersion,referencePath:this._key.toString()}}static fromJSON(e,t,s){if(tl(t,wt._jsonSchema))return new wt(e,s||null,new ye(nt.fromString(t.referencePath)))}}wt._jsonSchemaVersion="firestore/documentReference/1.0",wt._jsonSchema={type:Et("string",wt._jsonSchemaVersion),referencePath:Et("string")};class Qa extends Ic{constructor(e,t,s){super(e,t,fc(s)),this._path=s,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new wt(this.firestore,null,new ye(e))}withConverter(e){return new Qa(this.firestore,e,this._path)}}function Sc(i,e,...t){if(i=jt(i),arguments.length===1&&(e=lf.newId()),TS("doc","path",e),i instanceof Vf){const s=nt.fromString(e,...t);return Lg(s),new wt(i,null,new ye(s))}{if(!(i instanceof wt||i instanceof Qa))throw new le(W.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const s=i._path.child(nt.fromString(e,...t));return Lg(s),new wt(i.firestore,i instanceof Qa?i.converter:null,new ye(s))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ty="AsyncQueue";class Iy{constructor(e=Promise.resolve()){this.Zu=[],this.Xu=!1,this.ec=[],this.tc=null,this.nc=!1,this.rc=!1,this.sc=[],this.F_=new If(this,"async_queue_retry"),this.oc=()=>{const s=gd();s&&ie(Ty,"Visibility state changed to "+s.visibilityState),this.F_.y_()},this._c=e;const t=gd();t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",this.oc)}get isShuttingDown(){return this.Xu}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.ac(),this.uc(e)}enterRestrictedMode(e){if(!this.Xu){this.Xu=!0,this.rc=e||!1;const t=gd();t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",this.oc)}}enqueue(e){if(this.ac(),this.Xu)return new Promise((()=>{}));const t=new Xr;return this.uc((()=>this.Xu&&this.rc?Promise.resolve():(e().then(t.resolve,t.reject),t.promise))).then((()=>t.promise))}enqueueRetryable(e){this.enqueueAndForget((()=>(this.Zu.push(e),this.cc())))}async cc(){if(this.Zu.length!==0){try{await this.Zu[0](),this.Zu.shift(),this.F_.reset()}catch(e){if(!Wo(e))throw e;ie(Ty,"Operation failed with retryable error: "+e)}this.Zu.length>0&&this.F_.g_((()=>this.cc()))}}uc(e){const t=this._c.then((()=>(this.nc=!0,e().catch((s=>{throw this.tc=s,this.nc=!1,ei("INTERNAL UNHANDLED ERROR: ",Sy(s)),s})).then((s=>(this.nc=!1,s))))));return this._c=t,t}enqueueAfterDelay(e,t,s){this.ac(),this.sc.indexOf(e)>-1&&(t=0);const o=Pf.createAndSchedule(this,e,t,s,(u=>this.lc(u)));return this.ec.push(o),o}ac(){this.tc&&ge(47125,{hc:Sy(this.tc)})}verifyOperationInProgress(){}async Pc(){let e;do e=this._c,await e;while(e!==this._c)}Tc(e){for(const t of this.ec)if(t.timerId===e)return!0;return!1}Ic(e){return this.Pc().then((()=>{this.ec.sort(((t,s)=>t.targetTimeMs-s.targetTimeMs));for(const t of this.ec)if(t.skipDelay(),e!=="all"&&t.timerId===e)break;return this.Pc()}))}dc(e){this.sc.push(e)}lc(e){const t=this.ec.indexOf(e);this.ec.splice(t,1)}}function Sy(i){let e=i.message||"";return i.stack&&(e=i.stack.includes(i.message)?i.stack:i.message+`
`+i.stack),e}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ay(i){return(function(t,s){if(typeof t!="object"||t===null)return!1;const o=t;for(const u of s)if(u in o&&typeof o[u]=="function")return!0;return!1})(i,["next","error","complete"])}class Ls extends Vf{constructor(e,t,s,o){super(e,t,s,o),this.type="firestore",this._queue=new Iy,this._persistenceKey=(o==null?void 0:o.name)||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new Iy(e),this._firestoreClient=void 0,await e}}}function cR(i,e){const t=typeof i=="object"?i:Ky(),s=typeof i=="string"?i:e,o=Kd(t,"firestore").getImmediate({identifier:s});if(!o._initialized){const u=Mw("firestore");u&&uR(o,...u)}return o}function Ac(i){if(i._terminated)throw new le(W.FAILED_PRECONDITION,"The client has already been terminated.");return i._firestoreClient||hR(i),i._firestoreClient}function hR(i){var e,t,s;const o=i._freezeSettings(),u=(function(m,g,_,w){return new VS(m,g,_,w.host,w.ssl,w.experimentalForceLongPolling,w.experimentalAutoDetectLongPolling,Gv(w.experimentalLongPollingOptions),w.useFetchStreams,w.isUsingEmulator)})(i._databaseId,((e=i._app)===null||e===void 0?void 0:e.options.appId)||"",i._persistenceKey,o);i._componentsProvider||!((t=o.localCache)===null||t===void 0)&&t._offlineComponentProvider&&(!((s=o.localCache)===null||s===void 0)&&s._onlineComponentProvider)&&(i._componentsProvider={_offline:o.localCache._offlineComponentProvider,_online:o.localCache._onlineComponentProvider}),i._firestoreClient=new iR(i._authCredentials,i._appCheckCredentials,i._queue,u,i._componentsProvider&&(function(m){const g=m==null?void 0:m._online.build();return{_offline:m==null?void 0:m._offline.build(g),_online:g}})(i._componentsProvider))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class In{constructor(e){this._byteString=e}static fromBase64String(e){try{return new In(zt.fromBase64String(e))}catch(t){throw new le(W.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+t)}}static fromUint8Array(e){return new In(zt.fromUint8Array(e))}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+")"}isEqual(e){return this._byteString.isEqual(e._byteString)}toJSON(){return{type:In._jsonSchemaVersion,bytes:this.toBase64()}}static fromJSON(e){if(tl(e,In._jsonSchema))return In.fromBase64String(e.bytes)}}In._jsonSchemaVersion="firestore/bytes/1.0",In._jsonSchema={type:Et("string",In._jsonSchemaVersion),bytes:Et("string")};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Rc{constructor(...e){for(let t=0;t<e.length;++t)if(e[t].length===0)throw new le(W.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new Ut(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Cc{constructor(e){this._methodName=e}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Tr{constructor(e,t){if(!isFinite(e)||e<-90||e>90)throw new le(W.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(t)||t<-180||t>180)throw new le(W.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+t);this._lat=e,this._long=t}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}_compareTo(e){return ke(this._lat,e._lat)||ke(this._long,e._long)}toJSON(){return{latitude:this._lat,longitude:this._long,type:Tr._jsonSchemaVersion}}static fromJSON(e){if(tl(e,Tr._jsonSchema))return new Tr(e.latitude,e.longitude)}}Tr._jsonSchemaVersion="firestore/geoPoint/1.0",Tr._jsonSchema={type:Et("string",Tr._jsonSchemaVersion),latitude:Et("number"),longitude:Et("number")};/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ir{constructor(e){this._values=(e||[]).map((t=>t))}toArray(){return this._values.map((e=>e))}isEqual(e){return(function(s,o){if(s.length!==o.length)return!1;for(let u=0;u<s.length;++u)if(s[u]!==o[u])return!1;return!0})(this._values,e._values)}toJSON(){return{type:Ir._jsonSchemaVersion,vectorValues:this._values}}static fromJSON(e){if(tl(e,Ir._jsonSchema)){if(Array.isArray(e.vectorValues)&&e.vectorValues.every((t=>typeof t=="number")))return new Ir(e.vectorValues);throw new le(W.INVALID_ARGUMENT,"Expected 'vectorValues' field to be a number array")}}}Ir._jsonSchemaVersion="firestore/vectorValue/1.0",Ir._jsonSchema={type:Et("string",Ir._jsonSchemaVersion),vectorValues:Et("object")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const dR=/^__.*__$/;class fR{constructor(e,t,s){this.data=e,this.fieldMask=t,this.fieldTransforms=s}toMutation(e,t){return this.fieldMask!==null?new Yi(e,this.data,this.fieldMask,t,this.fieldTransforms):new rl(e,this.data,t,this.fieldTransforms)}}class Qv{constructor(e,t,s){this.data=e,this.fieldMask=t,this.fieldTransforms=s}toMutation(e,t){return new Yi(e,this.data,this.fieldMask,t,this.fieldTransforms)}}function Yv(i){switch(i){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw ge(40011,{Ec:i})}}class Lf{constructor(e,t,s,o,u,h){this.settings=e,this.databaseId=t,this.serializer=s,this.ignoreUndefinedProperties=o,u===void 0&&this.Ac(),this.fieldTransforms=u||[],this.fieldMask=h||[]}get path(){return this.settings.path}get Ec(){return this.settings.Ec}Rc(e){return new Lf(Object.assign(Object.assign({},this.settings),e),this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}Vc(e){var t;const s=(t=this.path)===null||t===void 0?void 0:t.child(e),o=this.Rc({path:s,mc:!1});return o.fc(e),o}gc(e){var t;const s=(t=this.path)===null||t===void 0?void 0:t.child(e),o=this.Rc({path:s,mc:!1});return o.Ac(),o}yc(e){return this.Rc({path:void 0,mc:!0})}wc(e){return rc(e,this.settings.methodName,this.settings.Sc||!1,this.path,this.settings.bc)}contains(e){return this.fieldMask.find((t=>e.isPrefixOf(t)))!==void 0||this.fieldTransforms.find((t=>e.isPrefixOf(t.field)))!==void 0}Ac(){if(this.path)for(let e=0;e<this.path.length;e++)this.fc(this.path.get(e))}fc(e){if(e.length===0)throw this.wc("Document fields must not be empty");if(Yv(this.Ec)&&dR.test(e))throw this.wc('Document fields cannot begin and end with "__"')}}class pR{constructor(e,t,s){this.databaseId=e,this.ignoreUndefinedProperties=t,this.serializer=s||Ec(e)}Dc(e,t,s,o=!1){return new Lf({Ec:e,methodName:t,bc:s,path:Ut.emptyPath(),mc:!1,Sc:o},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function Xv(i){const e=i._freezeSettings(),t=Ec(i._databaseId);return new pR(i._databaseId,!!e.ignoreUndefinedProperties,t)}function Jv(i,e,t,s,o,u={}){const h=i.Dc(u.merge||u.mergeFields?2:0,e,t,o);bf("Data must be an object, but it was:",h,s);const m=Zv(s,h);let g,_;if(u.merge)g=new Sn(h.fieldMask),_=h.fieldTransforms;else if(u.mergeFields){const w=[];for(const I of u.mergeFields){const R=Hd(e,I,t);if(!h.contains(R))throw new le(W.INVALID_ARGUMENT,`Field '${R}' is specified in your field mask but missing from your input data.`);tE(w,R)||w.push(R)}g=new Sn(w),_=h.fieldTransforms.filter((I=>g.covers(I.field)))}else g=null,_=h.fieldTransforms;return new fR(new tn(m),g,_)}class Pc extends Cc{_toFieldTransform(e){if(e.Ec!==2)throw e.Ec===1?e.wc(`${this._methodName}() can only appear at the top level of your update data`):e.wc(`${this._methodName}() cannot be used with set() unless you pass {merge:true}`);return e.fieldMask.push(e.path),null}isEqual(e){return e instanceof Pc}}class Mf extends Cc{_toFieldTransform(e){return new a1(e.path,new qa)}isEqual(e){return e instanceof Mf}}function mR(i,e,t,s){const o=i.Dc(1,e,t);bf("Data must be an object, but it was:",o,s);const u=[],h=tn.empty();Qi(s,((g,_)=>{const w=Ff(e,g,t);_=jt(_);const I=o.gc(w);if(_ instanceof Pc)u.push(w);else{const R=kc(_,I);R!=null&&(u.push(w),h.set(w,R))}}));const m=new Sn(u);return new Qv(h,m,o.fieldTransforms)}function gR(i,e,t,s,o,u){const h=i.Dc(1,e,t),m=[Hd(e,s,t)],g=[o];if(u.length%2!=0)throw new le(W.INVALID_ARGUMENT,`Function ${e}() needs to be called with an even number of arguments that alternate between field names and values.`);for(let R=0;R<u.length;R+=2)m.push(Hd(e,u[R])),g.push(u[R+1]);const _=[],w=tn.empty();for(let R=m.length-1;R>=0;--R)if(!tE(_,m[R])){const z=m[R];let G=g[R];G=jt(G);const Y=h.gc(z);if(G instanceof Pc)_.push(z);else{const U=kc(G,Y);U!=null&&(_.push(z),w.set(z,U))}}const I=new Sn(_);return new Qv(w,I,h.fieldTransforms)}function kc(i,e){if(eE(i=jt(i)))return bf("Unsupported field value:",e,i),Zv(i,e);if(i instanceof Cc)return(function(s,o){if(!Yv(o.Ec))throw o.wc(`${s._methodName}() can only be used with update() and set()`);if(!o.path)throw o.wc(`${s._methodName}() is not currently supported inside arrays`);const u=s._toFieldTransform(o);u&&o.fieldTransforms.push(u)})(i,e),null;if(i===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),i instanceof Array){if(e.settings.mc&&e.Ec!==4)throw e.wc("Nested arrays are not supported");return(function(s,o){const u=[];let h=0;for(const m of s){let g=kc(m,o.yc(h));g==null&&(g={nullValue:"NULL_VALUE"}),u.push(g),h++}return{arrayValue:{values:u}}})(i,e)}return(function(s,o){if((s=jt(s))===null)return{nullValue:"NULL_VALUE"};if(typeof s=="number")return i1(o.serializer,s);if(typeof s=="boolean")return{booleanValue:s};if(typeof s=="string")return{stringValue:s};if(s instanceof Date){const u=rt.fromDate(s);return{timestampValue:Ju(o.serializer,u)}}if(s instanceof rt){const u=new rt(s.seconds,1e3*Math.floor(s.nanoseconds/1e3));return{timestampValue:Ju(o.serializer,u)}}if(s instanceof Tr)return{geoPointValue:{latitude:s.latitude,longitude:s.longitude}};if(s instanceof In)return{bytesValue:gv(o.serializer,s._byteString)};if(s instanceof wt){const u=o.databaseId,h=s.firestore._databaseId;if(!h.isEqual(u))throw o.wc(`Document reference is for database ${h.projectId}/${h.database} but should be for database ${u.projectId}/${u.database}`);return{referenceValue:_f(s.firestore._databaseId||o.databaseId,s._key.path)}}if(s instanceof Ir)return(function(h,m){return{mapValue:{fields:{[H_]:{stringValue:W_},[Ku]:{arrayValue:{values:h.toArray().map((_=>{if(typeof _!="number")throw m.wc("VectorValues must only contain numeric values.");return mf(m.serializer,_)}))}}}}}})(s,o);throw o.wc(`Unsupported field value: ${uf(s)}`)})(i,e)}function Zv(i,e){const t={};return F_(i)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):Qi(i,((s,o)=>{const u=kc(o,e.Vc(s));u!=null&&(t[s]=u)})),{mapValue:{fields:t}}}function eE(i){return!(typeof i!="object"||i===null||i instanceof Array||i instanceof Date||i instanceof rt||i instanceof Tr||i instanceof In||i instanceof wt||i instanceof Cc||i instanceof Ir)}function bf(i,e,t){if(!eE(t)||!M_(t)){const s=uf(t);throw s==="an object"?e.wc(i+" a custom object"):e.wc(i+" "+s)}}function Hd(i,e,t){if((e=jt(e))instanceof Rc)return e._internalPath;if(typeof e=="string")return Ff(i,e);throw rc("Field path arguments must be of type string or ",i,!1,void 0,t)}const yR=new RegExp("[~\\*/\\[\\]]");function Ff(i,e,t){if(e.search(yR)>=0)throw rc(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,i,!1,void 0,t);try{return new Rc(...e.split("."))._internalPath}catch{throw rc(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,i,!1,void 0,t)}}function rc(i,e,t,s,o){const u=s&&!s.isEmpty(),h=o!==void 0;let m=`Function ${e}() called with invalid data`;t&&(m+=" (via `toFirestore()`)"),m+=". ";let g="";return(u||h)&&(g+=" (found",u&&(g+=` in field ${s}`),h&&(g+=` in document ${o}`),g+=")"),new le(W.INVALID_ARGUMENT,m+i+g)}function tE(i,e){return i.some((t=>t.isEqual(e)))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ic{constructor(e,t,s,o,u){this._firestore=e,this._userDataWriter=t,this._key=s,this._document=o,this._converter=u}get id(){return this._key.path.lastSegment()}get ref(){return new wt(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new _R(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}get(e){if(this._document){const t=this._document.data.field(nE("DocumentSnapshot.get",e));if(t!==null)return this._userDataWriter.convertValue(t)}}}class _R extends ic{data(){return super.data()}}function nE(i,e){return typeof e=="string"?Ff(i,e):e instanceof Rc?e._internalPath:e._delegate._internalPath}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vR(i){if(i.limitType==="L"&&i.explicitOrderBy.length===0)throw new le(W.UNIMPLEMENTED,"limitToLast() queries require specifying at least one orderBy() clause")}class rE{convertValue(e,t="none"){switch(qi(e)){case 0:return null;case 1:return e.booleanValue;case 2:return gt(e.integerValue||e.doubleValue);case 3:return this.convertTimestamp(e.timestampValue);case 4:return this.convertServerTimestamp(e,t);case 5:return e.stringValue;case 6:return this.convertBytes(Wi(e.bytesValue));case 7:return this.convertReference(e.referenceValue);case 8:return this.convertGeoPoint(e.geoPointValue);case 9:return this.convertArray(e.arrayValue,t);case 11:return this.convertObject(e.mapValue,t);case 10:return this.convertVectorValue(e.mapValue);default:throw ge(62114,{value:e})}}convertObject(e,t){return this.convertObjectMap(e.fields,t)}convertObjectMap(e,t="none"){const s={};return Qi(e,((o,u)=>{s[o]=this.convertValue(u,t)})),s}convertVectorValue(e){var t,s,o;const u=(o=(s=(t=e.fields)===null||t===void 0?void 0:t[Ku].arrayValue)===null||s===void 0?void 0:s.values)===null||o===void 0?void 0:o.map((h=>gt(h.doubleValue)));return new Ir(u)}convertGeoPoint(e){return new Tr(gt(e.latitude),gt(e.longitude))}convertArray(e,t){return(e.values||[]).map((s=>this.convertValue(s,t)))}convertServerTimestamp(e,t){switch(t){case"previous":const s=hc(e);return s==null?null:this.convertValue(s,t);case"estimate":return this.convertTimestamp($a(e));default:return null}}convertTimestamp(e){const t=Hi(e);return new rt(t.seconds,t.nanos)}convertDocumentKey(e,t){const s=nt.fromString(e);Be(Iv(s),9688,{name:e});const o=new Ha(s.get(1),s.get(3)),u=new ye(s.popFirst(5));return o.isEqual(t)||ei(`Document ${u} contains a document reference within a different database (${o.projectId}/${o.database}) which is not supported. It will be treated as a reference in the current database (${t.projectId}/${t.database}) instead.`),u}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function iE(i,e,t){let s;return s=i?t&&(t.merge||t.mergeFields)?i.toFirestore(e,t):i.toFirestore(e):e,s}class ER extends rE{constructor(e){super(),this.firestore=e}convertBytes(e){return new In(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new wt(this.firestore,null,t)}}class Ro{constructor(e,t){this.hasPendingWrites=e,this.fromCache=t}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class zi extends ic{constructor(e,t,s,o,u,h){super(e,t,s,o,h),this._firestore=e,this._firestoreImpl=e,this.metadata=u}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const t=new bu(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(t,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,t={}){if(this._document){const s=this._document.data.field(nE("DocumentSnapshot.get",e));if(s!==null)return this._userDataWriter.convertValue(s,t.serverTimestamps)}}toJSON(){if(this.metadata.hasPendingWrites)throw new le(W.FAILED_PRECONDITION,"DocumentSnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e=this._document,t={};return t.type=zi._jsonSchemaVersion,t.bundle="",t.bundleSource="DocumentSnapshot",t.bundleName=this._key.toString(),!e||!e.isValidDocument()||!e.isFoundDocument()?t:(this._userDataWriter.convertObjectMap(e.data.value.mapValue.fields,"previous"),t.bundle=(this._firestore,this.ref.path,"NOT SUPPORTED"),t)}}zi._jsonSchemaVersion="firestore/documentSnapshot/1.0",zi._jsonSchema={type:Et("string",zi._jsonSchemaVersion),bundleSource:Et("string","DocumentSnapshot"),bundleName:Et("string"),bundle:Et("string")};class bu extends zi{data(e={}){return super.data(e)}}class Do{constructor(e,t,s,o){this._firestore=e,this._userDataWriter=t,this._snapshot=o,this.metadata=new Ro(o.hasPendingWrites,o.fromCache),this.query=s}get docs(){const e=[];return this.forEach((t=>e.push(t))),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,t){this._snapshot.docs.forEach((s=>{e.call(t,new bu(this._firestore,this._userDataWriter,s.key,s,new Ro(this._snapshot.mutatedKeys.has(s.key),this._snapshot.fromCache),this.query.converter))}))}docChanges(e={}){const t=!!e.includeMetadataChanges;if(t&&this._snapshot.excludesMetadataChanges)throw new le(W.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===t||(this._cachedChanges=(function(o,u){if(o._snapshot.oldDocs.isEmpty()){let h=0;return o._snapshot.docChanges.map((m=>{const g=new bu(o._firestore,o._userDataWriter,m.doc.key,m.doc,new Ro(o._snapshot.mutatedKeys.has(m.doc.key),o._snapshot.fromCache),o.query.converter);return m.doc,{type:"added",doc:g,oldIndex:-1,newIndex:h++}}))}{let h=o._snapshot.oldDocs;return o._snapshot.docChanges.filter((m=>u||m.type!==3)).map((m=>{const g=new bu(o._firestore,o._userDataWriter,m.doc.key,m.doc,new Ro(o._snapshot.mutatedKeys.has(m.doc.key),o._snapshot.fromCache),o.query.converter);let _=-1,w=-1;return m.type!==0&&(_=h.indexOf(m.doc.key),h=h.delete(m.doc.key)),m.type!==1&&(h=h.add(m.doc),w=h.indexOf(m.doc.key)),{type:wR(m.type),doc:g,oldIndex:_,newIndex:w}}))}})(this,t),this._cachedChangesIncludeMetadataChanges=t),this._cachedChanges}toJSON(){if(this.metadata.hasPendingWrites)throw new le(W.FAILED_PRECONDITION,"QuerySnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e={};e.type=Do._jsonSchemaVersion,e.bundleSource="QuerySnapshot",e.bundleName=lf.newId(),this._firestore._databaseId.database,this._firestore._databaseId.projectId;const t=[],s=[],o=[];return this.docs.forEach((u=>{u._document!==null&&(t.push(u._document),s.push(this._userDataWriter.convertObjectMap(u._document.data.value.mapValue.fields,"previous")),o.push(u.ref.path))})),e.bundle=(this._firestore,this.query._query,e.bundleName,"NOT SUPPORTED"),e}}function wR(i){switch(i){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return ge(61501,{type:i})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function sE(i){i=Er(i,wt);const e=Er(i.firestore,Ls);return lR(Ac(e),i._key).then((t=>aE(e,i,t)))}Do._jsonSchemaVersion="firestore/querySnapshot/1.0",Do._jsonSchema={type:Et("string",Do._jsonSchemaVersion),bundleSource:Et("string","QuerySnapshot"),bundleName:Et("string"),bundle:Et("string")};class Uf extends rE{constructor(e){super(),this.firestore=e}convertBytes(e){return new In(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new wt(this.firestore,null,t)}}function TR(i,e,t){i=Er(i,wt);const s=Er(i.firestore,Ls),o=iE(i.converter,e,t);return oE(s,[Jv(Xv(s),"setDoc",i._key,o,i.converter!==null,t).toMutation(i._key,nn.none())])}function IR(i){return oE(Er(i.firestore,Ls),[new _c(i._key,nn.none())])}function SR(i,...e){var t,s,o;i=jt(i);let u={includeMetadataChanges:!1,source:"default"},h=0;typeof e[h]!="object"||Ay(e[h])||(u=e[h++]);const m={includeMetadataChanges:u.includeMetadataChanges,source:u.source};if(Ay(e[h])){const I=e[h];e[h]=(t=I.next)===null||t===void 0?void 0:t.bind(I),e[h+1]=(s=I.error)===null||s===void 0?void 0:s.bind(I),e[h+2]=(o=I.complete)===null||o===void 0?void 0:o.bind(I)}let g,_,w;if(i instanceof wt)_=Er(i.firestore,Ls),w=fc(i._key.path),g={next:I=>{e[h]&&e[h](aE(_,i,I))},error:e[h+1],complete:e[h+2]};else{const I=Er(i,Ic);_=Er(I.firestore,Ls),w=I._query;const R=new Uf(_);g={next:z=>{e[h]&&e[h](new Do(_,R,I,z))},error:e[h+1],complete:e[h+2]},vR(i._query)}return(function(R,z,G,Y){const U=new qv(Y),Ee=new bv(z,U,G);return R.asyncQueue.enqueueAndForget((async()=>Lv(await $d(R),Ee))),()=>{U.Ou(),R.asyncQueue.enqueueAndForget((async()=>Mv(await $d(R),Ee)))}})(Ac(_),w,m,g)}function oE(i,e){return(function(s,o){const u=new Xr;return s.asyncQueue.enqueueAndForget((async()=>GA(await oR(s),o,u))),u.promise})(Ac(i),e)}function aE(i,e,t){const s=t.docs.get(e._key),o=new Uf(i);return new zi(i,o,e._key,s,new Ro(t.hasPendingWrites,t.fromCache),e.converter)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const AR={maxAttempts:5};function Oa(i,e){if((i=jt(i)).firestore!==e)throw new le(W.INVALID_ARGUMENT,"Provided document reference is from a different Firestore instance.");return i}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class RR{constructor(e,t){this._firestore=e,this._transaction=t,this._dataReader=Xv(e)}get(e){const t=Oa(e,this._firestore),s=new ER(this._firestore);return this._transaction.lookup([t._key]).then((o=>{if(!o||o.length!==1)return ge(24041);const u=o[0];if(u.isFoundDocument())return new ic(this._firestore,s,u.key,u,t.converter);if(u.isNoDocument())return new ic(this._firestore,s,t._key,null,t.converter);throw ge(18433,{doc:u})}))}set(e,t,s){const o=Oa(e,this._firestore),u=iE(o.converter,t,s),h=Jv(this._dataReader,"Transaction.set",o._key,u,o.converter!==null,s);return this._transaction.set(o._key,h),this}update(e,t,s,...o){const u=Oa(e,this._firestore);let h;return h=typeof(t=jt(t))=="string"||t instanceof Rc?gR(this._dataReader,"Transaction.update",u._key,t,s,o):mR(this._dataReader,"Transaction.update",u._key,t),this._transaction.update(u._key,h),this}delete(e){const t=Oa(e,this._firestore);return this._transaction.delete(t._key),this}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class CR extends RR{constructor(e,t){super(e,t),this._firestore=e}get(e){const t=Oa(e,this._firestore),s=new Uf(this._firestore);return super.get(e).then((o=>new zi(this._firestore,s,t._key,o._document,new Ro(!1,!1),t.converter)))}}function PR(i,e,t){i=Er(i,Ls);const s=Object.assign(Object.assign({},AR),t);return(function(u){if(u.maxAttempts<1)throw new le(W.INVALID_ARGUMENT,"Max attempts must be at least 1")})(s),(function(u,h,m){const g=new Xr;return u.asyncQueue.enqueueAndForget((async()=>{const _=await aR(u);new rR(u.asyncQueue,_,m,h,g).zu()})),g.promise})(Ac(i),(o=>e(new CR(i,o))),s)}function kR(){return new Mf("serverTimestamp")}(function(e,t=!0){(function(o){$o=o})(zo),xo(new Ds("firestore",((s,{instanceIdentifier:o,options:u})=>{const h=s.getProvider("app").getImmediate(),m=new Ls(new mS(s.getProvider("auth-internal")),new _S(h,s.getProvider("app-check-internal")),(function(_,w){if(!Object.prototype.hasOwnProperty.apply(_.options,["projectId"]))throw new le(W.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new Ha(_.options.projectId,w)})(h,o),h);return u=Object.assign({useFetchStreams:t},u),m._setSettings(u),m}),"PUBLIC").setMultipleInstances(!0)),Ui(Ng,Dg,e),Ui(Ng,Dg,"esm2017")})();const Fu={apiKey:"",authDomain:"",projectId:"",storageBucket:"",messagingSenderId:"",appId:""},NR="ai-studio-android-jiggy-aec52404-4d50-4a7d-9de9-1262076266b6",lE=!!(Fu.apiKey&&Fu.projectId&&Fu.appId);let _d=null,nr=null,Sr=null;lE&&(_d=Gy(Fu),nr=uS(_d),Sr=cR(_d,NR));const DR=new Kr;function uE(){var i;return typeof window<"u"&&((i=window.astaDesktop)==null?void 0:i.platform)==="WINDOWS"?"WINDOWS":"WEB"}function OR(){var i;if(typeof window<"u"&&((i=window.astaDesktop)!=null&&i.deviceName))return window.astaDesktop.deviceName.slice(0,60);if(typeof navigator<"u"){const e=navigator.userAgent;if(e.includes("Edg/"))return"Edge Browser";if(e.includes("Chrome/"))return"Chrome Browser";if(e.includes("Firefox/"))return"Firefox Browser";if(e.includes("Safari/"))return"Safari Browser"}return"Web Browser"}const Ry="asta_chamma_device_session_id";function xR(){try{const i=localStorage.getItem(Ry);if(i&&i.length>=8&&i.length<=64)return i;const t=`dev_${typeof crypto<"u"&&"randomUUID"in crypto?crypto.randomUUID().replace(/-/g,""):`${Date.now()}${Math.random().toString(36).slice(2,14)}`}`.slice(0,60);return localStorage.setItem(Ry,t),t}catch{return`dev_${Date.now()}_${Math.random().toString(36).slice(2,12)}`.slice(0,60)}}async function VR(i){if(!Sr||!i)return null;const e=await sE(Sc(Sr,"userSessions",i));return e.exists()?e.data():null}async function Cy(i,e){if(!Sr||!i)return;const t=Sc(Sr,"userSessions",i),s=await sE(t),o=s.exists()?{...typeof s.data().premiumActive=="boolean"?{premiumActive:s.data().premiumActive}:{},...typeof s.data().premiumPlanId=="string"?{premiumPlanId:s.data().premiumPlanId}:{}}:{};await TR(t,{activeSessionId:e.slice(0,64),platform:uE(),deviceName:OR(),updatedAt:kR(),...o})}function LR(i,e){return!Sr||!i?()=>{}:SR(Sc(Sr,"userSessions",i),t=>{e(t.exists()?t.data():null)},()=>{})}async function MR(i,e){if(!Sr||!i||!e)return;const t=Sc(Sr,"userSessions",i);try{await PR(Sr,async s=>{const o=await s.get(t);o.exists()&&o.data().activeSessionId===e&&s.delete(t)})}catch{try{await IR(t)}catch{}}}function Py(i){switch(i.toUpperCase()){case"WINDOWS":return"Windows PC";case"WEB":return"Web Browser";default:return"Android"}}const ky=32,Oo=68,bR=80,FR=24,UR=new Set([4,6,8,11,16]),jR=new Set([4,8]),Ny={ONE:"#d32f2f",TWO:"#1565c0",THREE:"#2e7d32",FOUR:"#ef6c00"},tr={ONE:"Red (P1)",TWO:"Blue (P2)",THREE:"Green (P3)",FOUR:"Orange (P4)"},zR=[{r:4,c:2},{r:4,c:3},{r:4,c:4},{r:3,c:4},{r:2,c:4},{r:1,c:4},{r:0,c:4},{r:0,c:3},{r:0,c:2},{r:0,c:1},{r:0,c:0},{r:1,c:0},{r:2,c:0},{r:3,c:0},{r:4,c:0},{r:4,c:1},{r:3,c:1},{r:2,c:1},{r:1,c:1},{r:1,c:2},{r:1,c:3},{r:2,c:3},{r:3,c:3},{r:3,c:2},{r:2,c:2}],BR=(()=>{const i=[];for(let e=4;e<=8;e++)i.push({r:8,c:e});for(let e=7;e>=0;e--)i.push({r:e,c:8});for(let e=7;e>=0;e--)i.push({r:0,c:e});for(let e=1;e<=8;e++)i.push({r:e,c:0});for(let e=1;e<=3;e++)i.push({r:8,c:e});for(let e=7;e>=1;e--)i.push({r:e,c:1});for(let e=2;e<=7;e++)i.push({r:1,c:e});for(let e=2;e<=7;e++)i.push({r:e,c:7});for(let e=6;e>=2;e--)i.push({r:7,c:e});for(let e=6;e>=2;e--)i.push({r:e,c:2});for(let e=3;e<=6;e++)i.push({r:2,c:e});for(let e=3;e<=6;e++)i.push({r:e,c:6});for(let e=5;e>=3;e--)i.push({r:6,c:e});for(let e=5;e>=3;e--)i.push({r:e,c:3});for(let e=4;e<=5;e++)i.push({r:3,c:e});for(let e=4;e<=5;e++)i.push({r:e,c:5});return i.push({r:5,c:4}),i.push({r:4,c:4}),i})(),cE=new Set(["0,2","2,0","2,4","4,2","2,2"]),hE=new Set(["0,0","0,4","0,8","1,1","1,3","1,5","1,7","2,2","2,6","3,1","3,4","3,7","4,0","4,3","4,4","4,5","4,8","5,1","5,4","5,7","6,2","6,6","7,1","7,3","7,5","7,7","8,0","8,4","8,8"]);function Ps(i){return`${i.r},${i.c}`}function $R(i){return i==="HARD"?9:5}function dE(i){return i==="HARD"?bR:FR}function sc(i,e){const t=e==="HARD"?BR:zR,s=e==="HARD"?8:4;switch(i){case"ONE":return t;case"TWO":return t.map(({r:o,c:u})=>({r:s-o,c:s-u}));case"THREE":return t.map(({r:o,c:u})=>({r:s-u,c:o}));case"FOUR":return t.map(({r:o,c:u})=>({r:u,c:s-o}))}}function HR(i){return sc(i,"HARD")[Oo]}function fE(i){switch(i){case"TWO_PLAYERS":return["ONE","TWO"];case"THREE_PLAYERS":return["ONE","THREE","TWO"];case"FOUR_PLAYERS":return["ONE","THREE","TWO","FOUR"];case"TWO_TEAMS":return["ONE","TWO","THREE","FOUR"]}}function WR(i,e,t){return i===e?!0:t!=="TWO_TEAMS"?!1:i==="ONE"&&e==="TWO"||i==="TWO"&&e==="ONE"||i==="THREE"&&e==="FOUR"||i==="FOUR"&&e==="THREE"}function Dy(i,e){const t=fE(i),s=e==="HARD"?8:4,o=[];for(const u of t)for(let h=0;h<s;h++)o.push({id:`${u}_${h+1}`,owner:u,pathIndex:0,juvvaRank:"NONE",juvvaGroupId:null});return o}function qR(i){const t=Array.from({length:i==="HARD"?8:4},()=>Math.random()<.5),s=t.filter(Boolean).length;if(i==="HARD"){const u=s===0?16:s;return{facesUp:t,rawScore:u,choices:s===1?[1,11]:[u]}}const o=s===0?8:s;return{facesUp:t,rawScore:o,choices:[o]}}function Oy(i,e){return e==="HARD"?UR.has(i):jR.has(i)}function xy(i){return i==="BIG"?2:i==="SMALL"?1:0}function Vy(i,e,t,s,o,u){const h=sc(e,s),m=dE(s),g=s==="HARD"?hE:cE,_=i.filter(X=>X.owner===e&&X.pathIndex<m),w=u.has(e),I=_.filter(X=>X.juvvaRank==="BIG"),R=_.filter(X=>X.juvvaRank==="SMALL"),z=I.length?Math.max(...I.map(X=>X.pathIndex)):null,G=R.length?Math.max(...R.map(X=>X.pathIndex)):null,Y=i.some(X=>X.owner===e&&X.juvvaRank==="BIG"),U=i.some(X=>X.owner===e&&X.juvvaRank==="SMALL"),Ee=[],he=new Set;for(const X of _){if(s==="HARD"&&X.juvvaGroupId){if(he.has(X.juvvaGroupId))continue;he.add(X.juvvaGroupId)}const me=s==="HARD"&&X.juvvaGroupId?_.filter(V=>V.juvvaGroupId===X.juvvaGroupId):[X];let qe=t;if(s==="HARD"){if(X.juvvaRank==="BIG"){if(![4,8,12,16].includes(t))continue;qe=t/4}else if(X.juvvaRank==="SMALL"){if(![2,4,6,8,12,16].includes(t))continue;qe=t/2}}let pe=X.pathIndex+qe;if(s==="HARD"&&X.pathIndex<ky&&!w)pe=(X.pathIndex+qe)%ky;else if(s==="HARD"&&X.juvvaRank==="NONE"&&X.pathIndex<=Oo&&(!Y||!U)&&(X.pathIndex===Oo||pe>Oo))continue;if(pe>m||s==="HARD"&&pe<m&&(X.juvvaRank!=="BIG"&&z!==null&&pe>z||X.juvvaRank==="NONE"&&G!==null&&pe>G))continue;const N=h[pe],T=Ps(N),C=g.has(T),k=pe===m;if(s==="HARD"&&!C&&!k){const V=X.juvvaRank;if(i.filter(be=>be.owner===e&&be.pathIndex<m&&!me.some(Ke=>Ke.id===be.id)&&Ps(h[be.pathIndex])===T).some(be=>be.juvvaRank!==V))continue}const O=[];if(!C&&!k){const V=i.filter(A=>A.pathIndex<m&&!WR(e,A.owner,o)&&Ps(sc(A.owner,s)[A.pathIndex])===T);if(V.length>0){if(s==="HARD"&&t===7)continue;const A=xy(X.juvvaRank),be=Math.max(...V.map(Ke=>xy(Ke.juvvaRank)));if(s==="HARD"&&A<be)continue;for(const Ke of V)O.push(Ke.id)}}Ee.push({pieceId:X.id,movingIds:me.map(V=>V.id),targetIndex:pe,targetCoord:N,capturesIds:O,isGoal:k,juvvaRank:X.juvvaRank})}return Ee}function GR(i,e,t,s){const o=new Set(e.capturesIds),u=new Set(e.movingIds);let h=i.map(g=>o.has(g.id)?{...g,pathIndex:0,juvvaRank:"NONE",juvvaGroupId:null}:u.has(g.id)?{...g,pathIndex:e.targetIndex}:g),m=null;if(s==="HARD"&&e.targetIndex===Oo){const g=h.some(I=>I.owner===t&&I.juvvaRank==="BIG"),_=h.some(I=>I.owner===t&&I.juvvaRank==="SMALL"),w=h.filter(I=>I.owner===t&&I.pathIndex===Oo&&I.juvvaRank==="NONE");if(!g&&w.length>=4){const I=new Set(w.slice(0,4).map(R=>R.id));h=h.map(R=>I.has(R.id)?{...R,juvvaRank:"BIG",juvvaGroupId:`${t}_BIG`}:R),m="BIG"}else if(g&&!_&&w.length>=2){const I=new Set(w.slice(0,2).map(R=>R.id));h=h.map(R=>I.has(R.id)?{...R,juvvaRank:"SMALL",juvvaGroupId:`${t}_SMALL`}:R),m="SMALL"}}return{nextPieces:h,formedJuvva:m}}const KR="https://github.com/sreenu8389-max/Asta_chama/releases/latest",Ly="asta_chamma_auto_zoom";function QR(){const i=Ce.useMemo(()=>uE(),[]),e=Ce.useRef(xR()),t=Ce.useRef(!1),s=Ce.useRef(null),[o,u]=Ce.useState(null),[h,m]=Ce.useState(!1),[g,_]=Ce.useState(null),[w,I]=Ce.useState(null),[R,z]=Ce.useState(null),[G,Y]=Ce.useState(!1),[U,Ee]=Ce.useState("HARD"),[he,X]=Ce.useState("GOLD"),[me,qe]=Ce.useState("TWO_PLAYERS"),[pe,N]=Ce.useState(()=>Dy("TWO_PLAYERS","HARD")),[T,C]=Ce.useState("ONE"),[k,O]=Ce.useState(new Set),[V,A]=Ce.useState([]),[be,Ke]=Ce.useState([]),[it,Fe]=Ce.useState(null),[ee,fe]=Ce.useState(!1),[ne,x]=Ce.useState("Roll 8 shells to begin — Direct Home start!"),[B,de]=Ce.useState(null),[Ae,Re]=Ce.useState(()=>{try{const H=localStorage.getItem(Ly);return H===null?!0:H==="true"}catch{return!0}}),[Pe,Ne]=Ce.useState(1),[xe,He]=Ce.useState({x:0,y:0}),Ye=Ce.useRef({active:!1,x:0,y:0,startX:0,startY:0}),pn=Ce.useRef(null),Pr=Ce.useMemo(()=>typeof window>"u"?"":new URLSearchParams(window.location.search).get("code")||"",[]),Qt=Ce.useMemo(()=>fE(me),[me]),Tt=$R(U),Fn=dE(U),Xi=U==="HARD"?hE:cE,Rn=Ce.useMemo(()=>it===null||B?[]:Vy(pe,T,it,U,me,k),[pe,T,it,U,me,k,B]),Fs=Ce.useMemo(()=>new Set(Rn.map(H=>Ps(H.targetCoord))),[Rn]),ri=Ce.useMemo(()=>{const H=new Set;for(const oe of Rn)for(const De of oe.movingIds)H.add(De);return H},[Rn]),mn=Ce.useCallback(H=>{var oe;(oe=s.current)==null||oe.call(s),s.current=LR(H,De=>{var Ue;if(!(!t.current||!De)&&(Y(!!De.premiumActive),De.activeSessionId&&De.activeSessionId!==e.current)){t.current=!1,(Ue=s.current)==null||Ue.call(s);const st=`${De.deviceName||"another device"} (${Py(De.platform)})`;z(`You were logged out because your account signed in on ${st}.`),nr&&fd(nr)}})},[]),Cn=Ce.useCallback(async H=>{try{const oe=await VR(H.uid);if(oe!=null&&oe.activeSessionId&&oe.activeSessionId!==e.current){I({deviceName:oe.deviceName||"Another device",platform:Py(oe.platform),user:H});return}await Cy(H.uid,e.current),t.current=!0,Y(!!(oe!=null&&oe.premiumActive)),mn(H.uid)}catch(oe){_(oe instanceof Error?oe.message:"Unable to verify active device session.")}},[mn]);Ce.useEffect(()=>{if(!nr)return;const H=JT(nr,oe=>{var De;u(oe),oe?Cn(oe):((De=s.current)==null||De.call(s),t.current=!1,Y(!1),I(null))});return()=>{var oe;H(),(oe=s.current)==null||oe.call(s)}},[Cn]);const Ji=async()=>{if(!nr){_("Firebase environment secrets are not configured for this build yet.");return}m(!0),_(null);try{await _I(nr,DR)}catch(H){_(H instanceof Error?H.message:"Sign-in cancelled or failed.")}finally{m(!1)}},ii=async()=>{var H;(H=s.current)==null||H.call(s),o&&t.current&&(await MR(o.uid,e.current),t.current=!1),nr&&await fd(nr)},si=async()=>{if(!w)return;const H=w.user;I(null),await Cy(H.uid,e.current),t.current=!0,mn(H.uid)},Zi=async()=>{I(null),nr&&await fd(nr)},ft=()=>{const H=!Ae;Re(H);try{localStorage.setItem(Ly,String(H))}catch{}},lt=Ce.useCallback(()=>{Ne(1),He({x:0,y:0})},[]),Un=Ce.useCallback(H=>{if(!Ae)return;const oe=(H.c+.5)/Tt,De=(H.r+.5)/Tt,Ue=U==="HARD"?1.75:1.45,st=(.5-oe)*420*Ue,rn=(.5-De)*420*Ue;Ne(Ue),He({x:st,y:rn}),pn.current&&window.clearTimeout(pn.current),pn.current=window.setTimeout(()=>{Ne(1),He({x:0,y:0})},950)},[Ae,Tt,U]),or=(H=U,oe=me)=>{Ee(H),qe(oe),N(Dy(oe,H)),C("ONE"),O(new Set),A([]),Ke([]),Fe(null),fe(!1),de(null),lt(),x(H==="HARD"?`${tr.ONE} — Roll 8 shells (Direct Home · 4/6/8/11/16 bonus · 7 no kill)`:`${tr.ONE} — Roll 4 shells to move`)},jn=H=>{const oe=Qt.indexOf(H),De=Qt[(oe+1)%Qt.length];C(De),Fe(null),Ke([]),fe(!1),x(`${tr[De]}'s turn — Roll ${U==="HARD"?8:4} shells`)},ar=(H,oe=ee)=>{if(Ke([]),U==="HARD"&&H===7&&oe?(fe(!1),x("Score 7 rolled on bonus turn! Pending kill & bonus cancelled — move a coin safely.")):x(`${tr[T]} rolled ${H}. Select a highlighted pawn.`),Vy(pe,T,H,U,me,k).length===0){Oy(H,U)&&!(U==="HARD"&&H===7)?(Fe(null),x(`No legal move for ${H}, bonus roll kept — roll again!`)):setTimeout(()=>jn(T),600);return}Fe(H)},kr=()=>{if(B||it!==null||be.length>0)return;const H=qR(U);A(H.facesUp),H.choices.length>1?(Ke(H.choices),x(`1 shell up! Choose ${H.choices.join(" or ")} (11 grants a bonus roll).`)):ar(H.rawScore)},oi=H=>{if(it===null||B)return;const oe=it,{nextPieces:De,formedJuvva:Ue}=GR(pe,H,T,U);N(De),Fe(null),Un(H.targetCoord);const st=H.capturesIds.length>0,rn=new Set(k);if(st&&rn.add(T),O(rn),De.filter(Xe=>Xe.owner===T&&Xe.pathIndex===Fn).length>=(U==="HARD"?8:4)){de(T),x(`${tr[T]} wins!`);return}const xr=Oy(oe,U)||st;Ue&&x(`${tr[T]} formed ${Ue==="BIG"?"Big Juvva (×4)":"Chinna Juvva (×2)"}!`),xr?(fe(st),x(`${tr[T]} earned a bonus roll${st?" (Capture!)":""}! Roll again.`)):jn(T)},es=Ce.useMemo(()=>{const H=new Map;for(const oe of pe){if(oe.pathIndex>=Fn)continue;const De=sc(oe.owner,U)[oe.pathIndex],Ue=Ps(De),st=H.get(Ue)??[];st.push(oe),H.set(Ue,st)}return H},[pe,U,Fn]),ts=Ce.useMemo(()=>U!=="HARD"?new Set:new Set(Qt.map(H=>Ps(HR(H)))),[U,Qt]),ns=U==="HARD"?he==="GOLD"?"/astachamma/assets/board_hard_gold.jpg":"/astachamma/assets/board_hard_silver.jpg":"/astachamma/assets/medium_board_wood.jpg",rs=H=>{H.preventDefault();const oe=H.deltaY<0?.18:-.18;Ne(De=>{const Ue=Math.min(2.5,Math.max(1,Number((De+oe).toFixed(2))));return Ue===1&&He({x:0,y:0}),Ue})},Nr=H=>{Pe<=1.02||(Ye.current={active:!0,x:H.clientX,y:H.clientY,startX:xe.x,startY:xe.y})},ai=H=>{if(!Ye.current.active)return;const oe=(Pe-1)*260,De=Math.max(-oe,Math.min(oe,Ye.current.startX+(H.clientX-Ye.current.x))),Ue=Math.max(-oe,Math.min(oe,Ye.current.startY+(H.clientY-Ye.current.y)));He({x:De,y:Ue})},Dr=()=>{Ye.current.active=!1};return te.jsxs("div",{className:"app-shell",children:[te.jsxs("header",{className:"topbar",children:[te.jsxs("div",{className:"brand",children:[te.jsx("span",{className:"brand-badge",children:i==="WINDOWS"?"WIN":"WEB"}),te.jsxs("div",{children:[te.jsx("h1",{children:"Asta Chamma"}),te.jsx("p",{className:"subtitle",children:"123pdfworld.com • Shared Account & Single-Device Sync"})]})]}),te.jsxs("div",{className:"auth-controls",children:[G&&te.jsx("span",{className:"pro-pill",children:"PRO"}),i==="WEB"&&te.jsx("a",{className:"btn btn-outline",href:KR,target:"_blank",rel:"noreferrer",children:"Download .exe"}),o?te.jsxs(te.Fragment,{children:[te.jsx("span",{className:"user-label",children:o.displayName||o.email}),te.jsx("button",{className:"btn btn-outline",onClick:ii,children:"Sign Out"})]}):lE?te.jsx("button",{className:"btn btn-gold",onClick:Ji,disabled:h,children:h?"Signing in…":"Sign in with Google"}):te.jsxs(te.Fragment,{children:[te.jsx("a",{className:"btn btn-outline",href:"https://play.google.com/store/apps/details?id=com.aistudio.jiggyboard.svsiwn",target:"_blank",rel:"noreferrer",children:"Google Play"}),te.jsx("a",{className:"btn btn-gold",href:"/",children:"← 123pdfworld.com"})]})]})]}),g&&te.jsx("div",{className:"banner banner-error",children:g}),Pr&&te.jsxs("div",{className:"banner banner-info",children:["Match invite code detected: ",te.jsx("strong",{children:Pr}),". Sign in with the same Google account to sync online rooms."]}),te.jsxs("main",{className:"layout",children:[te.jsxs("section",{className:"board-panel",children:[te.jsxs("div",{className:"zoom-toolbar",children:[te.jsxs("button",{className:`chip ${Ae?"chip-active":""}`,onClick:ft,children:["Auto-Zoom: ",Ae?"ON":"OFF"]}),te.jsx("button",{className:"chip",onClick:()=>Ne(H=>Math.min(2.5,Number((H+.3).toFixed(2)))),children:"Zoom +"}),te.jsx("button",{className:"chip",onClick:()=>Ne(H=>Math.max(1,Number((H-.3).toFixed(2)))),children:"Zoom −"}),te.jsxs("button",{className:"chip",onClick:lt,children:["Reset (",Pe.toFixed(1),"×)"]})]}),te.jsx("div",{className:"board-viewport",onWheel:rs,onPointerDown:Nr,onPointerMove:ai,onPointerUp:Dr,onPointerLeave:Dr,onDoubleClick:lt,children:te.jsx("div",{className:`board-frame ${U==="HARD"?`board-${he.toLowerCase()}`:"board-easy"}`,style:{transform:`translate(${xe.x}px, ${xe.y}px) scale(${Pe})`,backgroundImage:`url(${ns})`},children:te.jsx("div",{className:"board-grid",style:{gridTemplateColumns:`repeat(${Tt}, 1fr)`,gridTemplateRows:`repeat(${Tt}, 1fr)`},children:Array.from({length:Tt*Tt}).map((H,oe)=>{const De=Math.floor(oe/Tt),Ue=oe%Tt,st=`${De},${Ue}`,rn=Xi.has(st),Or=De===Math.floor(Tt/2)&&Ue===Math.floor(Tt/2),Pn=ts.has(st),xr=Fs.has(st),Xe=es.get(st)??[];return te.jsxs("div",{className:`cell ${rn?"cell-safe":""} ${Or?"cell-goal":""} ${xr?"cell-target":""}`,onClick:()=>{const pt=Rn.find(Yt=>Ps(Yt.targetCoord)===st);pt&&oi(pt)},children:[Pn&&te.jsx("span",{className:"z-mark",children:"Z"}),Or&&te.jsx("span",{className:"goal-mark",children:"★"}),te.jsx("div",{className:"piece-stack",children:Xe.map(pt=>{const Yt=ri.has(pt.id);return te.jsx("button",{type:"button",title:`${tr[pt.owner]} ${pt.juvvaRank!=="NONE"?pt.juvvaRank:""}`,className:`pawn ${Yt?"pawn-movable":""} ${pt.juvvaRank==="BIG"?"pawn-big":pt.juvvaRank==="SMALL"?"pawn-small":""}`,style:{backgroundColor:Ny[pt.owner]},onClick:Vr=>{Vr.stopPropagation();const lr=Rn.find(li=>li.movingIds.includes(pt.id));lr&&oi(lr)},children:pt.juvvaRank==="BIG"?"J4":pt.juvvaRank==="SMALL"?"J2":""},pt.id)})})]},st)})})})}),te.jsx("p",{className:"hint",children:"Scroll to zoom up to 2.5×, drag to pan when zoomed, double-click to reset."})]}),te.jsxs("aside",{className:"side-panel",children:[te.jsxs("div",{className:"card",children:[te.jsx("h2",{children:"Game Controls"}),te.jsxs("div",{className:"row",children:[te.jsx("button",{className:`chip ${U==="EASY"?"chip-active":""}`,onClick:()=>or("EASY",me),children:"Easy 5×5"}),te.jsx("button",{className:`chip ${U==="HARD"?"chip-active":""}`,onClick:()=>or("HARD",me),children:"Hard 9×9 PRO"})]}),U==="HARD"&&te.jsxs("div",{className:"row",children:[te.jsx("button",{className:`chip ${he==="GOLD"?"chip-active":""}`,onClick:()=>X("GOLD"),children:"Gold Board"}),te.jsx("button",{className:`chip ${he==="SILVER"?"chip-active":""}`,onClick:()=>X("SILVER"),children:"Silver Board"})]}),te.jsx("div",{className:"row",children:["TWO_PLAYERS","THREE_PLAYERS","FOUR_PLAYERS","TWO_TEAMS"].map(H=>te.jsx("button",{className:`chip ${me===H?"chip-active":""}`,onClick:()=>or(U,H),children:H==="TWO_PLAYERS"?"2P":H==="THREE_PLAYERS"?"3P":H==="FOUR_PLAYERS"?"4P":"2×2"},H))})]}),te.jsxs("div",{className:"card",children:[te.jsx("h2",{children:tr[T]}),te.jsx("p",{className:"status-text",children:ne}),V.length>0&&te.jsx("div",{className:"shells-row",children:V.map((H,oe)=>te.jsx("span",{className:`shell ${H?"shell-up":"shell-down"}`,children:H?"●":"○"},oe))}),be.length>1?te.jsx("div",{className:"row",children:be.map(H=>te.jsxs("button",{className:"btn btn-gold",onClick:()=>ar(H),children:["Use ",H,H===11?" (+Bonus)":""]},H))}):te.jsx("button",{className:"btn btn-gold btn-full",onClick:kr,disabled:it!==null||!!B,children:B?`${tr[B]} Wins!`:`Roll ${U==="HARD"?8:4} Shells`}),te.jsx("button",{className:"btn btn-outline btn-full",onClick:()=>or(U,me),children:"New Match"})]}),te.jsxs("div",{className:"card",children:[te.jsx("h2",{children:"Scoreboard"}),te.jsx("ul",{className:"score-list",children:Qt.map(H=>{const oe=pe.filter(Ue=>Ue.owner===H&&Ue.pathIndex===Fn).length,De=k.has(H);return te.jsxs("li",{className:T===H?"active-row":"",children:[te.jsx("span",{className:"dot",style:{backgroundColor:Ny[H]}}),te.jsx("span",{children:tr[H]}),te.jsxs("span",{className:"score-meta",children:[U==="HARD"&&De?"Inner ✓ ":"",oe,"/",U==="HARD"?8:4]})]},H)})})]})]})]}),w&&te.jsx("div",{className:"modal-backdrop",children:te.jsxs("div",{className:"modal",children:[te.jsx("h3",{children:"Log Out Other Device?"}),te.jsxs("p",{children:["Your account is currently signed in on ",te.jsx("strong",{children:w.deviceName})," (",w.platform,"). Only 1 active login is allowed at a time. Continue here to log out the other device?"]}),te.jsxs("div",{className:"row",children:[te.jsx("button",{className:"btn btn-outline",onClick:Zi,children:"Cancel & Sign Out"}),te.jsx("button",{className:"btn btn-gold",onClick:si,children:"Log Out Other Device"})]})]})}),R&&te.jsx("div",{className:"modal-backdrop",children:te.jsxs("div",{className:"modal",children:[te.jsx("h3",{children:"Signed Out"}),te.jsx("p",{children:R}),te.jsx("button",{className:"btn btn-gold",onClick:()=>z(null),children:"OK"})]})})]})}Cw.createRoot(document.getElementById("root")).render(te.jsx(Ew.StrictMode,{children:te.jsx(QR,{})}));
