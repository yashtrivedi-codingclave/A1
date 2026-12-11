"use client";

import { Suspense, useEffect, useState } from "react";
import { Provider } from "react-redux";
import { setupListeners } from "@reduxjs/toolkit/query";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { makeStore, type AppStore } from "@/lib/store";
import { NavigationProgress } from "@/components/layout/navigation-progress";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(makeStore);

  useEffect(() => setupListeners(store.dispatch), [store]);

  return (
    <Provider store={store}>
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      {children}
      <ToastContainer
        position="top-right"
        autoClose={3500}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="light"
      />
    </Provider>
  );
}
