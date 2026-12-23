/* Casa em Dia v1.1.1 — Etapa 1 local
   Somente Marcelo tem acesso neste primeiro momento.
   Sem Supabase configurado: modo demonstração, dados só neste aparelho. */
const APP_VERSION="1.1.1";
const $=s=>document.querySelector(s);
const money=v=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
let sb=null,user=null,txs=[];
function toast(m){const t=$("#toast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,3500)}
function showError(e){toast(e.message||String(e))}
const Demo={
  users:JSON.parse(localStorage.getItem("fin-users")||"[]"),
  saveUsers(){localStorage.setItem("fin-users",JSON.stringify(this.users))},
  load(){return JSON.parse(localStorage.getItem("fin-txs")||"[]")},
  save(t){localStorage.setItem("fin-txs",JSON.stringify(t))}
};
async function init(){
  document.querySelector("[data-app-version]").textContent=APP_VERSION;
  const now=new Date();$("#month").value=now.toISOString().slice(0,7);$("#tx-date").value=now.toISOString().slice(0,10);
  if(window.APP_CONFIG.supabaseUrl&&window.supabase) sb=window.supabase.createClient(window.APP_CONFIG.supabaseUrl,window.APP_CONFIG.supabaseAnonKey);
  if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
  bind(); checkVersion();
  if(sb){try{const {data,error}=await sb.auth.getUser();
    if(data.user){user=data.user;localStorage.setItem("fin-session",JSON.stringify({id:user.id,email:user.email,name:user.user_metadata?.name}));await enter();}
    else if(error||!navigator.onLine){const saved=localStorage.getItem("fin-session");if(saved){user=JSON.parse(saved);await enter();toast("Sem internet: mostrando seus dados guardados.");}}
  }catch{const saved=localStorage.getItem("fin-session");if(saved){user=JSON.parse(saved);await enter();}}}
  else {const saved=localStorage.getItem("fin-session"); if(saved){user=JSON.parse(saved);await enter();}}
}
function bind(){
  $("#login-form").addEventListener("submit",async e=>{e.preventDefault();try{
    const email=$("#login-email").value.trim(),password=$("#login-password").value;
    if(sb){const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;user=data.user;localStorage.setItem("fin-session",JSON.stringify({id:user.id,email:user.email,name:user.user_metadata?.name}));}
    else{const u=Demo.users.find(u=>u.email===email&&u.password===password);if(!u)throw new Error("E-mail ou senha não conferem.");user={id:u.email,email,name:u.name};localStorage.setItem("fin-session",JSON.stringify(user));}
    await enter();}catch(err){showError(err)}});
  $("#signup-form").addEventListener("submit",async e=>{e.preventDefault();try{
    const name=$("#signup-name").value.trim(),email=$("#signup-email").value.trim(),password=$("#signup-password").value;
    if(sb){const {data,error}=await sb.auth.signUp({email,password,options:{data:{name}}});if(error)throw error;user=data.user;}
    else{if(Demo.users.some(u=>u.email===email))throw new Error("Essa conta já existe.");Demo.users.push({name,email,password});Demo.saveUsers();user={id:email,email,name};localStorage.setItem("fin-session",JSON.stringify(user));}
    await enter();toast("Conta criada. Bem-vindo(a)!");}catch(err){showError(err)}});
  $("#logout").addEventListener("click",async()=>{if(sb)await sb.auth.signOut();localStorage.removeItem("fin-session");location.reload()});
  $("#month").addEventListener("change",render);
  $("#tx-form").addEventListener("submit",async e=>{e.preventDefault();try{
    const tx={kind:$("#tx-kind").value,who:$("#tx-who").value,category:$("#tx-cat").value,description:$("#tx-desc").value.trim(),amount:Number($("#tx-amount").value),date:$("#tx-date").value,fixed:$("#tx-fixed").checked,created_by:user.email};
    if(sb){const {error}=await sb.from("transactions").insert(tx);if(error)throw error;await load();}
    else{tx.id=Date.now();txs.push(tx);Demo.save(txs);render();}
    e.target.reset();$("#tx-date").value=new Date().toISOString().slice(0,10);toast("Lançamento salvo.");}catch(err){showError(err)}});
}
async function enter(){$("#auth-view").hidden=true;$("#app-view").hidden=false;$("#user-name").textContent="Olá, "+(user.name||user.user_metadata?.name||user.email);await load()}
async function load(){
  if(sb){try{const {data,error}=await sb.from("transactions").select("*").order("date",{ascending:false});
    if(error)throw error;txs=data;localStorage.setItem("fin-txs-cache",JSON.stringify(txs));}
    catch{txs=JSON.parse(localStorage.getItem("fin-txs-cache")||"[]");}}
  else txs=Demo.load();
  render();
}
function monthTxs(){const m=$("#month").value;return txs.filter(t=>t.date.startsWith(m)||t.fixed)}
function render(){
  const list=monthTxs();
  const sum=k=>list.filter(t=>t.kind===k).reduce((a,t)=>a+Number(t.amount),0);
  $("#sum-in").textContent=money(sum("in"));$("#sum-out").textContent=money(sum("out"));$("#sum-left").textContent=money(sum("in")-sum("out"));
  $("#tx-list").innerHTML=list.length?list.map(t=>`<li><span>${t.kind==="in"?"🟢":"🔴"} ${t.description||t.category}<br><small>${t.who} · ${t.category} · ${t.date.split("-").reverse().join("/")}${t.fixed?" · fixa":""}</small></span><span>${money(Number(t.amount))} <button data-del="${t.id}" aria-label="Apagar">✕</button></span></li>`).join(""):"<li>Nenhum lançamento neste mês ainda.</li>";
  const fixed=txs.filter(t=>t.fixed);
  $("#fixed-list").innerHTML=fixed.length?fixed.map(t=>`<li><span>${t.description||t.category}<br><small>vence dia ${t.date.slice(8,10)} · ${t.who}</small></span><strong>${money(Number(t.amount))}</strong></li>`).join(""):"<li>Nenhuma conta fixa cadastrada.</li>";
  document.querySelectorAll("[data-del]").forEach(btn=>btn.addEventListener("click",async()=>{
    if(sb)await sb.from("transactions").delete().eq("id",btn.dataset.del);
    else{txs=txs.filter(t=>String(t.id)!==btn.dataset.del);Demo.save(txs)}
    await load();toast("Lançamento apagado.");}));
}
async function checkVersion(){try{const r=await fetch("version.json",{cache:"no-store"});if(!r.ok)return;const v=await r.json();
  if(v.version&&v.version!==APP_VERSION){toast(`Nova versão ${v.version} disponível. Atualizando...`);
  if("serviceWorker" in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg)await reg.update()}
  if(sessionStorage.getItem("updated-to")!==v.version){sessionStorage.setItem("updated-to",v.version);setTimeout(()=>location.reload(),2500)}}}catch{}}
document.addEventListener("DOMContentLoaded",()=>init().catch(showError));

/* Instalação PWA */
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",(e)=>{e.preventDefault();deferredInstall=e;showInstall();});
function showInstall(){const box=document.querySelector("#install-box");if(!box)return;if(window.matchMedia("(display-mode: standalone)").matches||navigator.standalone)return;box.classList.remove("hidden");const hint=document.querySelector("#install-hint");if(/iphone|ipad/i.test(navigator.userAgent))hint.textContent="No iPhone: Compartilhar → Adicionar à Tela de Início.";else if(!deferredInstall)hint.textContent="Se o botão não abrir, usa o menu ⋮ do Chrome → Instalar aplicativo.";}
document.querySelector("#install-btn")?.addEventListener("click",async()=>{if(deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;}else showInstall();});
window.addEventListener("load",showInstall);
