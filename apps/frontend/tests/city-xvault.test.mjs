import test from 'node:test';
import assert from 'node:assert/strict';
import {newVault,chooseSeal,vaultClue} from '../public/game/vault/vault.mjs';
test('wrong symbol leaves the local puzzle unchanged',()=>{const state=newVault();assert.equal(chooseSeal(state,'Soleil').accepted,false);assert.deepEqual(state,{step:0,opened:false});assert.match(vaultClue(state),/nuit/)});
test('three correct seals unlock only fictional progress',()=>{let state=newVault();for(const symbol of ['Lune','Soleil','Étoile']){const result=chooseSeal(state,symbol);assert.equal(result.accepted,true);state=result.state}assert.deepEqual(state,{step:3,opened:true});assert.equal(chooseSeal(state,'Étoile').accepted,false);assert.deepEqual(newVault(),{step:0,opened:false})});
test('invalid input cannot advance a puzzle',()=>{for(const symbol of [null,undefined,'wallet',''])assert.equal(chooseSeal(newVault(),symbol).accepted,false);assert.equal(chooseSeal({step:99,opened:false},'Lune').accepted,false);assert.equal(chooseSeal(null,'Lune').accepted,false)});
