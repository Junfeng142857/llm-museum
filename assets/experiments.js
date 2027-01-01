// Small interactive models. Numbers are illustrative unless a result is cited.
window.mountExperiment = function mountExperiment(host, exhibit, escape) {
  'use strict';
  const range = n => Array.from({length:n},(_,i)=>i);
  const each = (n,f) => range(n).map(f).join('');
  const gold='#f5ce88', milk='#fff9ea', cool='#99dacc', faint='#ffffff42';
  const line=(x,y,x2,y2,c=faint,w=1)=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
  const box=(x,y,w,h,fill,stroke='none',r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const dot=(x,y,r=5,c=gold)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const text=(x,y,s,c=milk,size=17,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}">${escape(s)}</text>`;
  const plot=(f,color=gold)=>`<polyline points="${range(241).map(i=>f(i/240).join(',')).join(' ')}" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" fill="none"/>`;
  let render, initial, controls;
  function slider(label,min,max,value,draw,step=1) {
    initial=value;
    render=draw;
    controls=`<label class="slider">${escape(label)} <input type="range" min="${min}" max="${max}" value="${value}" step="${step}"><output>${value}</output></label>`;
  }
  function choices(labels,draw,selected=0){
    initial=selected;
    render=draw;
    controls=`<div class="options">${labels.map((t,i)=>`<button type="button" data-index="${i}">${escape(t)}</button>`).join('')}</div>`;
  }
  const diagram=(markup,note,height=164)=>[`<svg viewBox="0 0 600 ${height}" role="img" aria-label="${escape(note)}">${markup}</svg>`,note];
  const tiles=(values,highlight=()=>true)=>`<div class="tiles">${values.map((word,i)=>`<span class="${highlight(i)?'on':''}">${escape(word)}</span>`).join('')}</div>`;
  const stats=(pairs)=>`<div class="stats">${pairs.map(([n,label])=>`<div><strong>${escape(n)}</strong><span>${escape(label)}</span></div>`).join('')}</div>`;
  const e=exhibit;
  switch(e.demo) {
    case 'waves':
      slider('Token position',0,31,9,p=>{
        const wave = (i,k) => Math.sin(k/(10**i));
        const x=32+536*p/31;
        const curves = each(3,i=>{
          const color=[gold,cool,milk][i];
          const y=30+i*50;
          return line(32,y,568,y)+plot(t=>[32+536*t,y-20*wave(i,t*31)],color)+dot(x,y-20*wave(i,p),5,color);
        });
        return diagram(line(x,4,x,157,milk,1.3)+curves,`At position ${p}, three sample sine channels read ${range(3).map(i=>wave(i,p).toFixed(2)).join(', ')}. Move the marker to see the fingerprint change.`);
      });
      break;
    case 'table':
      slider('Position',1,10,4,p=>diagram(each(8,i=>{
        const x=41+i*66;
        return box(x-3,4,61,121,'none',p===i+1?gold:'none')+
          each(4,j=>box(x,8+29*j,55,26,`rgba(155,220,202,${.16+.78*Math.abs(Math.sin(i*12+j*4))})`))+
          text(x+27,150,i+1,p===i+1?gold:milk);
      }),p<=8?`Read row ${p} from this illustrative table of eight 4-dimensional vectors.`:`Position ${p} has no entry. A new row needs values and a strategy to learn or estimate them.`));
      break;
    case 'heads':
      choices(['MHA','MQA','GQA'],i=>{
        const n=[8,1,2][i], h=k=>300+(k-(n-1)/2)*Math.min(60,310/n);
        return diagram(text(18,36,'Query',milk,16,'start')+text(18,135,'K + V',milk,16,'start')+
          each(8,k=>line(118+k*52,44,h(Math.floor(k*n/8)),112,cool,1.6))+
          each(8,k=>box(98+52*k,14,40,30,'#ffffff19',faint)+text(118+52*k,35,k+1,milk,15))+
          each(n,k=>box(h(k)-15,112,30,34,gold)+line(h(k)-14,129,h(k)+14,129,'#172c28',2)),
          `${n===8?'Each of 8 query heads has its own KV head.':'8 query heads share '+n+' KV head'+(n===1?'':'s')+'.'} At equal head width and precision, this uses ${n*12.5}% of the KV storage of classic MHA.`);
      },e.start||0);
      break;
    case 'flow':
      choices(e.views.map(v=>v.label),i=>[`<div class="flow">${e.views[i].steps.map(s=>`<b>${escape(s)}</b>`).join('<span>→</span>')}</div>`, e.views[i].note]);
      break;
    case 'norm':
      choices(['Input','LayerNorm','RMSNorm'],i=>{
        const raw=[2,6,4,8], avg=i===1?5:0;
        const values=raw.map(n=>(n-avg)/[1,Math.sqrt(5),Math.sqrt(30)][i]);
        return diagram(line(44,106,556,106)+values.map((v,k)=>{
          const h=v*(i?27:10),x=109+k*127;
          return box(x-32,106-Math.max(0,h),64,Math.abs(h),v>=0?gold:cool)+text(x,h>0?96-h:126-h,v.toFixed(i?2:0));
        }).join(''),['Four features of one token before normalization.','Subtract 5, then divide by √5. The mean becomes zero.','Divide each value by √30. The root mean square becomes one. Both examples omit learned scales and the small stability constant.'][i],176);
      });
      break;
    case 'gelu':
    case 'relu': {
      const gelu = e.demo==='gelu';
      const f=x=>gelu?0.5*x*(1+Math.tanh(Math.sqrt(2/Math.PI)*(x+.044715*x**3))):Math.max(x,0);
      const y=x=>126-f(x)*37;
      slider('Input',-3,3,-.8,x=>diagram(line(30,126,570,126)+line(300,7,300,151)+
        text(33,150,'−3')+text(566,150,'3')+
        plot(t=>[30+540*t,y(t*6-3)])+dot(300+90*x,y(x),6,cool),
        `${gelu?'GELU (tanh approximation)':'ReLU'} maps ${x} to ${f(x).toFixed(3)}. ${gelu?'Try a small negative input.':'Try moving from negative to positive values.'}`),.1);
      break;
    }
    case 'alibi':
      slider('Penalty slope',0,1,.35,s=>{
        const weights=range(10).map(k=>Math.exp(-s*(9-k)));
        const sum=weights.reduce((a,b)=>a+b);
        return diagram(each(10,k=>box(33+k*54,124-110*weights[k],43,110*weights[k],k===9?gold:cool))+
          text(33,150,'Distant',milk,16,'start')+text(562,150,'Recent',milk,16,'end'),
          `With equal initial scores, the oldest token gets ${(weights[0]*100/sum).toFixed(2)}% of attention and the newest ${(100/sum).toFixed(2)}%. Bar heights are relative to the newest token.`);
      },.05);
      break;
    case 'memory':
      choices(['No memory','Reuse previous segment'],i=>[tiles(['I','saw','a','bird','It','flew','away'],k=>i||k>=4),i?'“It” can now attend to the earlier hidden state for “bird”.':'The second segment starts at “It”. Its referent sits just outside the boundary.']);
      break;
    case 'order':
      choices(['Left to right','Permutation A','Permutation B'],i=>{
        const orders=[[1,2,3,4],[3,1,4,2],[2,4,1,3]], steps=orders[i];
        return [tiles(['The','river','flows','east'].map((s,k)=>steps[k]+' · '+s)), 'Numbers show prediction order. First predict “'+['The','river','flows'][i]+'”. The sentence itself stays in place.'];
      });
      break;
    case 'context':
      choices(['Static','Contextual'],i=>diagram(
        text(27,51,'the river bank',milk,20,'start')+text(27,125,'the central bank',milk,20,'start')+
        line(205,44,446,i?38:82,cool,2)+line(205,118,446,i?126:82,gold,2)+
        (i?dot(446,38,7,cool)+text(471,44,'shore',cool,19,'start')+dot(446,126,7,gold)+text(471,132,'finance',gold,19,'start'):dot(446,82,7)+text(466,88,'bank',milk,19,'start')),
        i?'A contextual layer can move the two uses of “bank” apart. These locations are illustrative.':'Both occurrences of “bank” receive the same word vector.'),e.start||0);
      break;
    case 'counts':
      choices(['ice','steam'],i=>{const v=i?[1,12,4]:[12,1,4];return [stats(['cold','hot','water'].map((word,j)=>[v[j],word])), 'Illustrative co-occurrences. “Water” appears equally often near both words. “Cold” and “hot” are more informative.'];});
      break;
    case 'gate':
      slider('Retention',0,1,.85,v=>diagram(each(8,i=>box(44+i*66,125-102*v**i,48,102*v**i,gold)+text(68+i*66,150,i)),`After seven steps ${(100*v**7).toFixed(1)}% of the initial signal remains. This example isolates a constant forget gate with no new input.`),.05);
      break;
    case 'mix':
      slider('New state share',0,1,.3,v=>diagram(box(50,50,500*(1-v),55,cool)+box(550-500*v,50,500*v,55,gold)+text(50,33,'Previous state · 0.8',cool,17,'start')+text(550,33,'Proposal · 0.2',gold,17,'end'),`This scalar update gives ${(.8*(1-v)+.2*v).toFixed(2)}. At zero the previous state stays intact.`,130),.05);
      break;
    case 'sentence':
      choices(['True continuation','Random sentence'],i=>[`<div class="sentence">The curator unlocked the door.<br><em>${i?'The satellite reached orbit.':'A group of visitors stepped inside.'}</em></div>`,'In this invented corpus the second sentence '+(i?'comes from another document.':'immediately follows the first.')]);
      break;
    case 'reverse':
      choices(['Original order','Reverse input'],i=>{
        const words=e.sentence.split(' ');
        return [tiles(i?words.reverse():words,k=>k===(i?words.length-1:0))+stats([[i?'4.7':'5.8','Perplexity ↓'],[i?'30.6':'25.9','BLEU ↑']]),'Reversal brings the highlighted word closer to the decoder. The scores come from the paper’s 2014 translation test. The sentence is illustrative.'];
      });
      break;

    case 'window':
      slider('Window size',1,12,4,v=>{
        let used=0;
        const grid=each(12,i=>each(12,j=>{
          const on=j<=i&&j>i-v;
          if(on) used++;
          return box(164+23*j,2+i*15,20,12,on?gold:'#ffffff15','none',1);
        }));
        return diagram(grid,`For 12 positions, ${used} of 78 causal attention pairs remain. Each row shows which keys one query can see, including itself.`,186);
      });
      break;
    case 'cache':
      choices(['Each layer','Pairs','Groups of four'],i=>{
        const share=2**i,n=8/share;
        return diagram(each(8,k=>box(36+k*67,20,58,33,'#ffffff15',faint)+text(65+k*67,43,'L'+(k+1))+
          line(65+k*67,53,65+(Math.floor(k/share)*share+(share-1)/2)*67,104,cool,2))+
          each(n,k=>box(36+k*67*share,104,67*share-9,35,gold)+text(65+(k*share+(share-1)/2)*67,128,'KV','#142e26',16)),
          `Eight layers read ${n} distinct KV caches. Equal widths and lengths give ${100/share}% of the unshared storage.`);
      });
      break;
    case 'loop':
      choices(['1 pass','2 passes','4 passes'],i=>{
        const passes=2**i, n=8/passes;
        return [tiles(range(8).map(k=>'L'+(1+k%n)),k=>k<n),`Eight layer applications, ${n} unique layer${n===1?'':'s'}. Dimmed steps reuse earlier weights. Compute depth stays the same.`];
      });
      break;
    case 'depth':
      slider('Routed tokens',1,8,5,v=>diagram(each(8,k=>each(6,l=>{
        const active=l%2===0||[3,1,5,2,6,7,0,4][k]<v;
        return box(48+k*64,8+l*23,54,18,active?l%2?gold:cool:'#ffffff14');
      })),`All eight tokens use the teal layers. Only ${v} use each gold layer. This leaves ${24+v*3} of 48 possible token-layer operations, before routing costs.`,150));
      break;
    case 'draft':
      slider('Accepted draft tokens',0,4,2,v=>[tiles(['a','cabinet','of','curiosities'],k=>k<v),`The model accepts ${v} draft tokens in order. With one ${v===4?'bonus':'corrected'} token, the step can emit ${v+1}. Actual speed also depends on drafting and verification time.`]);
      break;
    case 'bits':
      slider('Layers at 16 bits',0,8,2,n=>diagram(each(8,k=>box(45+65*k,k<n?20:74,52,k<n?108:54,k<n?gold:cool)+text(71+65*k,151,k<n?'16':'8')),
        `For eight equal-sized layers, the average is ${8+n} bits per weight. That is ${(8+n)*6.25}% of uniform 16-bit storage, before quantization metadata.`));
      break;
    case 'position':
      choices(['RoPE throughout','Alternate layers','No explicit rotation'],i=>diagram(each(8,k=>{
        const x=62+68*k,angle=(i===2||i===1&&k%2===1)?0:1.13,c=angle?gold:cool;
        return `<circle cx="${x}" cy="70" r="26" stroke="${faint}" fill="none"/>`+
          line(x,70,x+24*Math.cos(angle),70-24*Math.sin(angle),c,2)+dot(x+24*Math.cos(angle),70-24*Math.sin(angle),4,c)+text(x,122,'L'+(k+1),milk,15);
      }),['At this position, every illustrated layer rotates the same sample feature pair.','Teal layers skip explicit rotation. They can still receive order information from earlier layers.','The sample vectors stay horizontal. A causal mask can still convey information about order.'][i],140));
      break;
    default:
      // A text-only YAML addition still gets an interactive reveal.
      choices(['Question','Reveal'],i=>[`<div class="sentence">${escape(i?e.answer||e.change:e.question||'What problem did this idea solve?')}</div>`,i?'Compare the idea with the label below.':'Make a prediction, then reveal the answer.']);
  }
  host.innerHTML=`<div class="apparatus"><div class="controls">${controls}</div><div class="display"></div><p aria-live="polite"></p></div>`;
  function update(value) {
    const [visual,caption]=render(value);
    host.querySelector('.display').innerHTML=visual;
    host.querySelector('p').textContent=caption;
    const output=host.querySelector('output');
    if(output)output.value=value;
    for(const b of host.querySelectorAll('[data-index]')) b.setAttribute('aria-pressed',String(Number(b.dataset.index)===value));
  }
  host.oninput=event=>{if(event.target.type==='range')update(Number(event.target.value));};
  host.onclick=event=>{if(event.target.dataset.index!==undefined)update(Number(event.target.dataset.index));};
  update(initial);
};
