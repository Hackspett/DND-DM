import { imageUrl } from "../workspace-storage.service";

export type ProfileAvatarKind =
  | "person"
  | "monster"
  | "item"
  | "weapon"
  | "armor"
  | "effect";

interface ProfileAvatarProps {
  name: string;
  imageId: string | null;
  kind?: ProfileAvatarKind;
}

function ProfileAvatar({ name, imageId, kind = "person" }: ProfileAvatarProps) {
  if (imageId) {
    return <img className="profile-avatar-image" src={imageUrl(imageId)} alt={`${name} profile`} />;
  }
  return (
    <span className={`profile-avatar-fallback profile-avatar-fallback-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {renderAvatarIcon(kind)}
      </svg>
    </span>
  );
}

function renderAvatarIcon(kind: ProfileAvatarKind) {
  switch (kind) {
    case "person":
      return (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20c.7-3.5 3.4-5.5 7.5-5.5s6.8 2 7.5 5.5" />
        </>
      );
    case "monster":
      return (
        <>
          <path d="m5 5 4 4c1-.7 2-.9 3-.9s2 .2 3 .9l4-4-1 7c-.5 4-2.5 6.5-6 8-3.5-1.5-5.5-4-6-8L5 5Z" />
          <path d="M9 12h.01M15 12h.01M10 15h4" />
        </>
      );
    case "item":
      return (
        <>
          <path d="M9 3h6M10 3v5l-4 5v7h12v-7l-4-5V3M7 14h10" />
        </>
      );
    case "weapon":
      return (
        <>
          <path d="m14.5 5.5 4-4 4 4-4 4M17 8l-9.5 9.5M6 16l2 2M4 20l4-4M3 21l2-2" />
        </>
      );
    case "armor":
      return <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />;
    case "effect":
      return (
        <>
          <path d="M12 2v5M12 17v5M4.9 4.9l3.5 3.5m7.2 7.2 3.5 3.5M2 12h5m10 0h5M4.9 19.1l3.5-3.5m7.2-7.2 3.5-3.5" />
          <circle cx="12" cy="12" r="2" />
        </>
      );
  }
}

export default ProfileAvatar;
