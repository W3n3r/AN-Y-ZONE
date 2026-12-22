import { type CSSProperties, useCallback, useState } from 'react'
import './App.css'
import LetterViewer from './LetterViewer'

type Letter = {
  id: number
  src: string
}

type SiteStyles = CSSProperties & { '--site-background': string }

const letters: Letter[] = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  src: `${import.meta.env.BASE_URL}images/letters/letter-${String(index + 1).padStart(2, '0')}.jpg`,
}))

const DEMO_USERNAME = 'negav'
const DEMO_PASSWORD = '151024'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [openLetter, setOpenLetter] = useState<{
    id: number
    origin: { left: number; top: number; width: number; height: number }
  } | null>(null)
  const closeLetter = useCallback(() => setOpenLetter(null), [])
  const siteStyle: SiteStyles = {
    '--site-background': `url("${import.meta.env.BASE_URL}images/background.jpg")`,
  }

  return (
    <main className="site-shell" style={siteStyle}>
      <div className="ambient ambient-red" aria-hidden="true" />
      <div className="ambient ambient-warm" aria-hidden="true" />

      {!isAuthenticated ? (
        <form
          className="login-card"
          onSubmit={(event) => {
            event.preventDefault()
            if (username === DEMO_USERNAME && password === DEMO_PASSWORD) {
              setLoginError('')
              setIsAuthenticated(true)
            } else {
              setLoginError('Tên đăng nhập hoặc mật khẩu chưa đúng.')
            }
          }}
        >
          <h1 className="brand-title">WELCOME TO<br />AN.Y.ZONE</h1>
          <p className="brand-subtitle">A LITTLE LOVELY MESSAGE FOR U</p>
          <div className="login-fields">
            <label htmlFor="username">Tên đăng nhập</label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              placeholder="Nhập tên đăng nhập"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
            <label htmlFor="password">Mật khẩu</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {loginError && <p className="login-error" role="alert">{loginError}</p>}
          <button className="login-submit" type="submit">ENTER THE ZONE</button>
        </form>
      ) : (
        <section className="gallery-page" aria-label="Lovely letters">
          <header className="gallery-heading">
            <span className="gallery-kicker">A COLLECTION, SEALED WITH LOVE</span>
            <h1 className="brand-title">A Safe Place For Your Heart</h1>
            <p className="brand-subtitle">A LITTLE LOVELY MESSAGE FOR U</p>
            <span className="heading-flourish" aria-hidden="true">✳</span>
          </header>

          <div className="envelope-grid">
            {letters.map((letter) => (
              <article className="letter-item" key={letter.id}>
                <button
                  type="button"
                  className={`envelope${openLetter?.id === letter.id ? ' envelope-selected' : ''}`}
                  aria-label={`Open letter ${String(letter.id).padStart(2, '0')}`}
                  onClick={(event) => {
                    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
                    setOpenLetter({ id: letter.id, origin: { left, top, width, height } })
                  }}
                >
                  <span className="envelope-base" />
                  <span className="envelope-fold envelope-fold-left" />
                  <span className="envelope-fold envelope-fold-right" />
                  <span className="envelope-fold envelope-fold-bottom" />
                  <span className="envelope-flap" />
                  <span className="envelope-number">{String(letter.id).padStart(2, '0')}</span>
                  <span className="wax-seal" aria-hidden="true">♥</span>
                </button>
                <span className="click-here">CLICK HERE</span>
              </article>
            ))}
          </div>
        </section>
      )}

      {openLetter !== null && (
        <LetterViewer
          key={openLetter.id}
          number={String(openLetter.id).padStart(2, '0')}
          src={letters[openLetter.id - 1].src}
          origin={openLetter.origin}
          onClosed={closeLetter}
        />
      )}
    </main>
  )
}

export default App
