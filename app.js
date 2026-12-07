const cfg={apiKey:'AIzaSyC6D4JG31GPEjrCi80STxQxQA2JdqJVJ2Q',authDomain:'slimyshool.firebaseapp.com',projectId:'slimyshool',appId:'1:355208145260:web:5b197803e3518a0ef72b49'};
const U='orizonteUsers',S='orizonteSchools',C='orizonteClasses',E='orizonteEnrollments';
const labels={owner:'Dono / Direção',teacher:'Professor',student:'Aluno / Estudante'};
const menus={owner:['Painel','Dados da escola','Turmas','Professores','Alunos','Atividades','Acompanhamento','Calendário','Comunicados','Documentos','Financeiro','Cursos','Projetos sociais','Blog','Links curtos','Meu perfil'],teacher:['Painel','Minhas turmas','Alunos','Atividades','Entregas','Acompanhamento','Calendário','Comunicados','Documentos','Meu perfil'],student:['Painel','Minha turma','Atividades','Minhas entregas','Calendário','Comunicados','Documentos','Meu perfil']};
const modules={'Calendário':'agenda','Comunicados':'avisos','Documentos':'documentos','Financeiro':'financeiro','Cursos':'cursos','Projetos sociais':'projetos','Blog':'blog','Links curtos':'links'};
let f,a,db,auth,user,profile,school,classes=[],currentClass='',page='Painel',epoch=0,authEpoch=0,selection=null,loading=false;
const $=id=>document.getElementById(id), root=$('view');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,fn,cls)=>{const n=el('button',text,cls);n.type='button';n.onclick=()=>Promise.resolve().then(fn).catch(report);return n};
const status=text=>{$('status').textContent=text};
const error=text=>{throw Object.assign(new Error(text),{friendly:true})};
function report(e){const tip={'permission-denied':'O Firestore recusou a operação. Confira as regras atualizadas e o acesso da conta.','auth/email-already-in-use':'Já existe uma conta com esse e-mail. Entre com ela para continuar.','auth/invalid-credential':'Confira o e-mail e a senha.','auth/operation-not-allowed':'Habilite e-mail e senha no Firebase Authentication.'};status(e.friendly?e.message:tip[e.code]||'A operação falhou. Confira a conexão e a configuração do Firebase.')}
const validId=s=>/^[A-Za-z0-9_-]{1,128}$/.test(s);
const safeURL=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const ref=(...p)=>f.doc(db,...p),col=(...p)=>f.collection(db,...p);
const get=async(...p)=>{const s=await f.getDoc(ref(...p));return s.exists()?{...s.data(),id:s.id}:null};
async function list(path,filters=[]){const result=await f.getDocs(f.query(col(...path),...filters.map(x=>f.where(...x))));return result.docs.map(d=>({...d.data(),id:d.id}))}
const set=(path,value)=>f.setDoc(ref(...path),value);
const enrollKey=(cid,uid)=>cid+'_'+uid;
const classData=()=>classes.find(c=>c.id===currentClass);
const activityPath=(...p)=>[C,currentClass,'activities',...p];
const schoolModule=()=>[S,profile.schoolId,'records'];
function card(title,text){const n=el('article',undefined,'card');n.append(el('h3',title));if(text)n.append(el('p',text));return n}
function grid(rows,draw){if(!rows.length)return el('p','Nenhum registro disponível.','notice');const n=el('div',undefined,'grid');for(const row of rows)n.append(draw(row));return n}
function form(title,spec,label,handler,defaults={}){
 const n=el('form');n.append(el('h2',title));
 for(const [key,name,type='text',opts,required=true] of spec){
  const w=el('label',name),field=el(type==='select'||type==='textarea'?type:'input');field.name=key;field.required=required;
  if(type==='select')for(const option of opts){const [id,text]=Array.isArray(option)?option:[option,option];field.add(new Option(text,id))}
  else if(type!=='textarea'){field.type=type;if(type==='file')field.accept='image/*'}
  if(type==='number'){field.min='0.01';field.step='0.01'}
  if(['text','email','password','url','textarea'].includes(type))field.maxLength=type==='textarea'?6000:type==='url'?2048:128;
  if(type!=='file'&&defaults[key]!==undefined)field.value=defaults[key];w.append(field);n.append(w)
 }
 const send=el('button',label);n.append(send);
 n.onsubmit=async event=>{event.preventDefault();const values=Object.fromEntries([...new FormData(n)].map(([key,val])=>[key,typeof val==='string'&&key!=='password'?val.trim():val]));send.disabled=true;status('');try{await handler(values,n)}catch(e){report(e)}finally{send.disabled=false}};
 return n
}
function copy(id){return btn('Copiar ID',async()=>{try{await navigator.clipboard.writeText(id);status('ID copiado.')}catch{status('Copie o ID: '+id)}},'secondary')}
function fieldId(n,label,id){n.append(el('p',label),el('code',id),document.createTextNode(' '),copy(id))}
async function switchPage(name){if(name!=='Salas de estudo'&&call)await leaveCall();page=name;selection=null;return render()}
function code(n=9){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return [...crypto.getRandomValues(new Uint8Array(n))].map(v=>chars[v%32]).join('')}
function googleButton(mode){
 const control=btn(user?'Escolher outra conta Google':'Continuar com Google',()=>{},'secondary google');
 control.onclick=async()=>{
  if(!a||!auth){status('O Firebase está carregando. Tente de novo em instantes.');return}
  if(loading)return;
  const draft={};
  const formNode=root.querySelector('form');
  if(formNode)for(const key of ['name','schoolName','description','invite']){
   if(formNode.elements[key]?.value.trim())draft[key]=formNode.elements[key].value;
  }
  loading=true;control.disabled=true;status('');
  try{
   const provider=new a.GoogleAuthProvider();
   provider.setCustomParameters({prompt:'select_account'});
   const result=await a.signInWithPopup(auth,provider);
   await loadAccount(result.user);
   if(!profile&&['owner','teacher','student'].includes(mode))access(mode,draft);
   else if(!profile)status('Conta Google selecionada. Escolha seu vínculo com a escola.');
  }catch(e){
   if(e.code==='auth/unauthorized-domain')status('Autorize o domínio deste portal no Firebase Authentication para entrar com Google.');
   else if(e.code==='auth/operation-not-allowed')status('Habilite o provedor Google no Firebase Authentication.');
   else if(e.code==='auth/popup-blocked')status('O navegador bloqueou o seletor. Permita pop-ups para este portal e tente novamente.');
   else if(e.code==='auth/account-exists-with-different-credential')status('Este e-mail já foi cadastrado com outro método. Entre com o método usado na primeira vez.');
   else if(e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request')report(e);
  }finally{loading=false;control.disabled=false}
 };
 return control
}

function access(mode='home',draft={}){
 const options=el('div',undefined,'grid');
 for(const [key,title,description] of [['owner','Criar escola','Cadastre-se como dono e configure seu portal.'],['teacher','Entrar como professor','Use o ID fornecido pela direção.'],['student','Entrar como aluno','Use o ID da sua turma.']]){
  const item=card(title,description);item.append(btn(title,()=>access(key)));options.append(item)
 }
 root.replaceChildren();
 if(mode==='home'){
  const methods=el('div',undefined,'btn-row');
  if(!user)methods.append(googleButton('home'),btn('Já tenho uma conta',()=>access('login'),'secondary'));
  else methods.append(el('span','Conta selecionada: '+(user.email||user.displayName||'Google'),'tag'),googleButton('home'));
  root.append(options,methods);return
 }
 const spec=[];
 if(mode!=='login')spec.push(['name','Seu nome']);
 if(mode==='owner')spec.push(['schoolName','Nome da escola'],['description','Sobre a escola','textarea',null,false]);
 if(mode==='teacher')spec.push(['invite','ID da escola']);
 if(mode==='student')spec.push(['invite','ID da turma']);
 if(!user||mode==='login')spec.push(['email','E-mail','email'],['password','Senha','password']);
 root.append(form(mode==='login'?'Entrar':'Cadastro · '+labels[mode],spec,mode==='login'?'Entrar':'Continuar',async values=>{
  if(!a)error('O Firebase está carregando ou indisponível.');
  if(mode==='login'){await a.signInWithEmailAndPassword(auth,values.email,values.password);return}
  if(!values.name||mode==='owner'&&!values.schoolName)error('Preencha o nome solicitado.');
  const entered=values.invite?.toUpperCase()||'';
  if(mode!=='owner'&&!/^[A-Z2-9]{9}$/.test(entered))error('Confira o ID informado.');
  loading=true;
  try{
   const account=user||auth.currentUser||(await a.createUserWithEmailAndPassword(auth,values.email,values.password)).user;
   const batch=f.writeBatch(db);
   let schoolId=entered,classId='';
   if(mode==='owner'){schoolId=code();batch.set(ref(S,schoolId),{name:values.schoolName,description:values.description,owner:account.uid});batch.set(ref(S,schoolId,'public','info'),{name:values.schoolName,description:values.description})}
   if(mode==='teacher'&&!await get(S,schoolId))error('ID de escola não encontrado.');
   if(mode==='student'){const room=await get(C,entered);if(!room)error('ID de turma não encontrado.');schoolId=room.schoolId;classId=room.id;batch.set(ref(E,enrollKey(classId,account.uid)),{schoolId,classId,uid:account.uid})}
   batch.set(ref(U,account.uid),{name:values.name,schoolId,classId,role:mode,bio:'',photo:'',approved:mode!=='teacher'});
   await batch.commit();await loadAccount(account)
  }finally{loading=false}
 },{name:user?.displayName||'',...draft}));
 const methods=el('div',undefined,'btn-row');
 if(user)methods.append(el('span','Conta selecionada: '+(user.email||user.displayName||'Google'),'tag'));
 methods.append(googleButton(mode),btn('Voltar',()=>access(),'secondary'));
 root.append(methods);
}
async function refreshClasses(){
 if(profile.role==='owner')classes=await list([C],[['schoolId','==',profile.schoolId]]);
 if(profile.role==='teacher'&&profile.approved)classes=await list([C],[['schoolId','==',profile.schoolId],['teacherIds','array-contains',user.uid]]);
 if(profile.role==='student'){
  const links=await list([E],[['uid','==',user.uid]]);
  classes=(await Promise.all(links.map(link=>get(C,link.classId)))).filter(Boolean);
 }
 classes.sort((x,y)=>x.name.localeCompare(y.name,'pt-BR'));
 if(!classData())currentClass=classes[0]?.id||'';
}
async function loadAccount(account){
 const stamp=++authEpoch;user=account;profile=null;school=null;classes=[];currentClass='';page='Painel';selection=null;
 if(account){const found=await get(U,account.uid);if(stamp!==authEpoch)return;if(found){profile=found;school=await get(S,found.schoolId);if(stamp!==authEpoch)return;await refreshClasses();if(stamp!==authEpoch)return}}
 await render()
}
function classPicker(container){
 if(!classes.length){container.append(el('p','Nenhuma turma vinculada.','notice'));return false}
 const wrap=el('label','Turma em uso'), select=el('select');
 for(const room of classes)select.add(new Option(room.name,room.id));select.value=currentClass;
 select.onchange=()=>{currentClass=select.value;selection=null;render()};wrap.append(select);container.append(wrap);return true
}
function showClass(room){
 const n=card(room.name,room.description);if(profile.role!=='student')fieldId(n,'ID da turma',room.id);
 if(profile.role!=='student')n.append(btn('Abrir atividades',()=>{currentClass=room.id;return switchPage('Atividades')},'secondary'));
 return n
}
async function classPage(container,alive){
 if(profile.role==='owner')container.append(form('Criar turma',[['name','Nome da turma'],['description','Descrição','textarea',null,false]],'Gerar ID da turma',async v=>{if(!v.name)error('Informe o nome da turma.');const id=code();await set([C,id],{schoolId:profile.schoolId,name:v.name,description:v.description,teacherIds:[]});await refreshClasses();currentClass=id;await render();status('Turma criada. ID: '+id)}));
 const rooms=grid(classes,showClass);container.append(rooms);
 if(profile.role!=='owner'||!classPicker(container))return;
 const room=classData();const teachers=await list([U],[['schoolId','==',profile.schoolId],['role','==','teacher']]);if(!alive())return;
 const available=teachers.filter(x=>!room.teacherIds.includes(x.id));
 if(available.length)container.append(form('Vincular professor à turma',[['uid','Professor','select',available.map(x=>[x.id,x.name])]],'Vincular',async v=>{const batch=f.writeBatch(db);batch.update(ref(C,room.id),{teacherIds:f.arrayUnion(v.uid)});batch.update(ref(U,v.uid),{approved:true});await batch.commit();await refreshClasses();await render()}));
 const assigned=teachers.filter(x=>room.teacherIds.includes(x.id));
 container.append(grid(assigned,person=>{const n=card(person.name,'Professor da turma');n.append(btn('Remover vínculo',async()=>{if(!confirm('Remover este vínculo da turma?'))return;await f.updateDoc(ref(C,room.id),{teacherIds:f.arrayRemove(person.id)});await refreshClasses();await render()},'secondary'));return n}));
}
function personCard(p){const n=card(p.name,p.bio||'');if(/^data:image\/jpeg;base64,/.test(p.photo||'')){const img=el('img',undefined,'profile-photo');img.alt='Foto de '+p.name;img.src=p.photo;n.prepend(img)}return n}
async function roster(cid){
 const links=await list([E],[['classId','==',cid]]);
 return (await Promise.all(links.map(link=>get(U,link.uid)))).filter(Boolean)
}
async function people(container,alive){
 if(page==='Professores'){const n=card('Convide professores','Compartilhe este código para o cadastro de professores. Depois vincule cada professor a uma ou mais turmas.');fieldId(n,'ID da escola',school.id);container.append(n);const teachers=await list([U],[['schoolId','==',profile.schoolId],['role','==','teacher']]);if(alive())container.append(grid(teachers,personCard));return}
 if(!classPicker(container))return;
 const cid=currentClass;
 const learners=await roster(cid);if(!alive())return;
 container.append(grid(learners,personCard));
 container.append(form('Adicionar aluno já cadastrado',[['uid','ID do perfil do aluno']],'Adicionar à turma',async v=>{
  if(!validId(v.uid))error('Informe o ID de perfil do aluno.');
  const learner=await get(U,v.uid);if(learner?.role!=='student'||learner.schoolId!==profile.schoolId)error('Aluno da escola não encontrado.');
  await set([E,enrollKey(cid,v.uid)],{uid:v.uid,classId:cid,schoolId:profile.schoolId});await render();status('Aluno vinculado à turma.')
 }));
}
function activityForm(){
 return form('Criar atividade',[['title','Título'],['body','Enunciado','textarea'],['type','Tipo','select',[['choice','Múltipla escolha'],['essay','Redação']]],['date','Prazo','date'],...['A','B','C','D'].map(k=>['opt'+k,'Alternativa '+k,'text',null,false])],'Enviar à turma',async v=>{
  if(v.type==='choice'&&['A','B','C','D'].some(k=>!v['opt'+k]))error('Preencha as quatro alternativas.');
  if(v.type==='essay')for(const k of ['A','B','C','D'])v['opt'+k]='';
  await f.addDoc(col(...activityPath()),{...v,author:user.uid});await render();status('Atividade enviada à turma.')
 })
}
async function openActivity(container,id,alive){
 const task=await get(...activityPath(id));if(!alive()||!task)return;
 container.append(card(task.title,task.body+'\nPrazo: '+task.date.split('-').reverse().join('/')));
 if(profile.role!=='student'){
  const [learners,answers]=await Promise.all([roster(currentClass),list(activityPath(id,'responses'))]);if(!alive())return;
  const map=new Map(answers.map(x=>[x.id,x]));
  container.append(grid(learners,p=>{
   const n=personCard(p), response=map.get(p.id);
   n.append(el('span',response?.submittedAt?'Entregou':response?'Abriu':'Ainda não abriu','tag'));
   if(response?.submittedAt)n.append(el('p','Resposta: '+(task.type==='choice'?response.answer+' · '+task['opt'+response.answer]:response.answer)));
   return n
  }));return
 }
 const target=ref(...activityPath(id,'responses',user.uid));
 const existing=await f.runTransaction(db,async tx=>{
  const snap=await tx.get(target);if(snap.exists())return snap.data();
  tx.set(target,{openedAt:f.serverTimestamp(),submittedAt:null,answer:''});return null;
 });
 if(!alive())return;
 if(existing?.submittedAt){container.append(card('Entrega registrada',task.type==='choice'?existing.answer+' · '+task['opt'+existing.answer]:existing.answer));return}
 const spec=task.type==='choice'?[['answer','Resposta','select',['A','B','C','D'].map(k=>[k,k+' · '+task['opt'+k]])]]:[['answer','Sua redação','textarea']];
 container.append(form('Responder',spec,'Entregar ao professor',async v=>{
  if(!v.answer)error('Escreva sua resposta.');
  await f.updateDoc(target,{answer:v.answer,submittedAt:f.serverTimestamp()});await render();status('Atividade entregue.')
 }))
}
async function tasks(container,alive){
 if(!classPicker(container))return;
 if(selection?.activity){container.append(btn('Voltar às atividades',()=>{selection=null;return render()},'secondary'));await openActivity(container,selection.activity,alive);return}
 if(page==='Atividades'&&profile.role!=='student')container.append(activityForm());
 const rows=await list(activityPath());if(!alive())return;
 let completed=new Map();
 if(profile.role==='student')completed=new Map(await Promise.all(rows.map(async row=>[row.id,await get(...activityPath(row.id,'responses',user.uid))])));
 if(!alive())return;
 const selected=page==='Minhas entregas'?rows.filter(row=>completed.get(row.id)?.submittedAt):rows;
 container.append(grid(selected.sort((x,y)=>x.date.localeCompare(y.date)),row=>{
  const answer=completed.get(row.id);
  const n=card(row.title,(row.type==='choice'?'Múltipla escolha':'Redação')+' · '+row.date.split('-').reverse().join('/'));
  if(profile.role==='student')n.append(el('p',answer?.submittedAt?'Entregue':answer?'Aberta':'Nova'));
  n.append(btn(profile.role==='student'?'Abrir atividade':'Ver atividade e entregas',()=>{selection={activity:row.id};return render()},'secondary'));return n
 }))
}
async function records(container,alive){
 const kind=modules[page], activePage=page;
 const urlNeeded=kind==='documentos'||kind==='links';
 if(profile.role==='owner'){
  const fields=[['title',kind==='links'?'Código do link':'Título']];
  if(!urlNeeded||kind==='documentos')fields.push(['body','Descrição ou conteúdo','textarea']);
  if(urlNeeded)fields.push(['url','Endereço HTTPS','url']);
  if(kind==='agenda'||kind==='financeiro')fields.push(['date','Data','date']);
  if(kind==='financeiro')fields.push(['amount','Valor em reais','number'],['state','Tipo','select',['Receita','Despesa','Doação']]);
  container.append(form('Adicionar · '+activePage,fields,'Salvar',async values=>{
   const url=values.url?safeURL(values.url):'';if(values.url&&!url)error('Use um endereço HTTPS válido.');
   if(kind==='links'&&!/^[a-z0-9-]{3,48}$/.test(values.title))error('Use 3 a 48 letras minúsculas, números ou hífens no código.');
   const amount=values.amount?Math.round(Number(values.amount)*100):0;
   if(kind==='financeiro'&&(!Number.isSafeInteger(amount)||amount<=0||amount>100000000))error('Informe um valor de R$ 0,01 a R$ 1.000.000,00.');
   const record={kind,title:values.title,body:values.body||'',url,date:values.date||'',amount,state:values.state||''};
   if(kind==='links')await f.runTransaction(db,async tx=>{const p=ref(S,profile.schoolId,'short',values.title);if((await tx.get(p)).exists())error('Esse código já existe.');tx.set(p,{url})});
   else await f.addDoc(col(...schoolModule()),record);
   await render();status('Registro salvo.')
  }))
 }
 const rows=await list(kind==='links'?[S,profile.schoolId,'short']:schoolModule(),kind==='links'?[]:[['kind','==',kind]]);if(!alive())return;
 if(kind==='financeiro'){const total=rows.reduce((n,r)=>n+(r.state==='Despesa'?-r.amount:r.amount),0);container.append(card('Saldo da escola',(total/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})))}
 container.append(grid(rows,row=>{
  const n=card(row.title||row.id,kind==='financeiro'?row.state+' · '+(row.amount/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' · '+row.date:[row.body,row.date].filter(Boolean).join('\n'));
  if(row.url&&safeURL(row.url)){const link=el('a',kind==='links'?'Abrir link curto':'Abrir documento');if(kind==='links'){const href=new URL(decodeURIComponent(location.pathname).includes('/Portal principal/')?'../Encurtador/index.html':'encurtador.html',location.href);href.search='';href.searchParams.set('school',school.id);href.searchParams.set('l',row.id);link.href=href.href;n.append(btn('Copiar endereço',async()=>{try{await navigator.clipboard.writeText(href.href);status('Link copiado.')}catch{status(href.href)}},'secondary'))}else link.href=safeURL(row.url);n.append(link)}
  if(profile.role==='owner')n.append(document.createTextNode(' '),btn('Remover',async()=>{if(!confirm('Remover este registro?'))return;await f.deleteDoc(kind==='links'?ref(S,profile.schoolId,'short',row.id):ref(...schoolModule(),row.id));await render()},'secondary'));
  return n
 }))
}
async function makePhoto(file){
 if(!file?.size)return profile.photo;
 if(!file.type.startsWith('image/')||file.size>10000000)error('Escolha uma imagem de até 10 MB.');
 const source=await createImageBitmap(file);
 const canvas=el('canvas');canvas.width=192;canvas.height=192;
 const side=Math.min(source.width,source.height),ctx=canvas.getContext('2d');
 ctx.drawImage(source,(source.width-side)/2,(source.height-side)/2,side,side,0,0,192,192);source.close();
 return canvas.toDataURL('image/jpeg',.76)
}
function profilePage(container){
 const n=personCard(profile);fieldId(n,'ID do perfil',user.uid);container.append(n);
 container.append(form('Editar perfil',[['name','Nome'],['bio','Biografia','textarea',null,false],['photo','Foto de perfil','file',null,false]],'Salvar perfil',async v=>{
  if(v.bio.length>1000)error('A biografia pode ter até 1.000 caracteres.');
  const data={name:v.name,bio:v.bio,photo:await makePhoto(v.photo)};await f.updateDoc(ref(U,user.uid),data);profile={...profile,...data};await render();status('Perfil atualizado.')
 },profile));
 if(profile.photo)container.append(btn('Remover foto',async()=>{await f.updateDoc(ref(U,user.uid),{photo:''});profile.photo='';return render()},'secondary'))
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

const moduleIcons={'Painel':'inicio','Dados da escola':'familia','Turmas':'turmas','Minhas turmas':'turmas','Minha turma':'turmas','Professores':'perfis','Alunos':'inscricoes','Atividades':'atividades','Entregas':'entregas','Minhas entregas':'entregas','Acompanhamento':'notas','Salas de estudo':'video','Calendário':'agenda','Comunicados':'avisos','Documentos':'documentos','Financeiro':'financeiro','Cursos':'cursos','Projetos sociais':'projetos','Blog':'blog','Links curtos':'links','Meu perfil':'perfil'};
Object.assign(iconPaths,{video:'M3 6h13v12H3z M16 10l5-3v10l-5-3z',perfil:'M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8z M4 21v-1a8 8 0 0 1 16 0v1',chevron:'M6 9l6 6 6-6'});
function moduleIcon(name){
 const span=el('span',undefined,'nav-icon');span.setAttribute('aria-hidden','true');
 const draw=iconPaths[moduleIcons[name]||name];
 if(!draw||typeof Path2D==='undefined')return span;
 const canvas=el('canvas');canvas.width=48;canvas.height=48;
 const context=canvas.getContext('2d');if(!context)return span;
 context.scale(2,2);context.strokeStyle='#2957ad';context.lineWidth=1.7;context.lineCap='round';context.lineJoin='round';
 context.stroke(new Path2D(draw));span.append(canvas);return span
}
const sections=[
 ['Escola',['Painel','Dados da escola','Turmas','Minhas turmas','Minha turma','Professores','Alunos']],
 ['Aprendizagem',['Atividades','Entregas','Minhas entregas','Acompanhamento','Salas de estudo','Calendário']],
 ['Comunicação',['Comunicados','Documentos','Blog','Links curtos']],
 ['Gestão e comunidade',['Financeiro','Cursos','Projetos sociais','Meu perfil']]
];
const openGroup=new Map([['Escola',true],['Aprendizagem',true]]);
const quickItems={
 owner:[['Turmas','Crie turmas e vincule professores'],['Professores','Gerencie os vínculos da equipe'],['Atividades','Consulte as tarefas por turma'],['Acompanhamento','Veja quem abriu e entregou'],['Salas de estudo','Abra chamadas da turma'],['Financeiro','Consulte receitas e despesas']],
 teacher:[['Minhas turmas','Alterne entre suas turmas'],['Atividades','Crie e envie tarefas'],['Entregas','Veja as respostas dos alunos'],['Salas de estudo','Abra uma chamada da turma'],['Alunos','Consulte a lista da turma'],['Calendário','Confira os próximos eventos']],
 student:[['Minha turma','Consulte suas turmas'],['Atividades','Veja e responda às tarefas'],['Minhas entregas','Confira o que você já enviou'],['Salas de estudo','Entre em uma chamada da turma'],['Calendário','Confira os próximos eventos'],['Meu perfil','Edite sua foto e biografia']]
};
function buildDock(){
 const nav=$('nav'),compact=$('layout').classList.contains('compact');
 nav.replaceChildren();
 for(const [group,keys] of sections){
  const allowed=keys.filter(key=>menus[profile.role].includes(key));if(!allowed.length)continue;
  const details=el('details',undefined,'nav-group');
  details.open=compact||allowed.includes(page)||Boolean(openGroup.get(group));
  const summary=el('summary',group);summary.append(moduleIcon('chevron'));
  details.append(summary);
  details.ontoggle=()=>{if(!compact&&details.isConnected)openGroup.set(group,details.open)};
  for(const key of allowed){
   const item=btn('',()=>switchPage(key),'nav');item.title=key;item.setAttribute('aria-label',key);
   if(page===key)item.setAttribute('aria-current','page');
   item.append(moduleIcon(key),el('span',key,'nav-label'));details.append(item);
  }
  nav.append(details);
 }
}
function overview(container){
 const welcome=el('article',undefined,'card overview-details'),greeting=el('div');
 const pending=profile.role==='teacher'&&!profile.approved;
 greeting.append(el('h2','Olá, '+profile.name),el('p',pending?'Aguardando o vínculo a uma turma.':classes.length+(classes.length===1?' turma vinculada':' turmas vinculadas')));
 if(pending)greeting.append(btn('Atualizar vínculo',()=>loadAccount(user),'secondary'));
 welcome.append(greeting);
 if(profile.role==='owner'){
  const invite=el('div',undefined,'school-invite');
  const link=el('a','Ver site da escola');
  const pub=new URL(decodeURIComponent(location.pathname).includes('/Portal principal/')?'../Site público/index.html':'publico.html',location.href);
  pub.searchParams.set('school',school.id);link.href=pub.href;
  invite.append(el('small','ID para professores'),el('code',school.id),copy(school.id),link);
  welcome.append(invite);
 }
 container.append(welcome);
 const shortcuts=el('section',undefined,'quick-section'),links=el('div',undefined,'quick-grid');
 shortcuts.append(el('h2','Acesso rápido'),links);
 const items=pending?[['Meu perfil','Edite sua foto e biografia']]:quickItems[profile.role];
 for(const [name,description] of items){
  const button=btn('',()=>switchPage(name),'quick-link');
  const text=el('span');text.append(el('strong',name),el('small',description));
  button.append(moduleIcon(name),text);links.append(button);
 }
 container.append(shortcuts);
}
function updateCollapse(){
 const control=$('collapse'),reduced=$('layout').classList.contains('compact');
 const title=reduced?'Expandir dock':'Recolher dock';
 control.setAttribute('aria-expanded',String(!reduced));
 control.setAttribute('aria-label',title);control.title=title;
 control.replaceChildren(moduleIcon(reduced?'expand':'collapse'));
}


async function render(){
 const stamp=++epoch;const alive=()=>stamp===epoch;
 root.replaceChildren();status('');
 $('brand').textContent=school?.name||'Portal escolar';document.title=school?.name||'Portal escolar';
 $('account').replaceChildren();
 if(user)$('account').append(btn('Sair',async()=>{await leaveCall();return a.signOut(auth)},'secondary'));
 $('layout').classList.toggle('guest',!profile);$('dock').hidden=!profile;
 $('heading').textContent=profile?(page==='Painel'?school?.name||'Painel':page):'Crie sua escola';
 $('subtitle').textContent=profile?(page==='Painel'?labels[profile.role]+' · '+profile.name:''):'Entre com sua conta ou escolha como quer se cadastrar.';
 if(!profile){access();return}if(profile.role==='teacher'&&!profile.approved&&page!=='Painel'&&page!=='Meu perfil'){page='Painel';return render()}
 $('dockName').textContent=school?.name||'Portal escolar';$('dockScope').textContent=labels[profile.role];updateCollapse();buildDock();
 const container=el('div');root.append(container);
 try{
  if(page==='Painel'){overview(container);return}
  if(page==='Dados da escola'){
   const n=card(school.name,school.description);fieldId(n,'ID da escola para professores',school.id);container.append(n);
   container.append(form('Editar dados da escola',[['name','Nome da escola'],['description','Sobre a escola','textarea',null,false]],'Salvar',async v=>{const batch=f.writeBatch(db);batch.update(ref(S,school.id),v);batch.set(ref(S,school.id,'public','info'),v);await batch.commit();school={...school,...v};await render();status('Dados atualizados.')},school));return
  }
  if(page==='Meu perfil'){profilePage(container);return}
  if(['Turmas','Minha turma','Minhas turmas'].includes(page)){await classPage(container,alive);return}
  if(['Alunos','Professores'].includes(page)){await people(container,alive);return}
  if(['Atividades','Entregas','Minhas entregas','Acompanhamento'].includes(page)){await tasks(container,alive);return}
  if(page==='Salas de estudo'){await rooms(container,alive);return}
  if(modules[page])await records(container,alive)
 }catch(e){if(alive())report(e)}
}
$('collapse').onclick=()=>{$('layout').classList.toggle('compact');updateCollapse();buildDock()};
for(const role of Object.keys(menus))menus[role].splice(menus[role].indexOf('Calendário'),0,'Salas de estudo');
const args=new URLSearchParams(location.search);
render();
async function start(){
 try{
  const cdn='https://www.gstatic.com/firebasejs/11.9.1/';
  const [core,authSDK,storeSDK]=await Promise.all([import(cdn+'firebase-app.js'),import(cdn+'firebase-auth.js'),import(cdn+'firebase-firestore.js')]);a=authSDK;f=storeSDK;
  const client=core.initializeApp(cfg);auth=a.getAuth(client);db=f.getFirestore(client);
  if(args.has('l')){
   const sid=args.get('school'),key=args.get('l');
   if((sid&&!/^[A-Z2-9]{9}$/.test(sid))||!/^[a-z0-9-]{3,48}$/.test(key||''))error('Link inválido.');
   const record=sid?await get(S,sid,'short',key):await get('escolaOrizonteLinks',key), target=safeURL(record?.url||record?.body);
   if(!target)error('Link indisponível.');location.replace(target);return
  }
  await a.setPersistence(auth,a.browserSessionPersistence);
  a.onAuthStateChanged(auth,account=>{if(!loading)loadAccount(account).catch(report)})
 }catch(e){report(e)}
}
start();
let call=null;
const roomPath=(cid,id,...tail)=>[C,cid,'rooms',id,...tail];
async function rooms(container,alive){
 if(call){container.append(call.panel);return}
 if(!classPicker(container))return;
 const cid=currentClass;
 if(profile.role!=='student')container.append(form('Criar sala de estudo',[['title','Nome da sala'],['password','Senha opcional','password',null,false]],'Criar sala',async v=>{
  if(v.password&&v.password.length<4)error('A senha deve ter no mínimo quatro caracteres.');
  const room=f.doc(col(C,cid,'rooms')),batch=f.writeBatch(db);
  batch.set(room,{title:v.title,creator:user.uid,locked:!!v.password,open:true});
  if(v.password)batch.set(ref(...roomPath(cid,room.id,'private','gate')),{password:v.password});
  await batch.commit();await render();status('Sala disponível para a turma.')
 }));
 const matches=await list([C,cid,'rooms'],[['open','==',true]]);if(!alive())return;
 container.append(grid(matches,room=>{
  const n=card(room.title,room.locked?'Com senha':'Acesso aos membros da turma');
  n.append(btn('Entrar na chamada',async()=>{
   if(room.locked&&room.creator!==user.uid){container.prepend(form('Entrar · '+room.title,[['password','Senha da sala','password']],'Entrar',v=>joinCall(cid,room,v.password)));return}
   await joinCall(cid,room,'')
  }));
  if(profile.role!=='student')n.append(document.createTextNode(' '),btn('Encerrar sala',async()=>{if(!confirm('Encerrar esta sala para a turma?'))return;await f.updateDoc(ref(...roomPath(cid,room.id)),{open:false});return render()},'secondary'));
  return n
 }))
}
async function joinCall(cid,room,password){
 if(call)return;
 if(!navigator.mediaDevices||!window.RTCPeerConnection)error('Abra o portal em HTTPS ou localhost em um navegador que permita câmera e chamadas.');
 const ownId=user.uid,name=profile.name;
 const mp=(...tail)=>roomPath(cid,room.id,...tail);
 const admission=await get(...mp('admissions',ownId));
 if(!admission)try{await set(mp('admissions',ownId),{password})}catch(e){if(e.code==='permission-denied'&&room.locked)error('Confira a senha da sala.');throw e}
 const panel=card(room.title,'A câmera inicia desligada. Ligue o microfone e a câmera quando quiser.');
 const info=el('p','Conectando…','status'),controls=el('div',undefined,'btn-row'),videos=el('div',undefined,'grid');
 panel.append(controls,info,videos);
 const session={panel,tracks:{audio:null,video:null},peers:new Map(),tiles:new Map(),unsub:[],face:'user',cid,roomId:room.id,ownId,sink:'default',video:false};
 call=session;
 const publish=()=>set(mp('peers',ownId),{video:session.video,seen:f.serverTimestamp()});
 async function send(other,data){if(call!==session)return;await f.addDoc(col(...mp('inboxes',other,'signals')),{from:ownId,...data})}
 function tile(person,stream,video){
  let node=session.tiles.get(person.id);
  if(!node){
   const wrapper=card(person.name),avatar=personCard(person),camera=el('video'),audio=el('audio');
   camera.autoplay=true;camera.muted=true;camera.playsInline=true;camera.style.cssText='width:100%;border-radius:12px;background:#162d59';
   audio.autoplay=true;if(person.id===ownId)audio.muted=true;else if(session.sink!=='default'&&audio.setSinkId)audio.setSinkId(session.sink).catch(()=>{});
   wrapper.append(avatar,camera,audio);videos.append(wrapper);node={wrapper,avatar,camera,audio,name:person.name,photo:person.photo};session.tiles.set(person.id,node)
  }
  if(node.name!==person.name||node.photo!==person.photo){const avatar=personCard(person);node.avatar.replaceWith(avatar);node.avatar=avatar;node.name=person.name;node.photo=person.photo;node.wrapper.querySelector('h3').textContent=person.name}
  if(node.camera.srcObject!==stream){node.camera.srcObject=stream;node.audio.srcObject=stream}
  node.avatar.hidden=video&&stream.getVideoTracks().length>0;node.camera.hidden=!node.avatar.hidden;
  node.audio.play().catch(()=>{});
 }
 const localPerson={id:ownId,name:name+' (você)',bio:'',photo:profile.photo};
 const local=new MediaStream();
 tile(localPerson,local,false);
 async function peer(other,initiate){
  if(session.peers.has(other))return session.peers.get(other);
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  const entry={pc,stream:new MediaStream(),pending:[],senders:{},video:false,person:{id:other,name:'Participante',photo:''}};
  session.peers.set(other,entry);
  if(initiate)for(const kind of ['audio','video']){
   const tx=pc.addTransceiver(kind,{direction:'sendrecv'});
   entry.senders[kind]=tx.sender;if(session.tracks[kind])await tx.sender.replaceTrack(session.tracks[kind])
  }
  pc.ontrack=e=>{entry.stream.addTrack(e.track);tile(entry.person,entry.stream,entry.video)};
  pc.onicecandidate=e=>{if(e.candidate)send(other,{type:'ice',data:JSON.stringify(e.candidate.toJSON())}).catch(report)};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')info.textContent='Uma conexão falhou. Tente sair e entrar novamente.'};
  if(initiate){await pc.setLocalDescription(await pc.createOffer());await send(other,{type:'offer',data:JSON.stringify(pc.localDescription)})}
  return entry
 }
 async function incoming(snapshot){
  for(const change of snapshot.docChanges()){
   if(change.type!=='added'||call!==session)continue;
   const signal=change.doc.data();
   try{
    const entry=await peer(signal.from,false), pc=entry.pc,data=JSON.parse(signal.data);
    if(signal.type==='ice'){if(pc.remoteDescription)await pc.addIceCandidate(data);else entry.pending.push(data)}
    else{
     await pc.setRemoteDescription(data);for(const value of entry.pending.splice(0))await pc.addIceCandidate(value);
     if(signal.type==='offer'){for(const tx of pc.getTransceivers()){const kind=tx.receiver.track.kind;tx.direction='sendrecv';entry.senders[kind]=tx.sender;if(session.tracks[kind])await tx.sender.replaceTrack(session.tracks[kind])}await pc.setLocalDescription(await pc.createAnswer());await send(signal.from,{type:'answer',data:JSON.stringify(pc.localDescription)})}
    }
   }catch(e){info.textContent='A conexão de um participante não pôde ser concluída.'}
   finally{await f.deleteDoc(change.doc.ref).catch(()=>{})}
  }
 }
 async function presence(snapshot){
  if(call!==session)return;
  const active=new Map(snapshot.docs.filter(d=>d.id!==ownId&&Date.now()-(d.data().seen?.toMillis()||0)<50000).map(d=>[d.id,d.data()]));
  for(const [id,p] of active){
   try{
    const entry=await peer(id,ownId.localeCompare(id)<0);
    if(!entry.named){entry.person={...entry.person,...await get(U,id),bio:''};entry.named=true}
    if(call!==session)return;entry.video=p.video;tile(entry.person,entry.stream,entry.video)
   }catch{info.textContent='Não foi possível conectar um participante.';return}
  }
  for(const [id,entry] of session.peers)if(!active.has(id)){entry.pc.close();session.peers.delete(id);session.tiles.get(id)?.wrapper.remove();session.tiles.delete(id)}
  info.textContent=active.size?active.size+' participante(s) na chamada.':'Aguardando outros participantes.'
 }
 async function media(kind,on){
  const previous=session.tracks[kind];
  if(!on){if(previous){previous.stop();local.removeTrack(previous)}session.tracks[kind]=null}
  else{
   const stream=await navigator.mediaDevices.getUserMedia(kind==='video'?{video:{facingMode:{ideal:session.face}},audio:false}:{audio:{echoCancellation:true},video:false});
   const track=stream.getTracks()[0];if(!track)error('Dispositivo indisponível.');
   if(call!==session){track.stop();return}
   if(previous){previous.stop();local.removeTrack(previous)}session.tracks[kind]=track;local.addTrack(track)
  }
  await Promise.all([...session.peers.values()].map(entry=>entry.senders[kind]?.replaceTrack(session.tracks[kind])));
  session.video=!!session.tracks.video;tile(localPerson,local,session.video);await publish()
 }
 const mic=btn('Ligar microfone',async()=>{await media('audio',!session.tracks.audio);mic.textContent=session.tracks.audio?'Mutar microfone':'Ligar microfone'});
 const camera=btn('Ligar câmera',async()=>{await media('video',!session.tracks.video);camera.textContent=session.video?'Desligar câmera':'Ligar câmera'});
 const flip=btn('Trocar câmera',async()=>{session.face=session.face==='user'?'environment':'user';if(session.tracks.video){await media('video',false);camera.textContent='Ligar câmera';await media('video',true);camera.textContent='Desligar câmera'}info.textContent=session.face==='user'?'Câmera frontal selecionada.':'Câmera traseira selecionada.'},'secondary');
 const speaker=btn('Selecionar viva-voz',async()=>{
  if(!navigator.mediaDevices.selectAudioOutput)error('Escolha o viva-voz no seletor de áudio do seu dispositivo.');
  const output=await navigator.mediaDevices.selectAudioOutput();session.sink=output.deviceId;
  for(const node of session.tiles.values())if(node.audio.setSinkId)await node.audio.setSinkId(session.sink);
  info.textContent='Saída de áudio selecionada.'
 },'secondary');
 controls.append(mic,camera,flip,speaker,btn('Sair da chamada',async()=>{await leaveCall();return render()},'secondary'));
 try{
  await publish();
  let signals=Promise.resolve();session.unsub.push(f.onSnapshot(col(...mp('inboxes',ownId,'signals')),snap=>{signals=signals.then(()=>incoming(snap)).catch(report)},report));
  session.unsub.push(f.onSnapshot(col(...mp('peers')),presence,report));
  session.unsub.push(f.onSnapshot(ref(...mp()),snap=>{if(snap.data()?.open===false&&call===session)leaveCall().then(render)},report));
  session.timer=setInterval(()=>publish().catch(()=>{}),15000);
  await render();
 }catch(e){await leaveCall();throw e}
}
async function leaveCall(){
 if(!call)return;const session=call;call=null;clearInterval(session.timer);
 for(const unsubscribe of session.unsub)unsubscribe();
 for(const track of Object.values(session.tracks))track?.stop();
 for(const peer of session.peers.values())peer.pc.close();
 await f.deleteDoc(ref(...roomPath(session.cid,session.roomId,'peers',session.ownId))).catch(()=>{})
}
window.addEventListener('pagehide',()=>{if(call)leaveCall()});
