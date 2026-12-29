// «Село» переїхало в /selo/ і має там власний sw.js. Цей файл лише прибирає старий, що стояв на головній.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^selo-v\d+$/.test(x)&&+x.slice(6)<85).map(x=>caches.delete(x)))).then(()=>self.registration.unregister())));
