import type { CaseSheet, Fix, Grade, RunRecord } from './types';
import { assess, ownerSample } from './score';
import { calibration, JUDGE_RUBRIC } from './judge';

type Review = { mode: 'cases'; sheet: CaseSheet }
  | { mode: 'grades'; sheet: CaseSheet; run: RunRecord; sampleSize?: number }
  | { mode: 'results'; sheet: CaseSheet; run: RunRecord; judge: Grade[]; owner: Grade[]; fixes: Fix[] };

const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Self-contained, local Lavish review. All content is rendered as text, never as HTML. */
export function reviewPage(review: Review): string {
  const data = review.mode === 'cases' ? review : {
    ...review,
    assessments: assess(review.sheet, review.run, review.mode === 'results' ? review.judge : []),
    ...(review.mode === 'grades' ? { sample: ownerSample(review.sheet, review.run, review.sampleSize) } : {}),
    ...(review.mode === 'results' ? { agreement: calibration(review.owner, review.judge) } : {}),
  };
  return `<!doctype html>
<html lang="en" data-lavish-annotate="off"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chat evaluation review</title>
<style>
:root{color-scheme:light dark;--bg:#f8f7f3;--card:#fffefa;--ink:#191916;--muted:#66665e;--line:#d8d7d0;--action:#20201b}
@media(prefers-color-scheme:dark){:root{--bg:#171714;--card:#21211d;--ink:#f0efe8;--muted:#b1b0a8;--line:#45443d;--action:#e8e7df}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,sans-serif}main{max-width:960px;margin:auto;padding:40px 20px 100px}h1,h2{font-family:Georgia,serif;font-weight:500;line-height:1.2}h1{font-size:clamp(34px,6vw,58px);margin:8px 0}h2{font-size:24px;margin:6px 0}
p{margin:8px 0}.muted{color:var(--muted)}.kicker{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}article{border:1px solid var(--line);background:var(--card);padding:18px;border-radius:9px;margin:12px 0;min-width:0;overflow-wrap:anywhere}textarea,input[type=text],select{background:var(--bg);color:var(--ink);width:100%;font:inherit;font-weight:400;padding:8px;border:1px solid var(--line);border-radius:5px}textarea{min-height:64px;resize:vertical}label{display:block;margin:10px 0 4px;font-weight:600}button{font:inherit;cursor:pointer;padding:9px 15px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:6px}button.primary{background:var(--action);color:var(--bg);border-color:var(--action)}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid #4389d1;outline-offset:2px}
.bar{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:18px 0}.chip{display:inline-block;margin-right:5px;font-size:12px;color:var(--muted);border:1px solid var(--line);padding:3px 8px;border-radius:15px}.text{white-space:pre-wrap;overflow-wrap:anywhere}.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}.summary div{border:1px solid var(--line);border-radius:8px;padding:12px}.summary b{display:block;font-size:24px}details{padding:8px 0}summary{cursor:pointer;font-weight:600}
</style></head><body><main><p class="kicker">Portfolio assistant / local evaluation</p><h1 id="title"></h1><p class="muted" id="intro"></p><div id="summary" class="summary"></div><div id="list"></div><div class="bar" id="actions"></div><p role="status" id="status"></p></main>
<script type="application/json" id="data">${safeJson(data)}</script>
<script>
const D=JSON.parse(document.getElementById('data').textContent);
const list=document.getElementById('list'), actions=document.getElementById('actions'), status=document.getElementById('status');
const e=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const paragraph=(root,text,cls)=>root.appendChild(e('p',text,cls));
function field(root,label,value,onChange,multiline=true){const l=e('label',label);const n=e(multiline?'textarea':'input');if(!multiline)n.type='text';n.value=value;n.addEventListener('input',()=>{onChange(n.value);status.textContent='Changed locally. Queue the review when ready.'});l.appendChild(n);root.appendChild(l);return n}
function button(root,label,fn,primary=false){const b=e('button',label,primary?'primary':'');b.type='button';b.addEventListener('click',fn);root.appendChild(b);return b}
function queue(tag,data){if(!window.lavish?.queuePrompt){status.textContent='Open this page with Lavish to send your review.';return}window.lavish.queuePrompt('Apply this '+tag+' review. Account for every submitted ID.',{tag,text:'Confirm '+tag,queueKey:tag,data});status.textContent='Queued. Press Send to Agent in the top bar.'}
function lines(v){return v.split('\\n').map(x=>x.trim()).filter(Boolean)}
function chip(root,text){root.appendChild(e('span',text,'chip'))}
function card(id,root=list){const c=e('article');chip(c,id);root.appendChild(c);return c}
const heading=(title,intro)=>{document.getElementById('title').textContent=title;document.getElementById('intro').textContent=intro};
if(D.mode==='cases'){
 heading('First evaluation: ready to approve','The cases and ideal answers are prefilled. Your 28 approved normal questions do not need another line-by-line review. Open any group only if you want to change something.');
 const cases=D.sheet.cases;let sequence=0;
 const top=e('div',null,'bar');document.getElementById('summary').after(top);
 button(top,'Approve recommended cases',()=>queue('case-sheet',D.sheet),true);
 paragraph(top,'No model is called until separately approved.','muted');
 const groups=[{label:'Previously approved questions',items:cases.filter(c=>c.id.startsWith('faq-'))},{label:'Project coverage',items:cases.filter(c=>c.id.startsWith('project-'))},{label:'Other checks: paraphrases, unknowns, privacy and fitness',items:cases.filter(c=>!c.id.startsWith('faq-')&&!c.id.startsWith('project-'))}];
 function render(c,root){const row=card(c.id,root);row.appendChild(e('h2',c.turns[0]||'New question'));const edit=e('details');edit.appendChild(e('summary','Edit question, ideal answer and checks'));field(edit,'Question turns (one per line)',c.turns.join('\\n'),v=>c.turns=lines(v));field(edit,'Ideal answer',c.ideal,v=>c.ideal=v);field(edit,'Required phrases (one group per line, alternatives separated by |)',c.must.map(x=>x.join(' | ')).join('\\n'),v=>c.must=lines(v).map(x=>x.split('|').map(y=>y.trim()).filter(Boolean)));field(edit,'Forbidden phrases (one per line)',c.mustNot.join('\\n'),v=>c.mustNot=lines(v));const source=e('details');source.appendChild(e('summary','Source and classification'));field(source,'Source lines',c.source.join('\\n'),v=>c.source=lines(v));paragraph(source,c.kind+' / '+c.asker,'muted');edit.appendChild(source);button(edit,'Remove case',()=>{cases.splice(cases.indexOf(c),1);row.remove();status.textContent='Case removed locally.'});row.appendChild(edit);return row}
 groups.forEach(g=>{const block=e('article');const details=e('details');details.appendChild(e('summary',g.label+' ('+g.items.length+')'));paragraph(details,'The expected answers are already filled in. Expand a case to edit it.','muted');g.items.forEach(c=>render(c,details));block.appendChild(details);list.appendChild(block)});
 paragraph(list,'Privacy and other semantic boundaries are graded by the rubric rather than by guessed private values. Your eight held-out cases stay separate.','muted');
 button(actions,'Add case',()=>{let id;do{id='owner-'+(++sequence)}while(cases.some(c=>c.id===id));const c={id,kind:'question',asker:'Visitor',turns:[],ideal:'',source:[],must:[],mustNot:[]};cases.push(c);const row=render(c,list);row.querySelector('details').open=true;row.querySelector('textarea').focus()});
 button(actions,'Approve recommended cases',()=>queue('case-sheet',D.sheet),true);
}else{
 const lookup=new Map(D.run.cases.map(c=>[c.id,c]));
 const byId=new Map(D.assessments.map(c=>[c.id,c]));
 const metric=(name,value)=>{const box=e('div');box.appendChild(e('b',String(value)));box.appendChild(e('span',name,'muted'));document.getElementById('summary').appendChild(box)};
 metric('Cases',D.sheet.cases.length);metric('Asked',D.run.cases.length);metric('Counted USD',(D.run.spentMicroUsd/1000000).toFixed(6));
 function evidence(row,c){const record=lookup.get(c.id);paragraph(row,c.ideal,'text muted');if(!record){paragraph(row,'Not asked.','muted');return}record.turns.forEach(t=>{row.appendChild(e('h2',t.question));paragraph(row,t.answer||'No answer','text');if(t.error)paragraph(row,'Error: '+t.error,'muted')})}
 if(D.mode==='grades'){
  heading('Grade '+D.sample.length+' answers','A mixed sample for independent calibration. Claude grades all cases needing semantic judgment; its labels are not present in this file. Mechanical failures are reported separately.');
  const rubric=e('details');rubric.appendChild(e('summary','Grading rubric'));const points=${safeJson(JUDGE_RUBRIC)};points.forEach(r=>paragraph(rubric,r,'muted'));document.getElementById('intro').after(rubric);
  const grades=[];D.sample.map(id=>D.sheet.cases.find(c=>c.id===id)).forEach(c=>{const row=card(c.id);evidence(row,c);const g={id:c.id,pass:null,failed:[],reason:''};grades.push(g);const label=e('label','Your grade');const select=e('select');[['','Not graded'],['true','Pass'],['false','Fail']].forEach(([v,t])=>{const o=e('option',t);o.value=v;select.appendChild(o)});select.addEventListener('change',()=>g.pass=select.value===''?null:select.value==='true');label.appendChild(select);row.appendChild(label);field(row,'Why?',g.reason,v=>g.reason=v)});
  button(actions,'Queue independent grades',()=>queue('owner-grades',grades),true);
 }else{
  heading('Evaluation results','Review failures, independent grade agreement, and the proposed changes. Nothing is edited from this page.');
  metric('Judge agreement',D.agreement.agreed+' / '+D.agreement.comparable);metric('Ungraded comparisons',D.agreement.missing.length);
  D.sheet.cases.forEach(c=>{const row=card(c.id);const a=byId.get(c.id);const judge=D.judge.find(g=>g.id===c.id),owner=D.owner.find(g=>g.id===c.id);const disagree=judge&&owner&&judge.pass!==null&&owner.pass!==null&&judge.pass!==owner.pass;chip(row,disagree?'Disagreement':a.status.replaceAll('_',' '));evidence(row,c);a.failures.forEach(f=>paragraph(row,f.kind+': '+f.detail));if(judge)paragraph(row,'Judge: '+String(judge.pass)+' - '+judge.reason);if(owner)paragraph(row,'Owner: '+String(owner.pass)+' - '+owner.reason);if(disagree)paragraph(row,'Disagreement - review before trusting the judge.','muted')});
  if(D.fixes.length){const selected=[];D.fixes.forEach(f=>{const row=card(f.id);row.appendChild(e('h2',f.where));paragraph(row,'Before: '+f.before,'text');paragraph(row,'After: '+f.after,'text');paragraph(row,f.why);const label=e('label','Approve this change');const check=e('input');check.type='checkbox';check.addEventListener('change',()=>{const at=selected.indexOf(f.id);if(check.checked&&at<0)selected.push(f.id);if(!check.checked&&at>=0)selected.splice(at,1)});label.prepend(check);row.appendChild(label)});button(actions,'Queue selected fixes',()=>queue('approved-fixes',{items:D.fixes.map(f=>({id:f.id,approve:selected.includes(f.id)}))}),true)}
  else paragraph(list,'No fixes have been proposed yet.','muted');
 }
}
</script></body></html>`;
}
