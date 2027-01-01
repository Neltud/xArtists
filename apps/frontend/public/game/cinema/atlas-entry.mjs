import {installAtlas} from './prologue.mjs'
import {browserAtlasLocale} from '../heritage/world-atlas/atlas-locale.mjs'
let storage
try { storage=localStorage } catch {}
installAtlas(browserAtlasLocale(location,storage).lang)
