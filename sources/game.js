(() => {
  const canvas = document.querySelector('#game');
  canvas.width=960;canvas.height=540;
  const ctx = canvas.getContext('2d',{alpha:false});ctx.imageSmoothingEnabled=false;
  const bossCanvas=document.createElement('canvas'),bossCtx=bossCanvas.getContext('2d');
  const backdrop=new Image();backdrop.src='circus-bg.png';
  // видимая область спрайта без прозрачных полей: ноги касаются земли, тело совпадает с хитбоксом
  function prepSprite(img){const m=()=>{try{const w=img.naturalWidth,h=img.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0);const d=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y+=2){const ro=y*w;for(let x=0;x<w;x+=2){if(d[(ro+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}}if(x1>x0&&y1-y0>10)img._bbox={x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};}catch{}};if(img.complete&&img.naturalWidth)m();else img.addEventListener('load',m);return img}
  const clownSprite=prepSprite(new Image());clownSprite.src='clown-sprite.png';
  const bossSprite=new Image();bossSprite.src='data:image/png;base64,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';
  const npcVariants={wrench:['melee-01-gearbrawler.png','melee-02-pipewrench-automaton.png','melee-03-spring-hammer-toy.png'],spark:['ranged-01-firework-mortar.png','ranged-02-gear-slinger.png','ranged-03-ferris-launcher.png']};
  const npcSprites=Object.fromEntries([...npcVariants.wrench,...npcVariants.spark].map(name=>{const img=prepSprite(new Image());img.src=name;return[name,img]}));
  // якоря головы (относительно кадра спрайта) — чтобы цилиндр сидел на голове
  const NPC_HEAD={'melee-01-gearbrawler.png':[.70,.27],'melee-02-pipewrench-automaton.png':[.645,.23],'melee-03-spring-hammer-toy.png':[.78,.36]};
  // препятствия рисуются своими спрайтами, хитбоксы привязаны к видимой картинке
  const OBSTACLE_TYPES={
    cage:{img:'obstacle-cage.png',crop:[0,0,1358,930],w:220,h:152,solidH:147,insetLeft:21,insetRight:1},
    cratesTall:{img:'obstacle-crates.png',crop:[150,135,750,480],w:96,h:112,insetX:1,insetTop:4},
    carousel:{img:'obstacle-carousel.png',crop:[0,0,1380,963],w:280,h:195,solidH:195,insetLeft:16,insetRight:16},
    crates:{img:'obstacle-crates.png',crop:[102,176,1205,833],w:110,h:76,insetX:8,insetTop:0}
  };
  const obstacleSprites=Object.fromEntries(Object.values(OBSTACLE_TYPES).map(t=>{const img=new Image();img.src=t.img;return[t.img,img]}));
  const W=960,H=540, WORLD=2160, GROUND=390, PLAT_TOP=GROUND-168;
  const $=s=>document.querySelector(s), menu=$('#menu'), settings=$('#settings'), pause=$('#pause'), ending=$('#ending'), hud=$('#hud'), hint=$('#hint'), diary=$('#diary'), shop=$('#shop'), death=$('#death');
  let mode='menu', camera=0, keys=new Set(), jumpQueued=false, save=readSave(), soundVolume=.35, audio;
  // «сок» и статистика: тряска камеры, вспышка урона, время уровня, смерти
  let shake=0, damageFlash=0, levelTime=0, runDeaths=0;
  // coyote-time и буфер прыжка: прыжок не теряется на краю и за кадр до приземления
  const COYOTE=.1, JUMP_BUFFER=.1;
  let coyote=0, jumpBuffer=0;
  const SMALL={w:27,h:42,maxHp:3,speed:232,jump:620}, BIG={w:39,h:58,maxHp:6,speed:168,jump:745};
  // ===== ДНЕВНИК СОЗДАТЕЛЯ ПАРКА (лор, 2 части — перед 1 и 2 уровнями; 3 уровень — босс, COMING SOON) =====
  const DIARY=[
    {title:'Запись первая',text:'Двенадцатое марта.\n\nСегодня я в последний раз завёл Главную Карусель Радости — и она запела. Люди говорят, будто я построил парк. Неправда: я построил место, где город учился смеяться. Каждую шестерёнку я вытачивал сам и прятал по аттракционам — пусть радость достаётся тем, кто не боится заглянуть в тёмный угол.\n\nМои заводные помощники разносят смех по аллеям, а клоун Клёпа — лучшая моя работа: в его груди тикает самое доброе сердце из всех, что я собирал. Пока карусель крутится, тьме сюда не пройти. Я знаю: она стоит за оградой и ждёт. Но пока горят огни — нам не страшно.'},
    {title:'Запись вторая. Последняя',text:'Оно пришло в ночь большого представления. Не через ворота — через нас: через усталость, зависть и зевки в последних рядах. Хранитель Тишины вырос из тени под каруселью и за один час заглушил смех. Механизмы заржавели, помощники помутились рассудком и встали стражами пустых аллей.\n\nЯ успел лишь разбросать шестерёнки по парку и остановить Главную Карусель, запечатав её сердце. Если ты читаешь это, Клёпа, — прости. Я завёл тебя в последний раз и исчез, чтобы Оно не нашло нас обоих. Собери шестерёнки, пройди парк и запусти карусель. Верни радость. Ты последний, кто помнит, как она звучит.'}
    ,{title:'Запись третья. Шпрехшталмейстер',text:'Оно выбрало себе лицо. Хранитель Тишины не всегда был безымянным: когда-то он выходил на манеж в цилиндре и с улыбкой до ушей, и весь парк хлопал. Потом аплодисменты стихли, и он остался один в пустом шатре. Теперь он ходит, бегает и прыгает по арене, раскрывает над головой рваный купол и летит, а когда ему мало — уходит в землю, как в люк.\n\nКлёпа, запомни: он не устаёт. Но у него есть паузы — после прыжка, после того как он вынырнет из-под земли, и после того как сложит купол. В эти секунды он стоит, будто ждёт аплодисментов. Это твой момент: бей в маску. И не стой на земле — прыгай по ящикам и клеткам, пусть он гоняется.'},
    {title:'Запись четвёртая. Аплодисменты',text:'Тишина кончилась. Я слышу, как скрипят пружины, как гудят лампы, как смеётся первый ребёнок у ворот. Шпрехшталмейстер стоит на коленях посреди арены — без цилиндра, без улыбки, но уже не страшный. Я снимаю с него маску, и под ней оказывается обычное заводное лицо, каких я делал десятки.\n\nКлёпа, ты не убил его — ты вернул ему слух. Теперь он слышит, как ему хлопают. Запусти карусель, и пусть этот парк шумит так, чтобы его слышали даже за оградой. Я больше не прячусь. Я здесь, с тобой.'}
  ];
  // ===== УРОВНИ (1 и 2 играбельные; 3 — финальный босс «Шпрехшталмейстер Тишины») =====
  const LEVELS=[
    { // Уровень 1 — аллея каруселей
      obstacles:[{x:440,type:'cage'},{x:788,type:'carousel'},{x:1147,type:'cage'},{x:1519,type:'crates'},{x:1853,type:'cage'}],
      enemies:[{x:600,type:'spark'},{x:930,type:'wrench'},{x:1400,type:'spark'},{x:2040,type:'wrench'}],
      gears:[{x:300},{x:990},{x:1315},{x:1665}],
      platforms:[],trampolines:[],rails:[],spikes:[],pits:[]
    },
    { // Уровень 2 — ржавые рельсы и второй этаж (местами его нет — пропасти, нужно спрыгивать вниз)
      obstacles:[{x:620,type:'cage'},{x:1080,type:'crates'},{x:1700,type:'cage'},{x:1990,type:'crates'}],
      platforms:[{x:380,w:240},{x:1150,w:220},{x:1480,w:230}],
      trampolines:[280,990,1450],
      rails:[{x:880,w:75},{x:1760,w:90}],
      spikes:[{x:745,w:60},{x:1880,w:55},{x:1430,w:50,top:PLAT_TOP}],
      pits:[{x:1330,w:90}],
      enemies:[{x:1100,type:'wrench',top:PLAT_TOP},{x:1300,type:'wrench'},{x:1500,type:'spark'},{x:1830,type:'wrench'},{x:2050,type:'spark'}],
      gears:[{x:380,top:PLAT_TOP},{x:640},{x:1000},{x:1560,top:PLAT_TOP}]
    },
    { // Уровень 3 — финал: «Шпрехшталмейстер Тишины» на арене
      obstacles:[{x:420,type:'crates'},{x:760,type:'cage'},{x:1120,type:'crates'},{x:1460,type:'cage'},{x:1780,type:'crates'}],
      platforms:[{x:560,w:200},{x:1080,w:220},{x:1580,w:200}],
      trampolines:[], rails:[], spikes:[], pits:[], gears:[], enemies:[],
      boss:{hp:52,w:79,h:135,x:1900}
    }
  ];
  let level=0, pendingLevel=0, levelReq=5, totalGears=0, shopNext=0, levelStartTotal=0;
  let upgrades={dmg:0,bigJump:0,hp:0,spd:0};
  let boss=null, bossShots=[];
  let obstacles=[], platforms=[], trampolines=[], railsArr=[], spikes=[], pits=[];
  // переназначаемое управление, сохраняется в localStorage
  const DEFAULT_BINDINGS={left:'KeyA',right:'KeyD',jump:'Space',attack:'KeyJ',size:'ShiftLeft',interact:'KeyE'};
  const BINDING_ACTIONS=[['left','Влево'],['right','Вправо'],['jump','Прыжок'],['attack','Атака'],['size','Смена размера'],['interact','Подобрать шестерёнку']];
  let bindings=readBindings(), rebinding=null;
  function readBindings(){try{const b=JSON.parse(localStorage.getItem('nocturne-bindings')||'null');if(b&&typeof b==='object')return{...DEFAULT_BINDINGS,...b}}catch{}return{...DEFAULT_BINDINGS}}
  function saveBindings(){localStorage.setItem('nocturne-bindings',JSON.stringify(bindings))}
  function bindingLabel(code){if(!code)return'—';if(code.startsWith('Key'))return code.slice(3);if(code.startsWith('Digit'))return code.slice(5);if(code.startsWith('Numpad'))return 'NUM '+code.slice(6);const m={Space:'ПРОБЕЛ',ShiftLeft:'SHIFT',ShiftRight:'SHIFT',ControlLeft:'CTRL',ControlRight:'CTRL',AltLeft:'ALT',AltRight:'ALT',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Tab:'TAB',Enter:'ENTER',CapsLock:'CAPS',Backspace:'BACKSPACE'};return m[code]||code.toUpperCase()}
  function actionForCode(code){
    if(code===bindings.left||code==='ArrowLeft')return'left';
    if(code===bindings.right||code==='ArrowRight')return'right';
    if(code===bindings.jump||code==='ArrowUp')return'jump';
    if(code===bindings.attack)return'attack';
    if(code===bindings.size)return'size';
    if(code===bindings.interact)return'interact';
    return null;
  }
  function makePlayer(x=90,size='small',hp=null){const d=size==='big'?BIG:SMALL;const bonus=upgrades.hp*(size==='small'?1:2);const mx=d.maxHp+bonus;return{x,y:GROUND-d.h,vy:0,onGround:true,jumpCount:0,wallSide:0,wallTimer:0,hp:hp??mx,maxHp:mx,size,attack:0,attackHit:false,invuln:0,dir:1,walk:0,moving:false,w:d.w,h:d.h,gears:0,collected:[]};}
  let player=makePlayer();
  let enemies=[], gears=[], fireworks=[], noses=[], particles=[], time=0;
  function shuffled(items){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
  function readSave(){try{return JSON.parse(localStorage.getItem('nocturne-save')||'null')}catch{return null}}
  function updateLoad(){const b=$('#load-button');b.disabled=!save;b.title=save?'Продолжить с сохранённой точки':'Пока нет сохранения'}
  function showDiary(part){
    pendingLevel=part;mode='diary';keys.clear();
    $('#diary-title').textContent=DIARY[part].title;
    $('#diary-text').textContent=DIARY[part].text;
    const lvl=part<LEVELS.length?('УРОВЕНЬ '+(part+1)+' / '+LEVELS.length):'ФИНАЛ';
    $('#diary-page').textContent='СТРАНИЦА '+(part+1)+' / '+DIARY.length+' · '+lvl;
    diary.classList.remove('hidden');menu.classList.add('hidden');settings.classList.add('hidden');pause.classList.add('hidden');ending.classList.add('hidden');hud.classList.add('hidden');hint.classList.add('hidden');$('#gear-goal').classList.add('hidden');$('#gear-bank').classList.add('hidden');$('#controls-panel').classList.add('hidden');hideBossBar();
  }
  // ===== ЛАВКА МЕЖДУ АКТАМИ =====
  const SHOP_ITEMS=[
    {id:'dmg',name:'Урон +1',desc:'Нос и пружина бьют на 1 сильнее'},
    {id:'bigJump',name:'Прыжок большого',desc:'Большой Клёпа тоже умеет прыгать'},
    {id:'hp',name:'Здоровье +1',desc:'Маленький +1 ♥, большой +2 ♥'},
    {id:'spd',name:'Скорость +1',desc:'Движение быстрее на 10%'}
  ];
  const SHOP_PRICE=4;
  function openShop(next){
    shopNext=next;mode='shop';keys.clear();
    renderShop();
    menu.classList.add('hidden');settings.classList.add('hidden');pause.classList.add('hidden');ending.classList.add('hidden');diary.classList.add('hidden');
    hud.classList.add('hidden');hint.classList.add('hidden');$('#gear-goal').classList.add('hidden');$('#gear-bank').classList.add('hidden');$('#controls-panel').classList.add('hidden');hideBossBar();
    shop.classList.remove('hidden');
  }
  function renderShop(){
    const purse=$('#shop-purse');if(purse)purse.textContent=totalGears;
    const box=$('#shop-items');if(!box)return;box.innerHTML='';
    for(const it of SHOP_ITEMS){
      const bought=upgrades[it.id]>0,can=!bought&&totalGears>=SHOP_PRICE;
      const row=document.createElement('div');row.className='shop-item'+(bought?' bought':'');
      const info=document.createElement('div');info.className='shop-item-info';
      const b=document.createElement('b');b.textContent=it.name;
      const sp=document.createElement('span');sp.textContent=it.desc;
      info.append(b,sp);
      const btn=document.createElement('button');btn.type='button';btn.className='shop-buy'+(bought?' bought':'');
      btn.textContent=bought?'КУПЛЕНО':SHOP_PRICE+' ⚙';
      if(!bought&&can){btn.dataset.action='shop-buy';btn.dataset.id=it.id;row.dataset.action='shop-buy';row.dataset.id=it.id;}else btn.disabled=true;
      row.append(info,btn);box.append(row);
    }
  }
  function buyUpgrade(id){
    if(mode!=='shop'||upgrades[id]||totalGears<SHOP_PRICE)return;
    totalGears-=SHOP_PRICE;upgrades[id]=1;saveCarry();renderShop();updateHud();sound(720,.1,'sine');
    const pr=$('#shop-purse');if(pr){pr.classList.remove('spent');void pr.offsetWidth;pr.classList.add('spent');}
  }
  function saveCarry(){const prev=readSave()||{};save={...prev,level:shopNext,x:90,totalGears,upgrades,hp:3+upgrades.hp};localStorage.setItem('nocturne-save',JSON.stringify(save));updateLoad();}
  function setup(loaded,lvl){
    keys.clear();jumpQueued=false;coyote=0;jumpBuffer=0;levelTime=0;shake=0;damageFlash=0;death.classList.add('hidden');$('#interact-prompt').classList.add('hidden');
    const restored=loaded&&save;
    level=restored?Math.min(save.level||0,LEVELS.length-1):(lvl??0);
    const L=LEVELS[level];
    obstacles=L.obstacles;platforms=L.platforms||[];
    trampolines=(L.trampolines||[]).map(x=>({x,anim:0}));
    railsArr=L.rails||[];spikes=L.spikes||[];pits=L.pits||[];
    boss=L.boss?makeBoss(L.boss):null;bossShots=[];
    levelReq=Math.min(3,L.gears.length);
    if(restored&&save.upgrades)upgrades={dmg:0,bigJump:0,hp:0,spd:0,...save.upgrades};
    player=makePlayer(restored?Math.min(save.x,1990):90,restored&&save.size==='big'?'big':'small',restored?save.hp:null);
    if(restored){player.gears=save.gears||0;totalGears=save.totalGears||0;player.collected=save.collected||[];player.hp=Math.min(player.hp,player.maxHp);}
    const meleeOrder=shuffled(npcVariants.wrench);let meleeIndex=0;
    camera=0;enemies=L.enemies.map((e,i)=>{const surf=e.top||GROUND;return{...e,id:i,armored:e.type==='wrench',spriteName:e.type==='wrench'?meleeOrder[meleeIndex++%meleeOrder.length]:npcVariants.spark[Math.floor(Math.random()*npcVariants.spark.length)],x:restored&&save.defeated?.includes(i)?-100:e.x,groundY:surf,y:surf-43,hp:3,maxHp:3,attackCd:.45+Math.random()*.65,hit:0,windup:0,recover:0,swingDir:1,pdir:e.type==='wrench'?-1:1,spawnX:e.x,alive:true,vy:0,falling:false,walk:0,moving:false,dir:e.type==='wrench'?-1:1};});
    gears=L.gears.map((g,id)=>{let surf=g.top!==undefined?g.top:GROUND;if(g.top===undefined){const o=obstacles.find(o=>g.x>obstacleLeft(o)&&g.x<obstacleRight(o));if(o)surf=solidTop(o);}return{id,x:g.x,y:surf-28,active:!(restored&&player.collected.includes(id))};});
    // 2 случайных моба на уровне роняют шестерёнку
    const dropPool=enemies.filter(e=>e.x>-50);for(const e of shuffled(dropPool).slice(0,2))e.dropsGear=true;
    fireworks=[];noses=[];particles=[];time=0;mode='game';
    menu.classList.add('hidden');settings.classList.add('hidden');pause.classList.add('hidden');ending.classList.add('hidden');diary.classList.add('hidden');hud.classList.remove('hidden');hint.classList.add('hidden');$('#gear-goal').classList.toggle('hidden',!!L.boss);$('#gear-bank').classList.remove('hidden');$('#controls-panel').classList.remove('hidden');updateHud();updateBossHud();levelStartTotal=totalGears;
  }
  function saveGame(){save={level,x:Math.round(player.x),hp:player.hp,size:player.size,gears:player.gears,totalGears:totalGears,upgrades,collected:player.collected,defeated:enemies.filter(e=>!e.alive).map(e=>e.id)};localStorage.setItem('nocturne-save',JSON.stringify(save));updateLoad();}
  function clearSave(){save=null;localStorage.removeItem('nocturne-save');updateLoad();}
  function enterMenu(){mode='menu';keys.clear();save=readSave();updateLoad();menu.classList.remove('hidden');pause.classList.add('hidden');settings.classList.add('hidden');ending.classList.add('hidden');death.classList.add('hidden');diary.classList.add('hidden');hud.classList.add('hidden');hint.classList.add('hidden');$('#gear-goal').classList.add('hidden');$('#gear-bank').classList.add('hidden');$('#controls-panel').classList.add('hidden');hideBossBar();}
  function sound(freq=220,duration=.07,type='square'){if(!soundVolume)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(soundVolume*.05,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}catch{}}
  function setMode(m){mode=m;pause.classList.toggle('hidden',m!=='pause');if(m==='pause'){settings.classList.add('hidden');keys.clear();}if(m==='game')keys.clear();}
  function updateHud(){
    $('#hearts').textContent='♥'.repeat(Math.max(0,player.hp))+'♡'.repeat(Math.max(0,player.maxHp-player.hp))||'—';
    $('#size-label').textContent=player.size==='big'?'БОЛЬШОЙ':'МАЛЕНЬКИЙ';
    $('#level-label').textContent='УРОВЕНЬ '+(level+1)+' / 3';
    $('#gear-bank').textContent='⚙ ВСЕГО '+totalGears;
    $('#gear-goal').textContent='⚙ СОБРАНО '+player.gears+' / '+levelReq+' — НУЖНО ДЛЯ ПРОХОЖДЕНИЯ';
    $('#attack-hint').textContent=bindingLabel(bindings.attack)+' / ЛКМ — '+(player.size==='big'?'УДАР ПРУЖИНОЙ':'БРОСОК НОСА');
    $('#jump-hint').textContent=player.size==='small'?bindingLabel(bindings.jump)+' / ↑ — ПРЫЖОК ×2':(upgrades.bigJump?bindingLabel(bindings.jump)+' / ↑ — ПРЫЖОК':'БОЛЬШОЙ: ПРЫЖОК ЗАПРЕЩЁН');
    $('#interact-prompt').textContent=bindingLabel(bindings.interact)+' — подобрать шестерёнку';
  }
  function updateControlsPanel(){
    $('#controls-panel').innerHTML='<strong>УПРАВЛЕНИЕ</strong>'+
      '<div><kbd>'+bindingLabel(bindings.left)+'/'+bindingLabel(bindings.right)+'</kbd> или <kbd>←/→</kbd> — движение</div>'+
      '<div id="jump-hint"></div>'+
      '<div><kbd>'+bindingLabel(bindings.size)+'</kbd> — сменить размер</div>'+
      '<div id="attack-hint"></div>'+
      '<div><kbd>'+bindingLabel(bindings.interact)+'</kbd> — подобрать шестерёнку</div>'+
      '<div><kbd>ESC</kbd> — пауза и меню</div>';
  }
  function updateMenuFoot(){const f=$('#menu-foot');if(f)f.innerHTML=bindingLabel(bindings.left)+' / '+bindingLabel(bindings.right)+' ИЛИ ← / → — ДВИЖЕНИЕ <span>'+bindingLabel(bindings.jump)+' / ↑ — ПРЫЖОК · '+bindingLabel(bindings.size)+' — РАЗМЕР · '+bindingLabel(bindings.attack)+' / ЛКМ — АТАКА</span>';}
  function renderBindings(){
    const box=$('#bindings');if(!box)return;box.innerHTML='';
    for(const [act,name] of BINDING_ACTIONS){
      const row=document.createElement('div');row.className='binding-row';
      const label=document.createElement('span');label.textContent=name;
      const btn=document.createElement('button');btn.type='button';btn.className='binding-key'+(rebinding===act?' waiting':'');
      btn.textContent=rebinding===act?'ЖМИ КЛАВИШУ…':bindingLabel(bindings[act]);
      btn.addEventListener('click',ev=>{ev.stopPropagation();rebinding=rebinding===act?null:act;renderBindings();});
      row.append(label,btn);box.append(row);
    }
  }
  // поверхность под игроком: препятствие или платформа второго этажа
  function surfaceUnder(bottom,x,halfW){
    for(const o of obstacles){const top=obstacleTopAt(o,x);if(Math.abs(bottom-top)<5&&x+halfW>obstacleLeft(o)&&x-halfW<obstacleRight(o))return{top,left:obstacleLeft(o),right:obstacleRight(o)};}
    for(const p of platforms)if(Math.abs(bottom-PLAT_TOP)<5&&x>p.x-p.w/2&&x<p.x+p.w/2)return{top:PLAT_TOP,left:p.x-p.w/2,right:p.x+p.w/2};
    if(bossSolid()&&Math.abs(bottom-boss.bodyTop)<5&&x+halfW>boss.bodyLeft&&x-halfW<boss.bodyRight)return{top:boss.bodyTop,left:boss.bodyLeft,right:boss.bodyRight};
    return null;
  }
  function setPlayerSize(size){
    if(size===player.size||mode!=='game')return;
    const oldBottom=player.y+player.h;
    const supported=player.onGround?surfaceUnder(oldBottom,player.x,player.w/2):null;
    const wasBig=player.size==='big';
    player.size=size;const d=size==='big'?BIG:SMALL;player.w=d.w;player.h=d.h;player.maxHp=d.maxHp+upgrades.hp*(size==='small'?1:2);
    // ХП пересчитывается пропорционально: 3 ХП малой формы = 6 ХП большой (1 к 2).
    // Малый -> большой: удваиваем. Большой -> малый: округляем вниз (6->3, 5->2, 3->1),
    // единственное исключение — 1 ХП у большой формы остаётся 1, а не 0.
    player.hp=wasBig?(player.hp<=1?1:Math.floor(player.hp/2)):Math.min(player.hp*2,d.maxHp);
    if(supported){
      const min=supported.left+player.w/2+2,max=supported.right-player.w/2-2;
      player.x=min<=max?Math.max(min,Math.min(max,player.x)):(supported.left+supported.right)/2;
      player.y=supported.top-player.h;player.vy=0;player.onGround=true;player.jumpCount=0;
    }else if(player.onGround&&!inPit(player.x)){player.y=GROUND-player.h;player.vy=0;}
    else player.y=oldBottom-player.h;
    for(const o of obstacles){if(player.x+player.w/2>obstacleLeft(o)&&player.x-player.w/2<obstacleRight(o)&&player.y+player.h>obstacleTopAt(o,player.x)+2){const dl=player.x+player.w/2-obstacleLeft(o),dr=obstacleRight(o)-(player.x-player.w/2);player.x+=dl<dr?-dl:dr;}}
    updateHud();sound(size==='big'?170:340,.12,'triangle');
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;switch(b.dataset.action){case'new':clearSave();totalGears=0;runDeaths=0;upgrades={dmg:0,bigJump:0,hp:0,spd:0};showDiary(0);sound(300);break;case'diary-next':diary.classList.add('hidden');if(pendingLevel>=LEVELS.length){showEnding();}else{setup(false,pendingLevel);sound(420,.08,'sine');}break;case'load':if(save){runDeaths=0;setup(true);}break;case'retry':death.classList.add('hidden');totalGears=levelStartTotal;clearSave();setup(false,level);sound(420,.08,'sine');break;case'settings':settings.dataset.from='menu';mode='settings';settings.classList.remove('hidden');menu.classList.add('hidden');break;case'settings-back':rebinding=null;renderBindings();settings.classList.add('hidden');if(settings.dataset.from==='pause'){pause.classList.remove('hidden');mode='pause';}else{menu.classList.remove('hidden');mode='menu';}break;case'resume':setMode('game');break;case'pause':if(mode==='game')setMode('pause');break;case'shop-buy':buyUpgrade(b.dataset.id);break;case'shop-next':shop.classList.add('hidden');showDiary(shopNext);break;case'save-menu':saveGame();enterMenu();break;case'menu':enterMenu();break;case'pause-settings':settings.dataset.from='pause';mode='settings';pause.classList.add('hidden');settings.classList.remove('hidden');break;case'bindings-reset':bindings={...DEFAULT_BINDINGS};rebinding=null;saveBindings();renderBindings();updateControlsPanel();updateMenuFoot();updateHud();sound(300);break;}});
  $('#brightness').addEventListener('input',e=>{const v=+e.target.value;document.documentElement.style.setProperty('--brightness',v/100);$('#brightness-label').textContent=v+'%'});
  $('#volume').addEventListener('input',e=>{soundVolume=e.target.value/100;$('#volume-label').textContent=e.target.value+'%';sound(420,.06,'sine')});
  function canReachGear(g){return g.active&&Math.abs(g.x-player.x)<46&&Math.abs(g.y-(player.y+player.h))<62;}
  function interact(){const nearby=gears.filter(canReachGear).sort((a,b)=>Math.abs(a.x-player.x)-Math.abs(b.x-player.x))[0];if(!nearby)return;nearby.active=false;player.collected.push(nearby.id);player.gears++;totalGears++;for(let i=0;i<8;i++)particles.push({x:nearby.x,y:nearby.y,vx:(Math.random()-.5)*100,vy:-Math.random()*130,life:.6,color:'#f3c96c'});sound(690,.1,'sine');updateHud();}
  function handleKeyDown(e){
    if(rebinding){
      e.preventDefault();e.stopPropagation();
      if(e.code!=='Escape'){
        for(const act in bindings)if(act!==rebinding&&bindings[act]===e.code)bindings[act]=bindings[rebinding];
        bindings[rebinding]=e.code;saveBindings();updateControlsPanel();updateMenuFoot();updateHud();sound(520,.07,'sine');
      }
      rebinding=null;renderBindings();return;
    }
    if(e.code==='Escape'||e.key==='Escape'){e.preventDefault();e.stopPropagation();if(mode==='game')setMode('pause');else if(mode==='pause')setMode('game');else if(mode==='settings'){settings.classList.add('hidden');if(settings.dataset.from==='pause')pause.classList.remove('hidden');else menu.classList.remove('hidden');mode=settings.dataset.from==='pause'?'pause':'menu';}else if(mode==='ending')enterMenu();return;}
    if(mode!=='game')return;
    const action=actionForCode(e.code);
    if(!action)return;
    if(action==='left'||action==='right'||action==='jump')e.preventDefault();
    if(e.repeat)return;
    if(action==='jump')jumpQueued=true;
    else if(action==='size')setPlayerSize(player.size==='small'?'big':'small');
    else if(action==='attack')attack();
    else if(action==='interact')interact();
    if(action==='left'||action==='right')keys.add(action);
  }
  window.addEventListener('keydown',handleKeyDown,true);
  window.addEventListener('keyup',e=>{const a=actionForCode(e.code);if(a)keys.delete(a);},true);
  window.addEventListener('blur',()=>{keys.clear();jumpQueued=false;});
  document.addEventListener('pointerdown',e=>{if(e.button===0&&mode==='game'&&e.target.closest('#game')){e.preventDefault();attack();}},true);
  const touchMap={ArrowUp:'jump',ArrowLeft:'left',ArrowRight:'right',Space:'jump',Shift:'size',j:'attack'};
  document.querySelectorAll('[data-key]').forEach(b=>{const action=touchMap[b.dataset.key];if(!action)return;b.addEventListener('pointerdown',e=>{e.preventDefault();if(action==='jump')jumpQueued=true;else if(action==='attack')attack();else if(action==='size')setPlayerSize(player.size==='small'?'big':'small');else keys.add(action)});['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,()=>keys.delete(action)))});
  function fmtTime(s){const m=Math.floor(s/60),r=Math.floor(s%60);return m+':'+String(r).padStart(2,'0')}
  function addShake(v){shake=Math.max(shake,v)}
  function landDust(x,y,power=1){const n=Math.round(3+power*3);for(let i=0;i<n;i++)particles.push({x:x+(Math.random()-.5)*24,y:y-2,vx:(Math.random()-.5)*110,vy:-Math.random()*55,life:.24+Math.random()*.24,color:i%3?'#b7a894':'#8a7a6a'});}
  // смерть: стоп-кадр, статистика попытки и выбор «повторить / в меню»
  function die(cause='УДАР'){
    if(mode!=='game')return;
    runDeaths++;mode='death';keys.clear();jumpQueued=false;addShake(14);
    $('#death-cause').textContent=cause;
    $('#death-time').textContent=fmtTime(levelTime);
    $('#death-gears').textContent=LEVELS[level].boss?'—':(player.gears+' / '+levelReq);
    $('#death-count').textContent=runDeaths;
    death.classList.remove('hidden');
    hud.classList.add('hidden');hint.classList.add('hidden');$('#gear-goal').classList.add('hidden');$('#gear-bank').classList.add('hidden');$('#controls-panel').classList.add('hidden');$('#interact-prompt').classList.add('hidden');hideBossBar();
    sound(70,.45,'sawtooth');
  }
  function hurtPlayer(cause='УДАР'){if(player.invuln>0)return;player.hp--;player.invuln=1.5;damageFlash=.38;addShake(6);sound(90,.2,'sawtooth');updateHud();if(player.hp<=0)die(cause);}
  function attack(){
    if(mode!=='game'||player.attack>0)return;player.attack=player.size==='big'?.38:.28;player.attackHit=false;
    if(player.size==='big'){
      const reach=78,centerY=player.y+player.h*.48;
      for(const e of enemies){if(!e.alive)continue;const dx=(e.x-player.x)*player.dir;if(dx>0&&dx<reach&&Math.abs((e.y+14)-centerY)<60&&!obstacleBetween(player.x,e.x,centerY)){defeat(e,2+upgrades.dmg);player.attackHit=true;}}
      if(boss&&bossHit(player.x+player.dir*70,centerY,2+upgrades.dmg))player.attackHit=true;
      sound(155,.13,'sawtooth');
    }else{noses.push({x:player.x+player.dir*(player.w/2+7),y:player.y+player.h*.42,vx:player.dir*430,life:2.5,damage:1+upgrades.dmg});sound(510,.07,'triangle');}
  }
  // хитбоксы совпадают с видимым спрайтом препятствия; все препятствия прямоугольные
  function solidTop(o){const t=OBSTACLE_TYPES[o.type];return t.solidH!==undefined?GROUND-t.solidH:GROUND-t.h+t.insetTop}
  function obstacleTopAt(o,x){if(o.type==='crates')return x<o.x+19?GROUND-76:GROUND-46;return solidTop(o)}
  function obstacleLeft(o){const t=OBSTACLE_TYPES[o.type];return o.x-t.w/2+(t.insetLeft!==undefined?t.insetLeft:t.insetX)}
  function obstacleRight(o){const t=OBSTACLE_TYPES[o.type];return o.x+t.w/2-(t.insetRight!==undefined?t.insetRight:t.insetX)}
  function boxHitsObstacle(x,y,r=4){return obstacles.some(o=>x+r>obstacleLeft(o)&&x-r<obstacleRight(o)&&y+r>obstacleTopAt(o,x)&&y-r<GROUND)}
  function obstacleBetween(a,b,y){const lo=Math.min(a,b),hi=Math.max(a,b);return obstacles.some(o=>hi>obstacleLeft(o)&&lo<obstacleRight(o)&&y<GROUND&&y>solidTop(o))}
  // проверка прямой видимости между врагом и игроком
  function losClear(x1,y1,x2,y2){for(let i=1;i<6;i++){const x=x1+(x2-x1)*i/6,y=y1+(y2-y1)*i/6;if(boxHitsObstacle(x,y,3))return false;}return true}
  function inPit(x){return pits.some(p=>x>p.x&&x<p.x+p.w)}
  function defeat(e,damage=1){e.hp-=damage;e.hit=.22;if(e.hp<=0){e.alive=false;if(e.dropsGear&&!e.dropped){e.dropped=true;let gx=e.x;for(const s of spikes){const t=s.top||GROUND;if(Math.abs(e.groundY-t)<6&&gx>s.x-12&&gx<s.x+s.w+12)gx=s.x-24;}gears.push({id:100+e.id,x:gx,y:e.groundY-28,active:true});}for(let i=0;i<8;i++)particles.push({x:e.x,y:e.y,vx:(Math.random()-.5)*150,vy:-Math.random()*170,life:.5,color:'#df6871'});}}
  // ходьба NPC с учётом препятствий и краёв платформы второго этажа
  function moveEnemy(e,dir,dt){
    const step=dir*dt*(e.type==='wrench'?54:30),radius=14;let nx=e.x+step,blocked=false;
    for(const o of obstacles){const left=obstacleLeft(o),right=obstacleRight(o);if(nx+radius>left&&nx-radius<right&&e.groundY>obstacleTopAt(o,nx)){nx=step>0?left-radius:right+radius;blocked=true;}}
    if(e.groundY<GROUND){const p=platforms.find(p=>e.spawnX>p.x-p.w/2&&e.spawnX<p.x+p.w/2);if(p)nx=Math.max(p.x-p.w/2+radius,Math.min(p.x+p.w/2-radius,nx));}
    e.x=nx;e.moving=!blocked;e.dir=dir;if(e.moving)e.walk+=dt*(e.type==='wrench'?10:8);else e.walk=Math.max(0,e.walk-dt*9);
  }
  // патруль: NPC ходит туда-сюда рядом со своим постом, пока игрока не видит;
  // границы поджимаются под препятствия, чтобы бот не упирался в стену
  function patrol(e,dt){
    if(e.pl===undefined){
      const radius=14;
      if(e.groundY<GROUND){const p=platforms.find(p=>e.spawnX>p.x-p.w/2&&e.spawnX<p.x+p.w/2);e.pl=p?p.x-p.w/2+16:e.spawnX-90;e.pr=p?p.x+p.w/2-16:e.spawnX+90;}
      else{
        e.pl=Math.max(20,e.spawnX-110);e.pr=e.spawnX+110;
        for(const o of obstacles){if(obstacleRight(o)<e.spawnX+radius)e.pl=Math.max(e.pl,obstacleRight(o)+radius);else if(obstacleLeft(o)>e.spawnX-radius)e.pr=Math.min(e.pr,obstacleLeft(o)-radius);}
        for(const p of pits){if(p.x>=e.pl&&p.x<=e.pr&&p.x>e.spawnX)e.pr=Math.min(e.pr,p.x-radius);if(p.x+p.w>=e.pl&&p.x+p.w<=e.pr&&p.x+p.w<e.spawnX)e.pl=Math.max(e.pl,p.x+p.w+radius);}
        for(const s of spikes){const t=s.top||GROUND;if(Math.abs(e.groundY-t)<6){if(s.x>=e.pl&&s.x<=e.pr&&s.x>e.spawnX)e.pr=Math.min(e.pr,s.x-radius);if(s.x+s.w>=e.pl&&s.x+s.w<=e.pr&&s.x+s.w<e.spawnX)e.pl=Math.max(e.pl,s.x+s.w+radius);}}
        if(e.pl>e.pr){const m=(e.pl+e.pr)/2;e.pl=m-10;e.pr=m+10;}
      }
    }
    if(e.x<=e.pl)e.pdir=1;else if(e.x>=e.pr)e.pdir=-1;
    moveEnemy(e,e.pdir,dt);
  }
  function update(dt){
    if(mode!=='game')return;
    time+=dt;levelTime+=dt;shake=Math.max(0,shake-dt*60);damageFlash=Math.max(0,damageFlash-dt*1.6);player.attack=Math.max(0,player.attack-dt);player.invuln=Math.max(0,player.invuln-dt);
    for(const t of trampolines)t.anim=Math.max(0,t.anim-dt*3);
    const jumpPressed=jumpQueued;jumpQueued=false;
    // coyote-time: 0.1 c после схода с края прыжок ещё считается «с земли»; буфер — 0.1 c до приземления
    if(player.onGround)coyote=COYOTE;else coyote=Math.max(0,coyote-dt);
    if(jumpPressed)jumpBuffer=JUMP_BUFFER;else jumpBuffer=Math.max(0,jumpBuffer-dt);
    // рельсы: ускорение, пока игрок стоит на них
    const onRails=player.onGround&&player.y+player.h>=GROUND-1&&railsArr.some(r=>player.x>r.x&&player.x<r.x+r.w);
    const vx=(keys.has('right')?1:0)-(keys.has('left')?1:0);player.wallTimer=Math.max(0,player.wallTimer-dt);if(player.wallTimer<=0)player.wallSide=0;
    if(vx){const beforeX=player.x;const spd=(player.size==='small'?SMALL.speed:BIG.speed)*(onRails?1.6:1)*(1+upgrades.spd*.1);player.x+=vx*spd*dt;for(const o of obstacles){const L=obstacleLeft(o),R=obstacleRight(o);if(player.x+player.w/2>L&&player.x-player.w/2<R&&player.y+player.h>obstacleTopAt(o,player.x)+2){const dl=player.x+player.w/2-L,dr=R-(player.x-player.w/2);if(dl<dr){player.x=L-player.w/2;player.wallSide=1;}else{player.x=R+player.w/2;player.wallSide=-1;}player.wallTimer=.28;}}player.dir=Math.sign(vx);player.moving=player.onGround&&Math.abs(player.x-beforeX)>.1;if(player.moving)player.walk+=dt*(player.size==='small'?13:9)*(onRails?1.6:1);else player.walk=Math.max(0,player.walk-dt*9);}else{player.moving=false;player.walk=Math.max(0,player.walk-dt*9);}
    if(bossSolid()&&player.y+player.h>boss.bodyTop+2&&player.x+player.w/2>boss.bodyLeft&&player.x-player.w/2<boss.bodyRight){
      const dl=player.x+player.w/2-boss.bodyLeft,dr=boss.bodyRight-(player.x-player.w/2);
      if(dl<dr){player.x=boss.bodyLeft-player.w/2;player.wallSide=1;}else{player.x=boss.bodyRight+player.w/2;player.wallSide=-1;}
    }
    if(jumpBuffer>0&&player.size==='small'){
      if(player.onGround||coyote>0){player.vy=-SMALL.jump;player.onGround=false;player.jumpCount=1;jumpBuffer=0;coyote=0;sound(300,.06,'sine');}
      else if(player.wallSide){player.vy=-690;player.x+=-player.wallSide*14;player.dir=-player.wallSide;player.wallSide=0;player.wallTimer=0;player.jumpCount=Math.min(2,player.jumpCount+1);jumpBuffer=0;sound(360,.08,'sine');}
      else if(player.jumpCount<2){player.vy=-590;player.jumpCount++;jumpBuffer=0;sound(380,.06,'sine');}
    }
    else if(jumpBuffer>0&&player.size==='big'&&upgrades.bigJump&&(player.onGround||coyote>0)){player.vy=-BIG.jump;player.onGround=false;player.jumpCount=1;jumpBuffer=0;coyote=0;sound(280,.07,'sine');}
    const oldBottom=player.y+player.h;player.vy+=1550*dt;player.y+=player.vy*dt;player.onGround=false;
    // прыжок на врага сверху: враг уничтожается, клоун отскакивает вверх
    if(player.vy>0)for(const e of enemies){if(e.alive&&!e.falling&&player.x+player.w/2>e.x-24&&player.x-player.w/2<e.x+24&&oldBottom<=e.y-11+12&&player.y+player.h>=e.y-11){if(e.armored){player.vy=-520;player.y=e.y-11-player.h;player.onGround=false;sound(180,.09,'square');for(let n=0;n<4;n++)particles.push({x:e.x+(Math.random()-.5)*16,y:e.y-12,vx:(Math.random()-.5)*70,vy:-Math.random()*70,life:.3,color:'#8a7a9a'});break;}defeat(e,e.hp);player.vy=-590;player.y=e.y-11-player.h;sound(420,.1,'sine');break;}}
    if(oldBottom<=GROUND+2&&player.y+player.h>=GROUND&&!inPit(player.x)){if(player.vy>380)landDust(player.x,GROUND,Math.min(2,player.vy/700));player.y=GROUND-player.h;player.vy=0;player.onGround=true;player.jumpCount=0;}
    // приземляться на препятствия и платформы второго этажа может любая форма
    if(player.vy>=0){
      for(const o of obstacles){const top=obstacleTopAt(o,player.x);if(player.x>obstacleLeft(o)&&player.x<obstacleRight(o)&&oldBottom<=top+4&&player.y+player.h>=top){if(player.vy>380)landDust(player.x,top,1.2);player.y=top-player.h;player.vy=0;player.onGround=true;player.jumpCount=0;break;}}
      if(!player.onGround)for(const p of platforms){if(player.x>p.x-p.w/2&&player.x<p.x+p.w/2&&oldBottom<=PLAT_TOP+4&&player.y+player.h>=PLAT_TOP){if(player.vy>380)landDust(player.x,PLAT_TOP,1.2);player.y=PLAT_TOP-player.h;player.vy=0;player.onGround=true;player.jumpCount=0;break;}}
    }
    // приземление на спину босса
    if(bossSolid()&&player.vy>=0&&player.x+player.w/2>boss.bodyLeft&&player.x-player.w/2<boss.bodyRight&&oldBottom<=boss.bodyTop+4&&player.y+player.h>=boss.bodyTop){player.y=boss.bodyTop-player.h;player.vy=0;player.onGround=true;player.jumpCount=0;}
    // батут: подбрасывает высоко вверх (работает для обеих форм)
    for(const t of trampolines){if(Math.abs(player.x-t.x)<34&&player.vy>=0&&player.y+player.h>GROUND-12&&player.y+player.h<GROUND+10){player.vy=-980;player.onGround=false;player.jumpCount=1;t.anim=1;sound(520,.15,'sine');for(let i=0;i<6;i++)particles.push({x:t.x+(Math.random()-.5)*40,y:GROUND-12,vx:(Math.random()-.5)*80,vy:-Math.random()*120,life:.4,color:'#f2e2c4'});}}
    // шипы: −1 здоровье и отскок
    for(const s of spikes){const top=s.top||GROUND;if(player.x+player.w/2>s.x&&player.x-player.w/2<s.x+s.w&&player.y+player.h>top-11&&player.y+player.h<top+12){if(player.invuln<=0){hurtPlayer('ШИПЫ');player.vy=-240;player.onGround=false;player.x+=player.x<s.x+s.w/2?-14:14;}}}
    // пропасть: падение = гибель и перезапуск уровня
    if(player.y>GROUND+120){sound(70,.3,'sawtooth');for(let i=0;i<10;i++)particles.push({x:player.x,y:GROUND+10,vx:(Math.random()-.5)*120,vy:-Math.random()*140,life:.5,color:'#df6871'});die('ПРОПАСТЬ');}
    for(const e of enemies){
      if(!e.alive)continue;
      if(e.falling){e.vy+=1550*dt;e.y+=e.vy*dt;if(e.y>GROUND+120){e.alive=false;sound(70,.25,'sawtooth');for(let i=0;i<10;i++)particles.push({x:e.x,y:GROUND+20,vx:(Math.random()-.5)*120,vy:-Math.random()*140,life:.5,color:'#df6871'});}continue;}
      if(spikes.some(s=>{const t=s.top||GROUND;return Math.abs(e.groundY-t)<6&&e.x>s.x-6&&e.x<s.x+s.w+6;})){defeat(e,999);sound(70,.25,'sawtooth');continue;}
      e.hit=Math.max(0,e.hit-dt);e.attackCd-=dt;const d=player.x-e.x,dist=Math.abs(d);e.y=e.groundY-43;
      // NPC видят игрока только при прямой видимости; вне боя ходят на патруле
      const playerMidY=player.y+player.h*.5,seesPlayer=dist<470&&losClear(e.x,e.y-10,player.x,playerMidY);
      if(e.type==='wrench'){
        if(e.windup>0){e.windup-=dt;if(e.windup<=0){if(dist<62&&Math.abs(playerMidY-(e.y+20))<60&&seesPlayer)hurtPlayer('ЗАВОДНОЙ СТРАЖ');e.recover=.24;e.moving=false;}}
        else if(e.recover>0){e.recover-=dt;e.moving=false;}
        else if(seesPlayer){
          // видит игрока: идёт к нему и атакует
          if(dist<56&&e.attackCd<=0&&Math.abs(playerMidY-(e.y+20))<62){e.windup=.22;e.attackCd=.72;e.swingDir=Math.sign(d)||e.dir;e.moving=false;}
          else{moveEnemy(e,Math.sign(d)||1,dt);e.dir=Math.sign(d)||e.dir;}
        }
        else patrol(e,dt);
      }
      else{
        if(seesPlayer){e.dir=Math.sign(d)||e.dir;e.moving=false;if(dist<410&&e.attackCd<=0){const sx=e.x,sy=e.y-15,tx=player.x,ty=player.y+player.h*.42,dx=tx-sx,dy=ty-sy,len=Math.max(1,Math.hypot(dx,dy)),speed=305;fireworks.push({x:sx,y:sy,vx:dx/len*speed,vy:dy/len*speed,life:2.2});e.attackCd=1.45;sound(450,.08,'sawtooth');for(let n=0;n<5;n++)particles.push({x:sx,y:sy,vx:(Math.random()-.5)*90,vy:(Math.random()-.5)*90,life:.25,color:'#fdcb72'});}}
        else patrol(e,dt);
      }
      // враг на земле, оказавшийся над пропастью, проваливается и гибнет
      if(!e.falling&&e.groundY>=GROUND-1&&inPit(e.x)){e.falling=true;e.vy=0;}
    }
    updateBoss(dt);
    for(let i=bossShots.length-1;i>=0;i--){const p=bossShots[i];p.x+=p.vx*dt;p.r+=dt*42;p.life-=dt;if(Math.abs(p.x-player.x)<p.r+player.w/2&&Math.abs(p.y-(player.y+player.h*.5))<p.r+player.h*.5)hurtPlayer('ВОЙ РУПОРА');if(p.life<=0||p.x<camera-70||p.x>camera+W+70)bossShots.splice(i,1);}
    for(let i=fireworks.length-1;i>=0;i--){let p=fireworks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;const blocked=boxHitsObstacle(p.x,p.y,5),hit=Math.abs(p.x-player.x)<player.w/2+6&&Math.abs(p.y-(player.y+player.h*.42))<player.h*.45;if(hit)hurtPlayer('ФЕЙЕРВЕРК');if(blocked||hit||p.life<=0){for(let n=0;n<9;n++)particles.push({x:p.x,y:p.y,vx:(Math.random()-.5)*130,vy:(Math.random()-.5)*130,life:.4,color:['#fdcb72','#de5765','#89c3cf'][n%3]});fireworks.splice(i,1);}}
    for(let i=noses.length-1;i>=0;i--){const p=noses[i],nx=p.x+p.vx*dt;p.life-=dt;if(Math.random()<.35)particles.push({x:p.x-p.vx*.02,y:p.y,vx:(Math.random()-.5)*20,vy:(Math.random()-.5)*20,life:.2,color:'#f4d8d1'});let hit=boxHitsObstacle(nx,p.y,4);if(!hit)for(const e of enemies){if(e.alive&&Math.abs(nx-e.x)<24&&Math.abs(p.y-(e.y+14))<30){defeat(e,p.damage);hit=true;break;}}
    if(!hit&&boss)hit=bossHit(nx,p.y,p.damage);p.x=nx;if(hit||p.life<=0||p.x<camera-30||p.x>camera+W+30){if(hit)for(let n=0;n<4;n++)particles.push({x:p.x,y:p.y,vx:(Math.random()-.5)*75,vy:(Math.random()-.5)*75,life:.25,color:'#f4d8d1'});noses.splice(i,1);}}
    for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1);}
    player.x=Math.max(player.w/2+5,Math.min(WORLD+40,player.x));camera=Math.max(0,Math.min(WORLD-W,(player.x-W*.4)));$('#progress-fill').style.width=(Math.min(100,player.x/(WORLD-140)*100))+'%';
    const nearest=gears.some(canReachGear);$('#interact-prompt').classList.toggle('hidden',!nearest);
    if(mode==='game'&&!LEVELS[level].boss&&player.x>=WORLD){
      if(player.gears>=levelReq){
        clearSave();
        if(level+1<LEVELS.length){if(level<2)openShop(level+1);else showDiary(level+1);}
        else{mode='ending';ending.classList.remove('hidden');hud.classList.add('hidden');hint.classList.add('hidden');$('#gear-goal').classList.add('hidden');$('#gear-bank').classList.add('hidden');$('#controls-panel').classList.add('hidden');}
      }else{hint.textContent='НУЖНО СОБРАТЬ ШЕСТЕРЁНКИ: '+player.gears+' / '+levelReq+'. ВЕРНИТЕСЬ ЗА НИМИ';hint.classList.remove('hidden');}
    }else if(hint.textContent.indexOf('НУЖНО СОБРАТЬ')===0){hint.classList.add('hidden');}
  }
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function draw(){ctx.save();ctx.clearRect(0,0,W,H);ctx.fillStyle='#090d1e';ctx.fillRect(0,0,W,H);
    // вне игры (пауза/смерть) сглаживаем эффекты по кадрам, иначе тряска и виньетка «замерзают»
    if(mode!=='game'){shake=Math.max(0,shake-.6);damageFlash=Math.max(0,damageFlash-.008);}
    // тряска камеры: смещаем весь слой (фон + мир), вспышка урона рисуется поверх и не трясётся
    const sh=shake>0?shake:0,ox=sh?(Math.random()-.5)*sh:0,oy=sh?(Math.random()-.5)*sh:0;
    ctx.save();ctx.translate(ox,oy);drawSky();ctx.save();ctx.translate(-camera,0);drawWorld();ctx.restore();ctx.restore();
    if(damageFlash>0){const a=Math.min(1,damageFlash/.38),g=ctx.createRadialGradient(W/2,H*.52,H*.26,W/2,H*.52,H*.78);g.addColorStop(0,'rgba(150,10,30,0)');g.addColorStop(.62,'rgba(150,10,30,'+(a*.16).toFixed(3)+')');g.addColorStop(1,'rgba(110,4,20,'+(a*.6).toFixed(3)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
    ctx.restore();requestAnimationFrame(draw)}
  function drawSky(){
    // фон выровнен: нарисованный помост совпадает с игровой поверхностью (GROUND)
    if(backdrop.complete&&backdrop.naturalWidth){const cropH=backdrop.naturalWidth*9/16,cropY=Math.max(0,(backdrop.naturalHeight-cropH)*.42),shift=Math.min(240,camera*.2);ctx.drawImage(backdrop,0,cropY,backdrop.naturalWidth,cropH,-shift,-129,W+240,675);ctx.fillStyle='rgba(8,7,24,.1)';ctx.fillRect(0,0,W,H);return}
    let g=ctx.createLinearGradient(0,0,0,GROUND);g.addColorStop(0,'#080c1d');g.addColorStop(1,'#25213a');ctx.fillStyle=g;ctx.fillRect(0,0,W,GROUND+10);for(let i=0;i<110;i++){let x=(i*173+27-camera*.08)%W,y=(i*71+23)%245;let f=.4+Math.sin(time*1.7+i)*.4;rect(x,y,i%9===0?3:2,i%9===0?3:2,`rgba(230,218,186,${f})`)}ctx.fillStyle='#ded5b5';ctx.beginPath();ctx.arc(760,101,35,0,Math.PI*2);ctx.fill();ctx.fillStyle='#080c1d';ctx.beginPath();ctx.arc(777,87,34,0,Math.PI*2);ctx.fill();
  }
  function drawWorld(){
    rect(0,GROUND,WORLD,5,'#39273f');rect(0,GROUND+5,WORLD,3,'#191522');
    for(let x=0;x<WORLD;x+=24){const seed=(x*7)%9;rect(x+2,GROUND+1,seed<3?10:16,2,seed===0?'#dc7951':'#8a4b59');if(seed===2)rect(x+12,GROUND+7,7,2,'#665065')}
    for(const p of pits)drawPit(p);
    for(const r of railsArr)drawRails(r);
    for(const p of platforms)drawPlatform(p);
    for(const t of trampolines)drawTrampoline(t);
    for(const s of spikes)drawSpikes(s);
    for(const o of obstacles)drawObstacle(o);
    for(const g of gears)if(g.active)drawGear(g);
    drawBoss();
    for(const e of enemies)if(e.alive)drawNpc(e);
    for(const p of fireworks){rect(p.x-5,p.y-5,10,10,'#ffd36d');rect(p.x-2,p.y-9,4,4,'#fff2bd')}
    for(const p of bossShots){ctx.save();ctx.globalAlpha=Math.max(0,Math.min(.65,p.life));ctx.strokeStyle='#ffd36d';ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.stroke();ctx.globalAlpha*=.35;ctx.lineWidth=10;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.stroke();ctx.restore();}
    for(const p of noses){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.sin(time*22+p.x*.1)*.35);rect(-4,-4,8,8,'#e23b4e');rect(-2,-2,4,4,'#ff7a86');rect(-1,-6,2,2,'#ffd6da');ctx.restore()}
    drawClown(player);
    for(const p of particles)rect(p.x,p.y,4,4,p.color);
    if(!LEVELS[level].boss&&player.x>WORLD-300){ctx.fillStyle='#eedcac';ctx.font='16px monospace';ctx.fillText(level+1<LEVELS.length?'ДАЛЕЕ →':'ЗАНАВЕС',WORLD-200,GROUND-83)}
  }
  function drawPit(p){rect(p.x,GROUND-3,p.w,90,'#04050c');for(const ex of[p.x-5,p.x+p.w-2]){rect(ex,GROUND-7,7,10,'#39273f');rect(ex,GROUND-7,7,2,'#dc7951');rect(ex+1,GROUND+3,5,3,'#191522');}}
  function drawRails(r){for(let x=r.x;x<r.x+r.w;x+=20)rect(x,GROUND-1,4,9,'#33253a');rect(r.x,GROUND+1,r.w,2,'#97a0b4');rect(r.x,GROUND+6,r.w,2,'#97a0b4');rect(r.x,GROUND+1,r.w,1,'#cfd6e4');}
  function drawPlatform(p){const left=p.x-p.w/2,top=PLAT_TOP;
    for(const sx of[left+10,left+p.w-14])rect(sx,top+8,4,GROUND-top-8,'#3f2731');
    for(let x=left;x<left+p.w;x+=18){rect(x,top,16,5,'#7a4a33');rect(x,top,16,2,'#c98d5a');}
    rect(left,top+5,p.w,3,'#4e2f22');
    for(let x=left+6;x<left+p.w-6;x+=26)rect(x,top+11,4,5,((x/26)|0)%2?'#d54b5c':'#e8c27e');
  }
  function drawTrampoline(t){const sq=t.anim>0?Math.round(t.anim*5):0;
    rect(t.x-24,GROUND-4,6,4,'#5c4033');rect(t.x+18,GROUND-4,6,4,'#5c4033');
    rect(t.x-28,GROUND-12+sq,56,8,'#c23b4e');rect(t.x-28,GROUND-12+sq,56,3,'#f2e2c4');rect(t.x-24,GROUND-13+sq,4,2,'#fff0d4');
  }
  function drawSpikes(s){const top=s.top||GROUND;for(let x=s.x;x<s.x+s.w;x+=12){rect(x+4,top-11,4,3,'#d6dbe6');rect(x+3,top-8,6,4,'#aab0c0');rect(x+2,top-4,8,4,'#7d8499');}}
  function drawObstacle(o){
    const t=OBSTACLE_TYPES[o.type],img=obstacleSprites[t.img];
    const left=o.x-t.w/2,top=GROUND-t.h;
    rect(left+8,GROUND-4,t.w-16,5,'#1b1226');
    if(o.type==='cratesTall'){
      // колонна из двух ящиков одна над другим
      if(img.complete&&img.naturalWidth){const ch=t.h/2;ctx.drawImage(img,t.crop[0],t.crop[1],t.crop[2],t.crop[3],Math.round(left),Math.round(top),t.w,ch);ctx.drawImage(img,t.crop[0],t.crop[1],t.crop[2],t.crop[3],Math.round(left),Math.round(top+ch),t.w,ch);}
      else{rect(left,top,t.w,t.h,'#a4424b');rect(left,top,t.w,8,'#e8c27e');rect(left,top+t.h/2-2,t.w,4,'#e8c27e');rect(left,top+t.h-8,t.w,8,'#e8c27e');}
    }
    else if(img.complete&&img.naturalWidth){ctx.drawImage(img,t.crop[0],t.crop[1],t.crop[2],t.crop[3],Math.round(left),Math.round(top),t.w,t.h);}
    else drawCrate(o);
  }
  function drawCrate(o){const left=obstacleLeft(o),right=obstacleRight(o),w=right-left,top=GROUND-76,mid=Math.round((left+right)/2);rect(left+3,GROUND-5,w-6,5,'#211728');rect(left+5,top+18,w-10,52,'#642d3e');rect(left+8,top+22,w-16,43,'#a4424b');rect(left+8,top+22,w-16,8,'#e8c27e');rect(left+8,top+30,w-16,5,'#f5e5c8');rect(left+8,top+35,w-16,22,'#8e3348');rect(left+8,top+57,w-16,8,'#e8c27e');
    for(let row=0;row<4;row++){const yy=top+row*5,half=Math.max(2,Math.round(w*.42*(row+1)/4));for(let x=mid-half;x<mid+half;x+=9){const colors=['#9b3048','#ead1a2','#d04d59'];rect(x,yy,Math.min(9,mid+half-x),5,colors[(Math.floor((x-left)/9)+row)%colors.length]);}}
    rect(left+7,top+19,w-14,3,'#f4d690');for(const x of [left+11,right-14]){rect(x,top+38,3,17,'#edbf71');rect(x,top+39,1,13,'#fff0bf');rect(x-1,top+64,5,4,'#e8c27e');}rect(mid-4,top+44,8,8,'#f0cf79');rect(mid-2,top+46,4,4,'#773047');rect(mid-1,top+40,2,3,'#f2d58d');
  }
  // цельный спрайт с кадрированием по видимой области: ноги точно на поверхности,
  // тело не разрезается на части — руки и шов больше не «отрываются»
  function drawWalkingSprite(img,x,bottom,targetH,phase,moving,flip,tilt=0){
    if(!img.complete||!img.naturalWidth)return;
    // браузер может запретить чтение пикселей (file:// → «испорченный» canvas): тогда _bbox
    // не измерен — рисуем по полному изображению, чтобы персонаж не пропадал с экрана
    const b=img._bbox||{x:0,y:0,w:img.naturalWidth,h:img.naturalHeight},h=targetH,w=b.w/b.h*h;
    const step=Math.sin(phase*2);
    const bob=moving?-Math.abs(step)*2.4:0;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(bottom+bob));
    if(flip)ctx.scale(-1,1);
    if(tilt)ctx.rotate(tilt);
    if(moving){
      // перебираем ногами: нижнюю часть спрайта режем по центру и двигаем половинки в противофазе
      const hip=.64,upper=b.h*hip,lower=b.h-upper;
      const uh=h*hip,lh=h-uh,lw=w/2;
      const swing=step*2.6;
      const liftL=Math.max(0,step)*3.2,liftR=Math.max(0,-step)*3.2;
      ctx.drawImage(img,b.x,b.y,b.w,upper,-w/2,-h,w,uh);
      ctx.drawImage(img,b.x,b.y+upper,b.w/2,lower,-w/2-swing,-lh-liftL,lw,lh);
      ctx.drawImage(img,b.x+b.w/2,b.y+upper,b.w/2,lower,swing,-lh-liftR,lw,lh);
    } else {
      ctx.drawImage(img,b.x,b.y,b.w,b.h,-w/2,-h,w,h);
    }
    ctx.restore();
  }
  function drawGear(g){const bob=Math.round(Math.sin(time*4+g.id)*2),x=g.x,y=g.y+bob;rect(x-7,y-3,14,6,'#d39b3b');rect(x-3,y-7,6,14,'#d39b3b');rect(x-4,y-4,8,8,'#f3d27b');rect(x-2,y-2,4,4,'#38223b');rect(x-1,y-7,2,2,'#fff0ae');}
  // удар большой формы: выдвигающаяся пружина с перчаткой; длина = реальной дальности удара (78px)
  function drawMelee(p){
    if(p.size!=='big'||p.attack<=0)return;
    const progress=Math.min(1,(0.38-p.attack)/0.38);
    const wind=progress<.18?Math.sin(progress/.18*Math.PI)*5:0;
    const ext=Math.sin(Math.max(0,(progress-.12)/.88)*Math.PI/2);
    const reach=14+ext*57;
    const x0=p.x+p.dir*(p.w/2-2-wind),y0=p.y+p.h*.45;
    ctx.save();ctx.globalAlpha=Math.min(1,p.attack*4);
    for(let i=0;i<=Math.round(reach/5);i++){const x=x0+p.dir*i*5;rect(x-1,y0-1,3,3,'#7a4a3a');}
    const coils=Math.max(3,Math.round(reach/9));
    for(let i=0;i<=coils;i++){const t=i/coils,x=x0+p.dir*t*reach,amp=3.5+t*2.5,y=y0+(i%2===0?-amp:amp);rect(x-2.5,y-2.5,5,5,i%2===0?'#e8c27e':'#c96f4a');}
    const fx=x0+p.dir*(reach+8);
    rect(fx-p.dir*10-3,y0-6,7,12,'#f4d47f');
    rect(fx-7,y0-8,14,16,'#d54b5c');
    rect(fx-7,y0-8,14,4,'#ef7484');
    rect(fx-3,y0-4,4,4,'#ffe9c9');
    ctx.restore();
  }
  function drawClown(p){if(p.invuln>0&&Math.floor(time*14)%2)return;const tilt=p.onGround?(p.moving?Math.sin(p.walk*2)*0.05:0):Math.max(-0.14,Math.min(0.18,p.vy/4800));const poseH=p.onGround?p.h*1.3:(p.vy<0?p.h*1.36:p.h*1.26);drawWalkingSprite(clownSprite,p.x,p.y+p.h,poseH,p.walk,p.moving,p.dir<0,tilt);drawMelee(p);}
  function drawNpc(e){
    const img=npcSprites[e.spriteName],base=e.y+43;
    drawWalkingSprite(img,e.x,base,54,e.walk,e.moving,e.dir<0);
    // цилиндр = метка «бронированного» моба (его не убить прыжком на голову)
    if(e.armored){const b=img._bbox||{w:img.naturalWidth,h:img.naturalHeight};const hw=Math.round((b.w/b.h)*54);const a=NPC_HEAD[e.spriteName]||[.5,.3];const hx=Math.round(e.dir<0?e.x+(0.5-a[0])*hw:e.x+(a[0]-0.5)*hw);drawTopHat(hx,Math.round(base-54+a[1]*54));}
    // полоска ХП над головой врага
    const max=e.maxHp||3,live=Math.ceil(Math.max(0,e.hp)),bw=max*10;
    rect(e.x-bw/2-2,base-68,bw+4,10,'#14101d');
    for(let i=0;i<max;i++)rect(e.x-bw/2+i*10,base-66,8,6,i<live?'#e5534b':'#46303a');
    // замах виден заранее («!»)
    if(e.windup>0){const f=Math.floor(time*16)%2;rect(e.x-3,base-78,6,10,f?'#ffd36d':'#fff2bd');rect(e.x-3,base-65,6,4,'#ffd36d');}
    drawWrenchSwing(e,base);
    if(e.hit>0){ctx.globalAlpha=.22;rect(e.x-13,base-56,26,54,'#fff2c7');ctx.globalAlpha=1}
  }
  // маленький чёрный цилиндр в стиле игры: тулья + поля + блик
  function drawTopHat(x,y){
    rect(x-4,y-8,8,7,'#1a1220');
    rect(x-4,y-8,8,1,'#2e2230');
    rect(x-3,y-7,2,3,'#2e2230');
    rect(x-5,y-1,10,2,'#0d0a12');
    rect(x-5,y-1,10,1,'#2a2130');
  }
  // плавный удар гаечным ключом: замах назад, затем рывок вперёд с дугой
  function drawWrenchSwing(e,base){
    if(e.type!=='wrench')return;
    const s=e.dir||1,px=e.x+s*12,py=base-24;
    let ang=-.6,swing=0;
    if(e.windup>0){const t=1-e.windup/.22;ang=-2.5+Math.sin(t*Math.PI/2)*.8;}
    else if(e.recover>0){const t=1-e.recover/.24;swing=Math.sin(Math.min(1,t)*Math.PI/2);ang=-1.7+swing*2.3;}
    if(e.recover>0){ctx.save();ctx.globalAlpha=.3*swing;ctx.strokeStyle='#f4d47f';ctx.lineWidth=7;ctx.beginPath();ctx.arc(px,py,30,-1.9,-1.9+swing*3.1);ctx.stroke();ctx.restore();}
    ctx.save();ctx.translate(px,py);ctx.scale(s,1);ctx.rotate(ang+Math.PI/2);
    ctx.fillStyle='#8d96a6';ctx.fillRect(-2.5,-26,5,26);
    ctx.fillStyle='#c3cbd9';ctx.fillRect(-2.5,-26,2,26);ctx.fillRect(-1.5,-31,3,5);
    ctx.fillStyle='#aeb7c6';ctx.fillRect(-5.5,-36,11,8);
    ctx.fillStyle='#8d96a6';ctx.fillRect(-5.5,-36,11,2);
    ctx.fillStyle='#232030';ctx.fillRect(-5.5,-34,4,5);ctx.fillRect(1.5,-34,4,5);
    ctx.restore();
  }
  // ===== УРОВЕНЬ 3: БОСС «ШПРЕХШТАЛМЕЙСТЕР ТИШИНЫ» =====
  function bossSafeX(x){
    for(const d of [0,80,-80,160,-160,240,-240,320,-320]){
      const c=x+d;if(c<130||c>WORLD-130)continue;
      let ok=true;for(const o of obstacles){if(c+52>obstacleLeft(o)&&c-52<obstacleRight(o)){ok=false;break;}}
      if(ok)return c;
    }
    return Math.max(130,Math.min(WORLD-130,x));
  }
  function makeBoss(cfg){
    return {hp:cfg.hp,maxHp:cfg.hp,x:cfg.x,y:GROUND,vx:0,vy:0,dir:-1,w:cfg.w,h:cfg.h,
      state:'intro',timer:1.4,daze:0,hit:0,dead:false,dyingT:0,
      canopy:0,rotor:0,stomp:0,dust:0,walkPhase:0,enraged:false,
      arm:0,crouch:0,lean:0,slump:0,ringN:0,blastT:0,tuck:0,recoil:0,recDir:1,
      jumpCd:1.5,flyCd:3.5,burrowCd:5.5,swoopT:0,swoopX:0,swoopY:0,eruptT:0,targetX:0,blocked:false};
  }
  function bossSolid(){return false}
  function hideBossBar(){const el=$('#boss-bar');if(el)el.classList.add('hidden');}
  function updateBossHud(){
    const bar=$('#boss-bar');if(!bar)return;
    const on=!!boss&&!boss.dead;
    bar.classList.toggle('hidden',!on);
    if(on){const fill=$('#boss-fill');if(fill)fill.style.width=Math.max(0,Math.min(100,boss.hp/boss.maxHp*100))+'%';}
  }
  function bossDamage(dmg,x,y){
    if(!boss||boss.dead||boss.state==='dying')return;
    boss.hp=Math.max(0,boss.hp-dmg);boss.hit=.14;boss.recoil=.22;boss.recDir=Math.sign(boss.x-x)||1;addShake(5);
    if(!boss.enraged&&boss.hp<=boss.maxHp/2){boss.enraged=true;sound(120,.3,'sawtooth');}
    for(let i=0;i<7;i++)particles.push({x:x+(Math.random()-.5)*26,y:y+(Math.random()-.5)*26,vx:(Math.random()-.5)*180,vy:-Math.random()*180,life:.45,color:i%2?'#ffd36d':'#e5534b'});
    sound(175,.07,'square');
    if(boss.hp<=0){boss.state='dying';boss.dyingT=0;addShake(12);sound(70,.7,'sawtooth');}
    updateBossHud();
  }
  function bossHit(x,y,base){
    if(!boss||boss.dead||boss.state==='dying'||boss.state==='burrowDown'||boss.state==='burrowMove')return false;
    const b=boss;
    if(Math.abs(x-b.x)>b.w/2+6)return false;
    if(y>b.y+2||y<b.y-b.h-2)return false;
    let mult=b.daze>0?2:1;
    if(b.state==='fly'||b.state==='swoop')mult=Math.max(mult,2);
    bossDamage(base*mult,x,y);
    return true;
  }
  function bossRectHitsPlayer(){
    const b=boss;
    return Math.abs(player.x-b.x)<(b.w/2+player.w/2)&&(player.y+player.h)>b.y-b.h+4&&player.y<b.y-2;
  }
  function bossDangerous(){
    const st=boss.state;
    return st!=='daze'&&st!=='burrowDown'&&st!=='burrowMove'&&st!=='intro'&&st!=='dying';
  }
  function bossSupport(b){
    let best=GROUND;
    for(const o of obstacles){
      const L=obstacleLeft(o),R=obstacleRight(o),T=solidTop(o);
      if(b.x+b.w/2>L+2&&b.x-b.w/2<R-2&&T>=b.y-10&&T<best)best=T;
    }
    return best;
  }
  function bossMoveGround(b,step,dt){
    b.blocked=false;
    let nx=b.x+b.dir*step;
    for(const o of obstacles){
      const L=obstacleLeft(o),R=obstacleRight(o),T=solidTop(o);
      if(nx+b.w/2>L+1&&nx-b.w/2<R-1&&b.y>T+4){nx=b.dir>0?L-b.w/2:R+b.w/2;b.blocked=true;break;}
    }
    b.x=Math.max(b.w/2,Math.min(WORLD-b.w/2,nx));
    const sup=bossSupport(b);
    if(b.y<sup-1){b.vy+=1550*dt;b.y+=b.vy*dt;if(b.y>sup){b.y=sup;b.vy=0;}}
    else{b.y=sup;b.vy=0;}
  }
  function bossStomp(){
    const b=boss;b.stomp=1;addShake(10);
    const onGround=Math.abs((player.y+player.h)-b.y)<12;
    if(onGround&&Math.abs(player.x-b.x)<150)hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');
    sound(95,.22,'sawtooth');
    for(let i=0;i<14;i++)particles.push({x:b.x+(Math.random()-.5)*170,y:b.y-2,vx:(Math.random()-.5)*240,vy:-Math.random()*130,life:.5,color:'#c9a86a'});
  }
  function bossErupt(){
    const b=boss;addShake(7);
    if(Math.abs(player.x-b.x)<110&&(player.y+player.h)>GROUND-130)hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');
    sound(80,.3,'sawtooth');
    for(let i=0;i<16;i++)particles.push({x:b.x+(Math.random()-.5)*90,y:GROUND-4,vx:(Math.random()-.5)*180,vy:-Math.random()*260,life:.6,color:'#8a7a6a'});
  }
  function bossPickAction(){
    const b=boss,r=Math.random(),fast=b.enraged?.7:1;
    if(b.flyCd<=0&&r<.26){b.state='flyWindup';b.timer=.65;return;}
    if(b.burrowCd<=0&&r<.48&&b.y>=GROUND-2){b.state='burrowDown';b.dust=0;return;}
    if(r<.72){b.state='blastWindup';b.timer=.6;b.ringN=0;return;}
    if(r<.86){b.state='chargeWindup';b.timer=.5;return;}
    if(b.jumpCd<=0){b.state='jumpWindup';b.timer=.4;return;}
    b.state='run';b.timer=1.1*fast;
  }
  function updateBoss(dt){
    if(!boss)return;
    const b=boss;
    b.hit=Math.max(0,b.hit-dt);b.recoil=Math.max(0,b.recoil-dt*5);
    b.stomp=Math.max(0,b.stomp-dt*1.6);b.dust=Math.max(0,b.dust-dt*.8);
    b.rotor+=dt*(b.state==='fly'||b.state==='swoop'?24:6);
    if(b.dead)return;
    if(b.state==='dying'){
      b.canopy=Math.max(0,b.canopy-dt*2);
      b.slump=Math.min(1,(b.slump||0)+dt*1.4);
      b.tuck=Math.max(0,b.tuck-dt*6);
      // замирает на месте: не проваливается сквозь текстуру и не падает с экрана
      b.dyingT+=dt;if(b.dyingT>2.2){b.dead=true;onBossDefeated();}
      return;
    }
    b.jumpCd-=dt;b.flyCd-=dt;b.burrowCd-=dt;
    const px=player.x,pcy=player.y+player.h*.5,fast=b.enraged?1.35:1;
    b.arm=Math.max(0,b.arm-dt*4);
    if(b.state!=='jumpWindup'&&b.state!=='jump'&&b.state!=='flyLand')b.tuck=Math.max(0,b.tuck-dt*8);
    if(b.state!=='walk'&&b.state!=='run'&&b.state!=='charge'&&b.state!=='jumpWindup')b.crouch=Math.max(0,b.crouch-dt*30);
    b.lean*=Math.max(0,1-dt*6);
    switch(b.state){
      case 'intro':b.timer-=dt;if(b.timer<=0){b.state='walk';b.timer=2.0;}break;
      case 'walk':b.dir=px<b.x?-1:1;bossMoveGround(b,72*fast*dt,dt);b.walkPhase+=dt*7;b.timer-=dt;if(b.blocked&&b.jumpCd<=0){b.state='jumpWindup';b.timer=.35;break;}if(b.timer<=0)bossPickAction();break;
      case 'run':b.dir=px<b.x?-1:1;bossMoveGround(b,235*fast*dt,dt);b.walkPhase+=dt*12;b.lean=b.dir*6;b.timer-=dt;if(b.blocked&&b.jumpCd<=0){b.state='jumpWindup';b.timer=.3;break;}if(b.timer<=0){b.state='walk';b.timer=1.0;}break;
      case 'chargeWindup':b.dir=px<b.x?-1:1;b.crouch=8;b.lean=b.dir*4;b.timer-=dt;if(b.timer<=0){b.state='charge';b.timer=.9;}break;
      case 'charge':b.dir=px<b.x?-1:1;bossMoveGround(b,350*fast*dt,dt);b.lean=b.dir*10;b.walkPhase+=dt*16;b.timer-=dt;if(b.blocked||b.timer<=0){b.state='walk';b.timer=1.0;}break;
      case 'jumpWindup':b.crouch=10;b.tuck=Math.min(1,b.tuck+dt*10);b.timer-=dt;if(b.timer<=0){b.state='jump';b.vy=-830;b.vx=(px<b.x?-1:1)*220;b.crouch=0;b.tuck=1;}break;
      case 'jump':{
        b.vy+=1550*dt;const oldY=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.x=Math.max(b.w/2,Math.min(WORLD-b.w/2,b.x));b.lean=Math.sign(b.vx)*5;
        if(b.vy>0){
          let land=null;
          for(const o of obstacles){const L=obstacleLeft(o),R=obstacleRight(o),T=solidTop(o);if(b.x+b.w/2>L+2&&b.x-b.w/2<R-2&&oldY<=T+4&&b.y>=T){land=T;break;}}
          if(land===null&&b.y>=GROUND)land=GROUND;
          if(land!==null){b.y=land;b.vy=0;b.tuck=0;if(land===GROUND){for(const o of obstacles){const L=obstacleLeft(o),R=obstacleRight(o);if(b.x+b.w/2>L&&b.x-b.w/2<R){b.x=(b.x<o.x)?L-b.w/2:R+b.w/2;}}}bossStomp();b.state='daze';b.daze=1.2;b.jumpCd=2.0;}
        }break;}
      case 'flyWindup':b.canopy=Math.min(1,b.canopy+dt*3);b.timer-=dt;if(b.timer<=0){b.state='fly';b.timer=2.4;}break;
      case 'fly':b.canopy=Math.min(1,b.canopy+dt*3);b.dir=px<b.x?-1:1;b.y+=((GROUND-210)-b.y)*Math.min(1,dt*3);b.x+=b.dir*95*fast*dt;b.x=Math.max(b.w/2,Math.min(WORLD-b.w/2,b.x));b.timer-=dt;if(b.timer<=0){b.state='swoop';b.swoopT=0;b.swoopX=px;b.swoopY=pcy;}break;
      case 'swoop':b.swoopT+=dt;b.x+=(b.swoopX-b.x)*Math.min(1,dt*7);b.y+=(Math.min(GROUND,b.swoopY+30)-b.y)*Math.min(1,dt*7);b.lean=b.dir*8;if(bossRectHitsPlayer())hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');if(b.swoopT>=.6){b.state='flyLand';b.vy=0;}break;
      case 'flyLand':b.vy+=1000*dt;b.y+=b.vy*dt;{const sup=bossSupport(b);if(b.y>=sup){b.y=sup;b.vy=0;bossStomp();b.state='daze';b.daze=1.0;b.flyCd=6.0;b.canopy=0;}}break;
      case 'blastWindup':b.dir=px<b.x?-1:1;b.arm=Math.min(1,b.arm+dt*4);b.lean=b.dir*2;b.timer-=dt;if(b.timer<=0){b.state='blastFire';b.blastT=0;b.ringN=0;}break;
      case 'blastFire':b.arm=1;b.lean=b.dir*2;b.blastT+=dt;
        if(b.ringN<3&&b.blastT>=.1*(b.ringN+1)){b.ringN++;bossShots.push({x:b.x+b.dir*70,y:b.y-60,vx:b.dir*300,r:12,life:1.4});sound(520,.08,'square');}
        if(b.blastT>=.45){b.state='walk';b.timer=1.2;}break;
      case 'burrowDown':b.y+=dt*280;b.dust=Math.min(1,b.dust+dt*4);if(b.y>GROUND+150){b.y=GROUND+150;b.state='burrowMove';b.timer=.85;b.targetX=bossSafeX(Math.max(130,Math.min(WORLD-130,px)));}break;
      case 'burrowMove':b.timer-=dt;if(b.timer<=0){b.x=b.targetX;b.state='erupt';b.eruptT=0;}break;
      case 'erupt':b.eruptT+=dt;b.y=GROUND+150-Math.min(1,b.eruptT/.28)*150;if(b.eruptT>=.28){b.y=GROUND;bossErupt();b.state='daze';b.daze=1.5;b.burrowCd=6.5;}break;
      case 'daze':b.daze-=dt;b.walkPhase+=dt*2;b.canopy=Math.max(0,b.canopy-dt*3);b.crouch=6;if(b.daze<=0){b.state='walk';b.timer=1.2;}break;
    }
    if(bossDangerous()&&bossRectHitsPlayer())hurtPlayer('ШПРЕХШТАЛМЕЙСТЕР');
  }
  function onBossDefeated(){clearSave();showDiary(DIARY.length-1);}
  function drawStar(g,cx,cy,r,color){
    g.fillStyle=color;g.beginPath();
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const rr=i%2?r*.45:r;const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;i?g.lineTo(px,py):g.moveTo(px,py);}
    g.closePath();g.fill();
  }
  function gearShape(g,cx,cy,r,teeth,fill,rim,hub){
    g.save();g.translate(cx,cy);g.beginPath();
    for(let i=0;i<teeth*2;i++){const a=i*Math.PI/teeth,rr=i%2?r*.78:r;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?g.lineTo(x,y):g.moveTo(x,y);}
    g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=rim;g.lineWidth=2;g.stroke();
    if(hub){g.beginPath();g.arc(0,0,r*.35,0,7);g.fillStyle=hub;g.fill();}
    g.restore();
  }
  function drawBoss(){
    if(!boss)return;
    const b=boss;
    ctx.save();
    ctx.globalAlpha=.35;ctx.fillStyle='#050308';ctx.beginPath();ctx.ellipse(b.x,GROUND+4,b.w*.95,9,0,0,7);ctx.fill();ctx.globalAlpha=1;
    if(b.dust>0){ctx.save();ctx.globalAlpha=.5*b.dust;ctx.fillStyle='#9a8a78';for(let i=0;i<5;i++){const dx=Math.sin(i*2.1+time*7)*38;ctx.beginPath();ctx.arc(b.x+dx,GROUND-6-Math.abs(Math.sin(i+time*5))*26,8+Math.abs(Math.sin(i*1.7))*10,0,7);ctx.fill();}ctx.restore();}
    if(b.stomp>0){ctx.save();ctx.globalAlpha=.5*b.stomp;ctx.strokeStyle='#ffd36d';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(b.x,b.y+2,60+(1-b.stomp)*160,10+(1-b.stomp)*18,0,0,7);ctx.stroke();ctx.restore();}
    if(b.y>GROUND+40){ctx.restore();return;}
    if(b.canopy>0||b.state==='fly'||b.state==='swoop'){
      const c=Math.max(b.canopy,.5);
      ctx.save();ctx.globalAlpha=.26*c;ctx.fillStyle='#cfc6d6';
      for(const s of [-1,1]){for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(b.x+s*16,b.y+6+i*13,8-i*1.2,9,0,0,7);ctx.fill();}}
      ctx.restore();
    }
    if(bossSprite.complete&&bossSprite.naturalWidth){
      const p=b.walkPhase,cr=b.crouch||0,ln=(b.lean||0),tuck=b.tuck||0,rec=b.recoil||0;
      const rs=(b.recDir||1)*rec*10;
      const bob=Math.abs(Math.sin(p))*1.6;
      const sq=Math.max(.84,1-cr*0.008-tuck*0.05);
      ctx.save();
      ctx.translate(b.x,b.y-bob*0.6);
      ctx.rotate((ln+rs)*0.0035);
      ctx.scale(b.dir,sq);
      ctx.drawImage(bossSprite,-48,-146,96,160);
      ctx.restore();
      if(b.hit>0){ctx.save();ctx.globalAlpha=.22;ctx.fillStyle='#fff2c7';ctx.beginPath();ctx.ellipse(b.x,b.y-70,48,78,0,0,7);ctx.fill();ctx.restore();}
    }
    ctx.restore();
  }
  function drawBossBody(g,b){
    const d=b.dir;
    const p=b.walkPhase,cr=b.crouch||0,ln=(b.lean||0),arm=b.arm||0,tuck=b.tuck||0,rec=b.recoil||0;
    const rs=(b.recDir||1)*rec*10;
    const bob=Math.abs(Math.sin(p))*1.6;
    const cx=ln+rs;
    const lift=cr+bob;
    const hipY=-64+lift;
    const stride=Math.sin(p);
    // паровые струи (полёт)
    if(b.canopy>0||b.state==='fly'||b.state==='swoop'){
      const c=Math.max(b.canopy,.5);
      g.save();g.globalAlpha=.28*c;g.fillStyle='#cfc6d6';
      for(const s of [-1,1]){for(let i=0;i<3;i++){g.beginPath();g.ellipse(cx+s*22,6+i*13,10-i*1.6,11,0,0,7);g.fill();}}
      g.restore();
    }
    // ===== сапоги =====
    for(const s of [-1,1]){
      const bx=s*22+stride*5*s,by=-14-tuck*12;
      g.fillStyle='#c23b4e';g.beginPath();g.ellipse(bx,by,22,14,0,0,7);g.fill();
      g.strokeStyle='#4a2230';g.lineWidth=2;g.stroke();
      g.fillStyle='#ffd36d';g.fillRect(bx-20,by+3,40,3);
      g.fillStyle='#3a1a28';g.fillRect(bx-21,by+8,42,6);
      g.fillStyle='#b8894a';g.beginPath();g.ellipse(bx+(s>0?10:-10),by+3,8,5,0,0,7);g.fill();
      drawStar(g,bx,by-4,5,'#ffd36d');
    }
    // ===== пружины =====
    for(const s of [-1,1]){
      const sx=s*20,bot=-28-tuck*12,len=hipY-bot;
      g.strokeStyle='#3a2a1a';g.lineWidth=3;g.beginPath();g.moveTo(sx,bot);g.lineTo(sx,hipY);g.stroke();
      g.strokeStyle='#f3c96c';g.lineWidth=6;g.beginPath();
      for(let i=0;i<=6;i++){const yy=bot+len*i/6;const xx=sx+(i%2?8:-8);if(i===0)g.moveTo(xx,yy);else g.lineTo(xx,yy);}
      g.stroke();
      g.strokeStyle='#ffd36d';g.lineWidth=3;g.beginPath();g.ellipse(sx,bot,9,3,0,0,7);g.stroke();
    }
    // ===== пальто (арлекин: крем + красные ромбы) =====
    const cb=hipY,ct=-110+lift;
    g.beginPath();g.moveTo(cx-36,ct);g.lineTo(cx+36,ct);g.lineTo(cx+44,cb+4);g.lineTo(cx+30,cb-2);g.lineTo(cx+10,cb+6);g.lineTo(cx-10,cb+6);g.lineTo(cx-30,cb-2);g.lineTo(cx-44,cb+4);g.closePath();
    g.fillStyle='#f2e2c4';g.fill();g.strokeStyle='#4a2230';g.lineWidth=2;g.stroke();
    g.save();g.clip();
    for(let row=0;row<5;row++){for(let col=-3;col<=3;col++){const dx=cx+col*12+(row%2?6:0),dy=ct+8+row*9;g.beginPath();g.moveTo(dx,dy-4);g.lineTo(dx+4,dy);g.lineTo(dx,dy+4);g.lineTo(dx-4,dy);g.closePath();g.fillStyle=(row+col)%2?'#c23b4e':'#e5534b';g.fill();}}
    g.restore();
    g.beginPath();g.moveTo(cx-30,ct+6);g.lineTo(cx-6,ct+22);g.lineTo(cx-14,cb-4);g.lineTo(cx-30,cb-8);g.closePath();g.fillStyle='#c23b4e';g.fill();
    g.beginPath();g.moveTo(cx+30,ct+6);g.lineTo(cx+6,ct+22);g.lineTo(cx+14,cb-4);g.lineTo(cx+30,cb-8);g.closePath();g.fillStyle='#c23b4e';g.fill();
    g.strokeStyle='#ffd36d';g.lineWidth=2;g.beginPath();g.moveTo(cx-36,ct);g.lineTo(cx-44,cb+4);g.stroke();g.beginPath();g.moveTo(cx+36,ct);g.lineTo(cx+44,cb+4);g.stroke();
    g.beginPath();g.moveTo(cx-30,cb-2);g.lineTo(cx-40,cb+24);g.lineTo(cx-14,cb+12);g.lineTo(cx,cb+26);g.lineTo(cx+14,cb+12);g.lineTo(cx+40,cb+24);g.lineTo(cx+30,cb-2);g.closePath();g.fillStyle='#a33a48';g.fill();
    drawStar(g,cx-22,ct+28,4,'#ffd36d');drawStar(g,cx+24,ct+32,4,'#ffd36d');drawStar(g,cx-32,cb-12,3,'#ffd36d');drawStar(g,cx+32,cb-14,3,'#ffd36d');
    // эполеты
    for(const s of [-1,1]){g.fillStyle='#f3c96c';g.beginPath();g.ellipse(cx+s*34,ct+3,14,6,0,0,7);g.fill();g.strokeStyle='#ffd36d';g.lineWidth=1;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(cx+s*34+i*5,ct+8);g.lineTo(cx+s*34+i*6,ct+16);g.stroke();}}
    // ===== грудь-механизм =====
    g.beginPath();g.ellipse(cx,-88+lift,22,26,0,0,7);g.fillStyle='#7a5a2a';g.fill();g.strokeStyle='#ffd36d';g.lineWidth=3;g.stroke();
    g.beginPath();g.ellipse(cx,-88+lift,16,19,0,0,7);g.fillStyle='#3a1a28';g.fill();
    gearShape(g,cx-5,-94+lift,8,8,'#7a5a2a','#ffd36d','#3a2232');
    gearShape(g,cx+8,-81+lift,7,8,'#7a5a2a','#ffd36d','#3a2232');
    g.beginPath();g.arc(cx,-88+lift,4.5,0,7);g.fillStyle='#ffd36d';g.fill();
    g.strokeStyle='#e8c27e';g.lineWidth=3;
    g.beginPath();g.moveTo(cx-26,ct+10);g.quadraticCurveTo(cx-32,-88+lift,cx-24,cb+2);g.stroke();
    g.beginPath();g.moveTo(cx+26,ct+10);g.quadraticCurveTo(cx+32,-88+lift,cx+24,cb+2);g.stroke();
    g.fillStyle='#b8894a';g.fillRect(cx-16,cb+6,32,7);g.fillStyle='#ffd36d';g.fillRect(cx-16,cb+6,32,2);
    // бант
    g.fillStyle='#d74357';g.beginPath();g.moveTo(cx,ct+8);g.lineTo(cx-11,ct+2);g.lineTo(cx-11,ct+14);g.closePath();g.fill();g.beginPath();g.moveTo(cx,ct+8);g.lineTo(cx+11,ct+2);g.lineTo(cx+11,ct+14);g.closePath();g.fill();
    // ===== голова/маска =====
    const hy=-118+lift+b.slump*6;
    g.beginPath();g.ellipse(cx,hy,22,16,0,0,7);g.fillStyle='#f2e2c4';g.fill();g.strokeStyle='#6a4a2a';g.lineWidth=2;g.stroke();
    g.strokeStyle='#b8894a';g.lineWidth=1;g.beginPath();g.moveTo(cx-7,hy-13);g.lineTo(cx-3,hy-7);g.lineTo(cx-9,hy-1);g.stroke();g.beginPath();g.moveTo(cx+9,hy-11);g.lineTo(cx+6,hy-4);g.stroke();
    for(const s of [-1,1]){
      const dim=(b.daze>0||b.dead);
      g.beginPath();g.ellipse(cx+s*9,hy-4,5,4,0,0,7);g.fillStyle=dim?'#6a4a2a':'#2a0a10';g.fill();
      g.beginPath();g.arc(cx+s*9,hy-4,2.5,0,7);g.fillStyle=dim?'#b8894a':'#ffd36d';g.fill();
      if(!dim){g.save();g.globalAlpha=.5;g.fillStyle='#ffd36d';g.beginPath();g.arc(cx+s*9,hy-4,7,0,7);g.fill();g.restore();}
    }
    g.beginPath();g.ellipse(cx,hy+7,12,5.5,0,0,7);g.fillStyle='#2a0a10';g.fill();
    g.fillStyle='#e8e0d0';for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(cx+i*3.2,hy+4);g.lineTo(cx+i*3.2+2.4,hy+4);g.lineTo(cx+i*3.2+1.2,hy+7);g.closePath();g.fill();}
    gearShape(g,cx+26,hy+3,6,8,'#7a5a2a','#ffd36d','#3a2232');
    // ===== колпак арлекина (три рога с бубенцами) =====
    const hb=-134+lift+b.slump*6;
    g.fillStyle='#a33a48';g.fillRect(cx-20,hb-3,40,5);
    g.fillStyle='#ffd36d';for(let i=-3;i<=3;i++)g.fillRect(cx+i*5-1,hb-3,2,5);
    g.fillStyle='#c23b4e';g.beginPath();g.moveTo(cx-9,hb-3);g.lineTo(cx,hb-16);g.lineTo(cx+9,hb-3);g.closePath();g.fill();
    g.fillStyle='#e5534b';g.beginPath();g.moveTo(cx-5,hb-3);g.lineTo(cx-1,hb-15);g.lineTo(cx,hb-3);g.closePath();g.fill();
    g.fillStyle='#c23b4e';
    g.beginPath();g.moveTo(cx-14,hb-3);g.quadraticCurveTo(cx-27,hb-3,cx-29,hb+7);g.quadraticCurveTo(cx-21,hb+2,cx-10,hb-3);g.closePath();g.fill();
    g.beginPath();g.moveTo(cx+14,hb-3);g.quadraticCurveTo(cx+27,hb-3,cx+29,hb+7);g.quadraticCurveTo(cx+21,hb+2,cx+10,hb-3);g.closePath();g.fill();
    g.fillStyle='#ffd36d';
    g.beginPath();g.arc(cx,hb-16,3.2,0,7);g.fill();
    g.beginPath();g.arc(cx-29,hb+7,3.6,0,7);g.fill();g.beginPath();g.arc(cx+29,hb+7,3.6,0,7);g.fill();
    g.fillStyle='#a33a48';
    g.beginPath();g.arc(cx,hb-16,1.2,0,7);g.fill();g.beginPath();g.arc(cx-29,hb+7,1.4,0,7);g.fill();g.beginPath();g.arc(cx+29,hb+7,1.4,0,7);g.fill();
    // ===== руки =====
    const shy=-106+lift;
    const hndX=cx+d*(48+8*arm),hndY=-88+lift-28*arm;
    g.lineCap='round';
    g.strokeStyle='#c23b4e';g.lineWidth=9;g.beginPath();g.moveTo(cx+d*30,shy);g.lineTo(hndX,hndY);g.stroke();
    g.strokeStyle='#ffd36d';g.lineWidth=2;g.beginPath();g.moveTo(cx+d*30,shy);g.lineTo(hndX,hndY);g.stroke();
    g.fillStyle='#ffd36d';g.beginPath();g.arc(hndX,hndY,6,0,7);g.fill();
    // рупор
    const wdx=hndX+d*48,wdy=hndY-(10+arm*4);
    g.beginPath();g.moveTo(hndX,hndY-7);g.lineTo(wdx,wdy-20);g.lineTo(wdx,wdy+20);g.lineTo(hndX,hndY+7);g.closePath();g.fillStyle='#e8c27e';g.fill();g.strokeStyle='#3a2a1a';g.lineWidth=2;g.stroke();
    g.strokeStyle='#b8894a';g.lineWidth=2;
    for(let i=1;i<=3;i++){const t=i/4;g.beginPath();g.moveTo(hndX+d*48*t,hndY-(7+13*t));g.lineTo(hndX+d*48*t,hndY+(7+13*t));g.stroke();}
    g.beginPath();g.ellipse(wdx,wdy,7,20,0,0,7);g.fillStyle='#3a2a1a';g.fill();g.strokeStyle='#ffd36d';g.lineWidth=1.5;g.stroke();
    if(b.state==='blastFire'||b.state==='blastWindup'){g.save();g.globalAlpha=.5+.3*Math.sin(time*20);g.fillStyle='#ffd36d';g.beginPath();g.arc(wdx,wdy,10,0,7);g.fill();g.restore();}
    // вторая рука
    const h2x=cx-d*(52+(b.state==='charge'?12:0)),h2y=-84+lift;
    g.strokeStyle='#c23b4e';g.lineWidth=9;g.beginPath();g.moveTo(cx-d*30,shy);g.lineTo(h2x,h2y);g.stroke();
    g.fillStyle='#ffd36d';g.beginPath();g.arc(h2x,h2y,6,0,7);g.fill();
    for(let i=-1;i<=1;i++){g.strokeStyle='#e8c27e';g.lineWidth=2.5;g.beginPath();g.moveTo(h2x,h2y);g.lineTo(h2x-d*10,h2y+i*6);g.stroke();}
    g.lineCap='butt';
    if(b.hit>0){g.save();g.globalAlpha=.2;g.fillStyle='#fff2c7';g.beginPath();g.ellipse(cx,-75,48,78,0,0,7);g.fill();g.restore();}
  }
  function showEnding(){mode='ending';ending.classList.remove('hidden');hud.classList.add('hidden');hint.classList.add('hidden');$('#gear-goal').classList.add('hidden');$('#gear-bank').classList.add('hidden');$('#controls-panel').classList.add('hidden');hideBossBar();}
  updateLoad();updateControlsPanel();updateMenuFoot();renderBindings();draw();let prev=performance.now();function loop(now){let dt=Math.min(.035,(now-prev)/1000);prev=now;update(dt);requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
