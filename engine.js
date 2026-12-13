// Engine and strategies share the same rules in browsers and Node.
(function (root) {
  'use strict';
  const VERSION = 1;
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const suits = ['Spades','Hearts','Clubs','Diamonds'];
  const deck = Array.from({length:52}, (_,i)=>i);
  const rank = c=>c%13, suit = c=>Math.floor(c/13), wild = c=>rank(c)===7;
  const legal = (c,g)=>wild(c)||suit(c)===g.active||rank(c)===rank(g.top);
  function random(str) {
    let x = 0x811c9dc5;
    for(const ch of str) x = Math.imul(x ^ ch.codePointAt(0), 16777619);
    return function next() {
      let t = x = (x+0x6d2b79f5)|0;
      t = Math.imul(t ^ t>>>15, t|1);
      t ^= t + Math.imul(t ^ t>>>7, t|61);
      return ((t ^ t>>>14)>>>0)/4294967296;
    };
  }
  function shuffle(items,rng) {
    for (let i=items.length-1;i>0;i--) {
      const j=Math.floor(rng()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function deal(seed,levels) {
    const n=levels.length;
    if(n<2 || n>4 || typeof seed!=='string' || levels.some((l,i)=>!['Easy','Medium','Hard',...(!i?['Human']:[])].includes(l)))
      throw Error('Invalid setup');
    const rng=random(seed);
    const stock=shuffle(deck.slice(),rng);
    const hands=levels.map(()=>[]);
    for(let i=0;i<n*(n===2?7:5);i++) hands[i%n].push(stock.shift());
    while(wild(stock[0])) stock.push(stock.shift());
    const top=stock.shift(), turn=Math.floor(n*rng());
    return {version:VERSION,seed,levels:levels.slice(),hands,stock,top,active:suit(top),turn,passes:0,
      opening:top,starter:turn,events:[],result:null};
  }
  // Omit private data entirely when constructing a decision maker's inputs.
  function view(g) {
    return {turn:g.turn,hand:g.hands[g.turn].slice(),counts:g.hands.map(h=>h.length),top:g.top,active:g.active,
      stock:g.stock.length,passes:g.passes,opening:g.opening,events:g.events.map(e=>e.kind==='draw'?
        {kind:e.kind,player:e.player,kept:e.kept}:{...e})};
  }
  function actions(v) {
    const plays=[];
    for(const card of v.hand) if(legal(card,v)) {
      if(wild(card)&&v.hand.length>1) {
        for(let declare=0;declare<4;declare++) plays.push({kind:'play',card,declare});
      } else plays.push({kind:'play',card});
    }
    return plays.length?plays:[{kind:v.stock?'draw':'pass'}];
  }
  // Return the original object on any illegal request. Every accepted step is immutable.
  function step(g,a) {
    if(g.result||!a) return g;
    const p=g.turn, hand=g.hands[p], hands=g.hands.slice();
    let {top,active,passes,stock}=g, event={kind:a.kind,player:p}, stay=false, result=null;
    if(a.kind==='play') {
      if(!hand.includes(a.card)||!legal(a.card,g)) return g;
      const need=wild(a.card)&&hand.length>1;
      if(need?![0,1,2,3].includes(a.declare):a.declare!==undefined) return g;
      hands[p]=hand.filter(c=>c!==a.card);
      top=event.card=a.card;
      if(need) active=event.declare=a.declare;
      else active=suit(top);
      passes=0;
      if(hand.length===1) result={reason:'out',winners:[p]};
    } else {
      if(hand.some(c=>legal(c,g))||a.card!==undefined||a.declare!==undefined) return g;
      if(a.kind==='draw'&&stock.length) {
        event.card=stock[0];
        stock=stock.slice(1);
        hands[p]=hand.concat(event.card);
        stay=legal(event.card,g);
        event.kept=!stay;
        passes=0;
      } else if(a.kind==='pass'&&!stock.length) {
        if(++passes===hands.length) {
          const min=Math.min(...hands.map(h=>h.length));
          result={reason:'blocked',winners:hands.flatMap((h,i)=>h.length===min?[i]:[])};
        }
      } else return g;
    }
    if(result) result.counts=hands.map(h=>h.length);
    return {...g,hands,stock,top,active,passes,events:g.events.concat(event),
      result,turn:stay||result?p:(p+1)%hands.length};
  }
  function record(g) {
    return {version:VERSION,seed:g.seed,levels:g.levels,events:g.events,result:g.result};
  }
  function replay(data) {
    if(data.version!==VERSION) throw Error('Unknown game version');
    let g=deal(data.seed,data.levels);
    const frames=[g];
    for(const e of data.events) {
      g=step(g,e.kind==='draw'?{kind:'draw'}:e);
      if(g.events.length!==frames.length || JSON.stringify(g.events.at(-1))!==JSON.stringify(e))
        throw Error('Invalid move in replay');
      frames.push(g);
    }
    if(JSON.stringify(data.result)!==JSON.stringify(g.result)) throw Error('Incorrect result');
    return frames;
  }

  // Evidence comes from public draws, passes, and suit calls only.
  function evidence(v) {
    const weights=v.counts.map(()=>deck.map(()=>1));
    let active=suit(v.opening), top=v.opening;
    for(const e of v.events) {
      const w=weights[e.player];
      if(e.kind==='play') {
        active=e.declare??suit(e.card); top=e.card;
        if(e.declare!==undefined) deck.forEach(c=>{if(suit(c)===active) w[c]*=1.9});
      } else {
        // A kept draw may restore any earlier void except the category just missed.
        deck.forEach(c=>{
          if(e.kept) w[c]+=(1-w[c])*.24;
          if(legal(c,{active,top})) w[c]=0;
        });
      }
    }
    return weights;
  }
  function score(v,a) {
    const active=a.declare??suit(a.card);
    let support=0, bridge=0;
    for(const c of v.hand) if(c!==a.card&&!wild(c)) {
      if(suit(c)===active) support++;
      if(rank(c)===rank(a.card)) bridge++;
    }
    return support+bridge*.4-(wild(a.card)?4:0);
  }
  // Fast policy for sampled continuations. No sampled player reads another hand.
  function rollout(hands,stock,p,top,active,passes,start) {
    const n=hands.length;
    for(let turn=0;turn<45;turn++) {
      const h=hands[p], count=[0,0,0,0];
      let i=-1, best=-1;
      for(const c of h) if(!wild(c)) count[suit(c)]++;
      for(let j=0;j<h.length;j++) {
        const c=h[j];
        if(!wild(c)&&suit(c)!==active&&rank(c)!==rank(top)) continue;
        const val=wild(c)?0:count[suit(c)];
        if(val>best) {best=val;i=j}
      }
      if(i<0 && stock.length) {
        const c=stock.pop();
        passes=0;
        if(legal(c,{active,top})) i=h.length;
        h.push(c);
      } else if(i<0 && ++passes===n) break;
      if(i>=0) {
        passes=0;
        top=h.splice(i,1)[0];
        if(!h.length) return p===start?1:0;
        active=wild(top)?count.indexOf(Math.max(...count)):suit(top);
      }
      p=(p+1)%n;
    }
    const min=Math.min(...hands.map(h=>h.length));
    return hands[start].length===min?1/hands.filter(h=>h.length===min).length:0;
  }
  function decide(v,level='Hard') {
    const plays=actions(v);
    if(plays.length===1) return plays[0];
    const rng=random(JSON.stringify(v));
    if(level==='Easy') {
      const cards=[...new Set(plays.map(a=>a.card))];
      const card=cards[Math.floor(rng()*cards.length)];
      const options=plays.filter(a=>a.card===card);
      return options[Math.floor(rng()*options.length)];
    }
    if(level==='Medium') return plays.reduce((a,b)=>score(v,a)>=score(v,b)?a:b);
    const weights=evidence(v), seen=new Set([v.opening,...v.hand,...v.events.map(e=>e.card)]);
    const unseen=deck.filter(c=>!seen.has(c)), n=v.counts.length;
    const trials=180, totals=plays.map(a=>score(v,a)*.85);
    for(let trial=0;trial<trials;trial++) {
      const stock=unseen.slice();
      const hands=v.counts.map((length,p)=>{
        if(p===v.turn) return v.hand;
        const w=weights[p];
        return Array.from({length},()=>{
          let sum=0;
          for(const c of stock) sum+=w[c];
          let j=0, r=rng()*sum;
          if(sum===0) j=Math.floor(rng()*stock.length);
          else while(j<stock.length-1 && (r-=w[stock[j]])>=0) j++;
          return stock.splice(j,1)[0];
        });
      });
      shuffle(stock,rng);
      plays.forEach((a,i)=>{
        const h=hands.map((hand,p)=>p===v.turn?hand.filter(c=>c!==a.card):hand.slice());
        totals[i]+=rollout(h,stock.slice(),(v.turn+1)%n,a.card,a.declare??suit(a.card),0,v.turn);
      });
    }
    return plays[totals.indexOf(Math.max(...totals))];
  }
  function simulate(seed,levels=['Medium','Hard']) {
    let g=deal(seed,levels);
    if(levels[0]==='Human') throw Error('Choose a simulated seat');
    while(!g.result) g=step(g,decide(view(g),levels[g.turn]));
    return record(g);
  }
  const api={VERSION,ranks,suits,rank,suit,wild,legal,deal,view,actions,step,record,replay,decide,simulate};
  if(typeof module!=='undefined') module.exports=api; else root.Eights=api;
})(globalThis);
