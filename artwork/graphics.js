// Graphics cards, viewed from slightly above the top rail. The fan blades
// are separate from the hub, bearing and outer ring for hover rotation.
{
  const {use, repeat} = Art;
  const paints = `<pattern id="fins" width="3.2" height="6" patternUnits="userSpaceOnUse">
        <rect width="3.2" height="6" fill="#090a0c"/><path d="M.4 0v6" stroke="#41434a" stroke-width=".85"/>
      </pattern>
      <linearGradient id="satin" x1="0" y1="0" x2=".3" y2="1">
        <stop stop-color="#060607"/><stop offset=".35" stop-color="#171717"/><stop offset=".75" stop-color="#55565a"/><stop offset="1" stop-color="#aaa9a7"/>
      </linearGradient>
      <pattern id="cooler" width="4" height="4" patternTransform="rotate(43)" patternUnits="userSpaceOnUse">
        <rect width="4" height="4" fill="#0b0c10"/><path d="M1 0v4" stroke="#303136" stroke-width="1.1"/>
      </pattern>
      <g id="screw"><circle r="1.7" fill="#090a0e" stroke="#9b9ca1" stroke-width=".5"/><path d="M-.7 0H.7M0-.7V.7" stroke="#808186" stroke-width=".55"/></g>`;
  function rotor(count, badge, graphite) {
    return `<g id="blade">
        <path d="M-6-7Q-10-23 7-32Q13-31 18-27Q5-17 3-6Z" fill="${graphite?'#202023':'#343c47'}" stroke="#090b0e" stroke-width=".7"/>
        <path d="M-6-8Q-10-23 7-32L11-31Q-4-22-6-8Z" fill="${graphite?'#555458':'#546171'}"/>
        <path d="M-6-8Q-10-23 7-31.6" fill="none" stroke="#c9d0d9" opacity=".55" stroke-width=".7"/>
      </g>
      <g id="wheel">${repeat(count, i => use('blade', 'rotate(' + i * 360/count + ')'))}</g>
      <g id="bearing">
        <circle r="35.6" fill="#0c0d10" stroke="#7b858e" stroke-width="2.2"/>
        <circle r="32.7" fill="#010204" stroke="#373942"/>
      </g>
      <g id="cap">
        <circle r="10.8" fill="${graphite?'#222224':'#252934'}" stroke="#7b858e" stroke-width="1.4"/>
        <circle r="8.6" fill="none" stroke="#a8abb0" opacity=".14"/>
        ${badge ? '<path fill="#cfd1d4" d="M-5-3H4L1 0H-2L-5 3ZM5 3H-2L1 1H3L5-1Z"/>' : '<path fill="#ffffff" opacity=".14" d="M-9-1A9 9 0 0 1 7-6L1-1Z"/>'}
      </g>`;
  }
  const fan = (x, scale = 1) => `<g transform="translate(${x} 40) scale(${scale})">
    ${use('bearing')}<g class="fan">${use('wheel')}</g>${use('cap')}</g>`;
  const inscription = (x, y, name, size, color = '#e8e8e5') =>
    `<text x="${x}" y="${y}" fill="${color}" font-family="Arial,sans-serif" font-size="${size}" font-weight="bold" letter-spacing=".4">${name}</text>`;

  function card(key, {label, trim, depth, front, fans, blades, partner, pro, scale=1, top}) {
    const defs = paints + (fans.length ? rotor(blades, partner, key.startsWith('rtx30') && !partner) : '');
    const rail = `
      <rect width="198" height="${depth}" fill="#444952" stroke="#a3a9b2" stroke-width="1.4"/>
      <rect x="7" y="2" width="66" height="${depth-4}" fill="url(#fins)"/>
      <path fill="#090c10" d="M82 1h23v9H82z"/><path d="M84 4h19M84 7h19" stroke="#ebc481" stroke-dasharray="1.4 2"/>
      ${inscription(113, depth * .67, pro ? 'NVIDIA RTX PRO' : 'GEFORCE RTX', 9, pro ? '#e2cca3' : '#fff')}
      <path d="M2 0H196" stroke="#e4e6ed" stroke-width="1.5"/>`;
    const end = `
      <rect width="${depth}" height="80" rx="1" fill="${partner||pro?'#242832':'#80828a'}" stroke="#101116"/>
      <rect x="3" y="7" width="${depth-6}" height="66" fill="${partner||pro?'url(#fins)':'#5e5e63'}" rx="1"/>
      ${use('screw', 'translate(10 4)')}${use('screw', 'translate(10 76)')}`;
    const panel = `
      <!-- Bracket, exhaust, card edge and split PCIe connector -->
      <path fill="#525760" stroke="#bec2c5" stroke-width="1.3" d="M-4-4H3V83H-1V94H-4Z"/>
      <path d="M-4-4l${depth}-${depth}h9l-${depth} ${depth}Z" fill="#b8bbc2"/>
      <path d="M2 68H186V82H98V89H37V82H32V89H17V82H2Z" fill="#262823" stroke="#080808"/>
      <path d="M18 82h13v6H18zM38 82h59v6H38z" fill="#e7ac4d"/>
      <path d="${repeat(31, i => 'M'+(19 + 2.4*i + (i>=5 ? 7 : 0)).toFixed(1)+' 82v6')}" stroke="#5f3e16" stroke-width=".75"/>
      <rect width="198" height="80" rx="4" fill="${trim}" stroke="#101116" stroke-width="1.5"/>
      <path d="M2 75L6 79H192L196 75" stroke="#262833" stroke-width="2" opacity=".55" fill="none"/>
      <path d="M0 70V7Q0 0 7 0H191Q198 0 198 7" fill="none" stroke="#fcfcff" stroke-width="1.4" opacity=".85"/>
      ${front}
      ${fans.map(x => fan(...x)).join('')}
      ${label ? inscription(fans[0][0] < 80 ? 123 : 15, 43, label, 9) : ''}
    `;
    const board=Iso.block(198, depth, 80, top||rail, panel, end);
    Iso.add(key, scale===1 ? board : Iso.place(120*(1-scale),108*(1-scale),scale,board), defs);
  }

  // Split flow-through cooler with a machined crossing in the centre.
  const split = (double, flipped = false) => `
    <g transform="${flipped ? 'translate(198 0) scale(-1 1)' : 'translate(0)'}">
      <path d="M8 4H56C67 4 74 11 80 18L94 34Q99 40 94 46L75 67Q68 76 56 76H8Q4 76 4 70V10Q4 4 8 4Z" fill="${double ? 'url(#cooler)' : '#262931'}"/>
      <path d="M190 4H142Q129 4 119 17L104 34Q99 40 104 46L121 66Q129 76 141 76H190Q194 76 194 70V10Q194 4 190 4Z" fill="url(#cooler)"/>
      <path d="M69 3H129Q126 3 116 15L103 30Q99 35 95 30L81 14Q72 4 69 3ZM69 77H129Q124 75 117 67L103 50Q99 45 95 50L81 66Q74 75 69 77Z" fill="url(#fins)"/>
      <path d="M66 2Q72 3 81 14L117 65Q124 74 133 78M65 78Q73 76 82 65L117 14Q124 4 132 2" fill="none" stroke="#fff" opacity=".45" stroke-width="1.1"/>
      <path d="M98 38Q99 36 101 38L107 49L98 41L90 49Z" fill="#fff" opacity=".65"/>
    </g>`;
  const platinum = '#d5d6d4';
  const graphite = '#616a77';
  // First-generation flow-through cooler. The two fans share a face.
  for (const [key,rim,bevel] of [['rtx3060ti','#c2c4c6','#f6f6f7'],['rtx3070','#646365','#b0aeaf']]) {
    card(key,{depth:19,trim:rim,scale:.91,front:`
      <rect x="4" y="4" width="190" height="72" rx="5" fill="url(#cooler)"/>
      <path d="M66 2H86Q91 2 95 10L129 78H108Q104 78 100 69L70 8Z" fill="url(#fins)"/>
      <path d="M69 2Q77 2 80 9L113 71Q116 78 124 78" stroke="${rim}" stroke-width="6" fill="none"/>
      <path d="M6 4H72Q76 4 79 10L112 72Q114 76 120 76H191" stroke="${bevel}" stroke-width="1.7" fill="none"/>
      <path d="M79 1H102M91 79H114" stroke="#252629" stroke-width="2"/>
      ${use('screw','translate(13 11)')}${use('screw','translate(185 69)')}`,
      fans:[[44,.961],[154,.961]], blades:9});
  }
  card('rtx4070',{depth:20,trim:'#b9b2a7',scale:.91,front:split(false),fans:[[154,.973]],blades:9,label:'RTX 4070'});
  for (const [key,mem] of [['rtx4060ti-8gb','8G'],['rtx4060ti','16G']]) {
    card(key,{depth:19,trim:'#c8c7c4',scale:.88,front:split(false) + `
      <path d="M7 68V12Q7 7 12 7H55L69 13" stroke="#778088" stroke-width="1.6" fill="none"/>
      ${inscription(14,42,'RTX 4060 Ti',8.6)}${inscription(14,54,mem,7.6,'#b3b5b9')}`,
      fans:[[154,.97]],blades:9});
  }
  card('rtx5070-12gb', {depth:17, trim:platinum, scale:.94,
    front:split(true), blades:9, fans:[[43,.986],[155,.986]]});
  card('rtx3080', {depth:19, trim:'#a69d90', scale:.94,
    front:split(false,true) + `
      <path d="M115 31h72v18h-72l-7-9Z" fill="#222426" stroke="#343536" stroke-width="1"/>
      <path d="M72 77Q77 74 84 65L118 17Q125 7 130 5" stroke="#5f5a54" stroke-width="1.5" fill="none"/>
      <path d="M3 6V72M195 6V72" stroke="#eaded1" opacity=".8" fill="none"/>`,
    fans:[[43,.98]],blades:9,label:'RTX 3080'});
  // The Ti coolers have one fan per face. The 3070 Ti has a diagonal
  // silver rail, while the 3080 Ti has a four-way crossing and warmer trim.
  const tiEdge=shade=>`
    <rect width="198" height="19" rx="2" fill="${shade}" stroke="#121214"/>
    <path d="M2 1H194M2 18H194" fill="none" stroke="#edeae8" stroke-width="1.15"/>
    <path d="M5 3H86L92 16H5Z" fill="url(#fins)" stroke="#313134"/>
    <path d="M92 2h22v15H92z" fill="#101013"/>
    <path d="M95 5h16M95 9h16" stroke="#ae9470" stroke-width="1.7" stroke-dasharray="1.7 1.1"/>
    <path d="M117 3H193V16H117Z" fill="#252528"/>
    ${inscription(120,12,'GEFORCE RTX',8.4,'#eceaed')}`;
  card('rtx3070ti',{depth:19,trim:'#a29e9b',scale:.913,top:tiEdge('#b8b6b4'),
    front:`
      <path d="M9 3H109Q117 3 112 12L80 70Q77 77 68 77H9Q3 77 3 70V10Q3 3 9 3Z" fill="#161618" stroke="#605d5c"/>
      <path d="M83 76L119 9Q122 3 130 3H190Q195 3 195 10V71Q195 77 188 77Z" fill="#202022" stroke="#343338"/>
      <path d="M96 72L127 12H189V72Z" fill="#242426"/>
      <path d="M114 5L76 76M121 4H191Q196 4 196 10" stroke="#f7f4ed" stroke-width="1.4" fill="none"/>
      <path d="M121 7L85 74M5 77H74" stroke="#676463" stroke-width="2"/>
      ${inscription(119,43,'RTX 3070 Ti',9.4,'#d9d5d1')}
      ${use('screw','translate(189 9)')}${use('screw','translate(92 70)')}`,
    fans:[[43,.983]],blades:9});
  card('rtx3080ti',{depth:19,trim:'#afa59d',scale:.953,top:tiEdge('#9d9289'),
    front:split(false,true)+`
      <path d="M107 40L127 16Q132 8 142 8H190V72H142Q132 72 127 65Z" fill="#1c1b1d"/>
      <path d="M108 40L128 15Q133 8 142 8H188" stroke="#353437" fill="none"/>
      <path d="M73 77C78 74 84 64 99 42L119 16Q125 8 130 4" stroke="#665c55" stroke-width="2" fill="none"/>
      <path d="M68 3Q75 7 82 17L100 38L122 11M101 42Q120 67 127 73" fill="none" stroke="#f6ebe3" stroke-width="1.45"/>
      ${use('screw','translate(188 12)')}${use('screw','translate(188 68)')}`,
    fans:[[43,.976]],blades:9,label:'RTX 3080 Ti'});
  card('rtx3090', {depth:28, trim:'#a49f96',
    front:split(false, true), fans:[[43, 1]], blades:9, label:'RTX 3090'});
  card('rtx3090ti', {depth:29, trim:'#a69d98', top:tiEdge('#a19893'),
    front:split(false,true)+`
      <path d="M108 40L128 13Q132 7 142 7H187Q192 7 192 13V68Q192 73 186 73H142Q132 73 128 67Z" fill="#1d1d1f" stroke="#4d4948"/>
      <path d="M71 3Q78 5 85 15L99 36L116 14Q123 4 132 3H183" fill="none" stroke="#fffaf5" stroke-width="1.5"/>
      <path d="M66 76Q74 76 79 69L99 42L119 68Q124 76 131 76" fill="none" stroke="#dbd5d2" stroke-width="2"/>
      <path d="M98 34L102 34L107 40L102 46L98 46L93 40Z" fill="#726d6a"/>
      <path d="M98 35H102L106 40H94Z" fill="#ede6e0"/>
      <path d="M6 13V9Q6 5 11 5H63M9 75H65" stroke="#ccc6c3" fill="none" stroke-width="1.5"/>`,
    fans:[[43,1.004]], blades:9, label:'RTX 3090 Ti'});
  card('rtx4090', {depth:31, trim:'#c9bda9',
    front:split(false), fans:[[154, 1.034]], blades:7, label:'RTX 4090'});
  card('rtx4080', {depth:30, trim:'#bdb7ab',
    front:split(false), fans:[[154, 1.034]], blades:7, label:'RTX 4080'});
  const blackFinish = (label) => split(false).replace('#262931','#1a1b1e') + `
    <path d="M7 11V68M75 8L97 37L120 8M75 72L97 43L120 72" fill="none" stroke="#9b9fa4" opacity=".51"/>
    ${inscription(14,42,label,9,'#dadbdd')}
    <rect x="14" y="47" width="31" height="9" rx="1" fill="#d6d9db"/>
    ${inscription(16,54,'SUPER',7,'#191b20')}`;
  card('rtx4080s', {depth:30, trim:'#36393c', front:blackFinish('RTX 4080'),
    fans:[[154,1.034]], blades:7});
  card('rtx4070s', {depth:20, trim:'#303336', scale:.91,
    front:blackFinish('RTX 4070'), fans:[[154,.973]], blades:9});
  // Show the exhaust side of the 5080, the fan side of the 5090.
  const exhaust = `<g id="exhaust">
    <path d="M6 10Q6 6 11 6H57Q65 6 72 14L90 36Q94 40 90 44L72 66Q65 74 57 74H11Q6 74 6 70Z" fill="#131418"/>
    ${repeat(20, i => `<path d="M${9+i*2.53} 8Q${6+i*3.15} 30 ${9+i*4.13} 40Q${9+i*3.5} 57 ${9+i*2.53} 72"
      fill="none" stroke="#43454a" stroke-width="1"/>`)}
  </g>`;
  card('rtx5080', {depth:18, trim:platinum, front:split(true) + exhaust + use('exhaust', 'translate(198 0) scale(-1 1)'),
    fans:[]});
  card('rtx5090', {depth:20, trim:'#afa99f',
    front:split(true), blades:9, fans:[[43, 1.04], [155, 1.04]]});
  card('pro6000', {depth:22, trim:'#525358', front:split(true) +
    '<path d="M3 5H59M139 75H195" fill="none" stroke="#c9b594" stroke-width="1.6"/>',
    pro:true, blades:11, fans:[[43, .96], [155, .96]]});
  // Passive server cooler. The polished fin edges catch the light along
  // the length of the card. Air flows through the chassis from one end.
  card('pro6000server',{depth:24,pro:true,trim:'#292827',fans:[],top:`
    <rect width="198" height="24" rx="1" fill="#a3947e" stroke="#d6c7b4"/>
    <path d="M1 23V2H197L81 23Z" fill="#b7aa94"/>
    <path d="M2 21H196M2 3H196" stroke="#d6c8b3" stroke-width=".8"/>
    <path d="M150 22V14H177V22Z" fill="#161617"/>`,front:`
    <path d="M1 2H197V59H1Z" fill="#100f0f"/>
    ${repeat(69,i=>`<path d="M${2+i*2.82} 3v55" stroke="${i<44?'#b1a087':'#d4c9b9'}" stroke-width="1.35"/>`)}
    <path d="M18 3H137L80 58H1V30Z" fill="#231f19" opacity=".25"/>
    <path d="M2 60H196V78H2Z" fill="#1c1d1e" stroke="#464544"/>
    ${inscription(10,73,'NVIDIA',9)}${inscription(131,72,'RTX PRO 6000',6.5,'#b6a58f')}
    <path d="M94 61V78M188 61V78" stroke="#0a0a0b" stroke-width="1.4"/>`});
  // Short, low-profile board with a single recessed intake and black grille.
  card('pro2000',{depth:35,pro:true,trim:'#252526',fans:[],scale:.83,top:`
    <rect width="198" height="35" fill="#0d0d0e" stroke="#595958"/>
    <path d="M3 2H195V33H3Z" fill="url(#cooler)"/>
    <path d="M4 2H52L42 34H4Z" fill="#222323"/>`,front:`
    <rect x="2" y="2" width="194" height="76" rx="2" fill="#222224" stroke="#474749"/>
    <path d="M3 4H90L61 75H3Z" fill="#3d3d3f"/>
    <path d="M4 59H193V76H4Z" fill="#151516"/>
    ${inscription(10,71,'NVIDIA',8,'#cfbc9f')}${inscription(151,71,'PRO 2000',6.8,'#cfbc9f')}
    <g transform="translate(51 32)">
      <circle r="25" fill="#070707" stroke="#535355" stroke-width="1.6"/>
      <g class="fan">
        ${repeat(28,i=>`<path transform="rotate(${i*360/28})" d="M1-9Q9-17 7-22L5-22Q7-16-1-9Z" fill="#444445"/>`)}
      </g>
      <circle r="10" fill="#636365" stroke="#323235"/>
    </g>
    ${[9,187].map(x=>use('screw',`translate(${x} 9)`)).join('')}`});
  // The lower-power workstation boards use a centrifugal blower. Its
  // closely spaced vanes and perforated inlet differ from an axial fan.
  function blower(key, model, depth, trim, scale, edition='') {
    const rim=key==='pro4000'?'#999995':'#b39c75';
    const front=`<rect x="3" y="3" width="192" height="74" rx="2" fill="#141414"/>
      <path d="M4 6H175L109 74H4Z" fill="${trim}"/>
      <path d="M6 8H127L72 74H6Z" fill="url(#cooler)"/>
      <path d="M12 14H100L58 64H12Z" fill="#141413"/>
      <path d="M3 3H138L76 77H3" fill="none" stroke="${rim}" stroke-width="2.7"/>
      <path d="M74 74L132 5H6M85 74L144 5H190" stroke="#91918f" fill="none" stroke-width=".9"/>
      <path d="M91 76L151 4H193L130 76Z" fill="#2b2b2b"/>
      <path d="M3 75H72M157 76H194V6" stroke="#60605f" fill="none" stroke-width="1.5"/>
      ${inscription(14,28,'NVIDIA',7,rim)}${inscription(14,41,'RTX PRO',11)}
      ${inscription(14,55,model,13,rim)}${inscription(14,62,edition,5.1)}
      <g transform="translate(155 40)">
        <circle r="34" fill="#141414" stroke="${rim}" stroke-width="2.2"/>
        <circle r="31.5" fill="#060606" stroke="#70706f"/>
        <g class="fan">
          ${repeat(32,i=>`<path transform="rotate(${i*11.25})" d="M1-16Q10-20 10-29L7-30Q8-21-3-17Z" fill="#6d6d6d" stroke="#282826" stroke-width=".6"/>`)}
        </g>
        <circle r="17.2" fill="#151514" stroke="#4e4d4d"/>
        <circle r="14.8" fill="${trim}" stroke="#141414"/>
        <path d="M-13-6A14.3 14.3 0 0 1 9-11L-2-4Z" fill="#fff" opacity=".13"/>
        ${use('screw')}
      </g>
      ${[[8,9],[8,70],[191,9],[191,70]].map(([x,y])=>use('screw',`translate(${x} ${y})`)).join('')}`;
    card(key,{depth,trim,front,fans:[],pro:true,scale});
  }
  // The earlier blowers have a smooth folded cover. The A4000 exposes
  // the exhaust fins on the face and has a continuous gold side strip.
  for (const key of ['a4000','ada2000']) {
    const slim=key==='a4000', depth=slim?13:34, gap=slim?4:9;
    const top=`<rect width="198" height="${depth}" rx="1" fill="#272729"/>
      <path d="M3 1H196" stroke="#8d8d8f" stroke-width="1.4"/>
      ${slim?'':'<rect x="7" y="5" width="26" height="23" fill="url(#fins)"/>'}
      <rect x="42" y="${gap}" width="148" height="${slim?7:16}" rx="1" fill="${slim?'#c6b499':'#1e1e20'}"/>
      ${inscription(50,slim?9.7:20,'NVIDIA RTX '+(slim?'A4000':'2000 ADA'),slim?6.3:9.4,slim?'#171719':'#c7b18e')}
      <rect x="1" y="${depth-2}" width="195" height="1.3" fill="#08080a"/>`;
    const front=`<rect x="1" y="1" width="196" height="78" rx="2" fill="#242427"/>
      <path d="M2 2H196V77H2Z" fill="none" stroke="#444448" stroke-width="1.5"/>
      ${repeat(47,i=>`<path d="M${i*4+5} 4v71" stroke="#aaaaac" stroke-width="4" opacity="${.012+.088*i/46}"/>`)}
      ${slim?repeat(13,i=>`<rect x="3" y="${4+i*5.63}" width="39" height="2.9" rx="1.2" fill="#0b0c0c" stroke="#464549" stroke-width=".6"/>`):
        '<path d="M180 65H197V78H170L174 70Z" fill="#101012"/><path d="M179 63H196" stroke="#8e8d8c"/>'}
      <g transform="translate(${slim?150:149} ${slim?40:35}) scale(${slim?.98:.89})">
        <circle r="32" fill="#151516" stroke="#626262"/>
        <circle r="29" fill="#0c0c0d" stroke="#3e3e40" stroke-width="1.2"/>
        <g class="fan">${repeat(46,i=>`<path transform="rotate(${(i*360/46).toFixed(3)})"
          d="M1-16Q9-21 8-27L6-27Q6-21-1-16Z" fill="#707073" stroke="#353537" stroke-width=".7"/>`)}</g>
        <circle r="17" fill="#18181a" stroke="#060608" stroke-width="1.1"/>
        <circle r="14.8" fill="#2b2b2c" stroke="#464649"/>
        <path d="M-12-7A14 14 0 0 1 9-10L2-6Z" fill="#78787a" opacity=".45"/>
      </g>
      ${[[4,4],[115,5],[115,74],[192,5]].map(([x,y])=>use('screw',`translate(${x} ${y}) scale(.67)`)).join('')}`;
    card(key,{depth,trim:'#474749',front,fans:[],pro:true,scale:slim?.96:.803,top});
  }
  card('ada6000',{depth:26,pro:true,trim:'#29292c',fans:[],top:`
    <rect width="198" height="26" rx="1" fill="#202021" stroke="#080808"/>
    <rect x="9" y="3" width="152" height="9" fill="url(#fins)"/>
    <path d="M5 12H163L183 22H6Z" fill="#b7a184"/>
    <path d="M6 21H183" stroke="#e4d9bc" stroke-width="1.6"/>
    <path d="M166 4H193V17L183 15Z" fill="#080808"/>
    <path d="M177 8H194M179 12H194" stroke="#ceac7e" stroke-dasharray="1.5 2.2"/>
    ${inscription(18,19.6,'NVIDIA RTX 6000 ADA',7,'#24231f')}`,front:`
    <path d="M2 1H196V79H2Z" fill="#0d0d0f"/>
    <path d="M1 1H196V11L1 76Z" fill="url(#satin)"/>
    <path d="M1 76L196 11" stroke="#acabab" stroke-width="1.6"/>
    <g transform="translate(155 41)">
      <circle r="32" fill="#0b0a0a" stroke="#bea582" stroke-width="1.9"/>
      <circle r="28.5" fill="#0c0b0a" stroke="#474649"/>
      <g class="fan">${repeat(44,i=>`<path d="M1-15Q9-21 9-26L6-27Q6-22-1-15Z" fill="#76777b" stroke="#252527" stroke-width=".85" transform="rotate(${(i*360/44).toFixed(3)})"/>`)}</g>
      <circle r="15" fill="#0e0e0e" stroke="#242427"/>
      <path d="M-12-6Q-2-18 10-9L1-2Z" fill="#373638"/>
    </g>${[[4,4],[4,74],[193,4],[193,74]].map(([x,y])=>use('screw',`translate(${x} ${y}) scale(.66)`)).join('')}`});
  blower('pro4000sff','4000',35,'#4f4f4e',.83,'SFF');
  blower('pro4000','4000',12,'#4a4a4a',.94);
  blower('pro4500','4500',22,'#525150',1);
  blower('pro5000','5000',22,'#50504f',1,'48 GB');
  blower('pro5000-72gb','5000',22,'#50504f',1,'72 GB');
  blower('pro6000mq','6000',22,'#4e4d4d',1,'MAX-Q');
  // Partner boards, with a faceted shroud around each open fan.
  const face = `<path d="M3 9L11 3H187L195 10V69L186 77H12L3 70Z" fill="url(#fins)"/>
    <path d="M3 10L23 2H175L196 10L186 42L194 72L162 77H25L5 69L14 34Z" fill="#262931"/>
    ${[[9,10],[189,10],[9,70],[189,70]].map(([x,y])=> use('screw', `translate(${x} ${y})`)).join('')}`;
  card('rtx4070ti',{depth:26,trim:'#a6a6a7',partner:true,front:face + `
    <path fill="#8f9297" d="M8 6H47L55 12H84L97 5H134L149 16H178L193 7V21L166 29H112L93 17H62L32 24H19ZM6 62L33 51H86L104 64H135L163 56H181L190 74H153L143 68H114L99 75H65L49 64H18L6 72Z"/>
    <path d="M50 7L81 24M132 7L156 24M117 56L148 74M43 56L68 74" stroke="#e0e4e8" stroke-width="3"/>
    <path d="M32 76H81L88 69H106L114 76H171" fill="#23252b"/>
    ${inscription(80,76,'4070 Ti',6.5,'#dee2e6')}`, blades:9, fans:[[36,.83],[99,.83],[162,.83]]});
  card('rtx5090d',{depth:32,trim:'#55565c',partner:true,front:face + `
    <path d="M4 6H80L49 75H4ZM117 6H194V75H80Z" fill="#151518"/>
    <path d="M4 61L67 3H87L24 75H4ZM103 75L163 4H188L124 75Z" fill="#717277"/>
    <path d="M28 76L78 6H97L45 76ZM83 75L141 4H159L107 75Z" fill="#47474b"/>
    <path d="M53 10L71 5M116 75L138 70" stroke="#c7cee2" stroke-width="2"/>
    ${inscription(80,76,'5090 D',6.5,'#c3c5ce')}`,blades:7,fans:[[36,.84],[99,.84],[162,.84]]});
  card('rtx4060',{depth:18,trim:'#353637',partner:true,scale:.84,front:face + `
    <path fill="#191a1c" d="M7 21L31 5H167L191 21V60L167 75H31L7 60Z"/>
    <path fill="#393a3e" d="M7 4H73L100 28L91 37L60 9H19L7 18ZM191 76H125L98 52L107 43L138 71H179L191 62Z"/>
    <path stroke="#696c70" stroke-width="2" fill="none" d="M9 61L26 75H74L130 5H172L189 19M63 3L99 37M99 43L135 77"/>
    <path stroke="#a2a5aa" stroke-width="2" d="M88 56L109 29M94 55L111 34"/>
    ${use('screw','translate(99 8)')}${use('screw','translate(99 72)')}`,blades:9,fans:[[47,1],[151,1]]});
  card('rtx3060', {depth:19, trim:graphite, partner:true, front:face + `
    <path fill="#a6adb7" d="M8 22L30 3H67L99 26L132 3H169L192 20L158 11L99 56L44 10ZM13 66L44 72L98 43L163 75H119L99 61L75 76H21Z"/>
    <path d="M61 3L98 34L135 3M63 77L98 54L133 77" stroke="#c7c9ce" fill="none" stroke-width="1.6"/>
    ${use('screw', 'translate(99 44)')}`, blades:9, fans:[[50,.935],[148,.935]]});
  card('rtx5050', {depth:21, trim:'#494d51', partner:true, scale:.9, front:face + `
    <path fill="#2d2e30" d="M6 13L33 4H165L192 13L184 66L167 76H31L11 65Z"/>
    <path fill="#676f77" d="M5 9L92 5L106 19H157L112 25L86 11ZM193 71L106 75L92 61H41L86 55L112 69Z"/>
    <path stroke="#5b646c" d="M94 31L105 42M94 38L105 49M94 45L105 56" stroke-width="3"/>
    <path d="M6 25V55M192 25V55" stroke="#131315" stroke-width="5"/>`,
    blades:9, fans:[[50,.972],[148,.972]]});
  card('rtx5060-8gb', {depth:20, trim:'#898d95', partner:true, scale:.94, front:face + `
    <path d="M8 16L21 3H130L114 16H88L76 8H27ZM190 64L177 77H68L84 64H110L122 72H171Z" fill="#a2a6ae"/>
    <path d="M85 31L105 51M88 24L112 48M94 20L114 40" stroke="#898d95" stroke-width="4"/>
    <path fill="#121314" d="M118 2H179L187 8H132ZM80 78H19L11 72H66Z"/>`,
    blades:9, fans:[[47,1],[151,1]]});
  for (const key of ['rtx5060ti-8gb','rtx5060'])
    card(key, {depth:23, trim:platinum, partner:true, front:face + `
    <path fill="#a6adb7" d="M22 3H137L112 26H91L82 15H17ZM62 77L88 54H106L118 65H181L176 77Z"/>
    <path d="M88 49L111 29M88 42L111 22M88 56L111 36" stroke="#aab2b8" stroke-width="2"/>
    <path d="M16 2H70M128 78H182" stroke="#16191f" stroke-width="3"/>`, blades:11, fans:[[47,1.01],[151,1.01]]});
  card('rtx5070', {depth:27, trim:graphite, partner:true, front:face + `
    <path fill="#a6adb7" d="M9 2H189L179 13H18ZM9 78H189L177 68H18Z"/>
    <path d="M25 2H169M23 78H169" stroke="#101014" stroke-width="2"/>
    <path d="M57 6L72 21M121 6L136 21M76 74L61 59M140 74L125 59" stroke="#c0c3cc" stroke-width="2"/>`,
    blades:9, fans:[[35,.845],[99,.845],[163,.845]]});
  card('gpu', {depth:26, trim:platinum, front:split(true) + `
    <path d="M5 2H60M138 78H193" stroke="#76b900" stroke-width="3"/>
    <path fill="#76b900" d="M85 4H113L100 18Z"/>`, blades:9, fans:[[43,1.01],[155,1.01]]});
}
