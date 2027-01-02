// Each engine uses its project artwork as a reference. See SOURCES.md.
{
  const {add, repeat, logo} = Art;
  const chip = `<path d="M16 7H80L89 16V80L80 89H16L7 80V16Z" fill="#15171c" stroke="#959eac" stroke-width="4"/>
    <rect x="14" y="14" width="68" height="68" rx="6" fill="#111111" stroke="#414348" stroke-width="2"/>
    ${repeat(4,i=>`<path d="M21 89H76" stroke="#ccb892" stroke-dasharray="4 5" stroke-linecap="butt" stroke-width="7" transform="rotate(${i*90} 48 48)"/>`)}`;
  const llama = `
    <path d="M6 53L29 14Q32 9 38 9H67L42 53Z" fill="#fafafa" stroke="#141519" stroke-width="2"/>
    <path d="M29 86L54 42H91L69 81Q66 86 60 86Z" fill="#ee6c1e" stroke="#141519" stroke-width="2"/>`;
  add('llama', llama);
  add('abyss', `
    <rect x="3" y="3" width="90" height="90" rx="22.5" fill="url(#depth)"/>
    <g fill="#fff">
      <path d="M37 20h22v11H37z" opacity=".95"/>
      <path d="M27 37h42v13H27z" opacity=".8"/>
      <path d="M18 56h60v17H18z" opacity=".65"/>
    </g>`, `<linearGradient id="depth" x2="100%" y2="100%">
      <stop stop-color="#8b7cff"/><stop offset="1" stop-color="#38bdf8"/>
    </linearGradient>`);
  add('atomic', `
    <path fill="#10b981" d="M48 5L90 27L48 49L6 27Z"/>
    <path fill="none" stroke="#10b981" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"
      d="M10 47L48 67L86 47M10 67L48 87L86 67"/>
    <path fill="#0b2725" d="M48 16L69 27L48 38L27 27Z"/>
    <path fill="#81f6c9" d="M48 20L57 25L48 30L39 25Z"/>`);
  add('ik', chip + `<g transform="translate(16 14) scale(.66)">${llama}</g>
    <path d="M60 69H70L80 59M65 76H75L86 65" stroke="#ee6c1e" fill="none" stroke-width="3"/>
    <circle cx="60" cy="69" r="3" fill="#ffe9cf"/><circle cx="65" cy="76" r="3" fill="#ffe9cf"/>`);
  add('ollama', `
    <path fill="#fafafa" stroke="#0a0a0a" stroke-width="4"
      d="M20 87Q18 80 22 72Q15 63 20 49Q13 34 23 24Q21 4 29 4Q34 4 37 17Q48 11 59 17Q63 2 68 4Q75 6 73 24Q84 33 76 49Q82 62 75 72Q79 82 76 87Q47 97 20 87Z"/>
    ${logo('ollama','#0b0b0d',1,0,94)}
    <path d="M28 20L28 13L31 20ZM65 20L68 13V20Z" fill="#9999a3"/>`);
  add('vllm', `<path d="M5 23H40V88Z" fill="#fdb515"/>
    <path d="M40 88L58 22L90 6L66 88Z" fill="#30a2ff"/>`);
  add('exl', `
    <path d="M18 75Q4 65 12 43Q15 30 8 29Q17 20 20 34Q23 41 18 54Q23 42 38 37Q35 13 54 8L51 18L63 16L60 26Q66 36 55 41Q57 52 74 54L70 64Q59 65 48 57L39 67Q49 68 47 77H20Z"
      fill="#212830" stroke="#c0c0c0" stroke-width="4"/>
    <path d="M25 70Q24 55 38 52L37 61" stroke="#798691" stroke-width="3" fill="none"/>
    <circle cx="54" cy="29" r="2.6" fill="#fff"/>
    <g transform="rotate(17 75 65)">
      <circle cx="83" cy="65" r="8" fill="none" stroke="#bc9a45" stroke-width="4"/>
      <path d="M60 51H83V77H60Z" fill="#bc9a45" stroke="#212830" stroke-width="3"/>
      <path d="M65 55V72" stroke="#f6dda5" stroke-width="3"/>
    </g>
    <path d="M9 81H85" stroke="#c0c0c0" stroke-width="3"/>`);
  add('mlx', chip + `
    <path d="M16 70V29L27 46L37 29V70M46 28V68H57M61 29L80 68M80 29L61 68" fill="none" stroke="#fafafa" stroke-width="5" stroke-linejoin="miter"/>
    <path d="M22 20H74M22 77H74" stroke="#7f8796" opacity=".6"/>`);
  // oMLX's monochrome bird, simplified for the small control.
  add('omlx', `<path fill="#fff" stroke="#16171b" stroke-width="3" fill-rule="evenodd"
    d="M21 60Q31 47 33 27C34 14 42 7 53 7Q63 7 70 14C76 20 82 18 85 21Q85 22 81 24C73 28 72 32 75 38C84 55 86 70 72 82C79 83 82 88 73 89Q66 90 56 87Q38 92 16 87Q10 85 15 82Q24 77 28 66C42 63 52 53 51 39Q51 36 49 36Q47 36 47 40C47 54 31 63 21 60ZM57 20a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z"/>`);

  // Pulsar's dark-mode bolt with a dark outline for the selected button.
  const bolt = 'M54 8L20 52H44L42 88L76 44H52Z';
  add('pulsar', `<path d="${bolt}" fill="#171717" stroke="#171717" stroke-width="12"/>
    <path d="${bolt}" fill="none" stroke="#ececec" stroke-width="7.2"/>`);
  add('strata', repeat(3, i => {
    const mid = i === 1, w = mid ? 88 : 64, x = (96-w)/2, y = 11+27*i;
    return `<rect x="${x}" y="${y}" width="${w}" height="18" rx="9"
      fill="${mid?'#34d399':'#eef1f3'}" stroke="#16161a" stroke-width="1.8"/>`;
  }));

  // Basalt and its Ada fork share a seven-cell honeycomb.
  const cell = (x, y, color) => `<path transform="translate(${x} ${y})"
    d="M0-15L13-7.5V7.5L0 15L-13 7.5V-7.5Z" fill="${color}"/>`;
  for (const ada of [false,true]) {
    const tones = ada ? ['#6c7884','#56616c','#46505a'] : ['#8e9aa5','#7c8893','#6b7782'];
    add(ada ? 'ada' : 'basalt', cell(33,22,tones[0]) + cell(63,22,tones[1]) +
      cell(18,48,tones[2]) + cell(78,48,tones[1]) +
      cell(33,74,tones[1]) + cell(63,74,tones[2]) + cell(48,48,'#f2662b') +
      (ada ? '<path d="M41 55L48 40L55 55M44 51H52" fill="none" stroke="#321405" stroke-width="3.5"/>' : ''));
  }
  add('maya', `
    <rect x="3" y="3" width="90" height="90" rx="23" fill="#200f6d" stroke="#66509b" stroke-width="2"/>
    <path d="M12 71V48C12 27 28 21 41 38Q49 50 55 38C66 19 84 25 84 49V71C84 80 70 80 70 70V48C70 42 65 43 62 52L54 70Q47 85 40 68L34 53C30 43 26 45 26 51V70C26 81 12 80 12 71Z" fill="#f5e7f1"/>
    <path d="M14 46C17 23 30 31 40 42Q51 56 63 33C56 53 49 62 34 48Q23 38 14 46Z" fill="#dab8e7"/>
    <circle cx="39" cy="23" r="10" fill="#fff9ed"/><circle cx="51" cy="36" r="5" fill="#fff9ed"/>`);
  add('mag', `
    <path fill="#fafafa" stroke="#131821" stroke-width="3" d="M13 10Q48 5 83 10Q92 11 92 20V64Q92 73 84 74L56 76V84H65V90H31V84H40V76L12 74Q4 73 4 64V20Q4 11 13 10Z"/>
    <path fill="#101219" d="M14 17Q47 13 82 17V65Q48 69 14 65ZM40 15H56L48 23Z" fill-rule="evenodd"/>
    <path fill="white" d="M21 36L39 30L31 44L29 39L23 42ZM53 36L71 30L63 44L61 39L55 42Z"/>
    <path d="M36 52Q48 61 60 52" fill="none" stroke="#fff" stroke-width="5"/>`);
  add('ds4', `
    <path d="M6 80Q2 67 10 54Q11 61 16 61Q9 43 25 27Q24 40 32 39Q41 26 41 11Q65 23 69 38Q74 35 73 29Q90 44 84 62Q91 59 90 54Q95 72 89 80Z" fill="#fafafa" stroke="#14151b" stroke-width="3"/>
    <path d="M25 80L32 17L44 7L66 11L70 80Z" fill="#0b0b0c" stroke="#fff" stroke-width="2"/>
    <path d="M44 7L66 11L70 80H44Z" fill="#fafafa" stroke="#131315" stroke-width="2"/>
    ${repeat(10,i=>`<path d="M${33-i*.6} ${18+i*5.7}L44 ${27+i*5.7}" stroke="#fff" stroke-width="2"/>`)}
    <path d="M7 84H89" stroke="#fff" stroke-width="3"/>`);
  add('colibri', `
    <path d="M3 36L38 32L40 44Z" fill="#ff8700"/>
    <path d="M31 27L43 16L59 19L65 33L51 44L33 40Z" fill="#d75fd7"/>
    <path d="M32 36L58 31L68 51L78 79L57 70L43 54Z" fill="#00afaf"/>
    <path d="M52 49L80 28L93 13L87 37L70 53L89 44L73 62L62 64Z" fill="#5fd7d7"/>
    <path d="M61 64L74 62L89 85L71 76Z" fill="#5fd7d7"/>
    <rect x="39" y="29" width="8" height="8" fill="white"/><rect x="40" y="30" width="4" height="4" fill="#101217"/>`);
  // NInfer-all draws three identical slanted strips in a 47 by 32 box.
  add('ninfer', `<g transform="translate(1 16) scale(2)">
    ${repeat(3,i=>`<path transform="translate(${14*i} 0)" fill="${i===2?'#007d72':'#2059d7'}" d="M10 4h9L9 28H0Z"/>`)}
  </g>`);
  add('infer', `
    <path d="M7 67L19 53H78L89 67V82H7Z" fill="#959eac" stroke="#151819" stroke-width="3"/>
    <rect x="8" y="68" width="80" height="14" rx="2" fill="#222832" stroke="#b8c4cf" stroke-width="2"/>
    <circle cx="75" cy="75" r="3" fill="#f0f6fc"/>
    <path d="M17 75H47" stroke="#a8b6cc" stroke-width="5" stroke-dasharray="2 3" stroke-linecap="butt"/>
    ${repeat(3, i => `<path d="M8 ${9+i*15}C19 ${9+i*15} 18 58 35 55Q42 54 48 ${28+i*9}C59 ${-6+i*16} 64 55 86 ${18+i*14}" stroke="#101820" stroke-width="9" fill="none"/>
      <path d="M8 ${9+i*15}C19 ${9+i*15} 18 58 35 55Q42 54 48 ${28+i*9}C59 ${-6+i*16} 64 55 86 ${18+i*14}" stroke="#f0f6fc" stroke-width="5" fill="none"/>`)}`);
}
