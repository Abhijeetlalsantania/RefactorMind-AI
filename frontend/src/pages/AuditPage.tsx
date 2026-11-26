import { useState, useEffect } from "react"
import {
  ShieldCheck,
  History,
  ArrowDownToLine,
  Search,
  Filter,
  RefreshCw,
  Clock,
  User,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Undo2,
  FileText,
  ChevronRight,
  ExternalLink,
  Loader2
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { apiClient, type AuditEvent } from "@/lib/api-client"
import { mockAuditEvents } from "@/lib/mock-data"

export function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL")
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null)

  const loadAuditTrail = async () => {
    setIsLoading(true)
    try {
      const data = await apiClient.getAuditTrail()
      if (data && data.length > 0) {
        setEvents(data)
      } else {
        // Fallback to rich mock data
        const fallback: AuditEvent[] = mockAuditEvents.map((m) => ({
          id: m.id,
          project_id: "proj-1",
          action: m.action,
          actor: m.user,
          details_json: { target: m.target, details: m.details, status: m.status },
          timestamp: m.timestamp,
        }))
        setEvents(fallback)
      }
    } catch {
      const fallback: AuditEvent[] = mockAuditEvents.map((m) => ({
        id: m.id,
        project_id: "proj-1",
        action: m.action,
        actor: m.user,
        details_json: { target: m.target, details: m.details, status: m.status },
        timestamp: m.timestamp,
      }))
      setEvents(fallback)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAuditTrail()
  }, [])

  // Filtered events
  const filteredEvents = events.filter((evt) => {
    const matchesSearch =
      evt.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.actor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      JSON.stringify(evt.details_json).toLowerCase().includes(searchQuery.toLowerCase())

    if (!matchesSearch) return false

    if (selectedFilter === "ALL") return true
    if (selectedFilter === "ACCEPT") return evt.action.includes("ACCEPT")
    if (selectedFilter === "REJECT") return evt.action.includes("REJECT")
    if (selectedFilter === "UNDO") return evt.action.includes("UNDO")
    if (selectedFilter === "SCAN") return evt.action.includes("SCAN") || evt.action.includes("INTAKE")
    return true
  })

  // Export audit trail to CSV
  const handleExportCSV = () => {
    const headers = ["Timestamp", "Action", "Operator", "Project ID", "Details JSON"]
    const rows = filteredEvents.map((e) => [
      `"${e.timestamp}"`,
      `"${e.action}"`,
      `"${e.actor}"`,
      `"${e.project_id || 'Global'}"`,
      `"${JSON.stringify(e.details_json).replace(/"/g, '""')}"`,
    ])

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `refactormind_audit_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[var(--brand-teal)]" />
            Decision & Security Audit Trail
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Tamper-evident chronological log of all scans, AI proposals, patch reviews, and sandboxed validations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAuditTrail}
            className="gap-1.5"
            disabled={isLoading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="default" size="sm" onClick={handleExportCSV} className="gap-2">
            <ArrowDownToLine className="h-4 w-4" /> Export Audit CSV
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search className="h-4 w-4 text-[var(--text-dim)] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit actions, operators, or target files..."
            className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none font-sans"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {["ALL", "ACCEPT", "REJECT", "UNDO", "SCAN"].map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                selectedFilter === filter
                  ? "bg-[var(--brand-glow)] text-[var(--brand-indigo)] border border-[var(--brand-indigo)]/40"
                  : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </Card>

      {/* Audit Events Table */}
      <Card className="p-0 overflow-hidden border-token">
        {isLoading ? (
          <div className="py-16 text-center space-y-2">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--brand-indigo)] mx-auto" />
            <p className="text-xs text-[var(--text-muted)] font-mono">Loading tamper-evident audit records...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="py-16 text-center text-xs text-[var(--text-muted)]">
            No audit records match your search filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-elevated)] border-b border-token text-[var(--text-dim)] uppercase font-mono tracking-wider">
                <tr>
                  <th className="py-3 px-4">Timestamp (UTC)</th>
                  <th className="py-3 px-4">Event Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Target Context</th>
                  <th className="py-3 px-4">Summary Details</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {filteredEvents.map((evt) => {
                  const isAccept = evt.action.includes("ACCEPT")
                  const isReject = evt.action.includes("REJECT")
                  const isUndo = evt.action.includes("UNDO")
                  const isScan = evt.action.includes("SCAN") || evt.action.includes("INTAKE")

                  return (
                    <tr
                      key={evt.id}
                      className="hover:bg-[var(--bg-elevated)]/50 transition-colors cursor-pointer"
                      onClick={() => setSelectedEvent(evt)}
                    >
                      <td className="py-3 px-4 font-mono text-[var(--text-dim)] whitespace-nowrap">
                        {new Date(evt.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[var(--text-primary)]">
                        <div className="flex items-center gap-1.5">
                          {isAccept && <CheckCircle2 className="h-4 w-4 text-[var(--semantic-success)]" />}
                          {isReject && <XCircle className="h-4 w-4 text-[var(--severity-critical)]" />}
                          {isUndo && <Undo2 className="h-4 w-4 text-[var(--brand-teal)]" />}
                          {isScan && <FileText className="h-4 w-4 text-[var(--brand-indigo)]" />}
                          <span>{evt.action}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[var(--text-muted)] flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-[var(--text-dim)]" />
                        <span>{evt.actor}</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[var(--brand-indigo)]">
                        {evt.details_json?.rule_id || evt.details_json?.target || evt.project_id?.slice(0, 8) || "System"}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-muted)] max-w-xs truncate">
                        {evt.details_json?.comment || evt.details_json?.details || JSON.stringify(evt.details_json)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px]">
                          View <ChevronRight className="h-3 w-3 ml-1" />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal / Card for Detailed Event Inspection */}
      {selectedEvent && (
        <Card glass className="p-6 border-token animate-in fade-in-50">
          <div className="flex items-center justify-between border-b border-token pb-3 mb-4">
            <div>
              <span className="text-[10px] uppercase font-mono text-[var(--brand-teal)] font-bold">
                Audit Record Inspector
              </span>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {selectedEvent.action} — Event ID: {selectedEvent.id}
              </h3>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedEvent(null)}>
              Close
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-4">
            <div>
              <span className="text-[var(--text-dim)] uppercase font-semibold">Timestamp</span>
              <p className="font-mono text-[var(--text-primary)] mt-0.5">{selectedEvent.timestamp}</p>
            </div>
            <div>
              <span className="text-[var(--text-dim)] uppercase font-semibold">Operator / Actor</span>
              <p className="text-[var(--text-primary)] mt-0.5">{selectedEvent.actor}</p>
            </div>
          </div>

          <div>
            <span className="text-xs text-[var(--text-dim)] uppercase font-semibold">Full Payload Details</span>
            <pre className="mt-1 p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[11px] font-mono text-[var(--text-muted)] overflow-x-auto whitespace-pre leading-relaxed">
              {JSON.stringify(selectedEvent.details_json, null, 2)}
            </pre>
          </div>
        </Card>
      )}
    </div>
  )
}
