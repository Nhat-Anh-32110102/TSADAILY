(()=>{
const PARTS={toan:{name:'Tư duy Toán học',q:40,min:60},doc:{name:'Tư duy Đọc hiểu',q:20,min:30},khoa:{name:'Tư duy Khoa học',q:40,min:60}};
const BREAK=600, app=document.getElementById('app'), modal=document.getElementById('modal');
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let S=store.get('tsad_session',null), sel=null, timer=null;
const exam=id=>TSA.exams.find(e=>e.id===id), save=()=>store.set('tsad_session',S);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const L='ABCDEFGH';
function fit(root){
  root.querySelectorAll('.opts:not(.col)').forEach(g=>{cols(g);watch?.observe(g)});
  root.querySelectorAll('mjx-container').forEach(m=>{m.classList.remove('wide');const s=m.querySelector('svg'),box=m.parentElement?.closest('div,p,td,li,button');
    if(s&&box&&box.clientWidth&&s.getBoundingClientRect().width>box.clientWidth+1)m.classList.add('wide')});
}
/* Đáp án trắc nghiệm: đủ chỗ thì cả 4 trên một dòng, không thì 2 cột (A B / C D), dài quá mới xếp dọc */
function cols(g){
  const o=[...g.children];g.style.gridTemplateColumns='';if(!g.clientWidth||g.closest('.ro'))return;
  g.style.gridTemplateColumns=`repeat(${o.length},max-content)`;
  const w=Math.max(...o.map(x=>x.offsetWidth)),gap=parseFloat(getComputedStyle(g).columnGap)||0,n=[o.length,2].find(n=>w*n+gap*(n-1)<=g.clientWidth)||1;
  g.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;g.dataset.w=g.clientWidth;
}
const watch=window.ResizeObserver&&new ResizeObserver(es=>es.forEach(({target:g})=>{if(g.isConnected&&g.clientWidth&&+g.dataset.w!==g.clientWidth)requestAnimationFrame(()=>cols(g))}));
document.fonts?.ready.then(()=>fit(app));
/* Toàn màn hình khi làm bài (iPhone không hỗ trợ nên ẩn nút) */
const fsBtn=()=>document.fullscreenEnabled?`<button id="fs" class="tbtn">${document.fullscreenElement?'✕ Thoát toàn màn hình':'⛶ Toàn màn hình'}</button>`:'';
const fsExit=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
document.addEventListener('click',ev=>{if(!ev.target.closest('#fs'))return;if(document.fullscreenElement)fsExit();else document.documentElement.requestFullscreen().catch(()=>{const b=app.querySelector('#fs');if(b){b.textContent='Không bật được toàn màn hình';b.disabled=true}})});
document.addEventListener('fullscreenchange',()=>{const b=app.querySelector('#fs');if(b)b.textContent=document.fullscreenElement?'✕ Thoát toàn màn hình':'⛶ Toàn màn hình'});
function typeset(){if(window.MathJax&&MathJax.typesetPromise){MathJax.typesetClear&&MathJax.typesetClear();MathJax.typesetPromise([app]).then(()=>fit(app)).catch(()=>{})}else setTimeout(typeset,200)}
const math=h=>h.replace(/\$\$[\s\S]+?\$\$|\$([^$]+)\$/g,(m,x)=>x==null?m:'$\\displaystyle '+x+'$');
function view(html){app.innerHTML=html;typeset()}
let endDrag=null;
const stop=()=>{clearInterval(timer);timer=null;endDrag?.()};
/* ---------- Kéo/thả: mỗi đáp án (định danh bằng số thứ tự trong q.bank) chỉ nằm trong tối đa MỘT ô ---------- */
const blanks=q=>q.box?.length??q.stem.split('[[_]]').length-1;
function uniq(q,a){const seen=new Set();return Array.from({length:blanks(q)},(_,k)=>{const v=a?.[k];if(!Number.isInteger(v)||v<0||v>=q.bank.length||seen.has(v))return null;seen.add(v);return v})}
function place(q,a,k,j){const n=uniq(q,a);if(j!=null)n.forEach((v,x)=>{if(v===j)n[x]=null});n[k]=j;return n}
const tidy=(e,ans)=>e.questions.forEach((q,i)=>{if(q.type==='drag'&&ans[i])ans[i]=uniq(q,ans[i])});
document.addEventListener('touchmove',ev=>{if(document.body.classList.contains('dragging'))ev.preventDefault()},{passive:false});
document.addEventListener('contextmenu',ev=>{if(ev.target.closest?.('.chip,.drop')&&matchMedia('(pointer:coarse)').matches)ev.preventDefault()});
/* Kéo bằng chuột hoặc cảm ứng (giữ ~0,2 giây rồi kéo; vuốt nhanh vẫn cuộn trang) */
function startDrag(down,src,main,onEnd){
  const x0=down.clientX,y0=down.clientY,touch=down.pointerType!=='mouse';let ghost=null,x=x0,y=y0,raf=0,over=null,hold=0;
  const under=()=>document.elementFromPoint(x,y);
  const slot=()=>{const d=under()?.closest('.drop');return d&&main.contains(d)&&d.dataset.q===src.dataset.q?d:null};
  const scroller=el=>{for(;el&&el!==document.body&&el!==document.documentElement;el=el.parentElement){const o=getComputedStyle(el).overflowY;if((o==='auto'||o==='scroll')&&el.scrollHeight>el.clientHeight+1)return el}return document.scrollingElement};
  const draw=()=>{const w=ghost.offsetWidth,h=ghost.offsetHeight,vw=document.documentElement.clientWidth;
    ghost.style.left=Math.max(2,Math.min(x-w/2,vw-w-2))+'px';ghost.style.top=Math.max(2,Math.min(y-h-(touch?14:-8),innerHeight-h-2))+'px';
    const t=slot();if(t!==over){over?.classList.remove('over');t?.classList.add('over');over=t}};
  // vùng nhìn thấy thật: trừ thanh tiêu đề và thanh nút cố định trên điện thoại
  const edges=()=>{const t=document.querySelector('#exam .top'),b=document.querySelector('#exam .bar');
    return [t&&getComputedStyle(t).position==='sticky'?t.getBoundingClientRect().bottom:46,b&&getComputedStyle(b).position==='fixed'?b.getBoundingClientRect().top:innerHeight-66]};
  const loop=()=>{const [top,bot]=edges(),step=y<top+24?-10:y>bot-24?10:0;if(step){const u=under(),s=scroller(u&&main.contains(u)?u:src);s&&(s.scrollTop+=step);draw()}raf=requestAnimationFrame(loop)};
  const lift=()=>{clearTimeout(hold);ghost=document.createElement('div');ghost.className='dragghost';ghost.innerHTML=src.innerHTML;document.body.append(ghost);document.body.classList.add('dragging');getSelection()?.removeAllRanges();src.classList.add('lifted');draw();raf=requestAnimationFrame(loop)};
  const move=ev=>{if(ev.pointerId!==down.pointerId)return;x=ev.clientX;y=ev.clientY;
    if(ghost)return draw();
    const far=Math.hypot(x-x0,y-y0);if(touch){if(far>9)end()}else if(far>5)lift()};
  const end=()=>{clearTimeout(hold);cancelAnimationFrame(raf);removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',cancel);
    ghost?.remove();over?.classList.remove('over');src.classList.remove('lifted');document.body.classList.remove('dragging');endDrag=null};
  const cancel=ev=>{if(ev.pointerId===down.pointerId)end()};
  const up=ev=>{if(ev.pointerId!==down.pointerId)return;x=ev.clientX;y=ev.clientY;
    if(!ghost)return end();
    const t=slot();end();
    const swallow=c=>{c.stopPropagation();c.preventDefault()};addEventListener('click',swallow,{capture:true,once:true});setTimeout(()=>removeEventListener('click',swallow,{capture:true}),50);
    onEnd(t)};
  endDrag?.();endDrag=end;
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',cancel);
  if(touch)hold=setTimeout(lift,220);
}
let mj=Promise.resolve();
const typesetIn=el=>{if(window.MathJax?.typesetPromise)mj=mj.then(()=>el.isConnected&&MathJax.typesetPromise([el]).then(()=>fit(el))).catch(()=>{})};
function confirmBox(msg,yes,fn){modal.innerHTML=`<div class="card"><p>${msg}</p><button class="pri" id="y">${yes}</button> <button id="n">Quay lại</button></div>`;modal.hidden=false;
  modal.querySelector('#n').onclick=()=>modal.hidden=true;modal.querySelector('#y').onclick=()=>{modal.hidden=true;fn()}}

/* ---------- Giao diện sáng / tối ---------- */
const themeBtn=()=>`<button class="tbtn" data-theme-toggle aria-label="Đổi giao diện sáng hoặc tối">${document.documentElement.dataset.mode==='dark'?'☀️ Sáng':'🌙 Tối'}</button>`;
document.addEventListener('click',ev=>{
  const t=ev.target.closest('[data-theme-toggle]');
  if(t){const m=document.documentElement.dataset.mode==='dark'?'light':'dark';document.documentElement.dataset.mode=m;store.set('tsad_theme',m);document.querySelectorAll('[data-theme-toggle]').forEach(b=>b.outerHTML=themeBtn());return}
  const z=document.getElementById('zoom');if(z){z.remove();return}
  const sv=ev.target.closest('.stem .crop,.tf .crop');
  if(sv){const d=document.createElement('div');d.id='zoom';const c=sv.cloneNode(true);c.style.cssText=`width:max(100%,900px);aspect-ratio:auto;max-width:none;margin:auto`;d.append(c);document.body.append(d);return}
  const img=ev.target.closest('.pimg,.fig img,.passage img');
  if(img&&!ev.target.closest('button')){const d=document.createElement('div');d.id='zoom';d.innerHTML=`<img src="${img.src}" alt="${esc(img.alt)}">`;document.body.append(d)}
});

const HIST='tsad_history',HMAX=20;
const history20=()=>store.get(HIST,[]).slice(0,HMAX);
function goto(h){if(location.hash===h)nav();else location.hash=h}
function goHome(){
  const inExam=S&&(app.querySelector('#exam:not(.ro)')||app.querySelector('#br'));
  const go=()=>{if(S?.part&&app.querySelector('#exam:not(.ro)')){lap();save()}modal.hidden=true;goto('#/')};
  inExam?confirmBox('Về trang chủ? Câu trả lời đã được lưu, bạn có thể bấm “Tiếp tục bài đang làm” để làm tiếp. Đồng hồ vẫn tiếp tục chạy.','Về trang chủ',go):go();
}
document.addEventListener('click',ev=>{if(ev.target.closest('.brand,[data-home]'))goHome()});
document.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.classList?.contains('brand')){ev.preventDefault();goHome()}});
function nav(){
  const h=location.hash;
  if(h.startsWith('#/k/')){const [k,p,n]=h.slice(4).split('/').map(decodeURIComponent);return browse(k,p,n)}
  if(h.startsWith('#/de')){const p=h.split('/')[2];return browse('tsa',PARTS[p]?p:p==='full'?'full':undefined)}
  if(h==='#/thi')return route();
  home();
}

/* ---------- Cấu trúc: Kì thi → Phần thi → Nguồn đề → Bài thi ---------- */
const SRC=['AECK','BEDU','BMC','danhgiatuduyonline','ĐỀ CÁC NĂM TRƯỚC','HIGHSCORE','HOCMAI','IZ','LAB','MITA','PIMAX','SKYEDU','TDM','TENSA','TSAP','TUYENSINH247','VTCG'];
const node=(id,name,sources)=>({id,name,sources});
const thpt=['ĐỀ CHÍNH THỨC CÁC NĂM','ĐỀ KSCL SỞ GD'], truong=['ĐỀ TRƯỜNG, SỞ'];
const mon=src=>[['toan','TOÁN'],['ly','VẬT LÝ'],['hoa','HOÁ HỌC'],['sinh','SINH HỌC']].map(([i,n])=>node(i,n,src));
const TREE=[
  {id:'chuyende',name:'ÔN TẬP CHUYÊN ĐỀ',parts:[
    node('toan','TOÁN',['THẦY ĐỖ VĂN ĐỨC','THẦY NGUYỄN ĐĂNG ÁI','CÔ NGỌC HUYỀN LB','LAB','AECK','HOCMAI']),
    node('ly','VẬT LÝ',['THẦY VŨ NGỌC ANH','THẦY NGUYỄN THÀNH NAM']),
    node('hoa','HOÁ HỌC',['THẦY PHẠM VĂN TRỌNG']),node('sinh','SINH HỌC',[])]},
  {id:'kiemtra',name:'THI GIỮA KỲ, CUỐI KỲ',parts:mon(truong)},
  {id:'thpt',name:'THPT QUỐC GIA',parts:mon(thpt)},
  {id:'tsa',name:'ĐÁNH GIÁ TƯ DUY (TSA)',parts:[node('toan','TƯ DUY TOÁN HỌC',SRC),node('doc','TƯ DUY ĐỌC HIỂU',SRC),node('khoa','TƯ DUY KHOA HỌC',SRC),node('full','ĐỀ ĐẦY ĐỦ 3 PHẦN',SRC)]},
  {id:'hsa',name:'ĐÁNH GIÁ NĂNG LỰC (HSA)',parts:[node('dl','TƯ DUY ĐỊNH LƯỢNG'),node('dt','TƯ DUY ĐỊNH TÍNH'),node('kh','KHOA HỌC'),node('ta','TIẾNG ANH'),node('full','ĐỀ ĐẦY ĐỦ 3 PHẦN (ĐỊNH LƯỢNG, ĐỊNH TÍNH VÀ TỰ CHỌN)')]},
  {id:'vact',name:'ĐÁNH GIÁ NĂNG LỰC (VACT)',parts:[node('tv','TIẾNG VIỆT'),node('ta','TIẾNG ANH'),node('th','TOÁN HỌC'),node('kh','KHOA HỌC'),node('full','ĐỀ ĐẦY ĐỦ 4 PHẦN')]}
];
/* vị trí của một đề: đề có thể ghi sẵn ky / src2, nếu không thì suy ra từ tên đề */
const srcOf=e=>e.nguon||(/PMX|PIMAX/.test(e.title)?'PIMAX':/MITA/.test(e.title)?'MITA':'LAB');
const examsAt=(k,p,n)=>TSA.exams.filter(e=>(e.ky||'tsa')===k&&(p==null||e.part===p)&&(n==null||srcOf(e)===n));
const href=(...a)=>'#/k/'+a.map(encodeURIComponent).join('/');

/* ---------- Trang chủ ---------- */
const of=p=>TSA.exams.filter(e=>e.part===p);
const PRESETS=[]; /* đề đủ 3 phần soạn sẵn: chỉ thêm khi giáo viên yêu cầu, dạng ['toan1','doc1','khoa10'] */
const presets=()=>PRESETS;
const pick=p=>`<select id="f_${p}" aria-label="Chọn đề ${PARTS[p].name}">${of(p).map(e=>`<option value="${e.id}">${esc(e.title)}</option>`).join('')}</select>`;
function startExam(queue){
  const go=()=>{S={queue,idx:0,stage:'info',results:[]};save();goto('#/thi')};
  S?confirmBox('Bài đang làm dở sẽ bị hủy.','Bắt đầu bài mới',go):go();
}
const header=()=>`<div class="hdr"><div class="brand" role="link" tabindex="0" title="Về trang chủ">TSADAILY</div><div>${themeBtn()}</div></div>`;
function home(){
  stop();modal.hidden=true;
  const hist=history20();
  view(`<div class="wrap pick">${header()}<h1>Phòng luyện đề TSADAILY</h1>
  ${S?`<h2>Bài đang làm dở</h2><div class="card"><button class="pri" data-a="resume">Tiếp tục bài đang làm</button> <button data-a="drop">Hủy bài này</button></div>`:''}
  <h2>Chọn kì thi</h2><div class="tree">${TREE.map(k=>{const c=examsAt(k.id).length;return `<a class="node k-${k.id}" href="${href(k.id)}"><b>${k.name}</b><span>${c?c+' đề':'Chưa có đề'}</span></a>`}).join('')}</div>
  ${hist.length?`<h2>Lịch sử làm bài trên máy này (20 lần gần nhất)</h2><div class="card">${hist.map((h,i)=>`<div class="row"><span>${new Date(h.t).toLocaleString('vi-VN')} · ${h.results.map(r=>esc(exam(r.exam)?.title||r.exam)).join(', ')}</span><button data-hist="${i}">Xem lại</button></div>`).join('')}</div>`:''}<p class="mute ver">Bản cập nhật 29/12/2026</p></div>`);
  app.querySelector('[data-a=resume]')?.addEventListener('click',()=>goto('#/thi'));
  app.querySelector('[data-a=drop]')?.addEventListener('click',()=>confirmBox('Hủy bài đang làm? Câu trả lời sẽ mất.','Hủy bài',()=>{S=null;save();home()}));
  app.querySelectorAll('[data-hist]').forEach(b=>b.onclick=()=>result(hist[b.dataset.hist]));
  app.scrollTop=0;
}

/* ---------- Chọn đề ---------- */
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
let filt={q:'',todo:false,at:''};
function browse(kid,pid,src){
  const k=TREE.find(x=>x.id===kid);if(!k)return home();
  const p=k.parts.find(x=>x.id===pid);if(pid&&!p)return home();
  if(src&&!p?.sources?.includes(src))return home();
  stop();modal.hidden=true;
  if(filt.at!==location.hash)filt={q:'',todo:false,at:location.hash};
  const full=kid==='tsa'&&pid==='full';
  const crumbs=[`<a href="#/">Trang chủ</a>`,p?`<a href="${href(kid)}">${k.name}</a>`:`<b>${k.name}</b>`,p&&(src?`<a href="${href(kid,pid)}">${p.name}</a>`:`<b>${p.name}</b>`),src&&`<b>${esc(src)}</b>`].filter(Boolean).join(' <span aria-hidden="true">›</span> ');
  const nodes=list=>`<div class="tree">${list.map(([to,name,c])=>`<a class="node${c?'':' empty'}" href="${to}"><b>${name}</b><span>${typeof c==='string'?c:c?c+' đề':'Chưa có đề'}</span></a>`).join('')}</div>`;
  const leaf=p&&(src||!p.sources?.length);
  view(`<div class="wrap pick k-${kid}">${header()}<button class="backhome" data-home><span aria-hidden="true">←</span> Quay lại trang chủ</button>
  <nav class="crumbs" aria-label="Vị trí">${crumbs}</nav><h1>${esc(src||p?.name||k.name)}</h1><div id="body"></div></div>`);
  const body=app.querySelector('#body');
  if(!p)body.innerHTML=nodes(k.parts.map(x=>[href(kid,x.id),x.name,x.id==='full'?(kid==='tsa'?presets().length||'Tự ghép từ đề lẻ':0):examsAt(kid,x.id).length]));
  else if(!leaf){
    const canMix=full&&Object.keys(PARTS).every(x=>of(x).length);
    body.innerHTML=(canMix?`<div class="ph"><h2>Tự ghép đề từ các đề lẻ</h2></div><div class="card" id="custom">${Object.keys(PARTS).map(x=>`<p>${pick(x)}</p>`).join('')}<button class="pri" id="mk">Làm đề đã ghép →</button><div class="mute">100 câu · 150 phút · nghỉ tối đa 10 phút giữa các phần</div></div><div class="ph"><h2>Nguồn đề</h2></div>`:'')
      +nodes(p.sources.map(n=>[href(kid,pid,n),esc(n),full?0:examsAt(kid,pid,n).length]));
    app.querySelector('#mk')?.addEventListener('click',()=>{startExam(Object.keys(PARTS).map(x=>app.querySelector('#f_'+x).value))});
  } else {
    const all=full?[]:examsAt(kid,pid,src||null);
    if(!all.length){body.innerHTML=`<p class="mute">${p.sources&&!p.sources.length?'Chưa có nguồn đề.':'Chưa có đề. Đề mới sẽ xuất hiện ở đây khi được cập nhật.'}</p>`}
    else{
      const done=new Set(history20().flatMap(h=>h.results.map(r=>r.exam)));
      body.innerHTML=`<div class="chips"><button id="todo" class="${filt.todo?'on':''}" aria-pressed="${filt.todo}">Chỉ đề chưa làm</button></div><input class="txt" id="find" type="search" placeholder="Tìm theo tên đề…" aria-label="Tìm đề" value="${esc(filt.q)}"><div id="list"></div>`;
      const list=()=>{
        const es=all.filter(e=>fold(e.title).includes(fold(filt.q))&&!(filt.todo&&done.has(e.id))).sort((a,b)=>a.title.localeCompare(b.title,'vi',{numeric:true}));
        app.querySelector('#list').innerHTML=es.length?`<div class="ph"><h2>Bài thi</h2><span class="mute">${es.length} đề</span></div><div class="cards">${es.map(e=>{const code=e.title.match(/PMX-(\S+)/)?.[1],big=code||(e.title.match(/(\d+)\s*$/)?.[1]||'').padStart(2,'0');
          return `<article class="ex"><div class="cover"><small>${esc(srcOf(e))}</small><b class="${big.length>3?'long':''}">${esc(big)}</b></div><div class="info2"><h3>${esc(e.title)}</h3><div class="mute">${PARTS[e.part].name} · ${PARTS[e.part].q} câu · ${PARTS[e.part].min} phút · ${done.has(e.id)?'<span class="good">đã làm</span>':'chưa làm'}</div><button data-ex="${e.id}">Làm đề này →</button></div></article>`}).join('')}</div>`:'<p class="mute">Không có đề phù hợp.</p>';
        app.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{startExam([b.dataset.ex])});
      };
      list();
      app.querySelector('#todo').onclick=ev=>{filt.todo=!filt.todo;ev.target.classList.toggle('on',filt.todo);ev.target.setAttribute('aria-pressed',filt.todo);list()};
      app.querySelector('#find').oninput=ev=>{filt.q=ev.target.value;list()};
    }
  }
  app.scrollTop=0;scrollTo(0,0);
}
function need(ids,fn){
  const e=ids.map(exam).find(x=>x&&(x.src||x.loader)&&!x.questions);if(!e)return fn();
  stop();view('<div class="wrap"><div class="card">Đang tải đề, vui lòng chờ…</div></div>');
  const fail=()=>{view('<div class="wrap"><div class="card"><p>Không tải được đề. Kiểm tra mạng rồi thử lại.</p><button id="again">Thử lại</button></div></div>');app.querySelector('#again').onclick=()=>need(ids,fn)};
  if(e.loader)return void e.loader().then(()=>need(ids,fn),fail);
  const t=document.createElement('script');t.src=e.src;t.onload=()=>e.questions?need(ids,fn):t.onerror();
  t.onerror=()=>{t.remove();fail()};
  document.head.append(t);
}
function route(){if(!S||!S.queue.every(exam)){S=null;save();return goto('#/')}need(S.queue,()=>({info,run,rest}[S.stage])())}
let layout=store.get('tsad_layout',null);
let wideMenu=false;
const stacked=()=>(layout??(innerWidth<(wideMenu?1500:1200)?'stack':'split'))==='stack';

/* ---------- Thông tin bài thi & nghỉ ---------- */
function info(){
  stop();const e=exam(S.queue[S.idx]),p=PARTS[e.part];
  view(`<div class="wrap" style="max-width:520px"><div class="card"><div class="hdr"><div class="brand" role="link" tabindex="0" title="Về trang chủ">TSADAILY</div>${themeBtn()}</div><h1>Thông tin bài thi</h1><table class="info">
  <tr><td>Phần thi</td><td>${p.name}</td></tr><tr><td>Đề</td><td>${e.title}</td></tr><tr><td>Số câu</td><td>${e.questions.length}</td></tr><tr><td>Thời gian</td><td>${p.min} phút</td></tr></table>
  <p class="mute">Đồng hồ chạy ngay khi bạn vào thi và không dừng khi đóng trang. Dùng Ctrl và dấu - hoặc + để thu nhỏ, phóng to màn hình.</p>
  <button class="pri" id="go">Vào thi</button> <button id="back">Về trang chủ</button></div></div>`);
  app.querySelector('#go').onclick=begin;app.querySelector('#back').onclick=()=>goto('#/');
}
function begin(){const e=exam(S.queue[S.idx]),now=Date.now();S.stage='run';S.part={start:now,end:now+PARTS[e.part].min*60000,ans:{},flag:{},time:{},cur:0};save();run()}
function rest(){
  stop();const next=S.queue.slice(S.idx);
  view(`<div class="wrap" style="max-width:520px"><div class="card"><div class="hdr"><div class="brand" role="link" tabindex="0" title="Về trang chủ">TSADAILY</div>${themeBtn()}</div><h1>Nghỉ giữa giờ</h1><p>Phần thi tiếp theo tự bắt đầu sau <span class="clock" id="br"></span></p>
  <h2>Danh sách bài thi tiếp theo</h2>${next.map((id,i)=>`<div class="row"><span>${PARTS[exam(id).part].name}<br><span class="mute">${exam(id).title}</span></span><button ${i?'disabled':'class="pri" id="go"'}>Tiếp tục</button></div>`).join('')}</div></div>`);
  app.querySelector('#go').onclick=()=>{stop();begin()};
  const tick=()=>{const left=(S.breakEnd-Date.now())/1000;if(left<=0){stop();return begin()}app.querySelector('#br').textContent=fmt(left)};
  timer=setInterval(tick,500);tick();
}

/* ---------- Làm bài ---------- */
const narrow=()=>matchMedia('(max-width:960px)').matches;
let mtab='q',lastQ='';
function mobile(q,i,keep){
  const ex=app.querySelector('#exam'),key=(S?.queue[S.idx]||'')+i;
  app.querySelectorAll('[data-seg]').forEach(b=>{b.classList.toggle('on',b.dataset.seg===mtab);b.onclick=()=>{mtab=b.dataset.seg;ex.dataset.tab=mtab;app.querySelectorAll('[data-seg]').forEach(x=>x.classList.toggle('on',x===b))}});
  const sh=app.querySelector('#sheet');if(sh)sh.onclick=()=>ex.classList.add('open');
  app.querySelector('#sheetbg').onclick=()=>ex.classList.remove('open');
  if(narrow()){if(key!==lastQ){if(q.group)app.querySelector('#q'+i)?.scrollIntoView({block:'start'}),scrollBy(0,-120);else scrollTo(0,0)}}
  else if(q.group){app.querySelector('[data-g]').scrollTop=keep;app.querySelector('#q'+i)?.scrollIntoView({block:'nearest'})}
  lastQ=key;
}
const answered=a=>a!=null&&(Array.isArray(a)?a.some(x=>x!=null&&x!==''):true);
let since=0;
function lap(){const n=Date.now(),P=S.part;P.time[P.cur]=(P.time[P.cur]||0)+(n-since)/1000;since=n}
function crop(q,r,label,marks){
  const [x,y,w,h]=r,[W,H]=q.ar;
  return `<svg class="crop" viewBox="${x} ${y} ${w} ${h}" style="width:min(100%,max(${(w/W*100).toFixed(2)}cqw,${Math.round(w*.7)}px));aspect-ratio:${w}/${h}" role="img" aria-label="${label}"><image href="${q.img}" width="${W}" height="${H}"/>${marks||''}</svg>`;
}
/* Số thứ tự đánh trên ảnh tại vị trí ô trống, để không có ô nhập nào đè lên chữ */
const badges=q=>q.type==='fill'||q.type==='drag'?q.box.map((b,k)=>{const x=(b[0]+b[2]/2)*q.ar[0],y=q.type==='fill'?(b[1]+b[3])*q.ar[1]-13:(b[1]+b[3]/2)*q.ar[1];return `<g class="badge"><circle cx="${x}" cy="${y}" r="11"/><text x="${x}" y="${y}">${k+1}</text></g>`}).join(''):'';
function imgq(q,i,a){
  const c=q.cut||{stem:[[0,0,q.ar[0],q.ar[1]]]};
  const stem=`<div class="stem">${c.stem.map(r=>crop(q,r,'Câu '+(i+1),badges(q))).join('')}</div>`;
  let w='';
  if(q.type==='single'||q.type==='multi'){const on=j=>q.type==='single'?a===j:a?.includes(j);
    w=(c.opts?'':'<i class="mute">A, B, C, D là các phương án trong ảnh theo thứ tự từ trên xuống.</i>')+(q.type==='multi'?'<i class="mute">Có thể chọn nhiều đáp án.</i>':'')+`<div class="opts col ${q.type}">${q.box.map((_,j)=>`<button class="opt ${on(j)?'on':''}" data-q="${i}" data-o="${j}" aria-pressed="${!!on(j)}" aria-label="Phương án ${L[j]}"><span class="mark"></span><span class="ot"><b>${L[j]}.</b>${c.opts?crop(q,c.opts[j],'Nội dung phương án '+L[j],(b=>`<rect x="${b[0]*q.ar[0]-3}" y="${b[1]*q.ar[1]-3}" width="${b[2]*q.ar[0]+6}" height="${b[3]*q.ar[1]+6}" fill="#fff"/>`)(q.box[j])):''}</span></button>`).join('')}</div>`}
  if(q.type==='tf')w=`<table class="tf"><tr><th>Mệnh đề</th><th>Đúng</th><th>Sai</th></tr>${q.box.map((_,k)=>`<tr><td>${c.rows?crop(q,c.rows[k],'Mệnh đề '+L[k].toLowerCase()):'<b>'+L[k].toLowerCase()+'.</b>'}</td>${[true,false].map(v=>`<td><button data-q="${i}" data-k="${k}" data-v="${v}" aria-label="${L[k]} ${v?'Đúng':'Sai'}" aria-pressed="${a?.[k]===v}"><span class="mark ${a?.[k]===v?'on':''}"></span></button></td>`).join('')}</tr>`).join('')}</table>`;
  if(q.type==='fill')w=`<div class="ans">${q.box.map((_,k)=>`<label><b>(${k+1})</b> <input class="blank" data-q="${i}" data-k="${k}" value="${esc(a?.[k])}" aria-label="Ô trả lời ${k+1}" autocomplete="off"></label>`).join('')}</div>`;
  if(q.type==='drag')w=`<div class="bank">${q.bank.map((b,j)=>`<button class="chip" data-q="${i}" data-j="${j}">${b}</button>`).join('')}</div><i class="mute">Kéo ô thích hợp thả vào chỗ trống, hoặc bấm chọn ô rồi bấm vào chỗ trống. Bấm vào chỗ đã điền để xóa.</i><div class="ans">${q.box.map((_,k)=>{const v=a?.[k];return `<div><b>(${k+1})</b> <span class="drop ${v!=null?'filled':''}" tabindex="0" role="button" data-q="${i}" data-k="${k}" >${v!=null?q.bank[v]:''}</span></div>`}).join('')}</div>`;
  return `<div class="iq">${stem}<i class="mute zoomhint">Chạm vào ảnh để phóng to. Xoay ngang điện thoại để chữ to hơn.</i>${w}</div>`;
}
const passage=(e,g)=>e.passages[g].startsWith('data:')?`<img class="pimg" src="${e.passages[g]}" alt="Ngữ liệu">`:math(e.passages[g]);
function qhtml(e,i,a,flag){
  const q=e.questions[i];a=a??null;
  if(q.img)return `<div class="q" id="q${i}"><div class="num">${i+1}</div><div class="body">${imgq(q,i,a)}</div><button class="flagbtn ${flag?'on':''}" data-flag="${i}" title="Đánh dấu câu chưa chắc chắn" aria-pressed="${!!flag}">⚑</button></div>`;let stem=q.stem,extra='';
  if(q.type==='fill'){let k=0;stem=stem.replace(/\[\[_\]\]/g,()=>`<input class="blank" data-q="${i}" data-k="${k}" value="${esc(a?.[k])}" aria-label="Ô trả lời ${++k}" autocomplete="off">`)}
  if(q.type==='drag'){let k=0;const u=uniq(q,a);stem=stem.replace(/\[\[_\]\]/g,()=>{const v=u[k];return `<span class="drop ${v!=null?'filled':''}" tabindex="0" role="button" aria-label="Ô trống ${k+1}" data-q="${i}" data-k="${k++}">${v!=null?math(q.bank[v]):''}</span>`});
    stem=`<div class="bank">${q.bank.map((b,j)=>{const at=u.indexOf(j);return `<button class="chip ${at<0?'':'used'}" data-q="${i}" data-j="${j}" ${at<0?'':`title="Đang ở ô ${at+1}"`}>${math(b)}</button>`}).join('')}</div><i class="mute">Kéo đáp án vào chỗ trống, hoặc bấm chọn đáp án rồi bấm vào chỗ trống. Mỗi đáp án chỉ dùng cho một ô. Kéo ra ngoài hoặc bấm vào ô đã điền để gỡ.</i><br>`+math(stem)}
  else stem=math(stem);
  if(q.type==='single'||q.type==='multi'){const on=j=>q.type==='single'?a===j:a?.includes(j);
    extra=(q.type==='multi'?'<i class="mute">Có thể chọn nhiều đáp án.</i>':'')+`<div class="opts ${q.type}">${q.opts.map((o,j)=>`<button class="opt ${on(j)?'on':''}" data-q="${i}" data-o="${j}" aria-pressed="${!!on(j)}"><span class="mark"></span><span><b>${L[j]}.</b> ${math(o)}</span></button>`).join('')}</div>`}
  if(q.type==='tf')extra=`<table class="tf"><tr><th>Mệnh đề</th><th>Đúng</th><th>Sai</th></tr>${q.stm.map((s,k)=>`<tr><td><b>${L[k].toLowerCase()}.</b> ${math(s)}</td>${[true,false].map(v=>`<td><button data-q="${i}" data-k="${k}" data-v="${v}" aria-label="${L[k]} ${v?'Đúng':'Sai'}" aria-pressed="${a?.[k]===v}"><span class="mark ${a?.[k]===v?'on':''}"></span></button></td>`).join('')}</tr>`).join('')}</table>`;
  return `<div class="q" id="q${i}"><div class="num">${i+1}</div><div class="body">${stem}${extra}</div><button class="flagbtn ${flag?'on':''}" data-flag="${i}" title="Đánh dấu câu chưa chắc chắn" aria-pressed="${!!flag}">⚑</button></div>`;
}
function run(){
  stop();const e=exam(S.queue[S.idx]),P=S.part,p=PARTS[e.part],n=e.questions.length;
  tidy(e,P.ans);save();
  if(Date.now()>=P.end)return finish();
  const i=P.cur,q=e.questions[i],hide=e.part!=='toan';since=Date.now();sel=null;wideMenu=!hide;
  const old=app.querySelector('[data-g]'),keep=old&&old.dataset.g===e.id+q.group?old.scrollTop:0;
  const one=j=>qhtml(e,j,P.ans[j],P.flag[j]);
  const main=q.group?`<div class="split"><div class="passage" data-g="${e.id+q.group}">${passage(e,q.group)}</div><div>${e.questions.map((x,j)=>x.group===q.group?one(j):'').join('')}</div></div>`:one(i);
  view(`<div id="exam" data-tab="${mtab}" class="${stacked()?'stack':''} ${hide?'drawer':''}"><div class="top"><span class="brand" role="link" tabindex="0" title="Về trang chủ">TSADAILY</span><b>${e.title}: ${p.name}</b><span class="tools">${q.group?'<button id="layout" class="tbtn">Đổi bố cục</button>':''}${fsBtn()}${themeBtn()}</span></div><div class="main">${q.group?`<div class="seg"><button data-seg="p">Ngữ liệu</button><button data-seg="q">Câu hỏi</button></div>`:''}${main}</div><div id="sheetbg"></div>
  <aside class="side">${hide?'<button class="close" data-close>✕ Đóng menu</button>':''}
  <div class="row"><span>Thời gian còn lại</span><span class="clock" id="left"></span><button class="pri" id="submit">Nộp bài</button></div>
  <div class="row"><span>Chỉ thị màu sắc:</span><span class="dot" id="c0" title="Chưa làm"></span><span class="dot done" id="c1" title="Đã làm"></span><span class="dot flag" id="c2" title="Đánh dấu"></span></div>
  <div class="grid">${e.questions.map((_,j)=>`<button class="dot" data-go="${j}">${j+1}</button>`).join('')}</div>
  <div class="row"><span>Bạn đã hoàn thành</span><b id="cnt"></b></div><div class="prog"><i id="pg"></i></div></aside>
  <div class="bar"><button id="prev" ${i?'':'disabled'} aria-label="Câu trước">‹</button><button class="next" id="nx" ${i<n-1?'':'disabled'}>Câu tiếp ›</button><span>Thời gian làm câu hiện tại</span><b class="clock" id="qt"></b><div class="mob mobtop"><span>Còn lại <b class="clock" id="left2"></b></span><button class="pri" id="submit2">Nộp bài</button></div><button class="mob" id="sheet">Câu ${i+1}/${n}</button>${hide?`<div class="dbar"><span>Thời gian còn lại <b class="clock" id="left3"></b></span><button class="pri" id="menu">Hiện Menu/Nộp bài</button></div>`:''}</div></div>`);
  mobile(q,i,keep);drawer();
  const go=j=>{lap();P.cur=j;mtab='q';save();run()};
  app.querySelector('#prev').onclick=()=>go(i-1);app.querySelector('#nx').onclick=()=>go(i+1);
  app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));
  app.querySelector('#submit').onclick=()=>{const c=n-e.questions.filter((_,j)=>answered(P.ans[j])).length;confirmBox((c?`Còn ${c} câu chưa làm. `:'')+'Bạn chắc chắn muốn nộp bài phần này?','Nộp bài',finish)};
  app.querySelector('#submit2')?.addEventListener('click',()=>app.querySelector('#submit').click());
  wire(e);refresh(e);
  app.querySelector('#layout')?.addEventListener('click',()=>{layout=stacked()?'split':'stack';store.set('tsad_layout',layout);lap();save();run()});
  const tick=()=>{const left=(P.end-Date.now())/1000;if(left<=0){modal.hidden=true;return finish()}app.querySelectorAll('#left,#left2,#left3').forEach(el=>{el.textContent=fmt(left);el.classList.toggle('low',left<300)});app.querySelector('#qt').textContent=fmt((P.time[P.cur]||0)+(Date.now()-since)/1000)};
  timer=setInterval(tick,500);tick();
}
function drawer(){
  const ex=app.querySelector('#exam'),m=app.querySelector('#menu');if(!m)return;
  const set=o=>{ex.classList.toggle('open',o);m.setAttribute('aria-expanded',o)};
  m.onclick=()=>set(true);app.querySelector('[data-close]').onclick=()=>set(false);app.querySelector('#sheetbg').onclick=()=>set(false);
}
addEventListener('keydown',ev=>{if(ev.key==='Escape')app.querySelector('#exam.drawer')?.classList.remove('open')});
function refresh(e){
  const P=S.part;let done=0,fl=0;
  app.querySelectorAll('[data-go]').forEach((b,j)=>{const d=answered(P.ans[j]);done+=d;fl+=!!P.flag[j];b.className='dot'+(d?' done':'')+(P.flag[j]?' flag':'')+(j===P.cur?' cur':'')});
  const n=e.questions.length,set=(i,v)=>app.querySelector(i).textContent=v;
  set('#c0',n-done);set('#c1',done);set('#c2',fl);set('#cnt',done+'/'+n+' câu');app.querySelector('#pg').style.width=done/n*100+'%';
}
function wire(e){
  const main=app.querySelector('.main'),P=S.part;
  const done=()=>{save();refresh(e)};
  const redraw=i=>{main.querySelector('#q'+i).outerHTML=qhtml(e,i,P.ans[i],P.flag[i]);done();typesetIn(main.querySelector('#q'+i))};
  const put=(i,k,j)=>{P.ans[i]=place(e.questions[i],P.ans[i],k,j);sel=null;redraw(i)};
  main.onclick=ev=>{const t=ev.target.closest('[data-q],[data-flag]');if(!t)return;
    if(t.dataset.flag!=null){const i=+t.dataset.flag;P.flag[i]=!P.flag[i];return redraw(i)}
    const i=+t.dataset.q,q=e.questions[i];
    if(t.dataset.o!=null){const j=+t.dataset.o;if(q.type==='single')P.ans[i]=j;else{const s=new Set(P.ans[i]||[]);s.has(j)?s.delete(j):s.add(j);P.ans[i]=[...s].sort()}return redraw(i)}
    if(t.dataset.v!=null){const a=(P.ans[i]||q.stm.map(()=>null)).slice();a[+t.dataset.k]=t.dataset.v==='true';P.ans[i]=a;return redraw(i)}
    if(t.classList.contains('chip')){const j=+t.dataset.j,again=sel&&sel.i===i&&sel.j===j;main.querySelectorAll('.chip.sel').forEach(c=>c.classList.remove('sel'));sel=again?null:{i,j};if(!again)t.classList.add('sel')}
    if(t.classList.contains('drop')){if(sel&&sel.i===i)put(i,+t.dataset.k,sel.j);else if(t.classList.contains('filled'))put(i,+t.dataset.k,null)}
  };
  main.onkeydown=ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.classList.contains('drop')){ev.preventDefault();ev.target.click()}};
  main.oninput=ev=>{const t=ev.target;if(!t.classList.contains('blank'))return;const i=+t.dataset.q,a=(P.ans[i]||[]).slice();a[+t.dataset.k]=t.value;P.ans[i]=a;done()};
  main.onpointerdown=ev=>{if(ev.button>0||!ev.isPrimary)return;const src=ev.target.closest('.chip,.drop.filled');if(!src||src.disabled)return;
    const i=+src.dataset.q,q=e.questions[i];if(q.type!=='drag')return;
    const from=src.classList.contains('drop')?+src.dataset.k:null,j=from==null?+src.dataset.j:uniq(q,P.ans[i])[from];
    startDrag(ev,src,main,t=>{if(S?.part!==P)return;if(t)put(i,+t.dataset.k,j);else if(from!=null)put(i,from,null)})};
}
function finish(){
  stop();modal.hidden=true;const P=S.part;lap();
  S.results.push({exam:S.queue[S.idx],ans:P.ans,flag:P.flag,time:P.time,used:(Math.min(Date.now(),P.end)-P.start)/1000});
  S.idx++;delete S.part;
  if(S.idx<S.queue.length){S.stage='rest';S.breakEnd=Date.now()+BREAK*1000;save();return rest()}
  fsExit();const rec={t:Date.now(),results:S.results};S=null;save();store.set(HIST,[rec,...history20()].slice(0,HMAX));result(rec);
}

/* ---------- Chấm điểm ---------- */
const tone=s=>String(s??'').normalize('NFD').split(/\s+/).map(w=>w.replace(/[\u0300\u0301\u0303\u0309\u0323]/g,'')+(w.match(/[\u0300\u0301\u0303\u0309\u0323]/g)||[]).join('')).join(' ').trim().replace(/[.;:!]+$/,'');
const norm=s=>tone(s).replace(/\s|\$/g,'').replace(/−/g,'-').replace(/,/g,'.').toLowerCase();
const num=s=>{const m=s.match(/^(-?\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?$/);return m?m[1]/(m[2]||1):NaN};
const same=(u,k)=>String(k).split('|').some(x=>{const a=norm(u),b=norm(x);return a!==''&&(a===b||Math.abs(num(a)-num(b))<1e-9)});
function grade(q,a,k){
  if(k==null||k==='')return null;
  if(q.type==='single')return a!=null&&L[a]===String(k).toUpperCase();
  if(q.type==='multi')return (a||[]).map(j=>L[j]).sort().join('')===[...String(k).toUpperCase()].filter(c=>L.includes(c)).sort().join('');
  if(q.type==='tf')return q.stm.every((_,i)=>a?.[i]===([...k].filter(c=>/[ĐS]/i.test(c))[i]?.toUpperCase()==='Đ'));
  const ks=Array.isArray(k)?k:[k];
  if(q.type==='drag')return ks.every((x,i)=>a?.[i]!=null&&q.bank[a[i]]===q.bank[x-1]);
  return ks.every((x,i)=>same(a?.[i],x));
}
function show(q,v){
  if(!answered(v))return '<span class="mute">Chưa trả lời</span>';
  if(q.type==='single')return L[v];if(q.type==='multi')return v.map(j=>L[j]).join(', ');
  if(q.type==='tf')return q.stm.map((_,i)=>L[i].toLowerCase()+': '+(v[i]==null?'–':v[i]?'Đúng':'Sai')).join(' · ');
  if(q.type==='drag')return v.map(j=>j==null?'–':math(q.bank[j])).join(' ; ');
  return v.map(x=>esc(x||'–')).join(' ; ');
}
function showKey(q,k){
  if(q.type==='single'||q.type==='multi')return [...String(k).toUpperCase()].filter(c=>L.includes(c)).join(', ');
  if(q.type==='tf')return [...k].filter(c=>/[ĐS]/i.test(c)).map((c,i)=>L[i].toLowerCase()+': '+(c.toUpperCase()==='Đ'?'Đúng':'Sai')).join(' · ');
  const ks=Array.isArray(k)?k:[k];
  return q.type==='drag'?ks.map(x=>math(q.bank[x-1])).join(' ; '):ks.map(x=>esc(String(x).split('|')[0])).join(' ; ');
}
function marks(r){
  const e=exam(r.exam),keys=TSA.keys[r.exam]||{};
  return {e,keys,g:e.questions.map((q,i)=>grade(q,r.ans[i],keys[i+1]))};
}
function result(rec){need(rec.results.map(r=>r.exam),()=>score(rec))}
function score(rec){
  stop();modal.hidden=true;
  const all=rec.results.map(marks), ok=p=>all.filter(x=>x.e.part===p).reduce((s,x)=>s+x.g.filter(v=>v===true).length,0);
  const total=Object.keys(PARTS).reduce((s,p)=>s+ok(p),0), skip=all.reduce((s,x)=>s+x.g.filter(v=>v==null).length,0);
  view(`<div class="wrap" style="max-width:760px"><div class="hdr"><div class="brand" role="link" tabindex="0" title="Về trang chủ">TSADAILY</div>${themeBtn()}</div><h1 class="title">Bài luyện thi TSA · ${new Date(rec.t).toLocaleDateString('vi-VN')}</h1>
  <p class="mute">${all.map(x=>x.e.title).join(', ')}</p>
  <div class="score"><div class="big"><span>Điểm TSA</span><b>${total.toFixed(2)}</b></div>
  <div><b>Số câu đúng:</b><p>Tư duy Toán học: <b>${ok('toan')}</b></p><p>Tư duy Đọc hiểu: <b>${ok('doc')}</b></p><p>Tư duy Khoa học/Giải quyết vấn đề: <b>${ok('khoa')}</b></p></div></div>
  <p class="mute">Thang 100 của TSADAILY: mỗi câu đúng 1 điểm, phần chưa làm tính 0.${skip?` ${skip} câu chưa có đáp án nên không tính điểm.`:''}</p>
  <p class="acts"><button class="pri" id="rv">Xem lại đáp án</button> <button id="rw" ${all.some(x=>x.g.includes(false))?'':'disabled'}>Xem lại câu sai</button> <button id="home">Về trang chủ</button></p></div>`);
  app.querySelector('#rv').onclick=()=>review(rec,0,0,false);
  app.querySelector('#rw').onclick=()=>{const p=all.findIndex(x=>x.g.includes(false));review(rec,p,all[p].g.indexOf(false),true)};
  app.querySelector('#home').onclick=()=>goto('#/');app.scrollTop=0;
}
function review(rec,pi,i,wrong){
  stop();
  const r=rec.results[pi],{e,keys,g}=marks(r),q=e.questions[i],a=r.ans[i],k=keys[i+1],flag=r.flag||{},hide=e.part!=='toan';wideMenu=!hide;
  const list=e.questions.map((_,j)=>j).filter(j=>!wrong||g[j]===false), at=list.indexOf(i);
  const old=app.querySelector('[data-g]'),keep=old&&old.dataset.g===e.id+q.group?old.scrollTop:0;
  const n=e.questions.length, done=e.questions.filter((_,j)=>answered(r.ans[j])).length;
  const ex=q.ex||TSA.ex[r.exam]?.[i+1];
  const verdict=g[i]==null?'Chưa có đáp án':g[i]?'Bạn trả lời đúng':answered(a)?'Bạn trả lời sai':'Bạn chưa trả lời câu này';
  const card=`${qhtml(e,i,a,flag[i])}<div class="after"><p class="${g[i]?'good':g[i]==null?'mute':'bad'}">${verdict}</p>
   ${g[i]!=null&&(q.img||q.type==='fill'||q.type==='drag')?`<p>Đáp án đúng: <span class="good">${showKey(q,k)}</span></p>`:''}
   ${ex?`<div class="explain"><h3>Lời giải chi tiết</h3><p>${math(ex)}</p></div>`:''}</div>`;
  view(`<div id="exam" data-tab="${mtab}" class="ro ${stacked()?'stack':''} ${hide?'drawer':''}"><div class="top"><span class="brand" role="link" tabindex="0" title="Về trang chủ">TSADAILY</span><b>${e.title}: ${PARTS[e.part].name}</b><span class="tools">${q.group?'<button id="layout" class="tbtn">Đổi bố cục</button>':''}${fsBtn()}${themeBtn()}</span></div>
  <div class="main">${q.group?`<div class="seg"><button data-seg="p">Ngữ liệu</button><button data-seg="q">Câu hỏi</button></div>`:''}${q.group?`<div class="split"><div class="passage" data-g="${e.id+q.group}">${passage(e,q.group)}</div><div>${card}</div></div>`:card}</div><div id="sheetbg"></div>
  <aside class="side">${hide?'<button class="close" data-close>✕ Đóng menu</button>':''}
  <div class="row mode"><span>Chế độ: Xem lại bài</span><strong>Đã Nộp</strong></div>
  ${rec.results.length>1?`<div class="row tabs">${rec.results.map((x,p)=>`<button data-part="${p}" class="${p===pi?'pri':''}">${PARTS[exam(x.exam).part].name.replace('Tư duy ','')}</button>`).join('')}</div>`:''}
  <div class="row"><span>Chỉ thị màu sắc:</span><span class="dot" title="Chưa làm">${n-done}</span><span class="dot done" title="Đã làm">${done}</span><span class="dot flag" title="Đánh dấu">${Object.values(flag).filter(Boolean).length}</span></div>
  <label class="row"><span>Chỉ xem câu sai</span><input type="checkbox" id="only" ${wrong?'checked':''} ${g.includes(false)?'':'disabled'}></label>
  <div class="grid">${e.questions.map((_,j)=>`<button class="dot ${g[j]==null?'':g[j]?'ok':'no'} ${j===i?'now':''}" data-go="${j}" aria-label="Câu ${j+1}: ${g[j]==null?'chưa có đáp án':g[j]?'đúng':'sai'}">${j+1}</button>`).join('')}</div>
  <div class="row"><span>Bạn đã hoàn thành</span><b>${done}/${n} câu</b></div><div class="prog"><i style="width:${done/n*100}%"></i></div><div class="mute pct">${Math.round(done/n*100)}%</div>
  <button id="back">Về bảng điểm</button></aside>
  <div class="bar"><button id="prev" ${at>0?'':'disabled'} aria-label="Câu trước">‹</button><button class="next" id="nx" ${at<list.length-1?'':'disabled'}>Câu tiếp ›</button><span>Thời gian làm câu hiện tại</span><b class="clock">${fmt(r.time[i]||0)}</b><button class="mob" id="sheet">Câu ${i+1}/${n}</button>${hide?'<div class="dbar"><span>Chế độ xem lại</span><button class="pri" id="menu">Hiện Menu</button></div>':''}</div></div>`);
  const main=app.querySelector('.main');
  app.querySelector('#layout')?.addEventListener('click',()=>{layout=stacked()?'split':'stack';store.set('tsad_layout',layout);review(rec,pi,i,wrong)});
  main.querySelectorAll('input,button,.drop').forEach(x=>{x.disabled=true;x.removeAttribute('tabindex');x.classList.remove('filled-drag')});
  if(g[i]!=null){
    const tag=(el,good)=>el.insertAdjacentHTML('beforeend',`<em class="${good?'good':'bad'}">${good?'Đúng':'Sai'}</em>`);
    if(q.type==='single'||q.type==='multi')main.querySelectorAll('.opt').forEach((o,j)=>{const right=String(k).toUpperCase().includes(L[j]),mine=q.type==='single'?a===j:a?.includes(j);if(right||mine)tag(o,right)});
    if(q.type==='tf'){const ks=[...k].filter(c=>/[ĐS]/i.test(c));main.querySelectorAll('.tf tr').forEach((tr,j)=>tr.insertAdjacentHTML('beforeend',j?`<td class="good">${ks[j-1].toUpperCase()==='Đ'?'Đúng':'Sai'}</td>`:'<th>Đáp án</th>'))}
  }
  mobile(q,i,keep);drawer();
  app.querySelector('#prev').onclick=()=>review(rec,pi,list[at-1],wrong);
  app.querySelector('#nx').onclick=()=>review(rec,pi,list[at+1],wrong);
  app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const j=+b.dataset.go;review(rec,pi,j,wrong&&g[j]===false)});
  app.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>review(rec,+b.dataset.part,0,false));
  app.querySelector('#only').onchange=ev=>review(rec,pi,ev.target.checked&&g[i]!==false?g.indexOf(false):i,ev.target.checked);
  app.querySelector('#back').onclick=()=>result(rec);
}
addEventListener('hashchange',nav);
nav();
})();
