// Both panels can exist in the DOM. Keep inline SVG references local to each set.
export const spellKeys=['q','e','f','g']
export const shortNames=['Băng','Lôi','Hỏa','Kiếm']
export const spellArt=(scope:'battle'|'brief')=>['','',
 `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path fill="#ff5d08" d="M58 4 49 29l8-6C49 44 40 57 23 55A17 17 0 0 1 6 35L26 9l-6 16z"/>
  <path fill="#ffbe35" d="M52 10 36 37l12-7Q31 62 13 47L6 34l14 6-4-12 8 4z"/>
  <path fill="#fffbad" d="M42 20 30 40l6-2Q26 56 15 41l8 1-2-7 4 2z"/>
  <path fill="#fff4a8" d="M3 29 17 11 9 27zM40 52l19-20-8 16z"/>
 </svg>`,
 `<svg viewBox="0 0 64 64" aria-hidden="true">
  <defs><linearGradient id="${scope}-jade"><stop stop-color="#089aa3"/><stop offset=".48" stop-color="#eaffff"/><stop offset=".54" stop-color="#9cfff6"/><stop offset="1" stop-color="#08c3e4"/></linearGradient></defs>
  <g id="${scope}-sword"><path fill="url(#${scope}-jade)" stroke="#c5fffc" d="M32 1 38 14 35 40H29L26 14z"/><path fill="#ffce58" stroke="#fff5aa" d="M18 33 32 39 46 33 43 41 35 44 34 55 37 58 32 63 27 58 30 55 29 44 21 41z"/><path fill="#2485a2" d="m32 37 4 4-4 4-4-4z"/></g>
  <use href="#${scope}-sword" transform="translate(9 10) rotate(-24) scale(.65) translate(-32 0)"/>
  <use href="#${scope}-sword" transform="translate(55 10) rotate(24) scale(.65) translate(-32 0)"/>
 </svg>`]
