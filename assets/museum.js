'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const main = $('#content'), modal = $('#overlay');
  const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const art = file => 'assets/halls/' + encodeURIComponent(file);
  const nn = n => String(n).padStart(2, '0');
  const roman = n => {
    let output = '';
    for (const [value, sign] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]) {
      while(n >= value) { output += sign; n -= value; }
    }
    return output;
  };
  const paths = {
    arrow:'M3 12h17m-6-6 6 6-6 6', left:'M21 12H4m6-6-6 6 6 6', down:'m6 9 6 6 6-6',
    diagonal:'M5 19 19 5M6 5h13v13', close:'m5 5 14 14M19 5 5 19',
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    mark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.7L5 21V4a1 1 0 0 1 1-1Z',
    shuffle:'M3 6h2.5c5.3 0 7.3 12 12.5 12h3m-3-3 3 3-3 3M3 18h2.5c1.9 0 3.4-1.6 4.8-3.7m3.5-5C15 7.5 16.2 6 18 6h3m-3 3 3-3-3-3',
    menu:'M2 5.5h20M2 12h20M2 18.5h20', zoom:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    share:'M10 14a5 5 0 0 0 7.6.5l3-3a5 5 0 0 0-7.1-7.1l-1.8 1.8M14 10a5 5 0 0 0-7.6-.5l-3 3a5 5 0 0 0 7.1 7.1l1.8-1.8',
    check:'m4 12 5 5L20 6', grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
    redo:'M4 11a8 8 0 1 1 2 7M4 4v7h7'
  };
  const icon = (id, size=20, fill=false) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
  const star = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor"><path d="M10 0Q11 9 20 10Q11 11 10 20Q9 11 0 10Q9 9 10 0"/></svg>';
  const logo = '<a class="logo" href="#home"><img src="assets/seal.svg" width="38" height="38" alt="">LLM Museum</a>';
  let data;
  try {
    data = JSON.parse($('#catalog').textContent);
    const ids = new Set();
    for (const h of data.halls) {
      if(!h.exhibits.length || !/^#[0-9a-f]{6}$/i.test(h.color)) throw Error('Check this hall’s exhibits and six-digit color.');
      for (const item of [h, ...h.exhibits]) {
        if(!/^[a-z][a-z0-9-]*$/.test(item.id) || ids.has(item.id)) throw Error('IDs must be unique lowercase slugs.');
        ids.add(item.id);
      }
    }
  } catch (e) {
    main.innerHTML = '<section class="wrap page"><h1>The LLM Museum</h1><p>The catalog could not open. Use GitHub Pages with Jekyll or the local preview command in CURATING.md.</p></section>';
    console.error(e);
    return;
  }
  const {museum, halls} = data;
  halls.forEach((h,i) => {h.number = roman(i+1); h.index = i;});
  const items = halls.flatMap(h => h.exhibits.map((x,i) => ({...x, hall:h, number:i+1})));
  const byID = new Map(items.map(x=>[x.id,x]));
  const storage = 'llm-museum.saved.v1';
  let saved = new Set(), current, toastTimer;
  try { saved = new Set(JSON.parse(localStorage.getItem(storage) || '[]').filter(id=>byID.has(id))); } catch {}
  const count = n => `${n} exhibit${n===1?'':'s'}`;
  const path = x => '#exhibit/'+x.id;
  const hallPath = h => '#hall/'+h.id;
  const stamp = h => `Hall ${h.number}`;
  const miniMark = x => `<button class="tool save" aria-label="${saved.has(x.id)?'Remove from saved':'Save exhibit'}" title="${saved.has(x.id)?'Remove from saved':'Save exhibit'}" aria-pressed="${saved.has(x.id)}" data-save="${x.id}">${icon('mark',20,saved.has(x.id))}</button>`;
  function message(s) {
    const toast = $('#message');
    toast.textContent = s;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>toast.classList.remove('show'),2350);
  }
  function toggleSave(btn) {
    const id = btn.dataset.save;
    const adding = !saved.has(id);
    adding ? saved.add(id) : saved.delete(id);
    try {
      localStorage.setItem(storage, JSON.stringify([...saved]));
      message(adding?'Exhibit saved':'Removed from saved');
    } catch { message('Changes will last for this visit only'); }
    $('#saved-count').textContent = saved.size || '';
    if(location.hash==='#saved') { listPage(true); return; }
    btn.outerHTML = miniMark(byID.get(id));
    document.querySelector(`[data-save="${id}"]`)?.focus({preventScroll:true});
  }
  $('#motto').textContent = museum.motto;

  function navigation(page) {
    const active = name => page===name?' aria-current="page"':'';
    const links = `<a href="#home"${active('home')}>Home</a>
      <div class="halls-menu">
        <button data-action="halls" aria-controls="hall-options" aria-expanded="false"${active('hall')}>Halls ${icon('down',15)}</button>
        <div class="flyout" id="hall-options" hidden>
        ${halls.map(h=>`<a href="${hallPath(h)}"><small>${h.number}</small>${esc(h.name)}</a>`).join('')}
        <a href="#collection">${icon('grid',16)} All exhibits</a></div>
      </div>
      <a href="#timeline"${active('timeline')}>Timeline</a>
      <a href="#about"${active('about')}>About</a>`;
    $('#bar').innerHTML = `${logo}<nav id="nav" aria-label="Main">${links}</nav>
      <div class="actions"><button data-action="search" aria-label="Search the museum" aria-keyshortcuts="/" title="Search (/)">${icon('search',21)}<span>Search</span></button>
      <i></i><a href="#saved" aria-label="Saved exhibits"${active('saved')}>${icon('mark',20,page==='saved')}<span>Saved</span><b id="saved-count">${saved.size||''}</b></a>
      <button aria-label="Menu" data-action="menu" aria-controls="nav" aria-expanded="false">${icon('menu',22)}</button></div>`;
  }
  function closeMenus(){
    $('#hall-options').hidden = true;
    $('#nav').classList.remove('visible');
    document.querySelectorAll('header [aria-expanded]').forEach(b=>b.setAttribute('aria-expanded','false'));
  }
  function home() {
    const published = document.body.dataset.published;
    const stamp = Date.parse(published);
    const date = Number.isFinite(stamp) ? new Intl.DateTimeFormat('en-GB', {
      day:'numeric', month:'short', year:'numeric', timeZone:'Asia/Singapore'
    }).format(stamp) : '';
    return `<section class="atrium">
      <img fetchpriority="high" class="entrance" src="${art('entrance.webp')}" alt="A brain sculpted from glowing brass threads in a vaulted museum hall">
      <div class="wrap hero">
        <div class="intro">
          <div class="eyebrow ornament"><i></i>${star} Interactive Archive
            ${date ? `<span class="published">Published <time datetime="${esc(published)}">${date}</time></span>` : ''}
          </div>
          <h1>${esc(museum.name).replace(/^The /,'<em>The</em> ')}</h1>
          <p>${esc(museum.introduction)}</p>
          <div class="visit"><a class="primary" href="${hallPath(halls[0])}">Start the tour ${icon('arrow',21)}</a>
          <button data-action="random">${icon('shuffle',20)} Random exhibit</button></div>
        </div>
      </div>
      <button class="zoom" data-action="zoom" title="View the atrium" aria-label="View the atrium artwork">${icon('zoom',18)}</button>
    </section>
    <section class="wrap lobby" id="halls"><div class="section-heading"><h2>Exhibition halls</h2><div class="rule"></div>
      <a class="text-link" href="#collection">View all ${count(items.length)} ${icon('arrow',18)}</a></div>
      <div class="cards">${halls.map(h=>`<a class="card" style="--hall:${h.color}" href="${hallPath(h)}">
        <div class="picture"><img src="${art(h.image)}" alt="${esc(h.alt)}">
        <span class="ribbon"><span class="sr">Hall </span>${h.number}</span></div>
        <div class="card-info"><h3>${esc(h.name)}</h3>${icon('diagonal',18)}</div>
        <div class="card-count">${count(h.exhibits.length)}</div>
      </a>`).join('')}</div></section>`;
  }

  function hall(x) {
    const h = x.hall, list = items.filter(y=>y.hall===h);
    const previous = items[items.indexOf(x)-1], next=items[items.indexOf(x)+1];
    const jump = (target,forward) => {
      let label = target ? (target.hall===h?'exhibit':'hall') : '';
      const text = target ? (forward?'Next ':'Previous ')+label : forward?'Finish tour':'All halls';
      return `<a class="${forward?'primary':'text-link'}" href="${target?path(target):'#halls'}">${forward?'':icon('left',18)}${text}${forward?icon('arrow'):''}</a>`;
    };
    const sources = (x.papers || []).filter(p=>/^https:\/\//.test(p[1]));
    return `<div class="hall" style="--hall:${h.color}">
      <section class="hall-front"><img class="wing-photo" src="${art(h.image)}" alt="${esc(h.alt)}">
        <div class="wrap"><a class="back" href="#halls">${icon('left',16)} All halls</a>
        <div class="eyebrow">${stamp(h)} ${star} ${count(list.length)} ${h.forecast?' · Forecasts':''}</div>
        <h1>${esc(h.name)}</h1><p>${esc(h.intro)}</p></div>
        <button class="zoom" data-action="zoom" title="View the hall artwork" aria-label="View the hall artwork">${icon('zoom',18)}</button>
      </section>
      <div class="wrap reading">
        <aside><h2>In this hall</h2>
          <nav aria-label="Exhibits in this hall">${list.map(y=>`<a href="${path(y)}" ${y===x?'aria-current="true"':''}><small>${nn(y.number)}</small>${esc(y.name)}</a>`).join('')}</nav>
          <a href="#collection" class="text-link">${icon('grid',16)} View all exhibits</a>
        </aside>
        <article class="label" id="label" tabindex="-1">
          <label class="mobile-list" ${list.length===1?'hidden':''}><span class="sr">In this hall</span><select id="choice">${list.map(y=>`<option value="${y.id}" ${y===x?'selected':''}>${nn(y.number)} · ${esc(y.name)}</option>`).join('')}</select></label>
          <div class="label-top"><div class="eyebrow">Exhibit ${nn(x.number)} ${star} ${h.forecast?'Open question':esc(x.year)}</div>
          <div class="tools">${miniMark(x)}<button class="tool" aria-label="Copy link to exhibit" title="Copy link" data-action="share">${icon('share')}</button></div></div>
          <h2>${esc(x.name)}</h2>
          <p>${esc(x.idea)}</p>
          <div id="experiment"></div>
          <h3>${h.forecast?'What could change?':'What changed?'}</h3><p>${esc(x.change)}</p>
          ${sources.length?`<div class="sources"><h4 class="eyebrow">Further reading</h4>${sources.map(p=>`<a href="${esc(p[1])}" rel="noopener noreferrer" target="_blank">${esc(p[0])} ${icon('diagonal',14)}</a>`).join('')}</div>`:''}
          <nav class="guide" aria-label="Tour navigation">${jump(previous,false)}${jump(next,true)}</nav>
        </article>
      </div></div>`;
  }

  const matches = (x, query) => {
    const text = [x.name,x.id,x.hall.name,x.year,x.idea,x.change,...(x.papers||[]).map(p=>p[0])].join(' ').toLowerCase();
    return query.toLowerCase().trim().split(/\s+/).every(word=>text.includes(word));
  };
  function row(x, compact=false) {
    return `<div class="entry"><a href="${path(x)}"><img src="${art(x.hall.image)}" alt="">
      <div><span>${esc(x.name)}</span><small>${stamp(x.hall)} · ${esc(x.hall.name)}</small></div>
      <time>${x.hall.forecast?'Future':esc(x.year)}</time>${icon('arrow',18)}</a>${compact?'':miniMark(x)}</div>`;
  }
  function listPage(onlySaved=false) {
    const title = onlySaved?'Saved exhibits':'All exhibits';
    const list = onlySaved ? items.filter(x=>saved.has(x.id)) : items;
    main.innerHTML = `<section class="wrap page">
      <div class="eyebrow">${star} Collection</div><h1>${title}</h1>
      ${!list.length?`<p>Save an exhibit with the bookmark on its label. Your collection lives in this browser.</p><a class="primary" href="#collection">Browse all exhibits ${icon('arrow')}</a>`:`
        <div class="filters"><label class="input">${icon('search')}<input type="search" id="filter" placeholder="Filter exhibits…" aria-label="Filter exhibits"></label>
        <select id="scope" aria-label="Filter by hall"><option value="">All halls</option>${halls.map(h=>`<option value="${h.id}">${esc(h.name)}</option>`).join('')}</select></div>
        <p id="total" role="status"></p><div id="results"></div>`}
      </section>`;
    if(!list.length)return;
    function filter() {
      const shown = list.filter(x=>(!$('#scope').value || x.hall.id===$('#scope').value) && matches(x,$('#filter').value));
      $('#total').textContent = count(shown.length);
      $('#results').innerHTML = shown.map(x=>row(x)).join('') || '<p>No matching exhibits. Try another term or hall.</p>';
    }
    $('#filter').oninput = $('#scope').onchange = filter;
    filter();
  }
  function timeline() {
    const dates = [...new Set(items.filter(x=>!x.hall.forecast).map(x=>x.year))].sort((a,b)=>a-b);
    if (items.some(x=>x.hall.forecast)) dates.push('Future');
    return `<section class="wrap page">
      <div class="eyebrow">${star} Chronological index</div><h1>Timeline</h1>
      <p>Dates mark selected papers and milestones. The final stop is a set of predictions.</p>
      <div class="years">${dates.map(date=>`<button data-date="${esc(date)}">${esc(date)}</button>`).join('')}</div>
      ${dates.map(date=>`<section class="year" id="y${date}"><h2>${date}</h2><div>${items.filter(x=>x.hall.forecast?date==='Future':x.year===date).map(x=>row(x,true)).join('')}</div></section>`).join('')}
    </section>`;
  }
  function about(){
    return `<section class="wrap page about"><div><div class="eyebrow">${star} About</div><h1>${esc(museum.name)}</h1>
      ${museum.about.map(s=>`<p>${esc(s)}</p>`).join('')}<p class="privacy">Bookmarks are stored only in your browser. The museum uses no analytics or tracking cookies.</p>
      <a href="#halls" class="text-link">Explore the halls ${icon('arrow')}</a></div>
      <img src="${art('entrance.webp')}" alt="The museum’s brass brain sculpture"></section>`;
  }
  function showDialog(kind,markup) {
    closeMenus();
    modal.className = kind;
    modal.innerHTML = `<button class="close tool" data-action="close" aria-label="Close">${icon('close')}</button>${markup}`;
    modal.showModal();
  }
  function search(){
    showDialog('finder',`<h2 id="dialog-heading">Search the museum</h2>
      <label class="input">${icon('search')}<input type="search" id="query" placeholder="Try attention, LSTM or 2017" aria-label="Search exhibits" autofocus></label>
      <div id="hits" role="status"></div><div id="matches"></div>`);
    const input=$('#query');
    input.oninput = () => {
      const hits=items.filter(x=>matches(x,input.value));
      $('#hits').textContent=hits.length?count(hits.length):'No exhibits found. Try a different word.';
      $('#matches').innerHTML=hits.map(x=>row(x,true)).join('');
      $('#matches').scrollTop=0;
    };
    input.onkeydown=e=>{
      if(e.key==='Enter')$('#matches a')?.click();
      if(e.key==='ArrowDown') {e.preventDefault(); $('#matches a')?.focus();}
    };
    input.oninput();
    input.focus();
  }
  function zoom(){
    const h=current?.hall;
    showDialog('artwork',`<img src="${art(h?.image||'entrance.webp')}" alt="${esc(h?.alt || 'Golden wire brain on a plinth')}"><h2 id="dialog-heading">${esc(h?.name || 'The museum atrium')}</h2>`);
  }
  async function share(){
    const url = new URL(location.href);
    url.hash=path(current);
    try {
      if (location.protocol==='file:') throw new Error('Local copy');
      await navigator.clipboard.writeText(url.href);
      message('Exhibit link copied');
    } catch {
      showDialog('finder',`<h2 id="dialog-heading">Exhibit link</h2><label class="input"><input aria-label="Exhibit URL" readonly value="${esc(url.href)}"></label>`);
      modal.querySelector('input').select();
    }
  }
  function render() {
    if(modal.open)modal.close();
    const [page,id] = (location.hash.slice(1)||'home').split('/');
    const last=current;
    current=page==='hall'?items.find(x=>x.hall.id===id):page==='exhibit'?byID.get(id):null;
    navigation(current?'hall':page==='halls'?'home':page);
    if(current){
      main.innerHTML=hall(current);
      $('#choice').onchange=e=>location.hash='#exhibit/'+e.target.value;
      window.mountExperiment($('#experiment'),current,esc);
    } else if(page==='collection'||page==='saved') listPage(page==='saved');
    else if(page==='timeline')main.innerHTML=timeline();
    else if(page==='about')main.innerHTML=about();
    else main.innerHTML=home();
    document.title = (current?current.name+' · ':['home','halls'].includes(page)?'':main.querySelector('h1').textContent+' · ')+museum.name;
    const stay = current && last?.hall===current.hall && page==='exhibit';
    const target = stay?$('#label'):main;
    target.focus({preventScroll:true});
    if(stay) {
      if (target.getBoundingClientRect().top<45) target.scrollIntoView({block:'start'});
    } else if(page==='halls')$('#halls').scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
  }
  document.addEventListener('click', event=>{
    const b=event.target.closest('button,a');
    if(!event.target.closest('.halls-menu') && $('#hall-options')) {
      $('#hall-options').hidden=true;
      $('[data-action=halls]').setAttribute('aria-expanded','false');
    }
    if(!event.target.closest('header') && document.querySelector('header [aria-expanded=true]'))closeMenus();
    if(event.target===modal) {
      const box=modal.getBoundingClientRect();
      if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom) modal.close();
    }
    if(!b)return;
    if(b.tagName==='A'){
      if(b.classList.contains('skip')){event.preventDefault();main.focus();return;}
      if(!event.metaKey&&!event.ctrlKey&&b.hash&&b.getAttribute('href').startsWith('#')){
        closeMenus();
        if(modal.open)modal.close();
        if(location.hash===b.hash) {event.preventDefault();render();}
      }
      return;
    }
    if(b.dataset.save) return toggleSave(b);
    if(b.dataset.date) return document.getElementById('y'+b.dataset.date).scrollIntoView({block:'start'});
    switch(b.dataset.action){
      case 'menu':
      case 'halls': {
        const menu=document.getElementById(b.getAttribute('aria-controls'));
        const open=b.getAttribute('aria-expanded')!=='true';
        b.setAttribute('aria-expanded',String(open));
        if(menu.id==='nav')menu.classList.toggle('visible',open);
        else menu.hidden=!open;
        break;
      }
      case 'random':location.hash=path(items[Math.floor(Math.random()*items.length)]);break;
      case 'search':search(); break;
      case 'close':modal.close();break;
      case 'zoom':zoom();break;
      case 'share':share();break;
    }
  });
  document.addEventListener('keydown',e=>{
    if (modal.open) return;
    if(e.key==='Escape') {
      const menuBtn=$('header [aria-expanded=true]');
      closeMenus();menuBtn?.focus();
    }
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select,textarea'))return;
    if(e.key==='/'){e.preventDefault();search();}
    if(current && (e.key==='ArrowRight'||e.key==='ArrowLeft')) {
      const target=items[items.indexOf(current)+(e.key==='ArrowRight'?1:-1)];
      if(target) location.hash=path(target);
    }
  });
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  window.addEventListener('hashchange',render);
  render();
})();
