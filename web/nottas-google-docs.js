/* Nottas Docs: read-only Google documents and comments, no Google tokens in client. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const state={id:"",doc:null,account:null,requestId:0,tab:"document",range:null,busy:false,opened:false,replyId:""};
function bridge(){return window.NottasDocsBridge}
function googleId(raw){
  try{
    const u=new URL(String(raw),location.href);
    const m=u.hostname==="docs.google.com"&&u.protocol==="https:"&&u.pathname.match(/^\/document\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{10,150})(?:\/|$)/);
    return m?m[1]:"";
  }catch(_){return ""}
}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n}
function setStatus(value){$("ndStatus").textContent=String(value||"")}
async function req(path,options){
  if(!bridge()?.connected?.())throw Error("docs_nottas_login_required");
  return bridge().request(path,options||{});
}
function errText(e){
  const key=String(e?.message||e||"");
  const errors={
    docs_nottas_login_required:"Registra este teléfono o inicia sesión en Nottas para conectar Google Docs.",
    docs_not_connected:"Conecta tu cuenta de Google.",
    docs_access_denied:"Tu cuenta no tiene acceso al documento. Revisa los permisos compartidos en Google Docs.",
    docs_google_reauthorization_required:"Google necesita renovar la autorización. Desvincula y vuelve a conectar tu cuenta.",
    docs_comment_forbidden:"Tu cuenta de Google no tiene permiso para comentar.",
    docs_comment_unconfirmed:"Google no confirmó el comentario. Consulta el historial antes de reintentar.",
    docs_document_changed:"El documento cambió. Actualízalo antes de enviar el comentario.",
    docs_oauth_unconfigured:"La conexión con Google Docs aún no está configurada en Google Cloud.",
    docs_document_too_large:"El archivo supera el límite de este visor ligero.",
    docs_rate_limited:"Google ha limitado temporalmente las solicitudes.",
    docs_service_unavailable:"El documento no está disponible temporalmente."
  };
  return errors[key]||"No se pudo completar la operación. "+key.slice(0,100);
}
function external(){
  if(!state.id)return;
  const url="https://docs.google.com/document/d/"+encodeURIComponent(state.id)+"/edit";
  if(bridge()?.external)bridge().external(url);
  else window.open(url,"_blank","noopener,noreferrer");
}
function empty(title,body,label,action){
  const host=$("ndDocument");host.replaceChildren();
  const box=el("section","ndEmpty"),h=el("h3","",title),p=el("p","",body);box.append(h,p);
  if(label&&action){const btn=el("button","ndPrimary",label);btn.type="button";btn.addEventListener("click",action);box.append(btn)}
  host.append(box);
}
function setup(){
  if($("nottasDocsOverlay"))return;
  const root=el("div","ndOverlay");root.id="nottasDocsOverlay";root.hidden=true;
  root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-label","Google Docs");
  root.innerHTML=[
    '<header class="ndTop">',
    '<button id="ndBack" class="ndIcon" type="button" aria-label="Cerrar documento">‹</button>',
    '<div class="ndHeading"><strong id="ndTitle">Google Docs</strong><small id="ndSubtitle">Vista dentro de Nottas</small></div>',
    '<button id="ndRefresh" class="ndIcon" type="button" aria-label="Actualizar documento" title="Actualizar">↻</button>',
    '<button id="ndExternal" class="ndIcon" type="button" aria-label="Abrir en Google Docs" title="Abrir en Google Docs">↗</button>',
    '</header><nav class="ndSwitch" role="tablist">',
    '<button id="ndDocumentTab" role="tab" type="button" aria-selected="true">Documento</button>',
    '<button id="ndCommentsTab" role="tab" type="button" aria-selected="false">Comentarios <span id="ndCommentCount"></span></button>',
    '</nav><div class="ndContent"><div id="ndDocument" class="ndDocument" role="tabpanel"></div>',
    '<div id="ndComments" class="ndComments" role="tabpanel" hidden></div></div>',
    '<footer class="ndFooter"><span id="ndStatus" aria-live="polite"></span>',
    '<button id="ndCommentAction" class="ndPrimary" type="button" hidden>Comentar párrafo</button></footer>',
    '<section id="ndCompose" class="ndCompose" hidden><div class="ndComposeInner">',
    '<h3 id="ndComposeTitle">Comentario</h3><p id="ndComposeContext"></p>',
    '<textarea id="ndComposeText" maxlength="1800" rows="3" placeholder="Escribe tu observación…" aria-label="Comentario de Google Docs"></textarea>',
    '<div class="ndComposeActions"><button id="ndComposeCancel" type="button">Cancelar</button>',
    '<button id="ndComposeSend" class="ndPrimary" type="button">Publicar</button></div></div></section>'
  ].join("");
  document.body.append(root);
  $("ndBack").addEventListener("click",close);
  $("ndRefresh").addEventListener("click",load);
  $("ndExternal").addEventListener("click",external);
  $("ndDocumentTab").addEventListener("click",()=>tab("document"));
  $("ndCommentsTab").addEventListener("click",()=>tab("comments"));
  $("ndCommentAction").addEventListener("click",()=>compose("create"));
  $("ndComposeCancel").addEventListener("click",()=>{$("ndCompose").hidden=true});
  $("ndComposeSend").addEventListener("click",sendComment);
}
function tab(value){
  state.tab=value;
  $("ndDocument").hidden=value!=="document";$("ndComments").hidden=value!=="comments";
  $("ndDocumentTab").setAttribute("aria-selected",String(value==="document"));
  $("ndCommentsTab").setAttribute("aria-selected",String(value==="comments"));
  $("ndCommentAction").hidden=value!=="document"||!state.range||!state.doc?.commentsAccessible;
}
function close(){
  state.opened=false;state.requestId++;
  if($("nottasDocsOverlay"))$("nottasDocsOverlay").hidden=true;
  document.body.classList.remove("ndIsOpen");
  state.id="";state.doc=null;state.range=null;
}
function open(url){
  const id=googleId(url);if(!id)return false;
  setup();state.id=id;state.doc=null;state.range=null;state.tab="document";state.opened=true;
  $("nottasDocsOverlay").hidden=false;document.body.classList.add("ndIsOpen");tab("document");load();return true;
}
async function connect(){
  try{
    setStatus("Solicitando conexión…");
    const result=await req("/v1/docs/connect",{method:"POST"});
    const url=result.authorizationUrl;
    if(!/^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/.test(url||""))throw Error("Enlace de Google incorrecto");
    if(bridge()?.oauth){
      bridge().oauth(url);
      empty("Autoriza Google Docs","Inicia sesión en el navegador, concede permiso y regresa a Nottas. Después pulsa Comprobar conexión.","Comprobar conexión",load);
    }else{
      // Browsers can block popups opened after await; keep a real user-click link.
      empty("Autoriza Google Docs","Google abrirá en una nueva pestaña para solicitar tu permiso.","Abrir autorización",()=>{
        window.open(url,"_blank","noopener,noreferrer");
        empty("Volver a Nottas","Después de autorizar Google, regresa a esta pestaña.","Comprobar conexión",load);
      });
    }
    setStatus("Autorización pendiente");
  }catch(e){empty("Error de conexión",errText(e),"Reintentar",connect);setStatus("Sin conexión")}
}
async function disconnect(){
  try{await req("/v1/docs/disconnect",{method:"POST"});load()}catch(e){setStatus(errText(e))}
}
async function load(){
  if(!state.opened||!state.id)return;
  const sequence=++state.requestId,id=state.id;
  state.doc=null;state.range=null;$("ndCommentAction").hidden=true;
  empty("Cargando documento","Consultando Google Docs…");$("ndComments").replaceChildren();
  $("ndTitle").textContent="Google Docs";setStatus("Cargando…");
  try{
    const account=await req("/v1/docs/connection");
    if(sequence!==state.requestId)return;
    state.account=account;
    if(!account.configured){empty("Google Docs no configurado","Falta habilitar Google Docs API y su permiso en Google Cloud.","Abrir en Google Docs",external);setStatus("Pendiente de configuración");return}
    if(!account.connected){empty("Conectar Google Docs","Autoriza tu propia cuenta de Google para ver este documento y comentarlo. Nottas no guardará una copia.","Conectar Google",connect);setStatus("Cuenta no conectada");return}
    const result=await req("/v1/docs/documents/"+encodeURIComponent(id));
    if(sequence!==state.requestId)return;
    state.doc=result.document;
    $("ndTitle").textContent=String(state.doc.title||"Documento").slice(0,100);
    $("ndSubtitle").textContent=account.accountEmail||"Google Docs · Solo lectura";
    drawDocument(state.doc);drawComments(state.doc);
    tab(state.tab);
    setStatus("Vista ligera · Selecciona un párrafo para comentar");
  }catch(e){
    if(sequence!==state.requestId)return;
    const relog=String(e?.message||"").includes("reauthorization");
    empty("No se pudo abrir",errText(e),relog?"Desvincular cuenta":"Reintentar",relog?disconnect:load);
    setStatus("Documento no disponible");
  }
}
function nodeForRun(obj,doc){
  if(obj.textRun){
    const t=obj.textRun,style=t.textStyle||{};
    const span=el("span","",t.content||"");
    if(style.bold)span.style.fontWeight="700";
    if(style.italic)span.style.fontStyle="italic";
    if(style.underline)span.style.textDecoration="underline";
    if(style.strikethrough)span.style.textDecoration="line-through";
    if(style.fontSize?.magnitude)span.style.fontSize=Math.max(9,Math.min(30,Number(style.fontSize.magnitude)))+"px";
    const rgb=style.foregroundColor?.color?.rgbColor;
    if(rgb)span.style.color="rgb("+[rgb.red,rgb.green,rgb.blue].map(v=>Math.max(0,Math.min(255,Math.round(Number(v||0)*255)))).join(",")+")";
    const url=style.link?.url;
    if(url&&/^https:\/\//.test(url)){
      const a=el("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.append(span);return a;
    }
    return span;
  }
  if(obj.inlineObjectElement){
    const uri=doc.inlineObjects?.[obj.inlineObjectElement.inlineObjectId]?.inlineObjectProperties?.embeddedObject?.imageProperties?.contentUri;
    if(uri)try{
      const u=new URL(uri);
      if(u.protocol==="https:"&&(u.hostname==="googleusercontent.com"||u.hostname.endsWith(".googleusercontent.com"))){
        const image=el("img","ndImage");image.src=uri;image.loading="lazy";image.alt="Imagen del documento";image.referrerPolicy="no-referrer";return image;
      }
    }catch(_){}
    return el("span","ndPlaceholder","[Imagen del documento]");
  }
  if(obj.pageBreak||obj.horizontalRule)return el("hr","ndBreak");
  if(obj.richLink)return el("span","","[Enlace enriquecido]");
  return el("span");
}
function paragraph(item,tabId,doc){
  const p=item.paragraph||{},style=p.paragraphStyle||{},type=style.namedStyleType||"";
  const tag=type==="TITLE"?"h1":type==="SUBTITLE"?"h2":type==="HEADING_1"?"h2":type.startsWith("HEADING_")?"h3":"p";
  const div=el(tag,"ndParagraph");
  if(p.bullet)div.classList.add("ndBullet");
  if(style.alignment==="CENTER")div.style.textAlign="center";
  if(style.alignment==="END")div.style.textAlign="right";
  if(style.alignment==="JUSTIFIED")div.style.textAlign="justify";
  (p.elements||[]).forEach(part=>div.append(nodeForRun(part,doc)));
  const texts=document.createTreeWalker(div,NodeFilter.SHOW_TEXT),ends=[];
  while(texts.nextNode())ends.push(texts.currentNode);
  const last=ends[ends.length-1];if(last?.textContent.endsWith("\n"))last.textContent=last.textContent.slice(0,-1);
  const first=Number(item.startIndex),end=Number(item.endIndex);
  if(Number.isSafeInteger(first)&&Number.isSafeInteger(end)&&end>first+1){
    const range={startIndex:first,endIndex:end-1};if(tabId)range.tabId=tabId;
    div.addEventListener("click",event=>{
      if(event.target.closest("a"))return;
      document.querySelectorAll(".ndParagraph.ndSelected").forEach(n=>n.classList.remove("ndSelected"));
      div.classList.add("ndSelected");state.range=range;
      $("ndCommentAction").hidden=!state.doc?.commentsAccessible;
      setStatus(state.doc?.commentsAccessible?"Párrafo seleccionado · Puedes comentar":"Solo lectura · Sin permiso para comentar");
    });
  }
  return div;
}
function renderBlocks(content,tabId,doc,target,depth=0){
  if(depth>8)return;
  for(const item of (content||[]).slice(0,3000)){
    if(item.paragraph)target.append(paragraph(item,tabId,doc));
    else if(item.table){
      const table=el("table","ndTable");
      for(const row of item.table.tableRows||[]){
        const tr=el("tr");
        for(const cell of row.tableCells||[]){
          const td=el("td");renderBlocks(cell.content,tabId,doc,td,depth+1);tr.append(td);
        }
        table.append(tr);
      }
      target.append(table);
    }else if(item.tableOfContents)renderBlocks(item.tableOfContents.content,tabId,doc,target,depth+1);
  }
}
function renderTab(tab,doc,host){
  const page=el("article","ndPage"),tabId=String(tab.tabProperties?.tabId||"");
  if(doc.tabs?.length>1&&tab.tabProperties?.title)page.append(el("h3","ndTabTitle",tab.tabProperties.title));
  renderBlocks(tab.documentTab?.body?.content||[],tabId,doc,page);
  host.append(page);
  (tab.childTabs||[]).forEach(child=>renderTab(child,doc,host));
}
function drawDocument(doc){
  const host=$("ndDocument");host.replaceChildren();
  if(doc.tabs?.length)doc.tabs.forEach(tab=>renderTab(tab,doc,host));
  else{const page=el("article","ndPage");renderBlocks(doc.body?.content||[],"",doc,page);host.append(page)}
  if(!host.querySelector(".ndParagraph,.ndTable"))empty("Documento sin contenido visible","Usa Google Docs para consultar su formato completo.","Abrir en Google Docs",external);
}
function commentCard(c){
  const card=el("article","ndCommentCard"),head=c.headPost||{};
  const row=el("div","ndCommentTop");
  row.append(el("strong","",head.author?.displayName||"Colaborador"));
  if(head.createTime){const d=new Date(head.createTime);if(!Number.isNaN(d.getTime()))row.append(el("small","",d.toLocaleString("es",{dateStyle:"medium",timeStyle:"short"})))}
  card.append(row);
  if(c.plainTextQuote)card.append(el("blockquote","ndQuote",c.plainTextQuote));
  card.append(el("p","",head.deleted?"Comentario eliminado":head.content||""));
  for(const p of c.replies||[]){
    if(p.deleted)continue;
    const rep=el("div","ndReply");rep.append(el("strong","",p.author?.displayName||"Colaborador"),el("p","",p.content||""));card.append(rep);
  }
  const actions=el("div","ndCommentActions");
  const reply=el("button","","Responder");reply.type="button";reply.addEventListener("click",()=>compose("reply",c.commentId));
  actions.append(reply);
  const button=el("button","",c.status==="RESOLVED"?"Reabrir":"Resolver");
  button.type="button";button.addEventListener("click",()=>toggleComment(c.status==="RESOLVED"?"reopen":"resolve",c.commentId));
  actions.append(button);card.append(actions);
  if(c.status==="RESOLVED")card.classList.add("ndResolved");
  return card;
}
function drawComments(doc){
  const host=$("ndComments");host.replaceChildren();
  const comments=Array.isArray(doc.comments)?doc.comments:[];
  $("ndCommentCount").textContent=comments.length?String(comments.length):"";
  if(!doc.commentsAccessible){host.append(el("p","ndInfo","Google permite consultar el documento, pero esta cuenta no puede acceder a sus comentarios."));return}
  if(!comments.length)host.append(el("p","ndInfo","Todavía no hay comentarios. Vuelve al documento y selecciona un párrafo para comentar."));
  comments.forEach(c=>host.append(commentCard(c)));
}
function compose(mode,commentId=""){
  if(!state.doc?.commentsAccessible)return;
  state.replyId=mode==="reply"?commentId:"";
  $("ndComposeTitle").textContent=mode==="reply"?"Responder comentario":"Nuevo comentario";
  $("ndComposeContext").textContent=mode==="reply"?"Responderás en el documento original.":"El comentario se vinculará al párrafo seleccionado.";
  $("ndComposeText").value="";$("ndCompose").hidden=false;$("ndComposeText").focus();
}
async function toggleComment(action,id){
  if(state.busy)return;state.busy=true;setStatus(action==="resolve"?"Resolviendo comentario…":"Reabriendo comentario…");
  try{
    await req("/v1/docs/documents/"+encodeURIComponent(state.id)+"/comments",{method:"POST",body:{action,commentId:id}});
    await load();tab("comments");
  }catch(e){setStatus(errText(e))}
  finally{state.busy=false}
}
async function sendComment(){
  if(state.busy)return;
  const content=$("ndComposeText").value.trim();
  if(!content){setStatus("Escribe tu comentario");return}
  const body=state.replyId?{action:"reply",commentId:state.replyId,content}:{action:"create",range:state.range,content,revisionId:state.doc?.revisionId||""};
  if(body.action==="create"&&!body.range)return;
  state.busy=true;$("ndComposeSend").disabled=true;
  try{
    await req("/v1/docs/documents/"+encodeURIComponent(state.id)+"/comments",{method:"POST",body});
    $("ndCompose").hidden=true;await load();tab("comments");
  }catch(e){setStatus(errText(e))}
  finally{state.busy=false;$("ndComposeSend").disabled=false}
}
document.addEventListener("click",event=>{
  if(event.defaultPrevented)return;
  const anchor=event.target?.closest?.("a[href]");
  if(!anchor||anchor.closest("#nottasDocsOverlay"))return;
  if(!googleId(anchor.href))return;
  event.preventDefault();event.stopImmediatePropagation();open(anchor.href);
},true);
document.addEventListener("keydown",event=>{
  if(event.key!=="Escape"||!state.opened)return;
  if(!$("ndCompose").hidden){$("ndCompose").hidden=true;return}
  event.preventDefault();close();
},true);
document.addEventListener("visibilitychange",()=>{
  if(!document.hidden&&state.opened&&state.id&&!state.doc)load();
});
function back(){
  if(!state.opened)return false;
  if(!$("ndCompose").hidden){$("ndCompose").hidden=true;return true}
  close();return true;
}
window.NottasDocs={open,close,back,parseLink:googleId};
})();