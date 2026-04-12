import { Navigate, Route, Routes } from "react-router"

import { ProtectedRoute } from "@/lib/auth"
import { AuthPage } from "@/pages/AuthPage"
import { CallPage } from "@/pages/CallPage"
import { CallReviewPage } from "@/pages/CallReviewPage"
import { DashboardPage } from "@/pages/DashboardPage"
import { HomePage } from "@/pages/HomePage"

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/call" element={<ProtectedRoute><CallPage /></ProtectedRoute>} />
      <Route path="/review/:roomName" element={<ProtectedRoute><CallReviewPage /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
