// sdk-core v15's actual browser-facing Address and Transaction use Buffer globals.
// This is the pinned public browser implementation, not a Node crypto/signing shim.
import { Buffer as BrowserBuffer } from 'buffer/index.js'
if (typeof globalThis.Buffer === 'undefined') {
  Object.defineProperty(globalThis,'Buffer',{value:BrowserBuffer,writable:true,configurable:true})
}
