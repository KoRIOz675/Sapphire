import { useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import GlobalSearch from "./GlobalSearch";
import UpdateNotice from "./UpdateNotice";
import { ShortcutProvider } from "../context/ShortcutContext";
import { useGlobalShortcuts } from "../hooks/useGlobalShortcuts";

function LayoutInner() {
  const searchRef = useRef<HTMLInputElement>(null);
  useGlobalShortcuts(searchRef);
  // The graph uses the whole width and height of the main area.
  const fullBleed = useLocation().pathname === "/graph";

  return (
    <div className="flex h-screen w-screen">
      <Sidebar searchSlot={<GlobalSearch ref={searchRef} />} />
      <main className="flex-1 overflow-auto bg-slate-50">
        <div className={fullBleed ? "h-full p-6" : "mx-auto max-w-7xl p-6"}>
          <Outlet />
        </div>
      </main>
      <UpdateNotice />
    </div>
  );
}

export default function Layout() {
  return (
    <ShortcutProvider>
      <LayoutInner />
    </ShortcutProvider>
  );
}
