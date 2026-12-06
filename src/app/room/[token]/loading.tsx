export default function RoomLoading() {
  return (
    <main className="screen-shell">
      <section className="feedback-state glass-card" role="status" aria-live="polite">
        <div className="radar-loader" aria-hidden="true" />
        <h1>Opening room...</h1>
        <p className="error-state-message">Loading the room and its invite details.</p>
      </section>
    </main>
  );
}
