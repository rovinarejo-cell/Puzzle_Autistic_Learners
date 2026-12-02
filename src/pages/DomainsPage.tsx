import { DomainGrid } from '../modules/DomainGrid'

export function DomainsPage() {
  return (
    <section className="content-page">
      <h1>Reasoning areas</h1>
      <p className="intro">Choose an area to start with an introductory puzzle.</p>
      <DomainGrid heading="h2" playable />
    </section>
  )
}
