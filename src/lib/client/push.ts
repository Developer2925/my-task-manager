"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

export type PushState = "loading" | "unsupported" | "unconfigured" | "denied" | "off" | "on";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(b64: string) {
  const raw = atob(b64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64.length / 4) * 4, "="));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Web Push for this device: register the worker, ask permission, store the subscription. */
export function usePush() {
  const [state, setState] = useState<PushState>("loading");

  useEffect(() => {
    let live = true;
    (async () => {
      if (!supported()) return live && setState("unsupported");
      if (!KEY) return live && setState("unconfigured");
      if (Notification.permission === "denied") return live && setState("denied");
      const reg = await navigator.serviceWorker.register("/sw.js").catch(() => null);
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (live) setState(sub ? "on" : "off");
    })();
    return () => { live = false; };
  }, []);

  const enable = useCallback(async () => {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { setState(perm === "denied" ? "denied" : "off"); throw new Error("Notifications are blocked for this site."); }
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }));
    const j = sub.toJSON();
    await api("/api/push/subscribe", "POST", { endpoint: j.endpoint, keys: { p256dh: j.keys?.p256dh, auth: j.keys?.auth } });
    setState("on");
  }, []);

  const disable = useCallback(async () => {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) { await api("/api/push/subscribe", "DELETE", { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
    setState("off");
  }, []);

  return { state, enable, disable };
}
