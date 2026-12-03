import type { Team } from "../league";

export function Crest({ id, size = 32 }: { id: Team; size?: number }) {
  return (
    <img
      className="crest"
      src={`/${id}.webp`}
      width={size}
      height={size}
      alt=""
      style={{ width: size, height: size }}
    />
  );
}
