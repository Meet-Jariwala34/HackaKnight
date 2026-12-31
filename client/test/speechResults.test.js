import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechCollector,browserVoiceCapabilities} from '../src/lib/speechResults.js';
const result=(text,isFinal=false)=>Object.assign([{transcript:text}],{isFinal});
test('provisional text changes without duplication; only final results are committed once',()=>{
 const collect=createSpeechCollector();
 assert.deepEqual(collect([result('React use')]),{confirmed:'',draft:'React use'});
 assert.deepEqual(collect([result('React uses state')]),{confirmed:'',draft:'React uses state'});
 assert.deepEqual(collect([result('React uses state',true),result('and')]),{confirmed:'React uses state',draft:'and'});
 assert.deepEqual(collect([result('React uses state',true),result('and effects',true)]),{confirmed:'and effects',draft:''});
 assert.deepEqual(collect([result('React uses state',true),result('and effects',true)]),{confirmed:'',draft:''});
 assert.deepEqual(createSpeechCollector()([result('React uses state',true)]),{confirmed:'React uses state',draft:''});
});
test('interim text remains provisional on interruption and languages are preserved',()=>{
 const collect=createSpeechCollector();
 assert.deepEqual(collect([result('नमस्ते',true),result('ગુજરાતી')]),{confirmed:'नमस्ते',draft:'ગુજરાતી'});
 assert.deepEqual(collect([result('नमस्ते',true),result('ગુજરાતી ભાષા')]),{confirmed:'',draft:'ગુજરાતી ભાષા'});
});
test('feature detection distinguishes native, cloud-capable and typing-only browsers',()=>{
 const getUserMedia=()=>{};const SpeechRecognition=function(){};const MediaRecorder=function(){};
 assert.deepEqual(browserVoiceCapabilities({isSecureContext:true,webkitSpeechRecognition:SpeechRecognition,navigator:{mediaDevices:{getUserMedia}},MediaRecorder}),{native:true,microphone:true,recording:true});
 assert.deepEqual(browserVoiceCapabilities({isSecureContext:true,navigator:{mediaDevices:{getUserMedia}},MediaRecorder}),{native:false,microphone:true,recording:true});
 assert.deepEqual(browserVoiceCapabilities({isSecureContext:false,webkitSpeechRecognition:SpeechRecognition,navigator:{mediaDevices:{getUserMedia}},MediaRecorder}),{native:false,microphone:false,recording:false});
 assert.deepEqual(browserVoiceCapabilities({isSecureContext:true}),{native:false,microphone:false,recording:false});
});
