import { Link } from 'react-router'
import { PrimaryButton } from '../components/PrimaryButton'
import { DomainGrid } from '../modules/DomainGrid'
import '../assets/grove.css'

export function WelcomePage() {
  return (
    <>
      <section className="hero" aria-labelledby="welcome-title">
        <div className="hero-copy">
          <h1 id="welcome-title">Little puzzles.<br /><em>Big discoveries.</em></h1>
          <p>Explore different ways to think, one puzzle at a time. There’s room to look closely, try again, and go at your own pace.</p>
          <PrimaryButton to="/roles">Get started</PrimaryButton>
        </div>
        <div className="grove-art" aria-hidden="true">
          <div className="art-tile art-lavender"><i /></div>
          <div className="art-tile art-blue"><i /></div>
          <div className="art-tile art-yellow"><i /></div>
          <div className="art-tile art-pink"><i /></div>
          <span className="art-sparkle">✦</span>
          <span className="art-dot" />
        </div>
      </section>
      <section className="domain-section" aria-labelledby="areas-title">
        <div className="section-heading">
          <div><h2 id="areas-title">Four ways to explore</h2><p>Each area invites a different kind of thinking.</p></div>
          <Link to="/domains">View reasoning areas <span aria-hidden="true">→</span></Link>
        </div>
        <DomainGrid />
      </section>
    </>
  )
}
