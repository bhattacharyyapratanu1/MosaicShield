
import { useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ShieldCheck,
  ScanEye,
  Video,
  FileText,
  LockKeyhole,
  Sparkles,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react'
import Intro from './Intro'
import Workspace from './Workspace'
import './App.css'

const features = [
  {
    number: '01',
    icon: ScanEye,
    title: 'Image protection',
    description:
      'Understand what your images might reveal. Identify sensitive visual information and review protection recommendations.',
    tag: 'VISUAL PRIVACY',
    mascot: '/bear-text.png',
    mascotAlt: 'Headphones bear mascot',
    mascotClass: 'feature-mascot-headphones',
  },
  {
    number: '02',
    icon: Video,
    title: 'Video protection',
    description:
      'Explore video privacy analysis with timestamp-based findings, frame previews and contextual warnings.',
    tag: 'FRAME BY FRAME',
    mascot: '/bear-image.png',
    mascotAlt: 'Blue-bow girl bear mascot',
    mascotClass: 'feature-mascot-girl',
  },
  {
    number: '03',
    icon: FileText,
    title: 'Text protection',
    description:
      'Review potentially sensitive information in text before sharing it with others.',
    tag: 'TEXT PRIVACY',
    mascot: '/bear-video.png',
    mascotAlt: 'Green-cap bear mascot',
    mascotClass: 'feature-mascot-cap',
  },
]

const principles = [
  {
    number: '01',
    title: 'Your originals stay untouched.',
    description: 'Your original media remains unchanged.',
  },
  {
    number: '02',
    title: 'You stay in control.',
    description: 'Protection actions require your approval.',
  },
  {
    number: '03',
    title: 'No hidden transfers.',
    description: 'Media transfers are explained before processing.',
  },
  {
    number: '04',
    title: 'Privacy beyond the session.',
    description: 'No persistent scan history is retained.',
  },
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [showWorkspace, setShowWorkspace] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  const openWorkspace = () => {
    closeMenu()
    setShowWorkspace(true)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const returnToWebsite = () => {
    setShowWorkspace(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (showWorkspace) {
    return (
      <>
        <Workspace />
        <button
          type="button"
          onClick={returnToWebsite}
          aria-label="Return to MosaicShield website"
          style={{
            position: 'fixed',
            top: '18px',
            right: '24px',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 16px',
            border: '1px solid rgba(35, 69, 54, 0.18)',
            borderRadius: '999px',
            background: '#F2EBDD',
            color: '#234536',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 18px rgba(0, 0, 0, 0.08)',
          }}
        >
          <ArrowLeft size={15} />
          Back to website
        </button>
      </>
    )
  }

  return (
    <>
      <Intro />

      <main className="site-shell">
        <nav className="navbar">
          <a href="#home" className="brand" onClick={closeMenu}>
            <span className="brand-symbol">
              <ShieldCheck size={23} strokeWidth={1.8} />
            </span>
            <span>
              Mosaic<span className="brand-light">Shield</span>
            </span>
          </a>

          <button
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
            <a href="#how-it-works" onClick={closeMenu}>How it works</a>
            <a href="#features" onClick={closeMenu}>Features</a>
            <a href="#privacy" onClick={closeMenu}>Our principles</a>
            <a href="#assistant" onClick={closeMenu}>MosaicGuard</a>
          </div>

          <button type="button" className="nav-cta" onClick={openWorkspace}>
            Explore MosaicShield <ArrowUpRight size={16} />
          </button>
        </nav>

        <section className="hero-section" id="home">
          <div className="hero-background-orb orb-one" />
          <div className="hero-background-orb orb-two" />

          <div className="hero-content">
            <div className="eyebrow">
              <span className="status-dot" />
              YOUR PERSONAL AI PRIVACY COPILOT
            </div>

            <h1>
              Share your life.
              <br />
              <span className="hero-heading-accent">
                Not your privacy.
              </span>
            </h1>

            <p className="hero-description">
              Before your moments reach the world, understand what they reveal.
              MosaicShield helps you discover sensitive information and make
              informed decisions about what you share.
            </p>

            <div className="hero-actions">
              <button type="button" className="primary-button" onClick={openWorkspace}>
                Explore protection <ArrowUpRight size={18} />
              </button>
              <a href="#how-it-works" className="secondary-button">
                Discover how it works <ArrowDown size={17} />
              </a>
            </div>

            <div className="hero-trust">
              <div className="trust-icon">
                <LockKeyhole size={16} />
              </div>
              <span>Privacy first. Your decisions always.</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-glow" />
            <div className="visual-orbit orbit-outer" />
            <div className="visual-orbit orbit-inner" />

            <div className="shield-visual">
              <div className="shield-glass">
                <div className="shield-inner-ring" />
                <ShieldCheck size={72} className="shield-icon" />
              </div>
              <Sparkles className="shield-spark spark-a" size={20} />
              <Sparkles className="shield-spark spark-b" size={16} />
            </div>

            <div className="floating-card card-top">
              <span className="floating-card-icon">
                <ScanEye size={19} />
              </span>
              <span>
                <strong>Privacy protected</strong>
                <small>Visual information</small>
              </span>
            </div>

            <div className="floating-card card-bottom">
              <span className="floating-card-icon green-icon">
                <LockKeyhole size={19} />
              </span>
              <span>
                <strong>Your content, your choice</strong>
                <small>Always in control</small>
              </span>
            </div>

            <div className="visual-caption">
              <span className="caption-line" />
              PRIVACY BY DESIGN
            </div>
          </div>

          <div className="hero-bottom-label">
            <span>01 / A MORE THOUGHTFUL WAY TO SHARE</span>
            <span>SCROLL TO EXPLORE ↓</span>
          </div>
        </section>

        <section className="intro-section" id="how-it-works">
          <div className="section-kicker">THE IDEA BEHIND MOSAICSHIELD</div>

          <div className="intro-grid">
            <h2>
              Your content tells a story.
              <span> Make sure it tells only what you intend.</span>
            </h2>

            <div className="intro-copy">
              <p>
                A photograph can reveal more than its subject. A video can
                contain details you never noticed. Even a simple message can
                carry information you did not mean to share.
              </p>
              <p>
                MosaicShield is designed to help you recognise those details,
                understand the risks and stay in control of your content.
              </p>
            </div>
          </div>

          <div className="process-strip">
            <div className="process-step">
              <span>01</span>
              <strong>Bring your content</strong>
              <small>Image, video or text</small>
            </div>
            <ArrowRight className="process-arrow" size={20} />
            <div className="process-step">
              <span>02</span>
              <strong>Understand the risks</strong>
              <small>Review identified findings</small>
            </div>
            <ArrowRight className="process-arrow" size={20} />
            <div className="process-step">
              <span>03</span>
              <strong>Choose your protection</strong>
              <small>You remain in control</small>
            </div>
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="section-heading-row">
            <h2>
              Privacy deserves
              <br />
              <span>more than an afterthought.</span>
            </h2>
            <p>
              Different formats. Different risks.
              <br />
              One thoughtful protection experience.
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon

              return (
                <article className="feature-card" key={feature.number}>
                  <img
                    className={`feature-mascot ${feature.mascotClass}`}
                    src={feature.mascot}
                    alt={feature.mascotAlt}
                    draggable="false"
                  />

                  <div className="feature-card-top">
                    <span className="feature-number">{feature.number}</span>
                    <span className="feature-icon">
                      <Icon size={23} />
                    </span>
                  </div>

                  <span className="feature-tag">{feature.tag}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>

                  <button
                    type="button"
                    className="feature-link"
                    onClick={openWorkspace}
                  >
                    Explore this feature <ArrowUpRight size={17} />
                  </button>
                </article>
              )
            })}
          </div>
        </section>

        <section className="assistant-section" id="assistant">
          <div className="assistant-visual">
            <div className="assistant-ring ring-one" />
            <div className="assistant-ring ring-two" />
            <div className="assistant-core">
              <Sparkles size={44} strokeWidth={1.3} />
            </div>
            <div className="assistant-orbit-dot dot-one" />
            <div className="assistant-orbit-dot dot-two" />
            <div className="assistant-orbit-dot dot-three" />
          </div>

          <div className="assistant-content">
            <div className="section-kicker">MEET YOUR PRIVACY COMPANION</div>
            <h2>
              Meet <span>MosaicGuard.</span>
            </h2>
            <p>
              Not just a warning. A companion that helps you understand why
              something matters, what your options are and what to consider
              before sharing.
            </p>

            <div className="assistant-points">
              <div><CheckCircle2 size={17} /> Contextual explanations</div>
              <div><CheckCircle2 size={17} /> Clear protection suggestions</div>
              <div><CheckCircle2 size={17} /> You make the final decision</div>
            </div>
          </div>
        </section>

        <section className="privacy-section" id="privacy">
          <div className="privacy-heading">
            <div className="section-kicker">BUILT AROUND YOUR TRUST</div>
            <h2>
              Privacy isn't a feature.
              <span> It's the foundation.</span>
            </h2>
            <p>
              A privacy tool should respect the very thing it promises to
              protect. These principles guide the MosaicShield experience.
            </p>
          </div>

          <div className="principles-list">
            {principles.map((principle) => (
              <article className="principle-item" key={principle.number}>
                <div className="principle-number">
                  {principle.number}
                </div>

                <div className="principle-copy">
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </div>

                <div className="principle-check">
                  <CheckCircle2 size={19} strokeWidth={1.8} />
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="final-cta">
          <div className="cta-decoration">
            <ShieldCheck size={48} strokeWidth={1.1} />
          </div>
          <div className="section-kicker">
            A LITTLE MORE AWARENESS. A LOT MORE CONTROL.
          </div>
          <h2>
            Share with confidence.
            <br />
            <span>Stay in control.</span>
          </h2>
          <p>
            Your moments belong to you. Make every decision about sharing
            an informed one.
          </p>
          <button
            type="button"
            className="primary-button cta-button"
            onClick={openWorkspace}
          >
            Enter MosaicShield <ArrowUpRight size={18} />
          </button>
        </section>

        <footer className="footer">
          <a href="#home" className="brand footer-brand">
            <span className="brand-symbol">
              <ShieldCheck size={21} />
            </span>
            <span>
              Mosaic<span className="brand-light">Shield</span>
            </span>
          </a>
          <p>Share your life, not your privacy.</p>
          <span className="footer-note">
            A PRIVACY-FIRST EXPERIENCE · 2026
          </span>
        </footer>
      </main>
    </>
  )
}

export default App
