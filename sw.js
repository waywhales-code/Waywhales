const CACHE='waywhales-static-pause-118';
const root=new URL(self.registration.scope);
const page=new URL('index.html',root).href;
function isApp(url){
 const u=new URL(url);
 return u.origin===root.origin && [root.pathname,root.pathname+'index.html'].includes(u.pathname);
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await fetch(page,{cache:'reload'});
 if(!response.ok || !(await response.clone().text()).includes('COSMOS — проект временно приостановлен'))throw Error('Pause page unavailable');
 await (await caches.open(CACHE)).put(page,response);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('waywhales-static-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
 const windows=await self.clients.matchAll({type:'window'});
 await Promise.allSettled(windows.filter(w=>isApp(w.url)).map(w=>w.navigate(w.url)));
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method==='GET' && isApp(event.request.url)){
   event.respondWith(caches.match(page,{cacheName:CACHE}).then(hit=>hit||fetch(page,{cache:'no-store'})));
 }
});
self.addEventListener('push',event=>{
 let payload={};
 try{payload=event.data?event.data.json():{}}catch(_){}
 const title=typeof payload.title==='string'&&payload.title.trim()?payload.title:'Время для себя';
 const body=typeof payload.body==='string'&&payload.body.trim()?payload.body:'Пора уделить немного времени себе.';
 const options={
  body,
  icon:payload.icon||'./apple-touch-icon.png',
  badge:payload.badge||'./apple-touch-icon.png',
  tag:payload.tag||'cosmos-reminder',
  renotify:false,
  data:{url:payload.url||'./'}
 };
 event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const appRoot=new URL('./',self.registration.scope);
 let target=appRoot;
 try{
  const candidate=new URL(event.notification.data&&event.notification.data.url||'./',appRoot);
  if(candidate.origin===self.location.origin&&candidate.pathname.startsWith(appRoot.pathname))target=candidate;
 }catch(_){}
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(windows=>{
  const existing=windows.find(client=>{
   try{const url=new URL(client.url);return url.origin===self.location.origin&&url.pathname.startsWith(appRoot.pathname)}catch(_){return false}
  });
  if(existing){
   if('navigate'in existing)existing.navigate(target.href);
   return existing.focus();
  }
  return self.clients.openWindow(target.href);
 }));
});
