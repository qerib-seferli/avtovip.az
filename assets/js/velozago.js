/* Preserve the original text nodes for translation, copy and screen readers. */
(()=>{
 const style=document.createElement('style');
 style.textContent=`
 :root{--vg-ink:#101012;--vg-go:#990d1c}
 :root[data-theme=dark]{--vg-ink:#fff;--vg-go:#ef3044}
 .vg-base{color:var(--vg-ink)}
 .vg-go{color:var(--vg-go)}
 ::highlight(vg-base){color:var(--vg-ink)}
 ::highlight(vg-go){color:var(--vg-go)}
 .vg-base,.vg-go{font:inherit}
 `;document.head.append(style);
 const enabled=window.CSS?.highlights&&window.Highlight;
 const first=enabled&&new Highlight(),end=enabled&&new Highlight();
 if(enabled){CSS.highlights.set('vg-base',first);CSS.highlights.set('vg-go',end)}
 const known=new Map();
 function mark(node){
   if(known.has(node)){
     for(const [set,r] of known.get(node))set.delete(r);
     known.delete(node)
   }
   if(!node.isConnected||!node.data.includes('VelozaGo')||node.parentElement?.closest('script,style,textarea,input,option,[contenteditable],.bubble,.av-feed-caption,.av-reel-caption,.vg-base,.vg-go'))return;
   if(!enabled){
     const parts=node.data.split('VelozaGo'),frag=document.createDocumentFragment();
     parts.forEach((part,i)=>{if(i)for(const [name,text] of [['base','Veloza'],['go','Go']]){
       const b=document.createElement('b');b.className='vg-'+name;b.textContent=text;frag.append(b)
     }frag.append(part)});node.replaceWith(frag);return
   }
   const items=[];
   for(const m of node.data.matchAll(/VelozaGo/g)){
     for(const [set,a,b] of [[first,0,6],[end,6,8]]){
       const r=document.createRange();r.setStart(node,m.index+a);r.setEnd(node,m.index+b);
       set.add(r);items.push([set,r])
     }
   }
   known.set(node,items)
 }
 function scan(n){
   if(n.nodeType===3)return mark(n);
   if(n.nodeType!==1||n.matches('script,style,textarea,svg,img,video'))return;
   const walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),nodes=[];
   while(walker.nextNode())if(walker.currentNode.data.includes('VelozaGo'))nodes.push(walker.currentNode);
   nodes.forEach(mark)
 }
 scan(document.body);
 new MutationObserver(rows=>{
   for(const row of rows)if(row.type==='characterData')mark(row.target);else row.addedNodes.forEach(scan);
   for(const node of known.keys())if(!node.isConnected)mark(node)
 }).observe(document.body,{childList:true,subtree:true,characterData:true});
})();
