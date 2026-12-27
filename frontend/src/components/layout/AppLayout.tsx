import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Receipt,
  Pill,
  ClipboardList,
  Stethoscope,
  BarChart3,
  LogOut,
  Menu,
  X,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AddCashierDialog } from "@/components/shared/AddCashierDialog";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; }>;
  end?: boolean;
  adminOnly?: boolean;
}

const allNavItems: NavItem[] = [
  { to: "/", label: "الكاشير", icon: ShoppingCart, end: true },
  { to: "/sales", label: "الفواتير", icon: Receipt },
  { to: "/medicines", label: "الأدوية", icon: Pill },
  { to: "/needed-medicines", label: "أدوية مطلوبة", icon: ClipboardList },
  { to: "/services", label: "الخدمات", icon: Stethoscope },
  { to: "/reports", label: "التقارير", icon: BarChart3, adminOnly: true },
];

export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navItems = allNavItems.filter((item) => isAdmin || !item.adminOnly);
  const [addingCashier, setAddingCashier] = useState(false);
  const onAddCashier = isAdmin ? () => setAddingCashier(true) : undefined;
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-ink-50 via-white to-brand-50">
      {/* Sidebar — desktop */}
      <aside className="hidden w-[280px] shrink-0 flex-col border-l border-ink-100 bg-white/90 shadow-[0_0_0_1px_rgba(31,28,25,0.02)] backdrop-blur-sm lg:flex">
        <SidebarContent user={user} navItems={navItems} onLogout={handleLogout} onAddCashier={onAddCashier} />
      </aside>

      {/* Sidebar — mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-72 flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-ink-100 p-3">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-700">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Pill className="h-4 w-4" />
                </div>
                نظام الصيدلية
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarContent
              user={user}
              navItems={navItems}
              onLogout={handleLogout}
              onAddCashier={onAddCashier}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      <AddCashierDialog open={addingCashier} onClose={() => setAddingCashier(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar — mobile only */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-ink-100 bg-white/90 px-4 shadow-sm backdrop-blur-sm lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 font-extrabold text-brand-700">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
              <Pill className="h-4 w-4" />
            </div>
            نظام الصيدلية
          </div>
          <div className="w-9" />
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] p-4 lg:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  user,
  navItems,
  onLogout,
  onAddCashier,
  onNavigate,
}: {
  user: { firstName: string; lastName: string; email?: string; username?: string; } | null;
  navItems: NavItem[];
  onLogout: () => void;
  onAddCashier?: () => void;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-3 border-b border-ink-100 bg-gradient-to-r from-brand-50 via-white to-brand-50 px-4 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
          <Pill className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-extrabold text-ink-900">نظام الصيدلية</p>
          <p className="text-[11px] text-ink-500">Pharmacy Management</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all",
                isActive
                  ? "bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100"
                  : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
              )
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-ink-100 p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-ink-50 px-3 py-2.5 ring-1 ring-ink-100">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <UserIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-800">
              {user ? (user.username || `${user.firstName} ${user.lastName}`) : "..."}
            </p>
          </div>
        </div>
        {onAddCashier && (
          <button
            onClick={onAddCashier}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-600 transition hover:bg-ink-50 hover:text-ink-900"
          >
            <UserPlus className="h-[18px] w-[18px]" />
            إضافة كاشير
          </button>
        )}
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-danger-600 transition hover:bg-danger-50"
        >
          <LogOut className="h-[18px] w-[18px]" />
          تسجيل الخروج
        </button>
      </div>
    </>
  );
}
