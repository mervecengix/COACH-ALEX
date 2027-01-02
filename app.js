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
const S={vocab:[],alex:{...ALEX0},reading:{count:0,wordsSaved:0},keys:{...KEYS0},profile:null,words:[],annot:{},chat:[],videos:[]};
function load(){
  S.vocab=read('ea_v',[]);S.alex={...S.alex,...read('ea_a',{})};S.reading={...S.reading,...read('ea_r',{})};
  S.keys={...S.keys,...read('ea_k',{})};S.profile=read('ea_lp',null);S.words=read('ea_df',[]);S.annot=read('ea_annot',{});S.chat=read('ea_chat',[]);S.videos=read('ea_vid',[]);
}
function store(){
  write('ea_v',S.vocab);write('ea_a',S.alex);write('ea_r',S.reading);write('ea_k',S.keys);write('ea_lp',S.profile);
  write('ea_df',S.words);write('ea_annot',S.annot);write('ea_chat',S.chat);write('ea_vid',S.videos);
}
function save(){store();markDirty();}
// Eski kayıtları yeni düzene getirir, hiçbir şeyi silmez: "My Words" listesi bahçeye taşınır,
// kelimelere büyüme basamağı, seviyeye günlük konular verilir. Değişiklik sayısını döndürür.
function upgrade(){
  let n=0;
  for(const v of S.vocab){
    if(v.moved||!v.word)continue;
    v.moved=true;n++;
    if(!findWord(v.word))S.words.push(newWord(v.word,v.tr||v.def,{def:v.tr?v.def:'',ex:v.ex}));
  }
  for(const w of S.words)if(w.stage===undefined){w.stage=w.interval>=14?FLOWER:Math.min(3,w.repetitions||0);n++;}
  const p=S.profile,all=CURRICULUM[p?.level];
  if(all&&p.allTopics?.[0]!==all[0]){p.oldTopics=[...(p.oldTopics||[]),...(p.completedTopics||[])];Object.assign(p,{allTopics:all,completedTopics:[],currentTopic:all[0],topicHits:0});n++;}
  return n;
}
const findWord=w=>S.words.find(x=>x.word.toLowerCase()===w.trim().toLowerCase());
const newWord=(word,meaning,more={})=>({id:Date.now()+Math.random(),word:word.trim(),meaning:(meaning||'').trim(),ef:2.5,interval:1,repetitions:0,stage:0,due:Date.now(),lastReview:null,...more});
function addWord(word,meaning,more){
  if(!word.trim())return toast('Önce kelimeyi yaz'),false;
  if(findWord(word))return toast('Bu kelime bahçende var'),false;
  const w=plant(word,meaning,more);if(w.meaning)toast(`${w.word} bahçene ekildi`);else sow(w);return true;
}
// Bilinmeyen kelimeyi tohum olarak eker
function plant(word,meaning,more){
  const w=newWord(word,meaning,{...more,...(route.p==='video'&&player?{vid:route.s,at:now()}:{})});S.words.push(w);
  S.reading.known=(S.reading.known||[]).filter(k=>k!==w.word.toLowerCase());
  bump('k');return w;
}
const setKnown=w=>{w=w.toLowerCase();S.reading.known=[...new Set([...(S.reading.known||[]),w])];};
const isKnown=w=>(S.reading.known||[]).includes(w.toLowerCase());
const due=()=>S.words.filter(w=>w.meaning&&w.due<=Date.now());
// Kelime yapay zekâyı beklemeden ekilir. Anlamı gelene kadar tekrarda sorulmaz; cevap gelmezse site kendisi yeniden dener.
const mean=w=>w.meaning||(w.no?'anlamını bulamadım':'anlamı yolda');
let filling=false,fillAt=0,fillGap=3e4,fillTimer;
function sow(w){
  const f=lookup(w.word);if(f&&!w.tap){w.meaning=f[1];save();toast(`${w.word}: ${w.meaning}`);return;}
  save();toast(aiReady()?`${w.word} bahçene ekildi, anlamına bakıyorum`:`${w.word} bahçene ekildi. Anlamını Kelimeler sayfasında yazabilirsin`);
  fillAt=0;fillWords();
}
async function fillWords(){
  if(filling||!aiReady()||Date.now()<fillAt)return;
  const l=S.words.filter(w=>!w.meaning&&!w.no).slice(0,10);if(!l.length)return;
  filling=true;clearTimeout(fillTimer);let again=0;
  try{
    const d=await aiJson(JSON.stringify(l.map((w,i)=>({i,heard:w.word,...(w.ctx?{context:w.ctx}:{})}))),'A Turkish learner saved these English words or expressions. The spelling may be wrong, fix it. If context is given, give the meaning used there, and if the word is part of a phrasal verb or fixed expression there, use the whole expression. Return ONLY a JSON array with one item for each: [{"i":number from the input,"w":"the word or expression in base form","tr":"short Turkish meaning","def":"simple English definition, one sentence","ex":"short everyday example sentence"}]. If one is not English or is a name, use "w":"". No markdown.');
    const told=[];
    l.forEach((old,i)=>{
      const w=S.words.find(x=>x.id===old.id),x=d.find(x=>x.i===i);if(!w||w.meaning)return;
      if(!x?.w||!x.tr){if(x&&!x.w&&w.tap)S.words=S.words.filter(y=>y!==w);else w.no=1;told.push(`${w.word}: anlamını bulamadım, yazılışına bir bak`);return;}
      const same=findWord(x.w);delete w.ctx;delete w.tap;
      if(same&&same!==w){same.due=Date.now();S.words=S.words.filter(y=>y!==w);caught=caught.map(y=>y===w?same:y);told.push(`${same.word}: ${mean(same)}. Tekrar listene aldım`);return;}
      Object.assign(w,{word:x.w,meaning:x.tr,def:x.def||'',ex:w.ex||x.ex||''});told.push(`${w.word}: ${w.meaning}`);
    });
    save();if(told.length)toast(told.slice(0,3).join(', '));again=1;fillGap=3e4;fillAt=0;
  }catch(e){ // 30 saniye, 1, 2, 4... en çok 10 dakika arayla
    console.warn('Anlam aranıyor:',e);fillAt=Date.now()+fillGap;fillTimer=setTimeout(fillWords,fillGap+50);fillGap=Math.min(fillGap*2,6e5);
  }
  filling=false;showWords();if(again)fillWords();
}
// Sayfanın tamamını çizmeden (video durmasın diye) kelime listelerini tazeler
function showWords(){
  if($('#vc')&&thisVideo())$('#vc').innerHTML=caughtHtml(thisVideo());
  if(route.p==='kelimeler'&&$('#words')&&!$('#words').contains(document.activeElement))$('#words').innerHTML=wordList($('#find')?.value||'',route.s==='ogrendim');
}

// ─── Tohumdan çiçeğe. Doğru cevapta bir basamak büyür, yanlışta olduğu yerde kalır.
// WAIT: o basamağa gelen kelime kaç gün sonra yeniden sorulur. Çiçek açan kelime "öğrendim" listesine geçer.
const STAGES=['Tohum','Filiz','Fidan','Tomurcuk','Çiçek'],WAIT=[0,1,2,4,14],FLOWER=4;
function schedule(w,q){
  w.stage=q>=5?Math.min(FLOWER,w.stage+1):w.stage;
  w.repetitions=q<3?0:(w.repetitions||0)+1;
  w.interval=q<5?(q<3?0:1):w.stage===FLOWER?WAIT[FLOWER]-2+(Math.random()*5|0):WAIT[w.stage];
  w.due=Date.now()+(w.interval?w.interval*DAY:6e5);w.lastReview=Date.now();
}
const drawing=n=>`<svg class="plant" viewBox="0 0 48 56" aria-hidden="true"><path class="soil" d="M5 50q19-6 38 0"/>${[
  '<ellipse class="seed" cx="24" cy="43" rx="5" ry="4"/>',
  '<path d="M24 48V35"/><path class="leaf" d="M24 36q-10 0-11-9 10 0 11 9zM24 36q9-1 10-10-10 1-10 10z"/>',
  '<path d="M24 48V20"/><path class="leaf" d="M24 41q-12 0-13-10 12 0 13 10zM24 35q11-1 12-11-12 1-12 11zM24 24q-8-1-8-9 8 1 8 9z"/>',
  '<path d="M24 48V20"/><path class="leaf" d="M24 43q-12 0-13-10 12 0 13 10zM24 37q11-1 12-11-12 1-12 11z"/><path class="bud" d="M24 23q-8-7 0-17 8 10 0 17z"/>',
  '<path d="M24 48V24"/><path class="leaf" d="M24 45q-12 0-13-10 12 0 13 10zM24 40q11-1 12-11-12 1-12 11z"/><g class="petal"><circle cx="24" cy="8" r="6"/><circle cx="32" cy="14" r="6"/><circle cx="29" cy="23" r="6"/><circle cx="19" cy="23" r="6"/><circle cx="16" cy="14" r="6"/></g><circle class="eye" cx="24" cy="16" r="5"/>'][n]}</svg>`;
// Anahtar yokken de çalışan küçük sözlük: hazır paketler ve günlük ifadeler
let dict=null;
function lookup(w){
  dict??=new Map([...LISTEN_WORDS.map(x=>[x.w,x.m]),...packs().flatMap(k=>k.words)].map(([a,b])=>[a.toLowerCase(),[a,b]]));
  w=w.toLowerCase();
  for(const t of [w,w.replace(/s$/,''),w.replace(/(ed|es|ing)$/,''),w.replace(/(ed|ing)$/,'e'),w.replace(/ies$|ied$/,'y')])if(dict.has(t))return dict.get(t);
}

// Günlük ders: w tekrar, k yeni kelime, a Alex mesajı, r okuma, l dinleme
function dayLog(){const d=S.reading.day;return d?.d===today()?d:{d:today(),w:0,k:0,a:0,r:0,l:0};}
function bump(k){
  const d=dayLog();
  if(S.reading.day?.d!==d.d){
    const y=new Date(Date.now()-DAY).toLocaleDateString('sv');
    S.reading.streak=S.reading.day?.d===y?(S.reading.streak||1)+1:1;
  }
  d[k]=(d[k]||0)+1;S.reading.day=d;save();
}

// ─── Yapay zekâ. Ayarlardaki tek kutuya hangi anahtar girilirse o servis kullanılır; servis anahtarın başından anlaşılır.
// Bir model kapatılırsa yalnızca `model` satırı değişir.
const openaiLike=(name,url,model,more)=>({name,
  req:(key,sys,msgs,stream)=>[url,{Authorization:'Bearer '+key},{model,messages:[{role:'system',content:sys},...msgs.map(({role,content})=>({role,content}))],stream,max_completion_tokens:msgs.some(m=>m.long)?3500:2048,reasoning_effort:'low',...more}],
  text:d=>(d.choices?.[0]?.delta||d.choices?.[0]?.message)?.content});
const AIS=[
  [/^gsk_/,openaiLike('Groq','https://api.groq.com/openai/v1/chat/completions','openai/gpt-oss-120b',{include_reasoning:false})],
  [/^sk-ant-/,{name:'Claude',
    req:(key,sys,msgs,stream)=>['https://api.anthropic.com/v1/messages',{'x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      {model:'claude-haiku-5-5',max_tokens:4096,system:sys,messages:msgs.map(({role,content})=>({role,content})),stream,output_config:{effort:'low'}}],
    text:d=>{if((d.stop_reason||d.delta?.stop_reason)==='refusal')throw new Error('Claude bu mesaja cevap vermedi, başka türlü yaz');return d.delta?.text||d.content?.filter(x=>x.type==='text').map(x=>x.text).join('');}}],
  [/^(AIza|AQ\.)/,{name:'Gemini',video:true,models:['gemini-3.5-flash-lite','gemini-3.8-flash'], // ilki en hızlısı, yoğunsa öteki; videoda sıra tersine döner
    req:(key,sys,msgs,stream,model)=>['https://generativelanguage.googleapis.com/v1beta/models/'+model+':'+(stream?'streamGenerateContent?alt=sse':'generateContent'),{'x-goog-api-key':key},
      {systemInstruction:{parts:[{text:sys}]},contents:msgs.map(m=>({role:m.role==='user'?'user':'model',parts:[...(m.video?[{file_data:{file_uri:m.video}}]:[]),{text:m.content}]})),generationConfig:{maxOutputTokens:msgs.some(m=>m.long)?8192:4096,thinkingConfig:{thinkingLevel:/lite/.test(model)?'minimal':'low'},...(msgs.some(m=>m.video)?{mediaResolution:'MEDIA_RESOLUTION_LOW'}:{})}}],
    text:d=>d.candidates?.[0]?.content?.parts?.filter(x=>!x.thought).map(x=>x.text||'').join('')}],
  [/^sk-/,openaiLike('ChatGPT','https://api.openai.com/v1/chat/completions','gpt-5.4-mini')]
];
const aiKey=()=>S.keys.ai??S.keys.groq??'',aiOf=key=>AIS.find(([re])=>re.test(key))?.[1],aiReady=()=>!!aiKey();
let slow=1,patience=8e3; // patience: bu süre içinde ses çıkmazsa öteki modele geçilir
async function ai(msgs,sys,onText){
  const key=aiKey(),api=aiOf(key);
  if(!key)throw new Error('Önce ayarlardan yapay zekâ anahtarını gir');
  if(!api)throw new Error('Bu anahtar tanınmadı. Claude, Gemini, ChatGPT ya da Groq anahtarı gir');
  const long=msgs.some(m=>m.long),models=long&&api.models?[...api.models].reverse():api.models||[''];let res;
  // Yoğunluk geçicidir: önce varsa öteki model, sonra kısa aralarla yeniden denenir
  for(const[i,wait]of[0,models[1]?0:1500,2500,4000].entries()){
    if(wait)await new Promise(ok=>setTimeout(ok,wait*slow));
    const[url,headers,body]=api.req(key,sys,msgs,!!onText,models[i%models.length]);
    const stop=new AbortController(),late=models[1]&&!long&&i<3?setTimeout(()=>stop.abort(),patience):0;
    res=await fetch(url,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body),signal:stop.signal}).catch(()=>{
      if(stop.signal.aborted)return null;
      throw Object.assign(new Error(api.name+' servisine ulaşılamadı, internetini kontrol et'),{later:1});
    });
    clearTimeout(late);if(!res)continue;
    if(res.status<500&&!(res.status===429&&models[1]&&!i))break;
  }
  if(!res.ok){
    const m=(await res.json().catch(()=>({}))).error?.message||'';console.warn(api.name,res.status,m);
    throw Object.assign(new Error(res.status>=500?`${api.name} şu an çok yoğun. Birkaç dakika sonra yeniden dene`:res.status===401||res.status===403||/api key/i.test(m)?`${api.name} anahtarı kabul edilmedi, ayarlardan kontrol et`:/credit|quota|billing/i.test(m)?`${api.name} kullanım hakkın şimdilik dolmuş, daha sonra yeniden dene`:res.status===429?`${api.name} sınırı doldu, biraz sonra yeniden dene`:`${api.name} cevap veremedi, biraz sonra yeniden dene (${res.status})`),{busy:res.status>=500,later:res.status>=500||res.status===429});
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
const aiJson=async(msg,sys,more)=>{const t=await ai([{role:'user',content:msg,...more}],sys);return JSON.parse(t.replace(/```json|```/g,'').trim());};

// ─── Ses
// iPhone notları: cancel()'dan hemen sonra gelen speak() yutulabilir; mikrofon açıkken ses çıkmaz;
// başlamayan konuşma haber vermez, bu yüzden başladı mı diye bakılır ve bir kez yeniden denenir.
let speaking=null,speakTimer;
function speak(text,{rate=S.reading.speed||.9,done}={}){
  const synth=window.speechSynthesis;if(!synth){toast('Bu tarayıcı sesli okuyamıyor');done?.();return;}
  const wait=rec?400:synth.speaking||synth.pending?120:0;
  if(rec)try{rec.abort();}catch{}
  hush();const job=speaking={done};
  const end=()=>{if(speaking!==job)return;clearTimeout(speakTimer);speaking=null;done?.();};
  const start=again=>{
    if(speaking!==job)return;
    const u=job.u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;let on=false;
    const v=synth.getVoices().find(v=>v.name===localStorage.getItem('ea_voice'));if(v&&!again)u.voice=v;
    u.onstart=()=>{on=true;};u.onend=()=>{if(job.u===u)end();};u.onerror=()=>{if(job.u===u&&on)end();};
    synth.resume();synth.speak(u);
    speakTimer=setTimeout(()=>{
      if(on||speaking!==job||synth.speaking&&!again)return;
      job.u=null;synth.cancel();
      if(!again)return void setTimeout(()=>start(true),150);
      end();toast('Ses başlamadı. Telefonun sesini ve sessiz modunu kontrol et, sonra yeniden dokun');
    },1800);
  };
  wait?setTimeout(start,wait):start();
}
function hush(){const j=speaking;speaking=null;clearTimeout(speakTimer);const y=window.speechSynthesis;if(y?.speaking||y?.pending)y.cancel();j?.done?.();}
// Mikrofon düğmesi: sönük, açılıyor, dinliyor. "Dinliyorum" ancak tarayıcı gerçekten dinlemeye başlayınca yazar.
const micBtn=(act,label,show)=>`<button type="button" class="mic${show?' wide':''}" data-a="${act}" data-l="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg><span role="status">${show?label:''}</span></button>`;
function micState(b,st){
  const l=b.dataset.l,t={open:'Açılıyor…',on:'Dinliyorum…'}[st];
  st?b.dataset.s=st:delete b.dataset.s;b.setAttribute('aria-label',st?'Dinlemeyi bitir':l);
  b.querySelector('span').textContent=t||(b.classList.contains('wide')?l:'');
}
let rec=null;
function listen(input,btn,{once,heard,after}={}){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast('Mikrofon için Chrome ya da Safari gerekli');
  // Safari bazen bittiğini haber vermez; düğme yanık kalmasın
  if(rec){const old=rec;try{old.stop();}catch{}setTimeout(()=>old.finish(),1500);return;}
  hush();
  const me=rec=new SR();let err='',late;
  me.lang='en-US';me.continuous=!once;me.interimResults=true;
  const before=input.value?input.value.trim()+' ':'';
  me.finish=()=>{if(me.over)return;me.over=true;clearTimeout(late);if(rec===me)rec=null;micState(btn,'');if(err)toast(err);after?.(input.value);};
  me.onstart=()=>{if(me.over)return;micState(btn,'on');clearTimeout(late);late=setTimeout(()=>{err='Seni duyamadım. Mikrofona biraz yaklaşıp yeniden dene';try{me.abort();}catch{}me.finish();},12000);};
  me.onresult=e=>{if(me.over)return;clearTimeout(late);input.value=before+[...e.results].map(r=>r[0].transcript).join('');grow(input);heard?.(input.value);};
  me.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed')err='Mikrofon izni kapalı. Safari\'de adres çubuğundaki menüden siteye mikrofon izni ver';else if(e.error==='no-speech')err='Seni duyamadım, yeniden dene';else if(e.error!=='aborted')err='Mikrofon açılamadı, yeniden dene';};
  me.onend=me.finish;
  micState(btn,'open');late=setTimeout(()=>{err='Mikrofon açılamadı, sayfayı yenileyip yeniden dene';try{me.abort();}catch{}me.finish();},8000);
  try{me.start();}catch{err='Mikrofon açılamadı, yeniden dene';me.finish();}
}

// ─── Coach Alex
const growing=()=>S.words.filter(w=>w.stage<FLOWER).sort((a,b)=>a.due-b.due).slice(0,8).map(w=>w.word);
const PROMPT=()=>{
  const p=S.profile,g=growing(),kn=(S.reading.known||[]).slice(-25);
  return `Sen Alex'sin, öğrencinin İngilizcesi çok iyi olan yakın arkadaşı. Kanka gibi sıcak, rahat ve açık sözlü konuşursun ama cıvıtmazsın: abartılı argo, küfür, emoji yağmuru, yapay coşku ve ders anlatan hoca havası yok. Saygılısın, dinlersin, arada hafif espri yaparsın.
Öğrencinin seviyesi ${p?.level||'A2-B1'}.${p?.currentTopic?` Bu aralar konu: ${p.currentTopic}.`:''}

Nasıl konuşursun:
- Sohbet kısmını seviyeye uygun, kısa, günlük İngilizceyle yaz. İnsanların gerçekten kullandığı dili kullan: bol phrasal verb ve kalıp ifade, kısaltmalar (I'm, gonna yerine göre). Her cevapta en az bir phrasal verb geçsin.
- Açıklamaları kısa ve samimi Türkçeyle yap.
- Dil bilgisi dersi verme. Terim kullanma (present perfect, clause gibi). Yalnızca anlamı bozan ya da kulağı tırmalayan hataları düzelt, en çok 2 tane. Cümle anlaşılıyorsa ve doğalsa dokunma.
- Sohbeti sen sürükle. Öğrencinin konu bulmasını bekleme: her seferinde kendi önerini, sorunu, küçük bir senaryoyu ya da yeni bir ifadeyi sen getir. Aynı soruyu ve konuyu tekrarlama.${g.length?`
- Öğrencinin öğrenmekte olduğu kelimeler: ${g.join(', ')}. Her cevapta bunlardan birini ya da ikisini doğal biçimde kullan ya da ona kullandır.`:''}${kn.length?`
- Bunları zaten biliyor, yeni ifade diye verme: ${kn.join(', ')}.`:''}

Öğrenci cümlesine Türkçe kelime karıştırırsa, bir kelimeyi sorarsa ya da bilmediğini belli ederse o kelimenin İngilizcesini 🌱 satırına yaz.
Bir kuralı özellikle sorarsa en çok 2 cümle Türkçe açıkla, günlük hayattan 2 örnek ver.

TAM OLARAK bu sırayla ve bu etiketlerle yaz, gerekmeyen satırı hiç yazma:
Önce etiketsiz 1-3 cümle sohbet (İngilizce).
📝 Düzeltmeler: her hata ayrı satırda: öğrencinin yazdığı yanlış kelimeler → doğrusu — kısa, samimi Türkçe neden. Yalnızca yanlış olan 1-4 kelimeyi al, cümlenin tamamını asla yazma. Hata yoksa: Hata yok
🌱 Bilmediğin: İngilizce kelime ya da ifade — Türkçe anlamı — kısa İngilizce örnek (yalnızca yukarıdaki durumda, her biri ayrı satırda)
💡 Yeni ifade: günlük bir phrasal verb ya da kalıp — Türkçe anlamı — kısa İngilizce örnek
⭐ Puan: N/10 (öğrencinin son İngilizce cevabının anlaşılırlığı ve doğallığı; İngilizce yazmadıysa bu satırı yazma)
❓ Görev: sohbeti ilerleten tek soru ya da küçük bir meydan okuma, İngilizce

Markdown, tablo ve başlık kullanma.`;};
const OPEN='(Sohbeti sen başlat. Selam verip benden konu bekleme: bugün için günlük hayattan ilginç bir konu ya da küçük bir senaryo öner ve beni konuşturacak bir soru sor. Düzeltme ve puan yazma.)';
const SWITCH='(Konuyu değiştir. Yepyeni, günlük hayattan bir öneriyle gel ve bir soru sor. Düzeltme ve puan yazma.)';
const TEST=`Sen bir İngilizce seviye tespit uzmanısın. Öğrenciye birer birer 4 kısa soru sor: günlük rutin (A2), işte ya da okulda yaşadığı bir zorluk (B1), uzaktan çalışmanın iyi ve kötü yanları (B2), şehrinde neyi değiştirirdi (B1-B2). Her mesajda kısa Türkçe bir cümle ve tek İngilizce soru yaz. Markdown kullanma. Dördüncü cevaptan sonra yalnızca şu satırı yaz:
RESULT:{"level":"A2, B1, B2 ya da C1","strengths":"Türkçe, kısa","weaknesses":"Türkçe, kısa","summary":"Türkçe 2 cümle"}`;
const TAGS={
  corr:/^[ \t*]*📝\s*\**\s*Düzeltme(?:ler)?\**\s*[:—-]?\**/m,
  word:/^[ \t*]*💡\s*\**\s*(?:Yeni ifade|İfade|Bugünün kelimesi|Kelime)\**\s*[:—-]?\**/m,
  fresh:/^[ \t*]*🌱\s*\**\s*(?:Bilmediğin(?: kelime(?:ler)?)?)?\**\s*[:—-]?\**/m,
  score:/^[ \t*]*⭐/m,
  task:/^[ \t*]*❓\s*\**\s*(?:Görev\**\s*[:—-]?\**)?/m
};
function parseAlex(txt){
  const f=Object.entries(TAGS).map(([k,re])=>{const m=re.exec(txt);return m&&{k,at:m.index,from:m.index+m[0].length};}).filter(Boolean).sort((a,b)=>a.at-b.at);
  const o={main:(f.length?txt.slice(0,f[0].at):txt).trim(),corr:null,word:null,fresh:null,score:null,task:null,fixes:[]};
  f.forEach((x,i)=>{o[x.k]=txt.slice(x.from,f[i+1]?.at??txt.length).trim()||null;});
  const n=parseInt(o.score?.match(/(\d+)(?:[.,]\d+)?\s*\/\s*10/)?.[1],10);o.score=n>=1&&n<=10?n:null;
  if(o.corr&&/^\W*hata yok/i.test(o.corr))o.corr=null;
  for(const l of (o.corr||'').split('\n')){
    const m=l.match(/^[\s•*-]*["'“‘]?(.+?)["'”’]?\s*(?:→|->|=>)\s*["'“‘]?(.+?)["'”’]?(?:\s+[—–-]\s+(.*))?$/);
    if(m)o.fixes.push({bad:m[1],good:m[2],why:m[3]||''});else if(l.trim())o.fixes.push({why:l.trim()});
  }
  o.news=(o.fresh||'').split('\n').map(l=>l.replace(/^[\s•*-]+/,'').split(/\s+[—–-]\s+/)).filter(x=>x[0]&&x[1]&&x[0].length<40);
  return o;
}
// Öğrencinin cümlesinde yanlış yeri çizip doğrusunu üstüne yazar. Düzeltme uzunsa üstüne sığmaz:
// yalnızca altı çizilir, doğrusu aşağıdaki kırmızı notta okunur
function marked(text,fixes=[]){
  const spots=[];
  for(const f of fixes){
    if(!f.bad)continue;
    const m=new RegExp('(?<![\\p{L}\\d])'+f.bad.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\d])','iu').exec(text);
    if(m&&!spots.some(s=>m.index<s.to&&m.index+m[0].length>s.at))spots.push({at:m.index,to:m.index+m[0].length,good:f.good});
  }
  spots.sort((a,b)=>a.at-b.at);let out='',i=0;
  for(const s of spots){const was=esc(text.slice(s.at,s.to));out+=esc(text.slice(i,s.at))+(Math.max(s.good.length,was.length)>22?`<u>${was}</u>`:`<span class="fix"><ins>${esc(s.good)}</ins><del>${was}</del></span>`);i=s.to;}
  return{html:out+esc(text.slice(i)),n:spots.length};
}
function chatHtml(){
  let h='';
  S.chat.forEach((m,i)=>{
    if(m.hide)return;
    if(m.role==='user'){
      const next=S.chat[i+1],p=next?.role==='assistant'&&!next.test?parseAlex(next.content):null,k=marked(m.content,p?.fixes);
      h+=`<div class="mine${k.n?' has':''}">${p?.score?`<span class="score">${p.score}/10</span>`:''}<span class="me">${k.html}</span></div>`;
    }else if(m.note)h+=`<p class="redpen">${esc(m.content)}</p>`;
    else if(m.test)h+=`<p class="alex">${fmt(m.content)}</p>`;
    else h+=answerHtml(parseAlex(m.content));
  });
  return h;
}
function answerHtml(p){
  const[w,tr,ex]=(p.word||'').split('\n')[0].split(/\s+[—–-]\s+/),why=p.fixes.filter(f=>f.why||f.bad);
  return `${p.main?`<p class="alex tap">${taps(p.main)}</p>`:''}
  ${why.length?`<div class="redpen">${why.map(f=>`<p>${f.good?`<b>${esc(f.good)}</b>${f.why?': ':''}`:''}${esc(f.why)}</p>`).join('')}</div>`:''}
  ${w?`<div class="note"><b>Bunu biliyor muydun?</b><p class="hand"><mark>${esc(w)}</mark>${tr?`: ${esc(tr)}`:''}</p>${ex?`<p class="tap">${taps(ex)}</p>`:''}${tr&&!findWord(w)&&!isKnown(w)?know([w,tr,ex||'']):''}</div>`:''}
  ${p.news.length?`<div class="note"><b>Bahçene ekildi</b>${p.news.map(x=>`<p class="hand">${drawing(0)}${esc(x[0])}: ${esc(x[1])}</p>`).join('')}</div>`:''}
  ${p.task?`<div class="note"><b>Sıra sende</b><p class="tap">${taps(p.task)}</p></div>`:''}`;
}
// Dokunulabilir kelimeler: bilinmeyene dokununca anlamı çıkar ve bahçeye ekilir
const taps=(t,mine)=>t.replace(/\*\*/g,'').split(/(\p{L}[\p{L}'’-]*)/u).map((w,i)=>i%2?`<i${mine?.has(w.toLowerCase())?' class="mine-w"':''}>${esc(w)}</i>`:esc(w).replace(/\n/g,'<br>')).join('');
const know=v=>`<div class="row know"><button class="link" data-a="keep" data-v="${esc(JSON.stringify(v))}">Bilmiyordum, ek</button><button class="link soft" data-a="known" data-v="${esc(v[0])}">Biliyorum</button></div>`;
// Kelime sohbette doğru kullanılırsa ve sırası geldiyse o da büyür
function growUsed(text,fixes){
  const bad=fixes.map(f=>f.bad||'').join(' ').toLowerCase(),up=[];
  for(const w of due()){
    const[a,...b]=w.word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&').split(' '),re=new RegExp(`(?<!\\p{L})${a.replace(/e$/,'')}(?:e|s|es|d|ed|ing)?${b.length?' (?:\\S+ )?'+b.join(' '):''}(?!\\p{L})`,'iu');
    if(re.test(text)&&!re.test(bad)){schedule(w,5);up.push(`${w.word}: ${STAGES[w.stage]}`);}
  }
  if(up.length)toast('Doğru kullandın, büyüdü! '+up.slice(0,3).join(', '));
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
  follow=true;toEnd();
  try{
    const ctx=S.chat.filter(m=>!m.note).slice(-16).map(({role,content})=>({role,content}));
    while(ctx[0]?.role==='assistant')ctx.shift();
    const full=await ai(ctx,test?TEST:PROMPT(),t=>{if(live()){live().innerHTML=test?`<p class="alex">${fmt(t.replace(/RESULT:[\s\S]*/,''))}</p>`:answerHtml(parseAlex(t));toStart();}});
    if(!full.trim())throw new Error('Alex boş cevap verdi, yeniden dene');
    const r=test&&full.match(/RESULT:\s*(\{[\s\S]*\})/);
    if(r)finishTest(JSON.parse(r[1]));
    else{
      S.chat.push({role:'assistant',content:full,...(test?{test:1}:{})});
      if(!test){
        const a=parseAlex(full);if(!hide){scoreTurn(a);growUsed(text,a.fixes);}
        for(const[w,m,ex]of a.news)if(!findWord(w))plant(w,m,{ex:ex||''});
      }
    }
    S.chat=S.chat.slice(-60);
    if(!test&&!hide)bump('a');else save();
    if(S.reading.autoplay&&!test)speak(parseAlex(full).task||full);
  }catch(e){
    const m=S.chat.pop();
    if(route.p==='alex'){render();if(!hide&&$('#say')){$('#say').value=m.content;grow($('#say'));}}
    toast(e.message);busy=false;return;
  }
  busy=false;
  if(route.p==='alex'){const y=scrollY;render();follow?toStart():scrollTo(0,y);}
  return true;
}
// Alex beklemez: günün ilk açılışında sohbeti kendisi başlatır, Bugün sayfasına üç ifade önerir.
let greeted=false,picking=false,authed=false;
function wake(){
  if(sb&&!authed||user&&!ready)return; // önce hesaptaki veriler gelsin
  fillWords();
  if(route.p==='bugun')pickTips();
  if(route.p==='alex'&&!route.s&&aiReady()&&!greeted&&!busy&&!S.testing&&S.reading.hi!==today()){
    greeted=true;send(OPEN,1).then(ok=>{if(ok){S.reading.hi=today();save();}});
  }
}
async function pickTips(){
  if(S.reading.tips?.d===today()||picking)return;
  picking=true;let list=[];const lv=S.profile?.level||'B1',skip=w=>findWord(w)||isKnown(w);
  if(aiReady())try{
    const mine=S.words.slice(-25).map(w=>w.word);
    const d=await aiJson(`Level: ${lv}\nWords the student did not know: ${mine.join(', ')||'none yet'}\nAlready knows: ${(S.reading.known||[]).slice(-40).join(', ')||'-'}`,'You pick everyday spoken English for a Turkish learner. Suggest 3 new expressions friends really use, at least 2 of them phrasal verbs, close in topic to the words the student did not know, at their level, and not in either list. Return ONLY a JSON array: [{"w":"expression in base form","tr":"short Turkish meaning","ex":"short natural example sentence"}]. No markdown.');
    list=d.filter(x=>x.w&&x.tr&&!skip(x.w)).slice(0,3).map(x=>[x.w,x.tr,x.ex||'']);
  }catch{}
  if(!list.length){const all=mix(PHRASALS.filter(x=>!skip(x[0])));list=[...all.filter(x=>x[3]===lv),...all].slice(0,3).map(x=>x.slice(0,3));}
  S.reading.tips={d:today(),list};picking=false;save();if(route.p==='bugun')render();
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
const subs=(p,list)=>`<div class="subs">${list.map(([s,t])=>`<a href="#${p}${s?'/'+s:''}"${(s&&route.s.startsWith(s)&&p==='kelimeler'||route.s===s)?' aria-current="page"':''}>${t}</a>`).join('')}</div>`;
const needKey=()=>aiReady()?'':`<div class="slip"><p>Bu bölüm yapay zekâ anahtarı istiyor.</p><button class="btn" data-a="settings">Anahtarı gir</button></div>`;
const V={
bugun(){
  const d=dayLog(),n=due().length,p=S.profile,lv=p?.level||'A2';
  const done=S.reading.done||[],pick=PASSAGES.findIndex(x=>!done.includes(x.title)&&x.level===lv),i=pick<0?Math.max(0,PASSAGES.findIndex(x=>!done.includes(x.title))):pick;
  const steps=[
    [d.w>=10||(S.words.length>0&&!n),'Kelime tekrarı',n?`${n} kelime su bekliyor`:S.words.length?'Bugünkü tekrar bitti':'İlk kelimelerini bulalım',S.words.length?'#kelimeler/tekrar':'#kelimeler/kesfet'],
    [(d.k||0)>=3,'3 yeni kelime yakala',`${Math.min(d.k||0,3)}/3, takıldığın kelimeye dokun`,(d.k||0)<3&&d.r?'#kelimeler/kesfet':'#oku/'+i],
    [d.a>=3,'Alex ile konuş',d.a>=3?'3 cevap yazdın':p?.currentTopic?`Konu: ${p.currentTopic.replace(/ \(.*/,'')}`:`${d.a}/3 cevap`,'#alex'],
    d.r?[true,'Oku',`Bugün ${d.r} metin okudun`,'#oku']:[false,`Oku: ${PASSAGES[i].title}`,`${PASSAGES[i].level}, ${PASSAGES[i].words} kelime`,'#oku/'+i],
    [d.l>=5||d.v>0,'Dikte yap ya da video izle',d.v?'Bugün video izledin':`${Math.min(d.l,5)}/5 cümle`,aiOf(aiKey())?.video||S.videos.length?'#video':'#oku/dikte']];
  const next=steps.find(s=>!s[0]);
  return `<div class="spread"><section>
    <p class="hand date">${new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'})}</p><h1>Bugünkü ders</h1>
    <ul class="todo">${steps.map(([ok,t,sub,h])=>`<li><a href="${h}"><span class="box">${ok?'<svg viewBox="0 0 32 32" aria-label="tamam"><path d="M4 18l8 9L29 3"/></svg>':''}</span><b>${esc(t)}</b><small>${esc(sub)}</small></a></li>`).join('')}</ul>
    <div class="row">${next?`<a class="btn" href="${next[3]}">${d.w+(d.k||0)+d.a+d.r+d.l?'Derse devam et':'Derse başla'}</a>`:'<p class="redpen">Bugünkü ders bitti, aferin!</p>'}
    ${n?`<a class="sticky" href="#kelimeler/tekrar"><b>${n}</b>kelime tekrar</a>`:S.reading.streak>1&&d.w+d.a+d.r+d.l?`<span class="sticky"><b>${S.reading.streak}</b>gün üst üste</span>`:''}</div>
  </section><section>
    <h2>Alex'ten sana</h2>${tipsHtml()}
    <h2>Öğrenme yolum${p?', '+p.level:''}</h2>${pathHtml()}
    <h2>Karnem</h2><dl class="marks"><div><dt>Öğrendiğim kelime</dt><dd>${S.words.filter(w=>w.stage===FLOWER).length}</dd></div><div><dt>Büyüyen kelime</dt><dd>${S.words.filter(w=>w.stage<FLOWER).length}</dd></div><div><dt>Alex ortalaması</dt><dd>${S.alex.scored?(S.alex.totalScore/S.alex.scored).toFixed(1).replace('.',','):'–'}</dd></div><div><dt>Okunan metin</dt><dd>${S.reading.count||0}</dd></div><div><dt>Dinleme</dt><dd>${S.reading.listens||0}</dd></div></dl>
  </section></div>`;
},
alex(){
  if(route.s==='ceviri')return subs('alex',SUB.alex)+`<h1>Çeviri</h1>${needKey()}<label for="tr">Türkçe yaz</label><textarea id="tr" class="field" rows="3"></textarea><button class="btn" data-a="translate">İngilizceye çevir</button><div id="out"></div>`;
  if(route.s==='telaffuz')return subs('alex',SUB.alex)+`<h1>Telaffuz</h1>${needKey()}<label for="pw">İngilizce kelime</label><input id="pw" class="field" autocapitalize="off" data-enter="pron"><button class="btn" data-a="pron">Nasıl okunur?</button><div id="out"></div>`;
  const p=S.profile,empty=!S.chat.some(m=>!m.hide);
  return subs('alex',SUB.alex)+`<div class="head"><h1>Alex</h1><span class="links">${aiReady()&&!empty?'<button class="link" data-a="spark">Konu değiştir</button>':''}<button class="link" data-a="newChat"${empty?' hidden':''}>Yeni sayfa</button></span></div>
  ${p?.currentTopic?`<p class="dim">Konu: ${esc(p.currentTopic)}, ${p.topicHits||0}/${GOAL} iyi cevap</p>`:''}
  ${needKey()}
  <div id="log">${empty?`<p class="alex">Selam! Aklına geleni İngilizce yaz, takıldığın yere Türkçesini koy. Gerisini birlikte hallederiz.</p>${p?'':`<p>Nereden başlayacağımızı bilmek için dört kısa soruyla seviyeni ölçebilirim.</p><button class="btn" data-a="test">Seviyemi ölç</button>`}<div class="ideas">${['Yesterday I ','My favourite film is ','Next weekend I am going to '].map(x=>`<button class="link hand" data-a="idea">${x}…</button>`).join('')}</div>`:chatHtml()}</div><div id="live" aria-live="polite"></div>
  <form id="ask" class="ask"><textarea id="say" rows="1" placeholder="İngilizce yaz" aria-label="Alex'e mesaj"></textarea>${micBtn('mic','Konuş')}<button class="btn">Gönder</button></form>`;
},
kelimeler(){
  const s=route.s,top=subs('kelimeler',SUB.kelimeler);
  if(s==='tekrar')return top+reviewHtml();
  if(s==='quiz')return top+quizHtml();
  if(s.startsWith('kesfet/'))return top+siftHtml(+s.split('/')[1]);
  if(s==='ogrendim'){const n=S.words.filter(w=>w.stage===FLOWER).length;return top+`<div class="head"><h1>Öğrendim</h1><span class="dim">${n} kelime</span></div>${n?`<p>Bunlar çiçek açtı. Unutmayasın diye iki haftada bir yeniden sorarım.</p><div id="words">${wordList('',1)}</div>`:`<div class="lone">${drawing(4)}</div><p>Henüz çiçek açan kelimen yok. Bir kelimeyi dört ayrı tekrarda bilince çiçek açar ve buraya gelir.</p>`}`;}
  if(s==='kesfet')return top+`<h1>Keşfet</h1><p>Kelimeler tek tek gelir. Bilmediklerin bahçene ekilir, bildiklerin bir daha karşına çıkmaz.</p><ul class="list">${packs().map((k,i)=>{const left=k.words.filter(w=>!findWord(w[0])&&!isKnown(w[0])).length;return`<li><a href="#kelimeler/kesfet/${i}"><b>${esc(k.name)}</b><small>${k.level}, ${left?left+' kelime kaldı':'bitti'}</small></a></li>`;}).join('')}</ul>`;
  if(s==='ekle')return top+`<div class="spread"><section><h1>Kelime ekle</h1><label for="nw">İngilizce</label><input id="nw" class="field" autocapitalize="off"><label for="nm">Türkçe anlamı (boş bırakırsan Alex bulur)</label><input id="nm" class="field"><label for="ne">Örnek cümle (isteğe bağlı)</label><input id="ne" class="field"><div class="row"><button class="btn" data-a="addOne">Ekle</button><button class="link" data-a="fill">Anlamını Alex bulsun</button></div></section>
  <section><h2>Birden çok kelime</h2><label for="many">Her satıra bir kelime: resilient - dirençli</label><textarea id="many" class="field" rows="4"></textarea><button class="btn" data-a="addMany">Hepsini ekle</button><h2>Dosyadan</h2><p>Excel ya da CSV: ilk sütun kelime, ikinci sütun anlam.</p><label class="btn ghost">Dosya seç<input type="file" id="file" accept=".csv,.xlsx,.xls"></label></section></div>`;
  const live=S.words.filter(w=>w.stage<FLOWER).length,n=due().length;
  return top+`<div class="head"><h1>Kelime bahçem</h1>${S.words.length>3?'<a class="link" href="#kelimeler/quiz">Quiz</a>':''}</div>${S.words.length?`<div class="garden">${STAGES.map((t,i)=>`<div>${drawing(i)}<b>${S.words.filter(w=>w.stage===i).length}</b><small>${t}</small></div>`).join('')}</div>${n?`<a class="btn" href="#kelimeler/tekrar">Bahçeni sula, ${n} kelime</a>`:'<p>Bugün sulanacak kelime kalmadı.</p>'}${live?`<input id="find" class="field" type="search" placeholder="Ara" aria-label="Kelime ara"><div id="words">${wordList('')}</div>`:''}`:`<div class="lone">${drawing(0)}</div><p>Bahçen boş. Okurken ya da Alex'le konuşurken bilmediğin kelimeye dokun, buraya kendisi ekilir.</p><div class="row"><a class="btn" href="#kelimeler/kesfet">İlk kelimelerini bul</a><a class="link" href="#oku">Metin oku</a></div>`}`;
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
V.video=()=>{const v=S.videos.find(x=>x.id===route.s);return v?watchHtml(v):videosHtml();};
const SUB={alex:[['','Konuş'],['ceviri','Çeviri'],['telaffuz','Telaffuz']],kelimeler:[['','Bahçem'],['tekrar','Tekrar'],['ogrendim','Öğrendim'],['kesfet','Keşfet'],['ekle','Ekle']],oku:[['','Metinler'],['dinle','Dinle'],['dikte','Dikte'],['tekrarla','Sesli tekrar']]};
function tipsHtml(){
  const t=S.reading.tips;if(t?.d!==today())return '<p class="dim">Alex sana birkaç ifade seçiyor…</p>';
  const left=t.list.filter(x=>!findWord(x[0])&&!isKnown(x[0]));
  return left.length?left.map(x=>`<div class="tip"><p class="hand"><mark>${esc(x[0])}</mark>: ${esc(x[1])}</p><p>${esc(x[2])}</p>${know(x)}</div>`).join(''):'<p>Bugünkü önerilerin bitti, yarın yenileri gelir.</p><a class="link" href="#kelimeler/kesfet">Daha fazla kelime bul</a>';
}
function pathHtml(){
  const p=S.profile;
  if(!p)return `<p>Dört kısa soruyla seviyeni ölçelim, konularını ona göre sıralayalım.</p><button class="btn ghost" data-a="test">Seviyemi ölç</button>`;
  const done=p.completedTopics||[],n=nextLevel();
  return `<ol class="path">${p.allTopics.map(t=>`<li class="${done.includes(t)?'ok':t===p.currentTopic?'now':''}"><span>${esc(t)}</span>${t===p.currentTopic?` <b>${p.topicHits||0}/${GOAL}</b>`:''}</li>`).join('')}</ol>
  ${p.currentTopic?`<p class="dim">${GOOD} ve üzeri puanlı ${GOAL} cevapla konu biter.</p><div class="row"><button class="link" data-a="skipTopic">Bu konuyu biliyorum</button><button class="link" data-a="test">Yeniden ölç</button></div>`:`<div class="row">${n?`<button class="btn" data-a="levelUp">${n} konularına geç</button>`:''}<button class="link" data-a="test">Yeniden ölç</button></div>`}`;
}
const packs=()=>[{name:"Günlük İngilizce, phrasal verb'ler",level:'A2-C1',words:PHRASALS.map(x=>[x[0],x[1],{ex:x[2]}])},
  ...[...Object.values(WORD_PACKS).map(k=>({name:k.label,level:k.level,words:k.words})),...WORD_SETS.map(k=>({name:k.name.replace(/^[ABC]\d /,''),level:k.level,words:k.words.map(w=>[w.w,w.tr,{def:w.m,ex:w.ex}])}))].sort((a,b)=>a.level.localeCompare(b.level))];
function siftHtml(i){
  const k=packs()[i];if(!k)return '';
  const left=k.words.filter(w=>!findWord(w[0])&&!isKnown(w[0])),w=left[0];
  if(!w)return `<h1>${esc(k.name)}</h1><p class="redpen big">Bu paket bitti!</p><div class="row"><a class="btn" href="#kelimeler/tekrar">Ektiklerini çalış</a><a class="link" href="#kelimeler/kesfet">Başka paket</a></div>`;
  return `<div class="head"><h1>Biliyor musun?</h1><span class="dim">${left.length} kaldı</span></div><p class="dim">${esc(k.name)}, bugün ${dayLog().k||0} kelime ektin</p><div class="card"><p class="hand huge">${esc(w[0])}</p><button class="link" data-a="hear" data-v="${esc(w[0])}">Dinle</button>${w[2]?.ex?`<p class="hand">${esc(w[2].ex)}</p>`:''}</div><div class="three two"><button data-a="sift" data-v="${i}" data-o="0" class="red">Bilmiyorum<small>bahçeme ek</small></button><button data-a="sift" data-v="${i}" data-o="1" class="ok">Biliyorum<small>geç</small></button></div>`;
}
function wordList(q,learned){
  q=q.toLowerCase();const l=S.words.filter(w=>(w.stage===FLOWER)===!!learned&&(!q||w.word.toLowerCase().includes(q)||mean(w).toLowerCase().includes(q))).slice().reverse();
  if(!l.length)return '<p>Bu aramaya uyan kelime yok.</p>';
  return `<ul class="list words">${l.slice(0,200).map(w=>{const d=Math.ceil((w.due-Date.now())/DAY);return`<li><details><summary>${drawing(w.stage)}<b class="hand">${esc(w.word)}</b><span${w.meaning?'':' class="dim"'}>${esc(mean(w))}</span><small>${!w.meaning?'':d<=0?'bugün':d+' gün sonra'}</small></summary>${w.meaning?'':`<label for="m${w.id}">Anlamını kendin de yazabilirsin</label><input id="m${w.id}" class="field"><button class="btn ghost" data-a="setMean" data-v="${w.id}">Kaydet</button>`}${w.def?`<p>${esc(w.def)}</p>`:''}${w.ex?`<p class="hand">${esc(w.ex)}</p>`:''}<div class="row"><button class="link" data-a="hear" data-v="${esc(w.word)}">Dinle</button>${w.vid?`<a class="link" href="#video/${w.vid}/${w.at||0}">Videoda dinle</a>`:''}<button class="link red" data-a="drop" data-v="${w.id}">Sil</button></div></details></li>`;}).join('')}</ul>${l.length>200?`<p class="dim">İlk 200 kelime görünüyor, gerisi için ara.</p>`:''}`;
}
let R=null,Q=null;
// Çiçekler ara sıra gelir: bir tekrarda en çok 5 tane
function startReview(list){const q=list||due();R={q:[...mix(q.filter(w=>w.stage<FLOWER)),...mix(q.filter(w=>w.stage===FLOWER)).slice(0,5)].slice(0,20),i:0,ok:0,a:null,o:null};R.n=R.q.length;}
// Dört şık: yanlışlar önce bahçeden, yetmezse hazır listelerden gelir. Anlamı doğruyla çakışan kelime şık olmaz.
const senses=m=>m.toLowerCase().split(/[,;/]/).map(x=>x.trim()).filter(Boolean);
function choices(w){
  const many=x=>/\s/.test(x.trim()),pick=[],words=new Set([w.word.toLowerCase()]),used=new Set(senses(w.meaning));
  const ready=[...PHRASALS.map(x=>({word:x[0],meaning:x[1]})),...LISTEN_WORDS.map(x=>({word:x.w,meaning:x.m})),...packs().flatMap(k=>k.words.map(x=>({word:x[0],meaning:x[1]})))];
  const near=l=>{const m=mix(l);return[...m.filter(x=>many(x.word)===many(w.word)),...m.filter(x=>many(x.word)!==many(w.word))];};
  for(const x of[...near(S.words.filter(x=>x.meaning&&x!==w)),...near(ready)]){
    if(pick.length===3)break;
    const m=senses(x.meaning||'');if(!m.length||words.has(x.word.toLowerCase())||m.some(t=>used.has(t)))continue;
    words.add(x.word.toLowerCase());m.forEach(t=>used.add(t));pick.push(x);
  }
  return mix([w,...pick]);
}
const backwards=w=>w.stage>=2; // filizden sonra Türkçesinden İngilizcesini bulur
const gap=w=>{const e=w.ex||'',i=e.toLowerCase().indexOf(w.word.toLowerCase());return i<0?'':e.slice(0,i)+'_____'+e.slice(i+w.word.length);};
function reviewHtml(){
  if(!R)startReview();
  if(!R.q.length)return `<h1>Tekrar</h1><p>${S.words.length?'Bugün sulanacak kelime kalmadı.':'Tekrar için önce birkaç kelime bulalım.'}</p><a class="btn" href="#kelimeler/kesfet">Yeni kelime bul</a>`;
  if(R.i>=R.q.length)return `<h1>Tekrar bitti</h1><p class="redpen big">${R.ok}/${R.n} kelimeyi bildin</p><div class="garden">${STAGES.map((t,i)=>`<div>${drawing(i)}<b>${S.words.filter(w=>w.stage===i).length}</b><small>${t}</small></div>`).join('')}</div><div class="row">${due().length?'<button class="btn" data-a="again">Sonraki grup</button>':'<a class="btn" href="#bugun">Derse dön</a>'}</div>`;
  const w=R.q[R.i],done=R.a!==null,back=done?R.back:backwards(w);
  R.o??=choices(w);
  const show=x=>back?x.word:x.meaning,good=R.a===w.word,hear=`<button class="link" data-a="hear" data-v="${esc(w.word)}">Dinle</button>`;
  return `<div class="rev"><p class="stage">${drawing(w.stage)}${STAGES[w.stage]}<span>${R.i+1}/${R.q.length}</span></p>
  ${back?`<p class="mean">${esc(w.meaning)}</p>${gap(w)?`<p class="hand">${esc(gap(w))}</p>`:''}`:`<p class="hand huge">${esc(w.word)}</p>${hear}`}
  <div class="opts">${R.o.map(x=>`<button data-a="choose" data-v="${esc(x.word)}"${done?' disabled':''} class="${done?(x.word===w.word?'ok':x.word===R.a?'bad':''):''}">${esc(show(x))}</button>`).join('')}</div>
  <div class="after">${done?`<p class="redpen">${good?(R.was<w.stage?`Doğru! ${STAGES[w.stage]} oldu.`:'Doğru!'):`${STAGES[w.stage]} olarak kaldı.`}</p><div class="row"><button class="btn" data-a="nextR">Devam</button>${back?hear:''}</div>${w.ex?`<p class="hand">${esc(w.ex)}</p>`:''}`:'<button class="link soft" data-a="choose" data-v="">Bilmiyorum</button>'}</div></div>`;
}
const same=(a,b)=>plain(a).join(' ')===plain(b).join(' ');
function quizHtml(){
  const pool=S.words.filter(w=>w.meaning);
  if(pool.length<4)return `<h1>Quiz</h1><p>Quiz için defterinde en az 4 kelime olmalı.</p><a class="btn" href="#kelimeler/kesfet">Paketlere bak</a>`;
  if(!Q){const w=pool[Math.random()*pool.length|0];Q={w,type:Q_TYPE,opts:mix([w,...mix(pool.filter(x=>x!==w)).slice(0,3)]),a:null};}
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
  const body=t.text.split(/\n\s*\n/).map(par=>`<p>${(par.match(/[^.!?]+[.!?]+["”’']?\s*|[^.!?]+$/g)||[par]).map(x=>{const i=k++;return`<span class="sen${marks.includes(i)?' hl':''}" data-i="${i}">${x.split(/([A-Za-z][A-Za-z'’-]*)/).map((w,j)=>j%2?`<i${findWord(w)?' class="mine-w"':''}>${w}</i>`:esc(w)).join('')}</span>`;}).join('')}</p>`).join('');
  return `<div class="head"><h1>${esc(t.title)}</h1><span class="dim">${t.level||''}</span></div><p class="dim">Bilmediğin kelimeye dokun, anlamı çıksın ve bahçene ekilsin.</p>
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
  b.style.top=(route.p!=='video'&&r.bottom+b.offsetHeight+90>innerHeight&&r.top>b.offsetHeight+70?r.top-b.offsetHeight-8:r.bottom+8)+scrollY+'px';
  return b;
}
let caught=[]; // bu metinde ekilen kelimeler
async function wordPop(el){
  const t=el.textContent,hear=w=>`<button class="link" data-a="hear" data-v="${esc(w)}">Dinle</button>`;
  const show=(w,tr,def,more)=>bubble(el,`<b class="hand">${esc(w)}</b><p><b>${esc(tr)}</b></p>${def?`<p>${esc(def)}</p>`:''}${more}`);
  const again=w=>{w.due=Date.now();save();show(w.word,mean(w),'',`<p class="grown">${drawing(w.stage)}Bahçende var, tekrar listene aldım.</p><div class="row">${hear(w.word)}${useIt(w.word)}</div>`);};
  const have=findWord(t);if(have)return again(have);
  let w=t,d=null,err='';
  if(aiReady()){
    const b=bubble(el,`<b class="hand">${esc(t)}</b><p class="dim">Bakıyorum…</p>`);
    try{d=await aiJson(`Word: "${t}"\nSentence: "${el.parentNode.textContent.trim()}"`,'A Turkish learner tapped a word they do not know. If it is part of a phrasal verb or fixed expression in the sentence, explain the whole expression. Return ONLY JSON: {"w":"the word or expression in base form","tr":"short Turkish meaning in this sentence","def":"simple English definition, one sentence","ex":"short everyday example sentence"}. If the word is Turkish or a name, return {"w":""}. No markdown.');}
    catch(e){err=e instanceof SyntaxError?'Anlamı bulunamadı, yeniden dokun':e.message;}
    if(!b.isConnected)return;
    if(d&&!d.w)return bubble(el,`<b class="hand">${esc(t)}</b><p>Bu bir isim ya da Türkçe kelime.</p>`);
  }
  if(!d?.tr){const f=lookup(t);if(f)d={w:f[0],tr:f[1]};}
  if(!d?.tr&&aiReady()){ // cevap gelmedi: kelime yine ekilir, anlamı sonra yazılır
    const n=plant(t,'',{ctx:el.parentNode.textContent.trim().slice(0,400),tap:1});caught.push(n);save();el.classList.add('mine-w');fillAt=Date.now()+fillGap;clearTimeout(fillTimer);fillTimer=setTimeout(fillWords,fillGap+50);
    return show(t,'Anlamı yolda',err,`<p class="grown">${drawing(0)}Bahçene ekildi, anlamını ben tamamlayacağım</p><div class="row">${hear(t)}<button class="link soft" data-a="unplant" data-v="${n.id}">Çıkar</button></div>`);
  }
  if(!d?.tr)return bubble(el,`<b class="hand">${esc(t)}</b><p>${esc(err||'Bu kelimenin anlamı için yapay zekâ anahtarı gerekli.')}</p><div class="row">${hear(t)}${aiReady()?'':'<button class="link" data-a="settings">Anahtarı gir</button>'}</div>`);
  w=d.w||t;const old=findWord(w);if(old)return again(old);
  const n=plant(w,d.tr,{def:d.def||'',ex:d.ex||''});caught.push(n);if(el.closest('.sen,.line'))el.classList.add('mine-w');
  show(w,d.tr,d.def,`<p class="grown">${drawing(0)}Bahçene ekildi</p><div class="row">${hear(w)}${useIt(w)}<button class="link soft" data-a="unplant" data-v="${n.id}">Biliyordum, çıkar</button></div>`);
}
const useIt=w=>aiReady()?`<button class="link" data-a="useIt" data-v="${esc(w)}">Alex'le kullan</button>`:'';
const quizBox=qs=>qs.map((q,i)=>`<fieldset class="q"><legend>${i+1}. ${esc(q.q)}</legend><div class="opts">${q.opts.map(o=>`<button data-a="pickQ" data-v="${i}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><p class="redpen" hidden></p></fieldset>`).join('');

// ─── Video. Oynatıcı YouTube'un kendi gömülü oynatıcısıdır; video indirilmez, oynatıcının önüne bir şey konmaz.
// YouTube altyazı metnini uygulamalara vermez (captions.download yalnızca video sahibine açık). Kelimeler üç yoldan gelir:
// izlerken yazılan kelime, yapıştırılan döküm, ya da Gemini anahtarıyla videonun kendisi.
let player=null,ticker,lines=[];
const now=()=>{try{return Math.floor(player.getCurrentTime())||0;}catch{return 0;}};
const clock=t=>`${t>=3600?(t/3600|0)+':'+String((t%3600)/60|0).padStart(2,'0'):t/60|0}:${String(t%60|0).padStart(2,'0')}`;
const secs=t=>String(t||'').split(':').reduce((a,x)=>a*60+(+x||0),0);
const vidId=u=>u.trim().match(/(?:[?&]v=|youtu\.be\/|\/(?:shorts|live|embed)\/)([\w-]{11})/)?.[1]||u.trim().match(/^[\w-]{11}$/)?.[0];
const WATCH={A2:[['Kolay İngilizceyle doğa','easy english nature story a2'],['Kolay İngilizceyle bilim','simple english science for beginners']],
  B1:[['Beyin ve beden','ted-ed brain'],['Hayvanlar ve doğa','bbc earth animals'],['Kısa bilim hikâyeleri','short science stories explained']],
  B2:[['Bilim ve insan','kurzgesagt'],['Merak uyandıran deneyler','veritasium'],['İlham veren konuşmalar','ted talk psychology']],
  C1:[['Bilimde son gelişmeler','quanta magazine'],['Sinirbilim belgeselleri','neuroscience documentary'],['Uzun söyleşiler','science interview podcast']]};
// Sıradaki öneriler: önce kendi seviyesi, sonra yakın seviyeler; izlenen, geçilen ve açılmayanlar çıkmaz
function videoTips(){
  const order=Object.keys(WATCH),at=order.indexOf(WATCH[S.profile?.level]?S.profile.level:'B1'),gone=new Set([...(S.reading.vskip||[]),...S.videos.map(v=>v.id)]);
  return VIDEOS.filter(v=>!gone.has(v[0])).sort((a,b)=>(a[2]?1+Math.abs(order.indexOf(a[2])-at):0)-(b[2]?1+Math.abs(order.indexOf(b[2])-at):0));
}
const thumb=id=>`<img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" width="96" height="54" loading="lazy">`;
function videosHtml(){
  const lv=WATCH[S.profile?.level]?S.profile.level:'B1',[top,...more]=videoTips();
  return `<div class="spread"><section><h1>Video</h1>${top?`<p>Alex bugün bunu seçti:</p><div class="pick"><button data-a="watchTip" data-v="${top[0]}" aria-label="${esc(top[1])} videosunu izle"><img src="https://i.ytimg.com/vi/${top[0]}/mqdefault.jpg" alt="" width="320" height="180"></button><p class="mean">${esc(top[1])}</p><p class="dim">${[top[2],top[3]].filter(Boolean).join(', ')}</p></div><div class="row"><button class="btn" data-a="watchTip" data-v="${top[0]}">İzle</button><button class="link" data-a="skipTip" data-v="${top[0]}">Başka bir tane seç</button></div>`:`<p>Önerilerin hepsine baktın. Yenilerini YouTube'da bulabilirsin:</p><ul class="list">${WATCH[lv].map(([t,q])=>`<li><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}" target="_blank" rel="noopener"><b>${t}</b><small>${q}</small></a></li>`).join('')}</ul>`}
  <details class="own"${top?'':' open'}><summary>Kendi videomu açmak istiyorum</summary><label for="yt">YouTube bağlantısı</label><input id="yt" class="field" type="url" autocomplete="off" placeholder="https://youtu.be/…" data-enter="openVideo"><button class="btn ghost" data-a="openVideo">Burada izle</button></details></section>
  <section>${S.videos.length?`<h2>Videolarım</h2><ul class="list vids">${S.videos.map(v=>{const n=S.words.filter(w=>w.vid===v.id).length;return`<li><a href="#video/${v.id}">${thumb(v.id)}<span><b>${esc(v.title||'YouTube videosu')}</b><small>${[v.done?'izledin':v.pos?clock(v.pos)+' kaldığın yer':'yeni',n?n+' kelime':''].filter(Boolean).join(', ')}</small></span></a><button class="link soft" data-a="dropVideo" data-v="${v.id}">Kaldır</button></li>`;}).join('')}</ul>`:''}
  ${more.length?`<h2>Sıradaki öneriler</h2><ul class="list vids">${more.slice(0,5).map(v=>`<li><button data-a="watchTip" data-v="${v[0]}">${thumb(v[0])}<span><b>${esc(v[1])}</b><small>${[v[2],v[3]].filter(Boolean).join(', ')}</small></span></button></li>`).join('')}</ul>`:''}</section></div>`;
}
// Telefonda video, düğme ve soru aynı ekrana sığsın diye sayfayı videonun sekmelere yapıştığı yere getirir
function toFilm(){const f=$('.film');scrollTo({top:f&&innerWidth<=600?Math.max(0,f.parentNode.parentNode.querySelector('.head').getBoundingClientRect().bottom+scrollY-54):0,behavior:'smooth'});}
function watchHtml(v){
  return `<div class="head"><a class="link" href="#video">Videolarım</a><a class="link soft" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">YouTube'da aç</a></div>
  <div class="watch"><div class="film"><div class="screen"><div id="player"></div></div><div class="bar"><div class="seek"><span id="t0">0:00</span><input id="sk" type="range" min="0" max="1" value="0" step="1" aria-label="Videoda ilerle"><span id="t1">0:00</span></div><div class="keys"><button data-a="skip" data-v="-10" aria-label="10 saniye geri">−10</button><button id="pp" class="btn" data-a="playPause" disabled>Başlat</button><button data-a="skip" data-v="10" aria-label="10 saniye ileri">+10</button><button id="mu" data-a="mute" aria-label="Sesi kapat" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="off" d="m16.5 9.5 5 5m0-5-5 5"/></svg></button>${document.fullscreenEnabled?`<button data-a="full" aria-label="Tam ekran"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>`:''}</div></div></div><div><p id="vErr" class="redpen" role="alert"></p><div id="vq" aria-live="polite">${askHtml(v)}</div></div></div>
  <div class="spread"><section><h2>Takıldığın kelime</h2><label for="vw">Duyduğunu yaz, bahçene ekeyim, anlamını da bulayım</label><input id="vw" class="field hand" autocapitalize="off" autocomplete="off" spellcheck="false" data-enter="catchWord"><button class="btn" data-a="catchWord">Bahçeme ek</button><div id="vc">${caughtHtml(v)}</div>
  <div class="row"><button class="btn ghost" data-a="watched">İzledim</button>${aiReady()?'<button class="link" data-a="talkVideo">Alex\'le konuş</button>':''}</div><p class="dim">Hız, kalite ya da altyazı ayarı için <button class="link soft" data-a="ytUi">${ytUi()?'YouTube düğmelerini gizle':'YouTube düğmelerini göster'}</button></p></section>
  <section id="vp">${phrasesHtml(v)}</section></div><section id="vt">${scriptHtml(v)}</section>`;
}
const caughtHtml=v=>{const l=S.words.filter(w=>w.vid===v.id).reverse();return l.length?`<ul class="caught">${l.map(w=>`<li>${drawing(w.stage)}<span class="hand">${esc(w.word)}: ${esc(mean(w))}</span><button class="link" data-a="jump" data-v="${w.at||0}">${clock(w.at||0)}</button></li>`).join('')}</ul>`:'';};
const canRead=v=>aiReady()&&(v.text||aiOf(aiKey())?.video); // Alex videoda ne dendiğini bilebilir mi
function phrasesHtml(v){
  const l=(v.phr||[]).filter(x=>!findWord(x[0])&&!isKnown(x[0]));
  if(!l.length)return v.phr?'<h2>Bu videodan ifadeler</h2><p>Buradaki ifadelerin hepsine baktın.</p>':'';
  return `<h2>Bu videodan ifadeler</h2>${l.map(x=>`<div class="tip"><p class="hand"><mark>${esc(x[0])}</mark>: ${esc(x[1])}</p><p>${esc(x[2])}</p><div class="row know"><button class="link" data-a="keep" data-v="${esc(JSON.stringify(x))}">Bilmiyordum, ek</button><button class="link soft" data-a="known" data-v="${esc(x[0])}">Biliyorum</button>${x[3]?`<button class="link soft" data-a="jump" data-v="${Math.max(0,x[3]-2)}">${clock(x[3])}</button>`:''}</div></div>`).join('')}`;
}
// Alex'in soruları. Cevabı videoda söylenince video durur ve soru sorulur.
let asking=-1,prep='',prepErr='',prepLate=0,prepTimer; // prepLate: yoğunluk yüzünden kaçıncı kez bekleniyor
function askHtml(v){
  const q=v.qs?.[asking];
  if(q)return `<div class="ask-v"><p class="dim">Alex soruyor, ${asking+1}/${v.qs.length}</p><p class="mean">${esc(q.q)}</p><div class="opts">${q.opts.filter(o=>q.a===undefined||o===q.ans||o===q.a).map(o=>`<button data-a="ansV" data-v="${esc(o)}"${q.a!==undefined?' disabled':''} class="${q.a!==undefined?(o===q.ans?'ok':o===q.a?'bad':''):''}">${esc(o)}</button>`).join('')}</div>${q.a!==undefined?`<p class="redpen">${q.a===q.ans?'Doğru! ':''}${esc(q.exp||'')}</p><div class="row"><button class="btn" data-a="goOn">Videoya devam</button>${q.a!==q.ans&&q.t?`<button class="link" data-a="again20" data-v="${Math.max(0,q.t-15)}">Orayı yeniden izle</button>`:''}</div>`:''}</div>`;
  if(prep===v.id&&!prepLate)return '<p class="alex dim">Alex videoya bakıp sorularını hazırlıyor, sen izlemeye başla…</p>';
  if(!canRead(v))return `<p>Alex'in sana soru sorabilmesi için videoda ne dendiğini bilmesi gerekiyor. ${aiReady()?'Aşağıya videonun dökümünü yapıştır':'Ayarlardan yapay zekâ anahtarını gir, sonra aşağıya videonun dökümünü yapıştır'}. Gemini anahtarı videoyu kendisi izleyebildiği için döküm istemez.</p>${aiReady()?'':'<button class="link" data-a="settings">Anahtarı gir</button>'}`;
  if(prepLate)return `<p>${aiOf(aiKey())?.name} şu an çok yoğun, sorularım biraz gecikiyor. Sen izlemeye devam et, kendim yeniden deniyorum ve hazır olunca soracağım. Bir şey kopyalaman gerekmiyor.</p><button class="link" data-a="talkVideo">Beklemeden Alex'le konuş</button>`;
  if(prepErr)return `<p class="redpen">${esc(prepErr)}</p><div class="row"><button class="btn ghost" data-a="prepare">Yeniden dene</button><button class="link" data-a="talkVideo">Alex'le konuş</button></div>`;
  if(!v.qs)return '';
  const left=v.qs.filter(x=>x.a===undefined).length,right=v.qs.filter(x=>x.a===x.ans).length;
  return left?`<div class="row"><p>${left} soru hazır. Video ilerledikçe durdurup soracağım.</p><button class="link" data-a="askNow">Şimdi sor</button></div>`:`<div class="row"><p class="redpen">${right}/${v.qs.length} doğru!</p><button class="link" data-a="prepare">Yeni sorular sor</button></div>`;
}
const answered=()=>asking>=0&&thisVideo()?.qs?.[asking]?.a!==undefined;
function ppText(){if($('#pp'))$('#pp').textContent=running?'Durdur':answered()?'Videoya devam':'Başlat';}
// Çubuk ve düğmeler videonun altında durur; YouTube'un kendi düğmeleri görüntüyü kapattığı için gizlidir, isteyen açar
const ytUi=()=>localStorage.getItem('ea_ytui')==='1';
let dragging=false;
function drawBar(){
  const s=$('#sk');if(!s||!player?.getDuration)return;
  const d=Math.floor(player.getDuration()||0);if(!d)return;
  s.max=d;if(!dragging)s.value=now();
  const at=+s.value;s.style.setProperty('--p',at/d*100+'%');s.setAttribute('aria-valuetext',clock(at));$('#t0').textContent=clock(at);$('#t1').textContent=clock(d);
}
const drawAsk=()=>{ppText();const v=thisVideo();if(v&&$('#vq'))$('#vq').innerHTML=askHtml(v);};
function ask(v,i){
  asking=i;try{player?.pauseVideo?.();}catch{}
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  drawAsk();toFilm();
}
async function prepare(v){
  if(prep||!canRead(v))return;
  clearTimeout(prepTimer);prep=v.id;prepErr='';asking=-1;if(!prepLate)drawAsk();
  try{
    const at=now(),from=v.text&&v.qs?lines.filter(l=>l.at===null||l.at>=at-30):[],src=v.text?(from.length?from:lines).map(l=>(l.at===null?'':clock(l.at)+' ')+l.text).join('\n').slice(0,12000):'';
    const skip=(v.phr||[]).map(p=>p[0]),old=(v.qs||[]).map(q=>q.q);
    const d=await aiJson(`Level: ${S.profile?.level||'B1'}\nExpressions to skip: ${[...skip,...(S.reading.known||[]).slice(-40),...S.words.slice(-60).map(w=>w.word)].join(', ')||'-'}${old.length?'\nQuestions already asked: '+old.join(' | '):''}${src?'\nTranscript:\n'+src:''}`,
      `You are Alex, a friend helping a Turkish learner watch an English video. Use ONLY what is really said or shown in it; never guess from the title. Return ONLY JSON:
{"qs":[{"t":"MM:SS right after the answer is said, or empty if unknown","q":"question in simple, friendly English","opts":["3 short options"],"ans":"exact text of the correct option","exp":"one short, friendly Turkish sentence: what was said there"}],"phr":[{"w":"expression in base form","tr":"short Turkish meaning in this video","ex":"a new short example sentence of your own","t":"MM:SS when it is said, or empty"}]}
qs: 6 questions in video order, spread over the whole video. Mix what happened, why, how the speaker feels, and what an everyday expression used there means. No grammar questions.
phr: 6 everyday expressions really said in it, mostly phrasal verbs and fixed phrases.
If you cannot tell what is said, return {"qs":[],"phr":[]}. No markdown.`,{long:1,...(v.text?{}:{video:'https://www.youtube.com/watch?v='+v.id})});
    const qs=(d.qs||[]).filter(q=>q.q&&q.opts?.includes(q.ans)).map(q=>({t:secs(q.t),q:q.q,opts:mix(q.opts),ans:q.ans,exp:q.exp||''}));
    if(!qs.length)throw new Error('Bu videoda ne dendiğini çıkaramadım, sorularımı hazırlayamadım.');
    v.qs=qs;v.phr=[...(d.phr||[]).filter(p=>p.w&&p.tr&&!skip.includes(p.w)).map(p=>[p.w,p.tr,p.ex||'',secs(p.t)]),...(v.phr||[])].slice(0,40);save();
    prepLate=0;
  }catch(e){
    if(e.later&&thisVideo()===v&&prepLate<20){prepLate++;prepTimer=setTimeout(()=>{if(thisVideo()===v)prepare(v);},Math.min(20*prepLate,120)*1e3*slow);}
    else{prepLate=0;prepErr=e instanceof SyntaxError||e instanceof TypeError?'Sorular okunamadı.':e.message;}
  }
  prep='';
  if(thisVideo()===v){drawAsk();if($('#vp'))$('#vp').innerHTML=phrasesHtml(v);}
}
// YouTube'dan kopyalanan dökümü zamanlı satırlara böler
function parseScript(t){
  const out=[];let cur=null;
  for(const raw of t.split(/\r?\n/)){
    const l=raw.trim();if(!l)continue;
    const m=l.match(/^((?:\d{1,2}:)?\d{1,2}:\d{2})(?!\d)\s*(.*)$/),at=m?secs(m[1]):null,text=m?m[2]:l;
    if(!cur||(at!==null&&cur.text.length>80)||cur.text.length>240){cur={at:at??cur?.at??null,text:''};out.push(cur);}
    if(text)cur.text+=(cur.text?' ':'')+text;
  }
  return out.filter(x=>x.text);
}
function scriptHtml(v){
  lines=v.text?parseScript(v.text):[];
  if(!v.text){
    const how=`<ol class="steps"><li>YouTube'da videonun açıklamasını aç, "Transkripti göster"e bas.</li><li>Çıkan yazıların hepsini seçip kopyala.</li><li>Buraya yapıştır. Artık her kelimeye dokunabilirsin.</li></ol><label for="vs">Döküm</label><textarea id="vs" class="field" rows="4"></textarea><button class="btn ghost" data-a="saveScript">Dökümü ekle</button>`;
    return aiOf(aiKey())?.video?`<details class="own"><summary>Bilgisayardaysan dökümü de ekleyebilirsin</summary><p>Şart değil, Alex videoyu kendisi izliyor. Döküm eklersen her kelimeye dokunabilirsin.</p>${how}</details>`:`<h2>Videonun dökümü</h2><p class="dim">Telefonda kopyalanmıyor, bunu bilgisayarda yap.</p>${how}`;
  }
  const mine=new Set(S.words.map(w=>w.word.toLowerCase()));
  return `<div class="head"><h2>Videonun dökümü</h2><button class="link soft" data-a="dropScript">Sil</button></div><p class="dim">Kelimeye dokun, bahçene ekilsin. Saate dokun, video oraya gitsin.</p><div class="script">${lines.map((l,i)=>`<div class="line" data-i="${i}">${l.at===null?'':`<button class="link soft" data-a="jump" data-v="${l.at}">${clock(l.at)}</button>`}<p class="tap">${taps(l.text,mine)}</p></div>`).join('')}</div>`;
}
const VIDEO_ERR={2:'Bağlantı hatalı görünüyor.',5:'Video bu tarayıcıda açılamadı.',100:'Video bulunamadı, kaldırılmış ya da gizli olabilir.',101:'Videonun sahibi başka sitelerde izlenmesine izin vermiyor. Başka bir video açalım.',153:'YouTube siteyi tanıyamadı, sayfayı yenile.'};
function loadYT(){
  if(window.YT?.Player)return Promise.resolve();
  return new Promise((ok,no)=>{window.onYouTubeIframeAPIReady=ok;const e=document.createElement('script');e.src='https://www.youtube.com/iframe_api';e.onerror=()=>no(new Error('YouTube\'a ulaşılamadı, internetini kontrol et'));document.head.append(e);});
}
async function startPlayer(){
  const v=S.videos.find(x=>x.id===route.s);if(!v)return;
  if(!v.qs)prepare(v);
  const from=+route.t||(v.done?0:v.pos||0);
  try{await loadYT();}catch(e){if($('#vErr'))$('#vErr').textContent=e.message;return;}
  if(route.s!==v.id||!$('#player')||player)return;
  player=new YT.Player('player',{videoId:v.id,width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,hl:'tr',cc_lang_pref:'en',...(ytUi()?{}:{controls:0,cc_load_policy:1}),start:from,origin:location.origin},
    events:{onReady:()=>{if($('#pp'))$('#pp').disabled=false;drawBar();},onStateChange:e=>{running=e.data===1||e.data===3;ppText();drawBar();},onError:e=>{if(!$('#vErr'))return;$('#vErr').textContent=VIDEO_ERR[e.data===150?101:e.data]||'Video açılamadı.';if([100,101,150].includes(e.data))$('#vErr').insertAdjacentHTML('beforeend','<br><button class="btn" data-a="nextTip">Başka video aç</button>');}}});
  let n=0,last=-1;
  dragging=false;ticker=setInterval(()=>{
    drawBar();const t=now();if(!t||dragging)return;
    if(++n%10===0){v.pos=t;write('ea_vid',S.videos);}
    // Yalnızca az önce geçilen soru sorulur; atlanan yerlerin soruları "Şimdi sor" ile gelir
    const k=asking<0&&v.qs?v.qs.findIndex(q=>q.a===undefined&&q.t&&t>=q.t&&t<q.t+8):-1;if(k>=0)ask(v,k);
    let i=-1;lines.forEach((l,k)=>{if(l.at!==null&&l.at<=t)i=k;});
    if(i!==last){$('.line.on')?.classList.remove('on');$(`.line[data-i="${i}"]`)?.classList.add('on');last=i;}
  },500);
}
function stopPlayer(){
  clearInterval(ticker);if(!player)return;
  const v=S.videos.find(x=>x.id===playing);if(v&&now()){v.pos=now();save();}
  try{player.destroy();}catch{}player=null;running=false;
}
let playing='',running=false; // running: video şu an oynuyor mu
async function videoTitle(v){ // YouTube'un oEmbed adresi; cevap gelmezse listede küçük resim yeter
  try{const d=await(await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+v.id))).json();if(d.title){v.title=d.title;save();}}catch{}
}

// ─── Dinleme
let L=null,D=null,H=null,LT='kelime';
const speeds=()=>`<label class="inline">Hız <select data-c="speed">${[[.7,'yavaş'],[.9,'normal'],[1.15,'hızlı']].map(([v,t])=>`<option value="${v}"${v===(S.reading.speed||.9)?' selected':''}>${t}</option>`).join('')}</select></label>`;
function listenHtml(){
  const type=`<label class="inline">Ne dinleyelim? <select data-c="ltype">${[['kelime','Kelime'],['cumle','Cümle'],['metin','Kısa metin']].map(([v,t])=>`<option value="${v}"${v===LT?' selected':''}>${t}</option>`).join('')}</select></label>`;
  if(!L){const src={kelime:LISTEN_WORDS.map(x=>({say:x.w,q:'Hangi anlama geliyor?',opts:x.opts,ans:x.m.split(',')[0].trim(),after:`${x.w}: ${x.m}`,w:[x.w,x.m]})),cumle:LISTEN_SENTENCES.map(x=>({say:x.s,q:x.q,opts:x.opts,ans:x.ans,after:`${x.s}\n${x.tr}`})),metin:LISTEN_EX.map(x=>({say:x.text,title:x.title,qs:x.qs,after:x.text}))}[LT];L={q:mix(src).slice(0,10).map(x=>({...x,opts:x.opts&&mix(x.opts)})),i:0,ok:0,a:null};}
  const x=L.q[L.i],top=`<div class="head"><h1>Dinle</h1><span class="dim">${x?`${L.i+1}/${L.q.length}`:''}</span></div><div class="row">${type}${speeds()}</div>`;
  if(!x)return top+`<p class="redpen big">${LT==='metin'?'Hepsini dinledin':`${L.ok}/${L.q.length} doğru`}</p><button class="btn" data-a="relisten">Yeniden başla</button>`;
  return top+`<button class="btn play" data-a="play" data-v="${esc(x.say)}">Dinle</button>${x.qs?`<p><b>${esc(x.title)}</b></p>${quizBox(x.qs)}<details><summary>Metni göster</summary><p>${esc(x.say)}</p></details><button class="btn ghost" data-a="nextL">Sonraki</button>`:`<p>${esc(x.q)}</p><div class="opts">${x.opts.map(o=>`<button data-a="ansL" data-v="${esc(o)}"${L.a!==null?' disabled':''} class="${L.a!==null?(o===x.ans?'ok':o===L.a?'bad':''):''}">${esc(o)}</button>`).join('')}</div>${L.a!==null?`<p class="hand tap">${LT==='cumle'?taps(x.say)+'<br>'+esc(x.after.split('\n')[1]||''):fmt(x.after)}</p>${L.sown?`<p class="grown">${drawing(0)}Bahçene ekildi</p>`:''}<div class="row"><button class="btn" data-a="nextL">Sonraki</button></div>`:''}`}`;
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
    res=`<p class="hand tap">${x.s.split(/\s+/).map((w,i)=>ok.has(i)?esc(w):`<u class="miss"><i>${esc(w)}</i></u>`).join(' ')}</p><p class="dim">Kırmızı kelimelere dokunup anlamına bakabilirsin.</p><p>${esc(x.tr)}</p><p class="redpen big">${ok.size===a.length?'Tam doğru!':`${ok.size}/${a.length} kelime doğru`}</p><button class="btn" data-a="nextD">Sonraki cümle</button>`;
  }
  return `<div class="head"><h1>Dikte</h1><span class="dim">bugün ${dayLog().l}/5</span></div><p>Cümleyi dinle, duyduğunu yaz.</p><div class="row"><button class="btn play" data-a="play" data-v="${esc(x.s)}">Dinle</button>${speeds()}</div><textarea id="dt" class="field hand" rows="2" aria-label="Duyduğun cümle" autocapitalize="off" autocomplete="off" spellcheck="false"${D.a!==null?' disabled':''}>${esc(D.a||'')}</textarea>${D.a===null?'<button class="btn ghost" data-a="checkD">Kontrol et</button>':res}`;
}
function shadowHtml(){
  H??={q:mix(SHAD_SENTENCES),i:0};const x=H.q[H.i%H.q.length];
  return `<div class="head"><h1>Sesli tekrar</h1><span class="dim">${H.i%H.q.length+1}/${H.q.length}</span></div><p>Dinle, sonra aynı tonlamayla sesli söyle.</p>${/iPhone|iPad/.test(navigator.userAgent)?'<p class="dim">Ses gelmiyorsa iPhone\'un sessiz modunu kapat.</p>':''}<p class="hand huge">${esc(x.s)}</p><p>${esc(x.tr)}</p><div class="row"><button class="btn play" data-a="play" data-v="${esc(x.s)}">Dinle</button>${speeds()}</div>${micBtn('sayIt','Söyle, kontrol edelim',1)}<p id="heard" class="redpen" aria-live="polite"></p><button class="btn ghost" data-a="nextH">Sonraki</button>`;
}

// ─── Tıklamalar
const thisVideo=()=>S.videos.find(x=>x.id===route.s);
const A={
  watchTip(id){const x=VIDEOS.find(v=>v[0]===id);if(!S.videos.some(v=>v.id===id)){const v={id,title:x[1],pos:0};S.videos=[v,...S.videos].slice(0,40);save();}go('video',id);},
  skipTip(id){S.reading.vskip=[...new Set([...(S.reading.vskip||[]),id])];save();render();},
  nextTip(){const id=thisVideo()?.id;stopPlayer();S.videos=S.videos.filter(v=>v.id!==id);A.skipTip(id);const t=videoTips()[0];t?A.watchTip(t[0]):go('video');},
  openVideo(){
    const u=$('#yt').value,id=vidId(u);if(!id)return toast('Bu bir YouTube video bağlantısına benzemiyor');
    let v=S.videos.find(x=>x.id===id);S.videos=S.videos.filter(x=>x!==v);
    if(!v){v={id,pos:secs(u.match(/[?&]t=(\d+)/)?.[1])};videoTitle(v);}
    S.videos=[v,...S.videos].slice(0,40);save();go('video',id);
  },
  dropVideo(v){if(!confirm('Video listeden kaldırılsın mı? Ektiğin kelimeler bahçende kalır.'))return;S.videos=S.videos.filter(x=>x.id!==v);save();render();},
  jump(v){if(!player?.seekTo)return;player.seekTo(+v,true);player.playVideo();},
  catchWord(){
    const t=$('#vw').value.trim(),v=thisVideo();if(!t)return;
    const at=now(),old=findWord(t);$('#vw').value='';
    if(old){old.due=Date.now();delete old.no;save();toast(`${old.word}: ${mean(old)}. Tekrar listene aldım`);fillAt=0;return fillWords();}
    const ctx=lines.filter(l=>l.at!==null&&Math.abs(l.at-at)<25).map(l=>l.text).join(' ').slice(0,600);
    const w=plant(t,'',{vid:v.id,at,...(ctx?{ctx}:{})});w.at=at;caught.push(w);sow(w);showWords();
  },
  saveScript(){const t=$('#vs').value.trim(),v=thisVideo();if(t.length<20)return toast('Önce dökümü yapıştır');v.text=t.slice(0,60000);save();$('#vt').innerHTML=scriptHtml(v);prepErr='';if(!v.qs)prepare(v);else drawAsk();},
  dropScript(){const v=thisVideo();if(!confirm('Döküm silinsin mi?'))return;delete v.text;save();$('#vt').innerHTML=scriptHtml(v);drawAsk();},
  prepare(){prepare(thisVideo());},
  askNow(){const v=thisVideo();ask(v,v.qs.findIndex(q=>q.a===undefined));},
  ansV(x){const v=thisVideo(),q=v.qs[asking];q.a=x;save();drawAsk();},
  // YouTube oynatıcının önüne görünmez bile olsa bir şey koymaya izin vermiyor; bu yüzden düğme hemen altında
  playPause(){
    if(!player?.playVideo)return;
    if(running)return player.pauseVideo();
    if(answered()){asking=-1;drawAsk();}
    const p=player;p.playVideo();setTimeout(()=>{if(player===p&&!running)toast('İlk seferinde videonun üstündeki oynat işaretine dokun');},2500);
  },
  skip(n){if(!player?.seekTo)return;player.seekTo(Math.max(0,Math.min(now()+ +n,(player.getDuration?.()||1e9)-1)),true);setTimeout(drawBar,150);},
  mute(x,b){if(!player?.mute)return;const off=b.getAttribute('aria-pressed')!=='true';off?player.mute():player.unMute();b.setAttribute('aria-pressed',off);b.setAttribute('aria-label',off?'Sesi aç':'Sesi kapat');},
  full(){document.fullscreenElement?document.exitFullscreen():$('.film').requestFullscreen().catch(()=>toast('Tam ekran açılamadı'));},
  ytUi(){const y=scrollY;localStorage.setItem('ea_ytui',ytUi()?'0':'1');stopPlayer();route.t=0;render();scrollTo(0,innerWidth<=600?0:y);toast(ytUi()?'YouTube düğmeleri açıldı':'YouTube düğmeleri gizlendi');},
  goOn(){asking=-1;drawAsk();try{player?.playVideo?.();}catch{}},
  again20(t){asking=-1;drawAsk();A.jump(t);},
  watched(){const v=thisVideo(),q=v.qs?.findIndex(x=>x.a===undefined)??-1;if(q>=0&&!v.rest){v.rest=1;toast('Bitirmeden kalan sorulara bakalım');return ask(v,q);}v.done=1;S.reading.listens=(S.reading.listens||0)+1;bump('v');const n=caught.filter(w=>w.meaning&&S.words.includes(w));if(n.length){toast(`${n.length} kelime yakaladın, hemen bir tekrar edelim`);A.harvest();}else{go('video');toast('İzledin olarak işaretlendi');}},
  talkVideo(){
    if(busy)return;const v=thisVideo(),w=S.words.filter(x=>x.vid===v.id).slice(-6).map(x=>x.word);
    const m=`(YouTube'da ${v.title?`"${v.title}" adlı`:'bir İngilizce'} video izledim.${w.length?` Oradan şunları öğrendim: ${w.join(', ')}.`:''}${v.phr?` Videoda geçen ifadeler: ${v.phr.slice(0,8).map(p=>p[0]).join(', ')}.`:''}${v.qs?` Videoda olanlar: ${v.qs.map(q=>`${q.q} ${q.ans}`).join(' | ')}.`:''} Bunların dışında videoda ne olduğunu uydurma. Bana videoyla ilgili samimi bir soru sor ve bu ifadeleri kullandır. Düzeltme ve puan yazma.)`;
    greeted=true;location.hash='#alex';setTimeout(()=>send(m,1),60);
  },
  settings:()=>openSettings(),account:()=>openSettings(),close:()=>$('dialog[open]')?.close(),
  hear:v=>speak(v),
  play(v,b){if(speaking){hush();b.textContent='Dinle';return;}b.textContent='Durdur';speak(v,{done:()=>{if(b.isConnected)b.textContent='Yeniden dinle';}});},
keep(v,b){const[w,m,ex,def]=JSON.parse(v);if(addWord(w,m,{ex:ex||'',def:def||''}))settle(b,'Bahçende');},
  known(v,b){setKnown(v);save();settle(b,'Biliyorsun');},
  sift(v,b){const k=packs()[v],w=k.words.find(w=>!findWord(w[0])&&!isKnown(w[0]));if(b.dataset.o==='1'){setKnown(w[0]);save();}else{plant(...w);toast(`${w[0]}: ${w[1]}`);}R=null;render();},
  unplant(v){const w=S.words.find(x=>x.id==v);if(!w)return;S.words=S.words.filter(x=>x!==w);caught=caught.filter(x=>x!==w);setKnown(w.word);const d=dayLog();if(d.k)d.k--;save();$('#pop')?.remove();$$('.mine-w').forEach(i=>{if(!findWord(i.textContent))i.classList.remove('mine-w');});},
  useIt(v){if(busy)return;$('#pop')?.remove();const m=`("${v}" ifadesini yeni öğrendim. Bunu günlük bir cümlede kullan, sonra bana bunu kullanarak cevap vereceğim samimi bir soru sor. Düzeltme ve puan yazma.)`;greeted=true;if(route.p==='alex'&&!route.s)send(m,1);else{location.hash='#alex';setTimeout(()=>send(m,1),60);}},
  spark(){send(SWITCH,1);},
  harvest(){startReview(caught.filter(w=>w.meaning&&S.words.includes(w)));caught=[];keepR=true;go('kelimeler','tekrar');},
  choose(v){
    if(R.a!==null)return;
    const w=R.q[R.i],right=v===w.word;R.back=backwards(w);R.was=w.stage;R.a=v;
    schedule(w,right?5:1);if(right)R.ok++;bump('w');speak(w.word);render();
    if(w.stage===FLOWER&&R.was<FLOWER)toast(`${w.word} çiçek açtı! Artık öğrendiklerinde.`);
  },
  nextR(){R.i++;R.a=R.o=null;render();scrollTo(0,0);},
  idea(v,b){const t=$('#say');t.value=b.textContent.replace('…','');grow(t);t.focus();},
  mic:(v,b)=>listen($('#say'),b),
  newChat(){if(confirm('Bu sohbet silinip boş sayfa açılsın mı?')){S.chat=[];S.testing=false;save();render();}},
  test(){if(!aiReady())return openSettings();if(busy)return;S.chat=[];S.testing=true;if(route.p!=='alex'){location.hash='#alex';setTimeout(()=>send('Merhaba, seviyemi ölçer misin?',1),60);}else send('Merhaba, seviyemi ölçer misin?',1);},
  skipTopic(){closeTopic();save();render();},
  levelUp(){const n=nextLevel();Object.assign(S.profile,{level:n,allTopics:CURRICULUM[n],completedTopics:[],currentTopic:CURRICULUM[n][0],topicHits:0});save();render();},
  async translate(v,b){const t=$('#tr').value.trim();if(!t)return;await working(b,async()=>{const r=(await ai([{role:'user',content:t}],'Translate the Turkish text to natural English. Return ONLY the translation.')).trim();$('#out').innerHTML=`<p class="hand big">${fmt(r)}</p><div class="row"><button class="link" data-a="hear" data-v="${esc(r)}">Dinle</button><button class="link" data-a="toAlex" data-v="${esc(r)}">Alex'e götür</button></div>`;});},
  toAlex(v){go('alex');setTimeout(()=>{$('#say').value=v;grow($('#say'));$('#say').focus();},60);},
  async pron(v,b){const w=$('#pw').value.trim();if(!w)return;await working(b||$('[data-a=pron]'),async()=>{const d=await aiJson(`Word: "${w}"`,'Return ONLY JSON: {"ipa":"/.../","tr":"Turkish meaning","def":"simple English definition","tip":"one short Turkish tip on pronouncing it"}. No markdown.');$('#out').innerHTML=`<p class="hand huge">${esc(w)}</p><p class="mean">${esc(d.ipa)}</p><p><b>${esc(d.tr)}</b></p><p>${esc(d.tip)}</p><div class="row"><button class="link" data-a="hear" data-v="${esc(w)}">Dinle</button><button class="link" data-a="keep" data-v="${esc(JSON.stringify([w,d.tr||d.def,'',d.def]))}">Bahçeme ek</button></div>`;speak(w);});},
  addOne(){if(addWord($('#nw').value,$('#nm').value,{ex:$('#ne').value.trim()})){['#nw','#nm','#ne'].forEach(i=>$(i).value='');$('#nw').focus();R=null;}},
  async fill(v,b){const w=$('#nw').value.trim();if(!w)return toast('Önce kelimeyi yaz');await working(b,async()=>{const d=await aiJson(`Word: "${w}"`,'Return ONLY JSON: {"tr":"Turkish meaning","ex":"short English example sentence"}. No markdown.');$('#nm').value=d.tr||'';$('#ne').value=d.ex||'';});},
  addMany(){importRows($('#many').value.split('\n').map(l=>l.split(/\s+[-–—]\s+|\t|;/)));$('#many').value='';},
  setMean(v){const w=S.words.find(x=>x.id==v),m=document.getElementById('m'+v).value.trim();if(!w||!m)return toast('Önce anlamını yaz');w.meaning=m;delete w.no;delete w.ctx;delete w.tap;save();document.activeElement?.blur();$('#words').innerHTML=wordList($('#find')?.value||'',route.s==='ogrendim');toast(`${w.word}: ${m}`);},
  drop(v){const w=S.words.find(x=>x.id==v);if(w&&confirm(`${w.word} silinsin mi?`)){S.words=S.words.filter(x=>x!==w);R=null;save();render();}},
  again(){R=null;render();},
  quizType(){Q_TYPE=Q_TYPE==='pick'?'type':'pick';Q=null;render();},
  answer(v){Q.a=v;render();},answerText(){const v=$('#qa').value;if(v.trim())A.answer(v);},nextQ(){Q=null;render();$('#qa')?.focus();},
  readAloud(v,b){if(speaking){hush();b.textContent='Sesli oku';return;}b.textContent='Durdur';speak(textOf(route.s).text,{done:()=>{if(b.isConnected)b.textContent='Sesli oku';}});},
  tool(v){tool=tool===v?'':v;$('#text').className='text'+(tool?' t-'+tool:'');$$('[data-a=tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===tool));if(tool)toast({tr:'Çevirmek istediğin cümleye dokun',hl:'İşaretlemek istediğin cümleye dokun',pen:'Metnin üstüne çiz; kaydırmak için kalemi kapat'}[tool]);},
  wipe(){const id=textId();if(!S.annot[id]?.length)return;if(confirm('Bu metindeki işaretler ve çizimler silinsin mi?')){delete S.annot[id];save();render();}},
  doneReading(){const t=textOf(route.s);S.reading.count++;S.reading.done=[...new Set([...(S.reading.done||[]),t.title])];bump('r');hush();const n=caught.filter(w=>w.meaning&&S.words.includes(w));if(!n.length){go('oku');toast('Okudun olarak işaretlendi');return;}$('#out').innerHTML=`<h2>${n.length} kelime yakaladın</h2><p class="hand">${n.map(w=>esc(w.word)).join(', ')}</p><p>Hemen şimdi bir kez çalışırsan akılda daha kolay kalır.</p><div class="row"><button class="btn" data-a="harvest">Şimdi çalış</button><a class="link" href="#oku">Sonra</a></div>`;$('#out').scrollIntoView({block:'center'});},
  async ask3(v,b){if(!aiReady())return openSettings();await working(b,async()=>{T=await aiJson('Passage:\n'+textOf(route.s).text,'Create 3 multiple-choice comprehension questions. Return ONLY a JSON array: [{"q":"question","opts":["A","B","C"],"ans":"exact text of the correct option","exp":"short explanation in Turkish"}]. No markdown.');$('#out').innerHTML='<h2>Sorular</h2>'+quizBox(T);});},
  pickQ(v,b){const q=(route.s==='dinle'?L.q[L.i].qs:T)[v],f=b.closest('fieldset');f.querySelectorAll('button').forEach(x=>{x.disabled=true;if(x.dataset.o===q.ans)x.classList.add('ok');});const ok=b.dataset.o===q.ans;if(!ok)b.classList.add('bad');const p=f.querySelector('.redpen');p.hidden=false;p.textContent=(ok?'Doğru! ':'')+(q.exp||(ok?'':'Doğrusu: '+q.ans));},
  async generate(v,b){const lv=$('#gl').value,topic=$('#gt').value.trim()||'günlük hayat';if(!aiReady())return openSettings();await working(b,async()=>{const r=(await ai([{role:'user',content:`Konu: ${topic}\nTür: ${$('#gs').value}\nSeviye: ${lv}\nYaklaşık ${$('#gw').value} kelime. İlk satıra yalnızca kısa bir başlık, sonra metni yaz; paragrafların arasında boş satır bırak. Yalnızca İngilizce yaz, Markdown kullanma.`}],'Sen seviyeye uygun İngilizce okuma metinleri yazan bir öğretmensin.')).trim().split('\n');S.own={title:r[0].replace(/^[#*\s]+|\*+$/g,''),level:lv,text:r.slice(1).join('\n').trim()};write('ea_own',S.own);go('oku','metin');});},
  ownText(){const t=$('#own').value.trim();if(!t)return toast('Önce metni yapıştır');S.own={title:'Kendi metnim',level:'',text:t};write('ea_own',S.own);go('oku','metin');},
  ansL(v){const x=L.q[L.i];L.a=v;L.sown=false;if(v===x.ans)L.ok++;else if(x.w&&!findWord(x.w[0])){plant(...x.w);L.sown=true;}heard();render();},
  nextL(){if(LT==='metin')heard();L.i++;L.a=null;hush();render();},relisten(){L=null;render();},
  checkD(){const v=$('#dt').value;if(!v.trim())return toast('Önce duyduğunu yaz');D.a=v;heard();render();},nextD(){D.i++;D.a=null;hush();render();},
  sayIt(v,b){
    const x=H.q[H.i%H.q.length],box={value:'',style:{}},say=t=>{if($('#heard'))$('#heard').textContent=t;};if(!rec)say('');
    listen(box,b,{once:1,heard:t=>say(`Duyduğum: ${t}`),after:t=>{
      if(!t)return;
      const h=plain(t),miss=plain(x.s).filter(w=>!h.includes(w));
      say(miss.length?`Duyduğum: ${t}. Şunları yeniden dene: ${miss.join(', ')}`:'Her kelimeyi anladım!');
    }});
  },
  nextH(){heard();H.i++;hush();render();},
  async signOut(){if(!confirm('Bütün uygulamalardan çıkış yapılsın mı?'))return;await sb.auth.signOut();A.close();toast('Çıkış yapıldı');}
};
let keepR=false;
// Biliyorum / bilmiyordum seçilince düğmelerin yerine sonucu yazar
function settle(b,t){const r=b.closest('.know');if(r)r.innerHTML=`<span class="dim">${t}</span>`;else b.replaceWith(Object.assign(document.createElement('span'),{className:'dim',textContent:t}));}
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
      catch(e){if(!e.busy){S.keys.ai=old;b.disabled=false;b.textContent='Kaydet';$('#keyErr').textContent=e.message;return;}}
    }
  }
  S.reading.autoplay=$('#auto').checked;
  localStorage.setItem('ea_voice',$('#voice').value);setTheme($('#night').checked?'n-dark':'n-light');
  save();A.close();render();fillAt=0;fillWords();toast(aiReady()?`Kaydedildi, Alex ${aiOf(aiKey())?.name||'yapay zekâ'} ile çalışıyor`:'Kaydedildi');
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
    authed=true;const was=user?.id;user=s?.user||null;if(user?.id!==was)ready=false;who();
    setTimeout(user&&!ready?pull:wake,0); // bu fonksiyonun içinden Supabase çağırmak kilitleyebilir
  });
}
function who(ok){const b=$('#who');b.textContent=user?'Ayarlar':'Giriş yap';b.dataset.warn=user&&ok===false?'1':'';b.title=user?(ok===false?'Kaydedilemedi, yeniden denenecek':user.email):'';}
async function push(){
  clearTimeout(timer);if(!user||!ready)return;
  const sent=change,at=new Date().toISOString();
  try{
    const{error}=await sb.from('user_data').upsert({user_id:user.id,vocab:S.vocab,alex:S.alex,reading:S.reading,learner_profile:S.profile,df_words:S.words,keys:S.keys,
      extra:{learn:read('ea_learn_prog',{}),annot:S.annot,theme:theme(),chat:S.chat,video:S.videos},updated_at:at});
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
    if(foreign){Object.assign(S,{vocab:[],alex:{...ALEX0},reading:{count:0,wordsSaved:0},keys:{...KEYS0},profile:null,words:[],annot:{},chat:[],videos:[],own:null});localStorage.removeItem('ea_learn_prog');localStorage.removeItem('ea_own');}
    if(d&&!(dirty&&same)){
      const x=d.extra||{};
      if(dirty){
        S.vocab=join(d.vocab,S.vocab);S.words=join(d.df_words,S.words);
        if((d.alex?.xp||0)>=S.alex.xp)S.alex={...S.alex,...d.alex};
        const l=S.reading,c=d.reading||{};S.reading={...l,...c};
        ['count','wordsSaved','listens'].forEach(k=>{S.reading[k]=Math.max(l[k]||0,c[k]||0);});
        S.reading.done=[...new Set([...(c.done||[]),...(l.done||[])])];S.reading.known=[...new Set([...(c.known||[]),...(l.known||[])])];
        if(l.day&&(!c.day||l.day.d>c.day.d)){S.reading.day=l.day;S.reading.streak=l.streak;}
        S.profile=S.profile||d.learner_profile||null;
        S.keys={...d.keys,...Object.fromEntries(Object.entries(S.keys).filter(x=>x[1]))};
        write('ea_learn_prog',{...read('ea_learn_prog',{}),...x.learn});
        S.annot={...x.annot,...S.annot};if(!S.chat.length)S.chat=x.chat||[];
        S.videos=[...S.videos,...(x.video||[]).filter(v=>!S.videos.some(o=>o.id===v.id))];
      }else{
        S.vocab=d.vocab||[];S.words=d.df_words||[];S.alex={...S.alex,...d.alex};S.reading={...S.reading,...d.reading};
        S.profile=d.learner_profile||null;S.keys={...S.keys,...d.keys};write('ea_learn_prog',x.learn||{});S.annot=x.annot||{};S.chat=x.chat||[];S.videos=x.video||[];
      }
      if(x.theme!==undefined&&!(dirty&&theme()))setTheme(x.theme);
    }
    const moved=upgrade();
    localStorage.setItem('ea_uid',id);if(d)localStorage.setItem('ea_sync',d.updated_at);
    store();ready=true;R=Q=null;
    if(!d||dirty||moved){localStorage.setItem('ea_dirty','1');await push();}else{localStorage.removeItem('ea_dirty');who(true);}
    if(!document.activeElement?.matches('input,textarea')&&!busy&&!(route.p==='video'&&player))render();
    if($('#settings').open&&!$('#key')?.value)openSettings();
  }catch(e){who(false);console.warn('Bulut okuma:',e);toast('Hesabındaki veriler okunamadı, yeniden denenecek');}
  finally{loading=false;}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!sb||ready||!user&&authed))fillWords();});
addEventListener('online',()=>{fillAt=0;fillWords();if(user&&localStorage.getItem('ea_dirty')==='1')ready?push():pull();});

// ─── Çizim ve olaylar
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{t.hidden=true;},3200);}
const grow=t=>{
  if(!t.scrollHeight)return;
  const y=scrollY,h=t.offsetHeight;t.style.height='auto';t.style.height=Math.min(t.scrollHeight,156)+t.offsetHeight-t.clientHeight+'px';
  if(t.offsetHeight!==h)scrollTo(0,y+t.offsetHeight-h); // kutu büyüdükçe Alex'in sorusu altında kalmasın
};
const toEnd=()=>scrollTo(0,document.body.scrollHeight);
// Alex'in son mesajının başını sekmelerin altına getirir; öğrencinin yazısı kısaysa o da üstte görünür.
// Cevap yazılırken parmağıyla kaydırırsa sayfa artık kendi kendine oynamaz.
let follow=false;
function toStart(){
  if(!follow)return;
  const a=$('#live .alex')||$$('#log .alex').pop();if(!a)return toEnd();
  const top=innerWidth<900?54:0,me=$$('#log .mine').pop(),r=me?.getBoundingClientRect(),near=r&&r.top<a.getBoundingClientRect().top&&r.height<=innerHeight*.28&&me===($('#live .alex')?$('#log').lastElementChild:a.previousElementSibling);
  scrollTo(0,Math.max(0,(near?r.top:a.getBoundingClientRect().top)+scrollY-top-14));
}
for(const e of['touchmove','wheel'])addEventListener(e,()=>{follow=false;},{passive:true});
function render(){
  $('#pop')?.remove();
  $('#page').innerHTML=V[route.p]();$('#page').dataset.p=route.p;
  $$('nav a').forEach(a=>{const on=a.hash==='#'+route.p;on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});
  setupInk();setTimeout(wake,0);if(route.p==='video'&&route.s){player=null;startPlayer();}
}
function onRoute(){
  const[p,...s]=location.hash.slice(1).split('/');hush();rec?.stop();
  stopPlayer();const same=route.p===p;route={p:V[p]?p:'bugun',s:p==='video'?s[0]||'':s.join('/'),t:p==='video'?s[1]:0};playing=route.p==='video'?route.s:'';
  if(!keepR)R=null;keepR=false;asking=-1;prepErr='';prepLate=0;clearTimeout(prepTimer);if(!/^(oku\/(\d+|metin)|video\/.+)$/.test(route.p+'/'+route.s))caught=[];
  tool='';T=null;render();route.p==='alex'&&!route.s&&S.chat.length?(follow=true,toStart()):scrollTo(0,0);
}
addEventListener('hashchange',onRoute);
// Çubuk sürüklenirken video yerinde kalır, bırakınca oraya gider
document.addEventListener('input',e=>{if(e.target.id==='sk'){dragging=true;drawBar();}});
document.addEventListener('change',e=>{if(e.target.id==='sk'){player?.seekTo?.(+e.target.value,true);setTimeout(()=>{dragging=false;drawBar();},400);}});
// Parmağı yana kaydırınca yandaki sayfa açılır. Ekranın kenarından başlayan hareket Safari'nin geri dönmesine kalır;
// video açıkken, kalemle çizerken, kutuda yazı varken ve yana kayan yerlerde sayfa değişmez.
const PAGES=['bugun','alex','kelimeler','oku','video'];let swipe=null;
document.addEventListener('touchstart',e=>{
  const t=e.touches[0];swipe=null;
  if(e.touches.length>1||t.clientX<32||t.clientX>innerWidth-32||innerWidth>=900||document.querySelector('dialog[open]')||rec||route.p==='video'&&route.s||tool==='pen'||e.target.closest('input,textarea,select,.subs,nav,.film')||$('#say')?.value.trim())return;
  swipe={x:t.clientX,y:t.clientY,at:Date.now()};
},{passive:true});
document.addEventListener('touchend',e=>{
  const s=swipe;swipe=null;if(!s||Date.now()-s.at>700||String(getSelection()))return;
  const t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;if(Math.abs(dx)<70||Math.abs(dx)<2.5*Math.abs(dy))return;
  const to=PAGES[PAGES.indexOf(route.p)+(dx<0?1:-1)];if(!to)return;
  go(to);const p=$('#page');p.classList.remove('fromR','fromL');void p.offsetWidth;p.classList.add(dx<0?'fromR':'fromL');
},{passive:true});
$('#page').addEventListener('animationend',e=>{if(e.target.id==='page')e.target.classList.remove('fromR','fromL');});
document.addEventListener('mousedown',e=>{if(e.target.closest('.ask button'))e.preventDefault();}); // düğmeye basınca klavye kapanıp kutu kaymasın
addEventListener('resize',()=>{if($('#ink'))setupInk();});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');
  if(!e.target.closest('#pop'))$('#pop')?.remove();
  if(b){e.preventDefault();A[b.dataset.a](b.dataset.v,b);return;}
  if(e.target.tagName==='I'&&e.target.closest('.tap'))return void wordPop(e.target);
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
// Video sayfasında klavye: boşluk başlatır/durdurur, F tam ekran, oklar 5 saniye, M ses
document.addEventListener('keydown',e=>{
  if(route.p!=='video'||!route.s||!player?.playVideo||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||document.querySelector('dialog[open]'))return;
  const t=e.target,k=e.key.toLowerCase(),sk=t.id==='sk';
  if(!sk&&t.closest?.('input,textarea,select')||t.closest?.('button,a,summary')&&t.matches(':focus-visible')&&k===' ')return;
  const act={' ':()=>A.playPause(),f:()=>A.full(),m:()=>A.mute('',$('#mu')),...(sk?{}:{arrowleft:()=>A.skip(-5),arrowright:()=>A.skip(5)})}[k];
  if(!act)return;
  e.preventDefault();if(!sk&&t!==document.body)t.blur?.();if(!e.repeat||k.startsWith('arrow'))act();
});
// Videoya tıklayınca klavye YouTube'un penceresine geçer; tuşlar çalışmaya devam etsin diye sayfaya geri alınır
addEventListener('blur',()=>setTimeout(()=>{const f=document.activeElement;if(f?.tagName==='IFRAME'&&!ytUi()&&$('.film')?.contains(f)&&$('.film').matches(':hover')){f.blur();window.focus();}},150));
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

load();S.own=read('ea_own',null);if(upgrade())save();
setTheme(theme());cloud();who();onRoute();
