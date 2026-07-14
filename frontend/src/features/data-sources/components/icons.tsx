import React from 'react';

// PostgreSQL Icon SVG
export function PostgreSQLIcon() {
  return (
    <svg viewBox="0 0 60 60" width="36" height="36" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="30" cy="12" rx="18" ry="8" fill="#336791" />
      <rect x="12" y="12" width="36" height="28" fill="#336791" />
      <ellipse cx="30" cy="40" rx="18" ry="8" fill="#285680" />
      <ellipse cx="30" cy="12" rx="18" ry="8" fill="#336791" />
      <ellipse cx="30" cy="12" rx="14" ry="5.5" fill="#4a90c4" />
      <path d="M30 4 C18 4 12 8 12 12 L12 40 C12 44.4 20.1 48 30 48 C39.9 48 48 44.4 48 40 L48 12 C48 7.6 42 4 30 4Z" fill="none" stroke="#fff" strokeWidth="0.5" opacity="0.2"/>
      <text x="30" y="45" textAnchor="middle" fontSize="8" fill="white" fontFamily="Arial" fontWeight="bold">PG</text>
    </svg>
  );
}

// Snowflake Icon SVG
export function SnowflakeIcon() {
  return (
    <svg viewBox="0 0 60 60" width="36" height="36" xmlns="http://www.w3.org/2000/svg">
      <circle cx="30" cy="30" r="26" fill="#29B5E8" opacity="0.15" />
      <g stroke="#29B5E8" strokeWidth="2.5" strokeLinecap="round">
        {/* Vertical */}
        <line x1="30" y1="8" x2="30" y2="52" />
        {/* Horizontal */}
        <line x1="8" y1="30" x2="52" y2="30" />
        {/* Diagonal 1 */}
        <line x1="13.8" y1="13.8" x2="46.2" y2="46.2" />
        {/* Diagonal 2 */}
        <line x1="46.2" y1="13.8" x2="13.8" y2="46.2" />
        {/* Branches on vertical */}
        <line x1="24" y1="16" x2="30" y2="22" />
        <line x1="36" y1="16" x2="30" y2="22" />
        <line x1="24" y1="44" x2="30" y2="38" />
        <line x1="36" y1="44" x2="30" y2="38" />
        {/* Branches on horizontal */}
        <line x1="16" y1="24" x2="22" y2="30" />
        <line x1="16" y1="36" x2="22" y2="30" />
        <line x1="44" y1="24" x2="38" y2="30" />
        <line x1="44" y1="36" x2="38" y2="30" />
      </g>
      <circle cx="30" cy="30" r="3.5" fill="#29B5E8" />
    </svg>
  );
}
