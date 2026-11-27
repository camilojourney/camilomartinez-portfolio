'use client'
import { useState } from 'react'
import Link from 'next/link'
import board from '@/data/board.json'
import { Picture, Repo } from './BoardProject'
import { useSignalWave } from './useSignalWave'
import { INITIAL_BLOCH_STATE, entangledTips } from '@/lib/quantum-bloch'
import { MAILTO, GITHUB, LINKEDIN } from '@/lib/site'

export default function BoardHome() {
  const c=board.copy
  const [index,pick]=useState(0)
  const stage=c.stages[index]
  // Where each sphere's vector points before the page starts turning them: all different, one shared state.
  const tips=entangledTips(INITIAL_BLOCH_STATE,c.stages.length)
  const {pathRef,svgRef,railRef,sigRef,nodeRefs,hover}=useSignalWave(index)
  return <section className="board-home" aria-label="Stage path">
    <div className="bh-intro"><div><h1 className="display">{c.name}</h1><p className="lede">{c.lede.split(/(<em>.*?<\/em>)/).map((s,i)=>s.startsWith('<em>')?<em key={i}>{s.slice(4,-5)}</em>:s)}</p></div><div><h2 className="title-lg">{c.headline}</h2><p className="body-muted mt-3">{c.pitch}</p></div></div>
    <p className="board-kicker path-label">{c.pathLabel}</p>
    <div className="board-path" ref={pathRef}><svg ref={svgRef} aria-hidden="true" className="bp-wave"><path ref={railRef} className="rail"/><path ref={sigRef} className="signal"/></svg>
    <ol aria-label={c.pathLabel}>{c.stages.map((s,i)=><li key={s.id}><button type="button" aria-pressed={index===i} onClick={()=>pick(index===i?-1:i)} onPointerEnter={()=>hover(i)} onPointerLeave={()=>hover(-1)}>
      <span className="b-node" aria-hidden="true" ref={el=>{nodeRefs.current[i]=el}}><svg viewBox="-42 -42 84 84" fill="none" stroke="currentColor"><circle r="40" fill="rgb(var(--page))"/><g opacity=".55"><ellipse rx="40" ry="11.2"/><ellipse rx="11.2" ry="40"/><path d="M0 -40V40" strokeDasharray="2 3"/></g><path data-vec d={`M0 0L${tips[i]!.x.toFixed(1)} ${tips[i]!.y.toFixed(1)}`} strokeWidth="2"/><circle data-tip cx={tips[i]!.x.toFixed(1)} cy={tips[i]!.y.toFixed(1)} r="3.4" fill="currentColor"/></svg></span>
      <span className="b-label">{s.label}</span><span className="b-stuck">{s.stuck}</span><span className="b-action">{s.action}</span></button></li>)}</ol></div>
    <div className="bh-detail" aria-live="polite">{stage?<><div><p className="board-kicker">{stage.label}</p><h3 className="title-lg">{stage.stuck}</h3><p><b>{c.howLabel}. </b>{stage.how}</p><Link className="bp-link" href="/projects">{c.browseLabel}</Link></div>
    <ul className="stage-cards">{stage.projects.map(id=>{const p=board.projects.find(x=>x.id===id)!;return <li key={id}><Picture project={p}/><strong>{p.title}</strong><p><span>{p.dates} · </span>{p.promise}</p><div><Link className="bp-link" href={'/projects/'+p.slug}>{c.openLabel}</Link> <Repo project={p}/></div></li>})}</ul></>:<p>{c.idleHint}</p>}</div>
    <div className="bp-actions"><a className="btn-primary" href={MAILTO}>{stage?.button||c.idleButton}</a><a className="btn-secondary" href={LINKEDIN}>LinkedIn</a><a className="btn-secondary" href={GITHUB}>GitHub</a></div><p className="caption mt-4">{c.caption} · {c.captionTail}</p>
  </section>
}
