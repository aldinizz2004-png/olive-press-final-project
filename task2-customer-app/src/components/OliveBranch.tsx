const LEAVES = [
  { x: 70, y: 118, r: -38 },
  { x: 112, y: 92, r: 30 },
  { x: 150, y: 80, r: -32 },
  { x: 192, y: 60, r: 26 },
  { x: 226, y: 52, r: -24 },
  { x: 262, y: 34, r: 20 },
];

const FRUIT = [
  { x: 128, y: 120 },
  { x: 204, y: 92 },
  { x: 244, y: 74 },
];

export function OliveBranch() {
  return (
    <svg className="olive-branch" viewBox="0 0 320 180" aria-hidden="true">
      <defs>
        <linearGradient id="leaf" x1="0" x2="1">
          <stop offset="0" stopColor="#c6d48a" />
          <stop offset="1" stopColor="#5f7432" />
        </linearGradient>
        <radialGradient id="olive" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#8a8f3a" />
          <stop offset="0.6" stopColor="#3d4417" />
          <stop offset="1" stopColor="#1d200b" />
        </radialGradient>
      </defs>
      <path d="M20 160 C90 120 170 90 300 24" fill="none" stroke="#6b5a2c" strokeWidth="3.5" strokeLinecap="round" />
      {LEAVES.map((leaf) => (
        <ellipse key={`${leaf.x}-${leaf.y}`} cx={leaf.x} cy={leaf.y} rx="26" ry="7.5" fill="url(#leaf)" opacity="0.92" transform={`rotate(${leaf.r} ${leaf.x} ${leaf.y})`} />
      ))}
      {FRUIT.map((fruit) => (
        <g key={`${fruit.x}-${fruit.y}`}>
          <ellipse cx={fruit.x} cy={fruit.y} rx="11" ry="14" fill="url(#olive)" />
          <ellipse cx={fruit.x - 3.5} cy={fruit.y - 5} rx="2.6" ry="3.6" fill="#fff" opacity="0.28" />
        </g>
      ))}
    </svg>
  );
}
