"use client";
import { createContext, useContext, useState } from "react";

const AdminNavCtx = createContext<{ open: boolean; setOpen: (v: boolean) => void }>({
  open: false,
  setOpen: () => {},
});

export function AdminNavProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <AdminNavCtx.Provider value={{ open, setOpen }}>{children}</AdminNavCtx.Provider>;
}

export function useAdminNav() {
  return useContext(AdminNavCtx);
}
