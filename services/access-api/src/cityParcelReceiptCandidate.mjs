// Read-only building block. Do NOT use as an ownership grant or payment endpoint.
import {decodeErdAddress} from './mvxReceiptVerifier.mjs';
const HASH=/^[a-f0-9]{64}$/i,ORDER=/^[A-Z0-9]{12,40}$/,PLOT=/^parcel-free-[1-3]$/;
const POSITIVE=/^[1-9][0-9]{0,40}$/;
const fail=reason=>({ok:false,reason,ownershipGranted:false,mintAuthorized:false});
// order must originate in the authenticated, durable server store. tx must be
// fetched by the server from the MultiversX mainnet gateway, never from a client.
// A direct EOA EGLD payment is not an atomic NFT transfer; these checks only
// identify a receipt candidate for operator reconciliation and eventual fulfilment.
export function assessParcelReceiptCandidate(order,tx,chainConfig={}){
 if(!order||!tx||chainConfig.network!=='multiversx-mainnet'||chainConfig.checkoutVerified!==true||chainConfig.ownershipRegistryVerified!==true)return fail('launch_gates_closed');
 const receiver=chainConfig.receiver;
 if(!decodeErdAddress(receiver)||!decodeErdAddress(order.buyer)||order.receiver!==receiver||!PLOT.test(order.parcelId)||!ORDER.test(order.orderId)||typeof order.amountAtomic!=='string'||!POSITIVE.test(order.amountAtomic)||!Number.isSafeInteger(order.issuedAt)||!Number.isSafeInteger(order.expiresAt)||order.expiresAt<=order.issuedAt||order.status!=='reserved')return fail('invalid_server_order');
 if(!HASH.test(tx.hash||'')||tx.status!=='success'||tx.chainID!=='1'||!HASH.test(tx.hyperblockHash||'')||!Number.isSafeInteger(tx.hyperblockNonce)||tx.hyperblockNonce<=0)return fail('unfinalized_or_wrong_network');
 if(tx.sender!==order.buyer||tx.receiver!==receiver||typeof tx.value!=='string'||tx.value!==order.amountAtomic)return fail('payment_mismatch');
 if(!Number.isSafeInteger(tx.timestamp)||tx.timestamp<order.issuedAt||tx.timestamp>order.expiresAt)return fail('outside_reservation_window');
 const data=Buffer.from('XARTISTS:PARCEL:'+order.orderId,'utf8').toString('base64');
 if(tx.data!==data||tx.type!=='normal'||(Array.isArray(tx.smartContractResults)&&tx.smartContractResults.length>0))return fail('reference_or_transfer_type_mismatch');
 return {ok:true,status:'receipt_candidate',parcelId:order.parcelId,receiptHash:tx.hash.toLowerCase(),ownershipGranted:false,mintAuthorized:false,requiresAtomicFulfilment:true};
}
