export default function Navbar({ user, activePage, onNavigate, onLogout }) {
  const navItems = [
    { id: "Events", label: "Explore Events" },
    { id: "Bookings", label: "My Bookings" },
    ...(user.role === "admin" ? [{ id: "Admin", label: "Admin Panel" }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/15 font-bold text-teal-400 ring-1 ring-teal-500/30">
            EB
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-white">
              EventBook
            </span>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="truncate max-w-[180px]">{user.email}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  user.role === "admin"
                    ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                    : "bg-teal-500/15 text-teal-300 ring-1 ring-teal-500/30"
                }`}
              >
                {user.role}
              </span>
            </div>
          </div>
        </div>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          {navItems.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-teal-500 text-slate-950 shadow-sm shadow-teal-500/20"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            onClick={onLogout}
            className="ml-1 rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300"
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}
