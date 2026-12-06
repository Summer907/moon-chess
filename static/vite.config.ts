import { defineConfig } from "vite";
import { createHash } from "node:crypto";
export default defineConfig({
  base: "./",
  build: { assetsInlineLimit: 0 },
  plugins: [
    {
      name: "offline-package",
      enforce: "post",
      generateBundle(_, bundle) {
        const files = Object.keys(bundle).filter((k) => !k.endsWith(".map"));
        const hash = createHash("sha256");
        for (const name of files) {
          const item = bundle[name];
          hash
            .update(name)
            .update(item.type === "chunk" ? item.code : item.source);
        }
        const version = hash.digest("hex").slice(0, 16);
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `
const prefix = "moon-static:" + self.registration.scope + ":";
const cache = prefix + "${version}";
const files = ${JSON.stringify(files)}.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener("install",e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files))));
self.addEventListener("activate",e=>e.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k))))])));
self.addEventListener("fetch",e=>{
  const url=e.request.mode==="navigate"?new URL("index.html",self.registration.scope).href:e.request.url;
  if(files.includes(url)) e.respondWith(caches.open(cache).then(c=>c.match(url)).then(r=>r||fetch(e.request)));
});
`,
        });
      },
    },
  ],
});
