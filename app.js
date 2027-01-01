// English Academy. Ekranlar `V`, tıklamalar `A` içinde; HTML'deki data-a="ad" A.ad'ı çağırır.
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const today=()=>new Date().toLocaleDateString('sv');
const DAY=864e5;

// ─── Veri. Anahtar adları ve biçimleri eski sürümle aynı, kayıtlar olduğu gibi açılır.
const ALEX0={turns:0,corrections:0,totalScore:0,xp:0,level:1},KEYS0={groq:'',el:'',voice:''};
const S={vocab:[],alex:{...ALEX0},reading:{count:0,wordsSaved:0},keys:{...KEYS0},profile:null,words:[],annot:{},chat:[]};
function load(){
  S.vocab=read('ea_v',[]);S.alex={...S.alex,...read('ea_a',{})};S.reading={...S.reading,...read('ea_r',{})};
  S.keys={...S.keys,...read('ea_k',{})};S.profile=read('ea_lp',null);S.words=read('ea_df',[]);S.annot=read('ea_annot',{});S.chat=read('ea_chat',[]);
}
function store(){
  write('ea_v',S.vocab);write('ea_a',S.alex);write('ea_r',S.reading);write('ea_k',S.keys);write('ea_lp',S.profile);
  write('ea_df',S.words);write('ea_annot',S.annot);write('ea_chat',S.chat);
}
function save(){store();markDirty();}
// Eski "My Words" listesi tek deftere taşınır; eski liste silinmez, yalnızca işaretlenir.
function joinLists(){
  let n=0;
  for(const v of S.vocab){
    if(v.moved||!v.word)continue;
    v.moved=true;n++;
    if(!findWord(v.word))S.words.push(newWord(v.word,v.tr||v.def,{def:v.tr?v.def:'',ex:v.ex}));
  }
  return n;
}
const findWord=w=>S.words.find(x=>x.word.toLowerCase()===w.trim().toLowerCase());
const newWord=(word,meaning,more={})=>({id:Date.now()+Math.random(),word:word.trim(),meaning:(meaning||'').trim(),ef:2.5,interval:1,repetitions:0,due:Date.now(),lastReview:null,...more});
function addWord(word,meaning,more){
  if(!word.trim()||!meaning?.trim())return toast('Kelimeyi ve anlamını yaz'),false;
  if(findWord(word))return toast('Bu kelime defterinde var'),false;
  S.words.push(newWord(word,meaning,more));save();toast(`${word.trim()} deftere eklendi`);return true;
}
const due=()=>S.words.filter(w=>w.due<=Date.now());
function schedule(w,q){
  if(q<3){w.interval=1;w.repetitions=0;}
  else{
    w.interval=w.repetitions===0?1:w.repetitions===1?3:Math.round(w.interval*w.ef);
    w.repetitions++;w.ef=Math.max(1.3,w.ef+.1-(5-q)*(.08+(5-q)*.02));
  }
  w.due=Date.now()+w.interval*DAY;w.lastReview=Date.now();
}
// Günlük ders: w kelime, a Alex mesajı, r okuma, l dinleme
function dayLog(){const d=S.reading.day;return d?.d===today()?d:{d:today(),w:0,a:0,r:0,l:0};}
function bump(k){
  const d=dayLog();
  if(S.reading.day?.d!==d.d){
    const y=new Date(Date.now()-DAY).toLocaleDateString('sv');
    S.reading.streak=S.reading.day?.d===y?(S.reading.streak||1)+1:1;
  }
  d[k]++;S.reading.day=d;save();
}

// ─── Yapay zekâ. Ayarlardaki tek kutuya hangi anahtar girilirse o servis kullanılır; servis anahtarın başından anlaşılır.
// Bir model kapatılırsa yalnızca `model` satırı değişir.
const openaiLike=(name,url,model,more)=>({name,
  req:(key,sys,msgs,stream)=>[url,{Authorization:'Bearer '+key},{model,messages:[{role:'system',content:sys},...msgs],stream,max_completion_tokens:2048,reasoning_effort:'low',...more}],
  text:d=>(d.choices?.[0]?.delta||d.choices?.[0]?.message)?.content});
const AIS=[
  [/^gsk_/,openaiLike('Groq','https://api.groq.com/openai/v1/chat/completions','openai/gpt-oss-120b',{include_reasoning:false})],
  [/^sk-ant-/,{name:'Claude',
    req:(key,sys,msgs,stream)=>['https://api.anthropic.com/v1/messages',{'x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      {model:'claude-haiku-5-5',max_tokens:4096,system:sys,messages:msgs,stream,output_config:{effort:'low'}}],
    text:d=>{if((d.stop_reason||d.delta?.stop_reason)==='refusal')throw new Error('Claude bu mesaja cevap vermedi, başka türlü yaz');return d.delta?.text||d.content?.filter(x=>x.type==='text').map(x=>x.text).join('');}}],
  [/^(AIza|AQ\.)/,{name:'Gemini',
    req:(key,sys,msgs,stream)=>['https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:'+(stream?'streamGenerateContent?alt=sse':'generateContent'),{'x-goog-api-key':key},
      {systemInstruction:{parts:[{text:sys}]},contents:msgs.map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:4096,thinkingConfig:{thinkingLevel:'low'}}}],
    text:d=>d.candidates?.[0]?.content?.parts?.filter(x=>!x.thought).map(x=>x.text||'').join('')}],
  [/^sk-/,openaiLike('ChatGPT','https://api.openai.com/v1/chat/completions','gpt-5.4-mini')]
];
const aiKey=()=>S.keys.ai??S.keys.groq??'',aiOf=key=>AIS.find(([re])=>re.test(key))?.[1],aiReady=()=>!!aiKey();
async function ai(msgs,sys,onText){
  const key=aiKey(),api=aiOf(key);
  if(!key)throw new Error('Önce ayarlardan yapay zekâ anahtarını gir');
  if(!api)throw new Error('Bu anahtar tanınmadı. Claude, Gemini, ChatGPT ya da Groq anahtarı gir');
  const[url,headers,body]=api.req(key,sys,msgs,!!onText);
  const res=await fetch(url,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(()=>{throw new Error(api.name+' servisine ulaşılamadı, internetini kontrol et');});
  if(!res.ok){
    const m=(await res.json().catch(()=>({}))).error?.message||'';
    throw new Error(res.status===401||res.status===403||/api key/i.test(m)?`${api.name} anahtarı kabul edilmedi, ayarlardan kontrol et`:/credit|quota|billing/i.test(m)?`${api.name} hesabında kullanım hakkı kalmamış`:res.status===429?`${api.name} sınırı doldu, biraz sonra yeniden dene`:`${api.name} cevap vermedi: ${m||res.status}`);
  }
  if(!onText)return api.text(await res.json())||'';
  const rd=res.body.getReader(),dec=new TextDecoder();let full='',rest='';
  for(;;){
    const{done,value}=await rd.read();if(done)break;
    const parts=(rest+dec.decode(value,{stream:true})).split('\n');rest=parts.pop();
    for(const l of parts){
      if(!l.startsWith('data:')||l.includes('[DONE]'))continue;
      let d;try{d=JSON.parse(l.slice(5));}catch{continue;}
      if(d.error)throw new Error(`${api.name} cevabı yarıda kesti, yeniden dene`);
      full+=api.text(d)||'';
    }
    onText(full);
  }
  return full;
}
const aiJson=async(msg,sys)=>{const t=await ai([{role:'user',content:msg}],sys);return JSON.parse(t.replace(/```json|```/g,'').trim());};

// ─── Ses
let speaking=null;
function speak(text,{rate=S.reading.speed||.9,done}={}){
  if(!window.speechSynthesis){done?.();return;}
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;
  const v=speechSynthesis.getVoices().find(v=>v.name===localStorage.getItem('ea_voice'));if(v)u.voice=v;
  speaking=u;u.onend=u.onerror=()=>{if(speaking===u){speaking=null;done?.();}};
  speechSynthesis.speak(u);
}
function hush(){speaking=null;window.speechSynthesis?.cancel();}
let rec=null;
function listen(input,btn){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast('Mikrofon için Chrome ya da Safari gerekli');
  if(rec){rec.stop();return;}
  rec=new SR();rec.lang='en-US';rec.continuous=true;rec.interimResults=true;
  rec.onresult=e=>{input.value=[...e.results].map(r=>r[0].transcript).join('');grow(input);};
  rec.onerror=e=>{if(e.error==='not-allowed')toast('Mikrofon izni kapalı. Adres çubuğundaki kilitten izin ver');};
  rec.onend=()=>{rec=null;btn.classList.remove('on');btn.textContent='Konuş';};
  rec.start();btn.classList.add('on');btn.textContent='Bitir';
}

// ─── Coach Alex
const PROMPT=()=>{
  const p=S.profile;
  return `Sen Alex'sin, sabırlı ve dürüst bir İngilizce öğretmeni. Türkçe açıklarsın, öğrenci İngilizce yazar.${p?`
Öğrencinin seviyesi ${p.level}. Geliştireceği yanlar: ${p.weaknesses||'genel'}. Şu anki konu: ${p.currentTopic||'genel tekrar'}.`:''}
Yalnızca Türkçe ve İngilizce kullan.

Düzeltme kuralı: Yalnızca kesin dil bilgisi hatalarını düzelt. Cümle doğruysa yanlış deme; daha doğal bir söyleyiş varsa tepki kısmında öner. Öğrenci haklı olarak seni düzeltirse kabul et.

Öğrenci soru sorarsa (neden, nasıl, fark ne): kuralı Türkçe 2-3 cümleyle açıkla, doğru ve yanlış örnek ver, bir alıştırma iste. Etiket kullanma.

Öğrenci İngilizce cevap yazarsa TAM OLARAK bu sırayla ve bu etiketlerle yaz:
Önce etiketsiz 1-2 cümlelik Türkçe tepki.
📝 Düzeltmeler: her hata ayrı satırda, şu biçimde: öğrencinin yazdığı yanlış kelimeler → doğrusu — kısa Türkçe neden. Hata yoksa: Hata yok
💡 Bugünün kelimesi: kelime — Türkçe anlamı — İngilizce örnek cümle
⭐ Puan: N/10 (N, son cevaba verdiğin 1-10 arası tam sayı)
❓ Görev: tek, kısa bir görev${p?.currentTopic?`; "${p.currentTopic}" konusunu çalıştırsın`:''}

Markdown, tablo ve başlık kullanma.`;};
const TEST=`Sen bir İngilizce seviye tespit uzmanısın. Öğrenciye birer birer 4 kısa soru sor: günlük rutin (A2), işte ya da okulda yaşadığı bir zorluk (B1), uzaktan çalışmanın iyi ve kötü yanları (B2), şehrinde neyi değiştirirdi (B1-B2). Her mesajda kısa Türkçe bir cümle ve tek İngilizce soru yaz. Markdown kullanma. Dördüncü cevaptan sonra yalnızca şu satırı yaz:
RESULT:{"level":"A2, B1, B2 ya da C1","strengths":"Türkçe, kısa","weaknesses":"Türkçe, kısa","summary":"Türkçe 2 cümle"}`;
const TAGS={
  corr:/^[ \t*]*📝\s*\**\s*Düzeltme(?:ler)?\**\s*[:—-]?\**/m,
  word:/^[ \t*]*💡\s*\**\s*(?:Bugünün kelimesi|Kelime)\**\s*[:—-]?\**/m,
  score:/^[ \t*]*⭐/m,
  task:/^[ \t*]*❓\s*\**\s*(?:Görev\**\s*[:—-]?\**)?/m
};
function parseAlex(txt){
  const f=Object.entries(TAGS).map(([k,re])=>{const m=re.exec(txt);return m&&{k,at:m.index,from:m.index+m[0].length};}).filter(Boolean).sort((a,b)=>a.at-b.at);
  const o={main:(f.length?txt.slice(0,f[0].at):txt).trim(),corr:null,word:null,score:null,task:null,fixes:[]};
  f.forEach((x,i)=>{o[x.k]=txt.slice(x.from,f[i+1]?.at??txt.length).trim()||null;});
  const n=parseInt(o.score?.match(/(\d+)(?:[.,]\d+)?\s*\/\s*10/)?.[1],10);o.score=n>=1&&n<=10?n:null;
  if(o.corr&&/^\W*hata yok/i.test(o.corr))o.corr=null;
  for(const l of (o.corr||'').split('\n')){
    const m=l.match(/^[\s•*-]*["'“‘]?(.+?)["'”’]?\s*(?:→|->|=>)\s*["'“‘]?(.+?)["'”’]?(?:\s+[—–-]\s+(.*))?$/);
    if(m)o.fixes.push({bad:m[1],good:m[2],why:m[3]||''});else if(l.trim())o.fixes.push({why:l.trim()});
  }
  return o;
}
// Öğrencinin cümlesinde yanlış yeri çizip doğrusunu üstüne yazar
function marked(text,fixes=[]){
  const spots=[];
  for(const f of fixes){
    if(!f.bad)continue;
    const m=new RegExp('(?<![\\p{L}\\d])'+f.bad.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\d])','iu').exec(text);
    if(m&&!spots.some(s=>m.index<s.to&&m.index+m[0].length>s.at))spots.push({at:m.index,to:m.index+m[0].length,good:f.good});
  }
  spots.sort((a,b)=>a.at-b.at);let out='',i=0;
  for(const s of spots){out+=esc(text.slice(i,s.at))+`<span class="fix"><ins>${esc(s.good)}</ins><del>${esc(text.slice(s.at,s.to))}</del></span>`;i=s.to;}
  return{html:out+esc(text.slice(i)),n:spots.length};
}
function chatHtml(){
  let h='';
  S.chat.forEach((m,i)=>{
    if(m.hide)return;
    if(m.role==='user'){
      const next=S.chat[i+1],p=next?.role==='assistant'&&!next.test?parseAlex(next.content):null,k=marked(m.content,p?.fixes);
      h+=`<div class="mine${k.n?' has':''}">${k.html}${p?.score?`<span class="score">${p.score}/10</span>`:''}</div>`;
    }else if(m.note)h+=`<p class="redpen">${esc(m.content)}</p>`;
    else if(m.test)h+=`<p class="alex">${fmt(m.content)}</p>`;
    else h+=answerHtml(parseAlex(m.content));
  });
  return h;
}
function answerHtml(p){
  const[w,tr,ex]=(p.word||'').split(/\s+[—–-]\s+/),why=p.fixes.filter(f=>f.why||f.bad);
  return `${p.main?`<p class="alex">${fmt(p.main)}</p>`:''}
  ${why.length?`<div class="redpen">${why.map(f=>`<p>${f.good?`<b>${esc(f.good)}</b>${f.why?': ':''}`:''}${esc(f.why)}</p>`).join('')}</div>`:''}
  ${w?`<div class="note"><b>Bugünün kelimesi</b><p class="hand"><mark>${esc(w)}</mark>${tr?`: ${esc(tr)}`:''}</p>${ex?`<p>${esc(ex)}</p>`:''}${tr&&!findWord(w)?`<button class="link" data-a="keep" data-v="${esc(JSON.stringify([w,tr,ex||'']))}">Deftere ekle</button>`:''}</div>`:''}
  ${p.task?`<div class="note"><b>Sıradaki görev</b><p>${fmt(p.task)}</p></div>`:''}`;
}
let busy=false;
async function send(text,hide){
  if(!text.trim()||busy)return;
  if(!aiReady())return openSettings();
  busy=true;rec?.stop();
  S.chat.push({role:'user',content:text.trim(),...(hide?{hide}:{})});
  const test=S.testing;
  if(route.p==='alex')render();
  const live=()=>$('#live');
  if(live())live().innerHTML='<p class="alex dim">Alex yazıyor…</p>';
  toEnd();
  try{
    const ctx=S.chat.filter(m=>!m.note).slice(-16).map(({role,content})=>({role,content}));
    while(ctx[0]?.role==='assistant')ctx.shift();
    const full=await ai(ctx,test?TEST:PROMPT(),t=>{if(live()){live().innerHTML=test?`<p class="alex">${fmt(t.replace(/RESULT:[\s\S]*/,''))}</p>`:answerHtml(parseAlex(t));toEnd();}});
    if(!full.trim())throw new Error('Alex boş cevap verdi, yeniden dene');
    const r=test&&full.match(/RESULT:\s*(\{[\s\S]*\})/);
    if(r)finishTest(JSON.parse(r[1]));
    else{
      S.chat.push({role:'assistant',content:full,...(test?{test:1}:{})});
      if(!test)scoreTurn(parseAlex(full));
    }
    S.chat=S.chat.slice(-60);
    if(!test)bump('a');else save();
    if(S.reading.autoplay&&!test)speak(parseAlex(full).task||full);
  }catch(e){
    const m=S.chat.pop();
    if(route.p==='alex'){render();if(!hide&&$('#say')){$('#say').value=m.content;grow($('#say'));}}
    toast(e.message);busy=false;return;
  }
  busy=false;
  if(route.p==='alex'){render();toEnd();}
}
function scoreTurn(p){
  const a=S.alex;a.turns++;
  if(p.fixes.length)a.corrections++;
  if(p.score){
    if(a.scored===undefined){a.scored=0;a.totalScore=0;}
    a.scored++;a.totalScore+=p.score;
    const t=S.profile;
    if(t?.currentTopic&&p.score>=GOOD){t.topicHits=(t.topicHits||0)+1;if(t.topicHits>=GOAL)closeTopic();}
  }
  a.xp+=p.score?p.score*2:8;a.level=Math.floor(a.xp/100)+1;
}
function finishTest(r){
  const level=CURRICULUM[r.level]?r.level:'B1';S.testing=false;
  S.profile={level,strengths:r.strengths,weaknesses:r.weaknesses,summary:r.summary,allTopics:CURRICULUM[level],completedTopics:[],currentTopic:CURRICULUM[level][0],topicHits:0,assessedAt:new Date().toLocaleDateString('tr-TR')};
  S.chat=[{role:'assistant',note:1,content:`Seviyen ${level}. ${r.summary||''} İlk konun: ${CURRICULUM[level][0]}.`}];
}
const GOAL=5,GOOD=7; // konu: 7 ve üzeri puanlı 5 cevap
function closeTopic(){
  const p=S.profile,t=p.currentTopic;if(!t)return;
  p.completedTopics=[...(p.completedTopics||[]),t];p.topicHits=0;
  p.currentTopic=p.allTopics.find(x=>!p.completedTopics.includes(x))||null;
  S.chat.push({role:'assistant',note:1,content:p.currentTopic?`${t} tamam! Sıradaki konu: ${p.currentTopic}`:`${p.level} konularının hepsi bitti!`});
}
const nextLevel=()=>{const l=Object.keys(CURRICULUM);return l[l.indexOf(S.profile?.level)+1];};

// ─── Ekranlar
let route={p:'bugun',s:''};
const go=(p,s='')=>{const h='#'+p+(s!==''?'/'+s:'');if(location.hash===h)render();else location.hash=h;};
const subs=(p,list)=>`<div class="subs">${list.map(([s,t])=>`<a href="#${p}${s?'/'+s:''}"${route.s===s?' aria-current="page"':''}>${t}</a>`).join('')}</div>`;
const needKey=()=>aiReady()?'':`<div class="slip"><p>Bu bölüm yapay zekâ anahtarı istiyor.</p><button class="btn" data-a="settings">Anahtarı gir</button></div>`;
const V={
bugun(){
  const d=dayLog(),n=due().length,p=S.profile,lv=p?.level||'A2';
  const done=S.reading.done||[],pick=PASSAGES.findIndex(x=>!done.includes(x.title)&&x.level===lv),i=pick<0?Math.max(0,PASSAGES.findIndex(x=>!done.includes(x.title))):pick;
  const steps=[
    [d.w>=10||(d.w>0&&!n),'Kelime tekrarı',S.words.length?(n?`${Math.min(n,20)} kelime seni bekliyor`:'Bugünkü tekrar bitti'):'Önce bir kelime paketi seç',S.words.length?'#kelimeler/tekrar':'#kelimeler/paketler'],
    [d.a>=3,'Alex ile konuş',d.a>=3?'3 cevap yazdın':p?.currentTopic?`Konu: ${p.currentTopic}`:`${d.a}/3 cevap`,'#alex'],
    d.r?[true,'Oku',`Bugün ${d.r} metin okudun`,'#oku']:[false,`Oku: ${PASSAGES[i].title}`,`${PASSAGES[i].level}, ${PASSAGES[i].words} kelime`,'#oku/'+i],
    [d.l>=5,'Dikte',`${Math.min(d.l,5)}/5 cümle`,'#oku/dikte']];
  const next=steps.find(s=>!s[0]);
  return `<div class="spread"><section>
    <p class="hand date">${new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'})}</p><h1>Bugünkü ders</h1>
    <ul class="todo">${steps.map(([ok,t,sub,h])=>`<li><a href="${h}"><span class="box">${ok?'<svg viewBox="0 0 32 32" aria-label="tamam"><path d="M4 18l8 9L29 3"/></svg>':''}</span><b>${esc(t)}</b><small>${esc(sub)}</small></a></li>`).join('')}</ul>
    <div class="row">${next?`<a class="btn" href="${next[3]}">${d.w+d.a+d.r+d.l?'Derse devam et':'Derse başla'}</a>`:'<p class="redpen">Bugünkü ders bitti, aferin!</p>'}
    ${n?`<a class="sticky" href="#kelimeler/tekrar"><b>${n}</b>kelime tekrar</a>`:S.reading.streak>1&&d.w+d.a+d.r+d.l?`<span class="sticky"><b>${S.reading.streak}</b>gün üst üste</span>`:''}</div>
  </section><section>
    <h2>Öğrenme yolum${p?', '+p.level:''}</h2>${pathHtml()}
    <h2>Karnem</h2><dl class="marks"><div><dt>Kelime</dt><dd>${S.words.length}</dd></div><div><dt>Alex ortalaması</dt><dd>${S.alex.scored?(S.alex.totalScore/S.alex.scored).toFixed(1).replace('.',','):'–'}</dd></div><div><dt>Okunan metin</dt><dd>${S.reading.count||0}</dd></div><div><dt>Dinleme</dt><dd>${S.reading.listens||0}</dd></div></dl>
  </section></div>`;
},
alex(){
  if(route.s==='ceviri')return subs('alex',SUB.alex)+`<h1>Çeviri</h1>${needKey()}<label for="tr">Türkçe yaz</label><textarea id="tr" class="field" rows="3"></textarea><button class="btn" data-a="translate">İngilizceye çevir</button><div id="out"></div>`;
  if(route.s==='telaffuz')return subs('alex',SUB.alex)+`<h1>Telaffuz</h1>${needKey()}<label for="pw">İngilizce kelime</label><input id="pw" class="field" autocapitalize="off" data-enter="pron"><button class="btn" data-a="pron">Nasıl okunur?</button><div id="out"></div>`;
  const p=S.profile,empty=!S.chat.some(m=>!m.hide);
  return subs('alex',SUB.alex)+`<div class="head"><h1>Coach Alex</h1><button class="link" data-a="newChat"${empty?' hidden':''}>Yeni sayfa</button></div>
  ${p?.currentTopic?`<p class="dim">Konu: ${esc(p.currentTopic)}, ${p.topicHits||0}/${GOAL} iyi cevap</p>`:''}
  ${needKey()}
  <div id="log">${empty?`<p class="alex">Merhaba! İngilizce yaz, ben hatalarını kırmızı kalemle düzelteyim.</p>${p?'':`<p>Nereden başlayacağımızı bilmek için dört kısa soruyla seviyeni ölçebilirim.</p><button class="btn" data-a="test">Seviyemi ölç</button>`}<div class="ideas">${['Yesterday I ','My favourite film is ','Next weekend I am going to '].map(x=>`<button class="link hand" data-a="idea">${x}…</button>`).join('')}</div>`:chatHtml()}</div><div id="live" aria-live="polite"></div>
  <form id="ask" class="ask"><textarea id="say" rows="1" placeholder="İngilizce yaz" aria-label="Alex'e mesaj"></textarea><button type="button" class="link" data-a="mic">Konuş</button><button class="btn">Gönder</button></form>`;
},
kelimeler(){
  const s=route.s,top=subs('kelimeler',SUB.kelimeler);
  if(s==='tekrar')return top+reviewHtml();
  if(s==='quiz')return top+quizHtml();
  if(s==='paketler')return top+`<h1>Kelime paketleri</h1><p>Beğendiğini ekle, her gün birkaçını tekrar edersin.</p><ul class="list">${packs().map((k,i)=>{const have=k.words.filter(w=>findWord(w[0])).length,all=have===k.words.length;return`<li><div><b>${esc(k.name)}</b><small>${k.level}, ${have}/${k.words.length} eklendi</small></div><button class="link" data-a="pack" data-v="${i}"${all?' disabled':''}>${all?'Eklendi':'Ekle'}</button></li>`;}).join('')}</ul>`;
  if(s==='ekle')return top+`<div class="spread"><section><h1>Kelime ekle</h1><label for="nw">İngilizce</label><input id="nw" class="field" autocapitalize="off"><label for="nm">Türkçe anlamı</label><input id="nm" class="field"><label for="ne">Örnek cümle (isteğe bağlı)</label><input id="ne" class="field"><div class="row"><button class="btn" data-a="addOne">Ekle</button><button class="link" data-a="fill">Anlamını Alex bulsun</button></div></section>
  <section><h2>Birden çok kelime</h2><label for="many">Her satıra bir kelime: resilient - dirençli</label><textarea id="many" class="field" rows="4"></textarea><button class="btn" data-a="addMany">Hepsini ekle</button><h2>Dosyadan</h2><p>Excel ya da CSV: ilk sütun kelime, ikinci sütun anlam.</p><label class="btn ghost">Dosya seç<input type="file" id="file" accept=".csv,.xlsx,.xls"></label></section></div>`;
  return top+`<div class="head"><h1>Kelimelerim</h1><span class="dim">${S.words.length} kelime</span></div>${S.words.length?`<input id="find" class="field" type="search" placeholder="Ara" aria-label="Kelime ara"><div id="words">${wordList('')}</div>`:`<p>Defterin henüz boş. Hazır bir paketle başla ya da kendi kelimeni yaz.</p><div class="row"><a class="btn" href="#kelimeler/paketler">Paketlere bak</a><a class="link" href="#kelimeler/ekle">Kelime yaz</a></div>`}`;
},
oku(){
  const s=route.s,top=subs('oku',SUB.oku);
  if(s==='dinle')return top+listenHtml();
  if(s==='dikte')return top+dictHtml();
  if(s==='tekrarla')return top+shadowHtml();
  if(s==='yeni')return top+`<div class="spread"><section><h1>Alex yazsın</h1>${needKey()}<label for="gl">Seviye</label><select id="gl" class="field">${['A2','B1','B2','C1'].map(l=>`<option${l===(S.profile?.level||'A2')?' selected':''}>${l}</option>`).join('')}</select><label for="gt">Konu</label><input id="gt" class="field" placeholder="örneğin uzay, yemek, Japonya"><label for="gs">Tür</label><select id="gs" class="field"><option value="bilgilendirici">Bilgi yazısı</option><option value="kısa hikaye">Hikâye</option><option value="görüş yazısı">Görüş yazısı</option><option value="karşılıklı konuşma">Diyalog</option></select><label for="gw">Uzunluk</label><select id="gw" class="field"><option value="80">Kısa</option><option value="150" selected>Orta</option><option value="250">Uzun</option></select><button class="btn" data-a="generate">Metni yaz</button></section><section><h2>Kendi metnim</h2><label for="own">İngilizce metni yapıştır</label><textarea id="own" class="field" rows="8"></textarea><button class="btn" data-a="ownText">Oku</button></section></div>`;
  const t=s===''?null:textOf(s);
  if(t)return top+readerHtml(t);
  const done=S.reading.done||[];
  return top+`<h1>Okuma metinleri</h1><ul class="list">${PASSAGES.map((p,i)=>`<li><a href="#oku/${i}"><b>${esc(p.title)}</b><small>${p.level}, ${p.words} kelime</small></a>${done.includes(p.title)?'<span class="redpen">okudum</span>':''}</li>`).join('')}</ul><a class="btn" href="#oku/yeni">Yeni metin</a>`;
}};
const SUB={alex:[['','Konuş'],['ceviri','Çeviri'],['telaffuz','Telaffuz']],kelimeler:[['','Defterim'],['tekrar','Tekrar'],['quiz','Quiz'],['paketler','Paketler'],['ekle','Ekle']],oku:[['','Metinler'],['dinle','Dinle'],['dikte','Dikte'],['tekrarla','Sesli tekrar']]};
function pathHtml(){
  const p=S.profile;
  if(!p)return `<p>Dört kısa soruyla seviyeni ölçelim, konularını ona göre sıralayalım.</p><button class="btn ghost" data-a="test">Seviyemi ölç</button>`;
  const done=p.completedTopics||[],n=nextLevel();
  return `<ol class="path">${p.allTopics.map(t=>`<li class="${done.includes(t)?'ok':t===p.currentTopic?'now':''}"><span>${esc(t)}</span>${t===p.currentTopic?` <b>${p.topicHits||0}/${GOAL}</b>`:''}</li>`).join('')}</ol>
  ${p.currentTopic?`<p class="dim">${GOOD} ve üzeri puanlı ${GOAL} cevapla konu biter.</p><div class="row"><button class="link" data-a="skipTopic">Bu konuyu biliyorum</button><button class="link" data-a="test">Yeniden ölç</button></div>`:`<div class="row">${n?`<button class="btn" data-a="levelUp">${n} konularına geç</button>`:''}<button class="link" data-a="test">Yeniden ölç</button></div>`}`;
}
const packs=()=>[...Object.values(WORD_PACKS).map(k=>({name:k.label,level:k.level,words:k.words})),...WORD_SETS.map(k=>({name:k.name.replace(/^[ABC]\d /,''),level:k.level,words:k.words.map(w=>[w.w,w.tr,{def:w.m,ex:w.ex}])}))].sort((a,b)=>a.level.localeCompare(b.level));
function wordList(q){
  q=q.toLowerCase();const l=S.words.filter(w=>!q||w.word.toLowerCase().includes(q)||w.meaning.toLowerCase().includes(q)).slice().reverse();
  if(!l.length)return '<p>Bu aramaya uyan kelime yok.</p>';
  return `<ul class="list words">${l.slice(0,200).map(w=>{const d=Math.ceil((w.due-Date.now())/DAY);return`<li><details><summary><b class="hand">${esc(w.word)}</b><span>${esc(w.meaning)}</span><small>${d<=0?'bugün':d+' gün sonra'}</small></summary>${w.def?`<p>${esc(w.def)}</p>`:''}${w.ex?`<p class="hand">${esc(w.ex)}</p>`:''}<div class="row"><button class="link" data-a="hear" data-v="${esc(w.word)}">Dinle</button><button class="link red" data-a="drop" data-v="${w.id}">Sil</button></div></details></li>`;}).join('')}</ul>${l.length>200?`<p class="dim">İlk 200 kelime görünüyor, gerisi için ara.</p>`:''}`;
}
let R=null,Q=null;
function reviewHtml(){
  if(!R){const q=mix(due()).slice(0,20);R={q,i:0,ok:0,open:false};}
  if(!R.q.length)return `<h1>Tekrar</h1><p>${S.words.length?'Bugün tekrar edilecek kelime kalmadı.':'Tekrar için önce kelime ekle.'}</p><a class="btn" href="#kelimeler/paketler">Yeni kelime ekle</a>`;
  if(R.i>=R.q.length)return `<h1>Tekrar bitti</h1><p class="redpen big">${R.ok}/${R.q.length} kelimeyi bildin</p><div class="row">${due().length?'<button class="btn" data-a="again">Sonraki grup</button>':'<a class="btn" href="#bugun">Derse dön</a>'}</div>`;
  const w=R.q[R.i];
  return `<div class="head"><h1>Tekrar</h1><span class="dim">${R.i+1}/${R.q.length}</span></div><div class="card"><p class="hand huge">${esc(w.word)}</p><button class="link" data-a="hear" data-v="${esc(w.word)}">Dinle</button>${R.open?`<p class="mean">${esc(w.meaning)}</p>${w.ex?`<p class="hand">${esc(w.ex)}</p>`:''}`:''}</div>
  ${R.open?`<div class="three"><button data-a="rate" data-v="1" class="red">Bilmedim<small>yarın</small></button><button data-a="rate" data-v="3">Zorlandım<small>${nextIn(w,3)}</small></button><button data-a="rate" data-v="5" class="ok">Bildim<small>${nextIn(w,5)}</small></button></div>`:'<button class="btn" data-a="flip">Anlamını göster</button>'}`;
}
const nextIn=(w,q)=>{const c={...w};schedule(c,q);return c.interval===1?'yarın':c.interval+' gün sonra';};
function quizHtml(){
  if(S.words.length<4)return `<h1>Quiz</h1><p>Quiz için defterinde en az 4 kelime olmalı.</p><a class="btn" href="#kelimeler/paketler">Paketlere bak</a>`;
  if(!Q){const w=S.words[Math.random()*S.words.length|0];Q={w,type:Q_TYPE,opts:mix([w,...mix(S.words.filter(x=>x!==w)).slice(0,3)]),a:null};}
  const ok=Q.a!==null&&Q.a.trim().toLowerCase()===Q.w.word.toLowerCase();
  return `<div class="head"><h1>Quiz</h1><button class="link" data-a="quizType">${Q_TYPE==='pick'?'Yazarak çöz':'Seçerek çöz'}</button></div><p>Bu kelimenin İngilizcesi ne?</p><p class="mean">${esc(Q.w.meaning)}</p>
  ${Q.type==='pick'?`<div class="opts">${Q.opts.map(o=>`<button data-a="answer" data-v="${esc(o.word)}"${Q.a!==null?' disabled':''} class="${Q.a!==null?(o===Q.w?'ok':o.word===Q.a?'bad':''):''}">${esc(o.word)}</button>`).join('')}</div>`:`<input id="qa" class="field hand" autocapitalize="off" autocomplete="off" aria-label="Cevabın" data-enter="answerText" value="${esc(Q.a||'')}"${Q.a!==null?' disabled':''}>${Q.a===null?'<button class="btn" data-a="answerText">Kontrol et</button>':''}`}
  ${Q.a!==null?`<p class="redpen big">${ok?'Doğru!':'Doğrusu: '+esc(Q.w.word)}</p><button class="btn" data-a="nextQ">Sonraki</button>`:''}`;
}
let Q_TYPE='pick';

// ─── Okuma
const textOf=s=>s==='metin'?S.own||null:PASSAGES[+s]||null;
const textId=()=>route.s==='metin'?'x'+(S.own?.title||''):'p'+route.s;
let tool='',T=null;
function readerHtml(t){
  const marks=(S.annot[textId()]||[]).filter(a=>a.type==='hl').map(a=>a.i);let k=0;
  const body=t.text.split(/\n\s*\n/).map(par=>`<p>${(par.match(/[^.!?]+[.!?]+["”’']?\s*|[^.!?]+$/g)||[par]).map(x=>{const i=k++;return`<span class="sen${marks.includes(i)?' hl':''}" data-i="${i}">${x.split(/([A-Za-z][A-Za-z'’-]*)/).map((w,j)=>j%2?`<i>${w}</i>`:esc(w)).join('')}</span>`;}).join('')}</p>`).join('');
  return `<div class="head"><h1>${esc(t.title)}</h1><span class="dim">${t.level||''}</span></div><p class="dim">Kelimeye dokun, anlamını gör.</p>
  <div class="tools"><button data-a="readAloud">Sesli oku</button><button data-a="tool" data-v="tr" aria-pressed="${tool==='tr'}">Cümle çevir</button><button data-a="tool" data-v="hl" aria-pressed="${tool==='hl'}">İşaretle</button><button data-a="tool" data-v="pen" aria-pressed="${tool==='pen'}">Kalem</button><button data-a="wipe">Temizle</button></div>
  <div class="text${tool?' t-'+tool:''}" id="text">${body}<canvas id="ink"></canvas></div><div class="row"><button class="btn" data-a="doneReading">Okudum</button><button class="link" data-a="ask3">Soru sor</button></div><div id="out"></div>`;
}
function setupInk(){
  const c=$('#ink');if(!c)return;
  const box=$('#text'),W=box.clientWidth,H=box.scrollHeight,r=window.devicePixelRatio||1;
  c.width=W*r;c.height=H*r;c.style.width=W+'px';c.style.height=H+'px';
  const x=c.getContext('2d');x.scale(r,r);x.lineWidth=3;x.lineCap=x.lineJoin='round';x.strokeStyle=getComputedStyle(c).color;
  const line=p=>{x.beginPath();p.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a*W,b*H));x.stroke();};
  (S.annot[textId()]||[]).filter(a=>a.type==='pen').forEach(a=>line(a.p));
  let p=null;const at=e=>{const b=c.getBoundingClientRect();return[+((e.clientX-b.left)/W).toFixed(4),+((e.clientY-b.top)/H).toFixed(4)];};
  c.onpointerdown=e=>{p=[at(e)];c.setPointerCapture(e.pointerId);};
  c.onpointermove=e=>{if(!p)return;p.push(at(e));line(p.slice(-2));};
  c.onpointerup=c.onpointercancel=()=>{if(p?.length>1){(S.annot[textId()]??=[]).push({type:'pen',p});save();}p=null;};
}
function bubble(el,html){
  $('#pop')?.remove();
  const b=document.createElement('div');b.id='pop';b.innerHTML=html;document.body.append(b);
  const r=el.getBoundingClientRect(),w=Math.min(320,innerWidth-32);b.style.width=w+'px';
  b.style.left=Math.max(16,Math.min(r.left,innerWidth-w-16))+scrollX+'px';
  b.style.top=(r.bottom+b.offsetHeight+90>innerHeight&&r.top>b.offsetHeight+70?r.top-b.offsetHeight-8:r.bottom+8)+scrollY+'px';
  return b;
}
async function wordPop(el){
  const w=el.textContent,have=findWord(w),hear=`<button class="link" data-a="hear" data-v="${esc(w)}">Dinle</button>`;
  if(have)return bubble(el,`<b class="hand">${esc(w)}</b><p>${esc(have.meaning)}</p><div class="row">${hear}<span class="dim">Defterinde var</span></div>`);
  if(!aiReady())return bubble(el,`<b class="hand">${esc(w)}</b><p>Anlamı için yapay zekâ anahtarı gerekli.</p><div class="row">${hear}<button class="link" data-a="settings">Anahtarı gir</button></div>`);
  const b=bubble(el,`<b class="hand">${esc(w)}</b><p class="dim">Bakıyorum…</p>`);
  try{
    const d=await aiJson(`Word: "${w}"\nSentence: "${el.parentNode.textContent.trim()}"`,'Return ONLY a JSON object: {"tr":"short Turkish meaning in this sentence","def":"simple English definition, one sentence"}. No markdown.');
    if(b.isConnected)bubble(el,`<b class="hand">${esc(w)}</b><p><b>${esc(d.tr)}</b></p><p>${esc(d.def)}</p><div class="row"><button class="link" data-a="keep" data-v="${esc(JSON.stringify([w,d.tr||d.def,'',d.def]))}">Deftere ekle</button>${hear}</div>`);
  }catch(e){if(b.isConnected)bubble(el,`<b class="hand">${esc(w)}</b><p>${esc(e.message.includes('JSON')?'Anlamı bulunamadı, yeniden dokun':e.message)}</p><div class="row">${hear}</div>`);}
}
const quizBox=qs=>qs.map((q,i)=>`<fieldset class="q"><legend>${i+1}. ${esc(q.q)}</legend><div class="opts">${q.opts.map(o=>`<button data-a="pickQ" data-v="${i}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><p class="redpen" hidden></p></fieldset>`).join('');

// ─── Dinleme
let L=null,D=null,H=null,LT='kelime';
const speeds=()=>`<label class="inline">Hız <select data-c="speed">${[[.7,'yavaş'],[.9,'normal'],[1.15,'hızlı']].map(([v,t])=>`<option value="${v}"${v===(S.reading.speed||.9)?' selected':''}>${t}</option>`).join('')}</select></label>`;
function listenHtml(){
  const type=`<label class="inline">Ne dinleyelim? <select data-c="ltype">${[['kelime','Kelime'],['cumle','Cümle'],['metin','Kısa metin']].map(([v,t])=>`<option value="${v}"${v===LT?' selected':''}>${t}</option>`).join('')}</select></label>`;
  if(!L){const src={kelime:LISTEN_WORDS.map(x=>({say:x.w,q:'Hangi anlama geliyor?',opts:x.opts,ans:x.m.split(',')[0].trim(),after:`${x.w}: ${x.m}`,w:[x.w,x.m]})),cumle:LISTEN_SENTENCES.map(x=>({say:x.s,q:x.q,opts:x.opts,ans:x.ans,after:`${x.s}\n${x.tr}`})),metin:LISTEN_EX.map(x=>({say:x.text,title:x.title,qs:x.qs,after:x.text}))}[LT];L={q:mix(src).slice(0,10).map(x=>({...x,opts:x.opts&&mix(x.opts)})),i:0,ok:0,a:null};}
  const x=L.q[L.i],top=`<div class="head"><h1>Dinle</h1><span class="dim">${x?`${L.i+1}/${L.q.length}`:''}</span></div><div class="row">${type}${speeds()}</div>`;
  if(!x)return top+`<p class="redpen big">${LT==='metin'?'Hepsini dinledin':`${L.ok}/${L.q.length} doğru`}</p><button class="btn" data-a="relisten">Yeniden başla</button>`;
  return top+`<button class="btn play" data-a="play" data-v="${esc(x.say)}">Dinle</button>${x.qs?`<p><b>${esc(x.title)}</b></p>${quizBox(x.qs)}<details><summary>Metni göster</summary><p>${esc(x.say)}</p></details><button class="btn ghost" data-a="nextL">Sonraki</button>`:`<p>${esc(x.q)}</p><div class="opts">${x.opts.map(o=>`<button data-a="ansL" data-v="${esc(o)}"${L.a!==null?' disabled':''} class="${L.a!==null?(o===x.ans?'ok':o===L.a?'bad':''):''}">${esc(o)}</button>`).join('')}</div>${L.a!==null?`<p class="hand">${fmt(x.after)}</p><div class="row"><button class="btn" data-a="nextL">Sonraki</button>${x.w&&!findWord(x.w[0])?`<button class="link" data-a="keep" data-v="${esc(JSON.stringify(x.w))}">Deftere ekle</button>`:''}</div>`:''}`}`;
}
const plain=t=>t.toLowerCase().replace(/’/g,"'").replace(/[^\p{L}\d' ]/gu,' ').trim().split(/\s+/);
function dictHtml(){
  D??={q:mix(DICT_SENTENCES),i:0,a:null};const x=D.q[D.i%D.q.length];
  let res='';
  if(D.a!==null){
    // En uzun ortak dizilim: atlanan bir kelime gerisini yanlış saydırmasın
    const a=plain(x.s),b=plain(D.a),t=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
    for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)t[i][j]=a[i]===b[j]?t[i+1][j+1]+1:Math.max(t[i+1][j],t[i][j+1]);
    const ok=new Set();for(let i=0,j=0;i<a.length&&j<b.length;)if(a[i]===b[j]){ok.add(i);i++;j++;}else if(t[i+1][j]>=t[i][j+1])i++;else j++;
    res=`<p class="hand">${x.s.split(/\s+/).map((w,i)=>ok.has(i)?esc(w):`<u class="miss">${esc(w)}</u>`).join(' ')}</p><p>${esc(x.tr)}</p><p class="redpen big">${ok.size===a.length?'Tam doğru!':`${ok.size}/${a.length} kelime doğru`}</p><button class="btn" data-a="nextD">Sonraki cümle</button>`;
  }
  return `<div class="head"><h1>Dikte</h1><span class="dim">bugün ${dayLog().l}/5</span></div><p>Cümleyi dinle, duyduğunu yaz.</p><div class="row"><button class="btn play" data-a="play" data-v="${esc(x.s)}">Dinle</button>${speeds()}</div><textarea id="dt" class="field hand" rows="2" aria-label="Duyduğun cümle" autocapitalize="off" autocomplete="off" spellcheck="false"${D.a!==null?' disabled':''}>${esc(D.a||'')}</textarea>${D.a===null?'<button class="btn ghost" data-a="checkD">Kontrol et</button>':res}`;
}
function shadowHtml(){
  H??={q:mix(SHAD_SENTENCES),i:0};const x=H.q[H.i%H.q.length];
  return `<div class="head"><h1>Sesli tekrar</h1><span class="dim">${H.i%H.q.length+1}/${H.q.length}</span></div><p>Dinle, sonra aynı tonlamayla sesli söyle.</p><p class="hand huge">${esc(x.s)}</p><p>${esc(x.tr)}</p><div class="row"><button class="btn play" data-a="play" data-v="${esc(x.s)}">Dinle</button><button class="link" data-a="sayIt">Söyle, kontrol edelim</button>${speeds()}</div><p id="heard" class="redpen" aria-live="polite"></p><button class="btn ghost" data-a="nextH">Sonraki</button>`;
}

// ─── Tıklamalar
const A={
  settings:()=>openSettings(),account:()=>openSettings(),close:()=>$('dialog[open]')?.close(),
  hear:v=>speak(v),
  play(v,b){if(speaking){hush();b.textContent='Dinle';return;}b.textContent='Durdur';speak(v,{done:()=>{if(b.isConnected)b.textContent='Yeniden dinle';}});},
  keep(v,b){const[w,m,ex,def]=JSON.parse(v);if(addWord(w,m,{ex:ex||'',def:def||''})){b.replaceWith(Object.assign(document.createElement('span'),{className:'dim',textContent:'Defterinde'}));}},
  idea(v,b){const t=$('#say');t.value=b.textContent.replace('…','');t.focus();},
  mic:(v,b)=>listen($('#say'),b),
  newChat(){if(confirm('Bu sohbet silinip boş sayfa açılsın mı?')){S.chat=[];S.testing=false;save();render();}},
  test(){if(!aiReady())return openSettings();if(busy)return;S.chat=[];S.testing=true;if(route.p!=='alex'){location.hash='#alex';setTimeout(()=>send('Merhaba, seviyemi ölçer misin?',1),60);}else send('Merhaba, seviyemi ölçer misin?',1);},
  skipTopic(){closeTopic();save();render();},
  levelUp(){const n=nextLevel();Object.assign(S.profile,{level:n,allTopics:CURRICULUM[n],completedTopics:[],currentTopic:CURRICULUM[n][0],topicHits:0});save();render();},
  async translate(v,b){const t=$('#tr').value.trim();if(!t)return;await working(b,async()=>{const r=(await ai([{role:'user',content:t}],'Translate the Turkish text to natural English. Return ONLY the translation.')).trim();$('#out').innerHTML=`<p class="hand big">${fmt(r)}</p><div class="row"><button class="link" data-a="hear" data-v="${esc(r)}">Dinle</button><button class="link" data-a="toAlex" data-v="${esc(r)}">Alex'e götür</button></div>`;});},
  toAlex(v){go('alex');setTimeout(()=>{$('#say').value=v;grow($('#say'));$('#say').focus();},60);},
  async pron(v,b){const w=$('#pw').value.trim();if(!w)return;await working(b||$('[data-a=pron]'),async()=>{const d=await aiJson(`Word: "${w}"`,'Return ONLY JSON: {"ipa":"/.../","tr":"Turkish meaning","def":"simple English definition","tip":"one short Turkish tip on pronouncing it"}. No markdown.');$('#out').innerHTML=`<p class="hand huge">${esc(w)}</p><p class="mean">${esc(d.ipa)}</p><p><b>${esc(d.tr)}</b></p><p>${esc(d.tip)}</p><div class="row"><button class="link" data-a="hear" data-v="${esc(w)}">Dinle</button><button class="link" data-a="keep" data-v="${esc(JSON.stringify([w,d.tr||d.def,'',d.def]))}">Deftere ekle</button></div>`;speak(w);});},
  pack(v){const k=packs()[v];let n=0;for(const[w,m,more]of k.words)if(!findWord(w)){S.words.push(newWord(w,m,more));n++;}R=null;save();render();toast(`${n} kelime deftere eklendi`);},
  addOne(){if(addWord($('#nw').value,$('#nm').value,{ex:$('#ne').value.trim()})){['#nw','#nm','#ne'].forEach(i=>$(i).value='');$('#nw').focus();R=null;}},
  async fill(v,b){const w=$('#nw').value.trim();if(!w)return toast('Önce kelimeyi yaz');await working(b,async()=>{const d=await aiJson(`Word: "${w}"`,'Return ONLY JSON: {"tr":"Turkish meaning","ex":"short English example sentence"}. No markdown.');$('#nm').value=d.tr||'';$('#ne').value=d.ex||'';});},
  addMany(){importRows($('#many').value.split('\n').map(l=>l.split(/\s+[-–—]\s+|\t|;/)));$('#many').value='';},
  drop(v){const w=S.words.find(x=>x.id==v);if(w&&confirm(`${w.word} silinsin mi?`)){S.words=S.words.filter(x=>x!==w);R=null;save();$('#words').innerHTML=wordList($('#find').value);}},
  flip(){R.open=true;speak(R.q[R.i].word);render();},
  rate(v){schedule(R.q[R.i],+v);if(v>=3)R.ok++;R.i++;R.open=false;bump('w');render();},
  again(){R=null;render();},
  quizType(){Q_TYPE=Q_TYPE==='pick'?'type':'pick';Q=null;render();},
  answer(v){Q.a=v;render();},answerText(){const v=$('#qa').value;if(v.trim())A.answer(v);},nextQ(){Q=null;render();$('#qa')?.focus();},
  readAloud(v,b){if(speaking){hush();b.textContent='Sesli oku';return;}b.textContent='Durdur';speak(textOf(route.s).text,{done:()=>{if(b.isConnected)b.textContent='Sesli oku';}});},
  tool(v){tool=tool===v?'':v;$('#text').className='text'+(tool?' t-'+tool:'');$$('[data-a=tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===tool));if(tool)toast({tr:'Çevirmek istediğin cümleye dokun',hl:'İşaretlemek istediğin cümleye dokun',pen:'Metnin üstüne çiz; kaydırmak için kalemi kapat'}[tool]);},
  wipe(){const id=textId();if(!S.annot[id]?.length)return;if(confirm('Bu metindeki işaretler ve çizimler silinsin mi?')){delete S.annot[id];save();render();}},
  doneReading(){const t=textOf(route.s);S.reading.count++;S.reading.done=[...new Set([...(S.reading.done||[]),t.title])];bump('r');hush();go('oku');toast('Okudun olarak işaretlendi');},
  async ask3(v,b){if(!aiReady())return openSettings();await working(b,async()=>{T=await aiJson('Passage:\n'+textOf(route.s).text,'Create 3 multiple-choice comprehension questions. Return ONLY a JSON array: [{"q":"question","opts":["A","B","C"],"ans":"exact text of the correct option","exp":"short explanation in Turkish"}]. No markdown.');$('#out').innerHTML='<h2>Sorular</h2>'+quizBox(T);});},
  pickQ(v,b){const q=(route.s==='dinle'?L.q[L.i].qs:T)[v],f=b.closest('fieldset');f.querySelectorAll('button').forEach(x=>{x.disabled=true;if(x.dataset.o===q.ans)x.classList.add('ok');});const ok=b.dataset.o===q.ans;if(!ok)b.classList.add('bad');const p=f.querySelector('.redpen');p.hidden=false;p.textContent=(ok?'Doğru! ':'')+(q.exp||(ok?'':'Doğrusu: '+q.ans));},
  async generate(v,b){const lv=$('#gl').value,topic=$('#gt').value.trim()||'günlük hayat';if(!aiReady())return openSettings();await working(b,async()=>{const r=(await ai([{role:'user',content:`Konu: ${topic}\nTür: ${$('#gs').value}\nSeviye: ${lv}\nYaklaşık ${$('#gw').value} kelime. İlk satıra yalnızca kısa bir başlık, sonra metni yaz; paragrafların arasında boş satır bırak. Yalnızca İngilizce yaz, Markdown kullanma.`}],'Sen seviyeye uygun İngilizce okuma metinleri yazan bir öğretmensin.')).trim().split('\n');S.own={title:r[0].replace(/^[#*\s]+|\*+$/g,''),level:lv,text:r.slice(1).join('\n').trim()};write('ea_own',S.own);go('oku','metin');});},
  ownText(){const t=$('#own').value.trim();if(!t)return toast('Önce metni yapıştır');S.own={title:'Kendi metnim',level:'',text:t};write('ea_own',S.own);go('oku','metin');},
  ansL(v){const x=L.q[L.i];L.a=v;if(v===x.ans)L.ok++;heard();render();},
  nextL(){if(LT==='metin')heard();L.i++;L.a=null;hush();render();},relisten(){L=null;render();},
  checkD(){const v=$('#dt').value;if(!v.trim())return toast('Önce duyduğunu yaz');D.a=v;heard();render();},nextD(){D.i++;D.a=null;hush();render();},
  sayIt(v,b){const x=H.q[H.i%H.q.length],box={value:'',style:{}};if(rec)return rec.stop();listen(box,b);if(rec){const end=rec.onend;rec.onend=()=>{end();b.textContent='Söyle, kontrol edelim';if(!box.value||!$('#heard'))return;const a=plain(x.s),h=plain(box.value),miss=a.filter(w=>!h.includes(w));$('#heard').textContent=miss.length?`Duyduğum: ${box.value}. Şunları yeniden dene: ${miss.join(', ')}`:'Her kelimeyi anladım!';};}},
  nextH(){heard();H.i++;hush();render();},
  async signOut(){if(!confirm('Bütün uygulamalardan çıkış yapılsın mı?'))return;await sb.auth.signOut();A.close();toast('Çıkış yapıldı');}
};
function heard(){S.reading.listens=(S.reading.listens||0)+1;bump('l');}
async function working(b,fn){const t=b.textContent;b.disabled=true;b.textContent='Alex bakıyor…';try{await fn();}catch(e){toast(e instanceof SyntaxError?'Cevap okunamadı, yeniden dene':e.message);}finally{b.disabled=false;b.textContent=t;}}
function importRows(rows){
  let n=0,skip=0;
  rows.forEach((r,i)=>{const w=String(r[0]??'').trim().replace(/^["']|["']$/g,''),m=String(r[1]??'').trim().replace(/^["']|["']$/g,'');if(!i&&/^(kelime|word|english|term)/i.test(w))return;if(!w||!m||findWord(w)){if(w)skip++;return;}S.words.push(newWord(w,m));n++;});
  R=null;save();toast(`${n} kelime eklendi${skip?`, ${skip} satır atlandı`:''}`);
}
async function importFile(f){
  if(/\.csv$/i.test(f.name)){const t=await f.text(),l=t.split('\n')[0],d=l.includes('\t')?'\t':l.includes(';')?';':',';return importRows(t.split(/\r?\n/).map(x=>x.split(d)));}
  if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Excel okuyucu yüklenemedi, CSV dene'));document.head.append(s);});
  const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});importRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1}));
}

// ─── Ayarlar, giriş, bulut
function openSettings(){
  const d=$('#settings'),voices=window.speechSynthesis?.getVoices().filter(v=>v.lang.startsWith('en'))||[],cur=localStorage.getItem('ea_voice');
  d.innerHTML=`<div class="head"><h2 tabindex="-1" autofocus>Ayarlar</h2><button class="link" data-a="close">Kapat</button></div>
  ${user?`<p>${esc(user.email)} olarak giriş yaptın. Verilerin hesabında saklanıyor.</p><button class="link" data-a="signOut">Çıkış yap</button>`:sb?`<form id="login"><p>Kitaplığım’daki e-posta ve şifrenle gir, verilerin hesabında saklansın.</p><label for="mail">E-posta</label><input id="mail" class="field" type="email" autocomplete="username" required><label for="pass">Şifre</label><input id="pass" class="field" type="password" autocomplete="current-password" required><button class="btn">Giriş yap</button></form>`:'<p>Hesap bağlantısı kurulamadı. Verilerin bu cihazda duruyor.</p>'}
  <label for="key">Yapay zekâ anahtarı</label><input id="key" class="field" type="password" autocomplete="off" value="${esc(aiKey())}"><p class="dim">Hangisini girersen onunla çalışır: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Gemini</a>, <a href="https://console.groq.com/keys" target="_blank" rel="noopener">Groq</a>, <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">Claude</a> ya da <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">ChatGPT</a>.${aiReady()&&aiOf(aiKey())?` Şu an: ${aiOf(aiKey()).name}.`:''}</p>
  <p id="keyErr" class="redpen" role="alert"></p>
  <label for="voice">Ses</label><select id="voice" class="field"><option value="">Cihazın sesi</option>${voices.map(v=>`<option${v.name===cur?' selected':''}>${esc(v.name)}</option>`).join('')}</select>
  <label class="check"><input type="checkbox" id="auto"${S.reading.autoplay?' checked':''}> Alex'in görevini sesli oku</label>
  <label class="check"><input type="checkbox" id="night"${theme()==='n-dark'?' checked':''}> Koyu sayfa</label>
  <button class="btn" data-a="saveSettings">Kaydet</button>`;
  if(!d.open)d.showModal();
}
A.saveSettings=async(v,b)=>{
  const key=$('#key').value.trim(),old=S.keys.ai;
  if(key!==aiKey()){
    S.keys.ai=key;
    if(key){ // yeni anahtar kaydedilmeden önce kısa bir mesajla denenir
      b.disabled=true;b.textContent='Anahtar deneniyor…';
      try{await ai([{role:'user',content:'Say OK'}],'Reply with OK only.');}
      catch(e){S.keys.ai=old;b.disabled=false;b.textContent='Kaydet';$('#keyErr').textContent=e.message;return;}
    }
  }
  S.reading.autoplay=$('#auto').checked;
  localStorage.setItem('ea_voice',$('#voice').value);setTheme($('#night').checked?'n-dark':'n-light');
  save();A.close();render();toast(aiReady()?`Kaydedildi, Alex ${aiOf(aiKey())?.name||'yapay zekâ'} ile çalışıyor`:'Kaydedildi');
};
const theme=()=>localStorage.getItem('ea_theme')||'';
function setTheme(t){localStorage.setItem('ea_theme',t);document.documentElement.dataset.dark=t==='n-dark'?'1':'';}

// Kitaplığım ve ana sayfayla aynı Supabase projesi: tek giriş hepsinde geçerli.
// Bu anahtar herkese açıktır; verileri supabase/setup.sql içindeki kurallar korur. secret anahtarı ASLA buraya yazma.
const SUPABASE_URL='https://kcktuctinchhkxaaknsa.supabase.co',SUPABASE_KEY='sb_publishable_9hAtzaKU8j53hi6K7GNrkw_cEF3WHEx';
let sb=null,user=null,ready=false,loading=false,change=0,timer;
function markDirty(){try{localStorage.setItem('ea_dirty','1');}catch{}change++;if(!user)return;if(ready){clearTimeout(timer);timer=setTimeout(push,1500);}else pull();}
function cloud(){
  if(!window.supabase)return;
  // Proje değiştiyse eski hesabın işareti geçersizdir
  if(localStorage.getItem('ea_proj')!==SUPABASE_URL){localStorage.removeItem('ea_uid');localStorage.removeItem('ea_sync');localStorage.setItem('ea_proj',SUPABASE_URL);}
  sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
  sb.auth.onAuthStateChange((e,s)=>{
    const was=user?.id;user=s?.user||null;if(user?.id!==was)ready=false;who();
    if(user&&!ready)setTimeout(pull,0); // bu fonksiyonun içinden Supabase çağırmak kilitleyebilir
  });
}
function who(ok){const b=$('#who');b.textContent=user?'Ayarlar':'Giriş yap';b.dataset.warn=user&&ok===false?'1':'';b.title=user?(ok===false?'Kaydedilemedi, yeniden denenecek':user.email):'';}
async function push(){
  clearTimeout(timer);if(!user||!ready)return;
  const sent=change,at=new Date().toISOString();
  try{
    const{error}=await sb.from('user_data').upsert({user_id:user.id,vocab:S.vocab,alex:S.alex,reading:S.reading,learner_profile:S.profile,df_words:S.words,keys:S.keys,
      extra:{learn:read('ea_learn_prog',{}),annot:S.annot,theme:theme(),chat:S.chat},updated_at:at});
    if(error)throw error;
    localStorage.setItem('ea_sync',at);if(sent===change)localStorage.removeItem('ea_dirty');who(true);
  }catch(e){console.warn('Bulut kaydı:',e);who(false);}
}
const join=(a,b)=>{const k=new Set((a||[]).map(w=>w.word.toLowerCase()));return[...(a||[]),...b.filter(w=>!k.has(w.word.toLowerCase()))];};
// Bulut ve cihaz birleşir: cihazda gönderilmemiş değişiklik yoksa bulut, bulut o günden beri değişmediyse
// cihaz geçerli; ikisi de değiştiyse kelimeler birleşir, ilerlemede ileride olan kalır. Başka hesabın verisi karışmaz.
async function pull(){
  if(!user||loading)return;loading=true;const id=user.id;
  try{
    const{data:d,error}=await sb.from('user_data').select('*').eq('user_id',id).maybeSingle();
    if(error)throw error;if(user?.id!==id)return;
    const owner=localStorage.getItem('ea_uid'),foreign=!!owner&&owner!==id,dirty=!foreign&&(!owner||localStorage.getItem('ea_dirty')==='1');
    const same=!!d&&owner===id&&+new Date(d.updated_at)===+new Date(localStorage.getItem('ea_sync')||0);
    if(foreign){Object.assign(S,{vocab:[],alex:{...ALEX0},reading:{count:0,wordsSaved:0},keys:{...KEYS0},profile:null,words:[],annot:{},chat:[],own:null});localStorage.removeItem('ea_learn_prog');localStorage.removeItem('ea_own');}
    if(d&&!(dirty&&same)){
      const x=d.extra||{};
      if(dirty){
        S.vocab=join(d.vocab,S.vocab);S.words=join(d.df_words,S.words);
        if((d.alex?.xp||0)>=S.alex.xp)S.alex={...S.alex,...d.alex};
        const l=S.reading,c=d.reading||{};S.reading={...l,...c};
        ['count','wordsSaved','listens'].forEach(k=>{S.reading[k]=Math.max(l[k]||0,c[k]||0);});
        S.reading.done=[...new Set([...(c.done||[]),...(l.done||[])])];
        if(l.day&&(!c.day||l.day.d>c.day.d)){S.reading.day=l.day;S.reading.streak=l.streak;}
        S.profile=S.profile||d.learner_profile||null;
        S.keys={...d.keys,...Object.fromEntries(Object.entries(S.keys).filter(x=>x[1]))};
        write('ea_learn_prog',{...read('ea_learn_prog',{}),...x.learn});
        S.annot={...x.annot,...S.annot};if(!S.chat.length)S.chat=x.chat||[];
      }else{
        S.vocab=d.vocab||[];S.words=d.df_words||[];S.alex={...S.alex,...d.alex};S.reading={...S.reading,...d.reading};
        S.profile=d.learner_profile||null;S.keys={...S.keys,...d.keys};write('ea_learn_prog',x.learn||{});S.annot=x.annot||{};S.chat=x.chat||[];
      }
      if(x.theme!==undefined&&!(dirty&&theme()))setTheme(x.theme);
    }
    const moved=joinLists();
    localStorage.setItem('ea_uid',id);if(d)localStorage.setItem('ea_sync',d.updated_at);
    store();ready=true;R=Q=null;
    if(!d||dirty||moved){localStorage.setItem('ea_dirty','1');await push();}else{localStorage.removeItem('ea_dirty');who(true);}
    if(!document.activeElement?.matches('input,textarea')&&!busy)render();
    if($('#settings').open&&!$('#key')?.value)openSettings();
  }catch(e){who(false);console.warn('Bulut okuma:',e);toast('Hesabındaki veriler okunamadı, yeniden denenecek');}
  finally{loading=false;}
}
addEventListener('online',()=>{if(user&&localStorage.getItem('ea_dirty')==='1')ready?push():pull();});

// ─── Çizim ve olaylar
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{t.hidden=true;},3200);}
const grow=t=>{if(t.scrollHeight){t.style.height='auto';t.style.height=Math.min(t.scrollHeight,160)+'px';}};
const toEnd=()=>scrollTo(0,document.body.scrollHeight);
function render(){
  $('#pop')?.remove();
  $('#page').innerHTML=V[route.p]();$('#page').dataset.p=route.p;
  $$('nav a').forEach(a=>{const on=a.hash==='#'+route.p;on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});
  setupInk();
}
function onRoute(){
  const[p,...s]=location.hash.slice(1).split('/');hush();rec?.stop();
  const same=route.p===p;route={p:V[p]?p:'bugun',s:s.join('/')};
  if(!same||route.s!=='tekrar')R=null;
  tool='';T=null;render();route.p==='alex'&&!route.s&&S.chat.length?toEnd():scrollTo(0,0);
}
addEventListener('hashchange',onRoute);
addEventListener('resize',()=>{if($('#ink'))setupInk();});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');
  if(!e.target.closest('#pop'))$('#pop')?.remove();
  if(b){e.preventDefault();A[b.dataset.a](b.dataset.v,b);return;}
  const s=e.target.closest('.sen');if(!s)return;
  if(tool==='hl'){const i=+s.dataset.i,l=S.annot[textId()]??=[],at=l.findIndex(a=>a.type==='hl'&&a.i===i);at<0?l.push({type:'hl',i}):l.splice(at,1);s.classList.toggle('hl');save();}
  else if(tool==='tr'){const t=s.textContent.trim();if(!aiReady())return openSettings();const p=bubble(s,'<p class="dim">Çeviriyorum…</p>');ai([{role:'user',content:t}],'Translate the English sentence to natural Turkish. Return ONLY the translation.').then(r=>{if(p.isConnected)bubble(s,`<p>${esc(r.trim())}</p>`);}).catch(x=>{if(p.isConnected)bubble(s,`<p>${esc(x.message)}</p>`);});}
  else if(e.target.tagName==='I')wordPop(e.target);
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='ask')send($('#say').value);
  if(e.target.id==='login')signIn(e.target);
});
async function signIn(f){
  const b=f.querySelector('.btn');b.disabled=true;
  const{error}=await sb.auth.signInWithPassword({email:$('#mail').value.trim(),password:$('#pass').value}).catch(error=>({error}));
  b.disabled=false;
  if(error)return toast(error.message==='Invalid login credentials'?'E-posta ya da şifre yanlış':'Giriş yapılamadı: '+error.message);
  A.close();toast('Giriş yapıldı');
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing)return;
  if(e.target.id==='say'&&!e.shiftKey){e.preventDefault();send(e.target.value);}
  const a=e.target.dataset?.enter;if(a){e.preventDefault();A[a]();}
});
document.addEventListener('input',e=>{
  if(e.target.id==='say')grow(e.target);
  if(e.target.id==='find')$('#words').innerHTML=wordList(e.target.value);
});
document.addEventListener('change',e=>{
  const c=e.target.dataset?.c;
  if(c==='speed'){S.reading.speed=+e.target.value;save();}
  if(c==='ltype'){LT=e.target.value;L=null;hush();render();}
  if(e.target.id==='file'&&e.target.files[0]){importFile(e.target.files[0]).catch(x=>toast(x.message));e.target.value='';}
});

load();S.own=read('ea_own',null);if(joinLists())save();
setTheme(theme());cloud();who();onRoute();
