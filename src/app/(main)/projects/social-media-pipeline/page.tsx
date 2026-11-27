'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { CaseStudy, CaseStudyCta, CaseStudyHeader, CaseStudySection, TechList } from '@/components/projects/case-study'

interface Example {
  title: string
  raw: string
  outputs: {
    tweet?: string
    thread?: string[]
    captions?: string[]
    reel?: string
    spanish?: string
  }
}

const examples: Example[] = [
  {
    title: 'Personal insight to tweet',
    raw: "been thinking about this whole AI thing and honestly its kinda scary but also exciting like we're literally living through a revolution but most people don't realize it yet. the speed of change is insane",
    outputs: {
      tweet:
        "Been thinking about this whole AI thing.\n\nHonestly? It's scary but exciting.\n\nWe're literally living through a revolution, but most people don't realize it yet.\n\nThe speed of change is insane.",
      captions: [
        "We're living through an AI revolution\nMost people don't even realize it\nThe speed of change is unprecedented",
        'Sometimes the most profound changes\nhappen so gradually we barely notice\nUntil suddenly, everything is different',
        'Are you aware you\'re witnessing history?\nHow has AI already changed your daily life?',
      ],
    },
  },
  {
    title: 'Long thought to thread',
    raw: "I've been studying successful entrepreneurs for years and noticed something interesting. Most people think success comes from having the perfect idea or being the smartest person in the room. But that's not what I've observed. The entrepreneurs who actually make it have one thing in common: they're obsessed with solving real problems for real people. They don't fall in love with their solutions, they fall in love with the problems. This mindset shift changes everything about how you approach business.",
    outputs: {
      thread: [
        "I've studied successful entrepreneurs for years and noticed something counterintuitive:\n\nIt's not about having the perfect idea or being the smartest person.\n\nHere's what actually separates those who make it:",
        "1/ The entrepreneurs who succeed are obsessed with solving real problems for real people.\n\nThey don't fall in love with their solutions.",
        '2/ They fall in love with the problems.\n\nThis simple mindset shift changes everything about how you approach business.',
        "When you're obsessed with problems, you stay flexible with solutions.\n\nWhen you're obsessed with solutions, you become blind to better alternatives.",
      ],
      reel:
        "ACT I: The hook\nMost entrepreneurs get this backwards.\n\nACT II: Value proposition\nStudying successful founders revealed a counterintuitive pattern.\n\nACT III: Key content\nThe entrepreneurs who actually make it aren't obsessed with their solutions. They're obsessed with solving real problems for real people. They fall in love with the problems, not their answers. This mindset shift changes everything because when you're obsessed with problems, you stay flexible with solutions. When you're obsessed with solutions, you become blind to better alternatives.\n\nACT IV: Call to action\nWhat problem are you obsessed with solving?",
    },
  },
  {
    title: 'Technical insight to multi-format',
    raw: "Just realized something about code reviews. Everyone talks about catching bugs but the real value is knowledge transfer. When a senior dev reviews junior code, both people learn. The junior learns better patterns, the senior learns about new approaches and different perspectives. It's not just quality control, it's collaborative learning.",
    outputs: {
      tweet:
        "Just realized something about code reviews.\n\nEveryone talks about catching bugs, but the real value is knowledge transfer.\n\nSenior devs learn new perspectives.\nJunior devs learn better patterns.\n\nIt's collaborative learning, not just quality control.",
      spanish:
        'Acabo de darme cuenta de algo sobre las revisiones de código.\n\nTodos hablan de encontrar errores, pero el verdadero valor es la transferencia de conocimiento.\n\nLos desarrolladores senior aprenden nuevas perspectivas.\nLos junior aprenden mejores patrones.\n\nEs aprendizaje colaborativo, no solo control de calidad.',
      reel:
        "ACT I: The hook\nCode reviews aren't what you think.\n\nACT II: Value proposition\nEveryone focuses on bug catching, but that's missing the point.\n\nACT III: Key content\nThe real magic happens in knowledge transfer. When a senior developer reviews junior code, both people learn something valuable. The junior developer learns better patterns and practices. The senior developer learns about fresh approaches and different perspectives. It transforms from quality control into collaborative learning.\n\nACT IV: Call to action\nWhat's the most valuable thing you've learned from a code review?",
    },
  },
]

const features = [
  ['Choose formats', 'Select the platforms for a draft before generating posts.'],
  ['Review text', 'Read each generated draft before deciding whether to use it.'],
  ['Copy a draft', 'Copy the text for a selected platform. Nothing is posted from the composer.'],
] as const

function Output({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <p className="caption mb-2 text-xs font-medium uppercase tracking-wide">{label}</p>
      {children}
    </div>
  )
}

export default function SocialMediaPipelineProjectPage() {
  const [activeExample, setActiveExample] = useState(0)
  const active = examples[activeExample] ?? examples[0]
  if (!active) return null

  return (
    <CaseStudy>
      <CaseStudyHeader
        status="Portfolio tool"
        title="Social Media Pipeline"
        lede="Write one thought, choose your platforms and review the resulting drafts. The composer does not publish posts."
        facts={[
          ['Input', 'One raw thought'],
          ['Output', 'Tweets, threads, reel scripts, captions, Spanish'],
          ['Stack', 'Next.js, TypeScript, Groq'],
        ]}
        actions={
          <>
            <Link href="/apps/social-media-pipeline" className="btn-primary">
              View live app
            </Link>
            <a
              href="https://github.com/camilojourney/camilomartinez-portfolio"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              GitHub repository
            </a>
          </>
        }
      />

      <figure className="thumb thumb-contain mt-10 aspect-[2/1] md:mt-14">
        <Image
          src="/images/projects/social-media-pipeline.png"
          alt="Empty composer with example prompts and platform choices"
          fill
          sizes="(min-width: 1280px) 72rem, 100vw"
          className="object-contain"
          priority
        />
      </figure>

      <p className="caption mt-3">The running composer with its built-in examples. No prompt was submitted.</p>

      {/* The examples below are stored in the page, not generated on demand. */}
      <section className="border-b border-line py-10 md:py-14" aria-labelledby="examples-heading">
        <div className="grid gap-4 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-4">
            <h2 id="examples-heading" className="title-md">
              The transformation
            </h2>
            <p className="body-muted mt-2 text-[0.9375rem]">Choose a saved example to compare the original thought with its sample outputs.</p>
            <div className="mt-5 flex flex-col gap-2" role="tablist" aria-label="Examples">
              {examples.map((example, index) => {
                const selected = activeExample === index
                return (
                  <button
                    key={example.title}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveExample(index)}
                    className={`min-h-11 rounded-md border px-4 py-2 text-left text-sm font-medium transition-colors ${
                      selected ? 'border-ink bg-ink text-page' : 'border-line-strong text-ink hover:border-ink'
                    }`}
                  >
                    {example.title}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid gap-6 md:col-span-8 lg:grid-cols-2" role="tabpanel">
            <div className="panel p-5">
              <p className="caption mb-2 text-xs font-medium uppercase tracking-wide">Raw input</p>
              <p className="text-[0.9375rem] italic leading-relaxed text-ink">&ldquo;{active.raw}&rdquo;</p>
              <p className="caption mt-3 text-xs">{active.raw.length} characters</p>
            </div>

            <div className="panel p-5">
              {active.outputs.thread ? (
                <Output label="X thread">
                  <ol className="space-y-2">
                    {active.outputs.thread.map((tweet, i) => (
                      <li key={i} className="whitespace-pre-wrap rounded-md bg-surface-2 p-3 text-sm leading-relaxed text-ink">
                        {tweet}
                      </li>
                    ))}
                  </ol>
                </Output>
              ) : (
                <Output label="Optimized tweet">
                  <p className="whitespace-pre-wrap rounded-md bg-surface-2 p-3 text-sm leading-relaxed text-ink">{active.outputs.tweet}</p>
                </Output>
              )}

              {active.outputs.reel && (
                <Output label="Instagram reel script">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">{active.outputs.reel}</pre>
                </Output>
              )}

              {active.outputs.captions && (
                <Output label="Caption variations">
                  <ol className="space-y-2">
                    {active.outputs.captions.map((caption, i) => (
                      <li key={i} className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                        <span className="font-semibold">Option {i + 1}.</span> {caption}
                      </li>
                    ))}
                  </ol>
                </Output>
              )}

              {active.outputs.spanish && (
                <Output label="Spanish translation">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink" lang="es">
                    {active.outputs.spanish}
                  </p>
                </Output>
              )}
            </div>
          </div>
        </div>
      </section>

      <CaseStudySection title="Technical features" id="features">
        <dl className="not-prose row-list">
          {features.map(([name, detail]) => (
            <div key={name} className="grid gap-1 py-3 sm:grid-cols-12 sm:gap-6">
              <dt className="text-[0.9375rem] font-semibold text-ink sm:col-span-4">{name}</dt>
              <dd className="text-[0.9375rem] text-muted sm:col-span-8">{detail}</dd>
            </div>
          ))}
        </dl>
      </CaseStudySection>

      <CaseStudySection title="Built with" id="stack">
        <TechList items={['Next.js', 'Groq', 'TypeScript']} />
      </CaseStudySection>

      <CaseStudyCta
        title="Use the composer"
        body="Choose a platform, review the draft and copy the text you want to keep."
        href="/apps/social-media-pipeline"
        label="Open composer"
        secondary={{ href: 'https://github.com/camilojourney/camilomartinez-portfolio', label: 'Read the source' }}
      />
    </CaseStudy>
  )
}
