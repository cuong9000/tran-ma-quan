// Self-contained inline SVGs. Each copy owns its paint servers so a hidden
// menu cannot remove the metal or jade gradient from another visible icon.
const paints = {
 gold: ['#fffbd5','#ffdb78','#ce741b','#ffe07e','#9f4b12'],
 bronze: ['#9b4f18','#54230e','#bd6316','#713610'],
 jade: ['#ebfffe','#52ffe7','#05bece','#086396','#092e56'],
}
const drawings = {
 coin: `
  <circle cx="24" cy="25" r="22" fill="url(#bronze)" stroke="#2f1808" stroke-width="2"/>
  <circle cx="24" cy="22.5" r="20.5" stroke="#ffdf89" stroke-width="1.5"/>
  <circle cx="24" cy="22.5" r="16.5" fill="#df8d22" stroke="#884010" stroke-width="2"/>
  <path d="M9 23A15 15 0 0 1 39 23Q23 13 9 23" fill="#ffc64a"/>
  <path d="M24 8l5 4-5 2-5-2zm0 29-5-4 5-2 5 2zM10 22l4-5 2 5-2 5zm28 0-4 5-2-5 2-5z" fill="#a25712"/>
  <path d="M16 14h16v17H16z" fill="url(#gold)" stroke="#8e440b" stroke-width="1.3"/>
  <path d="M18 16h12v12H18z" fill="#301908"/>
  <path d="M20 19h10v9H20z" fill="#0a1724"/>
  <path d="M6 21A18 18 0 0 1 24 5M18 29h13" fill="none" stroke="#fff7bd" stroke-width="2"/>
  <path d="M12 4l1.7 5.3L19 11l-5.3 1.7L12 18l-1.7-5.3L5 11l5.3-1.7z" fill="#fffee2"/>`,
 gem: `
  <path d="M24 1L40 13l3 14-19 20L5 27l3-14Z" fill="url(#jade)" stroke="#051f38" stroke-width="2"/>
  <path d="M24 2L15 17 8 14z" fill="#7dfbeb"/>
  <path d="M24 2l8 15 8-3z" fill="#16aebf"/>
  <path d="M24 2l8 15H15z" fill="#e7ffff"/>
  <path d="M8 14l7 3 9 28L5 27z" fill="#16bfc5"/>
  <path d="M40 14l-8 3-8 28 19-18z" fill="#075391"/>
  <path d="M32 17l8-3-5 14-11 17z" fill="#008ed0"/>
  <path d="M15 17l9 28-10-16zM8 14l7 3 9-15-11 17z" fill="#dafffa"/>
  <path d="M8 14l7 3h17l8-3M24 2L8 14 6 24" fill="none" stroke="#b7fffa" stroke-width="1.8"/>
  <path d="M8 12l2 6 6 2-6 1-2 6-2-6-5-1 5-2z" fill="#fff"/>
  <path d="M5 23l11 11-2-7 10 14 10-14-2 7 11-11-2 8-17 16L7 31z" stroke="#673518" stroke-width="1.3"/>`,
 forge: `
  <path d="M3 29h39l-5 6-9 2q-2 4 7 5l1 4H6l1-4q9-1 7-5Q6 36 3 29Z" fill="url(#bronze)" stroke="#170f0e" stroke-width="2"/>
  <path d="M3 28h39l-4 5H8zM7 42h28l1 3H6z"/>
  <path d="M9 34h19l-4 6h-8l1-4z" fill="#c6843d"/>
  <path d="M18 34h7l-4 6z" fill="url(#jade)"/>
  <g transform="rotate(-58 16 13)" stroke="#321c0c" stroke-width="2">
   <path d="M13 16h6l1 26-4 4-4-4z" fill="#99491d"/>
   <path d="M13 17h6v6h-6zm-1 19h8v6l-4 4-4-4z"/>
   <path d="M3 6h7l2 2h8l2-2h7v14h-7l-2-2h-8l-2 2H3z"/>
   <path d="M3 6h4v14H3zm22 0h4v14h-4z" stroke-width="1"/>
   <path d="M16 9l5 4-5 4-5-4z" fill="url(#jade)" stroke-width="1.4"/>
  </g>
  <path d="M4 28h32M9 42h24" stroke="#fff4b6" stroke-width="1.7"/>
  <path d="M20 26l2-5 1 4 6-2-4 3z" fill="#ffe87f"/>`,
 citadel: `
  <path d="M4 39h40v5H4zm3-3V18h34v18h-9V26H16v10z" stroke="#632b10" stroke-width="2"/>
  <path d="M3 21Q17 18 24 6q7 12 21 15l-5 4H8z" stroke="#371b10" stroke-width="2"/>
  <path d="M5 19Q19 17 24 6q5 11 19 13l-5 2H10z" fill="url(#jade)"/>
  <path d="M14 36V24h20v12h-5v-5a5 5 0 0 0-10 0v5z" fill="url(#bronze)"/>
  <path d="M24 1l4 6-4 6-4-6zM2 35h44v4H2z"/>`,
 repair: `
  <path d="M4 21h30l-2 4H6zM8 23h22l2 17 3 4H3l3-4z" stroke="#331c0c" stroke-width="2"/>
  <path d="M9 27h20l1 12H8z" fill="#783f1d"/>
  <path d="M14 42V34a5 5 0 0 1 10 0v8z" fill="#0a2133" stroke="#ffe08c" stroke-width="2"/>
  <path d="M10 16V8h6v4h6V8h6v8L19 21z" fill="#f6ba58" stroke="#261302" stroke-width="2"/>
  <path d="M2 14q5 6 17-3 11 9 17 3l-4 8H6z" fill="#126474" stroke="#211a13" stroke-width="2"/>
  <path d="M2 14q5 6 17-3 11 9 17 3l-3 4q-6 3-14-3-8 6-14 3z"/>
  <path d="M17 11V1l13 3-10 3v4zM5 39h9v3H5zm2-12h4v4H7zm0 6h4v4H7z"/>
  <path d="M31 22h9v7h7v9h-7v8h-9v-8h-7v-9h7z" fill="url(#jade)" stroke="#062538" stroke-width="2"/>
  <path d="M33 27h5v4h7v4h-7v8h-5v-8h-7v-4h7z" fill="#9ffff2"/>`,
 upgrade: `
  <path d="M24 2l20 18-10-1v8l-10-8-10 8v-8L4 20Z" stroke="#321607" stroke-width="2"/>
  <path d="M24 4v12l-10 9v-8l-7 1z" fill="#ffe396"/>
  <path d="M24 4l17 14-7-1v8L24 16z" fill="#b76518"/>
  <path d="M7 18L24 3l17 15" fill="none" stroke="#fffbdc" stroke-width="2"/>
  <path d="M5 31l19-9 19 9-7 11-12-9-12 9z" fill="url(#jade)" stroke="#082036" stroke-width="2"/>
  <path d="M5 31l19-9 19 9-4 3-15-7-15 7z" fill="#8bfff1"/>
  <path d="M24 36l5 5-5 6-5-6z" stroke="#613611" stroke-width="1.5"/>`,
 attack: `
  <path d="M12 28L33 7l13-5-5 14-21 21z" stroke="#4c2712" stroke-width="2.2"/>
  <path d="M45 3L16 32l-4-4L33 7z" fill="#fff2bb"/>
  <path d="M45 3L16 32l4 4 21-21z" fill="#cc781d"/>
  <path d="M4 41l10-13 6 6L7 45z" fill="#ad5717" stroke="#39200d" stroke-width="2"/>
  <path d="M3 20l11 5 3 6 6 3 5 11-9-6L9 29zM2 40l5-2 4 4-3 5z" stroke="#54280b" stroke-width="2"/>
  <path d="M11 30l5-3 5 5-3 5z" fill="url(#jade)" stroke="#ffdc81" stroke-width="1.8"/>`,
 speed: `
  <path d="M1 11h23l-7 5zM0 21h16l-6 5zm2 16h18l-8 5z" fill="#78eee8"/>
  <path d="M24 7l22-4-6 22-4-8-15 14-4 9-14 6 6-9-6-1 9-6-1-5 8-1 12-12z" stroke="#281709" stroke-width="2"/>
  <path d="M5 44L45 4l-20 3 8 4-14 14-7 1 1 5-8 4 6 1z" fill="#fff1b1"/>
  <path d="M39 10L14 35" stroke="#a05911" stroke-width="2"/>`,
 reload: `
  <path d="M41 20A18 18 0 1 0 40 34" fill="none" stroke="#24180d" stroke-width="11"/>
  <path d="M41 20A18 18 0 1 0 40 34" fill="none" stroke="url(#gold)" stroke-width="7"/>
  <path d="M24 15l13 4 9-10-1 19z" stroke="#29180c" stroke-width="2"/>
  <path d="M24 15l13 4 9-10-5 13z" fill="#fff1ac"/>
  <path d="M24 20l5 6-5 7-6-7z" fill="url(#jade)"/>`,
 lock: `
  <path d="M13 24V15a11 11 0 0 1 22 0v9" stroke="#281a13" stroke-width="11" fill="none"/>
  <path d="M13 24V15a11 11 0 0 1 22 0v9" stroke="url(#gold)" stroke-width="7" fill="none"/>
  <path d="M10 19h28l4 5v16l-5 5H11l-5-5V24Z" stroke="#351a09" stroke-width="2"/>
  <path d="M9 26l3-4h24l3 4z" fill="#fff3af"/>
  <path d="M20 39l1-6a5 5 0 1 1 6 0l1 6z" fill="#172234"/>`,
 back: `
  <path d="M3 24L25 4l-5 13h15l10-4-5 11 5 11-10-4H20l5 13Z" stroke="#341e0e" stroke-width="2"/>
  <path d="M4 24L23 7l-5 12h17l7-3-4 8z" fill="#fff0b0"/>
  <path d="M18 25h19l5 7-8-3H17l5 10L6 25z" fill="#b96414"/>
  <path d="M21 24l8-4 8 4-8 4z" fill="url(#jade)"/>`,
 swirl: `
  <path d="M14 9l10-5 10 5v11l-10 6-10-6z" fill="url(#jade)" stroke="#113345" stroke-width="2"/>
  <path d="M14 9l10 5 10-5-10-5z" fill="#c2fffa"/>
  <path d="M24 14l10-5v11l-10 6z" fill="#13829b"/>
  <path d="M11 16C-5 20-3 35 23 37v7l14-10-14-9v6C5 29 4 23 11 16zm25 0q20 5 5 17l-5-4q11-6 0-13z" stroke="#47260f" stroke-width="1.4"/>`,
 check: `
  <path d="M2 23l9-6 8 9Q33 9 46 5 28 24 19 44Z" stroke="#0a2636" stroke-width="2"/>
  <path d="M3 23l8-5 8 9Q33 10 45 6 31 17 19 34Z" fill="#fff7c1"/>`,
}

let serial = 0
export function icon(name:keyof typeof drawings):string {
 const prefix = 'relic-' + ++serial + '-'
 const content = drawings[name]
 const defs = Object.entries(paints).map(([id, stops]) => {
  if(id !== 'gold' && !content.includes('#' + id + ')'))return ''
  const colors = stops.map((c,i) => `<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')
  return `<linearGradient id="${prefix}${id}" x1=".28" x2=".64" y2="1">${colors}</linearGradient>`
 }).join('')
 return `<svg class="relic-icon" xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 48 48" aria-hidden="true" pointer-events="none">
  <defs>${defs}</defs><g fill="url(#${prefix}gold)" stroke-linejoin="round" stroke-linecap="round">${content.replaceAll('url(#','url(#'+prefix)}</g></svg>`
}
