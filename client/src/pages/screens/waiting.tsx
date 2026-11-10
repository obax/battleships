import type { GameResponse } from '@battleships/shared/api'
import { CopyLink } from '../../components/copy-link'
import { Banner, Panel } from '../../components/ui'

export function WaitingScreen({ view }: { view: GameResponse }) {
  return (
    <div className="flex flex-col gap-4">
      <Banner>Waiting for your opponent to join…</Banner>
      {view.invitePath && (
        <Panel>
          <p className="mb-3 text-sm text-slate-600">
            Send this link to your opponent. The game starts as soon as they
            open it.
          </p>
          <CopyLink
            label="Opponent's link"
            url={`${window.location.origin}${view.invitePath}`}
          />
        </Panel>
      )}
    </div>
  )
}
