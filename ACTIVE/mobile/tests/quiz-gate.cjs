const fs=require('fs'),vm=require('node:vm'),ts=require('typescript');
const path=__dirname+'/../src/screens/LessonDetailScreen.tsx';
const source=fs.readFileSync(path,'utf8');const ast=ts.createSourceFile('Lesson.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let node;function scan(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==='nextQuestion')node=n;ts.forEachChild(n,scan)}scan(ast);
for(const correct of [0,1,2,3]){
 let finishes=0,retries=0;
 const ctx={quizIndex:2,questions:[{},{},{}],correctCount:correct,selectedAnswer:0,answers:[0,1,1],finishStep:()=>{finishes++},startQuiz:()=>{retries++},setQuizIndex(){},setSelectedAnswer(){}};
 vm.runInNewContext(ts.transpileModule('var nextQuestion='+node.initializer.getText(ast),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);ctx.nextQuestion();
 require('node:assert/strict').equal(finishes,correct>=2?1:0);require('node:assert/strict').equal(retries,correct>=2?0:1);
}
require('node:assert/strict').doesNotMatch(source,/availableQuestions.length === 0\) \{\s*await finishStep/);
console.log('PASS failed/incomplete quiz never completes, two-thirds passes, empty quiz fails closed');
