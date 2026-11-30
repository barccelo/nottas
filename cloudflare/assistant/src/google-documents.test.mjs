import {test} from "node:test";
import assert from "node:assert/strict";
import {docsRoutes,docsOAuthCallback,fetchGoogleDocsNoRedirect} from "./google-documents.js";

function fakeEnv(){
  const queries=[];
  const prep=sql=>{
    queries.push(sql);
    const statement={bind(){return this},async first(){return null},async run(){return {meta:{changes:1}}}};
    return statement;
  };
  return {env:{DB:{prepare:prep},GOOGLE_CALENDAR_CLIENT_ID:"test-oauth-client",
    GOOGLE_CALENDAR_CLIENT_SECRET:"test-oauth-secret"},queries};
}
const auth={userId:"nottas-person-1"};
const url=path=>new URL("https://nottas-assistant-api.losrobles.workers.dev"+path);

test("Google Docs connection is separate from Calendar and never exposes refresh credentials",async()=>{
  const {env,queries}=fakeEnv();
  const response=await docsRoutes(new Request(url("/v1/docs/connection")),url("/v1/docs/connection"),auth,env);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{connected:false,accountEmail:"",connectedAt:0,configured:true});
  assert.equal(queries.some(sql=>sql.includes("google_calendar_connections")),false);
  assert.equal(queries.some(sql=>sql.includes("google_document_connections")),true);
  assert.equal(response.headers.get("cache-control"),"private, no-store");
});
test("OAuth uses system browser URL, PKCE and Google Docs scope only",async()=>{
  const {env}=fakeEnv();
  const request=new Request(url("/v1/docs/connect"),{method:"POST"});
  const result=await docsRoutes(request,url("/v1/docs/connect"),auth,env);
  assert.equal(result.status,200);
  const body=await result.json(),google=new URL(body.authorizationUrl);
  assert.equal(google.hostname,"accounts.google.com");
  assert.equal(google.pathname,"/o/oauth2/v2/auth");
  assert.equal(google.searchParams.get("scope"),"openid email https://www.googleapis.com/auth/documents");
  assert.equal(google.searchParams.get("code_challenge_method"),"S256");
  assert.equal(google.searchParams.get("redirect_uri"),"https://nottas-assistant-api.losrobles.workers.dev/v1/docs/oauth/callback");
  assert.ok(google.searchParams.get("state"));
  assert.equal(body.access_token,undefined);
});
test("A user cannot request an arbitrary document without their own authorization",async()=>{
  const {env}=fakeEnv();
  const path="/v1/docs/documents/0123456789abcdefghijklmnopqrstuvwxyz";
  const response=await docsRoutes(new Request(url(path)),url(path),auth,env);
  assert.equal(response.status,409);
  assert.deepEqual(await response.json(),{error:"docs_not_connected"});
});
test("Google Docs OAuth callback requires single-use state",async()=>{
  const {env}=fakeEnv();
  const response=await docsOAuthCallback(new Request(url("/v1/docs/oauth/callback?state=unknown&code=sample")),env);
  assert.equal(response.status,400);
  const html=await response.text();
  assert.match(html,/ha expirado/i);
  assert.equal(response.headers.get("referrer-policy"),"no-referrer");
});

test("Google Docs fetch uses the Worker-compatible manual redirect mode",async()=>{
  const original=globalThis.fetch;
  try{
    globalThis.fetch=async (url,init)=>{
      assert.equal(init.redirect,"manual");
      assert.equal(init.headers.authorization,"Bearer test-token");
      return new Response('{"ok":true}',{status:200,headers:{"content-type":"application/json"}});
    };
    const response=await fetchGoogleDocsNoRedirect("https://docs.googleapis.com/v1/documents/test",{headers:{authorization:"Bearer test-token"}});
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{ok:true});
  }finally{globalThis.fetch=original}
});
test("Google Docs fetch never follows a redirect with the bearer credential",async()=>{
  const original=globalThis.fetch;
  try{
    globalThis.fetch=async (_url,init)=>{
      assert.equal(init.redirect,"manual");
      return new Response(null,{status:302,headers:{location:"https://another.example/"}});
    };
    await assert.rejects(
      ()=>fetchGoogleDocsNoRedirect("https://docs.googleapis.com/v1/documents/test",{headers:{authorization:"Bearer test-token"}}),
      /docs_unexpected_redirect/
    );
  }finally{globalThis.fetch=original}
});
