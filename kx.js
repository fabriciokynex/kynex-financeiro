/* KYNEX Banco — camada de visual e usabilidade (não altera dados nem a sincronização) */
(function(){
 const IC={sair:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',off:'<path d="m3 3 18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',down:'<path d="M17 7 7 17M16 17H7V8"/>',up:'<path d="M7 17 17 7M8 7h9v9"/>',cal:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',bag:'<path d="M5 7h14l-1 14H6z"/><path d="M9 7a3 3 0 0 1 6 0"/>',card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'};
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
  el.innerHTML='<div class="kx-bal"><div class="r1"><div class="kx-mnav"><button type="button" class="kx-mseta" data-mmes="-1" aria-label="Mês anterior">‹</button><b id="kxMesNome"></b><button type="button" class="kx-mseta" data-mmes="1" aria-label="Próximo mês">›</button></div><button type="button" class="kx-eye" id="kxEye"></button></div><div class="kx-lab" id="kxLab">Resumo do mês</div><div class="kx-num" id="kxNum">R$ 0,00</div><div class="kx-dl" id="kxDl"></div><div class="kx-io"><div><small id="kxL1">Entradas</small><b id="kxV1">R$ 0,00</b></div><div><small id="kxL2">Saídas</small><b id="kxV2">R$ 0,00</b></div></div></div>'+
   '<div class="kx-qa" role="list"><button type="button" data-kx="purchases"><i>'+svg('bag',22)+'</i>Nova compra</button><button type="button" data-kx="cards"><i>'+svg('card',22)+'</i>Cartões</button><button type="button" data-kx="receivables"><i>'+svg('down',22)+'</i>A receber</button><button type="button" data-kx="loans"><i>'+svg('cal',22)+'</i>Empréstimos</button><button type="button" data-kx="goals"><i>'+svg('target',22)+'</i>Metas</button><button type="button" data-kx="revenues"><i>'+svg('up',22)+'</i>Entrada</button></div>';
  const filtro=dash.querySelector('.dash-filterbar'),head=dash.querySelector('.dash-head');const h2=head&&head.querySelector('h2');if(h2)h2.textContent='Início';
  if(head){head.after(el);if(filtro){filtro.classList.add('kx-periodo');head.appendChild(filtro)}}else dash.prepend(el);
  const extra=document.createElement('div');extra.className='kx-row2';extra.id='kxExtra';
  extra.innerHTML='<div class="card kx-panel" id="kxFaturas"></div><div class="card kx-panel" id="kxFuturo"></div>';
  el.after(extra);
  const sbox=document.createElement('div');sbox.className='card kx-panel kx-saldo';sbox.id='kxSaldo';extra.before(sbox);
  sbox.addEventListener('click',ev=>{const b=ev.target.closest('[data-conta]');if(b)editarConta(b.dataset.conta)});
  el.addEventListener('click',ev=>{const b=ev.target.closest('[data-kx]');if(!b)return;if(b.dataset.kx==='purchases'&&typeof showPurchaseForm==='function'&&$('kxSheet')){showPurchaseForm();return}if(typeof navigateToPage==='function')navigateToPage(b.dataset.kx)});
  extra.addEventListener('click',ev=>{const b=ev.target.closest('[data-kx]');if(b&&typeof navigateToPage==='function')navigateToPage(b.dataset.kx)});
  el.addEventListener('click',ev=>{const b=ev.target.closest('[data-mmes]');if(b)andarMes(+b.dataset.mmes)});
  $('kxEye').onclick=()=>{hide=!hide;try{localStorage.setItem('kx.hide',hide?'1':'0')}catch(_){}aplicarOlho()};
 }
 function aplicarOlho(){
  document.body.classList.toggle('kx-hide',hide);
  const b=$('kxEye');if(b){b.innerHTML=svg(hide?'off':'eye');b.setAttribute('aria-label',hide?'Mostrar valores':'Esconder valores')}
 }
 function set(id,v){const x=$(id);if(x)x.textContent=v}


 /* ---------- mês do Início: setas e abrir no mês que vai vencer ---------- */
 function anosDisponiveis(){const y=$('dashboardYearFilter');return y?[...y.options].map(o=>+o.value):[]}
 function irMes(k){
  const m=$('dashboardMonthFilter'),y=$('dashboardYearFilter');if(!m||!y)return false;
  const [yy,mm]=k.split('-').map(Number);if(!anosDisponiveis().includes(yy))return false;
  y.value=String(yy);m.value=String(mm);
  if(typeof changeDashboardPeriod==='function')changeDashboardPeriod();else if(typeof render==='function')render();
  return true;
 }
 function andarMes(n){const P=periodo();if(!irMes(n<0?P.prev:P.next)&&typeof toast==='function')toast('Não há lançamentos nesse período.')}
 let mesAuto=false;
 function mesQueVence(P){
  if(mesAuto)return false;const tx=TX();if(!tx.length)return false;mesAuto=true;
  const h=hoje();if(P.key!==h.slice(0,7))return false;
  const prox=tx.filter(t=>t.type==='Despesa'&&(t.date||'')>=h).map(t=>t.date.slice(0,7)).sort()[0];
  return prox&&prox!==P.key?irMes(prox):false;
 }
 function cabecalhoMes(P){
  const nm=$('kxMesNome');if(!nm)return;
  const anos=anosDisponiveis(),yy=+P.key.slice(0,4);
  nm.textContent=mesNome(P.key).replace(/^./,c=>c.toUpperCase())+(yy!==new Date().getFullYear()?' '+yy:'');
  const ant=document.querySelector('[data-mmes="-1"]'),prox=document.querySelector('[data-mmes="1"]');
  if(ant)ant.disabled=!anos.includes(+P.prev.slice(0,4));if(prox)prox.disabled=!anos.includes(+P.next.slice(0,4));
 }
 /* cor da conta: azul royal para o painel dele, fúcsia para o da noiva */
 function tema(){
  const w=typeof activeFinancialWorkspace!=='undefined'&&activeFinancialWorkspace;if(!w)return;
  const ela=['edac32a6-c5f8-4e8f-ac1a-555b131e7c9c','09f00c85-0ed5-486f-a2c1-8238cb5caae1'].includes(w.id)||/noiva/i.test(w.name||'')||/^hemilituani@/i.test((typeof currentUser!=='undefined'&&currentUser&&currentUser.email)||'');
  const t=ela?'fucsia':'azul';
  if(document.body.dataset.tema!==t){document.body.dataset.tema=t;try{localStorage.setItem('kx.tema',t)}catch(_){}
   const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#0F1115')}
 }
 try{const t=localStorage.getItem('kx.tema');if(t)document.body.dataset.tema=t}catch(_){}
 function preencher(){
  tema();build();aplicarOlho();
  if(mesQueVence(periodo()))return;
  const P=periodo(),tx=TX(),noMes=k=>tx.filter(t=>(t.date||'').slice(0,7)===k);
  const mes=noMes(P.key),ant=noMes(P.prev);
  const ent=soma(mes.filter(t=>t.type==='Receita')),sai=soma(mes.filter(t=>t.type==='Despesa'));
  const entA=soma(ant.filter(t=>t.type==='Receita')),saiA=soma(ant.filter(t=>t.type==='Despesa'));
  const temReceita=mes.some(t=>t.type==='Receita');
  cabecalhoMes(P);
  const nome=mesNome(P.key);
  if(temReceita){
   set('kxLab','Resultado de '+nome);set('kxNum',R(ent-sai));
   set('kxL1','Entradas');set('kxV1',R(ent));set('kxL2','Saídas');set('kxV2',R(sai));
   const d=(ent-sai)-(entA-saiA);
   set('kxDl',ant.length?(d>=0?'+ ':'− ')+R(Math.abs(d))+' em relação a '+mesNome(P.prev):'Sem lançamentos em '+mesNome(P.prev)+' para comparar');
  }else{
   const vencido=soma(mes.filter(t=>t.type==='Despesa'&&(t.date||'')<=P.hoje));
   set('kxLab','Gastos de '+nome);set('kxNum',R(sai));
   set('kxL1','Já vencido');set('kxV1',R(vencido));set('kxL2','A vencer no mês');set('kxV2',R(sai-vencido));
   const d=sai-saiA;
   set('kxDl',ant.length?(Math.abs(d)<0.005?'Igual a '+mesNome(P.prev):(d>0?'+ ':'− ')+R(Math.abs(d))+(d>0?' a mais':' a menos')+' que em '+mesNome(P.prev)):'Sem gastos em '+mesNome(P.prev)+' para comparar');
  }
  nomePainel();
  carregarFaturas();try{saldoEmConta()}catch(err){console.error('kx saldo',err)}faturas(P);futuro(P);limpar();outros();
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
   const mes=soma(m.filter(t=>(t.date||'').slice(0,7)===P.key)),prox=soma(m.filter(t=>(t.date||'').slice(0,7)===P.next)),fut=soma(m.filter(t=>(t.date||'')>=P.hoje&&!t.paidAt));
   return{c,lim,mes,prox,fut};
  }).filter(r=>r.mes||r.prox||r.fut).sort((a,b)=>b.mes-a.mes||b.prox-a.prox);
  const total=linhas.reduce((s,r)=>s+r.mes,0);
  box.innerHTML='<div class="kx-ph"><div><h3>Faturas por cartão</h3><p class="muted">'+(linhas.length?'Total de '+mesNome(P.key)+': <b class="kx-m">'+R(total)+'</b>':'Parcelas lançadas nos cartões aparecem aqui')+(($('dashboardAvailableLimit')||{}).textContent?'<br>Limite disponível: <b class="kx-m">'+e($('dashboardAvailableLimit').textContent)+'</b> de <span class="kx-m">'+e(($('dashboardTotalLimit')||{}).textContent||'')+'</span>':'')+'</p></div><button type="button" class="kx-lnk" data-kx="cards">Ver cartões →</button></div>'+
   (linhas.length?'<div class="kx-fat"><div class="kx-fh"><span>Cartão</span><span>'+e(mesNome(P.key,1))+'</span><span>'+e(mesNome(P.next,1))+'</span></div>'+linhas.map(r=>{
     const pct=r.lim>0?Math.min(100,r.fut/r.lim*100):0;
     return '<div class="kx-fr" data-vercartao="'+e(r.c.id)+'" data-mes="'+(r.mes?P.key:P.next)+'" role="button" tabindex="0" title="Ver compras"><div class="kx-fn"><b>'+e(nomeCartao(r.c))+'</b><small>'+(r.c.dueDay?'Vence dia '+e(r.c.dueDay)+' · ':'')+(r.lim>0?Math.round(pct)+'% do limite comprometido':'sem limite cadastrado')+'</small>'+(r.lim>0?'<i class="kx-bar"><i style="width:'+pct.toFixed(1)+'%" class="'+(pct>=80?'alto':'')+'"></i></i>':'')+'</div><span class="kx-m" data-vercartao="'+e(r.c.id)+'" data-mes="'+P.key+'">'+R(r.mes)+(r.mes?faturaBtn(r.c,P.key,r.mes):'')+'</span><span class="kx-m muted" data-vercartao="'+e(r.c.id)+'" data-mes="'+P.next+'">'+R(r.prox)+'</span></div>'}).join('')+'</div>'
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
  const side=document.querySelector('.sidebar');
  if(side&&!$('kxSairLat')){const b=document.createElement('button');b.type='button';b.id='kxSairLat';b.className='kx-sair kx-sair-lat';b.innerHTML=svg('sair',16)+'Sair';b.onclick=sair;side.appendChild(b)}
  // barra inferior do celular: Contas bancárias -> Cartões
  const mb=document.querySelector('#mobileBottomNav a[data-page="accounts"]');
  if(mb){mb.dataset.page='cards';mb.setAttribute('href','#cards');mb.innerHTML='<span class="mobile-nav-icon">'+svg('card',22)+'</span><span>Cartões</span>'}
  if(typeof syncNavigationState==='function')try{syncNavigationState()}catch(_){}
 }

 async function sair(){
  if(!confirm('Sair da sua conta neste aparelho?'))return;
  try{if(typeof authAction==='function')return await authAction('signout');await supabaseClient.auth.signOut();location.reload()}catch(err){console.error(err);location.reload()}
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
  wrap.innerHTML='<nav class="kx-abas" role="tablist" aria-label="Configurações"><button type="button" role="tab" data-aba="kxTabPaineis">Painéis</button><button type="button" role="tab" data-aba="kxTabConta">Conta e segurança</button><button type="button" class="kx-sair" data-sair>'+svg('sair',16)+'Sair da conta</button></nav>';
  const corpo=document.createElement('div');corpo.append(pain,conta);wrap.appendChild(corpo);st.appendChild(wrap);
  abrirAba=id=>{wrap.querySelectorAll('[data-aba]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.aba===id)));corpo.querySelectorAll('.kx-tab').forEach(t=>t.hidden=t.id!==id);try{localStorage.setItem('kx.aba',id)}catch(_){}};
  wrap.addEventListener('click',ev=>{if(ev.target.closest('[data-sair]'))return sair();const b=ev.target.closest('[data-aba]');if(b)abrirAba(b.dataset.aba)});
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
    for(const it of db[t])if(!ids.has(it.id)&&!antes.has(it.id))m.set(it.id,it); // o que já está na nuvem vale a versão da nuvem (o bot pode ter alterado)
    db[t]=[...m.values()];localStorage.setItem(keys[t],JSON.stringify(db[t]));gravarS(t,ids);
   }
   inv.ws=null;sal.ws=null;carregarFaturas();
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
  document.body.appendChild(ov);$('kxModalT').textContent=titulo;$('kxModalB').innerHTML=html;ov._salvar=aoSalvar;ov.hidden=false;document.body.classList.add('kx-noscroll');
  setTimeout(()=>{const f=ov.querySelector('#kxModalB input');if(f)f.focus()},60);
 }
 const num=v=>{v=String(v??'').replace(/[R$\s]/g,'');if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');const n=parseFloat(v);return isFinite(n)?n:NaN};



 /* ---------- Saldo em conta (Open Finance + contas manuais) e previsão ---------- */
 const sal={ws:null,lista:[],loading:false};
 async function carregarSaldos(){
  if(!podeNuvem()||sal.loading)return;const ws=activeFinancialWorkspace.id;if(sal.ws===ws)return;sal.loading=true;
  try{const {data,error}=await supabaseClient.from('bank_balances').select('id,banco,nome,saldo,atualizado_em').eq('workspace_id',ws);
   if(!error){sal.ws=ws;sal.lista=data||[];try{saldoEmConta()}catch(_){}}}finally{sal.loading=false}
 }
 const ACC=()=>(typeof db!=='undefined'&&Array.isArray(db.accounts))?db.accounts:[];
 const haQuanto=iso=>{const m=Math.max(0,Math.round((Date.now()-Date.parse(iso))/6e4));return m<60?'há '+m+' min':m<1440?'há '+Math.round(m/60)+' h':'há '+Math.round(m/1440)+' dia(s)'};
 function saldoEmConta(){
  const box=$('kxSaldo');if(!box)return;carregarSaldos();
  const contas=[...sal.lista.map(x=>({nome:x.banco+(x.nome&&x.nome!=='Conta corrente'?' · '+x.nome:''),v:Number(x.saldo)||0,of:true})),...ACC().map(a=>({id:a.id,nome:String(a.name||a.institution||'Conta'),v:Number(a.balance)||0}))];
  const total=contas.reduce((s,x)=>s+x.v,0),h=hoje(),lim=(()=>{const d=new Date();d.setDate(d.getDate()+30);return mk(d)+'-'+pad(d.getDate())})();
  // o que ainda sai nos próximos 30 dias
  const fatPaga=t=>{const f=inv.map.get(t.cardId+'|'+(t.date||'').slice(0,7));return f&&f.status==='paid'};
  const saiTx=soma(TX().filter(t=>t.type==='Despesa'&&(t.date||'')>=h&&(t.date||'')<=lim&&!t.paidAt&&!(t.cardId&&fatPaga(t))));
  const bills=(typeof db!=='undefined'&&Array.isArray(db.bills))?db.bills:[];
  const saiContas=soma(bills.filter(b=>b.status!=='paid'&&(b.due||'')>=h&&(b.due||'')<=lim));
  const loans=(typeof db!=='undefined'&&Array.isArray(db.loans))?db.loans:[];
  const saiEmp=loans.reduce((s,l)=>s+(l.installments||[]).filter(i=>!i.paid&&(i.due||'')>=h&&(i.due||'')<=lim).reduce((a,i)=>a+(Number(i.amount)||0),0),0);
  const recs=(typeof db!=='undefined'&&Array.isArray(db.receivables))?db.receivables:[];
  const entra=recs.reduce((s,r)=>s+(r.installments||[]).filter(i=>(i.due||'')>=h&&(i.due||'')<=lim).reduce((a,i)=>a+Math.max(0,(Number(i.amount)||0)-(Number(i.paid)||0)),0),0);
  const sai=saiTx+saiContas+saiEmp,sobra=total+entra-sai;
  const atual=sal.lista.map(x=>x.atualizado_em).sort()[0];
  box.innerHTML='<div class="kx-ph"><div><h3>Saldo em conta</h3><p class="muted">'+(contas.length?(atual?'Bancos atualizados '+e(haQuanto(atual)):'Contas informadas por você'):'Nenhuma conta ainda')+'</p></div><button type="button" class="kx-lnk" data-conta="">+ Conta manual</button></div>'+
   (contas.length?'<div class="kx-sgrid"><div class="kx-stot"><small>Total em conta</small><b class="kx-m">'+R(total)+'</b></div>'+
    '<div class="kx-sprev"><small>Próximos 30 dias</small><div class="kx-srow"><span>Vai sair</span><b class="kx-m">− '+R(sai)+'</b></div>'+(entra>0?'<div class="kx-srow"><span>A receber</span><b class="kx-m ok">+ '+R(entra)+'</b></div>':'')+'<div class="kx-srow kx-ssobra"><span>Sobra</span><b class="kx-m'+(sobra<0?' neg':'')+'">'+(sobra<0?'− ':'')+R(Math.abs(sobra))+'</b></div></div></div>'+
    '<div class="kx-scontas">'+contas.map(c=>'<'+(c.of?'div':'button type="button" data-conta="'+e(c.id)+'" title="Editar saldo"')+' class="kx-sc"><span>'+e(c.nome)+'<small>'+(c.of?'Open Finance':'manual · editar')+'</small></span><b class="kx-m">'+R(c.v)+'</b></'+(c.of?'div':'button')+'>').join('')+'</div>'
   :'<div class="empty">Seus bancos do Open Finance aparecem aqui depois da próxima sincronização. Para outros bancos, toque em “+ Conta manual” ou diga à IA: <i>meu saldo no Inter é 1200</i>.</div>');
 }
 function editarConta(id){
  const a=id?ACC().find(x=>x.id===id):null;
  janela(a?'Saldo da conta':'Nova conta manual','<div class="kx-fg"><label class="full">Nome da conta<input name="nome" required maxlength="60" value="'+e(a?a.name||'':'')+'" placeholder="Ex.: Inter, Caixa, carteira"></label><label class="full">Saldo atual (R$)<input name="saldo" inputmode="decimal" required value="'+e(a?String(Number(a.balance)||0).replace('.',','):'')+'"></label>'+(a?'<div class="full"><button type="button" class="btn kx-perigo" data-rmconta>Excluir conta</button></div>':'')+'</div>',fd=>{
   const nome=String(fd.get('nome')||'').trim(),v=num(fd.get('saldo'));
   if(!nome){toast('Informe o nome.');return false}if(!isFinite(v)){toast('Informe o saldo.');return false}
   if(a){a.name=nome;a.institution=a.institution||nome;a.balance=v}
   else{if(!Array.isArray(db.accounts))db.accounts=[];db.accounts.push({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),name:nome,institution:nome,type:'Conta corrente',balance:v})}
   if(typeof save==='function')save();toast('Saldo salvo.');setTimeout(saldoEmConta,30);
  });
  const rm=$('kxModalB').querySelector('[data-rmconta]');
  if(rm)rm.onclick=()=>{if(!confirm('Excluir a conta '+(a.name||'')+'?'))return;db.accounts=db.accounts.filter(x=>x.id!==a.id);if(typeof save==='function')save();const m=$('kxModal');if(m&&m._fechar)m._fechar();saldoEmConta()};
 }
 /* ---------- Compras de um cartão (ao tocar no cartão) ---------- */
 const somaMes=(k,n)=>{const[y,m]=k.split('-').map(Number);return mk(new Date(y,m-1+n,1))};
 const dataBR=d=>d?String(d).slice(8,10)+'/'+String(d).slice(5,7)+'/'+String(d).slice(0,4):'';
 function verCartao(id,mes){
  const c=CARDS().find(x=>x.id===id);if(!c)return;
  const desp=TX().filter(t=>t.type==='Despesa'&&t.cardId===id);
  if(!mes){const futuros=desp.map(t=>(t.date||'').slice(0,7)).filter(k=>k>=hoje().slice(0,7)).sort();mes=futuros[0]||hoje().slice(0,7)}
  let ov=$('kxCmpOv');
  if(!ov){ov=document.createElement('div');ov.id='kxCmpOv';ov.className='kx-ovl';ov.hidden=true;
   ov.innerHTML='<div class="kx-sheet kx-cmp" role="dialog" aria-modal="true" aria-labelledby="kxCmpT"><button type="button" class="kx-x" aria-label="Fechar">×</button><div id="kxCmpB"></div></div>';
   document.body.appendChild(ov);
   const fechar=()=>{ov.hidden=true;document.body.classList.remove('kx-noscroll')};
   ov.addEventListener('pointerdown',ev=>{if(ev.target===ov)fechar()});ov.querySelector('.kx-x').onclick=fechar;
   document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!ov.hidden)fechar()});
   ov.addEventListener('click',ev=>{const b=ev.target.closest('[data-cmpmes]');if(b)verCartao(ov.dataset.card,b.dataset.cmpmes)})}
  ov.dataset.card=id;ov.dataset.mes=mes;
  const itens=desp.filter(t=>(t.date||'').slice(0,7)===mes).sort((a,b)=>String(b.purchaseDate||b.date).localeCompare(String(a.purchaseDate||a.date))||(Number(b.amount)-Number(a.amount)));
  const total=soma(itens),lim=Number(c.limit)||0,fut=soma(desp.filter(t=>(t.date||'')>=hoje()&&!t.paidAt));
  const f=inv.map.get(id+'|'+mes),fatPaga=f&&f.status==='paid';
  const pago=t=>fatPaga||!!t.paidAt;
  const pagas=itens.filter(pago),abertas=itens.filter(t=>!pago(t)),vPago=soma(pagas),falta=soma(abertas);
  const venc=c.dueDay?pad(c.dueDay)+'/'+mes.slice(5,7):'';
  const linha=t=>{const parc=Number(t.installmentCount)>1?' · '+t.installmentNumber+'/'+t.installmentCount:'',p=pago(t);
    return '<li class="'+(p?'pg':'')+'" data-edcompra="'+e(t.purchaseGroupId||t.id)+'" role="button" tabindex="0" title="Editar compra">'+
     '<button type="button" class="kx-chk'+(p?' on':'')+'" data-pagar="'+e(t.id)+'"'+(fatPaga?' disabled title="A fatura inteira está paga"':'')+' aria-label="'+(p?'Desmarcar como paga':'Marcar como paga')+'" aria-pressed="'+p+'">✓</button>'+
     '<div><b>'+e(t.description||'Compra')+'</b><small>'+e(dataBR(t.purchaseDate||t.date))+' · '+e(t.category||'Outros')+parc+'</small></div><span class="kx-m">'+R(t.amount)+'</span></li>'};
  const grupo=(tit,arr,extra)=>arr.length?'<div class="kx-cmpg"><span>'+tit+' · '+arr.length+'</span><span class="kx-m">'+R(soma(arr))+'</span></div>'+(extra||'')+'<ul class="kx-cmpl-list">'+arr.map(linha).join('')+'</ul>':'';
  $('kxCmpB').innerHTML='<div class="kx-cmph"><small>'+e(c.institution||'Cartão')+'</small><h3 id="kxCmpT">'+e(nomeCartao(c))+'</h3>'+
   '<div class="kx-cmpnav"><button type="button" class="kx-cmpa" data-cmpmes="'+somaMes(mes,-1)+'" aria-label="Fatura anterior">‹</button><div><b>Fatura de '+e(mesNome(mes))+' de '+mes.slice(0,4)+'</b>'+(venc?'<small>vence '+e(venc)+(fatPaga?' · paga':'')+'</small>':'')+'</div><button type="button" class="kx-cmpa" data-cmpmes="'+somaMes(mes,1)+'" aria-label="Próxima fatura">›</button></div>'+
   '<div class="kx-cmpt"><span>Total da fatura</span><b class="kx-m">'+R(total)+'</b></div>'+
   (itens.length?'<div class="kx-cmpst"><div><small>Pago</small><b class="kx-m ok">'+R(vPago)+'</b></div><div><small>Falta pagar</small><b class="kx-m">'+R(falta)+'</b></div></div>'+
     '<i class="kx-bar kx-cmpbar"><i style="width:'+(total>0?(vPago/total*100).toFixed(1):0)+'%"></i></i>':'')+
   (lim>0?'<div class="kx-cmpl"><span>Limite disponível</span><span class="kx-m">'+R(Math.max(0,lim-fut))+' de '+R(lim)+'</span></div>':'')+'</div>'+
   (itens.length?grupo('A pagar',abertas,abertas.length>1&&!fatPaga?'<button type="button" class="kx-lnk kx-todas" data-pagartodas>Marcar todas como pagas</button>':'')+grupo('Pagas',pagas)+'<p class="kx-dicahint">Toque no ✓ para marcar como paga · toque na compra para editar</p>'
   :'<div class="empty">Nenhuma compra nesta fatura.</div>');
  if(ov.hidden){ov.hidden=false;document.body.classList.add('kx-noscroll')}
 }
 document.addEventListener('click',ev=>{
  if(ev.target.closest('[data-fat],[data-edcard],[data-rmcard]'))return;
  const b=ev.target.closest('[data-vercartao]');if(!b)return;
  ev.preventDefault();verCartao(b.dataset.vercartao,b.dataset.mes||'');
 });
 document.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches&&ev.target.matches('[data-vercartao][role=button]')){ev.preventDefault();verCartao(ev.target.dataset.vercartao,ev.target.dataset.mes||'')}});

 /* ---------- Editar compra (todas as parcelas juntas) ---------- */
 const centavos=v=>Math.round(Number(v)*100);
 function editarCompra(grupo){
  const ts=TX().filter(t=>(t.purchaseGroupId||t.id)===grupo).sort((a,b)=>(Number(a.installmentNumber)||0)-(Number(b.installmentNumber)||0)||String(a.date).localeCompare(String(b.date)));
  if(!ts.length)return;
  const t0=ts[0],n=ts.length,total=soma(ts);
  const cats=[...new Set([...(typeof expenseCategories!=='undefined'?expenseCategories:[]),t0.category].filter(Boolean))];
  const dataCompra=t0.purchaseDate||t0.date||hoje();
  const opC='<option value="">Sem cartão (Pix, débito ou dinheiro)</option>'+CARDS().map(c=>'<option value="'+e(c.id)+'"'+(c.id===t0.cardId?' selected':'')+'>'+e(nomeCartao(c))+'</option>').join('');
  janela('Editar compra','<div class="kx-fg">'+
   '<label class="full">Descrição<input name="desc" required maxlength="80" value="'+e(String(t0.description||'').replace(/\s+\d+\/\d+$/,''))+'"></label>'+
   '<label>Valor total (R$)<input name="total" inputmode="decimal" required value="'+e(total.toFixed(2).replace('.',','))+'"></label>'+
   '<label>Parcelas<select name="n">'+Array.from({length:24},(_,i)=>'<option value="'+(i+1)+'"'+(i+1===n?' selected':'')+'>'+(i?((i+1)+'x'):'À vista')+'</option>').join('')+'</select></label>'+
   '<label>Categoria<select name="cat">'+cats.map(c=>'<option'+(c===t0.category?' selected':'')+'>'+e(c)+'</option>').join('')+'</select></label>'+
   '<label>Data da compra<input name="data" type="date" required value="'+e(String(dataCompra).slice(0,10))+'"></label>'+
   '<label class="full">Cartão<select name="card">'+opC+'</select></label>'+
   '<p class="full muted kx-dica">A mudança vale para todas as parcelas. Ao trocar de cartão, a data da compra ou o número de parcelas, as faturas são recalculadas.</p>'+
   '<div class="full"><button type="button" class="btn kx-perigo" data-rmcompra>Excluir compra</button></div></div>',fd=>{
   const desc=String(fd.get('desc')||'').trim(),tot=num(fd.get('total')),nn=Math.max(1,Math.min(48,+fd.get('n')||1)),cat=String(fd.get('cat')||'Outros'),dt=String(fd.get('data')||''),cid=String(fd.get('card')||'');
   if(!desc){toast('Informe a descrição.');return false}
   if(!(tot>0)){toast('Informe um valor válido.');return false}
   if(!/^\d{4}-\d{2}-\d{2}$/.test(dt)){toast('Informe a data da compra.');return false}
   const card=CARDS().find(c=>c.id===cid)||null;
   const mudouDatas=nn!==n||cid!==(t0.cardId||'')||dt!==String(dataCompra).slice(0,10);
   const mudouValor=centavos(tot)!==centavos(total)||nn!==n;
   // primeira data: fatura certa do cartão, ou o próprio dia da compra
   let primeira=ts[0].date;
   if(mudouDatas)primeira=card?(primeiraFatura(card,dt)||dt):dt;
   const dia=card&&card.dueDay?+card.dueDay:+primeira.slice(8,10);
   const mesMais=(d,k)=>{const[y,m]=d.split('-').map(Number);const x=new Date(y,m-1+k,1);const ult=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(Math.min(dia,ult))};
   const base=Math.floor(centavos(tot)/nn),resto=centavos(tot)-base*nn;
   const grupoId=t0.purchaseGroupId||grupo;
   const novos=[];
   for(let i=0;i<nn;i++){
    const velho=ts[i];
    const it=velho?{...velho}:{...t0,id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())+i)};
    Object.assign(it,{description:desc,category:cat,cardId:cid,cardName:card?String(card.name||'').trim():'',paymentMethod:card?'Cartão de crédito':(t0.paymentMethod&&t0.paymentMethod!=='Cartão de crédito'?t0.paymentMethod:'Pix'),
     purchaseGroupId:grupoId,installmentNumber:i+1,installmentCount:nn,purchaseDate:dt,source:t0.source||'purchase'});
    if(mudouValor||!velho)it.amount=(base+(i===nn-1?resto:0))/100;
    if(mudouDatas||!velho)it.date=mesMais(primeira,i);
    novos.push(it);
   }
   const ids=new Set(ts.map(t=>t.id));
   db.transactions=db.transactions.filter(t=>!ids.has(t.id)).concat(novos);
   if(typeof save==='function')save();toast('Compra atualizada.');
   const ov=$('kxCmpOv');if(ov&&!ov.hidden&&ov.dataset.card)setTimeout(()=>verCartao(ov.dataset.card,novos.length&&cid===ov.dataset.card?ov.dataset.mes:''),50);
  });
  const rm=$('kxModalB').querySelector('[data-rmcompra]');
  if(rm)rm.onclick=()=>{if(typeof removePurchase!=='function')return;const antes=TX().length;removePurchase(grupo);if(TX().length!==antes){const m=$('kxModal');if(m&&m._fechar)m._fechar();const ov=$('kxCmpOv');if(ov&&!ov.hidden)verCartao(ov.dataset.card,ov.dataset.mes)}};
 }
 function marcarPagas(ids,valor){
  const quando=valor?new Date().toISOString():null;let n=0;
  for(const t of TX())if(ids.includes(t.id)){t.paidAt=quando;n++}
  if(n&&typeof save==='function')save();
  const ov=$('kxCmpOv');if(ov&&!ov.hidden)verCartao(ov.dataset.card,ov.dataset.mes);
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-pagar]');
  if(b){ev.preventDefault();ev.stopImmediatePropagation();if(b.disabled)return;const t=TX().find(x=>x.id===b.dataset.pagar);if(t)marcarPagas([t.id],!t.paidAt);return}
  if(ev.target.closest('[data-pagartodas]')){ev.preventDefault();ev.stopImmediatePropagation();const ov=$('kxCmpOv');if(!ov)return;
   const ids=TX().filter(t=>t.type==='Despesa'&&t.cardId===ov.dataset.card&&(t.date||'').slice(0,7)===ov.dataset.mes&&!t.paidAt).map(t=>t.id);marcarPagas(ids,true)}
 },true);
 document.addEventListener('click',ev=>{const b=ev.target.closest('[data-edcompra]');if(!b)return;ev.preventDefault();ev.stopPropagation();editarCompra(b.dataset.edcompra)},true);
 document.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches&&ev.target.matches('li[data-edcompra]')){ev.preventDefault();editarCompra(ev.target.dataset.edcompra)}});
 /* ---------- Cartões como cartões ---------- */
 function telaCartoes(){
  const pg=$('cards'),tb=$('cardRows');if(!pg||!tb)return;
  const wrap=tb.closest('.tablewrap');if(wrap)wrap.hidden=true;
  let box=$('kxCartoes');if(!box){box=document.createElement('div');box.id='kxCartoes';box.className='kx-cardgrid';(wrap||tb).after(box);
   box.addEventListener('click',ev=>{const ed=ev.target.closest('[data-edcard]'),rm=ev.target.closest('[data-rmcard]');
    if(ed)editarCartao(ed.dataset.edcard);if(rm&&typeof removeItem==='function')removeItem('cards',rm.dataset.rmcard)})}
  const P=periodo(),desp=TX().filter(t=>t.type==='Despesa'&&t.cardId);
  const cs=CARDS();
  box.innerHTML=cs.length?cs.map(c=>{const m=desp.filter(t=>t.cardId===c.id),lim=Number(c.limit)||0,fut=soma(m.filter(t=>(t.date||'')>=P.hoje&&!t.paidAt)),mes=soma(m.filter(t=>(t.date||'').slice(0,7)===P.hoje.slice(0,7))),pct=lim>0?Math.min(100,fut/lim*100):0;
   return '<div class="kx-cc"><div class="kx-plast" data-vercartao="'+e(c.id)+'" role="button" tabindex="0" title="Ver compras"><div class="kx-pn">'+e(nomeCartao(c))+'</div><div class="kx-pi">'+e(c.institution||'')+'</div><div class="kx-pl"><small>Disponível</small><b class="kx-m">'+R(Math.max(0,lim-fut))+'</b></div><i class="kx-chip"></i></div>'+
    '<div class="kx-cinfo"><div class="kx-bar"><i style="width:'+pct.toFixed(1)+'%" class="'+(pct>=80?'alto':'')+'"></i></div><div class="kx-crow"><span>Fatura de '+e(mesNome(P.hoje.slice(0,7)))+'</span><b class="kx-m">'+R(mes)+'</b></div><div class="kx-crow"><span>Limite</span><b class="kx-m">'+R(lim)+'</b></div><div class="kx-crow muted"><span>Fecha dia '+e(c.closing||'—')+' · vence dia '+e(c.dueDay||'—')+'</span></div>'+
    '<div class="kx-cact"><button type="button" class="btn primary" data-vercartao="'+e(c.id)+'">Ver compras</button><button type="button" class="btn" data-edcard="'+e(c.id)+'">Editar</button><button type="button" class="btn" data-rmcard="'+e(c.id)+'">Excluir</button></div></div></div>'}).join('')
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
  lista.innerHTML=itens.length?itens.map(i=>{const pct=i.n?i.pagas/i.n*100:100;return '<div class="kx-cp"><span class="transaction-symbol out">↘</span><div class="kx-cpm"><b>'+e(i.desc)+(i.voz?' <span class="kx-voz">Voz</span>':'')+'</b><small>'+e([i.card,i.cat].filter(Boolean).join(' · '))+'</small>'+(i.n>1?'<div class="kx-bar"><i style="width:'+pct.toFixed(1)+'%"></i></div><small>'+i.pagas+' de '+i.n+' parcelas pagas'+(i.prox?' · próxima '+br(i.prox.date):' · quitada')+'</small>':'<small>'+br(i.ts[0].date)+'</small>')+'</div><div class="kx-cpv"><b class="kx-m">'+(i.n>1?i.n+'x '+R(i.parcela):R(i.total))+'</b>'+(i.n>1?'<small class="kx-m">total '+R(i.total)+'</small>':'')+'<span class="kx-cpa"><button type="button" class="kx-lnk" data-edcompra="'+e(i.k)+'">Editar</button><button type="button" class="kx-lnk kx-rm" data-rmc="'+e(i.k)+'">Excluir</button></span></div></div>'}).join('')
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

 /* ---------- Assistente com IA dentro do painel (mesmo cérebro do bot do Telegram) ---------- */
 function assistente(){
  if($('kxIA')||typeof supabaseClient==='undefined')return;
  const URL_IA=SUPABASE_URL+'/functions/v1/assistente?chat=1';
  const ico={ia:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 1.9 1.9.8-1.9.8L19 20.4l-.8-1.9-1.9-.8 1.9-.8z"/></svg>',
   mic:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
   foto:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
   env:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'};
  const fab=document.createElement('button');fab.id='kxIAbtn';fab.type='button';fab.className='kx-fab';fab.setAttribute('aria-label','Abrir assistente');fab.innerHTML=ico.ia;
  const box=document.createElement('section');box.id='kxIA';box.className='kx-ia';box.hidden=true;box.setAttribute('aria-label','Assistente Kynex');
  box.innerHTML='<header class="kx-ia-h"><span class="kx-ia-logo">'+ico.ia+'</span><div><b>Assistente Kynex</b><small>Lance, pergunte ou mande um comprovante</small></div><button type="button" class="kx-x" data-f aria-label="Fechar">×</button></header>'+
   '<div class="kx-ia-m" id="kxIAm" aria-live="polite"></div>'+
   '<div class="kx-ia-s" id="kxIAs"></div>'+
   '<form class="kx-ia-f" id="kxIAf"><button type="button" class="kx-ia-b" data-foto aria-label="Enviar comprovante">'+ico.foto+'</button><input type="file" accept="image/*,application/pdf" hidden data-arq>'+
   '<textarea rows="1" placeholder="Escreva ou grave um áudio…" aria-label="Mensagem"></textarea>'+
   '<button type="button" class="kx-ia-b" data-mic aria-label="Gravar áudio">'+ico.mic+'</button><button class="kx-ia-b kx-ia-env" aria-label="Enviar">'+ico.env+'</button></form>';
  document.body.appendChild(fab);document.body.appendChild(box);
  const M=box.querySelector('#kxIAm'),S=box.querySelector('#kxIAs'),F=box.querySelector('#kxIAf'),T=F.querySelector('textarea'),A=F.querySelector('[data-arq]'),MIC=F.querySelector('[data-mic]');
  const limpo=h=>String(h||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/&lt;(\/?)(b|i|code)&gt;/g,'<$1$2>').replace(/&amp;(lt|gt|amp);/g,'&$1;').replace(/\n/g,'<br>');
  const rolar=()=>{M.scrollTop=M.scrollHeight};
  function bolha(quem,html){const d=document.createElement('div');d.className='kx-ia-msg '+quem;d.innerHTML='<div class="kx-ia-txt">'+html+'</div>';M.appendChild(d);rolar();return d}
  function botoes(d,bs){const old=d.querySelector('.kx-ia-bt');if(old)old.remove();if(!bs||!bs.length)return;const w=document.createElement('div');w.className='kx-ia-bt';
   bs.flat().forEach(b=>{const x=document.createElement('button');x.type='button';x.textContent=b.text;x.onclick=()=>clicar(d,b.callback_data);w.appendChild(x)});d.appendChild(w);rolar()}
  function digitando(){return bolha('bot pensando','<span class="kx-dots"><i></i><i></i><i></i></span>')}
  async function chamar(corpo){
   const s=(await supabaseClient.auth.getSession()).data.session;
   if(!s||!activeFinancialWorkspace)throw new Error('Entre no painel para usar o assistente.');
   const r=await fetch(URL_IA,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+s.access_token},body:JSON.stringify({...corpo,workspace_id:activeFinancialWorkspace.id})});
   const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(j.erro||'Não consegui falar com o assistente agora.');return j}
  async function atualizar(j){if(j.mudou){try{await loadCloud()}catch(e){console.error('kx ia',e)}}}
  let ocupado=false;
  async function enviar(corpo,mostrar){
   if(ocupado)return;ocupado=true;S.hidden=true;
   if(mostrar)bolha('eu',limpo(mostrar));const t=digitando();
   try{const j=await chamar(corpo);t.remove();
    if(j.ouvi)bolha('eu','🎙️ <i>'+limpo(j.ouvi)+'</i>');
    const d=bolha('bot',limpo(j.html||'Pronto.'));botoes(d,j.botoes);await atualizar(j)}
   catch(e){t.remove();bolha('bot erro',limpo(e.message))}
   finally{ocupado=false}}
  async function clicar(d,dado){
   if(ocupado)return;ocupado=true;d.classList.add('carregando');
   try{const j=await chamar({tipo:'botao',dado});if(j.alerta)toast(j.alerta);
    if(j.html){d.querySelector('.kx-ia-txt').innerHTML=limpo(j.html);botoes(d,j.botoes)}await atualizar(j)}
   catch(e){toast(e.message)}finally{ocupado=false;d.classList.remove('carregando')}}
  const SUG=['Quanto gastei esse mês?','Faturas','Quem me deve?','Compras parceladas','Posso gastar mais este mês?'];
  S.innerHTML=SUG.map(s=>'<button type="button">'+s+'</button>').join('');
  S.addEventListener('click',ev=>{const b=ev.target.closest('button');if(b)enviar({tipo:'texto',texto:b.textContent},b.textContent)});
  bolha('bot','Oi! 👋 Escreva do seu jeito, por exemplo <i>torrei 80 no uber ontem no nubank</i>, <i>quanto foi com comida no mês passado?</i> ou <i>paguei a fatura do bb</i>. Também dá para gravar um áudio ou mandar a foto de um comprovante.');
  const abrir=()=>{box.hidden=false;fab.classList.add('aberto');document.body.classList.add('kx-ia-on');setTimeout(()=>{if(matchMedia('(min-width:701px)').matches)T.focus()},50)};
  const fechar=()=>{box.hidden=true;fab.classList.remove('aberto');document.body.classList.remove('kx-ia-on')};
  fab.onclick=()=>box.hidden?abrir():fechar();box.querySelector('[data-f]').onclick=fechar;
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!box.hidden)fechar()});
  const ajustar=()=>{T.style.height='40px';if(T.value)T.style.height=Math.min(Math.max(T.scrollHeight,40),120)+'px'};T.addEventListener('input',ajustar);
  T.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();F.requestSubmit()}});
  F.addEventListener('submit',ev=>{ev.preventDefault();const t=T.value.trim();if(!t)return;T.value='';ajustar();enviar({tipo:'texto',texto:t},t)});
  // comprovante: reduz a foto antes de mandar
  F.querySelector('[data-foto]').onclick=()=>A.click();
  A.onchange=async()=>{const f=A.files[0];A.value='';if(!f)return;const legenda=T.value.trim();T.value='';ajustar();
   try{let base64,mime=f.type||'image/jpeg';
    if(mime==='application/pdf'){if(f.size>8e6)return toast('PDF muito grande.');base64=await new Promise((ok,er)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=er;r.readAsDataURL(f)})}
    else{const img=await createImageBitmap(f);const k=Math.min(1,1600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);base64=c.toDataURL('image/jpeg',.82).split(',')[1];mime='image/jpeg'}
    enviar({tipo:'foto',base64,mime,legenda},'🧾 Comprovante'+(legenda?' · '+legenda:''))}catch(e){toast('Não consegui abrir essa imagem.')}};
  // áudio: grava no navegador e a IA transcreve
  let rec=null,partes=[];
  MIC.onclick=async()=>{
   if(rec&&rec.state==='recording'){rec.stop();return}
   if(!navigator.mediaDevices||typeof MediaRecorder==='undefined')return toast('Gravação não disponível aqui. Use o microfone do teclado.');
   try{const st=await navigator.mediaDevices.getUserMedia({audio:true});partes=[];
    const tipo=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
    rec=new MediaRecorder(st,tipo?{mimeType:tipo}:undefined);
    rec.ondataavailable=e=>{if(e.data.size)partes.push(e.data)};
    rec.onstop=async()=>{st.getTracks().forEach(t=>t.stop());MIC.classList.remove('gravando');MIC.setAttribute('aria-label','Gravar áudio');
     const b=new Blob(partes,{type:(rec.mimeType||'audio/webm').split(';')[0]});if(b.size<1500)return toast('Áudio muito curto.');
     const base64=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.readAsDataURL(b)});
     enviar({tipo:'audio',base64,mime:b.type})};
    rec.start();MIC.classList.add('gravando');MIC.setAttribute('aria-label','Parar e enviar');setTimeout(()=>{if(rec&&rec.state==='recording')rec.stop()},60000)}
   catch(e){toast('Permita o uso do microfone para gravar.')}};
 }
 try{navSimples();configAbas();compraRapida()}catch(err){console.error('kx',err)}
 try{assistente()}catch(err){console.error('kx ia',err)}
 if(typeof render==='function'){const orig=render;render=function(){const r=orig.apply(this,arguments);try{preencher()}catch(err){console.error('kx',err)}return r}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{try{preencher()}catch(err){console.error('kx',err)}});else try{preencher()}catch(err){console.error('kx',err)}
})();
