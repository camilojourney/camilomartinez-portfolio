/** The name and the one-sentence claim at the top of the home and Work pages. One owner for both heroes. */
export default function HeroIntro() {
  return (
    <>
      <h1 id="hero-heading" className="display">
        Camilo Martinez
      </h1>
      <p className="lede mt-6">
        Applied AI engineer in New York. I ship <em>audio and speech ML</em> pipelines and{' '}
        <em>multi-agent systems</em> to production, from research papers to real users.
      </p>
    </>
  )
}
