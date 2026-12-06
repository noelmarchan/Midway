import { Suspense } from "react";
import RoomClient from "./RoomClient";

export const instant = false;

export default async function RoomPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <Suspense fallback={<main className="screen-shell"><section className="feedback-state glass-card"><h1>Opening room...</h1></section></main>}>
      <RoomClient token={token} />
    </Suspense>
  );
}
