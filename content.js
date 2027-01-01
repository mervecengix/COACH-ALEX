// Uygulamadaki hazır içerik: metinler, kelime paketleri, dinleme alıştırmaları, konu listesi.

// Konular dil bilgisi başlıkları değil, günlük hayattan durumlar.
const CURRICULUM = {
  'A2': ['Tanışma, havadan sudan sohbet','Günlük işler (get up, put on, turn off)','Kafede ve markette','Arkadaşlarla plan (hang out, come over)','Başından geçeni anlatmak'],
  'B1': ['Plan yapmak, ertelemek (put off, call off)','Arkadaşlık ve aile (get along, make up)','İş ve okul günü (catch up, run out of)','Dertleşmek (cheer up, calm down)','Yolda ve tatilde (set off, look forward to)'],
  'B2': ['Fikrini rahatça söylemek (bring up, go along with)','Sorun çözmek (sort out, figure out)','Hikâye anlatmak (end up, turn out)','Alışkanlıkları değiştirmek (take up, cut down on)','Samimi dil ve şakalaşma'],
  'C1': ['Deyimlerle doğal konuşmak','Tartışırken tonu ayarlamak (back down, play down)','İkna etmek, sözünü tutmak (follow through, live up to)','Dizi ve sokak dili','İnce anlam farkları']
};

// Günlük İngilizce: [ifade, Türkçesi, örnek, seviye]
const PHRASALS = [
  ["get up", "yataktan kalkmak", "I get up at seven on weekdays.", "A2"],
  ["wake up", "uyanmak", "I woke up late today.", "A2"],
  ["hang out", "takılmak, vakit geçirmek", "We hang out at the park on Sundays.", "A2"],
  ["come over", "(birinin evine) uğramak", "Do you want to come over tonight?", "A2"],
  ["put on", "giymek", "Put on your jacket, it's cold.", "A2"],
  ["take off", "çıkarmak (giysi); kalkmak (uçak)", "Take off your shoes, please.", "A2"],
  ["turn off", "kapatmak (cihaz)", "Turn off the lights before you leave.", "A2"],
  ["turn up", "sesini açmak; çıkagelmek", "Turn up the music, I love this song.", "A2"],
  ["pick up", "almak, alıp gelmek", "I'll pick you up at six.", "A2"],
  ["look for", "aramak", "I'm looking for my keys.", "A2"],
  ["find out", "öğrenmek, ortaya çıkarmak", "I found out the truth yesterday.", "A2"],
  ["give back", "geri vermek", "Can you give back my book?", "A2"],
  ["sit down", "oturmak", "Sit down and tell me everything.", "A2"],
  ["eat out", "dışarıda yemek", "We eat out once a week.", "A2"],
  ["grab a coffee", "bir kahve içmek", "Let's grab a coffee after class.", "A2"],
  ["no worries", "sorun değil", "No worries, take your time.", "A2"],
  ["give up", "vazgeçmek, bırakmak", "Don't give up, you're almost there.", "B1"],
  ["put off", "ertelemek", "I keep putting off my homework.", "B1"],
  ["call off", "iptal etmek", "They called off the picnic because of the rain.", "B1"],
  ["get along with", "iyi geçinmek", "I get along with my sister.", "B1"],
  ["run out of", "bitmek, tükenmek", "We ran out of milk.", "B1"],
  ["catch up", "arayı kapatmak, hasret gidermek", "Let's catch up this weekend.", "B1"],
  ["cheer up", "neşelenmek, neşelendirmek", "Cheer up, tomorrow is a new day.", "B1"],
  ["calm down", "sakinleşmek", "Calm down and take a deep breath.", "B1"],
  ["show up", "çıkagelmek, ortaya çıkmak", "He showed up an hour late.", "B1"],
  ["look forward to", "iple çekmek", "I'm looking forward to the holiday.", "B1"],
  ["figure out", "çözmek, anlamak", "I can't figure out this map.", "B1"],
  ["drop by", "uğramak", "Drop by whenever you like.", "B1"],
  ["fall out", "arası bozulmak", "They fell out over money.", "B1"],
  ["make up", "barışmak; uydurmak", "We argued, but we made up quickly.", "B1"],
  ["set off", "yola çıkmak", "We set off early in the morning.", "B1"],
  ["I'm in", "ben varım", "Pizza tonight? I'm in!", "B1"],
  ["end up", "sonunda kendini bulmak", "We got lost and ended up at the beach.", "B2"],
  ["turn out", "meğer öyle olmak, sonuçlanmak", "It turned out to be a great day.", "B2"],
  ["sort out", "halletmek", "I need to sort out my room.", "B2"],
  ["cut down on", "azaltmak", "I'm trying to cut down on sugar.", "B2"],
  ["take up", "(hobiye) başlamak", "She took up painting last year.", "B2"],
  ["come up with", "(fikir) bulmak", "Who came up with this idea?", "B2"],
  ["put up with", "katlanmak", "I can't put up with the noise.", "B2"],
  ["let down", "hayal kırıklığına uğratmak", "I don't want to let you down.", "B2"],
  ["get over", "atlatmak", "It took me weeks to get over the flu.", "B2"],
  ["go along with", "uymak, kabul etmek", "I'll go along with your plan.", "B2"],
  ["bring up", "konusunu açmak", "Don't bring up work tonight.", "B2"],
  ["it's up to you", "sana kalmış", "Cinema or dinner, it's up to you.", "B2"],
  ["back down", "geri adım atmak", "She never backs down in an argument.", "C1"],
  ["brush off", "geçiştirmek", "He brushed off my question.", "C1"],
  ["play down", "önemsiz göstermek", "He played down the problem.", "C1"],
  ["follow through", "sonunu getirmek", "She always follows through on her plans.", "C1"],
  ["opt out", "dahil olmamayı seçmek", "You can opt out at any time.", "C1"],
  ["live up to", "beklentiyi karşılamak", "The film lived up to the hype.", "C1"],
  ["get away with", "yanına kâr kalmak", "You won't get away with this.", "C1"],
  ["hit it off", "hemen kaynaşmak", "We hit it off right away.", "C1"]
];

const PASSAGES=[
  {title:'The Morning Routine',level:'A2',words:150,text:`Every morning, Sarah wakes up at seven o'clock. She gets out of bed and goes to the bathroom to wash her face and brush her teeth. Then she goes to the kitchen to make breakfast.\n\nSarah usually eats eggs and toast for breakfast. She also drinks a cup of coffee. While she eats, she reads the news on her phone.\n\nAfter breakfast, Sarah gets dressed and checks her bag. She needs her keys, her phone, and her wallet. She walks to the bus stop near her house. The bus comes at eight thirty. She arrives at the office at nine o'clock, ready to start the day.`},
  {title:'The Coffee Shop',level:'B1',words:200,text:`The small coffee shop on Maple Street had been there for over twenty years. Everyone in the neighborhood knew it as a place where you could sit for hours without anyone rushing you out. The owner, Mr. Chen, believed that good coffee needed time to be enjoyed properly.\n\nOn rainy afternoons, the shop filled up with people seeking warmth and connection. Students spread their textbooks across the wooden tables, and office workers stopped in for a quick espresso. The smell of freshly ground coffee mixed with cinnamon created an atmosphere that was difficult to find anywhere else.\n\nWhen a large chain coffee shop opened two blocks away, many people worried that Mr. Chen would lose his business. Instead, new customers discovered his little shop and immediately became regulars. Quality, it seemed, always found its audience.`},
  {title:'The Power of Habits',level:'B1',words:210,text:`Habits shape nearly every aspect of our daily lives. Scientists have discovered that habits form through a simple loop: a cue triggers a routine, which is followed by a reward. Over time, this loop becomes deeply encoded in our brains.\n\nThe good news is that understanding this loop gives us the power to change habits deliberately. When you want to break a bad habit, the key is not to fight the cue or eliminate the reward, but to replace the routine with something healthier. This is why people who successfully quit smoking often replace cigarettes with chewing gum or short walks.\n\nBuilding new habits works the same way. Choose a clear cue, design a simple routine, and attach a meaningful reward. Research shows that on average it takes about 66 days — not the commonly cited 21 — to form a new habit. Patience and consistency are everything.`},
  {title:'Why Cities Are Getting Hotter',level:'B2',words:230,text:`Urban areas around the world are experiencing significantly higher temperatures than the surrounding countryside — a phenomenon scientists call the urban heat island effect. The causes are well understood. Cities replace natural vegetation with concrete and asphalt, which absorb and store heat far more efficiently than soil and plants. Tall buildings trap warm air and block cooling breezes. And the sheer density of human activity — traffic, industry, air conditioning — pumps additional heat into the urban atmosphere.\n\nThe consequences are serious. During heatwaves, which are becoming more frequent due to climate change, city residents face substantially elevated health risks. The elderly and those without air conditioning are particularly vulnerable.\n\nCities are responding with a range of creative interventions. Green roofs covered in plants help cool buildings from above. Tree-lined streets provide shade and release moisture into the air. Some cities are even experimenting with painting rooftops white to reflect sunlight. These measures cannot solve the underlying climate crisis, but they can meaningfully reduce the human cost of rising temperatures.`},
  {title:'Emotional Intelligence',level:'B2',words:220,text:`For most of the twentieth century, intelligence was measured almost exclusively through cognitive ability — the kind assessed by IQ tests. But in the 1990s, psychologists began arguing that another form of intelligence was equally important for success in life: emotional intelligence.\n\nEmotional intelligence refers to the ability to recognize, understand, and manage both your own emotions and those of the people around you. It encompasses skills like empathy, self-awareness, emotional regulation, and social fluency. Research suggests that people with high emotional intelligence tend to have stronger relationships, perform better under pressure, and demonstrate more effective leadership.\n\nCritically, unlike IQ — which remains relatively stable throughout life — emotional intelligence can be developed and improved through deliberate practice. Techniques such as mindfulness meditation, journaling about emotional experiences, and actively seeking feedback from others have all been shown to strengthen emotional awareness over time.`},
  {title:'Artificial Intelligence Today',level:'B2',words:230,text:`Artificial intelligence has moved from science fiction into everyday life with remarkable speed. Systems that generate human-like text, recognize faces, diagnose diseases, and translate languages in real time have become tools accessible to anyone with a smartphone.\n\nAs AI capabilities expand, so do concerns about privacy, economic displacement, and the reliability of AI-generated information. When algorithms make decisions about loan applications, job candidates, or medical treatments, questions of fairness become urgent.\n\nProponents argue that AI represents an unprecedented opportunity. A doctor in a remote village can access diagnostic support previously available only at major hospitals. Researchers can analyze data in hours that would have required years of human effort. Critics counter that benefits are unevenly distributed and that the rapid pace of deployment outstrips society's ability to regulate the technology.\n\nThe choices made in the next few years — about transparency, regulation, and values — will shape the role of artificial intelligence for generations to come.`},
  {title:'The Art of Deep Focus',level:'C1',words:240,text:`In an era defined by perpetual connectivity and the relentless fragmentation of attention, the capacity for sustained intellectual concentration has become paradoxically both more valuable and more elusive. Cognitive scientists have documented what many knowledge workers experience intuitively: that thinking produced during periods of deep, uninterrupted focus differs categorically from the output of a mind perpetually skimming across surfaces.\n\nStudies examining knowledge workers found that interruptions — even brief ones — impose substantial cognitive costs. The mind must expend considerable effort reconstructing the mental scaffolding that deep work requires. Some researchers estimate that the true cost of a two-minute interruption may consume fifteen or more minutes of productive thinking time.\n\nRebuilding the capacity for deep focus requires treating it as a skill — one that atrophies without deliberate practice and strengthens through consistent cultivation, much like physical fitness or musical mastery. The enemy is not technology itself, but the habits of distraction we have allowed technology to cultivate in us.`},
  {title:'The Philosophy of Language',level:'C1',words:220,text:`Language is so fundamental to human experience that we rarely pause to consider how extraordinary it is. With a finite set of sounds and grammatical rules, any human being can produce an infinite number of sentences — including sentences that have never been uttered before in the history of the species. The linguist Noam Chomsky called this property "the infinite use of finite means."\n\nBut language is more than a communication tool. Many philosophers and cognitive scientists argue that language actively shapes the way we perceive and think about reality. The Sapir-Whorf hypothesis, in its stronger form, claims that the language we speak determines the thoughts we can think. While this extreme version has largely been discredited, substantial evidence suggests that language does influence perception in subtle ways — affecting everything from how we remember colors to how we conceptualize time and space.\n\nWhat remains certain is that the relationship between language, thought, and reality is far more complex and intimate than common sense suggests.`}
];

const WORD_PACKS={
  a1:{label:'Temel Kelimeler',level:'A1',emoji:'🌱',words:[
    ['house','ev'],['water','su'],['food','yemek'],['family','aile'],['friend','arkadaş'],
    ['time','zaman'],['day','gün'],['night','gece'],['morning','sabah'],['evening','akşam'],
    ['book','kitap'],['school','okul'],['work','iş'],['money','para'],['city','şehir'],
    ['country','ülke'],['name','isim'],['age','yaş'],['color','renk'],['number','sayı'],
    ['big','büyük'],['small','küçük'],['good','iyi'],['bad','kötü'],['happy','mutlu'],
    ['sad','üzgün'],['hot','sıcak'],['cold','soğuk'],['new','yeni'],['old','eski'],
    ['fast','hızlı'],['slow','yavaş'],['easy','kolay'],['difficult','zor'],['beautiful','güzel'],
    ['ugly','çirkin'],['right','doğru'],['wrong','yanlış'],['open','açık'],['close','kapalı']
  ]},
  a2:{label:'Günlük Fiiller',level:'A2',emoji:'🌿',words:[
    ['go','gitmek'],['come','gelmek'],['eat','yemek yemek'],['drink','içmek'],['sleep','uyumak'],
    ['walk','yürümek'],['run','koşmak'],['speak','konuşmak'],['listen','dinlemek'],['read','okumak'],
    ['write','yazmak'],['watch','izlemek'],['look','bakmak'],['give','vermek'],['take','almak'],
    ['buy','satın almak'],['sell','satmak'],['make','yapmak'],['think','düşünmek'],['know','bilmek'],
    ['understand','anlamak'],['learn','öğrenmek'],['teach','öğretmek'],['help','yardım etmek'],['need','ihtiyaç duymak'],
    ['want','istemek'],['like','hoşlanmak'],['love','sevmek'],['remember','hatırlamak'],['forget','unutmak'],
    ['start','başlamak'],['finish','bitirmek'],['stay','kalmak'],['leave','ayrılmak'],['arrive','varmak'],
    ['wait','beklemek'],['meet','buluşmak']
  ]},
  b1:{label:'Sık Kullanılan Sıfatlar',level:'B1',emoji:'🌸',words:[
    ['important','önemli'],['interesting','ilginç'],['boring','sıkıcı'],['exciting','heyecan verici'],['dangerous','tehlikeli'],
    ['safe','güvenli'],['expensive','pahalı'],['cheap','ucuz'],['strong','güçlü'],['weak','zayıf'],
    ['healthy','sağlıklı'],['tired','yorgun'],['hungry','aç'],['thirsty','susamış'],['comfortable','rahat'],
    ['crowded','kalabalık'],['empty','boş'],['clean','temiz'],['dirty','kirli'],['careful','dikkatli'],
    ['honest','dürüst'],['polite','kibar'],['rude','kaba'],['friendly','arkadaş canlısı'],['shy','utangaç'],
    ['confident','kendinden emin'],['nervous','gergin'],['calm','sakin'],['angry','kızgın'],['worried','endişeli'],
    ['surprised','şaşırmış'],['confused','kafası karışık'],['proud','gururlu'],['generous','cömert'],['lazy','tembel'],
    ['stubborn','inatçı']
  ]},
  b2:{label:'İş İngilizcesi',level:'B2',emoji:'🌺',words:[
    ['meeting','toplantı'],['deadline','son teslim tarihi'],['project','proje'],['budget','bütçe'],['client','müşteri'],
    ['colleague','iş arkadaşı'],['manager','yönetici'],['employee','çalışan'],['salary','maaş'],['contract','sözleşme'],
    ['negotiate','müzakere etmek'],['decision','karar'],['strategy','strateji'],['report','rapor'],['presentation','sunum'],
    ['schedule','program'],['task','görev'],['goal','hedef'],['achievement','başarı'],['promotion','terfi'],
    ['resign','istifa etmek'],['interview','mülakat'],['resume','özgeçmiş'],['experience','deneyim'],['responsibility','sorumluluk'],
    ['teamwork','ekip çalışması'],['feedback','geri bildirim'],['deal','anlaşma'],['invoice','fatura'],['qualification','yeterlilik']
  ]},
  trv:{label:'Seyahat Kelimeleri',level:'B1',emoji:'🌻',words:[
    ['airport','havalimanı'],['passport','pasaport'],['ticket','bilet'],['luggage','bagaj'],['flight','uçuş'],
    ['delay','gecikme'],['boarding','biniş'],['customs','gümrük'],['hotel','otel'],['reservation','rezervasyon'],
    ['reception','resepsiyon'],['currency','para birimi'],['exchange','döviz bozdurma'],['map','harita'],['tourist','turist'],
    ['guide','rehber'],['souvenir','hediyelik eşya'],['journey','yolculuk'],['destination','varış noktası'],['itinerary','seyahat planı'],
    ['departure','kalkış'],['arrival','varış'],['gate','kapı (uçuş)'],['visa','vize'],['embassy','büyükelçilik']
  ]},
  c1:{label:'Akademik Kelimeler',level:'C1',emoji:'💐',words:[
    ['analyze','analiz etmek'],['evaluate','değerlendirmek'],['hypothesis','hipotez'],['research','araştırma'],['evidence','kanıt'],
    ['theory','teori'],['concept','kavram'],['methodology','metodoloji'],['significant','önemli/anlamlı'],['consequently','sonuç olarak'],
    ['furthermore','ayrıca'],['nevertheless','yine de'],['subsequently','daha sonra'],['contradict','çelişmek'],['emphasize','vurgulamak'],
    ['demonstrate','göstermek/kanıtlamak'],['imply','ima etmek'],['assume','varsaymak'],['perspective','bakış açısı'],['criterion','kriter'],
    ['phenomenon','olgu'],['framework','çerçeve'],['correlation','ilişki/korelasyon'],['comprehensive','kapsamlı'],['ambiguous','belirsiz'],
    ['coherent','tutarlı'],['plausible','makul/inandırıcı'],['arbitrary','keyfi'],['inevitable','kaçınılmaz'],['sufficient','yeterli']
  ]}
};

const WORD_SETS=[
  {id:'b1-essentials',name:'B1 Temel Kelimeler',level:'B1',words:[
    {w:'achieve',m:'to successfully reach a goal',tr:'başarmak, elde etmek',ex:'She worked hard to achieve her dream.'},
    {w:'benefit',m:'an advantage or something useful',tr:'fayda, avantaj',ex:'Exercise has many benefits for health.'},
    {w:'challenge',m:'something difficult that requires effort',tr:'zorluk, meydan okuma',ex:'Learning a new language is a real challenge.'},
    {w:'confident',m:'feeling certain about your abilities',tr:'kendinden emin',ex:'She felt confident before the presentation.'},
    {w:'crucial',m:'extremely important',tr:'çok önemli, kritik',ex:'Sleep is crucial for good health.'},
    {w:'currently',m:'at the present time',tr:'şu anda, halen',ex:'She is currently studying for her exams.'},
    {w:'decade',m:'a period of ten years',tr:'on yıl',ex:'A lot has changed in the last decade.'},
    {w:'demand',m:'a strong need or request',tr:'talep, istemek',ex:'There is a high demand for English speakers.'},
    {w:'environment',m:'the natural world around us',tr:'çevre, ortam',ex:'We must protect the environment.'},
    {w:'expand',m:'to become or make larger',tr:'genişlemek, büyümek',ex:'The company plans to expand internationally.'},
    {w:'focus',m:'to concentrate on something',tr:'odaklanmak',ex:'Try to focus on one task at a time.'},
    {w:'influence',m:'the power to affect others',tr:'etki, etkilemek',ex:'Music has a strong influence on mood.'},
    {w:'majority',m:'more than half of a group',tr:'çoğunluk',ex:'The majority of students passed the exam.'},
    {w:'manage',m:'to control or deal with something',tr:'yönetmek, başarmak',ex:'She manages a team of ten people.'},
    {w:'opportunity',m:'a chance to do something good',tr:'fırsat',ex:'This job is a great opportunity.'},
    {w:'pattern',m:'a repeated set of events or shapes',tr:'örüntü, kalıp',ex:'Scientists noticed a pattern in the data.'},
    {w:'reduce',m:'to make smaller or less',tr:'azaltmak',ex:'We need to reduce plastic waste.'},
    {w:'significant',m:'important and meaningful',tr:'önemli, anlamlı',ex:'There was a significant improvement in her grades.'},
    {w:'specific',m:'clearly defined, not general',tr:'belirli, özel',ex:'Can you give a specific example?'},
    {w:'strategy',m:'a plan for achieving a goal',tr:'strateji',ex:'They developed a strategy to grow the business.'}
  ]},
  {id:'b2-advanced',name:'B2 İleri Kelimeler',level:'B2',words:[
    {w:'ambiguous',m:'having more than one possible meaning',tr:'belirsiz, muğlak',ex:'The instructions were ambiguous and confusing.'},
    {w:'assert',m:'to state something confidently',tr:'iddia etmek, savunmak',ex:'She asserted her right to speak.'},
    {w:'bias',m:'an unfair preference for or against something',tr:'önyargı, taraflılık',ex:'The report showed clear bias toward one side.'},
    {w:'coherent',m:'logical and consistent',tr:'tutarlı, mantıklı',ex:'Please write a coherent argument.'},
    {w:'compelling',m:'very interesting and convincing',tr:'zorlayıcı, ilgi çekici',ex:'She gave a compelling reason to change.'},
    {w:'compromise',m:'a middle ground where both sides give something',tr:'uzlaşmak, taviz vermek',ex:'They reached a compromise after long talks.'},
    {w:'consequence',m:'a result of an action',tr:'sonuç, olumsuz sonuç',ex:'Every decision has consequences.'},
    {w:'controversial',m:'causing disagreement or debate',tr:'tartışmalı',ex:'Climate policy is a controversial topic.'},
    {w:'depict',m:'to show or describe in a picture or story',tr:'tasvir etmek, göstermek',ex:'The film depicts life in the 1920s.'},
    {w:'diminish',m:'to become or make smaller or less important',tr:'azalmak, küçümsemek',ex:'The pain gradually diminished.'},
    {w:'elaborate',m:'to add more detail or explanation',tr:'ayrıntılı, açıklamak',ex:'Could you elaborate on your idea?'},
    {w:'emerge',m:'to come out or become known',tr:'ortaya çıkmak',ex:'A new solution emerged from the discussion.'},
    {w:'inevitable',m:'certain to happen, impossible to avoid',tr:'kaçınılmaz',ex:'Change is inevitable.'},
    {w:'inherent',m:'existing as a natural part of something',tr:'doğasında olan, içkin',ex:'There are inherent risks in any investment.'},
    {w:'legitimate',m:'allowed by law or fair rules',tr:'meşru, yasal',ex:'That is a legitimate concern.'},
    {w:'nuance',m:'a subtle difference in meaning or quality',tr:'nüans, ince fark',ex:'The nuance in her voice showed sadness.'},
    {w:'persist',m:'to continue despite difficulty',tr:'ısrar etmek, devam etmek',ex:'She persisted until she solved the problem.'},
    {w:'profound',m:'very deep or serious',tr:'derin, büyük',ex:'The book had a profound effect on her.'},
    {w:'reluctant',m:'not willing to do something',tr:'isteksiz, gönülsüz',ex:'He was reluctant to admit his mistake.'},
    {w:'transition',m:'a change from one state to another',tr:'geçiş, dönüşüm',ex:'The transition to remote work was difficult.'}
  ]},
  {id:'b1-phrases',name:'B1 Günlük İfadeler',level:'B1',words:[
    {w:'on the other hand',m:'used to introduce a contrasting point',tr:'öte yandan, diğer taraftan',ex:'I like the city. On the other hand, I miss nature.'},
    {w:'in addition',m:'also, as well',tr:'ayrıca, bunun yanı sıra',ex:'In addition to English, she speaks French.'},
    {w:'as a result',m:'because of this',tr:'sonuç olarak',ex:'It rained heavily. As a result, the match was cancelled.'},
    {w:'in contrast',m:'compared with something different',tr:'buna karşın, tersine',ex:'In contrast to last year, sales are up.'},
    {w:'tend to',m:'usually do something',tr:'... eğiliminde olmak',ex:'People tend to sleep less in summer.'},
    {w:'regardless of',m:'without being affected by',tr:'ne olursa olsun',ex:'She works hard regardless of the situation.'},
    {w:'take into account',m:'to consider something',tr:'göz önünde bulundurmak',ex:'We must take costs into account.'},
    {w:'be aware of',m:'to know about something',tr:'farkında olmak',ex:'Are you aware of the risks?'},
    {w:'make sense',m:'to be logical or understandable',tr:'mantıklı olmak, anlamlı olmak',ex:'Your explanation makes sense.'},
    {w:'deal with',m:'to handle or manage a problem',tr:'başa çıkmak, ilgilenmek',ex:'How do you deal with stress?'},
    {w:'point out',m:'to draw attention to something',tr:'işaret etmek, belirtmek',ex:'She pointed out the errors in my work.'},
    {w:'come up with',m:'to think of an idea',tr:'aklına gelmek, bulmak',ex:'Can you come up with a solution?'},
    {w:'carry out',m:'to do or complete something',tr:'gerçekleştirmek, uygulamak',ex:'The team carried out the project on time.'},
    {w:'in terms of',m:'regarding, with respect to',tr:'... açısından',ex:'In terms of quality, this is the best.'},
    {w:'rather than',m:'instead of',tr:'... yerine, ... değil de',ex:'I prefer tea rather than coffee.'}
  ]}
];

const LISTEN_EX=[
  {title:'The Habit Loop',level:'B1',text:`Scientists discovered that habits work in a three-step loop. First, there is a cue — a trigger that tells your brain to act automatically. Then there is the routine — the behavior itself. Finally, there is the reward, which tells your brain whether to repeat this loop. You cannot simply eliminate a bad habit, but you can change it by keeping the same cue and reward while replacing the routine with something healthier.`,
    qs:[{q:'What are the three steps of the habit loop?',opts:['Cue, routine, reward','Start, middle, end','Trigger, action, result'],ans:'Cue, routine, reward'},{q:'How can you change a bad habit?',opts:['Eliminate it completely','Replace the routine, keep cue and reward','Change the reward only'],ans:'Replace the routine, keep cue and reward'}]},
  {title:'AI in Daily Life',level:'B2',text:`Artificial intelligence is no longer science fiction. Today, AI systems recommend movies, filter your email, and help doctors diagnose diseases. These systems learn from enormous amounts of data, finding patterns humans might miss. However, if an AI is trained on biased data, it will produce biased results. Researchers are working to make AI more transparent and fair, but technology is advancing faster than our ability to regulate it.`,
    qs:[{q:'What problem arises when AI is trained on biased data?',opts:['It becomes too slow','It produces biased results','It uses more electricity'],ans:'It produces biased results'},{q:'What challenge is mentioned at the end?',opts:['AI costs too much','Technology advances faster than regulation','Scientists disagree about AI'],ans:'Technology advances faster than regulation'}]},
  {title:'Why We Sleep',level:'B1',text:`Sleep is not simply rest. During sleep, your brain processes the day's experiences and moves information into long-term memory. It also clears waste products that build up while you are awake. Adults need seven to nine hours each night. When people sleep less, they experience slower thinking and higher risk of disease. You cannot recover from sleep debt by sleeping extra on weekends — the damage adds up over time.`,
    qs:[{q:'What does the brain do during sleep?',opts:['It shuts down completely','It processes memories and clears waste','It only repairs the body'],ans:'It processes memories and clears waste'},{q:'Can weekend sleep fix sleep debt?',opts:['Yes, completely','Partially','No, damage accumulates over time'],ans:'No, damage accumulates over time'}]},
  {title:'Remote Work',level:'B2',text:`The shift to remote work has fundamentally changed how people think about careers. Many employees are more productive at home, free from open-plan office interruptions. Others struggle with isolation and blurred boundaries between work and personal life. Companies now experiment with hybrid models — a mix of remote and office work. This transformation is also reshaping cities, as people move away from expensive urban centers when they no longer need to commute daily.`,
    qs:[{q:'What difficulty do some remote workers face?',opts:['Using technology at home','Isolation and blurred work-life boundaries','Finding internet connections'],ans:'Isolation and blurred work-life boundaries'},{q:'How is remote work affecting cities?',opts:['Cities are growing larger','People move away from expensive urban centers','All offices are closing'],ans:'People move away from expensive urban centers'}]},
  {title:'The Deep Ocean',level:'C1',text:`The deep ocean remains one of Earth's last unexplored frontiers. Below 200 meters, sunlight cannot penetrate and temperatures drop to near freezing. Yet life persists in remarkable forms. Some organisms survive near hydrothermal vents — cracks in the seafloor releasing superheated mineral-rich water — in conditions once thought completely hostile to life. If life thrives in such extreme conditions on Earth, perhaps it is more resilient and widespread in the universe than we imagined.`,
    qs:[{q:'What are hydrothermal vents?',opts:['Cold water springs','Cracks releasing superheated mineral-rich water','Deep ocean caves'],ans:'Cracks releasing superheated mineral-rich water'},{q:'What does deep-sea life suggest about the universe?',opts:['We should explore oceans instead of space','Life may exist in extreme conditions elsewhere','Deep sea life could survive in space'],ans:'Life may exist in extreme conditions elsewhere'}]}
];

const LISTEN_WORDS=[
  {w:'achieve',m:'başarmak, elde etmek',opts:['başarmak','unutmak','kaybetmek','beklemek'],level:'B1'},
  {w:'benefit',m:'fayda, avantaj',opts:['fayda','zorluk','risk','maliyet'],level:'B1'},
  {w:'challenge',m:'zorluk, meydan okuma',opts:['zorluk','fırsat','başarı','ödül'],level:'B1'},
  {w:'significant',m:'önemli, anlamlı',opts:['önemli','küçük','hızlı','yavaş'],level:'B1'},
  {w:'strategy',m:'strateji, plan',opts:['strateji','kaza','tesadüf','hayal'],level:'B1'},
  {w:'environment',m:'çevre, ortam',opts:['çevre','zaman','para','kural'],level:'B1'},
  {w:'opportunity',m:'fırsat',opts:['fırsat','engel','sorun','hata'],level:'B1'},
  {w:'reduce',m:'azaltmak',opts:['azaltmak','artırmak','bulmak','kaybetmek'],level:'B1'},
  {w:'influence',m:'etki, etkilemek',opts:['etki','boyut','renk','ses'],level:'B1'},
  {w:'pattern',m:'örüntü, kalıp, desen',opts:['örüntü','çözüm','başlangıç','son'],level:'B1'},
  {w:'ambiguous',m:'belirsiz, muğlak',opts:['belirsiz','kesin','açık','net'],level:'B2'},
  {w:'compelling',m:'ikna edici, çarpıcı',opts:['ikna edici','sıkıcı','kolay','basit'],level:'B2'},
  {w:'inevitable',m:'kaçınılmaz',opts:['kaçınılmaz','olası','mümkün','rastgele'],level:'B2'},
  {w:'profound',m:'derin, büyük etkili',opts:['derin','yüzeysel','kısa','dar'],level:'B2'},
  {w:'reluctant',m:'isteksiz, gönülsüz',opts:['isteksiz','hevesli','hazır','mutlu'],level:'B2'},
  {w:'persist',m:'ısrar etmek, devam etmek',opts:['ısrar etmek','vazgeçmek','beklemek','unutmak'],level:'B2'},
  {w:'nuance',m:'ince fark, nüans',opts:['ince fark','büyük fark','benzerlik','zıtlık'],level:'B2'},
  {w:'legitimate',m:'meşru, yasal',opts:['meşru','yasadışı','anlamsız','yanlış'],level:'B2'},
  {w:'transition',m:'geçiş, dönüşüm',opts:['geçiş','duruş','tekrar','geri dönüş'],level:'B2'},
  {w:'bias',m:'önyargı, taraflılık',opts:['önyargı','adalet','denge','doğruluk'],level:'B2'}
];

const LISTEN_SENTENCES=[
  {s:'Habits shape nearly every aspect of our daily lives.',tr:'Alışkanlıklar günlük hayatımızın neredeyse her yönünü şekillendirir.',q:'What do habits shape?',opts:['Our personality','Nearly every aspect of daily life','Only our work habits'],ans:'Nearly every aspect of daily life',level:'B1'},
  {s:'Understanding your emotions helps you make better decisions.',tr:'Duygularını anlamak daha iyi kararlar vermeni sağlar.',q:'What does understanding emotions help with?',opts:['Making friends','Making better decisions','Sleeping better'],ans:'Making better decisions',level:'B1'},
  {s:'Consistent practice is more important than natural talent.',tr:'Tutarlı pratik, doğal yetenekten daha önemlidir.',q:'What does the sentence say is more important?',opts:['Natural talent','Hard work','Consistent practice'],ans:'Consistent practice',level:'B1'},
  {s:'The most effective leaders listen more than they speak.',tr:'En etkili liderler konuşmaktan çok dinler.',q:'What do effective leaders do more?',opts:['Speak clearly','Listen','Give orders'],ans:'Listen',level:'B1'},
  {s:'Reading regularly expands your vocabulary and sharpens your thinking.',tr:'Düzenli okumak kelime dağarcığını genişletir ve düşünceni keskinleştirir.',q:'What are two benefits of reading regularly?',opts:['Better sleep and fitness','Vocabulary and sharper thinking','Speed and memory'],ans:'Vocabulary and sharper thinking',level:'B1'},
  {s:'Technology is advancing faster than our ability to regulate it.',tr:'Teknoloji, onu düzenleme kapasitemizden daha hızlı gelişiyor.',q:'What is happening faster than regulation?',opts:['Education','Technology advancement','Population growth'],ans:'Technology advancement',level:'B2'},
  {s:'The consequences of our decisions often appear long after we make them.',tr:'Kararlarımızın sonuçları çoğunlukla onları verdikten çok sonra ortaya çıkar.',q:'When do the consequences of decisions often appear?',opts:['Immediately','Long after the decision','Before the decision'],ans:'Long after the decision',level:'B2'},
  {s:'Bias in data leads to bias in outcomes, regardless of the algorithm used.',tr:'Verideki önyargı, kullanılan algoritmadan bağımsız olarak sonuçlarda da önyargıya yol açar.',q:'What leads to biased outcomes?',opts:['A bad algorithm','Biased data','Lack of computing power'],ans:'Biased data',level:'B2'},
  {s:'Resilience is not about avoiding failure, but recovering from it.',tr:'Dayanıklılık başarısızlıktan kaçınmakla değil, ondan toparlanmakla ilgilidir.',q:'What is resilience about, according to the sentence?',opts:['Avoiding failure','Recovering from failure','Never making mistakes'],ans:'Recovering from failure',level:'B2'},
  {s:'The capacity to focus deeply has become increasingly rare and valuable.',tr:'Derin odaklanma kapasitesi giderek daha nadir ve değerli hale gelmiştir.',q:'How has deep focus become?',opts:['Common and easy','Rare and valuable','Unnecessary and outdated'],ans:'Rare and valuable',level:'B2'}
];

const DICT_SENTENCES=[
  {s:'Habits are patterns of behavior that become automatic over time.',tr:'Alışkanlıklar zamanla otomatik hale gelen davranış kalıplarıdır.'},
  {s:'Technology is changing the way we communicate with each other.',tr:'Teknoloji, birbirimizle iletişim kurma şeklimizi değiştiriyor.'},
  {s:'Scientists have discovered that sleep is essential for memory consolidation.',tr:'Bilim insanları uykunun hafıza pekiştirmesi için gerekli olduğunu keşfetti.'},
  {s:'The most successful people tend to wake up early and plan their day.',tr:'En başarılı insanlar genellikle erken kalkar ve günlerini planlar.'},
  {s:'Artificial intelligence is transforming industries across the world.',tr:'Yapay zeka, dünya genelinde sektörleri dönüştürüyor.'},
  {s:'Reading regularly improves your vocabulary and critical thinking skills.',tr:'Düzenli okumak, kelime dağarcığınızı ve eleştirel düşünme becerilerinizi geliştirir.'},
  {s:'Remote work has fundamentally changed how people think about their careers.',tr:'Uzaktan çalışma, insanların kariyerleri hakkında düşünme biçimini temelden değiştirdi.'},
  {s:'The ocean covers more than seventy percent of the Earth\'s surface.',tr:'Okyanuslar Dünya\'nın yüzeyinin yüzde yetmişinden fazlasını kaplar.'},
  {s:'Consistent practice is more important than natural talent in most fields.',tr:'Çoğu alanda tutarlı pratik, doğal yetenekten daha önemlidir.'},
  {s:'Climate change is one of the most pressing challenges of our generation.',tr:'İklim değişikliği neslimizin en acil zorluklarından biridir.'}
];

const SHAD_SENTENCES=[
  {s:'I completely agree with your point of view.',tr:'Bakış açınla tamamen hemfikirim.'},
  {s:'That\'s a really interesting perspective.',tr:'Bu gerçekten ilginç bir bakış açısı.'},
  {s:'I\'ve been thinking about this for a while.',tr:'Bir süredir bunun üzerine düşünüyorum.'},
  {s:'Could you elaborate on that a little more?',tr:'Bunu biraz daha açar mısın?'},
  {s:'The research suggests something quite different.',tr:'Araştırmalar oldukça farklı bir şeye işaret ediyor.'},
  {s:'It\'s worth considering all possible outcomes.',tr:'Tüm olası sonuçları değerlendirmeye değer.'},
  {s:'I\'m not entirely convinced by that argument.',tr:'Bu argümana tam olarak ikna olmadım.'},
  {s:'We need to approach this from a different angle.',tr:'Buna farklı bir açıdan yaklaşmamız gerekiyor.'},
  {s:'The evidence clearly supports this conclusion.',tr:'Kanıtlar bu sonucu açıkça destekliyor.'},
  {s:'This has significant implications for the future.',tr:'Bunun gelecek için önemli sonuçları var.'},
  {s:'I\'d like to build on what you just said.',tr:'Az önce söylediklerinizin üzerine inşa etmek istiyorum.'},
  {s:'That\'s a thought-provoking question.',tr:'Bu düşündürücü bir soru.'},
  {s:'We shouldn\'t underestimate the complexity of this issue.',tr:'Bu sorunun karmaşıklığını küçümsememeliyiz.'},
  {s:'The results were far more surprising than expected.',tr:'Sonuçlar beklenenden çok daha şaşırtıcıydı.'},
  {s:'Let me give you a concrete example to illustrate this.',tr:'Bunu açıklamak için somut bir örnek vereyim.'}
];

// Alex'in video önerileri: [YouTube kimliği, başlık, seviye, tür]. Seviyesi boş olan herkese ilk önerilir.
// Yeni video eklemek için bir satır ekle; açılmayan video uygulamada kendiliğinden atlanır.
const VIDEOS = [
  ["LOCBfZJY0f8", "2026's Biggest Breakthroughs in Biology and Neuroscience", "", "Quanta Magazine, bilim"],
  ["7jKJSSnFt6Q", "One Day in Nature", "A2", "kolay İngilizce, doğa"],
  ["MxuwRNWnUpU", "Finding Fossils in the Desert", "A2", "kolay İngilizce, hikâye"],
  ["hsL5BTWD_wg", "Speak English With Me around the City", "A2", "kolay İngilizce, sokakta sohbet"],
  ["k9c8eLM81PE", "Learn English With Story: Overcoming Procrastination", "A2", "kolay İngilizce, alışkanlıklar"],
  ["2W85Dwxx218", "Why do we dream?", "B1", "TED-Ed, beyin"],
  ["yOgAbKJGrTA", "How memories form and how we lose them", "B1", "TED-Ed, beyin"],
  ["mnZ9wF-Bv1w", "Octopus Playtime", "B1", "BBC Earth, doğa"],
  ["gedoSfZvBgE", "The benefits of a good night's sleep", "B1", "TED-Ed, uyku"],
  ["WuyPuH9ojCE", "How stress affects your brain", "B1", "TED-Ed, beyin"],
  ["dqONk48l5vY", "What would happen if you didn't sleep?", "B1", "TED-Ed, uyku"],
  ["OLx5UMmyxS0", "Baby Octopuses Hunting", "B1", "BBC Earth, doğa"],
  ["jk4S1R8zp1M", "The Octopus that Walks on Land", "B1", "BBC Earth, doğa"],
  ["n3Xv_g3g-mA", "Loneliness", "B2", "Kurzgesagt, insan"],
  ["6TyIY6u31gk", "Hacking your memory with sleep", "B2", "TED, uyku"],
  ["arj7oStGLkU", "Inside the Mind of a Master Procrastinator", "B2", "TED, eğlenceli konuşma"],
  ["zQGOcOUBi6s", "The Immune System Explained", "B2", "Kurzgesagt, vücut"],
  ["UBVV8pch1dM", "The Science of Thinking", "B2", "Veritasium, beyin"],
  ["A3L6OZdnVWE", "How sound can hack your memory while you sleep", "B2", "TED, beyin"],
  ["5eW6Eagr9XA", "The Expert Myth", "B2", "Veritasium, öğrenmek"],
  ["mf5envOypNU", "Biggest Breakthroughs in Biology and Neuroscience: 2025", "C1", "Quanta Magazine, bilim"],
  ["p9XHI_26cPE", "Biggest Breakthroughs in Biology and Neuroscience: 2024", "C1", "Quanta Magazine, bilim"],
  ["qt6BO-DV0pY", "Biggest Breakthroughs in Biology and Neuroscience: 2023", "C1", "Quanta Magazine, bilim"],
  ["qQhUxd82Rr0", "How Ultrasound Can Deactivate Parts of the Brain", "C1", "Veritasium, beyin"]
];
