import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, TerminalSquare, X, Maximize2, Minimize2, ChevronDown } from 'lucide-react'
import type { Token } from './lib/hinkalClient'
export const short = (s: string) => s.slice(0, 8) + '…' + s.slice(-6)
export const pretty = (o: unknown) => JSON.stringify(o, null, 2)
export function CopyButton({ value, label = '' }: { value: string; label?: string }) {
  const [msg, set] = useState('')
  return (
    <button
      className="icon copy"
      aria-label={label || 'Copy to clipboard'}
      title={msg || label || 'Copy to clipboard'}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          set('Copied')
        } catch {
          set('Copy failed')
        }
        setTimeout(() => set(''), 2000)
      }}
    >
      {msg === 'Copied' ? <Check /> : <Copy />}
      {msg || label}
    </button>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <h2>
          {title}
          <button className="icon end" aria-label="Close" onClick={close}>
            <X />
          </button>
        </h2>
        {children}
      </div>
    </dialog>
  )
}
function Highlight({ code }: { code: string }) {
  return (
    <pre>
      {code.split('\n').map((line, i) => (
        <span className="line" key={i}>
          <i>{i + 1}</i>
          <span>
            {line
              .split(
                /("(?:[^"\\]|\\.)*"|'[^']*'|\b(?:const|await|import|from|true|false|POST|\d+n?)\b|https:\/\/\S+|^x-hinkal-request-signature|^Content-Type)/g,
              )
              .map((part, j, all) => {
                const color =
                  j % 2 === 0
                    ? ''
                    : part.startsWith('"') || part.startsWith("'")
                      ? all[j + 1]?.startsWith(':')
                        ? 'key'
                        : 'str'
                      : part.includes('-')
                        ? 'key'
                        : part === 'POST'
                          ? 'verb'
                          : 'kw'
                return (
                  <span className={color} key={j}>
                    {part}
                  </span>
                )
              })}
          </span>
        </span>
      ))}
    </pre>
  )
}
export function Terminal({
  title,
  tabs,
  active,
  onTab,
  footer,
}: {
  title: string
  tabs: Record<string, { text: string; copy?: string }>
  active: string
  onTab: (s: string) => void
  footer: ReactNode
}) {
  const [large, set] = useState(false)
  const code = tabs[active]
  const inner = (
    <section className="terminal">
      <h2>
        <TerminalSquare />
        {title}
        <button
          className="icon end"
          aria-label={large ? 'Minimize' : 'Expand preview'}
          onClick={() => set(!large)}
        >
          {large ? <Minimize2 /> : <Maximize2 />}
        </button>
      </h2>
      <div className="tabs">
        {Object.keys(tabs).map((t) => (
          <button key={t} onClick={() => onTab(t)} aria-pressed={active === t}>
            {t}
          </button>
        ))}
        <CopyButton value={code.copy ?? code.text} />
      </div>
      <div className="code" key={active}>
        <Highlight code={code.text} />
      </div>
      <div className="terminalFoot">{footer}</div>
    </section>
  )
  return large ? (
    <>
      <div />
      <Dialog title={title} close={() => set(false)}>
        {inner}
      </Dialog>
    </>
  ) : (
    inner
  )
}

export function Coin({ symbol }: { symbol: string }) {
  if (symbol === 'USDT')
    return (
      <svg width="23" height="23" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" fill="#26a17b" />
        <path d="M5.5 5.6h13v2.8h-5v10h-3v-10h-5Z" fill="white" />
        <ellipse cx="12" cy="11.7" rx="8.3" ry="1.6" stroke="white" fill="none" />
      </svg>
    )
  if (symbol === 'BNB')
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="#eeb10b">
        <path d="m12 0 7 7-2.8 2.8L12 5.6 7.8 9.8 5 7ZM3 9l3 3-3 3-3-3Zm18 0 3 3-3 3-3-3Zm-9 0 3 3-3 3-3-3Zm0 15-7-7 2.8-2.8 4.2 4.2 4.2-4.2L19 17Z" />
      </svg>
    )
  return <b className="coin">{symbol[0]}</b>
}
export function Tokens({ tokens, value, set }: { tokens: Token[]; value: Token; set: (s: string) => void }) {
  return (
    <div className="token">
      <Coin symbol={value.symbol} />
      {value.symbol}
      <ChevronDown />
      <select aria-label="Select token" value={value.symbol} onChange={(e) => set(e.target.value)}>
        {tokens.map((t) => (
          <option key={t.address} value={t.symbol}>
            {t.symbol} · {t.name}
          </option>
        ))}
      </select>
    </div>
  )
}
