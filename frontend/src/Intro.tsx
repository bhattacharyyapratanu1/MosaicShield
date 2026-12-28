
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import './Intro.css'

function Intro() {
  const [scrollProgress, setScrollProgress] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    let frame = 0

    const updateProgress = () => {
      cancelAnimationFrame(frame)

      frame = requestAnimationFrame(() => {
        const progress = Math.min(
          Math.max(window.scrollY / window.innerHeight, 0),
          1,
        )

        setScrollProgress(progress)

        // Pause once the video layer has completely moved away.
        if (progress >= 1) {
          videoRef.current?.pause()
        } else if (videoRef.current?.paused) {
          void videoRef.current.play().catch(() => {})
        }
      })
    }

    updateProgress()

    window.addEventListener('scroll', updateProgress, {
      passive: true,
    })

    window.addEventListener('resize', updateProgress)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  const skipIntro = () => {
    window.scrollTo({
      top: window.innerHeight,
      behavior: 'smooth',
    })
  }

  const paperStyle = {
    '--reveal-y': `${scrollProgress * -110}vh`,
    '--reveal-rotate': `${scrollProgress * 12}deg`,
    '--reveal-progress': scrollProgress,
  } as CSSProperties

  return (
    <>
      <div className="intro-scroll-space" aria-hidden="true" />

      <div
        className="intro-screen"
        style={paperStyle}
        aria-label="MosaicShield introduction"
      >
        <video
          ref={videoRef}
          className="intro-video"
          src="/checkvdo.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />

        <div className="intro-vignette" />

        <div className="intro-heading">
          <span className="intro-heading-kicker">
            YOUR PERSONAL AI PRIVACY COPILOT
          </span>

          <h1>
            Mosaic<span>Shield</span>
          </h1>

          <div className="intro-heading-line" />

          <p>
            Share your life.
            <br />
            Not your privacy.
          </p>

          <span className="intro-heading-caption">
            PRIVACY, WITH INTENTION.
          </span>
        </div>

        <button
          className="intro-skip"
          onClick={skipIntro}
          type="button"
        >
          Skip intro <ArrowRight size={15} />
        </button>

        <div className="intro-scroll-hint">
          <span>SCROLL TO ENTER</span>
          <span className="intro-scroll-arrow">↓</span>
        </div>

        <div className="intro-paper-edge" />
      </div>
    </>
  )
}

export default Intro
