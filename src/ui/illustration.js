const icons={
  play:'<path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z"/>',
  pause:'<path stroke-width="5" d="M7 5V19M17 5V19"/>',
  sound:'<path d="M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19"/>',
  mute:'<path d="M3 9H7L12 5V19L7 15H3ZM16 9L22 15M16 15L22 9"/>',
  world:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12H22"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6V12L16 14"/>',
  restart:'<path d="M4 5V11H10M4 11A8.5 8.5 0 1 1 6 18"/>',
  undo:'<path d="M8 3L2 9L8 15M3 9H15C23 9 23 20 15 20H10"/>',
  hint:'<path d="M9 17Q9 15 7 13A7 7 0 1 1 17 13Q15 15 15 17ZM10 21H14"/>',
  trophy:'<path d="M6 3H18Q18 15 12 15Q6 15 6 3ZM6 5H2Q2 12 8 12M18 5H22Q22 12 16 12M12 15V20M7 21H17"/>',
}
export function icon(name){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'
}

const thread='<path d="M20 175 C60 100 180 170 128 196 C65 223 18 42 196 80 S310 14 375 30" fill="none" stroke="#dc6253" stroke-width="2.6" stroke-linecap="round"/>'
const needle='<g transform="translate(357 28) rotate(22)"><path d="M0 -3C-18 -3 -18 5 0 5L160 1Z" fill="#6c818a"/><path d="M0 0L128 1L0 3Z" fill="#eefaff"/><ellipse rx="9" ry="1.7" fill="#586b75"/></g>'
const spool='<g transform="translate(75 155) rotate(-24)"><rect x="-32" y="-39" width="64" height="78" fill="#aa3b33" rx="12"/><rect x="-29" y="-38" width="54" height="76" rx="9" fill="#ed5d4c"/><g stroke="#ffb28e" stroke-width="1.5">'+Array.from({length:15},(_,i)=>'<path d="M-26 '+(-32+i*4.5)+'l49 '+(i%2?-6:4)+'"/>').join('')+'</g><g stroke="#986038" stroke-width="2" fill="#ecaa58"><rect x="-39" y="-47" width="78" height="13" rx="6"/><rect x="-39" y="34" width="78" height="13" rx="6"/></g><path d="M-33 -43H33M-33 38H33" stroke="#ffda91" stroke-width="3"/></g>'
const scissors='<g transform="rotate(-32 105 85)" stroke-linejoin="round"><path d="M80 80L240 34L112 91L243 125L80 96Z" fill="#bcc5c4" stroke="#6b797b" stroke-width="2"/><path d="M98 85L216 44M100 92L219 118" stroke="#fdf9e4" stroke-width="3"/><g fill="none" stroke="#926137" stroke-width="13"><path d="M45 55L108 92L49 122"/><ellipse cx="33" cy="46" rx="29" ry="22"/><ellipse cx="33" cy="128" rx="29" ry="22"/></g><g fill="none" stroke="#efa62e" stroke-width="9"><path d="M45 55L108 92L49 122"/><ellipse cx="33" cy="46" rx="29" ry="22"/><ellipse cx="33" cy="128" rx="29" ry="22"/></g><circle cx="110" cy="91" r="8" fill="#ffdb6c" stroke="#946138" stroke-width="3"/><path d="M106 92L114 89" stroke="#87532d" stroke-width="2"/></g>'
function button(color,style){
  return '<svg class="notion" style="'+style+'" viewBox="0 0 60 60"><circle cx="30" cy="32" r="28" fill="#73503e"/><circle cx="30" cy="29" r="28" fill="'+color+'"/><circle cx="30" cy="29" r="21" fill="#57302d1c" stroke="#fff9dcaa" stroke-width="3"/><path stroke="#532b2c" stroke-linecap="round" stroke-width="6" d="M23 22h.1M37 22h.1M23 36h.1M37 36h.1"/><path stroke="#fff0d3" stroke-width="3" d="M23 22L37 36M37 22L23 36"/></svg>'
}
export function desk(){
  return '<div class="scrap"></div><div class="scrap lower"></div><svg class="spool" viewBox="0 0 520 230">'+thread+needle+spool+'</svg><svg class="snips" viewBox="-10 -20 270 226">'+scissors+'</svg>'+button('#ef725b','right:5%;top:64%;transform:rotate(22deg)')+button('#e5ad33','right:8%;top:72%;transform:rotate(-25deg);width:3.6em')+button('#2f9f92','left:5%;top:31%;transform:rotate(-23deg)')
}
