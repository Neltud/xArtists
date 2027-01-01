import {build} from 'esbuild';
import {resolve,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
await build({entryPoints:[resolve(root,'public/game/showroom/viewer.mjs')],outfile:resolve(root,'dist/game/showroom/viewer.bundle.mjs'),bundle:true,minify:true,format:'esm',platform:'browser',legalComments:'eof'});

// Separate lazy-loaded native retail room, same pinned Three.js dependency.
await build({entryPoints:[resolve(root,'public/game/premium-bookshop/renderer.mjs')],outfile:resolve(root,'dist/game/premium-bookshop/premium.bundle.mjs'),bundle:true,minify:true,format:'esm',platform:'browser',legalComments:'eof'});
