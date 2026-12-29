import {mountBucegiLocale} from './bucegi-locale.mjs';
let storage;try{storage=localStorage}catch{}mountBucegiLocale(document,location,storage);
