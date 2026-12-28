// Operator only. Configure secret in server environment, never command-line arguments.
import {inspectPrintfulReadOnlyToken} from '../src/merchPrintfulReadOnly.mjs';
if(process.env.MERCH_PRINTFUL_READ_ONLY!=='1'||!process.env.PRINTFUL_PRIVATE_TOKEN){
 console.error('NO-GO: enable MERCH_PRINTFUL_READ_ONLY and inject a read-only PRINTFUL_PRIVATE_TOKEN in the private environment.');
 process.exitCode=2;
}else{
 try{
  const result=await inspectPrintfulReadOnlyToken({operatorAuthorized:true,token:process.env.PRINTFUL_PRIVATE_TOKEN});
  console.log(JSON.stringify(result,null,2));if(!result.readOnly)process.exitCode=2;
 }catch{console.error('NO-GO: Printful authentication or transport failed. No token logged.');process.exitCode=2;}
}
