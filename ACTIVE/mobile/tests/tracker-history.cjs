const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const root=__dirname+'/../../..';
const catalog=JSON.parse(fs.readFileSync(__dirname+'/../src/data/trackerTaskNames.json'));
const tasks=JSON.parse(fs.readFileSync(root+'/ACTIVE/miniapp/src/data/tasks.js','utf8').replace(/^export const PROGRAM_TASKS\s*=\s*/, ''));
for(const [level,weeks] of Object.entries(tasks)) weeks.forEach((week,w)=>{for(const [skill,items] of Object.entries(week))items.forEach((title,i)=>assert.equal(catalog[`${level}:${w+1}:${skill}:${i}`],title))});
const html=fs.readFileSync(root+'/ACTIVE/miniapp.html','utf8');
const script=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('const PROGRAM_CONTENT ='));
const ast=ts.createSourceFile('mini.js',script,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
function node(tag){return {tag,children:[],dataset:{},style:{},open:false,appendChild(x){this.children.push(x)},replaceChildren(){this.children=[]}}}
const container=node('section'),roots={};const context={TRACKER_TASK_NAMES:catalog,document:{getElementById:id=>id==='sc-tracker'?container:container.children.find(x=>x.id===id),createElement:node}};
for(const n of ast.statements)if(ts.isFunctionDeclaration(n)&&['trackerHistoryName','renderTrackerHistory'].includes(n.name.text))vm.runInNewContext(n.getText(ast),context);
const records=[{date:'2026-07-01',habits:{daily:{azkar_e:false},tasks:{0:true,'Б:2:III:0':false,'<img>':true}}}];
const before=JSON.stringify(records);context.renderTrackerHistory(records);const history=container.children[0];history.open=true;context.renderTrackerHistory(records);
assert.equal(container.children.length,1);assert.equal(history.open,true);
const lines=history.children[1].children.slice(1).map(x=>x.textContent);
assert.equal(lines.length,4);assert.match(lines[0],/○ Снято.*Вечерние азкары/);assert.match(lines[1],/Задание 1.*урок не сохранён/);assert.match(lines[2],/○ Снято.*фитр/);assert.match(lines[3],/название недоступно/);
assert.ok(lines.every(x=>!x.includes('tasks:')&&!x.includes('daily:')));
const identities=history.children[1].children.slice(1).map(x=>`${x.dataset.bucket}:${x.dataset.key}:${x.dataset.checked}`);
assert.deepEqual(identities,['daily:azkar_e:false','tasks:0:true','tasks:Б:2:III:0:false','tasks:<img>:true']);
assert.equal(JSON.stringify(records),before);

console.log('PASS complete read-only history retains false, scoped/legacy task identity, unknown keys, reopen state and full task catalogue parity');
