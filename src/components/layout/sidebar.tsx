"use client";

import { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { NavList } from "./nav-list";

const STORAGE_KEY = "gaffer:sidebar-collapsed";
const TOGGLE_EVENT = "gaffer:sidebar-toggle";

// localStorage is an external store: read it via useSyncExternalStore so
// hydration starts from the server default and settles on the stored value
// without setState-in-effect. The custom event re-notifies this tab (the
// native "storage" event only fires in other tabs).
function subscribe(callback: () => void) {
  window.addEventListener(TOGGLE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(TOGGLE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readCollapsed() {
  return localStorage.getItem(STORAGE_KEY) === "1";
}

export function Sidebar() {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);

  function setCollapsed(next: boolean) {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    window.dispatchEvent(new Event(TOGGLE_EVENT));
  }

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="sticky top-0 hidden h-screen shrink-0 flex-col bg-sidebar lg:flex"
    >
      <NavList collapsed={collapsed} />
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        className="flex min-h-11 items-center justify-center gap-2 border-t border-green-800 bg-sidebar py-3 text-sm text-green-100 hover:bg-green-800 hover:text-white"
      >
        {collapsed ? (
          <ChevronsRight className="h-4 w-4" />
        ) : (
          <>
            <ChevronsLeft className="h-4 w-4" /> Collapse
          </>
        )}
      </button>
    </motion.aside>
  );
}
