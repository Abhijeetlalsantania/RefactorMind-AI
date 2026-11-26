import { describe, it, expect, vi, beforeEach } from "vitest"
import { cn } from "../utils"
import { apiClient } from "../api-client"

describe("cn utility", () => {
  it("merges conditional class names cleanly", () => {
    expect(cn("px-4", "py-2", false && "hidden", "bg-app")).toBe("px-4 py-2 bg-app")
  })

  it("resolves conflicting Tailwind classes using tailwind-merge", () => {
    expect(cn("px-2", "px-6")).toBe("px-6")
  })
})

describe("apiClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("builds correct report URLs for json, csv, and html", () => {
    expect(apiClient.getRunReportUrl("run-123", "html")).toBe("/api/analysis-runs/run-123/report?format=html")
    expect(apiClient.getRunReportUrl("run-123", "csv")).toBe("/api/analysis-runs/run-123/report?format=csv")
    expect(apiClient.getRunReportUrl("run-123", "json")).toBe("/api/analysis-runs/run-123/report?format=json")
  })

  it("calls /api/quick-scan with code and language payload", async () => {
    const mockResp = {
      language: "python",
      total_lines: 3,
      health_score: 100,
      health_grade: "A",
      findings: [],
      quick_wins: [],
    }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResp,
    })
    vi.stubGlobal("fetch", fetchMock)

    const result = await apiClient.quickScan("x = 1", "python")
    expect(fetchMock).toHaveBeenCalledWith("/api/quick-scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "x = 1", language: "python" }),
    })
    expect(result.health_grade).toBe("A")
  })

  it("throws descriptive error when backend returns non-OK status", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ detail: "Invalid ZIP archive" }),
    })
    vi.stubGlobal("fetch", fetchMock)

    await expect(apiClient.quickScan("bad", "python")).rejects.toThrow("Invalid ZIP archive")
  })
})
