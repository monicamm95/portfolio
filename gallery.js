(() => {
const viewer=document.querySelector('#viewer');
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const button=(cls,title,fn)=>{const b=el('button',cls);b.ariaLabel=title;b.title=title;b.onclick=fn;return b};
const image=(src,alt='')=>{const i=new Image();i.src=src;i.alt=alt;i.draggable=false;return i};
const animate=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
function carousel(box,album,expanded=false,start=0){
 const {items,title}=album;
 const count=items.length;
 const rail=el('div','rail'),counter=el('span','counter'),label=el('span');
 box.replaceChildren(rail);
 box.setAttribute('role','group');box.ariaLabel=title+' gallery';
 let index=start;
 const controls=[];
 const go=(n,behavior=animate())=>{
   const pos=(n+count)%count;
   rail.scrollTo({left:rail.clientWidth*pos,behavior});
 };
 const update=n=>{
   index=n;
   if(!expanded)Array.from(rail.children).forEach((frame,i)=>frame.tabIndex=i===n?0:-1);
   label.textContent=(n+1)+' / '+count;
   if(expanded){
     controls.forEach((b,i)=>b.setAttribute('aria-current',String(n===i)));
     controls[n]?.scrollIntoView({block:'nearest',inline:'nearest'});
   }
 };
 if(expanded)$('.thumbs').replaceChildren();
 items.forEach(({src,alt},i)=>{
   const frame=expanded?el('div','frame'):button('frame','Enlarge '+title+', photo '+(i+1)+' of '+count,()=>openViewer(album,i));
   if(!expanded)frame.tabIndex=i===start?0:-1;
   const photo=image(src,alt);photo.loading=i>0?'lazy':'eager';
   frame.append(photo);rail.append(frame);
   if(expanded){
      const thumb=button('','Photo '+(i+1),()=>go(i));
      thumb.append(image(src));$('.thumbs').append(thumb);controls.push(thumb);
   }
 });
 if(count>1){
   counter.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="14" height="14" rx="2"/><path d="M3 7v12q0 2 2 2h12"/></svg>';
   label.ariaLive='polite';counter.append(label);box.append(counter);
   for(const step of [-1,1]){
     const control=button('step '+(step===1?'next':'prev'),step===1?'Next photo':'Previous photo',()=>go(index+step));
     control.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
     box.append(control);
   }
 }
 rail.onscroll=()=>{if(rail.clientWidth){const next=Math.min(count-1,Math.max(0,Math.round(rail.scrollLeft/rail.clientWidth)));if(next!==index)update(next)}};
 box.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}
 };
 if(expanded)viewer.onkeydown=e=>{if(!box.contains(e.target))box.onkeydown(e)};
 update(start);
 if(start)go(start,'instant');
 return {go,get index(){return index}};
}

function openViewer(album,i){
 document.querySelectorAll('video').forEach(video=>video.pause());
 $('#view-title').textContent=album.title;
 $('#full').replaceChildren();
 viewer.showModal();
 carousel($('#full'),album,true,i);
}

viewer.querySelector('.close').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{
 if(e.target!==viewer)return;
 const r=viewer.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();
});


for (const box of document.querySelectorAll('[data-album]')) {
 const title=box.closest('article,section').querySelector('h2,h3').textContent;
 const photos=Array.from(box.querySelectorAll('img'));
 const items=photos.map(i=>({src:i.src,alt:i.alt}));
 box.hidden=!items.length;
 box.setAttribute('role','group');
 box.setAttribute('aria-label',title+' photos');
 if(!items.length)continue;
 const linkOnly=box.hasAttribute('data-link-only');
 const limit=linkOnly?0:(Number(box.dataset.limit)===4?4:3);
 box.replaceChildren();
 if(items.length>limit){
   const label=items.length===1?'View photo':'View all '+items.length+' photos';
   const trigger=button('photo-link',label+' for '+title,()=>openViewer({title,items},0));
   trigger.textContent=label;
   trigger.setAttribute('aria-haspopup','dialog');
   if(linkOnly)box.append(trigger);
   else box.after(trigger);
 }
 if(linkOnly)continue;
 photos.slice(0,limit).forEach((photo,index)=>{
   const figure=el('figure');
   const tile=button('','Enlarge '+title+', photo '+(index+1)+' of '+items.length,()=>openViewer({title,items},index));
   box.append(figure);
   tile.append(photo);
   figure.append(tile);
   if(photo.dataset.caption)figure.append(el('figcaption','',photo.dataset.caption));
 });
}
})();

// Mouse hover previews; touch and keyboard users have native playback controls.
(() => {
  const clips = document.querySelectorAll('video');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('#viewer');
  function pauseOthers(current) {
    for (const video of clips) if (video !== current && !video.paused) video.pause();
  }

  for (const clip of clips) {
    const frame = clip.closest('.clip');
    const cue = document.createElement('span');
    cue.setAttribute('aria-hidden','true');
    cue.style.cssText = 'position:absolute;top:14px;left:14px;z-index:1;pointer-events:none;user-select:none;background:rgba(15,13,18,.68);color:white;padding:6px 9px;border-radius:6px;font:500 13px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums';
    if (frame) {
      if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative';
      frame.append(cue);
    }
    function updateCue() {
      const seconds = Math.round(clip.duration);
      const time = Number.isFinite(seconds) && seconds > 0
        ? Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0') : 'Video';
      cue.textContent = '▶  ' + time;
      cue.hidden = clip.hidden || !clip.paused || clip.controls || !!clip.error;
      cue.style.display = cue.hidden ? 'none' : 'block';
    }
    clip.addEventListener('pause', updateCue);
    clip.addEventListener('durationchange', updateCue);
    let hovering = false;
    let touch = false;
    const updateControls = () => {
      clip.controls = touch || !mouse.matches || hovering ||
        clip.matches(':focus-visible') || document.fullscreenElement === clip;
      updateCue();
    };
    clip.autoplay = false;
    clip.muted = true;
    clip.defaultMuted = true;
    clip.playsInline = true;
    clip.loop = true;
    clip.tabIndex = 0;
    updateControls();

    clip.addEventListener('play', () => {
      updateCue();
      if (!clip.paused) pauseOthers(clip);
    });
    clip.addEventListener('pointerenter', event => {
      touch = event.pointerType !== 'mouse';
      hovering = !touch && mouse.matches;
      updateControls();
      if (!hovering || reduced.matches || document.hidden || viewer.open || clip.hidden) return;
      pauseOthers(clip);
      clip.muted = true;
      clip.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
    });
    clip.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse' || !hovering) return;
      hovering = false;
      if (document.fullscreenElement !== clip && !clip.webkitDisplayingFullscreen) clip.pause();
      updateControls();
    });
    clip.addEventListener('focus', updateControls);
    clip.addEventListener('blur', updateControls);
    clip.addEventListener('keydown', () => { clip.controls = true; updateCue(); });
    mouse.addEventListener?.('change', updateControls);
    document.addEventListener('fullscreenchange', updateControls);

    if (clip.dataset.file) {
      const still = clip.nextElementSibling;
      clip.onloadedmetadata = () => {
        clip.hidden = false;
        if (still) still.hidden = true;
        updateCue();
      };
      clip.onerror = () => {
        clip.hidden = true;
        if (still) still.hidden = false;
        updateCue();
      };
      // Ask mobile browsers for an initial frame without starting playback.
      const file = clip.dataset.file;
      clip.src = file.includes('#') ? file : file + '#t=0.001';
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseOthers(null);
  });
})();
