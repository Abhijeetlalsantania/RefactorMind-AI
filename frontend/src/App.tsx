import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AppShell } from "./components/layout/AppShell"
import { LandingPage } from "./pages/LandingPage"
import { DashboardPage } from "./pages/DashboardPage"
import { NewScanPage } from "./pages/NewScanPage"
import { ResultsPage } from "./pages/ResultsPage"
import { SuggestionReviewPage } from "./pages/SuggestionReviewPage"
import { HistoryPage } from "./pages/HistoryPage"
import { LearnPage } from "./pages/LearnPage"
import { SettingsPage } from "./pages/SettingsPage"
import { AuditPage } from "./pages/AuditPage"
import { ArchitecturePage } from "./pages/ArchitecturePage"

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing Page */}
        <Route path="/" element={<LandingPage />} />

        {/* Architecture Viva Map */}
        <Route path="/architecture" element={<ArchitecturePage />} />

        {/* Application Shell */}
        <Route path="/app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="new" element={<NewScanPage />} />
          <Route path="runs" element={<ResultsPage />} />
          <Route path="runs/:id" element={<ResultsPage />} />
          <Route path="suggestions" element={<SuggestionReviewPage />} />
          <Route path="suggestions/:id" element={<SuggestionReviewPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="projects/:id/history" element={<HistoryPage />} />
          <Route path="learn" element={<LearnPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="audit" element={<AuditPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
