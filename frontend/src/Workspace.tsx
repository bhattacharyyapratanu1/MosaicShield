import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import {
  ShieldCheck,
  Home,
  Image as ImageIcon,
  Video,
  FileText,
  Settings,
  UploadCloud,
  ArrowUpRight,
  Sparkles,
  X,
  CheckCircle2,
  Menu,
} from 'lucide-react'
import './Workspace.css'

type WorkspaceSection = 'overview' | 'image' | 'video' | 'text'

function Workspace() {
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>('overview')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [textContent, setTextContent] = useState('')
  const [textLoading, setTextLoading] = useState(false)
  const [textError, setTextError] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  const sections = [
    { id: 'overview' as const, label: 'Overview', icon: Home },
    { id: 'image' as const, label: 'Image protection', icon: ImageIcon },
    { id: 'video' as const, label: 'Video protection', icon: Video },
    { id: 'text' as const, label: 'Text protection', icon: FileText },
  ]

  const isImage = selectedFile?.type.startsWith('image/') ?? false
  const isVideo = selectedFile?.type.startsWith('video/') ?? false
  const isText = selectedFile !== null && !isImage && !isVideo

  useEffect(() => {
    if (!selectedFile || (!isImage && !isVideo)) {
      setPreviewUrl(null)
      return
    }

    const url = URL.createObjectURL(selectedFile)
    setPreviewUrl(url)

    return () => {
      URL.revokeObjectURL(url)
    }
  }, [selectedFile, isImage, isVideo])

  useEffect(() => {
    if (!selectedFile || !isText) {
      setTextContent('')
      setTextLoading(false)
      setTextError('')
      return
    }

    let cancelled = false

    setTextLoading(true)
    setTextContent('')
    setTextError('')

    selectedFile
      .text()
      .then((content) => {
        if (!cancelled) {
          setTextContent(content)
          setTextLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTextError('This file could not be read in your browser.')
          setTextLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedFile, isText])

  const handleFile = (file?: File) => {
    if (!file) return

    const validImage = file.type.startsWith('image/')
    const validVideo = file.type.startsWith('video/')
    const validText = /\.(txt|md|csv|json)$/i.test(file.name)

    if (!validImage && !validVideo && !validText) {
      window.alert(
        'Please select an image, video, or supported text file (.txt, .md, .csv, .json).',
      )
      return
    }

    setSelectedFile(file)

    if (validImage) {
      setActiveSection('image')
    } else if (validVideo) {
      setActiveSection('video')
    } else {
      setActiveSection('text')
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFile(event.target.files?.[0])
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    handleFile(event.dataTransfer.files?.[0])
  }

  const clearFile = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setTextContent('')
    setTextError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    setActiveSection('overview')
  }

  const activeLabel =
    sections.find((section) => section.id === activeSection)?.label ??
    'Overview'

  return (
    <div className="workspace-shell">
      <aside className={`workspace-sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <a href="#workspace" className="workspace-logo">
          <span className="workspace-logo-icon">
            <ShieldCheck size={23} />
          </span>
          <span>
            Mosaic<span>Shield</span>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-navigation">
          {sections.map((section) => {
            const Icon = section.icon

            return (
              <button
                key={section.id}
                className={`sidebar-link ${
                  activeSection === section.id ? 'active' : ''
                }`}
                onClick={() => {
                  setActiveSection(section.id)
                  setMenuOpen(false)
                }}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{section.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-privacy-card">
            <div className="privacy-card-icon">
              <ShieldCheck size={19} />
            </div>
            <strong>Your privacy comes first.</strong>
            <p>Your original content stays unchanged.</p>
          </div>

          <button
            className="sidebar-link"
            onClick={() => setActiveSection('overview')}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>

          <div className="sidebar-version">
            MOSAICSHIELD · PRIVATE WORKSPACE
          </div>
        </div>
      </aside>

      <main className="workspace-main">
        <header className="workspace-topbar">
          <button
            className="workspace-mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            <Menu size={21} />
          </button>

          <div className="workspace-breadcrumb">
            Workspace <span>/</span> {activeLabel}
          </div>

          <div className="workspace-topbar-right">
            <div className="workspace-status">
              <span />
              Privacy-first mode
            </div>
            <div className="workspace-avatar">M</div>
          </div>
        </header>

        <div className="workspace-content">
          <div className="workspace-welcome">
            <div>
              <div className="workspace-eyebrow">
                <Sparkles size={14} />
                YOUR PERSONAL AI PRIVACY COPILOT
              </div>

              <h1>
                What would you like
                <br />
                <span>to protect today?</span>
              </h1>

              <p>
                Understand what your content reveals before
                sharing it with the world.
              </p>
            </div>

            <div className="workspace-welcome-mark">
              <ShieldCheck size={74} strokeWidth={1} />
            </div>
          </div>

          <section className="upload-section">
            <div className="upload-heading">
              <div>
                <h2>Start with your content</h2>
                <p>Choose a file or drop it below.</p>
              </div>
              <span className="upload-format-label">
                IMAGE · VIDEO · TEXT
              </span>
            </div>

            <div
              className={`upload-dropzone ${
                selectedFile ? 'has-file' : ''
              }`}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,.txt,.md,.csv,.json"
                className="workspace-file-input"
                onChange={handleFileChange}
              />

              {selectedFile ? (
                <div className="selected-file">
                  <div className="selected-file-icon">
                    {isImage ? (
                      <ImageIcon size={25} />
                    ) : isVideo ? (
                      <Video size={25} />
                    ) : (
                      <FileText size={25} />
                    )}
                  </div>

                  <div className="selected-file-info">
                    <strong>{selectedFile.name}</strong>
                    <span>
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      · Ready for local preview
                    </span>
                  </div>

                  <button
                    className="remove-file-button"
                    onClick={clearFile}
                    aria-label="Remove selected file"
                    type="button"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="upload-icon">
                    <UploadCloud size={29} strokeWidth={1.5} />
                  </div>

                  <h3>Drop your content here</h3>

                  <p>
                    Drag and drop an image, video or text file
                  </p>

                  <button
                    className="choose-file-button"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose a file <ArrowUpRight size={16} />
                  </button>

                  <span className="upload-footnote">
                    Your original file will not be modified.
                  </span>
                </>
              )}
            </div>
          </section>

          {selectedFile && (
            <section
              className="workspace-preview-section"
              style={{
                marginTop: '28px',
                padding: '24px',
                border: '1px solid rgba(35, 69, 54, 0.14)',
                borderRadius: '18px',
                background: '#FBFAF6',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '18px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h2 style={{ margin: 0, color: '#234536' }}>
                    Content preview
                  </h2>
                  <p
                    style={{
                      margin: '5px 0 0',
                      color: '#6E796F',
                      fontSize: '13px',
                    }}
                  >
                    Previewing locally in your browser
                  </p>
                </div>

                <span
                  style={{
                    padding: '7px 11px',
                    borderRadius: '20px',
                    background: '#DCE8EF',
                    color: '#234536',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.5px',
                  }}
                >
                  {isImage ? 'IMAGE' : isVideo ? 'VIDEO' : 'TEXT FILE'}
                </span>
              </div>

              {isImage && previewUrl && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '180px',
                    padding: '12px',
                    borderRadius: '12px',
                    background: '#F2EBDD',
                  }}
                >
                  <img
                    src={previewUrl}
                    alt={`Preview of ${selectedFile.name}`}
                    style={{
                      display: 'block',
                      maxWidth: '100%',
                      maxHeight: '480px',
                      objectFit: 'contain',
                      borderRadius: '8px',
                    }}
                  />
                </div>
              )}

              {isVideo && previewUrl && (
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  preload="metadata"
                  style={{
                    display: 'block',
                    width: '100%',
                    maxHeight: '480px',
                    borderRadius: '12px',
                    background: '#17251D',
                  }}
                >
                  Your browser does not support video playback.
                </video>
              )}

              {isText && (
                <div
                  style={{
                    minHeight: '150px',
                    maxHeight: '420px',
                    overflow: 'auto',
                    padding: '18px',
                    borderRadius: '12px',
                    background: '#F2EBDD',
                    border: '1px solid rgba(35, 69, 54, 0.12)',
                  }}
                >
                  {textLoading ? (
                    <p style={{ color: '#6E796F' }}>
                      Reading your file...
                    </p>
                  ) : textError ? (
                    <p style={{ color: '#9B3F36' }}>{textError}</p>
                  ) : (
                    <pre
                      style={{
                        margin: 0,
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                        fontFamily: 'inherit',
                        fontSize: '13px',
                        lineHeight: 1.7,
                        color: '#26332C',
                      }}
                    >
                      {textContent || '(This file is empty.)'}
                    </pre>
                  )}
                </div>
              )}

              <p
                style={{
                  margin: '14px 0 0',
                  color: '#6E796F',
                  fontSize: '12px',
                  lineHeight: 1.6,
                }}
              >
                This is a local preview only. MosaicShield has not uploaded,
                analysed or modified this file.
              </p>
            </section>
          )}

          <section className="protection-section">
            <div className="section-title-row">
              <div>
                <h2>Explore protection</h2>
                <p>Choose the kind of content you want to review.</p>
              </div>
            </div>

            <div className="protection-grid">
              {/* IMAGE PROTECTION */}
              <button
                className="protection-card image-protection-card"
                onClick={() => {
                  setActiveSection('image')
                  fileInputRef.current?.click()
                }}
              >
                <img
                  className="protection-mascot mascot-image"
                  src="/bear-video.png"
                  alt=""
                  aria-hidden="true"
                />

                <div className="protection-card-icon image-card-icon">
                  <ImageIcon size={22} />
                </div>

                <h3>Image protection</h3>
                <p>Discover sensitive details in your photographs.</p>

                <span className="protection-card-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </button>

              {/* VIDEO PROTECTION */}
              <button
                className="protection-card video-protection-card"
                onClick={() => {
                  setActiveSection('video')
                  fileInputRef.current?.click()
                }}
              >
                <img
                  className="protection-mascot mascot-video"
                  src="/bear-image.png"
                  alt=""
                  aria-hidden="true"
                />

                <div className="protection-card-icon video-card-icon">
                  <Video size={22} />
                </div>

                <h3>Video protection</h3>
                <p>Review frames, timestamps and visual findings.</p>

                <span className="protection-card-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </button>

              {/* TEXT PROTECTION */}
              <button
                className="protection-card text-protection-card"
                onClick={() => {
                  setActiveSection('text')
                  fileInputRef.current?.click()
                }}
              >
                <img
                  className="protection-mascot mascot-text"
                  src="/bear-text.png"
                  alt=""
                  aria-hidden="true"
                />

                <div className="protection-card-icon text-card-icon">
                  <FileText size={22} />
                </div>

                <h3>Text protection</h3>
                <p>Review sensitive information before sharing.</p>

                <span className="protection-card-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </button>
            </div>
          </section>

          <div className="workspace-privacy-note">
            <CheckCircle2 size={17} />
            <span>
              No persistent scan history. Your original content remains
              unchanged.
            </span>
          </div>
        </div>

        <footer className="workspace-footer">
          <span>MOSAICSHIELD</span>
          <span>SHARE YOUR LIFE, NOT YOUR PRIVACY.</span>
        </footer>
      </main>
    </div>
  )
}

export default Workspace