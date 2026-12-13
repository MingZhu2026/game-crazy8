'use strict';
const {suits,ranks,suit,rank,wild,legal,step,decide,view,actions,record,replay,deal}=Eights;
const $=sel=>document.querySelector(sel);
const names=['You','Piper','Otis','Luna'], symbols=['♠','♥','♣','♦'];
const desc=c=>ranks[rank(c)]+' of '+suits[suit(c)];
const short=c=>ranks[rank(c)]+symbols[suit(c)];
const plural=n=>n+(n===1?' card':' cards');
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const icons={
  book:'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',
  history:'M3 4V10H9M3 10A9 9 0 1 1 4 17M12 7V12L16 14',
  audio:'M3 9V15H7L13 20V4L7 9ZM17 9Q20 12 17 15M20 6Q25 12 20 18',
  silent:'M3 9V15H7L13 20V4L7 9ZM17 10L22 15M17 15L22 10',
  plus:'M5 12H19M12 5V19', minus:'M5 12H19',close:'M5 5L19 19M5 19L19 5',
  down:'M6 9L12 15L18 9',left:'M15 6L9 12L15 18',right:'M9 6L15 12L9 18',
  settings:'M3 7H8M12 7H21M3 17H13M17 17H21M8 4H12V10H8ZM13 14H17V20H13Z',
  cards:'M5 17L2 5L12 2L13 5M8 20L11 6L22 8L19 22ZM15 12L16 14L14 16L13 14Z',
  hint:'M9 18V16C9 14 5 13 5 9A7 7 0 0 1 19 9C19 13 15 14 15 16V18ZM10 22H14',
  menu:'M3 6H21M3 12H21M3 18H21', log:'M3 6H4M9 6H21M3 12H4M9 12H21M3 18H4M9 18H21'
};
const icon=id=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/></svg>`;
const btn=(id,label,cls='',attrs='')=>`<button class="${cls}" data-id="${id}" ${attrs}>${label}</button>`;
const round=(id,mark,label,disabled=false)=>btn(id,icon(mark),'round',`aria-label="${label}" title="${label}" ${disabled?'disabled':''}`);
const portrait=p=>`<div class="portrait p${p}"><img src="art/${names[p].toLowerCase()}.svg" alt=""></div>`;
let audioOn=true, ctx;
function sound(type='tap'){
  if(!audioOn||!window.AudioContext)return;
  try{
    ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();
    const tones={tap:[480],play:[290,430],draw:[300,240],deal:[392,494,587],wild:[523,659,784,1046],win:[392,523,659,784,1046],end:[392,330,294]}[type];
    tones.forEach((freq,i)=>{
      const t=ctx.currentTime+i*(type==='win'?.115:.067);
      const o=ctx.createOscillator(),gain=ctx.createGain();
      o.type='triangle';o.frequency.value=freq;
      gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.09,t+.01);gain.gain.exponentialRampToValueAtTime(.001,t+.26);
      o.connect(gain).connect(ctx.destination);o.start(t);o.stop(t+.28);
    });
  }catch{}
}
let historyData=[],storageOk=true;
try{
  historyData=JSON.parse(localStorage.getItem('grove.games')||'[]');
  audioOn=localStorage.getItem('grove.sound')!=='off';
}catch{storageOk=false}
let count=3, levels=['Human','Easy','Medium','Hard'], seed='', g=null, frames=null, index=0;
let timer, pending, selected, advice='',nowPlaying=false, finished=false;
const choices=(p,opts=['Easy','Medium','Hard'])=>`<span class="select"><select aria-label="${names[p]} difficulty" data-p="${p}">${opts.map(l=>`<option ${levels[p]===l?'selected':''}>${l}</option>`).join('')}</select>${icon('down')}</span>`;
const topbar=home=>`<header><div>${home?btn('rules',icon('book')+' How to play'):round('menu','menu','Game menu')+btn('moves',icon('log')+' Moves')}</div>${home?'':'<div class="wordmark">Crazy <em>Eights</em></div>'}<div>${home?btn('history',icon('history')+' Replays'):''}${round('sound',audioOn?'audio':'silent',audioOn?'Mute sound':'Enable sound')}</div></header>`;
function setup(){
  clearTimeout(timer);g=null;frames=null;finished=false;nowPlaying=false;
  document.body.className='setup';
  $('#app').innerHTML=topbar(true)+`
    <div class="logo">
      <div class="fan" aria-hidden="true"><i>♣</i><i>♠</i><i>8<small>♥</small></i></div>
      <h1>Crazy <em>Eights</em></h1>
    </div>
    <div class="counter">Opponents ${round('less','minus','Fewer opponents',count===1)}<b>${count}</b>${round('more','plus','More opponents',count===3)}</div>
    <section class="seats">${levels.slice(1,count+1).map((_,j)=>`<div class="seat">${portrait(j+1)}<h2>${names[j+1]}</h2>${choices(j+1)}</div>`).join('')}</section>
    <div class="deal">${btn('deal',icon('cards')+(levels[0]==='Human'?'Deal cards':'Simulate deal'),'primary')}${btn('options',icon('settings')+' Deal options'+(seed?' •':''),'text')}</div>`;
}
function face(c){
  const s=symbols[suit(c)],r=ranks[rank(c)];
  return `<span class="face ${suit(c)%2?'red':''} ${wild(c)?'wild':''}" aria-hidden="true"><b>${r}<small>${s}</small></b><i>${wild(c)?'8':s}</i><b>${r}<small>${s}</small></b></span>`;
}
function moveText(e,privateMode=false){
  const name=names[e.player];
  if(e.kind==='draw')return name+' drew '+(privateMode?short(e.card):'a card')+(e.kept?' and kept it':' to play');
  if(e.kind==='pass')return name+' passed';
  return name+' played '+short(e.card)+(e.declare!==undefined?' · called '+symbols[e.declare]+' '+suits[e.declare]:'');
}
const winnerText=r=>r.winners.map(i=>names[i]).join(' & ')+(r.winners.length>1?' tied':r.winners[0]===0?' won!':' won!');
const myTurn=()=>!frames&&!g.result&&g.turn===0&&g.levels[0]==='Human';
function render(){
  const human=myTurn(), last=g.events.at(-1), hand=g.hands[0];
  const mode=human?actions(view(g))[0].kind:'';
  const turn=g.result?winnerText(g.result):human?'Your turn':names[g.turn]+(g.turn?'’s turn':' · Auto');
  const rule=mode==='draw'?'No match. Draw one card.':mode==='pass'?'No match and no stock.':last?.kind==='draw'&&!last.kept?'Play the card you drew.':'Match '+suits[g.active]+(wild(g.top)?'':', '+ranks[rank(g.top)])+' or play an 8.';
  $('#app').innerHTML=topbar(false)+`
    <div class="players">
    ${g.hands.slice(1).map((h,j)=>`<div id="seat${j+1}" class="player ${g.turn===j+1&&!g.result?'active':''}">
      ${portrait(j+1)}<div><strong>${names[j+1]}</strong><small>${g.levels[j+1]}</small>
      <span class="qty ${h.length===1?'one':''}">${icon('cards')} ${h.length}</span></div></div>`).join('')}
    </div>
    <div class="piles">
      <div>${btn('draw',g.stock.length?'':'Empty','stock '+(g.stock.length?'back ':'')+(mode==='draw'?'ready':''),`aria-label="Draw one card" ${mode==='draw'?'':'disabled'}`)}<p>Stock · ${g.stock.length}</p></div>
      <div><div class="discard" aria-label="${desc(g.top)}">${face(g.top)}</div><p>Discard</p></div>
      <div class="called ${last?.declare!==undefined?'flash':''}"><i class="${g.active%2?'red':''}">${symbols[g.active]}</i><strong>${suits[g.active]}</strong><small>${wild(g.top)&&last?.declare!==undefined?'Called suit':'Active suit'}</small></div>
    </div>
    <div class="notice" aria-live="polite">
      <div>${last?moveText(last,!!frames||last.player===0):'Opening card · '+short(g.top)}</div>
      <strong>${turn}</strong>
      ${human?`<span>${rule}</span>`+(mode==='pass'?btn('pass','Pass','primary compact'):''):''}
    </div>
    <section class="hand" aria-label="Your hand" style="--n:${Math.max(1,hand.length)}">
      ${hand.map((c,i)=>btn('play-'+c,face(c),`card ${human&&legal(c,g)?'ready':''}`,`aria-label="${desc(c)}" style="--i:${i}" ${human&&legal(c,g)?'':'disabled'}`)).join('')}
    </section>
    ${frames?`<div class="playback">${round('prev','left','Previous move',index===0)}${btn('toggle',nowPlaying?'Pause':'Play','compact')}<label>Replay ${index}/${frames.length-1}<input aria-label="Move" type="range" id="seek" min="0" max="${frames.length-1}" value="${index}"></label>${round('next','right','Next move',index===frames.length-1)}${btn('private','Hands','compact')}</div>`:
    `<footer><span class="qty ${hand.length===1?'one':''}">You · ${plural(hand.length)}</span>${g.result?btn('result','Results','compact'):g.levels[0]!=='Human'?btn('fast','Finish now','compact'):btn('hint',icon('hint')+' Hint','compact',human?'':'disabled')}</footer>`}`;
  if(hand.length) {
    const el=$('.hand'),width=$('.card').offsetWidth;
    const spacing=Math.min(width+9,(el.clientWidth-width-12)/Math.max(hand.length-1,1));
    el.style.setProperty('--step',Math.max(28,spacing)+'px');
    if(spacing<28)el.classList.add('scroll');
  }
}
function start(seedValue=seed,config=levels.slice(0,count+1)){
  close();clearTimeout(timer);frames=null;finished=false;nowPlaying=false;
  g=deal(seedValue||crypto.getRandomValues(new Uint32Array(2)).join('-'),config);
  document.body.className='game';
  render();sound('deal');$('.hand').classList.add('dealing');schedule(1200);
}
function schedule(delay){
  clearTimeout(timer);
  if(!g||$('#modal').open)return;
  if(frames){
    if(nowPlaying&&index<frames.length-1)timer=setTimeout(()=>seek(index+1,true),760);
    return;
  }
  if(g.result){
    if(!finished){
      finished=true;
      historyData.unshift({...record(g),at:Date.now()});
      try{localStorage.setItem('grove.games',JSON.stringify(historyData))}catch{storageOk=false}
      sound(g.result.winners.includes(0)?'win':'end');
      timer=setTimeout(()=>show('result'),680);
    }
    return;
  }
  if(!myTurn())timer=setTimeout(()=>commit(decide(view(g),g.levels[g.turn])),delay??(g.levels[0]==='Human'?1190:380));
}
function commit(a) {
  const next=step(g,a);
  if(next===g)return;
  const pos=s=>$(s).getBoundingClientRect();
  const source=g.turn?'#seat'+g.turn:'.hand';
  const start=pos(a.kind==='draw'?'.stock':!g.turn&&a.kind==='play'?`[data-id="play-${a.card}"]`:source);
  g=next;render();sound(a.declare!==undefined?'wild':a.kind==='pass'?'tap':a.kind);
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&a.kind!=='pass'){
    const motion=(el,end)=>el.animate([{transform:`translate(${start.x+start.width/2-end.x-end.width/2}px,${start.y+start.height/2-end.y-end.height/2}px) scale(.7) rotate(-15deg)`},{transform:'none'}],{duration:300,easing:'ease-out'});
    if(a.kind==='play')motion($('.discard'),pos('.discard'));
    else{
      const target=pos(source), fly=document.createElement('span');
      fly.className='fly back';document.body.append(fly);
      fly.style.left=target.x+target.width/2-fly.offsetWidth/2+'px';
      fly.style.top=target.y+target.height/2-fly.offsetHeight/2+'px';
      motion(fly,fly.getBoundingClientRect()).onfinish=()=>fly.remove();
    }
  }
  schedule();
}
function seek(i,run=false){
  index=i;g=frames[i];nowPlaying=run&&i<frames.length-1;
  render();schedule();
}
function suggest(){
  const a=decide(view(g));
  if(a.kind==='draw')return 'Draw one. You have no matching card or eight. If the new card fits, you must play it now.';
  if(a.kind==='pass')return 'Pass. The stock is empty and you have no legal card.';
  if(g.hands[0].length===1)return 'Play '+short(a.card)+' to win immediately.'+(wild(a.card)?' No declaration needed.':'');
  const active=a.declare??suit(a.card),rest=g.hands[0].filter(c=>c!==a.card),n=rest.filter(c=>!wild(c)&&suit(c)===active).length;
  return 'Try '+short(a.card)+(a.declare!==undefined?' and call '+suits[active]+'. The eight lets you choose the suit.':'. It matches the '+(active===g.active?'active suit.':'discard rank.'))+
    (n?' You’ll have '+plural(n)+' in '+suits[active]+' if that suit holds.':'')+
    (rest.some(wild)?' Save an eight for a tight spot.':'')+' This choice ranked best in practice runs using your hand and public moves.';
}

const rules=`<div class="copy">
<h3>First to an empty hand wins</h3>Two players get seven cards each. With three or four players, each gets five. Starting with you, cards go clockwise one at a time. The first turn is random. Any opening eight goes under the stock.
<h3>Match the suit or rank</h3>Play one highlighted card. On Q♥ you can play a heart, another queen or any eight. A normal play sets the active suit to that card’s suit. Play moves clockwise from you through the seats from left to right.
<h3>Eights are wild</h3>Choose any suit. This overrides the printed suit until the next play. Only that suit or another eight can follow. A final eight wins without a call. No other card has powers.
<h3>No match?</h3>Draw exactly one. If it’s playable you must play it now, otherwise keep it and end your turn. No voluntary draws or passes.
<h3>Empty stock</h3>Don’t recycle discards. Pass if you can’t play. If everyone passes consecutively, the fewest cards wins. Ties share victory. Any play or draw resets the pass count.</div>`;
function close(){
  if($('#modal').open)$('#modal').close();
}
function show(id){
  clearTimeout(timer);const modal=$('#modal');
  let title='',html='';
  switch(id){
    case 'rules':title='How to play';html=rules;break;
    case 'options':
      title='Deal options';
      html=`<label>Shuffle seed<input id="seed" maxlength="80" placeholder="Random each deal" value="${safe(seed)}"></label><p>Repeat a seed with the same seats to get the same opening deal.</p><label>Your seat ${choices(0,['Human','Easy','Medium','Hard'])}</label><p>Choose Human to play, or a difficulty to simulate your seat automatically.</p>${btn('save','Save options','primary')}`;break;
    case 'menu':
      title=frames?'Private replay':'Game menu';
      html=`<p>Seed <b>${safe(g.seed)}</b> · v${g.version}</p>${btn('close','Resume')+btn('rules','How to play')+btn('repeat','Repeat this deal')+btn('home',frames?'Leave replay':g.result?'New game':'End deal & return')}`;break;
    case 'suit':
      title='Choose a suit';
      html=`<p>Playing ${short(pending)}. Cancel to reconsider.</p><div class="suits">${suits.map((s,i)=>btn('declare-'+i,`<i class="${i%2?'red':''}">${symbols[i]}</i>${s}`)).join('')}</div>${btn('close','Cancel')}`;break;
    case 'hint':title='Hint';html=`<p>${suggest()}</p>${btn('close','Back to my hand')}`;break;
    case 'moves':
      title='Public moves';
      html=`<p>${names[g.starter]} started on ${short(g.opening)}. Latest first.</p><ol reversed>${g.events.map(e=>'<li>'+moveText(e)+'</li>').reverse().join('')}</ol>`;break;
    case 'result':
      title=winnerText(g.result);
      html=`<p>${g.result.reason==='out'?'An empty hand ends the deal.':'Blocked. Everyone passed. Fewest cards wins.'}</p>
      ${g.result.counts.map((n,i)=>`<div class="line">${names[i]} ${g.result.winners.includes(i)?'★':''}<span>${plural(n)}</span></div>`).join('')}
      <p>Seed ${safe(g.seed)} ${storageOk?'· Replay saved':'· Storage full or unavailable. Session only.'}</p>
      ${btn('again','Deal again','primary')+btn('repeat','Repeat seed')+btn('replay-0','Review replay')+btn('home','New setup')}`;break;
    case 'history':
      title='Private replays';
      html=`<p>Completed games on this device include all hands and draws. ${historyData.length?'':'No finished games yet.'}</p>${historyData.map((d,i)=>btn('replay-'+i,`<span>${winnerText(d.result)} · ${d.levels.length} seats<small>${new Date(d.at).toLocaleString()}<br>Seed ${safe(d.seed)} · ${d.levels[0]==='Human'?'Human':'Simulated'}</small></span>${icon('right')}`,'record')).join('')}`;break;
    case 'private':
      title='Private hands';
      html=`<p>Move ${index} · Seed ${safe(g.seed)}</p>${g.hands.map((h,i)=>`<div class="line">${names[i]} · ${g.levels[i]}<span>${h.map(short).join(' ')||'Out'}</span></div>`).join('')}<p>Stock · ${g.stock.map(short).join(' ')}</p>${g.result?winnerText(g.result)+' · '+g.result.reason:''}`;break;
    default:return;
  }
  modal.innerHTML=round('close','close','Close')+'<h2>'+title+'</h2>'+html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
document.addEventListener('change',e=>{
  if(e.target.dataset.p&&e.target.dataset.p!=='0')levels[+e.target.dataset.p]=e.target.value;
  if(e.target.id==='seek')seek(+e.target.value);
});
$('#modal').addEventListener('cancel',e=>{e.preventDefault();close();schedule()});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const [id,val]=b.dataset.id.split('-'), n=Number(val);
  if(id==='sound'){
    audioOn=!audioOn;
    try{localStorage.setItem('grove.sound',audioOn?'on':'off')}catch{}
    b.outerHTML=round('sound',audioOn?'audio':'silent',audioOn?'Mute sound':'Enable sound');sound();return;
  }
  if(!['draw','play','declare','deal','pass'].includes(id))sound();
  switch(id){
    case 'less':case 'more':count+=id==='less'?-1:1;setup();break;
    case 'save':seed=$('#seed').value.trim();levels[0]=$('select[data-p="0"]').value;close();setup();break;
    case 'home':close();setup();break;
    case 'deal':start();break;
    case 'again':start('',g.levels);break;
    case 'repeat':start(g.seed,g.levels);break;
    case 'play':
      if(!myTurn())return;
      if(wild(n)&&g.hands[0].length>1){pending=n;show('suit')}
      else commit({kind:'play',card:n});
      break;
    case 'declare':close();commit({kind:'play',card:pending,declare:n});break;
    case 'draw':case 'pass':if(myTurn())commit({kind:id});break;
    case 'replay':
      close();clearTimeout(timer);document.body.className='game';
      frames=replay(historyData[n]);seek(0);break;
    case 'prev':seek(index-1);break;
    case 'next':seek(index+1);break;
    case 'toggle':seek(index===frames.length-1?0:index,!nowPlaying);break;
    case 'fast':
      clearTimeout(timer);
      while(!g.result)g=step(g,decide(view(g),g.levels[g.turn]));
      render();schedule();break;
    case 'close':close();schedule();break;
    default:show(id);
  }
});
window.addEventListener('resize',()=>{if(g)render()});
setup();
