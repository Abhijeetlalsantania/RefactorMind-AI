import { ShieldCheck, History, ArrowDownToLine } from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { mockAuditEvents } from "@/lib/mock-data"

export function AuditPage() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[var(--brand-teal)]" />
            Decision & System Audit Log
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Tamper-evident chronological record of all scans, AI queries, diff reviews, and sandbox executions.
          </p>
        </div>

        <Button variant="outline" size="sm" className="gap-2">
          <ArrowDownToLine className="h-4 w-4" /> Export Audit CSV
        </Button>
      </div>

      <Card className="p-0 overflow-hidden border-token">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] border-b border-token text-[var(--text-dim)] uppercase font-mono tracking-wider">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action Event</th>
                <th className="py-3 px-4">Operator</th>
                <th className="py-3 px-4">Target Entity</th>
                <th className="py-3 px-4">Verification Details</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {mockAuditEvents.map((evt) => (
                <tr key={evt.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                  <td className="py-3 px-4 font-mono text-[var(--text-dim)]">
                    {evt.timestamp}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[var(--text-primary)]">
                    {evt.action}
                  </td>
                  <td className="py-3 px-4 text-[var(--text-muted)]">
                    {evt.user}
                  </td>
                  <td className="py-3 px-4 font-mono text-[var(--brand-indigo)]">
                    {evt.target}
                  </td>
                  <td className="py-3 px-4 text-[var(--text-muted)] max-w-xs truncate">
                    {evt.details}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] border border-[var(--semantic-success-border)]">
                      {evt.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
