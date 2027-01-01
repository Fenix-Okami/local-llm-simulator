// Storage, memory and CPU boards. These are component classes, with no
// single manufacturer. Use physical materials for the palette.
{
  const {repeat, use} = Art;
  const {block, front, top, place} = Iso;
  const circuit = `<g id="nand">
        <rect y="2" width="34" height="36" rx="2" fill="#08090a"/>
        <rect width="34" height="36" rx="2" fill="#303541" stroke="#646b6e" stroke-width=".7"/>
        <circle cx="4" cy="31" r="1" fill="#0e0e11"/>
        <path d="M7 11H20M7 15H27M7 19H23" stroke="#969598" opacity=".65" stroke-width="1.3"/>
        <path d="M7 24H24" stroke="#999" stroke-linecap="butt" stroke-width="3" stroke-dasharray="1 2"/>
      </g>
      <g id="resistor">
        <rect width="6" height="3" rx=".5" fill="#ccc9bd"/><path d="M1 1.5H5" stroke="#87704a" stroke-width="3" stroke-linecap="butt"/>
      </g>
      <g id="bolt"><circle r="3.5" fill="#08090b"/><circle r="2.4" fill="#d3d7df"/>
        <path d="M-1.5 0H1.5M0-1.5V1.5" stroke="#36373a"/></g>`;
  const board = (key, body, defs = '') => Iso.add(key, body, circuit + defs);
  const type = (x, y, size, text, color = 'white') =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="Arial,sans-serif" font-weight="bold" letter-spacing=".5">${text}</text>`;
  const sata = block(151,117,17, `
    <rect width="151" height="117" rx="1" fill="#313744" stroke="#afb4bd" stroke-width="1.4"/>
    <rect x="4" y="4" width="143" height="109" rx="4" fill="none" stroke="#151517"/>
    ${[[10,10],[141,10],[10,107],[141,107]].map(([x,y])=>use('bolt',`translate(${x} ${y})`)).join('')}
    <rect x="18" y="14" width="115" height="88" rx="3" fill="#121416" stroke="#51565d"/>
    <path fill="#238bc0" d="M86 15H132V87H46Z"/><path d="M96 15L56 87H63L103 15ZM115 15L75 87H78L118 15Z" fill="#c7f8ff" opacity=".5"/>
    ${type(27,54,21,'SSD')}${type(28,69,8,'SATA III','#cad1d7')}
    <path d="M22 94H78" stroke="#cfd0cf" stroke-width="7" stroke-linecap="butt" stroke-dasharray="1 1 2 1 1 3"/>
    <path d="M89 94H126" stroke="#74787d" stroke-width="2"/>
    `, `<rect width="151" height="17" fill="#1e2229" stroke="#6a717c"/>
       <path d="M10 3H49V14H10ZM52 3H126V14H52Z" fill="#07090b"/>
       <path d="M15 8h30m13 0h64" stroke="#efbd64" stroke-linecap="butt" stroke-width="5" stroke-dasharray="2 2"/>`,
    '<rect width="117" height="17" fill="#15191f" stroke="#616779"/><path d="M5 7H112" stroke="#08090a" stroke-width="2"/>');
  board('sata', sata);

  const nvme = generation => {
    const pcb = ['#176452','#164d79','#22292f'][generation - 3];
    const trace = ['#5eae80','#4a9bcd','#927852'][generation - 3];
    const depth = generation === 5 ? 13 : 5;
    const rail = `<rect width="197" height="${depth}" fill="${trace}" stroke="#122028"/>
      ${generation === 5 ? '<path d="M18 5H180" stroke="#161820" stroke-width="7" stroke-dasharray="2 3" stroke-linecap="butt"/>' : ''}`;
    const end = `<rect width="${depth}" height="56" fill="#1c2e32" stroke="#101015"/>`;
    const panel = `
      <path fill="${pcb}" stroke="${trace}" stroke-width="1.4" d="M0 1H197V56H0V37A9 9 0 0 0 0 19Z"/>
      <path d="M0 18a10 10 0 0 1 0 20" stroke="#efbd64" stroke-width="4" fill="none"/>
      <path d="M197 4H209V37H197ZM197 43H209V53H197Z" fill="#efbd64"/>
      <path d="M198 5V36M198 44V52" stroke-width="11" stroke-dasharray="1 2.5" stroke="#422b16" stroke-linecap="butt" transform="translate(5)"/>
      <g fill="none" stroke="${trace}" stroke-width=".85" opacity=".9">
        ${repeat(5, i=>`<path d="M11 ${19-i*2}L19 ${11-i*2}H138L151 ${24-i*2}H195M16 ${48+i*1.6}H171L183 ${36+i*1.6}H195"/>`)}
      </g>
      ${repeat(4, i=>use('resistor', 'translate('+(28+i*37)+' 3)') + use('resistor', 'translate('+(35+i*37)+' 50)'))}
      ${repeat(5, i=>use('resistor', 'translate(188 '+(10+i*8)+')'))}
      ${use('nand','translate(20 10)')}${use('nand','translate(59 10)')}${use('nand','translate(98 10)')}
      <rect x="145" y="11" width="34" height="34" fill="#16171a" stroke="#d8d2b3" stroke-width="1.4" stroke-dasharray=".8 2"/>
      <rect x="149" y="15" width="26" height="26" fill="#d3d7df" rx="1"/>
      ${type(153,31,9,'G'+generation,'#353535')}
      ${generation === 4 ? `<rect x="19" y="8" width="115" height="40" rx="2" fill="#11161c" stroke="#4c90be"/>
        <path d="M100 8H133V48H75Z" fill="#238bc0"/>${type(26,32,13,'NVMe')}${type(110,34,17,'4')}
        <path d="M26 40H68" stroke="#aeaeb3" stroke-linecap="butt" stroke-dasharray="1 2" stroke-width="4"/>` : ''}
      ${generation === 5 ? `<path d="M20 3H182L186 9V49L180 54H18L13 49V9Z" fill="#101011" stroke="#abafb4"/>
        ${repeat(6, i=>`<path d="M21 ${7+i*8}H180" stroke="#313744" stroke-width="6"/><path d="M21 ${5+i*8}H180" stroke="#858589" stroke-width="1"/>`)}
        <path d="M42 2H132L106 54H16Z" fill="#303541" stroke="#929496"/>
        <path d="M138 5L115 52M147 5L124 52" stroke="#db9950" stroke-width="4"/>
        ${type(44,33,13,'PCIe 5.0','#ffd08a')}` : ''}
    `;
    return block(197,depth,56,rail,panel,end,114);
  };
  for (const gen of [3,4,5]) board('gen'+gen, nvme(gen));
  board('ssd', place(35,-13,.86,sata) + place(-7,61,.77,nvme(4)));

  const dimm = shield => `
    <path d="M1 1L6-4H216L211 1Z" fill="${shield?'#adb6c0':'#70b38d'}" stroke="#171b21"/>
    <path d="M211 1L216-4V36L211 41Z" fill="#363945" stroke="#171b21"/>
    <path d="M1 1H211V20H208V26H211V41H202V48H103V43H99V48H9V41H1V26H4V20H1Z" fill="${shield ? '#192124' : '#12603e'}" stroke="${shield ? '#646e77' : '#57a578'}"/>
    <path d="M9 45H98M105 45H201" stroke="#f1c067" stroke-dasharray="1.7 .8" stroke-linecap="butt" stroke-width="6"/>
    <path d="M9 40H200M9 5H200" stroke="#669c6d" opacity=".5" stroke-width="2" stroke-dasharray="2 1 4 2"/>
    ${repeat(8,i=>use('nand',`translate(${10+i*23+(i>3?13:0)} 8) scale(.56 .76)`))}
    ${repeat(5,i=>use('resistor', 'translate(102 '+(7+i*6)+')'))}
    ${shield ? `<path d="M2 6L8 0H203L210 6V35H141L133 40H76L68 35H2Z" fill="#303541" stroke="#929595"/>
      <path fill="#d3d7df" d="M3 7L9 1H202L208 7H144L135 15H72L62 7ZM3 34V17H34L52 34ZM208 34V17H176L158 34Z"/>
      <path d="M59 10L82 36H130L153 10" fill="#14161a" stroke="#7f898e"/>
      ${repeat(5,i=>`<path d="M${7+i*10} 11l19 20M${204-i*10} 11l-19 20" stroke="#15171b" stroke-width="4"/>`)}
      ${type(89,30,10,'DDR5')}` : ''}`;
  for (const key of ['ddr4','ddr5']) {
    const defs = '<g id="stick">' + dimm(key==='ddr5') + '</g>';
    board(key, front(41,13,use('stick')) + front(10,51,use('stick')), defs);
  }
  const processor = (x, y, label, accent) => `<g transform="translate(${x} ${y})">
    <rect width="77" height="76" fill="#121d20" rx="2"/>
    <rect width="77" height="72" fill="#155751" stroke="#4d9f91" rx="2"/>
    <rect x="3.5" y="3.5" width="70" height="65" rx="1" fill="none" stroke="#edc674" stroke-dasharray="1 3" stroke-width="1.6"/>
    <path d="M7 7H70V65H7Z" fill="#3e4347" stroke="#9ca0a6"/>
    <path d="M8 6H69V60H8Z" fill="#d3d7df" stroke="#f9f9f2"/>
    <path d="M10 7H67L55 14H21Z" fill="#fff" opacity=".45"/>
    ${type(38.5-label.length*3.6,35,11,label,'#434a4e')}
    <path d="M23 41H54M23 45H42" stroke="${accent}" stroke-width="1.6"/>
    <path fill="#f4d373" d="M1 1H8L1 8Z"/>
    <path d="M54 52v4M57 52v4M59 52v4M62 52v4" stroke="#626365"/>
  </g>`;
  board('cpu', front(24,16,dimm(false))
    + place(105,88,1.48,top(0,0,processor(0,0,'CPU','#596066'))));
  const channel = `<g id="channel"><rect width="7" height="90" rx="1" fill="#10151b" stroke="#49575c" stroke-width="1.2"/>
    <path d="M3.5 5V85" stroke="#72b58d" stroke-width="2"/>
    <path d="M2 3H5M2 87H5" stroke="#d1d3ce" stroke-width="4"/></g>`;
  function server(dual) {
    const bank = (x, n) => repeat(n, i=>use('channel',`translate(${x + i*10} 11)`));
    const surface = `
      <rect width="211" height="113" rx="4" fill="${dual?'#184452':'#1e3132'}" stroke="#628483"/>
      ${repeat(9,i=>`<path d="M8 ${12+9*i}H78L90 ${25+9*i}H202" stroke="#699b9d" opacity=".48" fill="none" stroke-width=".8"/>`)}
      ${[[6,6],[205,6],[6,107],[205,107]].map(([x,y])=>use('bolt',`translate(${x} ${y})`)).join('')}
      ${repeat(16,i=>use('resistor',`translate(${14+i*12} 105)`))}
      ${dual ? bank(6,2) + bank(86,4) + bank(187,2) +
        `<g transform="translate(25 26) scale(.77 .85)">${processor(0,0,'Xeon','#15649e')}${processor(132,0,'Xeon','#15649e')}</g>` :
        bank(5,6) + bank(148,6) + processor(67,19,'EPYC','#3b4851')}
    `;
    const edge = '<rect width="211" height="7" fill="#10262c" stroke="#45787b"/>';
    const end = '<rect width="113" height="7" fill="#0b1c20" stroke="#305353"/>';
    return place(24,21.6,.8,block(211,113,7,surface,edge,end));
  }
  board('xeon', server(true), channel);
  board('epyc', server(false), channel);
}
