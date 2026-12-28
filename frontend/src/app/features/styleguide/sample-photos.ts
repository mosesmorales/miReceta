// Drawings that stand in for photos, so the page does not depend on the API or on outside images.
const svg = (body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380">${body}</svg>`,
  )}`;

export const PANCAKES = svg(`
  <rect width="300" height="380" fill="#f2d9bd"/>
  <ellipse cx="150" cy="235" rx="135" ry="42" fill="#fff"/>
  <ellipse cx="150" cy="231" rx="104" ry="28" fill="#eadfd2"/>
  <g fill="#c9803f"><rect x="62" y="194" width="176" height="34" rx="17"/><rect x="68" y="164" width="166" height="34" rx="17"/><rect x="60" y="134" width="178" height="34" rx="17"/></g>
  <g fill="#f0bd76"><rect x="62" y="206" width="176" height="12"/><rect x="68" y="176" width="166" height="12"/><rect x="60" y="148" width="178" height="10"/></g>
  <ellipse cx="149" cy="138" rx="88" ry="17" fill="#d99148"/>
  <path d="M92 134c20-14 94-14 114 0 6 14-2 40-10 40s-6-22-16-22-6 34-16 34-8-32-20-32-10 16-20 16-10-18-18-20-18-6-14-16Z" fill="#9c4a1a"/>
  <rect x="128" y="112" width="42" height="22" rx="6" fill="#ffe28a"/>`);

export const SOUP = svg(`
  <rect width="300" height="380" fill="#d9e3cf"/>
  <circle cx="150" cy="185" r="128" fill="#fff"/><circle cx="150" cy="185" r="104" fill="#d4552f"/>
  <circle cx="150" cy="185" r="104" fill="none" stroke="#b8431f" stroke-width="8"/>
  <g fill="#f3c65f"><rect x="92" y="140" width="52" height="11" rx="5" transform="rotate(24 118 145)"/><rect x="150" y="206" width="56" height="11" rx="5" transform="rotate(-32 178 211)"/><rect x="104" y="222" width="48" height="11" rx="5" transform="rotate(8 128 227)"/><rect x="164" y="132" width="50" height="11" rx="5" transform="rotate(52 189 137)"/></g>
  <path d="M124 178c14-22 46-20 54 0-10 16-42 18-54 0Z" fill="#fff6e6"/>
  <g fill="#4c8f45"><ellipse cx="112" cy="190" rx="13" ry="7"/><ellipse cx="196" cy="180" rx="13" ry="7" transform="rotate(40 196 180)"/><ellipse cx="156" cy="246" rx="12" ry="6"/></g>`);
