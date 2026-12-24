import {build} from 'esbuild';
await build({entryPoints:['src/game-realism/archives-renderer.ts'],outfile:'dist/game/realism/archives-renderer.mjs',bundle:true,format:'esm',platform:'browser',minify:true,target:'es2020'});
