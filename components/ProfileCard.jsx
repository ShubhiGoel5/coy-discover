import { SWIPE_DISTANCE } from "../hooks/useSwipeGesture";

/** How a card is positioned for a given drag offset. */
export function dragTransform({ x, y }) {
  return `translate(${x}px, ${y * 0.35}px) rotate(${x / 18}deg)`;
}

function Stamp({ dragX }) {
  if (Math.abs(dragX) < 10) return null;
  const like = dragX > 0;
  return (
    <span
      className={`stamp ${like ? "like" : "pass"}`}
      style={{ opacity: Math.min(Math.abs(dragX) / SWIPE_DISTANCE, 1) }}
      aria-hidden="true"
    >
      {like ? "LIKE" : "PASS"}
    </span>
  );
}

export function ProfileCard({ profile, dragX = 0, className = "", cardRef, ...props }) {
  return (
    <article ref={cardRef} className={`profile ${className}`} {...props}>
      <div className="portrait">
        <img
          draggable="false"
          src={profile.photo}
          alt={`Illustrated portrait of ${profile.name}`}
        />
        <Stamp dragX={dragX} />
      </div>
      <div className="details">
        <h2>
          {profile.name}, <span>{profile.age}</span>
        </h2>
        <p className="city">⌖ {profile.city}</p>
        <p className="bio">{profile.bio}</p>
        <div className="interests">
          {profile.interests.map((interest) => (
            <span key={interest}>{interest}</span>
          ))}
        </div>
      </div>
    </article>
  );
}
