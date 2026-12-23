// Custom brand-inspired vector marks, drawn in the profile's monochrome gold palette.
const C = '#D4AF37';
export const SOCIALS = [
  { key:'x', label:'X', width:112, mark:'<path d="M4 3h4.7L20 21h-4.7L4 3Zm0 18L19.5 3h-2.6L1.5 21Z" fill="currentColor"/>' },
  { key:'leetcode', label:'LeetCode', width:136, mark:'<path d="M14.5 3 6 11.5a5.4 5.4 0 0 0 0 7.6 5.4 5.4 0 0 0 7.6 0l2.3-2.3M8.2 9.5l3.7-3.7 4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13h9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' },
  { key:'codepen', label:'CodePen', width:136, mark:'<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 10 6.5v7L12 22 2 15.5v-7L12 2zM2 8.5l10 6.5 10-6.5M2 15.5 12 9l10 6.5M12 2v7m0 6v7"/></g>' },
  { key:'facebook', label:'Facebook', width:136, mark:'<path fill="currentColor" d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.9-1.8H18V2.4a25 25 0 0 0-3.1-.2c-3.1 0-5.2 1.9-5.2 5.3v2H6.5V13h3.2v9Z"/>' },
  { key:'portfolio', label:'Portfolio', width:136, mark:'<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="15" rx="2"/><path d="M3 7h18M9 22h6m-3-4v4m-2-12-3 3 3 3m4-6 3 3-3 3"/></g>' },
];
export const PRIMARY_SOCIALS = [
  { key:'github', label:'GitHub', width:136, mark:'<path fill="currentColor" d="M12 1.3a10.7 10.7 0 0 0-3.38 20.85c.53.1.73-.23.73-.51v-2.02c-2.99.65-3.62-1.27-3.62-1.27-.49-1.24-1.19-1.57-1.19-1.57-.97-.66.08-.65.08-.65 1.08.08 1.64 1.1 1.64 1.1.95 1.64 2.51 1.16 3.12.89.1-.69.37-1.16.68-1.43-2.39-.27-4.9-1.2-4.9-5.32 0-1.17.42-2.13 1.1-2.88-.11-.27-.48-1.36.11-2.84 0 0 .9-.29 2.95 1.1a10.3 10.3 0 0 1 5.38 0c2.05-1.39 2.95-1.1 2.95-1.1.59 1.48.22 2.57.11 2.84.69.75 1.1 1.71 1.1 2.88 0 4.13-2.51 5.04-4.91 5.31.39.34.73.99.73 2v2.96c0 .28.19.62.74.51A10.7 10.7 0 0 0 12 1.3Z"/>' },
  { key:'linkedin', label:'LinkedIn', width:136, mark:'<rect x="2" y="2" width="20" height="20" rx="2.5" fill="currentColor"/><g fill="#0D1117"><circle cx="7" cy="7" r="1.5"/><path d="M5.8 10h2.5v8.5H5.8zM10.3 10h2.4v1.2c.5-.9 1.4-1.5 2.7-1.5 2.5 0 3.3 1.5 3.3 4v4.8h-2.5v-4.4c0-1-.2-2-1.5-2-1.3 0-1.9.9-1.9 2v4.4h-2.5z"/></g>' }
];

export function createSocialBadge(s,i=0){
  const w=s.width;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="36" viewBox="0 0 ${w} 36" role="img" aria-label="${s.label}"><title>${s.label}</title><style>@keyframes appear {from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}} .badge-surface{transform-box:view-box;transform-origin:center;transition:transform .24s ease}@media(hover:hover) and (prefers-reduced-motion:no-preference){svg:hover .badge-surface{transform:scale(1.02)}} .badge{animation:appear .6s cubic-bezier(.2,.75,.25,1) ${(0.45+i*.12).toFixed(2)}s backwards}@media(prefers-reduced-motion:reduce){.badge{animation:none}}</style><g class="badge-surface"><g transform="translate(${w*.015} .54) scale(.97)"><g class="badge"><rect x=".5" y=".5" width="${w-1}" height="35" rx="8" fill="#0D1117" stroke="#3D392B"/><rect x="1" y="1" width="3" height="34" rx="1.5" fill="${C}"/><g transform="translate(12 8) scale(.83)" color="${C}">${s.mark}</g><text x="40" y="23" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#F0F6FC">${s.label}</text></g></g></g></svg>\n`;
}
