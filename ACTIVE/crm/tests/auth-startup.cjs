const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(__dirname + '/../auth-startup-20261204a.js', 'utf8');
function fixture() {
  const handlers = {};
  const button = {disabled:true,textContent:''};
  const error = {textContent:''};
  const form = {querySelector:()=>button,addEventListener:(name,fn)=>handlers['form:'+name]=fn};
  const document = {getElementById:id=>id==='loginForm'?form:error,addEventListener:(name,fn)=>handlers[name]=fn};
  const window = {addEventListener:(name,fn)=>handlers[name]=fn};
  vm.runInNewContext(source,{document,window,setTimeout:fn=>handlers.timeout=fn});
  return {handlers,button,error};
}
let f=fixture(), prevented=false;
f.handlers['form:submit']({preventDefault(){prevented=true}});
assert.equal(prevented,true);assert.equal(f.button.disabled,true);
f.handlers.error({target:{tagName:'SCRIPT'}});
assert.match(f.error.textContent,/Не удалось загрузить/);
assert.equal(f.button.disabled,true);
f=fixture();f.handlers['crm:auth-ready']();
assert.equal(f.button.disabled,false);assert.equal(f.button.textContent,'Войти в CRM');
prevented=false;f.handlers['form:submit']({preventDefault(){prevented=true}});
assert.equal(prevented,false);
f.handlers.timeout();assert.equal(f.button.disabled,false);
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
assert.match(html, /id="loginForm" method="post" action="\/api\/auth\/login"/);
assert.ok(html.indexOf('auth-startup-20261204a.js')<html.indexOf('app.login-startup-20261204a.js'));
console.log('PASS blocked native submission before app load, explicit load error, normal login enabled after binding, POST fallback');
