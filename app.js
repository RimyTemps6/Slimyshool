const labels={diretora:'Diretora',professora:'Professora',aluno:'Aluno',visitante:'Visitante'};
const sections={
 inicio:['⌂','Início'], cursos:['▤','Cursos'], turmas:['▦','Turmas'], atividades:['✎','Atividades'],
 entregas:['✓','Entregas'], notas:['▥','Boletim'], financeiro:['$','Financeiro'], avisos:['◌','Comunicados'],
 agenda:['□','Calendário'], blog:['▧','Blog'], links:['↗','Links curtos'], perfis:['♙','Perfis'], inscricoes:['▩','Inscrições']
};
const menus={
 visitante:['inicio','cursos','agenda','blog'],
 aluno:['inicio','cursos','turmas','atividades','entregas','notas','financeiro','avisos','agenda','blog'],
 professora:['inicio','cursos','turmas','atividades','entregas','notas','avisos','agenda','blog'],
 diretora:['inicio','turmas','perfis','cursos','inscricoes','atividades','entregas','notas','financeiro','avisos','agenda','blog','links']
};
Object.assign(sections,{familia:['◈','Família Orizonte'],documentos:['▤','Documentos'],projetos:['◇','Projetos sociais'],caixa:['▧','Fluxo de caixa'],solicitacoes:['⊕','Solicitações']});
sections.perfis=['♙','Membros'];
for(const menu of Object.values(menus))menu.splice(1,0,'familia');
for(const menu of Object.values(menus))menu.push('projetos');
for(const key of ['aluno','professora','diretora'])menus[key].push('documentos');
menus.diretora.push('solicitacoes','caixa');
const editors={
 turmas:['diretora'],cursos:['diretora'],financeiro:['diretora'],avisos:['diretora'],agenda:['diretora'],blog:['diretora'],links:['diretora'],perfis:['diretora'], atividades:['diretora','professora'],notas:['diretora','professora']
};
const standard=[['title','Título'],['body','Descrição','textarea']];
const fields={
 cursos:[...standard],turmas:[['title','Nome da turma'],['body','Série, turno e sala','textarea']],
 atividades:[...standard,['classId','ID da turma'],['date','Prazo','date']],
 notas:[['title','Disciplina e avaliação'],['classId','ID da turma'],['owner','UID do aluno'],['amount','Nota de 0 a 10','number']],
 financeiro:[['title','Referência da cobrança'],['owner','UID do aluno'],['amount','Valor em reais','number'],['date','Vencimento','date'],['state','Situação','select',['Pendente','Pago','Cancelado']]],
 avisos:standard,agenda:[...standard,['date','Data','date']],blog:[['title','Título'],['body','Texto da publicação','textarea']],
 links:[['id','Código curto (letras minúsculas, números e hífens)'],['body','URL de destino HTTPS','url']],
 perfis:[['id','UID da conta Firebase'],['title','Nome'],['role','Perfil','select',['professora','aluno']],['classId','ID da turma']]
};
Object.assign(editors,{documentos:['diretora'],projetos:['diretora'],caixa:['diretora']});
Object.assign(fields,{
 documentos:[...standard,['url','Link HTTPS do documento','url']],
 projetos:[...standard,['state','Situação','select',['Planejado','Em andamento','Concluído']],['date','Data prevista','date']],
 caixa:[['title','Descrição do lançamento'],['body','Categoria'],['amount','Valor em reais','number'],['date','Data','date'],['state','Movimentação','select',['Receita','Despesa','Doação']]]
});
const example={
 turmas:[{id:'7a',title:'7º ano A',body:'Ensino Fundamental · Manhã · Sala 12'}],
 cursos:[{id:'robotica',title:'Robótica criativa',body:'Monte circuitos e crie protótipos em projetos de grupo.'},{id:'leitura',title:'Clube de leitura',body:'Encontros para ler, discutir e escrever sobre livros.'}],
 atividades:[{id:'relato',title:'Relato de leitura',body:'Escreva um parágrafo sobre a cena que mais chamou sua atenção.',classId:'7a',date:'2026-12-15'}],
 entregas:[],notas:[{id:'portugues',title:'Língua Portuguesa · Leitura',owner:'aluno-demo',classId:'7a',amount:8.5}],
 financeiro:[{id:'dezembro',title:'Mensalidade · Dezembro',owner:'aluno-demo',amount:35000,date:'2026-12-10',state:'Pendente'}],
 avisos:[{id:'biblioteca',title:'Devolução de livros',body:'A biblioteca recebe as devoluções até 16 de dezembro.'}],
 agenda:[{id:'mostra',title:'Mostra de projetos',body:'Apresentações no pátio da escola, abertas à comunidade.',date:'2026-12-11'}],
 blog:[{id:'projetos',title:'O que estamos aprendendo em robótica',body:'As turmas começaram a criar protótipos de robôs usando papelão, motores e programação.'}],
 links:[],perfis:[{id:'aluno-demo',role:'aluno',title:'Lucas Oliveira',classId:'7a'},{id:'professora-demo',role:'professora',title:'Marina Costa',classId:'7a'}], inscricoes:[]
};
let memory;try{memory=JSON.parse(localStorage.getItem('escola-orizonte-v2'))||example}catch{memory=example}
for(const [key,rows] of Object.entries({
 documentos:[{id:'regimento',title:'Regimento escolar',body:'Documento institucional de exemplo.'}],
 projetos:[{id:'leitura-social',title:'Leitura na comunidade',body:'Campanha de arrecadação de livros para a biblioteca comunitária.',state:'Em andamento',date:'2026-12-18'}],
 caixa:[{id:'entrada',title:'Oficina de leitura',body:'Cursos',amount:45000,date:'2026-12-07',state:'Receita'},{id:'saida',title:'Material de papelaria',body:'Material escolar',amount:8500,date:'2026-12-07',state:'Despesa'}],
 solicitacoes:[]
})){if(!memory[key])memory[key]=rows}
const namespace='escolaOrizonte';
let page='inicio', demo=false, profile=null, backend=null, epoch=0, authVersion=0, editing=null;
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn,cls)=>{const n=el('button',text,cls);n.type='button';n.onclick=fn;return n};
const message=text=>{$('status').textContent=text};
const role=()=>profile?.role||'visitante';
const uid=()=>profile?.id;
const can=key=>editors[key]?.includes(role());
const safeId=value=>/^[A-Za-z0-9_-]{1,128}$/.test(value);
const safeURL=value=>{try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null}catch{return null}};
const date=value=>value?.split('-').reverse().join('/');
const currency=value=>(value/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dbError=e=>e?.code==='permission-denied'?'A conta não tem permissão para esta operação.':'Não foi possível concluir. Confira a conexão e tente novamente.';
const mapKey=key=>namespace+key[0].toUpperCase()+key.slice(1);
function context(){return {demo,uid:uid(),role:role(),classId:profile?.classId}}
function go(next){page=next;editing=null;render()}
function box(title,body,meta){const n=el('article',undefined,'box');if(meta)n.append(el('span',meta,'tag'));n.append(el('h3',title));if(body)n.append(el('p',body));return n}
function form(title,spec,text,action,values={}){const n=el('form');n.append(el('h3',title));for(const [key,name,type='text',options] of spec){const label=el('label',name);const field=el(type==='select'||type==='textarea'?type:'input');field.name=key;field.required=true;if(type==='select'){for(const opt of options)field.add(new Option(opt,opt))}else if(type!=='textarea'){field.type=type}if(type==='number'){field.min=key==='amount'&&text==='Salvar nota'?0:0.01;field.step=text==='Salvar nota'?0.1:0.01;field.max=text==='Salvar nota'?10:1000000}else if(type!=='date'&&type!=='select'){field.maxLength=type==='textarea'?8000:type==='url'?2048:128}if(values[key]!==undefined)field.value=values[key];if(key==='password')field.autocomplete='current-password';if(key==='email')field.autocomplete='username';label.append(field);n.append(label)}const send=el('button',text);n.append(send);n.onsubmit=async event=>{event.preventDefault();const values=Object.fromEntries([...new FormData(n)].map(([key,value])=>[key,key==='password'?value:value.trim()]));if(Object.values(values).some(value=>!value)){message('Preencha todos os campos.');return}send.disabled=true;try{await action(values)}catch(e){message(e.userMessage||dbError(e))}finally{send.disabled=false}};return n}
function stop(text){throw Object.assign(new Error(text),{userMessage:text})}
function saveDemo(){try{localStorage.setItem('escola-orizonte-v2',JSON.stringify(memory))}catch{}}
async function read(key,c=context()){
 const filters=[];
 if(c.role!=='diretora'){
  if(['turmas','atividades','entregas','notas'].includes(key)&&c.role!=='visitante')filters.push([key==='turmas'?'__name__':'classId',c.classId]);
  if(['entregas','notas','financeiro','inscricoes'].includes(key)&&c.role==='aluno')filters.push(['owner',c.uid]);
 }
 if(c.demo)return (memory[key]||[]).filter(row=>filters.every(([field,value])=>row[field==='__name__'?'id':field]===value));
 if(!backend?.enabled)return [];
 const f=backend.f;
 if(key==='turmas'&&c.role!=='diretora'){const one=await f.getDoc(f.doc(backend.db,mapKey(key),c.classId));return one.exists()?[{...one.data(),id:one.id}]:[]}
 const collection=f.collection(backend.db,mapKey(key));
 const snap=await f.getDocs(f.query(collection,...filters.map(([field,value])=>f.where(field,'==',value))));
 return snap.docs.map(row=>({...row.data(),id:row.id}));
}
async function write(key,id,data){
 if(demo){const list=memory[key]??(memory[key]=[]);const index=list.findIndex(row=>row.id===id);const row={...data,id};if(index<0)list.unshift(row);else list[index]=row;saveDemo();return}
 if(!backend?.enabled)stop('O Firebase ainda não foi ativado para a escola.');
 await backend.f.setDoc(backend.f.doc(backend.db,mapKey(key),id),data);
}
async function remove(key,id){
 if(!confirm('Remover este registro?'))return;
 try{if(demo){memory[key]=memory[key].filter(row=>row.id!==id);saveDemo()}else await backend.f.deleteDoc(backend.f.doc(backend.db,mapKey(key),id));editing=null;await render();message('Registro removido.')}catch(e){message(dbError(e))}
}
async function submit(key,values,row){
 const id=row?.id||values.id||crypto.randomUUID();delete values.id;
 if(row&&key==='atividades')values.classId=row.classId;
 if(row&&key==='notas'){values.classId=row.classId;values.owner=row.owner}
 if(row&&key==='financeiro')values.owner=row.owner;
 if(!safeId(id)||['classId','owner'].some(field=>values[field]&&!safeId(values[field])))stop('Use um identificador válido.');
 if(role()==='professora'&&['atividades','notas'].includes(key)&&values.classId!==profile.classId)stop('Use o ID da sua turma.');
 if(key==='links'){const target=safeURL(values.body);if(!/^[a-z0-9-]{3,48}$/.test(id)||!target)stop('Informe um código de 3 a 48 caracteres e uma URL HTTPS válida.');values.body=target;
  if(!row){if(demo){if(memory.links.some(link=>link.id===id))stop('Esse código já existe.');await write(key,id,values)}else{const f=backend.f,ref=f.doc(backend.db,mapKey(key),id);await f.runTransaction(backend.db,async tx=>{if((await tx.get(ref)).exists())stop('Esse código já existe.');tx.set(ref,values)})}editing=null;await render();message('Link criado.');return}
 }
 if(key==='documentos'){const target=safeURL(values.url);if(!target)stop('Informe um link HTTPS válido.');values.url=target}
 if(['financeiro','caixa'].includes(key))values.amount=Math.round(Number(values.amount)*100);
 if(key==='notas')values.amount=Number(values.amount);
 await write(key,id,values);editing=null;await render();message('Registro salvo.');
}
function editor(key,row){
 let spec=fields[key];
 if(row){const locked=['id'];if(['atividades','notas'].includes(key))locked.push('classId');if(['notas','financeiro'].includes(key))locked.push('owner');spec=spec.filter(([name])=>!locked.includes(name))}
 const initial={...row};
 if(['financeiro','caixa'].includes(key)&&row)initial.amount=row.amount/100;
 if(role()==='professora')initial.classId=profile.classId;
 return form(row?'Editar registro':'Novo registro',spec,key==='notas'?'Salvar nota':'Salvar',values=>submit(key,values,row),initial);
}
function showDemo(){authVersion++;const target=$('top');target.replaceChildren();const n=el('div',undefined,'notice');n.append(el('strong','Dados fictícios'),el('p','Escolha um perfil para explorar o portal. As alterações ficam neste navegador.'));const list=el('div',undefined,'demo-list');for(const [id,label] of Object.entries(labels))list.append(btn(label,()=>{demo=true;profile={id:id+'-demo',role:id,classId:'7a',title:label};target.replaceChildren();go('inicio')}));n.append(list);target.append(n)}
function showAccess(){const target=$('top');target.replaceChildren();if((profile||applicant)&&!demo){backend.a.signOut(backend.auth).catch(e=>message(dbError(e)));return}
 if(demo){demo=false;profile=null;go('inicio')}
 target.append(form('Acesso escolar',[['email','E-mail','email'],['password','Senha','password']],'Entrar',async values=>{
 if(!backend?.enabled)stop('O login escolar estará disponível após a ativação do Firebase.');
 try{await backend.a.setPersistence(backend.auth,backend.a.browserSessionPersistence);await backend.a.signInWithEmailAndPassword(backend.auth,values.email,values.password)}catch{stop('Confira o e-mail e a senha da conta escolar.')}
 }));
 target.append(btn('Redefinir senha',async()=>{const email=target.querySelector('input[type=email]')?.value?.trim();if(!email||!backend?.enabled){message('Informe seu e-mail escolar.');return}try{await backend.a.sendPasswordResetEmail(backend.auth,email);message('Se a conta existir, você receberá um e-mail de redefinição.')}catch{message('Não foi possível solicitar a redefinição agora.')}},'subtle'));
 target.append(document.createTextNode(' '),btn('Solicitar vínculo',showJoin,'subtle'));
 target.querySelector('input')?.focus();
}
function shortURL(id){if(location.protocol==='file:')return location.href.split('?')[0]+'?l='+encodeURIComponent(id)+'&demo=1';const url=new URL(demo?location.pathname:pathways('shortUrl'),location.href);url.searchParams.set('l',id);if(demo)url.searchParams.set('demo','1');return url.href}
function rowCard(key,row,extras){
 const text=key==='caixa'?currency(row.amount)+' · '+row.body+' · '+date(row.date):key==='inscricoes'?'UID do aluno: '+row.owner:key==='financeiro'?currency(row.amount)+' · Vence em '+date(row.date):key==='notas'?'Nota '+row.amount.toLocaleString('pt-BR')+' / 10':key==='perfis'?labels[row.role]+' · Turma '+row.classId+' · UID '+row.id:key==='links'?row.body:[row.body,row.date?'Data: '+date(row.date):''].filter(Boolean).join('\n');
 if(key==='solicitacoes')return requestCard(row);
 const n=box(row.title||(key==='inscricoes'?(extras.find(course=>course.id===row.courseId)?.title||row.courseId):row.id),text,row.state);
 if(key==='documentos'&&safeURL(row.url)){const link=el('a','Abrir documento');link.href=safeURL(row.url);link.target='_blank';link.rel='noopener noreferrer';n.append(link)}
 if(key==='turmas')n.append(el('p','ID da turma: '+row.id));
 if(key==='links'){const url=shortURL(row.id),a=el('a',url);a.href=url;n.append(a,el('br'),btn('Copiar link',async()=>{try{await navigator.clipboard.writeText(url);message('Link copiado.')}catch{message('Selecione o endereço do link para copiá-lo.')}},'subtle'))}
 if(key==='cursos'&&role()==='aluno'){const enrolled=extras.some(item=>item.courseId===row.id);if(enrolled)n.append(el('span','Inscrito','tag'));else n.append(btn('Inscrever-me',async()=>{try{await write('inscricoes',uid()+'_'+row.id,{courseId:row.id,owner:uid()});await render();message('Inscrição confirmada.')}catch(e){message(dbError(e))}}))}
 if(key==='atividades'&&role()==='aluno'){const delivered=extras.some(item=>item.activityId===row.id);if(delivered)n.append(el('span','Entregue','tag'));else n.append(btn('Responder',()=>{editing={activity:row};render()}))}
 if(key==='entregas'&&role()!=='aluno')n.append(el('p','UID do aluno: '+row.owner));
 if(can(key))n.append(el('br'),btn('Editar',()=>{editing=row;render()},'subtle'),document.createTextNode(' '),btn('Remover',()=>remove(key,row.id),'subtle'));
 return n;
}
async function render(){
 const rev=++epoch,c=context(),current=page;
 const nav=$('nav'),root=$('content');
 $('heroTitle').textContent=current==='inicio'?'Escola Orizonte':sections[current][1];
 $('heroDescription').hidden=current!=='inicio';
 $('main').classList.toggle('inner',current!=='inicio');
 $('scope').textContent=(demo?'Demonstração · ':'')+labels[c.role];$('access').textContent=(profile||applicant)&&!demo?'Sair':'Entrar';$('demo').hidden=Boolean((profile||applicant)&&!demo);
 nav.replaceChildren();root.replaceChildren();message('');
 for(const [group,keys] of groups){
  const items=keys.filter(key=>menus[c.role].includes(key));if(!items.length)continue;
  const section=el('div',undefined,'nav-group');section.append(el('p',group,'nav-label'));
  for(const key of items)section.append(menuButton(key,current));nav.append(section);
 }
 if(current==='inicio'){
  if(!demo&&!backend?.enabled)root.append(el('div','Acesso escolar em configuração. Explore os recursos na demonstração.','notice'));
  landing(root,c,rev);return;
 }
 if(current==='familia'){
  root.append(schoolCard(c));
  const n=box('Vínculo com a escola','Secretaria, estudantes e equipe pedagógica compartilham aqui o calendário e a vida escolar.');
  if(c.role==='visitante')n.append(btn('Solicitar entrada',showJoin));
  else n.append(btn('Calendário escolar',()=>go('agenda'),'subtle'),document.createTextNode(' '),btn('Comunicados',()=>go('avisos'),'subtle'));
  root.append(n);return;
 }
 const title=el('div',undefined,'section-title');title.append(el('h2',sections[current][1]));root.append(title);
 if(can(current))title.append(btn(editing?'Fechar formulário':'Adicionar',()=>{editing=editing?null:{};render()}));
 if(editing&&current==='solicitacoes')root.append(approvalForm(editing));
 if(editing&&can(current))root.append(editor(current,editing.id?editing:null));
 if(editing?.activity&&current==='atividades'){const activity=editing.activity;root.append(form('Entrega · '+activity.title,[['body','Sua resposta','textarea']],'Enviar resposta',async values=>{await write('entregas',uid()+'_'+activity.id,{...values,title:activity.title,owner:uid(),classId:activity.classId,activityId:activity.id});editing=null;await render();message('Resposta enviada.')}))}
 const progress=el('p','Carregando…');root.append(progress);
 try{
  const related=c.role==='aluno'&&current==='cursos'?'inscricoes':c.role==='aluno'&&current==='atividades'?'entregas':current==='inscricoes'?'cursos':null;
  let [list,extras]=await Promise.all([read(current,c),related?read(related,c):[]]);
  if(rev!==epoch)return;progress.remove();
  if(current==='caixa')list=cashFilter(list,root);
  if(!list.length){root.append(el('p','Nenhum registro disponível.','empty'));return}
  if(current==='financeiro'){const total=list.filter(row=>row.state==='Pendente').reduce((sum,row)=>sum+row.amount,0);const summary=box('Total pendente',currency(total));summary.classList.add('metric');root.append(summary)}
  const grid=el('div',undefined,'wrap');list.sort((a,b)=>current==='agenda'?(a.date||'').localeCompare(b.date||''):(a.title||a.id).localeCompare(b.title||b.id,'pt-BR'));for(const row of list)grid.append(rowCard(current,row,extras));root.append(grid);
 }catch(e){if(rev===epoch){progress.remove();message(dbError(e))}}
}
const cfg={apiKey:'AIzaSyC6D4JG31GPEjrCi80STxQxQA2JdqJVJ2Q',authDomain:'slimyshool.firebaseapp.com',projectId:'slimyshool',storageBucket:'slimyshool.firebasestorage.app',messagingSenderId:'355208145260',appId:'1:355208145260:web:5b197803e3518a0ef72b49'};
async function connect(){
 const base='https://www.gstatic.com/firebasejs/11.9.1/';
 try{
  const [a,f,core]=await Promise.all([import(base+'firebase-auth.js'),import(base+'firebase-firestore.js'),import(base+'firebase-app.js')]);
  const app=core.initializeApp(cfg),auth=a.getAuth(app),db=f.getFirestore(app);
  const activation=await f.getDocFromServer(f.doc(db,'escolaOrizonteConfig','portal'));
  if(activation.data()?.enabled!==true)return;
  backend={a,f,auth,db,enabled:true,settings:activation.data()};
  a.onAuthStateChanged(auth,async user=>{
    if(demo)return;const check=++authVersion;
    if(!user){if(profile||applicant){profile=null;applicant=null;go('inicio')}return}
    try{
     const snapshot=await f.getDocFromServer(f.doc(db,mapKey('perfis'),user.uid));
     const data=snapshot.data();
     if(check!==authVersion||demo)return;
     if(!['diretora','professora','aluno'].includes(data?.role)){applicant=user;const pending=await f.getDoc(f.doc(db,mapKey('solicitacoes'),user.uid));if(check!==authVersion||demo)return;go('familia');message(pending.exists()?'A direção ainda precisa revisar seu pedido.':'Sua conta está pronta para solicitar vínculo.');return}
     applicant=null;profile={...data,id:user.uid};$('top').replaceChildren();go('inicio');
    }catch(e){if(check===authVersion&&!demo)message(dbError(e))}
  });
 }catch{ /* O modo de demonstração funciona com ou sem conexão. */ }
}
async function openShort(connection){
 const params=new URLSearchParams(location.search),id=params.get('l');if(!id)return;
 let link;
 if(/^[a-z0-9-]{3,48}$/.test(id)){
  if(params.get('demo')==='1'){link=memory.links.find(row=>row.id===id)}
  else {await connection;if(backend?.enabled){try{const result=await backend.f.getDoc(backend.f.doc(backend.db,mapKey('links'),id));link=result.data()}catch{}}}
 }
 const url=link&&safeURL(link.body);if(url){location.replace(url)}else $('top').replaceChildren(el('div','Link indisponível.','notice'));
}

const SCHOOL_ID='ORZ-26-H7K2';
let applicant=null;
let financialFilter={from:'',to:'',type:'Todos'};
const groups=[['Visão geral',['inicio','familia','avisos','agenda']],['Vida escolar',['turmas','perfis','solicitacoes','cursos','inscricoes','atividades','entregas','notas','documentos']],['Gestão',['financeiro','caixa','projetos','blog','links']]];
async function copyText(value,success){
 try{await navigator.clipboard.writeText(value);message(success)}
 catch{message('Copie este texto: '+value)}
}
function copyId(){return btn('Copiar ID',()=>copyText(SCHOOL_ID,'ID da escola copiado.'),'subtle')}
function pathways(name){
 const fallback={publicUrl:'../Site público/index.html',shortUrl:'../Encurtador/index.html'};
 const value=backend?.settings?.[name];
 return safeURL(value)||fallback[name];
}
const iconPaths={
 inicio:'M3 10L12 3l9 7v10H3z M9 20v-6h6v6',
 familia:'M20.5 8.5c0 4-8.5 9.5-8.5 9.5S3.5 12.5 3.5 8.5c0-4.5 5.5-5.5 8.5-1.5 3-4 8.5-3 8.5 1.5z',
 avisos:'M4 10v4h4l10 4V6L8 10z M8 14l2 5 M20 10l2-1 M20 14l2 1',
 agenda:'M4 6h16v14H4z M7 3v5 M17 3v5 M4 10h16 M8 14h1 M12 14h1 M16 14h1 M8 17h1 M12 17h1',
 turmas:'M3 4h18v12H3z M8 20h8 M12 16v4 M7 8h10 M7 12h6',
 perfis:'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M2 20v-2a6 6 0 0 1 12 0v2z M16 5a3 3 0 0 1 0 6 M16 14a5 5 0 0 1 6 5v1h-4',
 solicitacoes:'M6 4h12v16H6z M9 4V2h6v2 M9 12h6 M12 9v6',
 cursos:'M2 7l10-4 10 4-10 4z M6 9v6c3 3 9 3 12 0V9 M22 7v7',
 inscricoes:'M5 3h14v18H5z M8 7h8 M8 14l2 2 5-5',
 atividades:'M4 15L16 3l4 4L8 19l-5 2z M13 6l4 4 M12 20h9',
 entregas:'M3 13l3-8h12l3 8v7H3z M3 13h5l2 3h4l2-3h5 M12 4v8 M9 9l3 3 3-3',
 notas:'M4 20h16 M6 16v-4h3v4 M11 16V8h3v8 M16 16V4h3v12',
 documentos:'M6 3h9l4 4v14H6z M15 3v5h4 M9 12h7 M9 16h7',
 financeiro:'M3 7h17v12H3z M3 7l14-3v3 M20 11h-6v4h6 M16 13h1',
 caixa:'M4 6h16v13H4z M4 9h16 M8 14h3 M14 14h2',
 projetos:'M12 19v-7 M12 13C5 13 3 8 4 4c5 0 8 3 8 9z M12 15c6 0 9-4 8-8-4 0-8 3-8 8z M7 21h10',
 blog:'M4 4h14v16H4z M18 8h3v10q0 2-3 2 M7 8h8 M7 12h8 M7 16h5',
 links:'M10 8l3-3a4 4 0 0 1 6 6l-3 3 M14 16l-3 3a4 4 0 0 1-6-6l3-3 M8 16l8-8',
 search:'M15 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M13 13l6 6',
 collapse:'M3 5h18v14H3z M14 5v14 M10 9l-3 3 3 3',
 expand:'M3 5h18v14H3z M14 5v14 M7 9l3 3-3 3'
};
function dockIcon(key,fallback='◈'){
 const wrap=el('span',fallback,'nav-icon');wrap.setAttribute('aria-hidden','true');
 if(typeof Path2D==='undefined'||!iconPaths[key])return wrap;
 const canvas=el('canvas');canvas.width=48;canvas.height=48;
 const ctx=canvas.getContext('2d');if(!ctx)return wrap;
 ctx.scale(2,2);ctx.strokeStyle='#2354ad';ctx.lineWidth=1.65;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.stroke(new Path2D(iconPaths[key]));wrap.replaceChildren(canvas);return wrap;
}

function menuButton(key,current){
 const [icon,label]=sections[key];const item=btn('',()=>go(key),'nav');
 const symbol=dockIcon(key,icon);
 const caption=el('span',label,'nav-caption');item.append(symbol,caption);
 item.title=label;item.setAttribute('aria-label',label);if(current===key)item.setAttribute('aria-current','page');
 return item;
}
function navSearch(){
 const panel=$('searchDialog');const input=$('menuQuery');input.value='';
 const update=()=>{
  const q=input.value.trim().toLocaleLowerCase('pt-BR');const list=$('menuResults');list.replaceChildren();
  for(const key of menus[role()].filter(key=>sections[key][1].toLocaleLowerCase('pt-BR').includes(q))){
   list.append(btn(sections[key][1],()=>{panel.close();go(key)},'subtle'));
  }
 };
 input.oninput=update;update();if(!panel.open)panel.showModal();input.focus();
}
function configureDock(){
 const button=$('dockToggle');button.firstElementChild.replaceWith(dockIcon('collapse','◫'));
 button.onclick=()=>{
  const collapsed=$('layout').classList.toggle('dock-small');button.firstElementChild.replaceWith(dockIcon(collapsed?'expand':'collapse','◫'));
  button.setAttribute('aria-expanded',String(!collapsed));
  button.title=collapsed?'Expandir dock':'Recolher dock';button.setAttribute('aria-label',button.title);
  button.querySelector('.nav-caption').textContent=button.title;
 };
 $('searchMenu').firstElementChild.replaceWith(dockIcon('search','⌕'));$('searchMenu').onclick=navSearch;
 $('closeSearch').onclick=()=>$('searchDialog').close();
 document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();navSearch()}});
 $('brand').onclick=event=>{event.preventDefault();$('top').replaceChildren();go('inicio')};
}
function schoolCard(c){
 const n=box('Família Escola Orizonte','');
 const strip=el('div',undefined,'identity');
 strip.append(el('span','ID da escola','eyebrow'),el('code',SCHOOL_ID),copyId());
 n.append(strip,el('p','Use o ID ao solicitar vínculo à escola.'));
 if(c.role==='diretora')n.append(btn('Revisar solicitações',()=>go('solicitacoes'),'subtle'));
 const link=el('a','Site público');link.href=pathways('publicUrl');n.append(link);
 return n;
}
function showJoin(){
 const target=$('top');target.replaceChildren();
 const spec=[['schoolId','ID da escola'],['title','Nome completo'],['role','Vínculo','select',['aluno','professora']]];
 if(!applicant&&!demo)spec.push(['email','E-mail','email'],['password','Senha (mínimo de 8 caracteres)','password']);
 target.append(form('Solicitar entrada na escola',spec,'Enviar solicitação',async values=>{
  if(values.schoolId.toUpperCase()!==SCHOOL_ID)stop('Confira o ID da Escola Orizonte.');
  const record={title:values.title,role:values.role,schoolId:SCHOOL_ID};
  if(demo){
   const id='pedido-'+crypto.randomUUID();await write('solicitacoes',id,record);
   target.replaceChildren();message('Solicitação fictícia enviada. Teste a aprovação no perfil Diretora.');return;
  }
  if(!backend?.enabled)stop('Ative o Firebase para receber solicitações reais. Para testar, selecione Visitante na demonstração.');
  const {a,f,db,auth}=backend;
  let user=auth.currentUser;
  if(!user){
   if(values.password.length<8)stop('Escolha uma senha com pelo menos 8 caracteres.');
   await a.setPersistence(auth,a.browserSessionPersistence);
   try{user=(await a.createUserWithEmailAndPassword(auth,values.email,values.password)).user}
   catch(e){if(e.code==='auth/email-already-in-use')stop('Este e-mail já tem uma conta. Entre para solicitar o vínculo.');throw e}
  }
  const ref=f.doc(db,mapKey('solicitacoes'),user.uid);
  await f.runTransaction(db,async tx=>{if((await tx.get(ref)).exists())stop('Já existe uma solicitação aguardando revisão.');tx.set(ref,record)});
  target.replaceChildren();go('familia');message('Solicitação enviada. A direção precisa aprovar seu vínculo.');
 }));
 target.querySelector('input')?.focus();
}
function requestCard(row){
 const n=box(row.title,labels[row.role]+' · '+row.schoolId,'Pendente');
 n.append(btn('Aprovar vínculo',()=>{editing=row;render()},'subtle'),document.createTextNode(' '),btn('Recusar',()=>remove('solicitacoes',row.id),'subtle'));
 return n;
}
function approvalForm(row){
 return form('Vincular '+row.title,[['classId','ID da turma']],'Aprovar',async values=>{
  const classId=values.classId;
  if(!safeId(classId))stop('Informe um ID de turma válido.');
  const profile={classId,role:row.role,title:row.title};
  if(demo){
   if(!memory.turmas.some(item=>item.id===classId))stop('Turma não encontrada.');
   await write('perfis',row.id,profile);memory.solicitacoes=memory.solicitacoes.filter(item=>item.id!==row.id);saveDemo();
  }else{
   const {f,db}=backend;
   const request=f.doc(db,mapKey('solicitacoes'),row.id),person=f.doc(db,mapKey('perfis'),row.id);
   await f.runTransaction(db,async tx=>{
    const [pending,member]=await Promise.all([tx.get(request),tx.get(person)]);
    if(!pending.exists()||member.exists())stop('O pedido já foi revisado ou a conta está vinculada.');
    tx.set(person,{classId,title:pending.data().title,role:pending.data().role});tx.delete(request);
   });
  }
  editing=null;await render();message('Vínculo aprovado.');
 });
}
function amountTotals(rows){
 const inCash=rows.filter(x=>x.state!=='Despesa').reduce((sum,row)=>sum+row.amount,0);
 const outCash=rows.filter(x=>x.state==='Despesa').reduce((sum,row)=>sum+row.amount,0);
 return {inCash,outCash,balance:inCash-outCash};
}
function metrics(values){
 const grid=el('div',undefined,'wrap metrics');
 for(const [label,value] of values){const item=el('article',undefined,'box');item.append(el('span',label,'eyebrow'),el('strong',value,'metric'));grid.append(item)}
 return grid;
}
function cashFilter(rows,root){
 const fields=el('div',undefined,'filter-panel');
 for(const [key,label,type] of [['from','De','date'],['to','Até','date'],['type','Movimentação','select']]){
  const wrapper=el('label',label);
  const control=el(type==='select'?'select':'input');
  if(type==='select'){for(const type of ['Todos','Receita','Despesa','Doação'])control.add(new Option(type,type))}else control.type='date';
  control.value=financialFilter[key];control.onchange=async()=>{financialFilter[key]=control.value;await render();const next=document.getElementById('filter-'+key);next?.focus()};
  control.id='filter-'+key;wrapper.append(control);fields.append(wrapper);
 }
 root.append(fields);
 const filtered=rows.filter(x=>(!financialFilter.from||x.date>=financialFilter.from)&&(!financialFilter.to||x.date<=financialFilter.to)&&(financialFilter.type==='Todos'||x.state===financialFilter.type));
 const totals=amountTotals(filtered);
 root.append(metrics([['Entradas',currency(totals.inCash)],['Despesas',currency(totals.outCash)],['Saldo do filtro',currency(totals.balance)]]));
 return filtered;
}
async function landing(root,c,rev){
 if(c.role==='visitante')root.append(schoolCard(c));
 const panels=c.role==='visitante'?['cursos','agenda','projetos','blog']:c.role==='diretora'?['perfis','solicitacoes','documentos','caixa']:['cursos','atividades','agenda','documentos'];
 if(c.role!=='visitante')root.append(schoolCard(c));
 const grid=el('div',undefined,'wrap metrics');
 root.append(el('h2',c.role==='visitante'?'Acesso rápido':'Resumo escolar'),grid);
 for(const key of panels){
  const card=box(sections[key][1]);const detail=el('strong','…','metric');
  const title=el('div',undefined,'quick-icon');const heading=card.querySelector('h3');title.append(dockIcon(key,sections[key][0]),heading);card.prepend(title);card.append(detail,btn('Abrir',()=>go(key),'subtle'));grid.append(card);
  read(key,c).then(rows=>{if(rev===epoch){detail.textContent=key==='caixa'?currency(amountTotals(rows).balance):rows.length}}).catch(()=>{if(rev===epoch)detail.textContent='—'});
 }
}

configureDock();
$('demo').onclick=showDemo;$('access').onclick=showAccess;
render();const connection=connect().then(()=>{if(page==='inicio'&&!demo)render()});openShort(connection);
