// Private operator CLI. Input is an existing authorized export, never a public Git file.
// Example: node scripts/render-merch-dashboard.mjs /private/merch-register.json > /private/merch-dashboard.html
import {readFileSync,statSync} from 'node:fs';
import {buildMerchOperatorDashboard,renderMerchDashboardHtml} from '../src/merchOperatorDashboard.mjs';
const file=process.argv[2];
try{
 if(!file||!statSync(file).isFile()||statSync(file).size>5_000_000)throw new Error('invalid private import');
 const input=JSON.parse(readFileSync(file,'utf8'));
 if(input?.schema!=='xartists_merch_private_import/v1')throw new Error('invalid schema');
 const snapshot=buildMerchOperatorDashboard({...input,now:Date.now()});
 process.stdout.write(renderMerchDashboardHtml(snapshot));
}catch{console.error('NO-GO: private register unavailable or invalid; no data was published.');process.exitCode=2;}
