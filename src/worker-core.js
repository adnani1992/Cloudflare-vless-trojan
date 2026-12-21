import { isValidUuid, parseProxyEndpoint } from "./security.js";
import { handleVlessUpgrade } from "./vless-handler.js";
import { handleTrojanUpgrade } from "./trojan-handler.js";

function json(body,status=200){return new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});}

export function readiness(env){
  const vlessConfigured=isValidUuid(env.VLESS_UUID);
  const vlessEnabled=env.VLESS_ENABLED==="true";
  const vlessE2e=env.VLESS_E2E_VERIFIED==="true";
  const trojanConfigured=typeof env.TROJAN_PASSWORD==="string"&&env.TROJAN_PASSWORD.length>=24&&env.TROJAN_PASSWORD.length<=512;
  const trojanEnabled=env.TROJAN_ENABLED==="true";
  const trojanE2e=env.TROJAN_E2E_VERIFIED==="true";
  const proxyConfigured=!env.PROXYIP||parseProxyEndpoint(env.PROXYIP)!==null;
  const vlessReady=vlessConfigured&&vlessEnabled&&vlessE2e;
  const trojanReady=trojanConfigured&&trojanEnabled&&trojanE2e;
  const ready=vlessReady||trojanReady;
  return {
    ready,
    phase:vlessReady&&trojanReady?"vless_and_trojan_tcp_websocket":vlessReady?"vless_tcp_websocket":trojanReady?"trojan_tcp_websocket":"staging_disabled",
    credentials:{vless:vlessConfigured?"configured":"missing_or_invalid",trojan:trojanConfigured?"configured_but_gated":"missing_or_invalid_or_not_set"},
    vless_enabled:vlessEnabled,vless_e2e_verified:vlessE2e,
    trojan_enabled:trojanEnabled,trojan_e2e_verified:trojanE2e,
    proxyip:env.PROXYIP?(proxyConfigured?"valid_format_unverified_reachability":"invalid"):"not_configured_optional",
    reason:ready?"At least one TCP-over-WebSocket protocol has passed the explicit end-to-end gate.":"VLESS and Trojan remain disabled until private credentials, enable flags, and end-to-end verification are present.",
  };
}

export function createWorker(connectSocket,PairImpl=globalThis.WebSocketPair){
  return{async fetch(request,env,ctx){
    const url=new URL(request.url);
    if(request.method==="GET"&&url.pathname==="/health")return json({ok:true,service:"adnani-cloudflare-vless-trojan",mode:"clean-room-tcp-ws-staging"});
    if(request.method==="GET"&&url.pathname==="/ready"){const s=readiness(env);return json(s,s.ready?200:503);}
    if(request.method==="GET"&&url.pathname==="/")return json({service:"ADNANI Cloudflare VLESS/Trojan",status:"staging",endpoints:["/health","/ready",env.VLESS_PATH||"/vless",env.TROJAN_PATH||"/trojan"],protocols:{vless:"tcp_websocket_staging_gate",trojan:"tcp_websocket_staging_gate"}});
    if(url.pathname===(env.VLESS_PATH||"/vless"))return handleVlessUpgrade(request,env,ctx,connectSocket,PairImpl);
    if(url.pathname===(env.TROJAN_PATH||"/trojan"))return handleTrojanUpgrade(request,env,ctx,connectSocket,PairImpl);
    return json({error:"not_found"},404);
  }};
}
