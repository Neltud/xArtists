import {build} from 'esbuild';
import {resolve,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
await build({entryPoints:[resolve(root,'public/game/heritage/giza/viewer.mjs')],outfile:resolve(root,'dist/game/heritage/giza/viewer.bundle.mjs'),bundle:true,minify:true,format:'esm',platform:'browser',legalComments:'eof'});
