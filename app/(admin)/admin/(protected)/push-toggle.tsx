"use client";
import { useState, useEffect } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { useSubscribePushMutation, useUnsubscribePushMutation } from "@/lib/services/api";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!;

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export function PushToggle() {
  const [status, setStatus] = useState<"loading" | "unsupported" | "subscribed" | "unsubscribed">("loading");
  const [subscribePush] = useSubscribePushMutation();
  const [unsubscribePush] = useUnsubscribePushMutation();

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      queueMicrotask(() => setStatus("unsupported"));
      return;
    }
    navigator.serviceWorker.register("/sw.js").then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      setStatus(sub ? "subscribed" : "unsubscribed");
    });
  }, []);

  async function subscribe() {
    setStatus("loading");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      await subscribePush(sub.toJSON()).unwrap();
      setStatus("subscribed");
      toast.success("Push notifications enabled!");
    } catch {
      setStatus("unsubscribed");
      toast.error("Could not enable push notifications.");
    }
  }

  async function unsubscribe() {
    setStatus("loading");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await unsubscribePush({ endpoint: sub.endpoint }).unwrap();
        await sub.unsubscribe();
      }
      setStatus("unsubscribed");
      toast.success("Push notifications disabled");
    } catch {
      setStatus("subscribed");
      toast.error("Could not disable push notifications.");
    }
  }

  if (status === "unsupported") return null;

  if (status === "loading") {
    return (
      <Button variant="outline" size="sm" disabled>
        <Loader2 size={14} className="animate-spin mr-2" /> Checking…
      </Button>
    );
  }

  if (status === "subscribed") {
    return (
      <Button variant="outline" size="sm" onClick={unsubscribe} className="text-[var(--navy-700)] border-[var(--navy-300)] hover:bg-[var(--navy-50)] hover:text-[var(--navy-900)]">
        <Bell size={14} className="mr-2 text-[var(--navy-600)]" />
        Push Notifications ON
      </Button>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={subscribe}>
      <BellOff size={14} className="mr-2" />
      Enable Push Notifications
    </Button>
  );
}
