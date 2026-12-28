"use client";
import { useEffect } from "react";

/** iOS Safari ignores user-scalable=no for pinch, so the gesture is cancelled here. */
export function NoZoom() {
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    document.addEventListener("gesturestart", stop);
    return () => document.removeEventListener("gesturestart", stop);
  }, []);
  return null;
}
