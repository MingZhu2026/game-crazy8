// Hand-drawn landscape, painted at the current viewport size.
function landscape() {
  const canvas=document.querySelector('#land'), d=Math.min(2,devicePixelRatio);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  canvas.width=w*d;canvas.height=h*d;
  const c=canvas.getContext('2d');c.scale(d,d);
  let seed=88;
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function dot(x,y,size,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,size,0,7);c.fill();
  }
  function glow(x,y,size,color){
    const g=c.createRadialGradient(x,y,1,x,y,size);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');dot(x,y,size,g);
  }
  const sky=c.createLinearGradient(0,0,0,h*.7);
  ['#070e29','#132757','#274c81','#4776a3','#94aab7'].forEach((color,i)=>sky.addColorStop(i/4,color));
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  glow(.5*w,h*.23,.4*w,'#2c88a044');
  for(let i=0;i<w*.24;i++){
    const x=r()*w,y=r()*h*.5;
    dot(x,y,.3+r()*1.2,'rgba(245,239,205,'+(.2+r()*.8)+')');
    if(i%14===0){
      c.fillStyle='#ffe9aa';c.beginPath();
      for(let j=0;j<8;j++)c.lineTo(x+Math.cos(j*.785)*(j%2?1:3.2),y+Math.sin(j*.785)*(j%2?1:5));c.fill();
      glow(x,y,14,'#ffc86955');
    }
  }
  // Ridges and successive layers of pine silhouettes.
  function fir(x,y,size,color) {
    c.fillStyle=color;
    c.beginPath();
    for(const sign of [-1,1]) {
      c.moveTo(x,y-size);
      for(let i=1;i<=14;i++){
        const dx=sign*size*(.016+i*.013)*(.65+r()*.35),dy=y-size+i*.068*size;
        c.lineTo(x+dx*.5,dy-.045*size);
        c.lineTo(x+dx,dy);
        c.lineTo(x+dx*.62,dy-.012*size);
        c.lineTo(x+dx*.7,dy+.012*size);
        c.lineTo(x+dx*.3,dy-.014*size);
      }
      c.lineTo(x,y);
    }
    c.fill();c.fillRect(x-size*.016,y-size*.8,size*.032,size*.88);
  }
  ['#315181','#243e69','#162e50','#0d223d','#091731'].forEach((color,i)=>{
    const base=x=>h*(.25+i*.095+.22*Math.sin(Math.PI*x/w)+.036*Math.sin(18*x/w+i)+.022*Math.sin(35*x/w+i));
    c.beginPath();c.moveTo(0,h);
    for(let x=0;x<w+14;x+=12)c.lineTo(x,base(x)+h*r()*.014);
    c.lineTo(w,h);c.fillStyle=color;c.fill();
    if(i>0)for(let x=0;x<w;x+=3+i*2)fir(x,base(x)+h*.02,h*(.035+r()*.035*i)*i*.6,color);
  });
  for(const side of [0,1]){
    c.save();
    if(side){c.translate(w,0);c.scale(-1,1)}
    fir(.04*w,h*.73,h*.58,'#06142a');
    fir(.12*w,h*.75,h*.46,'#08162b');
    fir(.01*w,h*.75,h*.67,'#061329');
    for(let i=0;i<44;i++){
      const x=r()*w*.37,y=h*(.31+r()*.42);
      dot(x,y,r()*2,'#ffdd7e');glow(x,y,10+r()*12,'#ffc34266');
    }
    // Strings of lights.
    const end=Math.min(.34*w,.6*h);
    const line=x=>h*(.145+.056*Math.sin(Math.PI*x/end)-.18*(x/end)**2);
    c.beginPath();
    for(let x=0;x<=end;x++)c.lineTo(x,line(x));
    c.strokeStyle='#060c1f';c.lineWidth=2.4;c.stroke();
    const num=Math.max(4,Math.floor(end/52));
    for(let i=0;i<num;i++){
      const x=end*(i+.38)/num,y=line(x),s=Math.min(w/950,1.3)*.5+.55;
      c.fillStyle='#070e24';c.fillRect(x-3*s,y,6*s,9*s);
      glow(x,y+11*s,35*s,'#ff932587');glow(x,y+11*s,14*s,'#ffce42b0');
      dot(x,y+11*s,4*s,'#ffd15a');dot(x,y+11*s,2.7*s,'#fffbca');
    }
    c.restore();
  }
  const noise=document.createElement('canvas');noise.width=noise.height=150;
  const n=noise.getContext('2d');
  for(let x=0;x<150;x++)for(let y=0;y<150;y++){
    n.fillStyle=r()<.5?'#0000000c':'#ffffff0b';n.fillRect(x,y,1,1);
  }
  document.documentElement.style.setProperty('--grain','url('+noise.toDataURL()+')');
}
landscape();window.addEventListener('resize',landscape);
