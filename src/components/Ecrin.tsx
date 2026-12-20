import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import type { Ecrin as EcrinData } from '../data/ecrin'

/**
 * Écrin 3D d'un case study. Sur grand écran, l'ordinateur et le téléphone
 * flottent dans l'espace et suivent le pointeur ; la démo pilotée rejoue un
 * parcours réel avec, à côté, ce que le site mesure et ce que fait le serveur.
 * Sous 1024 px, la 3D disparaît : un téléphone à plat, les étapes en cartes
 * qui défilent et la mesure en une ligne. En mouvement réduit, rien ne bouge
 * seul et la scène ne pivote pas.
 *
 * L'écran de l'ordinateur (et celui du téléphone en mobile) porte le même
 * `view-transition-name` que le visuel de la carte projet : à la navigation,
 * la capture de la carte s'agrandit jusqu'à l'écran de l'écrin.
 */

interface Props {
  title: string
  data: EcrinData
  /** Nom de transition partagé avec la carte du projet. */
  vt: string
}

// Scène dessinée à taille fixe, puis mise à l'échelle de sa colonne.
const STAGE_W = 1060
const STAGE_H = 820
const STEP_MS = 3400
const PHONE_W = 224
const PHONE_H = 484
const MOBILE_W = 200
const MOBILE_H = 430
const DESK_W = 848
const DESK_H = 524

type View = 'both' | 'desktop' | 'mobile'
type Mode = 'explore' | 'demo'

const LAPTOP: Record<View | 'demo', string> = {
  both: 'translateZ(0)',
  desktop: 'translateZ(40px) translateX(30px) translateY(10px) scale(1.04)',
  mobile: 'translateZ(-420px) translateX(-110px)',
  demo: 'translateZ(-560px) translateX(-200px)',
}
const LAPTOP_OPACITY: Record<View | 'demo', number> = { both: 1, desktop: 1, mobile: 0.22, demo: 0.16 }
const PHONE: Record<View | 'demo', { left: number; top: number; t: string; o: number }> = {
  both: { left: 760, top: 270, t: 'translateZ(140px) rotateY(-8deg)', o: 1 },
  desktop: { left: 980, top: 300, t: 'translateZ(-200px) translateX(260px)', o: 0 },
  mobile: { left: 400, top: 150, t: 'translateZ(160px) scale(1.18)', o: 1 },
  demo: { left: 250, top: 170, t: 'translateZ(120px) scale(1.2)', o: 1 },
}
const FLOAT_POS: [number, number, number][] = [
  [130, 48, 230],
  [790, 170, 200],
  [150, 740, 260],
]

const mono = 'font-mono'
const pad = (n: number) => String(n).padStart(2, '0')

export default function Ecrin({ title, data, vt }: Props) {
  const [mode, setMode] = useState<Mode>('explore')
  const [view, setView] = useState<View>('both')
  const [frac, setFrac] = useState(0)
  const [chapter, setChapter] = useState(0)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [tilt, setTilt] = useState({ rx: 8, ry: -18 })
  const [reduce, setReduce] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const mobileRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLOListElement>(null)
  const autoStarted = useRef(false)

  const demo = mode === 'demo'
  const steps = data.steps
  const st = steps[step]

  // Mouvement réduit : la scène reste droite et rien ne démarre seul.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      setReduce(mq.matches)
      if (mq.matches) setPlaying(false)
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Lecture : une étape toutes les 3,4 s, en boucle.
  useEffect(() => {
    if (!playing) return
    const t = window.setInterval(() => setStep((s) => (s + 1) % steps.length), STEP_MS)
    return () => window.clearInterval(t)
  }, [playing, steps.length])

  // Échelle de la scène : posée en variable CSS (aussi par le script en ligne
  // qui suit l'îlot, pour que la page arrive déjà à la bonne taille).
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(() => el.style.setProperty('--s', String(el.clientWidth / STAGE_W)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Sur téléphone, la démo démarre seule à son entrée à l'écran, une fois.
  useEffect(() => {
    const el = mobileRef.current
    if (!el || reduce) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !autoStarted.current && el.offsetParent !== null) {
          autoStarted.current = true
          setPlaying(true)
        }
      },
      { threshold: 0.5 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduce])

  // Sur téléphone, la carte de l'étape en cours reste visible dans la rangée
  // (défilement de la rangée seule, jamais de la page).
  useEffect(() => {
    const rail = railRef.current
    const card = rail?.children[step] as HTMLElement | undefined
    if (!rail || !card || rail.offsetParent === null) return
    rail.scrollTo({ left: card.offsetLeft - parseFloat(getComputedStyle(rail).paddingLeft), behavior: reduce ? 'auto' : 'smooth' })
  }, [step, reduce])

  const pick = (j: number) => {
    setPlaying(false)
    setStep(j)
  }
  const toggleMode = () => {
    if (demo) {
      setPlaying(false)
      setMode('explore')
    } else {
      setMode('demo')
      setStep(0)
      if (!reduce) setPlaying(true)
    }
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    setTilt({ ry: -14 + x * 26, rx: 6 - y * 14 })
  }

  // ---- Écran du téléphone (desktop : 224 px, mobile : 200 px) ----
  const long = data.long
  const chapters: [string, number][] = long && data.chapters ? data.chapters : steps.map((s, j) => [s.title, j])
  const activeChapter = long ? chapters.reduce((a, c, j) => (frac >= c[1] - 0.02 ? j : a), 0) : chapter
  const images = [...new Set(steps.map((s) => s.img))]

  const phoneScreen = (width: number, img: string, off: number) => {
    const k = width / data.w
    return images.map((src) => {
      const on = src === img
      return (
        <img
          key={src}
          src={src}
          alt={on ? `Capture de ${title} sur téléphone` : ''}
          aria-hidden={on ? undefined : true}
          loading="lazy"
          decoding="async"
          width={width}
          className="ecrin-glide absolute left-0 top-0 block max-w-none"
          style={{ width, opacity: on ? 1 : 0, transform: `translateY(-${Math.round(on ? off * k : 0)}px)` }}
        />
      )
    })
  }
  const tap = (width: number, size: number, show: boolean) => {
    const k = width / data.w
    const visible = show && st.x !== undefined
    return (
      <div
        aria-hidden="true"
        className="ecrin-glide pointer-events-none absolute"
        style={{
          width: size,
          height: size,
          margin: `${-size / 2}px 0 0 ${-size / 2}px`,
          left: Math.round((st.x ?? 0) * k),
          top: Math.round(((st.y ?? 0) - (long ? st.off ?? 0 : 0)) * k),
          opacity: visible ? 1 : 0,
        }}
      >
        <span className="ecrin-ping absolute inset-0 rounded-full border-2 border-[#b4572b]" />
        <span className="absolute inset-[30%] rounded-full bg-[#b4572b]/85 shadow-[0_0_0_3px_rgba(255,255,255,.75)]" />
      </div>
    )
  }
  const sheet = (
    <div className="ecrin-rise absolute inset-x-0 bottom-0 flex flex-col gap-2 rounded-t-[20px] bg-[#fbf7ef] px-4 pb-6 pt-5 text-[#2b2320] shadow-[0_-16px_32px_rgba(0,0,0,.18)]">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2f4a3a] text-[#fbf7ef]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
      <p className="font-fraunces text-[21px] font-semibold">Demande reçue</p>
      <p className="text-xs leading-[1.45] text-[#5d524b]">20 × Le bao laqué. Ena vous répond par message pour confirmer.</p>
      <p className={`${mono} mt-0.5 text-[10px] text-[#7a6d62]`}>Écran rejoué pour la démo</p>
    </div>
  )
  const glare = (pos: number): CSSProperties => ({
    background:
      'linear-gradient(115deg, rgba(255,255,255,.22) 0%, rgba(255,255,255,.06) 24%, transparent 42%, transparent 70%, rgba(255,255,255,.05) 100%)',
    backgroundSize: '220% 100%',
    backgroundPosition: `${Math.round(pos)}% 0`,
    mixBlendMode: 'screen',
  })

  // ---- Valeurs de la scène desktop ----
  const rx = reduce ? 6 : tilt.rx
  const ry = reduce ? -14 : tilt.ry
  const v: View | 'demo' = demo ? 'demo' : view
  const deskH = (DESK_W * data.desk.h) / data.desk.w
  const deskFrac = long ? (demo ? (st.off ?? 0) / long.h : frac) : 0
  const curImg = demo ? st.img : long ? steps[0].img : steps[chapter].img
  const curOff = long ? (demo ? st.off ?? 0 : (frac * (long.h - (PHONE_H * data.w) / PHONE_W))) : 0
  const showFloats = v === 'both'
  const phone = PHONE[v]
  const log = steps.slice(0, step + 1).map((s, j) => ({ ...s, j })).reverse()

  const chip = (on: boolean) =>
    `min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
      on ? 'border-gold bg-gold text-ink' : 'border-sand/25 text-sand hover:border-gold'
    }`

  const playButton = (
    <button
      type="button"
      onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? 'Mettre en pause' : 'Lire la démo'}
      className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-sand/40 text-sand hover:border-gold"
    >
      {playing ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="5" width="4" height="14" />
          <rect x="14" y="5" width="4" height="14" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M7 5l12 7-12 7z" />
        </svg>
      )}
    </button>
  )

  return (
    <div className="ecrin">
      {/* ================= Grand écran : la scène 3D ================= */}
      <div className="hidden gap-10 lg:grid lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-4">
          <p className="max-w-sm leading-[1.6] text-sand/75">
            {demo
              ? data.intro
              : 'Le produit flotte dans l’espace : bouge la souris pour pivoter, choisis un écran pour naviguer dedans.'}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={toggleMode}
              className="inline-flex min-h-12 items-center gap-2.5 rounded-sm bg-sand px-5 font-semibold text-ink hover:bg-sand-2"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill={demo ? 'none' : 'currentColor'} stroke={demo ? 'currentColor' : 'none'} strokeWidth="2.2" aria-hidden="true">
                <path d={demo ? 'M15 6l-6 6 6 6' : 'M7 5l12 7-12 7z'} />
              </svg>
              {demo ? 'Explorer librement' : 'Lancer la démo pilotée'}
            </button>
            {!demo && (
              <div role="group" aria-label="Appareil" className="flex gap-1.5">
                {(
                  [
                    ['both', 'Les deux'],
                    ['desktop', 'Ordi'],
                    ['mobile', 'Mobile'],
                  ] as [View, string][]
                ).map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={chip(view === id)}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!demo ? (
            <nav aria-label="Écrans du produit" className="border-t border-sand/15">
              {chapters.map(([label, target], j) => (
                <button
                  key={label + j}
                  type="button"
                  aria-current={j === activeChapter ? 'true' : undefined}
                  onClick={() => (long ? setFrac(target) : setChapter(j))}
                  className={`flex min-h-11 w-full items-center gap-3 border-b border-sand/15 px-1 text-left text-[15px] ${
                    j === activeChapter ? 'font-semibold text-sand' : 'text-sand/65 hover:text-sand'
                  }`}
                >
                  <span className={`${mono} w-7 text-xs text-gold`}>{pad(j + 1)}</span>
                  <span className="flex-1">{label}</span>
                  <span aria-hidden="true" className="opacity-60">→</span>
                </button>
              ))}
            </nav>
          ) : (
            <>
              <ol className="border-t border-sand/15">
                {steps.map((s, j) => {
                  const on = j === step
                  const done = j < step
                  return (
                    <li key={j} className="border-b border-sand/15">
                      <button
                        type="button"
                        aria-current={on ? 'step' : undefined}
                        onClick={() => pick(j)}
                        className={`flex w-full items-start gap-3 px-1 py-2.5 text-left ${on ? 'bg-gold/[.08]' : ''} ${on || done ? 'text-sand' : 'text-sand/55'}`}
                      >
                        <span
                          className={`${mono} flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs ${
                            on ? 'bg-gold text-ink' : done ? 'border border-gold text-gold' : 'border border-sand/30'
                          }`}
                        >
                          {pad(j + 1)}
                        </span>
                        <span className="flex flex-col gap-0.5">
                          <span className="text-[15px] font-semibold">{s.title}</span>
                          <span className="text-[13px] leading-[1.4] text-sand/65">{s.text}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
              <div className="flex items-center gap-3.5">
                {playButton}
                <span aria-hidden="true" className="h-[3px] flex-1 overflow-hidden rounded bg-sand/15">
                  <span className="block h-full bg-gold transition-[width] duration-500" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
                </span>
                <span className={`${mono} text-xs text-sand/60`}>
                  {pad(step + 1)} / {pad(steps.length)}
                </span>
              </div>
            </>
          )}
        </div>

        <div
          ref={stageRef}
          data-ecrin-stage
          onPointerMove={onMove}
          onPointerLeave={() => setTilt({ rx: 8, ry: -18 })}
          className="relative lg:col-span-8"
          style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ width: STAGE_W, height: STAGE_H, transform: 'scale(var(--s, .8))', perspective: 1800, perspectiveOrigin: '50% 40%' }}
          >
            <div
              className="ecrin-rig ecrin-anim absolute inset-0"
              style={{ transform: `rotateX(${demo ? rx * 0.5 : rx}deg) rotateY(${demo ? ry * 0.5 : ry}deg)` }}
            >
              {/* Ombre au sol */}
              <div
                aria-hidden="true"
                className="ecrin-anim absolute rounded-[50%]"
                style={{
                  left: 20,
                  top: 700,
                  width: 1080,
                  height: 220,
                  background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.6) 0%, rgba(0,0,0,.28) 38%, transparent 70%)',
                  filter: 'blur(6px)',
                  transform: 'rotateX(84deg) translateZ(-40px)',
                  opacity: v === 'both' || v === 'desktop' ? 1 : 0.55,
                }}
              />

              {/* Ordinateur */}
              <div className="ecrin-anim absolute" style={{ left: 60, top: 140, transform: LAPTOP[v], opacity: LAPTOP_OPACITY[v] }}>
                <div className="relative box-border h-[556px] w-[880px] rounded-[20px] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,.10),inset_0_1px_0_rgba(255,255,255,.22),0_60px_120px_rgba(0,0,0,.55)] [background:linear-gradient(160deg,#2e3746_0%,#121a26_55%,#1d2532_100%)]">
                  <span aria-hidden="true" className="absolute left-1/2 top-[5px] -ml-[3px] h-1.5 w-1.5 rounded-full bg-[#0b1018] shadow-[0_0_0_1px_rgba(255,255,255,.12)]" />
                  <div
                    className="relative overflow-hidden rounded-md bg-sand shadow-[inset_0_0_0_1px_rgba(0,0,0,.6)]"
                    style={{ width: DESK_W, height: DESK_H, viewTransitionName: vt }}
                  >
                    <img
                      src={data.desk.src}
                      alt={`Capture de ${title} sur ordinateur`}
                      width={DESK_W}
                      decoding="async"
                      fetchPriority="high"
                      className="ecrin-glide block max-w-none"
                      style={{ width: DESK_W, transform: `translateY(-${Math.round(deskFrac * Math.max(0, deskH - DESK_H))}px)` }}
                    />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={glare(40 - ry * 2.2)} />
                  </div>
                </div>
                <div aria-hidden="true" className="-ml-2.5 h-2.5 w-[900px] rounded-b [background:linear-gradient(#141b26,#2c3440)]" />
                <div
                  aria-hidden="true"
                  className="relative -ml-[65px] h-[30px] w-[1010px] rounded-b-[26px] shadow-[inset_0_1px_0_rgba(255,255,255,.35)] [background:linear-gradient(180deg,#8a929e_0%,#5d6672_45%,#353c47_100%)]"
                  style={{ transform: 'rotateX(72deg)', transformOrigin: 'top center' }}
                >
                  <span className="absolute left-1/2 top-0 -ml-[75px] h-[7px] w-[150px] rounded-b-lg bg-[#3e4651]" />
                </div>
              </div>

              {/* Téléphone */}
              <div className="ecrin-anim absolute" style={{ left: phone.left, top: phone.top, transform: phone.t, opacity: phone.o }}>
                <Phone width={PHONE_W} height={PHONE_H} radius={44} inner={32}>
                  {phoneScreen(PHONE_W, curImg, curOff)}
                  {tap(PHONE_W, 44, demo)}
                  {demo && st.sheet && sheet}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={glare(40 - ry * 2.2)} />
                </Phone>
              </div>

              {/* Repères flottants */}
              {data.floats.map(([k, val], j) => (
                <div
                  key={k}
                  aria-hidden={!showFloats}
                  className="ecrin-anim pointer-events-none absolute w-[230px] rounded-xl border border-gold/30 bg-ink-2/85 px-4 py-3.5 shadow-[0_20px_40px_rgba(0,0,0,.35)]"
                  style={{
                    left: FLOAT_POS[j][0],
                    top: FLOAT_POS[j][1],
                    transform: `translateZ(${showFloats ? FLOAT_POS[j][2] : 40}px)`,
                    opacity: showFloats ? 1 : 0,
                  }}
                >
                  <p className="annot text-[12px] text-gold">{k}</p>
                  <p className="font-fraunces mt-1.5 text-[21px] font-semibold leading-[1.2] text-sand">{val}</p>
                </div>
              ))}

              {/* Console de mesure */}
              <div
                aria-hidden={!demo}
                className="ecrin-anim absolute w-[360px] overflow-hidden rounded-xl border border-gold/30 bg-[#0b1320]/95 shadow-[0_30px_60px_rgba(0,0,0,.45)]"
                style={{ left: 630, top: 90, transform: `translateZ(${demo ? 70 : -300}px) rotateY(-6deg)`, opacity: demo ? 1 : 0 }}
              >
                <div className={`${mono} flex items-center justify-between border-b border-gold/20 px-4 py-3 text-[13px] text-sand/70`}>
                  <span>{data.console.title}</span>
                  <span className="flex items-center gap-2" style={{ color: data.console.color }}>
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: data.console.color }} />
                    {data.console.badge}
                  </span>
                </div>
                <ul aria-live={playing ? 'off' : 'polite'} className={`${mono} min-h-[300px] py-1.5 text-[13px]`}>
                  {log.map((l) => (
                    <li key={l.j} className={`ecrin-rise grid grid-cols-[60px_1fr] gap-2.5 px-4 py-2.5 ${l.j === step ? 'bg-gold/[.08]' : ''}`}>
                      <span className="text-sand/45">+{(l.j * 3.4).toFixed(1)}s</span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-gold">{l.ev[0]}</span>
                        <span className="text-sand/80">{l.ev[1]}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Côté serveur */}
              <div
                aria-hidden={!demo}
                className="ecrin-anim absolute box-border w-[360px] rounded-xl border border-gold/30 bg-ink-2/95 px-5 py-4 shadow-[0_30px_60px_rgba(0,0,0,.45)]"
                style={{ left: 630, top: 480, transform: `translateZ(${demo ? 110 : -300}px) rotateY(-6deg)`, opacity: demo ? 1 : 0 }}
              >
                <p className="annot text-[12px] text-gold">Côté serveur</p>
                <p className="font-fraunces mt-2 text-[22px] font-semibold leading-[1.25]">{st.srv[0]}</p>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-sand/75">{st.srv[1]}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= Téléphone : à plat, sans 3D ================= */}
      <div ref={mobileRef} className="lg:hidden">
        <div className="relative mx-auto" style={{ width: MOBILE_W + 20 }}>
          <div
            aria-hidden="true"
            className="absolute -inset-x-8 -bottom-7 h-10 rounded-[50%] blur-[4px] [background:radial-gradient(ellipse_at_50%_50%,rgba(0,0,0,.55),transparent_70%)]"
          />
          <Phone width={MOBILE_W} height={MOBILE_H} radius={40} inner={30} vt={vt}>
            {phoneScreen(MOBILE_W, st.img, long ? st.off ?? 0 : 0)}
            {tap(MOBILE_W, 40, true)}
            {st.sheet && sheet}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={glare(30)} />
          </Phone>
        </div>

        <div className={`${mono} mt-10 flex h-9 items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-lg border border-gold/25 bg-[#0b1320]/90 px-3 text-[11px]`}>
          <span aria-hidden="true" className="h-[7px] w-[7px] flex-none rounded-full" style={{ background: data.console.color }} />
          <span key={step} className="ecrin-rise text-gold">{st.ev[0]}</span>
          <span className="overflow-hidden text-ellipsis text-sand/70">{st.ev[1]}</span>
        </div>

        <ol ref={railRef} aria-label="Étapes de la démo" className="ecrin-snap relative -mx-5 mt-3 flex scroll-px-5 gap-2.5 overflow-x-auto px-5 sm:-mx-8 sm:scroll-px-8 sm:px-8">
          {steps.map((s, j) => (
            <li key={j} className="w-[236px] flex-none">
              <button
                type="button"
                aria-current={j === step ? 'step' : undefined}
                onClick={() => pick(j)}
                className={`flex min-h-[112px] w-full flex-col gap-1 rounded-[10px] border px-3.5 py-3 text-left ${
                  j === step ? 'border-gold bg-gold/[.12]' : 'border-sand/20 bg-ink-2/60'
                }`}
              >
                <span className={`${mono} text-[11px] text-gold`}>
                  {pad(j + 1)} / {pad(steps.length)}
                </span>
                <span className="text-[15px] font-semibold">{s.title}</span>
                <span className="text-xs leading-[1.4] text-sand/70">{s.srv[1]}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex items-center gap-3">
          {playButton}
          <span className="text-sm text-sand/60">{playing ? 'La démo avance seule' : 'Touche une étape pour la voir'}</span>
        </div>
      </div>
    </div>
  )
}

/** Téléphone réaliste : cadre titane, boutons latéraux, île. */
function Phone({
  width,
  height,
  radius,
  inner,
  vt,
  children,
}: {
  width: number
  height: number
  radius: number
  inner: number
  vt?: string
  children: ReactNode
}) {
  const p = width < 210 ? 10 : 12
  return (
    <div
      className="relative box-border shadow-[inset_0_0_0_1px_rgba(255,255,255,.18),0_40px_90px_rgba(0,0,0,.6)] [background:linear-gradient(145deg,#5a6371_0%,#1a212c_38%,#0d131c_62%,#444c59_100%)]"
      style={{ width: width + 2 * p, height: height + 2 * p, padding: p, borderRadius: radius }}
    >
      <span aria-hidden="true" className="absolute -left-[3px] w-[3px] rounded-l-sm bg-[#4a5260]" style={{ top: height * 0.22, height: height * 0.06 }} />
      <span aria-hidden="true" className="absolute -left-[3px] w-[3px] rounded-l-sm bg-[#4a5260]" style={{ top: height * 0.31, height: height * 0.1 }} />
      <span aria-hidden="true" className="absolute -right-[3px] w-[3px] rounded-r-sm bg-[#4a5260]" style={{ top: height * 0.29, height: height * 0.14 }} />
      <div
        className="relative overflow-hidden bg-sand shadow-[inset_0_0_0_2px_#05080d]"
        style={{ width, height, borderRadius: inner, viewTransitionName: vt }}
      >
        {children}
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-2 rounded-xl bg-[#05080d]"
          style={{ width: width * 0.32, height: width * 0.09, marginLeft: -width * 0.16 }}
        />
      </div>
    </div>
  )
}
