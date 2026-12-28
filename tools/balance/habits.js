const h=require('fs').readFileSync(require('path').join(__dirname,'../../prototypes/01-three-moments/index.html'),'utf8');const src=h.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const E=new Function(src+';return{fresh,wildMove,resolve,follow,rnd,ATK,DEF,HABITS}')();
function game(hab,pa,pd){const s=E.fresh(hab==='uniform'?'none':hab);let n=0,a=0;
 while(s.hp[0]>0&&s.hp[1]>0&&n<300){n++;const w=E.wildMove(s,a?'atk':'def');
  let p=a?pd(s):pa(s);if(p==='strike'&&s.rec[0])p=E.rnd(['parry','defend']);
  const r=E.resolve(s,a,a?w:p,a?p:w);
  if(!a)s.lastA=p;
  if(r.free){E.follow(s,a,s.b[a]>=800||s.b[a]>=s.hp[1-a]?'heavy':'attack');if(!a)s.lost=true}
  a=1-a}return[s.hp[1]<=0?1:s.hp[0]<=0?0:.5,n]}
const T=4000,run=(h,a,d)=>{let w=0,n=0;for(let i=0;i<T;i++){const g=game(h,a,d);w+=g[0];n+=g[1]}return (100*w/T).toFixed(0)+'%/'+(n/T).toFixed(0)};
const ra=()=>E.rnd(E.ATK),rd=()=>E.rnd(E.DEF),c=x=>()=>x;
console.log('vs uniform: random',run('uniform',ra,rd));
for(const m of E.ATK)console.log(' atk',m,run('uniform',c(m),rd));for(const m of E.DEF)console.log(' def',m,run('uniform',ra,c(m)));
const ctrD={attack:'defend',heavy:'parry',opening:'strike'},ctrA={parry:'opening',defend:'heavy',strike:'attack'};
const know={greedy:[s=>s.b[1]>s.b[0]?'attack':'heavy',s=>s.b[1]>s.b[0]?'parry':'defend'],grudge:[s=>s.lost?'opening':'heavy',s=>s.lost?'parry':'defend'],trickster:[s=>s.b[0]>=1800?'heavy':'attack',c('strike')],
copycat:[s=>({attack:'heavy',heavy:'opening',opening:'attack'})[s.lastA]||'heavy',s=>ctrD[s.lastA||'attack']],drummer:[s=>ctrA[['strike','parry','defend'][(s.nd-1)%3]],s=>ctrD[['attack','opening','heavy'][(s.na-1)%3]]]};
for(const k in know){console.log(k,'random',run(k,ra,rd),'| reads it',run(k,...know[k]),'| fixed:',E.ATK.flatMap(a=>E.DEF.map(d=>a[0]+'/'+d[0]+' '+run(k,c(a),c(d)).split('/')[0])).join(' '))}
