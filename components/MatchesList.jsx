export function MatchesList({ matches, onDiscover, onReset }) {
  if (matches.length === 0) {
    return (
      <section aria-label="Mutual matches" className="empty">
        <div className="bigIcon">♡</div>
        <h2>No matches yet</h2>
        <p>When you both like each other, you&apos;ll meet here.</p>
        <button onClick={onDiscover}>Discover people</button>
      </section>
    );
  }

  return (
    <section aria-label="Mutual matches" className="scrollArea">
      <div className="matchList">
        {matches.map((profile) => (
          <article key={profile.id}>
            <img src={profile.photo} alt="" />
            <div>
              <h2>
                {profile.name}, {profile.age}
              </h2>
              <p>{profile.city}</p>
            </div>
            <span>Mutual ♡</span>
          </article>
        ))}
      </div>
      <button className="textButton" onClick={onReset}>
        Reset demo
      </button>
    </section>
  );
}
