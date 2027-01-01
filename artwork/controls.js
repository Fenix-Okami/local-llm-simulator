// Compact options use the simulator's cyan, amber and hot pink. Keep the
// count encoded by geometry as well as color on the two numeric controls.
{
  const {add, repeat, logo} = Art;
  const panel = `<rect x="4" y="12" width="88" height="71" rx="10" fill="#12161b" stroke="#e2e7ef" stroke-width="5"/>
    <path d="M7 32H89" stroke="#67778c" stroke-width="3"/>
    <circle cx="17" cy="23" r="3" fill="#ff5470"/><circle cx="28" cy="23" r="3" fill="#ff9d2e"/><circle cx="39" cy="23" r="3" fill="#25e2e6"/>`;
  for (const [q, bits] of Object.entries(Q)) {
    add(q, `<rect x="2" y="2" width="92" height="92" rx="10" fill="#0e131c" stroke="#6a7382" stroke-width="2"/>
      ${repeat(16,i=>`<rect x="${7+i%4*21}" y="${7+Math.floor(i/4)*21}" width="18" height="18" rx="3" fill="${i<bits?'#25e2e6':'#424958'}"/>`)}`);
  }
  [16,32,64,96,128,192,256].forEach((ram,n) => {
    const step = Math.min(18, 76 / (n || 1));
    add('ram'+ram, repeat(n+1, i=>`<g transform="translate(4 ${40+(n/2-i)*step})">
      <rect width="88" height="15" rx="3" fill="#12603e" stroke="#080c0b" stroke-width="3"/>
      <path d="M9 7H81" stroke="#84d5ab" stroke-dasharray="15 4" stroke-linecap="butt" stroke-width="8"/>
      <path d="M9 14H39M49 14H79" stroke="#f1c067" stroke-width="4"/>
    </g>`));
  });

  // Two ways to show the models
  add('chart', `<path d="M10 8V86H90" fill="none" stroke="#e2e7ef" stroke-width="8"/>
    <circle cx="31" cy="62" r="9" fill="#25e2e6" stroke="#181e28" stroke-width="3"/><circle cx="50" cy="38" r="9" fill="#ff9d2e" stroke="#181e28" stroke-width="3"/><circle cx="76" cy="20" r="9" fill="#ff5470" stroke="#181e28" stroke-width="3"/>`);
  add('grid', repeat(4, i=>`<rect x="${8+i%2*43}" y="${8+(i>>1)*43}" width="37" height="37" rx="6" fill="${['#25e2e6','#ff9d2e','#ff5470','#e2e7ef'][i]}" stroke="#181e28" stroke-width="3"/>`));
  add('quant', repeat(3, i=>`<g transform="translate(${8+i*28} ${53-i*21})">
    <rect width="22" height="${32+i*21}" rx="3" fill="${['#ff5470','#ff9d2e','#25e2e6'][i]}" stroke="#13151d" stroke-width="3"/>
  </g>`));
  add('support', `
    <rect x="5" y="10" width="86" height="76" rx="9" fill="#13151d" stroke="#95a0b4" stroke-width="4"/>
    <path d="M9 35H88M9 60H88M34 13V84M62 13V84" stroke="#505d72" stroke-width="3"/>
    <path d="M15 23L20 28L27 18M42 48L47 53L55 43M70 73L75 78L82 68M70 23L75 28L82 18" fill="none" stroke="#25e2e6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M15 48H26M42 73H54" stroke="#ff9d2e" stroke-width="5" stroke-linecap="round"/>
  `);
  add('bench', `
    <path d="M24 20H6Q7 47 31 49M72 20H90Q89 47 65 49" fill="none" stroke="#e5811b" stroke-width="8"/>
    <path d="M20 10H76Q74 50 55 58V68H68L74 84H22L28 68H41V58Q22 50 20 10Z" fill="#ffae38" stroke="#793e13" stroke-width="3"/>
    <path d="M29 70H67" stroke="#fff7ba" stroke-width="5"/><path d="M21 85H75" stroke="#22212a" stroke-width="8"/>
    <path d="M48 18L53 28L64 30L56 38L58 49L48 44L38 49L40 38L32 30L43 28Z" fill="#fff3bb"/>`);
  for (const id of ['setup','tb']) {
    add(id, panel + `<path d="M23 45L37 57L23 69M49 69H72" stroke="${id==='tb'?'#ff9d2e':'#25e2e6'}" stroke-width="7" fill="none"/>`);
  }
  add('src', `
    <path d="M15 6H58L81 29V89H15Z" fill="#e2e7ef" stroke="#181e28" stroke-width="4"/>
    <path d="M58 6V29H81" fill="#788599"/>
    <path d="M29 29H42M29 42H66M29 54H54" stroke="#394356" stroke-width="6"/>
    <path d="M40 68H68M58 58L69 68L58 78" stroke="#087181" stroke-width="7" fill="none"/>`);
  add('gpqa', `
    <path d="M33 9H63M36 10V36L10 78Q7 85 16 85H80Q89 85 86 78L60 36V10" stroke="#e8f9ff" fill="#18313c" stroke-width="6"/>
    <path d="M34 48Q47 55 62 48L81 79H15Z" fill="#25e2e6"/>
    <circle cx="51" cy="65" r="5" fill="white"/><circle cx="40" cy="58" r="3" fill="white"/>
    <path d="M66 10L73 4L81 10L74 21Z" fill="#aedfff"/>`);
  add('swe', panel + `<path d="M31 46L18 57L31 68M65 46L78 57L65 68" stroke="#25e2e6" stroke-width="7" fill="none"/>
    <path d="M52 43L43 72" stroke="#ffd27a" stroke-width="6"/>`);
  add('fc', `
    <path d="M27 26L9 48L27 70M69 26L87 48L69 70" fill="none" stroke="#142636" stroke-width="12"/>
    <path d="M27 26L9 48L27 70M69 26L87 48L69 70" fill="none" stroke="#25e2e6" stroke-width="7"/>
    <path d="M49 9L34 50H48L43 87L65 40H51L60 9Z" fill="#ffae38" stroke="#5d331a" stroke-width="3"/>`);
  add('aa', `
    <path d="M10 70A39 39 0 1 1 86 70Z" fill="#161720" stroke="#e2e7ef" stroke-width="5"/>
    <path d="M21 56A27 27 0 0 1 72 41" fill="none" stroke="#25e2e6" stroke-width="8"/>
    <path d="M74 46L75 53" stroke="#ff5470" stroke-width="8"/>
    <path d="M42 51L72 26L54 61Z" fill="#fff"/><circle cx="48" cy="56" r="9" fill="#ff9d2e"/>`);
  add('hled', `
    <path d="M5 36L24 12H72L91 36L48 85Z" fill="#25e2e6" stroke="#0d3647" stroke-width="5"/>
    <path d="M5 36H91L48 85Z" fill="#357fac"/><path d="M30 36L48 12L66 36L48 85Z" fill="#9ffaff"/>
    <path d="M5 36H91M24 12L30 36L48 85L66 36L72 12M30 36L48 12L66 36" stroke="#0d3647" stroke-width="3" fill="none"/>`);
  add('all', repeat(3, i => `<g transform="translate(6 ${10+27*i})" fill="${['#25e2e6','#ff9d2e','#ff5470'][i]}" stroke="#181e28" stroke-width="3">
    <circle cx="8" cy="9" r="8"/><rect x="24" y="1" width="${60-14*i}" height="16" rx="4"/></g>`));
  add('auto', `
    <path d="M34 23H72V61M62 73H24V34" stroke="#68788e" stroke-width="9" fill="none"/>
    <rect x="5" y="5" width="37" height="37" rx="7" fill="#25e2e6" stroke="#181e28" stroke-width="4"/>
    <rect x="54" y="54" width="37" height="37" rx="7" fill="#ffae38" stroke="#181e28" stroke-width="4"/>
    <path d="M16 24L22 30L32 17M65 73L71 79L81 66" stroke="#182732" stroke-width="5" fill="none"/>`);
  add('tau', `
    <path d="M6 34L48 7L90 34V39H6Z" fill="#ffae38" stroke="#58320e" stroke-width="4"/>
    <circle cx="48" cy="25" r="6" fill="#58320e"/>
    ${repeat(4, i=>`<rect x="${12+i*21}" y="42" width="10" height="32" fill="#e2e7ef" stroke="#202634" stroke-width="2"/>`)}
    <path d="M9 75H87M5 86H91" stroke="#9baac3" stroke-width="7"/>`);
  add('ent', `
    <path d="M9 86V9H56V86Z" fill="#e2e7ef" stroke="#181e28" stroke-width="4"/>
    ${repeat(4,i=>`<path d="M21 ${22+i*15}H26M37 ${22+i*15}H42" stroke="#354357" stroke-width="7"/>`)}
    <path d="M48 86V34H86V86Z" fill="#25e2e6" stroke="#181e28" stroke-width="4"/>
    <path d="M60 47H74M60 60H74M67 75V83" stroke="#18313c" stroke-width="6"/>
    <path d="M5 86H91" stroke="#68788e" stroke-width="7"/>`);

  // Combined score categories on the result card.
  add('gen', `<path d="M34 66V61A29 29 0 1 1 62 61V66Z" fill="#ffae38"/>
    <path d="M48 66V50L36 38M48 50L60 38" fill="none" stroke="#8d450f" stroke-width="6"/>
    <path d="M34 75H62M40 87H56" stroke="#e2e7ef" stroke-width="7"/>`);
  add('tool', `<path d="M88 26A24 24 0 0 1 58 54L27 85A12 12 0 0 1 10 68L41 37A24 24 0 0 1 69 7L54 22L73 41Z" fill="#25e2e6"/>
    <circle cx="20" cy="75" r="5" fill="#182732"/>`);
  add('code', `<path d="M25 25L6 48L25 71M71 25L90 48L71 71" stroke="#e2e7ef" stroke-width="10" fill="none"/>
    <path d="M57 13L39 83" stroke="#ff5470" stroke-width="10"/>`);
  add('win', '<path d="M7 7H46V46H7ZM50 7H89V46H50ZM7 50H46V89H7ZM50 50H89V89H50Z" fill="#0078d4"/>');
  add('apple', logo('apple','#e2e7ef',5,5,86));
  add('linux', `
    <path d="M27 34Q26 4 47 4Q68 4 68 34Q90 60 78 74Q66 90 48 85Q18 89 14 70Q8 56 27 34Z" fill="#131417" stroke="#737985" stroke-width="2"/>
    <ellipse cx="48" cy="59" rx="23" ry="24" fill="#e2e7ef"/>
    <ellipse cx="39" cy="26" rx="7" ry="10" fill="white"/><ellipse cx="55" cy="26" rx="7" ry="10" fill="white"/>
    <circle cx="41" cy="28" r="3"/><circle cx="53" cy="28" r="3"/>
    <path d="M34 36Q47 24 60 36Q47 48 34 36ZM7 79L18 64Q27 58 39 82Q46 95 23 88ZM89 79L78 64Q69 58 57 82Q50 95 73 88Z"
      fill="#ffae38" stroke="#bc6715" stroke-width="2"/>`);
}
