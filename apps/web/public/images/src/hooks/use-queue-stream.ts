"use client";

import { useEffect, useRef } from "react";

/**
 * Connects to `/api/bff/queue/stream` (BFF SSE proxy -> internal NestJS API)
 * unless overridden via `NEXT_PUBLIC_API_URL`. Keeps Backend 100% private on
 * Azure Container Apps with no build-time URL baking required.
 */
export function useQueueStream(onChanged: () => void): void {
  const callbackRef = useRef(onChanged);
  useEffect(() => {
    callbackRef.current = onChanged;
  });

  useEffect(() => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const streamUrl = baseUrl
      ? `${baseUrl.replace(/\/+$/, "")}/queue/stream`
      : "/api/bff/queue/stream";
    const source = new EventSource(streamUrl);

    const handleChanged = () => callbackRef.current();
    source.addEventListener("changed", handleChanged);

    return () => {
      source.removeEventListener("changed", handleChanged);
      source.close();
    };
  }, []);
}
