import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/context/AuthContext";
import { AdminRoute, ProtectedRoute, GuestRoute } from "@/components/layout/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageSpinner } from "@/components/ui/Spinner";

import { LoginPage } from "@/pages/auth/LoginPage";
import { SignupPage } from "@/pages/auth/SignupPage";
import { ConfirmEmailPage } from "@/pages/auth/ConfirmEmailPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";

// The POS screen is where every shift starts, so it (and everything it always needs —
// cart, search, auth, layout) stays in the main bundle. The other pages are visited less
// often and, in the Reports page's case, pull in the fairly large `recharts` charting
// library, so they're only fetched once the cashier actually navigates to them.
import { PosPage } from "@/pages/pos/PosPage";
const SalesPage = lazy(() => import("@/pages/sales/SalesPage").then((m) => ({ default: m.SalesPage })));
const MedicinesPage = lazy(() => import("@/pages/medicines/MedicinesPage").then((m) => ({ default: m.MedicinesPage })));
const NeededMedicinesPage = lazy(() => import("@/pages/medicines/NeededMedicinesPage").then((m) => ({ default: m.NeededMedicinesPage })));
const ServicesPage = lazy(() => import("@/pages/services/ServicesPage").then((m) => ({ default: m.ServicesPage })));
const ReportsPage = lazy(() => import("@/pages/reports/ReportsPage").then((m) => ({ default: m.ReportsPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30 * 1000,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/confirm-email" element={<ConfirmEmailPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<PosPage />} />
                  <Route
                    path="/sales"
                    element={
                      <Suspense fallback={<PageSpinner />}>
                        <SalesPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/medicines"
                    element={
                      <Suspense fallback={<PageSpinner />}>
                        <MedicinesPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/needed-medicines"
                    element={
                      <Suspense fallback={<PageSpinner />}>
                        <NeededMedicinesPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/services"
                    element={
                      <Suspense fallback={<PageSpinner />}>
                        <ServicesPage />
                      </Suspense>
                    }
                  />
                  <Route element={<AdminRoute />}>
                    <Route
                      path="/reports"
                      element={
                        <Suspense fallback={<PageSpinner />}>
                          <ReportsPage />
                        </Suspense>
                      }
                    />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
