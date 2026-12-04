import { expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { runInNewContext } from 'node:vm';
import cv from '../fixtures/block-8.json';

type Entry = { title: string; years: string; promise: string; bullets: string[]; link: string };
type Stage = { label: string; stuck: string; action: string; how: string; button: string; projects: string[] };
type Copy = { order: string[]; projects: Record<string, Entry>; stages: Stage[] } & Record<string, unknown>;
const ids: Record<string, string> = { invoz: 'invoz-4', syncloom: 'syncloom-3', pilaster: 'pilaster-3', fitness: 'fitness-2', 'job-tracker': 'jobtracker-6', elucy: 'elucy-1' };
const slugOf = (id: string) => ({ invoz: 'invoz-ai', fitness: 'fitness-dashboard' }[id] || id);

// The designated local board, not production JSON, owns this acceptance oracle.
export async function verifyBoardView(slug: string, theme: string, axi: (args: string[], input?: string) => string, dir: string) {
  const context = {window: {} as {PORTFOLIO_COPY: Copy; PORTFOLIO_ART: Record<string,string>; HERO_TOKENS:{palettes:{a:Record<string,Record<string,string>>}}}};
  const source = (file:string) => readFileSync(join(dir,file),'utf8');
  for (const file of ['copy.js','art.js','tokens.js']) runInNewContext(source(file),context,{timeout:500});
  const c=context.window.PORTFOLIO_COPY;
  const id=c.order.find(i => slugOf(i) === slug);
  if (!id && !['home','projects'].includes(slug)) return;
  const evaluate = (expression:string) => JSON.parse(axi(['run'], `console.log(JSON.stringify(await page.eval(${expression})));`).trim());
  const text = () => String(evaluate(`()=>document.querySelector('.board-home,.board-view').textContent`)).replace(/\s+/g,' ');
  const checkText = (pageText:string, lines: unknown[]) => {for(const line of lines) expect(pageText).toContain(String(line).replace(/<\/?em>/g,''));};
  const selectors:Record<string,string> = {surface2:'surface-2',lineStrong:'line-strong',accentInk:'accent-ink'};
  const palette=context.window.HERO_TOKENS.palettes.a[theme];
  for(const [key,hex] of Object.entries(palette)) {
    const rgb=hex.slice(1).match(/../g)!.map(s=>parseInt(s,16)).join(' ');
    const actual=evaluate(`()=>getComputedStyle(document.documentElement).getPropertyValue('--${selectors[key]||key}').trim()`);
    expect(actual,key).toBe(rgb);
  }
  if (slug==='home') {
    checkText(text(),[c.name,c.lede,c.headline,c.pitch,c.pathLabel,c.caption,c.captionTail,...c.stages.flatMap(s=>[s.label,s.stuck,s.action])]);
    for (const [n,stage] of c.stages.entries()) {
      evaluate(`async()=>{const b=document.querySelectorAll('.board-path button')[${n}];if(b.getAttribute('aria-pressed')!=='true') b.click();await new Promise(r=>requestAnimationFrame(r));return true}`);
      checkText(text(),[stage.how,stage.button,c.howLabel,c.browseLabel,...stage.projects.flatMap(i=>[c.projects[i].title,c.projects[i].promise])]);
      expect(evaluate(`()=>[...document.querySelectorAll('.stage-cards li strong')].map(x=>x.textContent)`)).toEqual(stage.projects.map(i=>c.projects[i].title));
    }
    evaluate(`async()=>{document.querySelector('.board-path [aria-pressed=true]').click();await new Promise(r=>requestAnimationFrame(r));return true}`);
    checkText(text(),[c.idleButton,c.idleHint]);
    evaluate(`async()=>{document.querySelector('.board-path button').click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return true}`);
    return;
  }
  const expected=id?[id]:c.order;
  // The board owns its six projects, which open the first shelf. The Work page lists other stories after them.
  const scope=id?'.project-study':'.board-shelf [data-board-project]';
  const images=evaluate(`async()=>Promise.all([...document.querySelectorAll('${scope} img')].map(async i=>{await i.decode();return [new URL(i.currentSrc).pathname,i.alt,i.naturalWidth]}))`) as [string,string,number][];
  expect(images).toHaveLength(expected.length);
  for (const [index,k] of expected.entries()) {
    const md=source('projects/'+k+'.md'); const repo=md.match(/^repo: (.+)$/m)![1];
    const src='/images/board/'+k+'.webp'; const alt=context.window.PORTFOLIO_ART[ids[k]].match(/alt="([^"]+)"/)![1];
    expect(images[index].slice(0,2)).toEqual([src,alt]);expect(images[index][2]).toBeGreaterThan(0);expect(existsSync(resolve('public','.'+src))).toBe(true);
    const select=id?'.project-study .repo':`.board-shelf [data-board-project]:nth-child(${index+1}) .repo`;
    expect(evaluate(`()=>[...document.querySelectorAll('${select}')].map(a=>a.href)`)).toEqual(repo==='private'?[]:[repo]);
    const p=c.projects[k]; checkText(text(),[p.title,p.promise,p.years]);
    if(id){
      const fromCV=cv[slug as keyof typeof cv];expect(p.bullets).toEqual(fromCV.bullets);
      checkText(text(),[c.backShelf,c.builtLabel,c.another,...p.bullets,...md.split('---')[2].split('\n').map(l=>l.replace(/^(## |- )/,'').trim()).filter(Boolean)]);
      if(k==='job-tracker') expect(text()).not.toContain(p.link);
      else checkText(text(),[c.seeLabel,p.link]);
    }
  }
  if(!id){checkText(text(),[c.shelfLede,c.shelfTitle,c.shelfKicker,c.openLabel,c.githubLabel]);expect(evaluate(`()=>[...document.querySelectorAll('.board-shelf [data-board-project] h2')].map(n=>n.textContent)`)).toEqual(c.order.map(k=>c.projects[k].title));}
}
