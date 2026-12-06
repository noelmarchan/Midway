"use client";

import { ErrorState } from "@/components/feedback/ErrorState";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="screen-shell">
      <ErrorState
        title="This screen couldn't load"
        message="Something interrupted the page. You can try loading it again."
        onRetry={reset}
      />
    </main>
  );
}
