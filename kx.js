/* KYNEX Banco — camada de visual e usabilidade (não altera dados nem a sincronização) */
(function(){
 const IC={eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',off:'<path d="m3 3 18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',down:'<path d="M17 7 7 17M16 17H7V8"/>',up:'<path d="M7 17 17 7M8 7h9v9"/>',cal:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',bag:'<path d="M5 7h14l-1 14H6z"/><path d="M9 7a3 3 0 0 1 6 0"/>',card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'};
 const svg=(n,s)=>'<svg width="'+(s||20)+'" height="'+(s||20)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[n]+'</svg>';
 const $=id=>document.getElementById(id);
 const e=s=>(typeof esc==='function'?esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
 const R=v=>(typeof money==='function'?money(v):(Number(v)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}));
 const pad=n=>String(n).padStart(2,'0');
 const mk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1);
 const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
 const mesNome=(k,curto)=>{const[y,m]=k.split('-').map(Number);const n=new Date(y,m-1,1).toLocaleDateString('pt-BR',{month:curto?'short':'long'}).replace('.','');return n};
 const soma=a=>a.reduce((s,t)=>s+(Number(t.amount)||0),0);
 const TX=()=>(typeof db!=='undefined'&&Array.isArray(db.transactions))?db.transactions:[];
 const CARDS=()=>(typeof db!=='undefined'&&Array.isArray(db.cards))?db.cards:[];
 let hide=false;try{hide=localStorage.getItem('kx.hide')==='1'}catch(_){}

 function periodo(){
  const m=$('dashboardMonthFilter'),y=$('dashboardYearFilter'),now=new Date();
  const cur=new Date(+(y&&y.value)||now.getFullYear(),(+(m&&m.value)||now.getMonth()+1)-1,1);
  return{key:mk(cur),prev:mk(new Date(cur.getFullYear(),cur.getMonth()-1,1)),next:mk(new Date(cur.getFullYear(),cur.getMonth()+1,1)),cur,hoje:hoje()};
 }

 /* ---------- cartão de saldo + atalhos ---------- */
 function build(){
  const dash=$('dashboard');if(!dash||$('kxHero'))return;
  const el=document.createElement('div');el.className='kx-hero';el.id='kxHero';
  el.innerHTML='<div class="kx-bal"><div class="r1"><span id="kxLab">Resumo do mês</span><button type="button" class="kx-eye" id="kxEye"></button></div><div class="kx-num" id="kxNum">R$ 0,00</div><div class="kx-dl" id="kxDl"></div><div class="kx-io"><div><small id="kxL1">Entradas</small><b id="kxV1">R$ 0,00</b></div><div><small id="kxL2">Saídas</small><b id="kxV2">R$ 0,00</b></div></div></div>'+
   '<div class="kx-qa" role="list"><button type="button" data-kx="purchases"><i>'+svg('bag',22)+'</i>Nova compra</button><button type="button" data-kx="cards"><i>'+svg('card',22)+'</i>Cartões</button><button type="button" data-kx="receivables"><i>'+svg('down',22)+'</i>A receber</button><button type="button" data-kx="loans"><i>'+svg('cal',22)+'</i>Empréstimos</button><button type="button" data-kx="goals"><i>'+svg('target',22)+'</i>Metas</button><button type="button" data-kx="revenues"><i>'+svg('up',22)+'</i>Entrada</button></div>';
  const filtro=dash.querySelector('.dash-filterbar'),head=dash.querySelector('.dash-head');const h2=head&&head.querySelector('h2');if(h2)h2.textContent='Início';
  if(head){head.after(el);if(filtro){filtro.classList.add('kx-periodo');head.appendChild(filtro)}}else dash.prepend(el);
  const extra=document.createElement('div');extra.className='kx-row2';extra.id='kxExtra';
  extra.innerHTML='<div class="card kx-panel" id="kxFaturas"></div><div class="card kx-panel" id="kxFuturo"></div>';
  el.after(extra);
  el.addEventListener('click',ev=>{const b=ev.target.closest('[data-kx]');if(!b)return;if(b.dataset.kx==='purchases'&&typeof showPurchaseForm==='function'&&$('kxSheet')){showPurchaseForm();return}if(typeof navigateToPage==='function')navigateToPage(b.dataset.kx)});
  extra.addEventListener('click',ev=>{const b=ev.target.closest('[data-kx]');if(b&&typeof navigateToPage==='function')navigateToPage(b.dataset.kx)});
  $('kxEye').onclick=()=>{hide=!hide;try{localStorage.setItem('kx.hide',hide?'1':'0')}catch(_){}aplicarOlho()};
 }
 function aplicarOlho(){
  document.body.classList.toggle('kx-hide',hide);
  const b=$('kxEye');if(b){b.innerHTML=svg(hide?'off':'eye');b.setAttribute('aria-label',hide?'Mostrar valores':'Esconder valores')}
 }
 function set(id,v){const x=$(id);if(x)x.textContent=v}
 function valor(id,v){const x=$(id);if(!x)return;const t=R(v),m=t.match(/^(-?)\s*R\$\s*(.*)$/);if(!m){x.textContent=t;return}x.innerHTML=(m[1]?'<span class="kx-sg">−</span>':'')+'<span class="kx-cur">R$</span>'+e(m[2]).replace(/,(\d\d)$/,'<span class="kx-cents">,$1</span>')}

 function preencher(){
  build();aplicarOlho();
  const P=periodo(),tx=TX(),noMes=k=>tx.filter(t=>(t.date||'').slice(0,7)===k);
  const mes=noMes(P.key),ant=noMes(P.prev);
  const ent=soma(mes.filter(t=>t.type==='Receita')),sai=soma(mes.filter(t=>t.type==='Despesa'));
  const entA=soma(ant.filter(t=>t.type==='Receita')),saiA=soma(ant.filter(t=>t.type==='Despesa'));
  const temReceita=tx.some(t=>t.type==='Receita');
  const nome=mesNome(P.key);
  if(temReceita){
   set('kxLab','Resultado de '+nome);valor('kxNum',ent-sai);
   set('kxL1','Entradas');set('kxV1',R(ent));set('kxL2','Saídas');set('kxV2',R(sai));
   const d=(ent-sai)-(entA-saiA);
   set('kxDl',ant.length?(d>=0?'+ ':'− ')+R(Math.abs(d))+' em relação a '+mesNome(P.prev):'Sem lançamentos em '+mesNome(P.prev)+' para comparar');
  }else{
   const vencido=soma(mes.filter(t=>t.type==='Despesa'&&(t.date||'')<=P.hoje));
   set('kxLab','Gastos de '+nome);valor('kxNum',sai);
   set('kxL1','Já vencido');set('kxV1',R(vencido));set('kxL2','A vencer no mês');set('kxV2',R(sai-vencido));
   const d=sai-saiA;
   set('kxDl',ant.length?(Math.abs(d)<0.005?'Igual a '+mesNome(P.prev):(d>0?'+ ':'− ')+R(Math.abs(d))+(d>0?' a mais':' a menos')+' que em '+mesNome(P.prev)):'Sem gastos em '+mesNome(P.prev)+' para comparar');
  }
  nomePainel();
  carregarFaturas();faturas(P);futuro(P);limpar();outros();
  try{telaCartoes();telaCompras()}catch(err){console.error('kx telas',err)}
 }

 /* ---------- faturas por cartão ---------- */
 function nomeCartao(c){
  const n=String(c.name||'').trim();
  return n&&!/^cart[aã]o$/i.test(n)?n:'Cartão '+(c.dueDay?'venc. dia '+c.dueDay:'sem nome');
 }
 function faturas(P){
  const box=$('kxFaturas');if(!box)return;
  const desp=TX().filter(t=>t.type==='Despesa'&&t.cardId);
  const linhas=CARDS().map(c=>{
   const m=desp.filter(t=>t.cardId===c.id),lim=Number(c.limit)||0;
   const mes=soma(m.filter(t=>(t.date||'').slice(0,7)===P.key)),prox=soma(m.filter(t=>(t.date||'').slice(0,7)===P.next)),fut=soma(m.filter(t=>(t.date||'')>=P.hoje));
   return{c,lim,mes,prox,fut};
  }).filter(r=>r.mes||r.prox||r.fut).sort((a,b)=>b.mes-a.mes||b.prox-a.prox);
  const total=linhas.reduce((s,r)=>s+r.mes,0);
  box.innerHTML='<div class="kx-ph"><div><h3>Faturas por cartão</h3><p class="muted">'+(linhas.length?'Total de '+mesNome(P.key)+': <b class="kx-m">'+R(total)+'</b>':'Parcelas lançadas nos cartões aparecem aqui')+(($('dashboardAvailableLimit')||{}).textContent?'<br>Limite disponível: <b class="kx-m">'+e($('dashboardAvailableLimit').textContent)+'</b> de <span class="kx-m">'+e(($('dashboardTotalLimit')||{}).textContent||'')+'</span>':'')+'</p></div><button type="button" class="kx-lnk" data-kx="cards">Ver cartões →</button></div>'+
   (linhas.length?'<div class="kx-fat"><div class="kx-fh"><span>Cartão</span><span>'+e(mesNome(P.key,1))+'</span><span>'+e(mesNome(P.next,1))+'</span></div>'+linhas.map(r=>{
     const pct=r.lim>0?Math.min(100,r.fut/r.lim*100):0;
     return '<div class="kx-fr"><div class="kx-fn"><b>'+e(nomeCartao(r.c))+'</b><small>'+(r.c.dueDay?'Vence dia '+e(r.c.dueDay)+' · ':'')+(r.lim>0?Math.round(pct)+'% do limite comprometido':'sem limite cadastrado')+'</small>'+(r.lim>0?'<i class="kx-bar"><i style="width:'+pct.toFixed(1)+'%" class="'+(pct>=80?'alto':'')+'"></i></i>':'')+'</div><span class="kx-m">'+R(r.mes)+(r.mes?faturaBtn(r.c,P.key,r.mes):'')+'</span><span class="kx-m muted">'+R(r.prox)+'</span></div>'}).join('')+'</div>'
   :'<div class="empty">Nenhuma parcela de cartão neste período.</div>');
 }

 /* ---------- parcelas já contratadas ---------- */
 function futuro(P){
  const box=$('kxFuturo');if(!box)return;
  const desp=TX().filter(t=>t.type==='Despesa');
  const base=new Date(),meses=Array.from({length:6},(_,i)=>mk(new Date(base.getFullYear(),base.getMonth()+i,1)));
  const v=meses.map(k=>({k,v:soma(desp.filter(t=>(t.date||'').slice(0,7)===k))}));
  const max=Math.max(1,...v.map(x=>x.v));
  const futuras=desp.filter(t=>(t.date||'')>P.hoje);
  const ultima=futuras.reduce((m,t)=>(t.date||'')>m?t.date:m,'');
  const totalFut=soma(futuras);
  box.innerHTML='<div class="kx-ph"><div><h3>Já comprometido</h3><p class="muted">'+(totalFut?'<b class="kx-m">'+R(totalFut)+'</b> em parcelas futuras'+(ultima?' · última em '+e(mesNome(ultima.slice(0,7),1))+'/'+ultima.slice(0,4):''):'Nenhuma parcela futura')+'</p></div></div>'+
   '<div class="kx-cols">'+v.map(x=>'<div class="kx-col"><span class="kx-m">'+(x.v?R(x.v).replace(/,\d\d$/,''):'—')+'</span><i style="height:'+(x.v?Math.max(4,x.v/max*100):0)+'%"></i><small>'+e(mesNome(x.k,1))+'</small></div>').join('')+'</div>';
 }

 /* ---------- Início limpo, estilo banco ---------- */
 function limpar(){
  const dash=$('dashboard');if(!dash)return;
  dash.classList.add('kx-limpo');
  dash.querySelectorAll('.dash-kpis,.dash-main-grid').forEach(x=>x.hidden=true);
  const ub=$('upcomingBills'),pb=ub&&ub.closest('.panel,.card');
  const temConta=typeof db!=='undefined'&&Array.isArray(db.bills)&&db.bills.some(b=>b.status!=='paid');
  if(pb)pb.hidden=!temConta;
 }
 function outros(){
  const rc=$('recent'),pr=rc&&rc.closest('.panel,.card'),grid=pr&&pr.parentElement;if(!grid)return;
  let box=$('kxOutros');
  if(!box){box=document.createElement('div');box.className='card kx-panel';box.id='kxOutros';grid.insertBefore(box,pr.nextSibling);
   box.addEventListener('click',ev=>{const b=ev.target.closest('[data-kx]');if(b&&typeof navigateToPage==='function')navigateToPage(b.dataset.kx)})}
  const t=id=>(($(id)||{}).textContent||'').trim();
  const itens=[['receivables','A receber','openReceivables','Saldo pendente de terceiros'],['loans','Empréstimos','dashboardLoansDebt',t('dashboardLoansPending')],['financing','Financiamentos','dashboardFinancingDebt',t('dashboardFinancingPending')]];
  box.innerHTML='<div class="kx-ph"><div><h3>Outros valores</h3><p class="muted">O que entra e o que ainda falta pagar fora dos cartões</p></div></div>'+itens.map(([pg,nome,id,sub])=>'<button type="button" class="kx-ov" data-kx="'+pg+'"><span><b>'+nome+'</b><small>'+e(sub||'')+'</small></span><span class="kx-m">'+e(t(id)||'R$ 0,00')+'</span></button>').join('');
 }

 /* ---------- menu pelo uso real ---------- */
 function navSimples(){
  const nav=$('nav');if(!nav||nav.dataset.kx)return;nav.dataset.kx='1';
  const a=p=>nav.querySelector('a[data-page="'+p+'"]'),frag=document.createDocumentFragment();
  const rot={dashboard:'Início',receivables:'A receber',transactions:'Extrato'};
  ['dashboard','purchases','cards','receivables','loans','financing','goals'].forEach(p=>{const el=a(p);if(el){if(rot[p])el.textContent=rot[p];frag.appendChild(el)}});
  const g=document.createElement('div');g.className='nav-group';g.id='kxMais';
  g.innerHTML='<button type="button" class="nav-group-toggle" data-nav-group="mais" aria-expanded="false">Mais <span>⌄</span></button><div class="nav-submenu"></div>';
  const sub=g.querySelector('.nav-submenu');
  ['transactions','revenues','bills','reports'].forEach(p=>{const el=a(p);if(el){if(rot[p])el.textContent=rot[p];sub.appendChild(el)}});
  const cfg=a('settings');
  frag.appendChild(g);if(cfg)frag.appendChild(cfg);
  nav.innerHTML='';nav.appendChild(frag);
  const brand=document.querySelector('.sidebar .brand');
  if(brand&&!$('kxPainel')){const b=document.createElement('button');b.type='button';b.className='kx-painel';b.id='kxPainel';b.innerHTML='<small>Painel ativo</small><span id="kxPainelNome">—</span>';brand.after(b);
   b.onclick=()=>{if(typeof navigateToPage==='function')navigateToPage('settings');abrirAba('kxTabPaineis');document.querySelectorAll('#nav .nav-group.open').forEach(x=>{x.classList.remove('open');x.querySelector('[data-nav-group]')?.setAttribute('aria-expanded','false')})}}
  // barra inferior do celular: Contas bancárias -> Cartões
  const mb=document.querySelector('#mobileBottomNav a[data-page="accounts"]');
  if(mb){mb.dataset.page='cards';mb.setAttribute('href','#cards');mb.innerHTML='<span class="mobile-nav-icon">'+svg('card',22)+'</span><span>Cartões</span>'}
  if(typeof syncNavigationState==='function')try{syncNavigationState()}catch(_){}
 }

 /* ---------- Configurações com abas ---------- */
 let abrirAba=()=>{};
 function configAbas(){
  const st=$('settings'),bar=$('workspaceBar');
  if(!st||st.dataset.kx)return;st.dataset.kx='1';
  const conta=document.createElement('div');conta.className='kx-tab';conta.id='kxTabConta';
  while(st.firstChild)conta.appendChild(st.firstChild);
  const pain=document.createElement('div');pain.className='kx-tab';pain.id='kxTabPaineis';
  pain.innerHTML='<h2>Painéis financeiros</h2><p class="muted">Cada painel guarda os próprios lançamentos, cartões e metas. Aqui você troca o painel ativo, cria um novo ou gerencia os existentes.</p><p class="muted" id="kxPainelVazio">Entre na sua conta para ver e gerenciar seus painéis.</p>';
  if(bar)pain.appendChild(bar);
  const wrap=document.createElement('div');wrap.className='kx-set';
  wrap.innerHTML='<nav class="kx-abas" role="tablist" aria-label="Configurações"><button type="button" role="tab" data-aba="kxTabPaineis">Painéis</button><button type="button" role="tab" data-aba="kxTabConta">Conta e segurança</button></nav>';
  const corpo=document.createElement('div');corpo.append(pain,conta);wrap.appendChild(corpo);st.appendChild(wrap);
  abrirAba=id=>{wrap.querySelectorAll('[data-aba]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.aba===id)));corpo.querySelectorAll('.kx-tab').forEach(t=>t.hidden=t.id!==id);try{localStorage.setItem('kx.aba',id)}catch(_){}};
  wrap.addEventListener('click',ev=>{const b=ev.target.closest('[data-aba]');if(b)abrirAba(b.dataset.aba)});
  let ini='kxTabPaineis';try{ini=localStorage.getItem('kx.aba')||ini}catch(_){}abrirAba(ini);
  const upd=()=>{const v=$('kxPainelVazio');if(v&&bar)v.hidden=!bar.hidden;nomePainel()};
  if(bar){new MutationObserver(upd).observe(bar,{attributes:true,attributeFilter:['hidden']});upd()}
  const nm=$('workspaceActiveName');if(nm)new MutationObserver(nomePainel).observe(nm,{childList:true,characterData:true,subtree:true});
 }
 function nomePainel(){
  const t=(($('workspaceActiveName')||{}).textContent||'').replace(/\s*·\s*Padrão\s*$/,'').trim();
  const ok=t&&!/^Carregando/i.test(t);set('kxPainelNome',ok?t:'—');
  const lab=$('kxLab');if(lab&&ok&&!lab.textContent.startsWith(t))lab.textContent=t+' · '+lab.textContent.charAt(0).toLowerCase()+lab.textContent.slice(1);
 }


 /* ---------- Nova compra em janela ---------- */
 function compraRapida(){
  const pf=$('purchaseForm');if(!pf||$('kxSheet'))return;
  const ov=document.createElement('div');ov.id='kxSheet';ov.className='kx-ovl';ov.hidden=true;
  ov.innerHTML='<div class="kx-sheet" role="dialog" aria-modal="true" aria-label="Nova compra"><button type="button" class="kx-x" aria-label="Fechar">×</button><div id="kxSheetBody"></div></div>';
  document.body.appendChild(ov);$('kxSheetBody').appendChild(pf);
  const fechar=()=>{pf.innerHTML=''};
  ov.addEventListener('pointerdown',ev=>{if(ev.target===ov)fechar()});
  ov.querySelector('.kx-x').onclick=fechar;
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!ov.hidden)fechar()});
  new MutationObserver(()=>{const aberto=pf.children.length>0;ov.hidden=!aberto;document.body.classList.toggle('kx-noscroll',aberto);if(aberto)setTimeout(()=>{const f=pf.querySelector('input:not([type=hidden]),select');if(f)f.focus()},60)}).observe(pf,{childList:true});
 }

 /* ---------- Faturas pagas (tabela card_invoices) ---------- */
 const inv={ws:null,map:new Map(),loading:false};
 const podeNuvem=()=>typeof supabaseClient!=='undefined'&&supabaseClient&&typeof currentUser!=='undefined'&&currentUser&&typeof activeFinancialWorkspace!=='undefined'&&activeFinancialWorkspace;
 async function carregarFaturas(){
  if(!podeNuvem()||inv.loading)return;const ws=activeFinancialWorkspace.id;if(inv.ws===ws)return;
  inv.loading=true;
  try{const {data,error}=await supabaseClient.from('card_invoices').select('id,card_id,reference_month,status').eq('workspace_id',ws);
   if(!error){inv.ws=ws;inv.map=new Map((data||[]).map(x=>[x.card_id+'|'+String(x.reference_month).slice(0,7),x]));try{preencher()}catch(_){}}}
  finally{inv.loading=false}
 }
 function faturaBtn(c,mes,total){
  if(!podeNuvem())return '';
  const f=inv.map.get(c.id+'|'+mes),paga=f&&f.status==='paid';
  return '<button type="button" class="kx-paga'+(paga?' ok':'')+'" data-fat="'+e(c.id)+'" data-mes="'+mes+'" data-total="'+total+'">'+(paga?'✓ Paga':'Marcar paga')+'</button>';
 }
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-fat]');if(!b||!podeNuvem())return;
  ev.preventDefault();b.disabled=true;
  const card=CARDS().find(c=>c.id===b.dataset.fat),mes=b.dataset.mes,chave=b.dataset.fat+'|'+mes,f=inv.map.get(chave);
  const ws=activeFinancialWorkspace,dono=ws.owner_id||currentUser.id;
  try{
   if(f){const st=f.status==='paid'?'open':'paid';const {error}=await supabaseClient.from('card_invoices').update({status:st}).eq('id',f.id).eq('workspace_id',ws.id);if(error)throw error;f.status=st}
   else{const due=card&&card.dueDay?mes+'-'+pad(Math.min(28,+card.dueDay)):null;
    const {data,error}=await supabaseClient.from('card_invoices').insert({owner_id:dono,workspace_id:ws.id,card_id:b.dataset.fat,reference_month:mes+'-01',due_date:due,total_amount:Number(b.dataset.total)||0,status:'paid'}).select('id,card_id,reference_month,status').single();
    if(error)throw error;inv.map.set(chave,data)}
   if(typeof toast==='function')toast(inv.map.get(chave).status==='paid'?'Fatura marcada como paga.':'Fatura reaberta.');
  }catch(err){if(typeof toast==='function')toast('Não foi possível atualizar a fatura: '+(err.message||err))}
  try{preencher()}catch(_){}
 });

 /* ---------- Sincronização que respeita exclusões ---------- */
 function corrigirSync(){
  if(typeof syncAll!=='function'||typeof loadCloud!=='function'||typeof tableMap==='undefined')return;
  const K=t=>'kx_synced_'+(currentUser&&currentUser.id)+'_'+(activeFinancialWorkspace&&activeFinancialWorkspace.id)+'_'+t;
  const lerS=t=>{try{return new Set(JSON.parse(localStorage.getItem(K(t))||'[]'))}catch(_){return new Set()}};
  const gravarS=(t,ids)=>{try{localStorage.setItem(K(t),JSON.stringify([...ids]))}catch(_){}};
  loadCloud=async function(){
   if(!supabaseClient||!currentUser)throw new Error('Conexão segura indisponível.');
   await prepareFinancialWorkspace();
   for(const t of Object.keys(tableMap)){
    if(!Array.isArray(db[t]))db[t]=[];
    const {data,error}=await supabaseClient.from(tableMap[t]).select('*').eq('workspace_id',activeFinancialWorkspace.id);
    if(error)throw error;
    const nuvem=(data||[]).map(x=>fromRemote(t,x)),ids=new Set(nuvem.map(x=>x.id)),antes=lerS(t),m=new Map();
    for(const it of nuvem)m.set(it.id,it);
    for(const it of db[t])if(ids.has(it.id)||!antes.has(it.id))m.set(it.id,it);
    db[t]=[...m.values()];localStorage.setItem(keys[t],JSON.stringify(db[t]));gravarS(t,ids);
   }
   inv.ws=null;carregarFaturas();
   render();
  };
  syncAll=async function(){
   if(!supabaseClient||!currentUser||!activeFinancialWorkspace)throw new Error('Painel financeiro ainda não foi inicializado.');
   const ws=activeFinancialWorkspace,dono=ws.owner_id||currentUser.id;
   for(const t of Object.keys(tableMap)){
    const itens=Array.isArray(db[t])?db[t]:[],atual=new Set(itens.map(x=>x.id)),antes=lerS(t);
    const apagar=[...antes].filter(id=>!atual.has(id));
    const apagaOk=apagar.length>0&&atual.size>0&&apagar.length<=60;
    if(apagaOk){const {error}=await supabaseClient.from(tableMap[t]).delete().eq('workspace_id',ws.id).in('id',apagar);if(error)throw error}
    if(itens.length){const {error}=await supabaseClient.from(tableMap[t]).upsert(itens.map(x=>({...toRemote(t,x),workspace_id:ws.id,owner_id:dono})),{onConflict:'id'});if(error)throw error}
    gravarS(t,apagar.length&&!apagaOk?antes:atual);
   }
  };
 }

 /* ---------- Janela genérica ---------- */
 function janela(titulo,html,aoSalvar){
  let ov=$('kxModal');
  if(!ov){ov=document.createElement('div');ov.id='kxModal';ov.className='kx-ovl';ov.hidden=true;ov.innerHTML='<form class="kx-sheet kx-form" role="dialog" aria-modal="true"><button type="button" class="kx-x" aria-label="Fechar">×</button><h3 id="kxModalT"></h3><div id="kxModalB"></div><div class="kx-acts"><button type="button" class="btn" data-fechar>Cancelar</button><button class="btn primary">Salvar</button></div></form>';document.body.appendChild(ov);
   const fechar=()=>{ov.hidden=true;document.body.classList.remove('kx-noscroll')};ov._fechar=fechar;
   ov.addEventListener('pointerdown',ev=>{if(ev.target===ov)fechar()});ov.querySelector('.kx-x').onclick=fechar;ov.querySelector('[data-fechar]').onclick=fechar;
   document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!ov.hidden)fechar()});
   ov.querySelector('form').addEventListener('submit',ev=>{ev.preventDefault();if(ov._salvar&&ov._salvar(new FormData(ev.target))!==false)fechar()})}
  $('kxModalT').textContent=titulo;$('kxModalB').innerHTML=html;ov._salvar=aoSalvar;ov.hidden=false;document.body.classList.add('kx-noscroll');
  setTimeout(()=>{const f=ov.querySelector('#kxModalB input');if(f)f.focus()},60);
 }
 const num=v=>{v=String(v??'').replace(/[R$\s]/g,'');if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');const n=parseFloat(v);return isFinite(n)?n:NaN};

 /* ---------- Cartões como cartões ---------- */
 function telaCartoes(){
  const pg=$('cards'),tb=$('cardRows');if(!pg||!tb)return;
  const wrap=tb.closest('.tablewrap');if(wrap)wrap.hidden=true;
  let box=$('kxCartoes');if(!box){box=document.createElement('div');box.id='kxCartoes';box.className='kx-cardgrid';(wrap||tb).after(box);
   box.addEventListener('click',ev=>{const ed=ev.target.closest('[data-edcard]'),rm=ev.target.closest('[data-rmcard]');
    if(ed)editarCartao(ed.dataset.edcard);if(rm&&typeof removeItem==='function')removeItem('cards',rm.dataset.rmcard)})}
  const P=periodo(),desp=TX().filter(t=>t.type==='Despesa'&&t.cardId);
  const cs=CARDS();
  box.innerHTML=cs.length?cs.map(c=>{const m=desp.filter(t=>t.cardId===c.id),lim=Number(c.limit)||0,fut=soma(m.filter(t=>(t.date||'')>=P.hoje)),mes=soma(m.filter(t=>(t.date||'').slice(0,7)===P.hoje.slice(0,7))),pct=lim>0?Math.min(100,fut/lim*100):0;
   return '<div class="kx-cc"><div class="kx-plast"><div class="kx-pn">'+e(nomeCartao(c))+'</div><div class="kx-pi">'+e(c.institution||'')+'</div><div class="kx-pl"><small>Disponível</small><b class="kx-m">'+R(Math.max(0,lim-fut))+'</b></div><i class="kx-chip"></i></div>'+
    '<div class="kx-cinfo"><div class="kx-bar"><i style="width:'+pct.toFixed(1)+'%" class="'+(pct>=80?'alto':'')+'"></i></div><div class="kx-crow"><span>Fatura de '+e(mesNome(P.hoje.slice(0,7)))+'</span><b class="kx-m">'+R(mes)+'</b></div><div class="kx-crow"><span>Limite</span><b class="kx-m">'+R(lim)+'</b></div><div class="kx-crow muted"><span>Fecha dia '+e(c.closing||'—')+' · vence dia '+e(c.dueDay||'—')+'</span></div>'+
    '<div class="kx-cact"><button type="button" class="btn" data-edcard="'+e(c.id)+'">Editar</button><button type="button" class="btn" data-rmcard="'+e(c.id)+'">Excluir</button></div></div></div>'}).join('')
   :'<div class="card empty">Nenhum cartão cadastrado. Use “+ Novo cartão”.</div>';
 }
 function editarCartao(id){
  const c=CARDS().find(x=>x.id===id);if(!c)return;
  janela('Editar cartão','<div class="kx-fg"><label class="full">Nome do cartão<input name="name" required maxlength="60" value="'+e(String(c.name||'').trim())+'" placeholder="Ex.: Nubank roxinho"></label><label class="full">Instituição<input name="institution" maxlength="60" value="'+e(c.institution||'')+'"></label><label>Limite (R$)<input name="limit" inputmode="decimal" value="'+e(String(c.limit??'').replace('.',','))+'"></label><label>Dia do fechamento<input name="closing" type="number" min="1" max="31" value="'+e(c.closing||'')+'"></label><label>Dia do vencimento<input name="dueDay" type="number" min="1" max="31" value="'+e(c.dueDay||'')+'"></label></div>',fd=>{
   const nome=String(fd.get('name')||'').trim(),lim=num(fd.get('limit'));if(!nome){toast('Informe o nome.');return false}
   c.name=nome;c.institution=String(fd.get('institution')||'').trim();if(isFinite(lim))c.limit=lim;
   const fc=+fd.get('closing'),dv=+fd.get('dueDay');c.closing=fc>=1&&fc<=31?fc:c.closing;c.dueDay=dv>=1&&dv<=31?dv:c.dueDay;
   if(typeof save==='function')save();toast('Cartão atualizado.');
  });
 }

 /* ---------- Compras agrupadas ---------- */
 const fc={f:'abertas',q:''};
 function telaCompras(){
  const tb=$('purchaseRows');if(!tb)return;const wrap=tb.closest('.tablewrap');if(wrap)wrap.hidden=true;
  let box=$('kxCompras');if(!box){box=document.createElement('div');box.id='kxCompras';box.className='card kx-panel';(wrap||tb).after(box);
   box.addEventListener('click',ev=>{const f=ev.target.closest('[data-fc]'),rm=ev.target.closest('[data-rmc]');if(f){fc.f=f.dataset.fc;telaCompras()}if(rm&&typeof removePurchase==='function')removePurchase(rm.dataset.rmc)});
   box.addEventListener('input',ev=>{if(ev.target.id==='kxBuscaC'){fc.q=ev.target.value;desenharCompras()}})}
  if(!$('kxBuscaC')){box.innerHTML='<div class="kx-ph"><div class="kx-chips"><button type="button" data-fc="abertas">Em andamento</button><button type="button" data-fc="quitadas">Quitadas</button><button type="button" data-fc="todas">Todas</button></div><input id="kxBuscaC" type="search" placeholder="Buscar compra" aria-label="Buscar compra"></div><div id="kxListaC"></div>'}
  box.querySelectorAll('[data-fc]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fc===fc.f)));
  desenharCompras();
 }
 function desenharCompras(){
  const lista=$('kxListaC');if(!lista)return;const h=hoje(),q=fc.q.trim().toLowerCase();
  const g=new Map();for(const t of TX())if(t.type==='Despesa'&&(t.purchaseGroupId||t.paymentMethod||t.cardId)){const k=t.purchaseGroupId||t.id;if(!g.has(k))g.set(k,[]);g.get(k).push(t)}
  let itens=[...g.entries()].map(([k,ts])=>{ts.sort((a,b)=>(a.date||'').localeCompare(b.date||''));const pagas=ts.filter(t=>(t.date||'')<=h).length,prox=ts.find(t=>(t.date||'')>h);
   const card=CARDS().find(c=>c.id===ts[0].cardId);const desc=String(ts[0].description||'').replace(/\s+\d+\/\d+$/,'');
   return{k,ts,desc,cat:ts[0].category,card:card?nomeCartao(card):(ts[0].cardName||ts[0].paymentMethod||''),n:ts.length,pagas,prox,parcela:Number(ts[ts.length-1].amount)||0,total:soma(ts),ult:ts[ts.length-1].date||'',voz:String(ts[0].notes||'').indexOf('via assistente')===0}});
  itens=itens.filter(i=>fc.f==='todas'||(fc.f==='abertas'?i.prox:!i.prox)).filter(i=>!q||[i.desc,i.cat,i.card].join(' ').toLowerCase().includes(q));
  itens.sort((a,b)=>fc.f==='quitadas'?b.ult.localeCompare(a.ult):((a.prox&&a.prox.date)||'9').localeCompare((b.prox&&b.prox.date)||'9'));
  const br=d=>d?d.split('-').reverse().join('/'):'';
  lista.innerHTML=itens.length?itens.map(i=>{const pct=i.n?i.pagas/i.n*100:100;return '<div class="kx-cp"><span class="transaction-symbol out">↘</span><div class="kx-cpm"><b>'+e(i.desc)+(i.voz?' <span class="kx-voz">Voz</span>':'')+'</b><small>'+e([i.card,i.cat].filter(Boolean).join(' · '))+'</small>'+(i.n>1?'<div class="kx-bar"><i style="width:'+pct.toFixed(1)+'%"></i></div><small>'+i.pagas+' de '+i.n+' parcelas pagas'+(i.prox?' · próxima '+br(i.prox.date):' · quitada')+'</small>':'<small>'+br(i.ts[0].date)+'</small>')+'</div><div class="kx-cpv"><b class="kx-m">'+(i.n>1?i.n+'x '+R(i.parcela):R(i.total))+'</b>'+(i.n>1?'<small class="kx-m">total '+R(i.total)+'</small>':'')+'<button type="button" class="kx-lnk kx-rm" data-rmc="'+e(i.k)+'">Excluir</button></div></div>'}).join('')
   :'<div class="empty">'+(q?'Nada encontrado.':fc.f==='abertas'?'Nenhuma compra com parcelas em aberto.':'Nenhuma compra aqui.')+'</div>';
 }

 /* ---------- Vencimento automático da compra no cartão ---------- */
 function primeiraFatura(card,dataCompra){
  const c=Number(card.closing),v=Number(card.dueDay);if(!(c>=1&&v>=1)||!dataCompra)return null;
  const [y,m,d]=dataCompra.split('-').map(Number);let fy=y,fm=m;if(d>=c){fm++;if(fm>12){fm=1;fy++}}
  if(v<=c){fm++;if(fm>12){fm=1;fy++}}
  const ult=new Date(fy,fm,0).getDate();return fy+'-'+pad(fm)+'-'+pad(Math.min(v,ult));
 }
 document.addEventListener('change',ev=>{
  const f=ev.target.closest('#purchaseForm form');if(!f)return;
  if(!['cardId','purchaseDate','paymentMethod'].includes(ev.target.name))return;
  const card=CARDS().find(c=>c.id===(f.elements.cardId&&f.elements.cardId.value));if(!card||!f.elements.firstDue)return;
  const due=primeiraFatura(card,f.elements.purchaseDate&&f.elements.purchaseDate.value);if(!due)return;
  f.elements.firstDue.value=due;
  let dica=f.querySelector('.kx-dica');if(!dica){dica=document.createElement('small');dica.className='kx-dica';f.elements.firstDue.closest('label,div').appendChild(dica)}
  dica.textContent='Cai na fatura que vence em '+due.split('-').reverse().join('/')+' (fecha dia '+card.closing+').';
 });
 new MutationObserver(()=>{const f=document.querySelector('#purchaseForm form');if(f&&f.elements.cardId&&!f.dataset.kx){f.dataset.kx='1';f.elements.cardId.dispatchEvent(new Event('change',{bubbles:true}))}}).observe(document.body,{childList:true,subtree:true});
 try{corrigirSync()}catch(err){console.error('kx sync',err)}
 try{navSimples();configAbas();compraRapida()}catch(err){console.error('kx',err)}
 if(typeof render==='function'){const orig=render;render=function(){const r=orig.apply(this,arguments);try{preencher()}catch(err){console.error('kx',err)}return r}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{try{preencher()}catch(err){console.error('kx',err)}});else try{preencher()}catch(err){console.error('kx',err)}
})();
