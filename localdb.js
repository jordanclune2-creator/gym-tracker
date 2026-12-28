// Local stand-in for Claude's artifact storage: same calls, saved in this browser.
(function(){
  const KEY="gymtracker:v1";
  let store={};
  try{store=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){store={}}
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}};
  const listeners=new Set();
  const notify=()=>listeners.forEach(fn=>{try{fn()}catch(e){console.error(e)}});
  const meta={fromCache:false,hasPendingWrites:false};
  const clone=v=>JSON.parse(JSON.stringify(v));
  const snapDoc=path=>{const has=Object.prototype.hasOwnProperty.call(store,path);const d=has?Object.freeze(clone(store[path])):undefined;return{id:path.split("/").pop(),exists:has,data:()=>d,metadata:meta}};
  const inColl=(c,p)=>p.startsWith(c+"/")&&p.split("/").length===c.split("/").length+1;
  const snapColl=c=>{const docs=Object.keys(store).filter(p=>inColl(c,p)).sort().map(snapDoc);return{docs,size:docs.length,empty:!docs.length,metadata:meta,docChanges:()=>docs.map((d,i)=>({type:"added",doc:d,oldIndex:-1,newIndex:i}))}};
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  function doc(path){
    return{id:path.split("/").pop(),path,
      get:async()=>snapDoc(path),
      set:async data=>{store[path]=clone(data);persist();notify()},
      update:async data=>{if(!store[path])throw{code:"invalid_argument",message:"missing"};store[path]={...store[path],...clone(data)};persist();notify()},
      delete:async()=>{delete store[path];persist();notify()},
      onSnapshot:(next)=>{const fn=()=>next(snapDoc(path));listeners.add(fn);setTimeout(fn,0);return()=>listeners.delete(fn)},
      collection:sub=>coll(path+"/"+sub)};
  }
  function coll(path){
    return{path,doc:id=>doc(path+"/"+(id||uid())),
      add:async data=>{const d=doc(path+"/"+uid());await d.set(data);return d},
      get:async()=>snapColl(path),
      onSnapshot:(next)=>{const fn=()=>next(snapColl(path));listeners.add(fn);setTimeout(fn,0);return()=>listeners.delete(fn)}};
  }
  const db=Object.freeze({doc,collection:coll});
  window.gymStore={dump:()=>clone(store),load:obj=>{store=clone(obj||{});persist();notify()}};
  window.claude={use:async name=>name==="db"?db:null};
})();
