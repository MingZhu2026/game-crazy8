const assert=require('node:assert/strict');
const E=require('../engine.js');
const {deal,step,view,actions,decide,simulate,replay,record}=E;
for(let n=2;n<=4;n++) {
  const levels=['Human','Easy','Medium','Hard'].slice(0,n);
  for(let i=0;i<100;i++) {
    const g=deal(String(i),levels);
    assert.deepEqual(deal(String(i),levels),g);
    assert.equal(g.stock.length,[0,0,37,36,31][n]);
    assert.equal(new Set([...g.hands.flat(),...g.stock,g.top]).size,52);
    assert(!E.wild(g.top));
    assert.equal(g.active,E.suit(g.top));
    assert.equal(g.hands[0].length,n===2?7:5);
    const v=view(g);
    assert.equal(typeof v.stock,'number');
    assert(!('seed' in v || 'hands' in v));
  }
}
const base=deal('A',['Human','Medium']);
function mock(hands,stock=[]){return {...base,turn:0,hands,stock,top:13,active:1}}
const play=(g,card,declare)=>step(g,{kind:'play',card,declare});
const draw={kind:'draw'},pass={kind:'pass'};
let g=mock([[3,7],[20,2]],[11]);
assert.equal(step(g,draw),g);
assert.equal(step(g,pass),g);
assert.equal(play(g,3),g);
assert.equal(play(g,7),g);
assert.equal(play(g,7,4),g);
g=play(g,7,3);
assert.equal(g.active,3);
assert.equal(play(g,2),g);
g=play(g,20,0);
assert.equal(g.active,0);
g=play(g,3);
assert.deepEqual(g.result,{reason:'out',winners:[0],counts:[0,1]});
assert.equal(step(g,pass),g);
g=play(mock([[7],[1]]),7);
assert.equal(g.result.reason,'out');
g=step(mock([[3],[4]],[20]),draw);
assert.equal(g.turn,0);
assert.equal(actions(view(g)).length,4);
assert.equal(step(g,draw),g);
assert.equal(view(g).events[0].card,undefined);
g=step(mock([[3],[4]],[5]),draw);
assert.equal(g.turn,1);
assert.equal(g.hands[0].length,2);
g=mock([[1,2],[3,4,5],[6,8]]);
for(let i=0;i<3;i++)g=step(g,pass);
assert.deepEqual(g.result,{reason:'blocked',winners:[0,2],counts:[2,3,2]});
g=mock([[1],[13,2],[3]]);
g=step(g,pass);
assert.equal(play(g,13).passes,0);
g=deal('try1',['Human','Hard']);
const alt={...g,hands:[g.hands[0],g.hands[1].slice().reverse()],stock:g.stock.slice().reverse(),seed:'hidden'};
assert.deepEqual(decide(view(g)),decide(view(alt)));
for(let i=0;i<120;i++){
  const data=simulate('sim'+i,['Medium','Hard','Easy','Medium'].slice(0,2+i%3));
  const frames=replay(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(record(frames.at(-1)),data);
  assert(frames.at(-1).result);
  assert(!frames.at(-2).result);
}
console.log('300 deals, 120 complete simulations and replays, and edge cases passed.');
