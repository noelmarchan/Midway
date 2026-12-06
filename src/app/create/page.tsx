import Link from "next/link";
import { ArrowLeft, Copy, MapPin, Share2, Users } from "lucide-react";

const joined = [
  { name: "You", initials: "YO", color: "var(--participant-1)", status: "Location shared" },
  { name: "Amara", initials: "AM", color: "var(--participant-2)", status: "Waiting" },
  { name: "Leo", initials: "LE", color: "var(--participant-3)", status: "Joined" },
];

export default function CreateRoomPage() {
  return (
    <main className="screen-shell">
      <header className="screen-header">
        <Link className="icon-button" href="/" aria-label="Back home">
          <ArrowLeft size={20} />
        </Link>
        <div className="brand-mark compact" aria-hidden="true"><MapPin size={16} /></div>
        <span>Midway</span>
      </header>

      <section className="create-layout">
        <div className="create-form glass-card">
          <p className="eyebrow">New meet-up</p>
          <h1>Create your room</h1>
          <label htmlFor="room-name">Meet-up name</label>
          <input id="room-name" defaultValue="Friday dinner" />

          <div className="invite-block">
            <span>Invite link</span>
            <div className="invite-link">
              <code>midway.app/r/MID-4821</code>
              <button className="icon-button" aria-label="Copy invite link"><Copy size={18} /></button>
            </div>
            <div className="short-code"><span>Short code</span><strong>MID-4821</strong></div>
            <button className="secondary-button full-button"><Share2 size={18} /> Share invite</button>
          </div>

          <Link className="primary-button full-button" href="/room/demo?view=join">
            Open live room
          </Link>
        </div>

        <aside className="joined-panel glass-card">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Live room</p>
              <h2>People joined</h2>
            </div>
            <span className="count-badge"><Users size={15} /> 3 / 10</span>
          </div>
          <div className="participant-list">
            {joined.map((person) => (
              <div className="participant-row" key={person.name}>
                <div className="avatar" style={{ background: person.color }}>{person.initials}</div>
                <div><strong>{person.name}</strong><span>{person.status}</span></div>
                <span className="status-chip">{person.status}</span>
              </div>
            ))}
          </div>
        </aside>
      </section>
    </main>
  );
}
