// Isolated Google Docs access for Nottas. Calendar OAuth, task sync and FCM are untouched.
// Tokens are encrypted server-side, owned by a Nottas user, never returned to the UI.
const REDIRECT="https://nottas-assistant-api.losrobles.workers.dev/v1/docs/oauth/callback";
const DOC_SCOPE="https://www.googleapis.com/auth/documents";
const ID=/^[A-Za-z0-9_-]{10,150}$/;
const enc=new TextEncoder();
const JSON_HEADERS={
  "content-type":"application/json; charset=utf-8",
  "cache-control":"private, no-store",
  "access-control-allow-origin":"*",
  "access-control-allow-headers":"authorization, content-type",
  "access-control-allow-methods":"GET,POST,OPTIONS",
  "x-content-type-options":"nosniff"
};
function reply(body,status=200){return new Response(JSON.stringify(body),{status,headers:JSON_HEADERS})}
function random(){const b=crypto.getRandomValues(new Uint8Array(32));return b64(b)}
function b64(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function unb64(s){const str=s.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(str+"=".repeat((4-str.length%4)%4)),c=>c.charCodeAt(0))}
async function digest(str){return new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(str)))}
async function key(env){
  if(!env.GOOGLE_CALENDAR_CLIENT_SECRET)throw Error("docs_oauth_unconfigured");
  const salt=await digest("nottas-google-documents-token-v1:"+env.GOOGLE_CALENDAR_CLIENT_SECRET);
  return crypto.subtle.importKey("raw",salt,{name:"AES-GCM"},false,["encrypt","decrypt"]);
}
async function seal(value,env){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},await key(env),enc.encode(value));
  return b64(iv)+"."+b64(new Uint8Array(data));
}
async function unseal(value,env){
  const parts=String(value||"").split(".");
  if(parts.length!==2)throw Error("docs_token_unavailable");
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(parts[0])},await key(env),unb64(parts[1]));
  return new TextDecoder().decode(bytes);
}
async function ensureTables(env){
  // Separate tables so calendar authorization and sync entities never change.
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS google_document_connections (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, refresh_cipher TEXT NOT NULL, account_email TEXT NOT NULL DEFAULT '', connected_at INTEGER NOT NULL)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS google_document_oauth_states (state_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, code_verifier TEXT NOT NULL, expires_at INTEGER NOT NULL)").run();
}
function configured(env){return !!(env.GOOGLE_CALENDAR_CLIENT_ID&&env.GOOGLE_CALENDAR_CLIENT_SECRET)}
async function getToken(userId,env){
  await ensureTables(env);
  const c=await env.DB.prepare("SELECT refresh_cipher FROM google_document_connections WHERE user_id=?").bind(userId).first();
  if(!c)throw Error("docs_not_connected");
  const refresh=await unseal(c.refresh_cipher,env);
  const response=await fetch("https://oauth2.googleapis.com/token",{
    method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({client_id:env.GOOGLE_CALENDAR_CLIENT_ID,client_secret:env.GOOGLE_CALENDAR_CLIENT_SECRET,refresh_token:refresh,grant_type:"refresh_token"})
  });
  if(!response.ok)throw Error("docs_google_reauthorization_required");
  const data=await response.json();
  if(!data.access_token)throw Error("docs_google_access_denied");
  return data.access_token;
}
// Workers using the current compatibility date support "manual", not "error".
 // Never follow a redirect with the bearer token: reject any 3xx explicitly.
export async function fetchGoogleDocsNoRedirect(url,options={}){
  const response=await fetch(url,{...options,redirect:"manual"});
  if(response.status>=300&&response.status<400)throw Error("docs_unexpected_redirect");
  return response;
}
async function docsGet(id,token,withComments=true){
  const url=new URL("https://docs.googleapis.com/v1/documents/"+encodeURIComponent(id));
  url.searchParams.set("includeTabsContent","true");
  url.searchParams.set("suggestionsViewMode","SUGGESTIONS_INLINE");
  if(withComments)url.searchParams.set("commentsViewMode","COMMENTS_VIEW_MODE_INCLUDED");
  const response=await fetchGoogleDocsNoRedirect(url.toString(),{headers:{authorization:"Bearer "+token}});
  if(response.status===403&&withComments){
    const bare=await docsGet(id,token,false);
    return {...bare,comments:[],commentsAccessible:false};
  }
  if(!response.ok){
    if(response.status===401)throw Error("docs_google_reauthorization_required");
    if(response.status===403||response.status===404)throw Error("docs_access_denied");
    if(response.status===429)throw Error("docs_rate_limited");
    throw Error("docs_service_unavailable");
  }
  const size=Number(response.headers.get("content-length")||0);
  if(size>4_000_000)throw Error("docs_document_too_large");
  const raw=await response.text();
  if(raw.length>4_000_000)throw Error("docs_document_too_large");
  const document=JSON.parse(raw);
  return {...document,commentsAccessible:withComments};
}
function contentRange(value){
  const start=Number(value?.startIndex),end=Number(value?.endIndex);
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<1||end<=start||end-start>20000)throw Error("docs_invalid_selection");
  const range={startIndex:start,endIndex:end};
  if(value?.tabId){
    if(!/^[A-Za-z0-9._-]{1,120}$/.test(String(value.tabId)))throw Error("docs_invalid_tab");
    range.tabId=value.tabId;
  }
  return range;
}
async function docsUpdate(id,token,body){
  const response=await fetchGoogleDocsNoRedirect("https://docs.googleapis.com/v1/documents/"+encodeURIComponent(id)+":batchUpdate",{
    method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},
    body:JSON.stringify(body)
  });
  if(!response.ok){
    if(response.status===401)throw Error("docs_google_reauthorization_required");
    if(response.status===403)throw Error("docs_comment_forbidden");
    if(response.status===400||response.status===409)throw Error("docs_document_changed");
    throw Error("docs_comment_failed");
  }
  return response.json();
}
function errorResponse(e){
  const msg=String(e?.message||"docs_service_unavailable");
  const statuses={docs_not_connected:409,docs_google_reauthorization_required:401,docs_access_denied:403,
    docs_comment_forbidden:403,docs_invalid_selection:400,docs_invalid_tab:400,docs_document_changed:409,
    docs_document_too_large:413,docs_rate_limited:429,docs_comment_failed:502,docs_service_unavailable:502,
    docs_oauth_unconfigured:503,docs_unexpected_redirect:502};
  console.error("Nottas Docs",msg);
  // Avoid sending implementation/runtime exceptions to clients.
  return reply({error:Object.hasOwn(statuses,msg)?msg:"docs_service_unavailable"},statuses[msg]||502);
}
function landing(message,ok=false){
  const safe=String(message).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  return new Response('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nottas · Documentos</title><style>body{font:16px system-ui,Arial,sans-serif;background:#f5f5f7;color:#1b1b1f;min-height:80vh;display:grid;place-items:center;padding:20px}main{max-width:400px;padding:24px;border-radius:20px;background:#fff}h1{font-size:21px}p{line-height:1.55}</style><main><h1>'+(ok?"Google Docs conectado":"No se completó la conexión")+'</h1><p>'+safe+'</p><p>Puedes volver a Nottas.</p></main>',{status:ok?200:400,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","referrer-policy":"no-referrer","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'","x-content-type-options":"nosniff"}});
}
export async function docsOAuthCallback(request,env){
  const url=new URL(request.url),state=url.searchParams.get("state")||"",code=url.searchParams.get("code")||"";
  if(url.searchParams.get("error"))return landing("Autorización cancelada.");
  if(!state||!code||state.length>250)return landing("Respuesta de autorización incompleta.");
  try{
    await ensureTables(env);
    const hash=b64(await digest(state));
    const row=await env.DB.prepare("SELECT user_id,code_verifier,expires_at FROM google_document_oauth_states WHERE state_hash=?").bind(hash).first();
    if(!row||row.expires_at<Date.now())return landing("El enlace ha expirado. Abre Nottas y conecta nuevamente.");
    const consumed=await env.DB.prepare("DELETE FROM google_document_oauth_states WHERE state_hash=?").bind(hash).run();
    if(consumed.meta?.changes!==1)return landing("La autorización ya se utilizó.");
    const response=await fetch("https://oauth2.googleapis.com/token",{
      method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},
      body:new URLSearchParams({code,client_id:env.GOOGLE_CALENDAR_CLIENT_ID,
        client_secret:env.GOOGLE_CALENDAR_CLIENT_SECRET,redirect_uri:REDIRECT,
        code_verifier:row.code_verifier,grant_type:"authorization_code"})
    });
    if(!response.ok)throw Error("docs_oauth_exchange_failed");
    const tokens=await response.json();
    if(!tokens.refresh_token||!tokens.access_token)throw Error("docs_oauth_refresh_missing");
    // Make sure this grant contains the Docs scope, not an earlier Calendar-only grant.
    const granted=String(tokens.scope||"").split(" ");
    if(granted.length&&tokens.scope&&!granted.includes(DOC_SCOPE))throw Error("docs_oauth_scope_not_granted");
    let email="";
    try{
      const info=await fetch("https://www.googleapis.com/oauth2/v3/userinfo",{headers:{authorization:"Bearer "+tokens.access_token}});
      if(info.ok)email=String((await info.json()).email||"").slice(0,200);
    }catch(_){}
    await env.DB.prepare("INSERT INTO google_document_connections (user_id,refresh_cipher,account_email,connected_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET refresh_cipher=excluded.refresh_cipher,account_email=excluded.account_email,connected_at=excluded.connected_at").bind(row.user_id,await seal(tokens.refresh_token,env),email,Date.now()).run();
    return landing("Cuenta autorizada para consultar documentos y realizar comentarios.",true);
  }catch(error){console.error("Docs OAuth",String(error?.message||error));return landing("Comprueba los permisos y la configuración de Google Cloud; vuelve a autorizar desde Nottas.")}
}
export async function docsRoutes(request,url,auth,env){
  const path=url.pathname;
  if(!path.startsWith("/v1/docs/"))return null;
  try{
    if(path==="/v1/docs/connection"&&request.method==="GET"){
      await ensureTables(env);
      const c=await env.DB.prepare("SELECT account_email,connected_at FROM google_document_connections WHERE user_id=?").bind(auth.userId).first();
      return reply({connected:!!c,accountEmail:c?.account_email||"",connectedAt:c?.connected_at||0,configured:configured(env)});
    }
    if(path==="/v1/docs/connect"&&request.method==="POST"){
      if(!configured(env))return reply({error:"docs_oauth_unconfigured"},503);
      await ensureTables(env);
      const state=random(),verifier=random(),challenge=b64(await digest(verifier));
      await env.DB.prepare("INSERT INTO google_document_oauth_states(state_hash,user_id,code_verifier,expires_at) VALUES(?,?,?,?)")
        .bind(b64(await digest(state)),auth.userId,verifier,Date.now()+600000).run();
      const target=new URL("https://accounts.google.com/o/oauth2/v2/auth");
      for(const [key,value] of Object.entries({client_id:env.GOOGLE_CALENDAR_CLIENT_ID,
        redirect_uri:REDIRECT,response_type:"code",scope:"openid email "+DOC_SCOPE,
        state,access_type:"offline",prompt:"select_account consent",
        code_challenge:challenge,code_challenge_method:"S256"}))target.searchParams.set(key,value);
      return reply({authorizationUrl:target.toString(),expiresInSeconds:600});
    }
    if(path==="/v1/docs/disconnect"&&request.method==="POST"){
      await ensureTables(env);
      await env.DB.prepare("DELETE FROM google_document_connections WHERE user_id=?").bind(auth.userId).run();
      return reply({ok:true});
    }
    const match=path.match(/^\/v1\/docs\/documents\/([A-Za-z0-9_-]{10,150})(?:\/comments)?$/);
    if(!match||!ID.test(match[1]))return reply({error:"not_found"},404);
    const id=match[1],token=await getToken(auth.userId,env);
    if(path.endsWith("/comments")&&request.method==="POST"){
      let body={};try{body=await request.json()}catch(_){return reply({error:"invalid_json"},400)}
      const action=String(body.action||"");
      let update;
      if(action==="create"){
        const text=String(body.content||"").trim();
        if(!text||text.length>1800)return reply({error:"docs_invalid_comment"},400);
        update={insertComment:{content:text,range:contentRange(body.range)}};
      }else if(["reply","resolve","reopen"].includes(action)){
        const commentId=String(body.commentId||"");
        if(!/^[A-Za-z0-9._:-]{1,220}$/.test(commentId))return reply({error:"docs_invalid_comment"},400);
        const post={};
        if(action==="reply"){
          post.content=String(body.content||"").trim();
          if(!post.content||post.content.length>1800)return reply({error:"docs_invalid_comment"},400);
        }else post.commentAction=action==="resolve"?"RESOLVE":"REOPEN";
        update={addCommentReply:{commentId,post}};
      }else return reply({error:"docs_invalid_action"},400);
      const data={requests:[update]};
      if(action==="create"&&body.revisionId&&/^[A-Za-z0-9._-]{1,160}$/.test(String(body.revisionId)))data.writeControl={requiredRevisionId:body.revisionId};
      const response=await docsUpdate(id,token,data);
      if(response.commentUpdateState&&response.commentUpdateState!=="ALL_SAVED")return reply({error:"docs_comment_unconfirmed"},409);
      return reply({ok:true});
    }
    if(request.method!=="GET"||path.endsWith("/comments"))return reply({error:"method_not_allowed"},405);
    const document=await docsGet(id,token,true);
    return reply({document});
  }catch(error){return errorResponse(error)}
}
