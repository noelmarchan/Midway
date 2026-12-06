"use client";

import { FormEvent, useState } from "react";

export function AddressFallback({
  onSubmit,
  onCancel,
}: {
  onSubmit: (latitude: number, longitude: number, displayName: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(address.trim())}`);
      const data = await response.json() as { latitude?: number; longitude?: number; displayName?: string; error?: string };
      if (!response.ok || data.latitude === undefined || data.longitude === undefined) {
        throw new Error(data.error ?? "Could not find that address.");
      }
      await onSubmit(data.latitude, data.longitude, data.displayName ?? address.trim());
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not find that address.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form className="address-fallback" onSubmit={submit}>
      <label htmlFor="address">Meet-up address</label>
      <input id="address" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street address or place" />
      {error && <p className="error-message" role="alert">{error}</p>}
      <button className="primary-button full-button" type="submit" disabled={!address.trim() || isLoading}>
        {isLoading ? "Finding address..." : "Use this address"}
      </button>
      <button className="text-button" type="button" onClick={onCancel}>Back to location</button>
    </form>
  );
}
