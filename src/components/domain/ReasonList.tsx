import { AlertTriangle, Check } from 'lucide-react'

/**
 * The dashboard never shows an opaque verdict. Every score is accompanied by
 * the evidence for it and the concerns against it, in plain language.
 */
export function ReasonList({
  reasons,
  risks,
  dense,
}: {
  reasons: string[]
  risks: string[]
  dense?: boolean
}) {
  if (reasons.length === 0 && risks.length === 0) {
    return <p className="text-xs text-ink-faint">No evidence recorded for this evaluation.</p>
  }
  return (
    <div className={dense ? 'space-y-2' : 'space-y-3'}>
      {reasons.length > 0 && (
        <div>
          <p className="label mb-1.5">Supporting evidence</p>
          <ul className="space-y-1">
            {reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-1.5 text-xs text-ink-muted">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-up" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {risks.length > 0 && (
        <div>
          <p className="label mb-1.5">Risks &amp; concerns</p>
          <ul className="space-y-1">
            {risks.map((risk) => (
              <li key={risk} className="flex items-start gap-1.5 text-xs text-ink-muted">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-warn" />
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
