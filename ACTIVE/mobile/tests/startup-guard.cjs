const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/startup-guard.html'),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function boot(){
 const nodes={'iq-startup':{style:{}},root:{children:[]},'iq-startup-message':{},'iq-startup-code':{},'iq-startup-retry':{hidden:true}};
 let callback,stopped=false; const listeners={};
 vm.runInNewContext(source,{document:{getElementById:id=>nodes[id]},window:{addEventListener:(name,fn)=>listeners[name]=fn},setInterval:fn=>(callback=fn,1),clearInterval:()=>stopped=true});
 return {nodes,tick(n=1){for(let i=0;i<n&&!stopped;i++)callback()},mount(){nodes.root.children.push({})},error(event){listeners.error(event)},stopped:()=>stopped};
}
test('normal mount hides startup overlay and stops timer',()=>{const b=boot();b.mount();b.tick();assert.equal(b.nodes['iq-startup'].style.display,'none');assert.equal(b.stopped(),true)});
test('WAIT recovers after a late mount without reload',()=>{const b=boot();b.tick(100);assert.equal(b.nodes['iq-startup-code'].textContent,'Код проверки: WAIT');assert.equal(b.stopped(),false);b.tick(200);b.mount();b.tick();assert.equal(b.nodes['iq-startup'].style.display,'none');assert.equal(b.stopped(),true)});
test('unmounted app retains retry and WAIT feedback',()=>{const b=boot();b.tick(500);assert.equal(b.nodes['iq-startup'].style.display,'flex');assert.equal(b.nodes['iq-startup-retry'].hidden,false)});
for(const [name,event,code] of [['resource',{target:{src:'/pwa/_expo/app.js'}},'LOAD'],['runtime',{filename:'/pwa/_expo/app.js',error:{name:'SyntaxError'}},'JS-SyntaxError']])test(name+' error remains visible despite root children',()=>{const b=boot();b.tick(100);b.error(event);b.mount();b.tick(5);assert.equal(b.nodes['iq-startup'].style.display,'flex');assert.equal(b.nodes['iq-startup-code'].textContent,'Код проверки: '+code);assert.equal(b.stopped(),true)});
test('unrelated resource errors do not block recovery',()=>{const b=boot();b.error({target:{src:'/icon.png'}});b.tick(100);b.mount();b.tick();assert.equal(b.nodes['iq-startup'].style.display,'none')});
