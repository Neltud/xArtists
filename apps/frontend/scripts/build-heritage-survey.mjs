import {build} from 'esbuild';import {resolve,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');await build({entryPoints:[resolve(root,'public/game/heritage/survey-experience/survey.mjs')],outfile:resolve(root,'dist/game/heritage/survey-experience/survey.bundle.mjs'),bundle:true,minify:true,format:'esm',platform:'browser',legalComments:'eof'});
await import('./build-heritage-cnr-survey.mjs');
await import('./build-heritage-inegi-survey.mjs');
await build({
 entryPoints:[resolve(root,'public/game/heritage/trails/main.mjs')],
 outfile:resolve(root,'dist/game/heritage/trails/game.bundle.mjs'),
 bundle:true,minify:true,format:'esm',platform:'browser',legalComments:'eof'
});
