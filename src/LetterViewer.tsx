import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

type Props = {
  number: string
  src: string
  origin: { left: number; top: number; width: number; height: number }
  onClosed: () => void
}

// Mốc thời gian (ms) của toàn bộ chuỗi mở. Đóng = chạy ngược chính chuỗi này.
const T = {
  sealEnd: 450,
  flapStart: 400,
  flapEnd: 1300,
  slideStart: 1550, // nghỉ một nhịp để thấy rõ phong bì đã mở
  slideEnd: 2600,
  centerEnd: 3250,
  zoomStart: 3450,
  total: 4300,
}
const CLOSE_DURATION = 2000
const CLOSE_SPEED = T.total / CLOSE_DURATION
const EASE = 'cubic-bezier(0.45, 0, 0.25, 1)'

const at = (ms: number) => ms / T.total

const getViewport = () => ({ w: window.innerWidth, h: window.innerHeight })

function LetterViewer({ number, src, origin, onClosed }: Props) {
  const [ratio, setRatio] = useState<number | null>(null) // rộng / cao của ảnh
  const [failed, setFailed] = useState(false)
  const [viewport, setViewport] = useState(getViewport)
  const [isOpen, setIsOpen] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const animations = useRef<Animation[]>([])
  const closing = useRef(false)
  const time = useRef(0)
  const finishClose = useRef(onClosed)

  // Chờ ảnh tải xong để biết tỉ lệ trước khi chạy hiệu ứng
  useEffect(() => {
    const image = new Image()
    image.onload = () => setRatio(image.naturalWidth / image.naturalHeight)
    image.onerror = () => {
      setFailed(true)
      setRatio(0.75)
    }
    image.src = src
    return () => {
      image.onload = null
      image.onerror = null
    }
  }, [src])

  useEffect(() => {
    const handleResize = () => setViewport(getViewport())
    window.addEventListener('resize', handleResize)
    const previousOverflow = document.body.style.overflow
    const previousPaddingRight = document.body.style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    const bodyPaddingRight = Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0
    document.body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${bodyPaddingRight + scrollbarWidth}px`
    }
    return () => {
      window.removeEventListener('resize', handleResize)
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPaddingRight
    }
  }, [])

  // Kích thước phong bì
  const envW = Math.min(520, viewport.w * 0.86, viewport.h * 0.4 * 1.58)
  const envH = envW / 1.58

  // Kích thước ảnh khi toàn màn hình (giữ nguyên tỉ lệ)
  const r = ratio ?? 0.75
  const fullW = Math.min(viewport.w, viewport.h * r)
  const fullH = fullW / r

  // Thu nhỏ để ảnh nằm lọt trong phong bì
  const inScale = Math.min((envW * 0.86) / fullW, (envH * 0.88) / fullH)
  const inH = fullH * inScale
  // Khi ra giữa màn hình, trước lúc phóng to
  const midScale = Math.max(inScale, Math.min((viewport.w * 0.8) / fullW, (viewport.h * 0.68) / fullH))

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    setIsOpen(false)
    const list = animations.current
    if (list.length === 0) {
      onClosed()
      return
    }
    list.forEach((animation) => {
      animation.updatePlaybackRate(-CLOSE_SPEED)
      animation.play()
    })
    rootRef.current?.querySelector('.viewer-close')?.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 180, fill: 'forwards' },
    )
    const finish = () => {
      const root = rootRef.current
      if (!root || origin.width <= 0 || envW <= 0) {
        onClosed()
        return
      }

      const targetScale = origin.width / envW
      const dx = origin.left + origin.width / 2 - viewport.w / 2
      const dy = origin.top + origin.height / 2 - viewport.h / 2
      const returnOptions: KeyframeAnimationOptions = {
        duration: 420,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      }
      const returnAnimations = Array.from(root.querySelectorAll('.env-layer'), (layer) =>
        layer.animate(
          [
            { transform: 'translateY(0px)' },
            { transform: `translate(${dx}px, ${dy}px) scale(${targetScale})` },
          ],
          returnOptions,
        ),
      )
      const card = root.querySelector('.letter-card')
      if (card) {
        returnAnimations.push(
          card.animate(
            [
              { transform: `translate(-50%, -50%) translate(0px, 0px) scale(${inScale})` },
              {
                transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${inScale * targetScale})`,
              },
            ],
            returnOptions,
          ),
        )
      }

      if (returnAnimations.length === 0) {
        onClosed()
        return
      }
      returnAnimations[0].onfinish = onClosed
    }
    finishClose.current = finish
    list[0].onfinish = finish
  }, [envW, inScale, onClosed, origin, viewport])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || ratio === null) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const run = (selector: string, frames: Keyframe[]) =>
      Array.from(root.querySelectorAll(selector), (element) =>
        element.animate(frames, { duration: T.total, fill: 'both' }),
      )

    const drop = inH / 2 // phong bì hạ xuống để chừa chỗ cho ảnh trượt lên
    const outY = drop - envH / 2 - inH / 2 - 10 // ảnh đã ra hẳn khỏi phong bì
    const card = (y: number, scale: number) => `translate(-50%, -50%) translateY(${y}px) scale(${scale})`
    const move = (y: number) => `translateY(${y}px)`

    const list = [
      ...run('.viewer-backdrop', [
        { offset: 0, opacity: 0 },
        { offset: at(350), opacity: 1 },
        { offset: 1, opacity: 1 },
      ]),
      ...run('.env-layer', [
        { offset: 0, transform: move(0), opacity: 1 },
        { offset: at(T.flapStart), transform: move(0), opacity: 1, easing: EASE },
        { offset: at(T.flapEnd), transform: move(drop), opacity: 1 },
        { offset: at(T.slideEnd), transform: move(drop), opacity: 1, easing: EASE },
        { offset: at(T.centerEnd), transform: move(viewport.h * 0.6), opacity: 0 },
        { offset: 1, transform: move(viewport.h * 0.6), opacity: 0 },
      ]),
      ...run('.viewer-seal', [
        { offset: 0, transform: 'translate(-50%, -50%) rotate(-5deg) scale(1)', opacity: 1 },
        { offset: at(200), transform: 'translate(-50%, -56%) rotate(9deg) scale(1.2)', opacity: 1 },
        { offset: at(T.sealEnd), transform: 'translate(-50%, -20%) rotate(24deg) scale(0.5)', opacity: 0 },
        { offset: 1, transform: 'translate(-50%, -20%) rotate(24deg) scale(0.5)', opacity: 0 },
      ]),
      ...run('.viewer-flap', [
        { offset: 0, transform: 'rotateX(0deg)' },
        { offset: at(T.flapStart), transform: 'rotateX(0deg)', easing: EASE },
        { offset: at(T.flapEnd), transform: 'rotateX(180deg)' },
        { offset: 1, transform: 'rotateX(180deg)' },
      ]),
      // Đúng lúc nắp dựng đứng: đổi sang mặt trong và chuyển ra sau ảnh
      ...run('.viewer-flap', [
        { offset: 0, backgroundColor: '#f7eeda' },
        { offset: at((T.flapStart + T.flapEnd) / 2), backgroundColor: '#f7eeda' },
        { offset: at((T.flapStart + T.flapEnd) / 2), backgroundColor: '#c9ae86' },
        { offset: 1, backgroundColor: '#c9ae86' },
      ]),
      ...run('.env-flap-layer', [
        { offset: 0, zIndex: 5 },
        { offset: at((T.flapStart + T.flapEnd) / 2), zIndex: 5 },
        { offset: at((T.flapStart + T.flapEnd) / 2), zIndex: 2 },
        { offset: 1, zIndex: 2 },
      ]),
      ...run('.letter-card', [
        { offset: 0, transform: card(0, inScale) },
        { offset: at(T.flapStart), transform: card(0, inScale), easing: EASE },
        { offset: at(T.flapEnd), transform: card(drop, inScale) },
        { offset: at(T.slideStart), transform: card(drop, inScale), easing: EASE },
        { offset: at(T.slideEnd), transform: card(outY, inScale), easing: EASE },
        { offset: at(T.centerEnd), transform: card(0, midScale) },
        { offset: at(T.zoomStart), transform: card(0, midScale), easing: EASE },
        { offset: 1, transform: card(0, 1) },
      ]),
      ...run('.letter-frame', [
        { offset: 0, opacity: 1 },
        { offset: at(T.zoomStart), opacity: 1 },
        { offset: 1, opacity: 0 },
      ]),
    ]

    animations.current = list
    list.forEach((animation) => {
      animation.currentTime = reduced ? T.total : time.current
      if (closing.current) animation.updatePlaybackRate(-CLOSE_SPEED)
    })
    list[0].onfinish = () => {
      if (closing.current) finishClose.current()
      else setIsOpen(true)
    }

    return () => {
      // Giữ lại vị trí đang chạy (ví dụ khi xoay màn hình)
      time.current = Number(list[0].currentTime ?? 0)
      list.forEach((animation) => animation.cancel())
      animations.current = []
    }
  }, [ratio, viewport, envH, inH, inScale, midScale, onClosed, close])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [close])

  const stage = { width: envW, height: envH, left: (viewport.w - envW) / 2, top: (viewport.h - envH) / 2 }

  return (
    <div
      ref={rootRef}
      className="letter-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={`Letter ${number}`}
      onClick={close}
    >
      <div className="viewer-backdrop" />

      {ratio !== null && (
        <>
          <div className="env-layer env-back-layer" style={stage} aria-hidden="true">
            <span className="envelope-base" />
          </div>

          <div className="env-layer env-flap-layer" style={stage} aria-hidden="true">
            <span className="viewer-flap" />
          </div>

          <div className="letter-card" style={{ width: fullW, height: fullH }}>
            {failed ? (
              <span className="letter-missing" style={{ fontSize: 14 / inScale }}>Chưa có ảnh {number}</span>
            ) : (
              <img src={src} alt={`A little lovely message ${number}`} />
            )}
            <span className="letter-frame" style={{ borderWidth: 4 / inScale }} aria-hidden="true" />
          </div>

          <div className="env-layer env-front-layer" style={stage} aria-hidden="true">
            <span className="envelope-fold envelope-fold-left" />
            <span className="envelope-fold envelope-fold-right" />
            <span className="envelope-fold envelope-fold-bottom" />
          </div>

          <div className="env-layer env-seal-layer" style={stage} aria-hidden="true">
            <span className="wax-seal viewer-seal">♥</span>
          </div>
        </>
      )}

      <button
        className="viewer-close"
        type="button"
        aria-label="Close letter"
        autoFocus
        onClick={(event) => {
          event.stopPropagation()
          close()
        }}
      >
        ×
      </button>
      {isOpen && <p className="viewer-hint">CLICK TO CLOSE · ESC</p>}
    </div>
  )
}

export default LetterViewer
