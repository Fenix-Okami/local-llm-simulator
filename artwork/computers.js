// Compact computers use the same fixed isometric axes as the cards and boards.
{
  const {use, repeat, logo} = Art;
  const {add, cos, block, front, top, place} = Iso;
  const usbC = `<g id="usb-c">
    <rect width="4.5" height="11" rx="2.25" fill="#16171a" stroke="#f3f3f4" stroke-width=".8"/>
    <path d="M2.2 2.5V8.5" stroke="#85858a" stroke-width=".85"/>
  </g>`;
  const mesh = `<pattern id="holes" width="4" height="3.6" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r=".91" fill="#35363b"/><circle cx="3" cy="2.8" r=".91" fill="#35363b"/>
    </pattern>`;

  // A rounded square extruded vertically. Circular corners project to
  // ellipses. The outer edges of the case stay tangent to these arcs.
  const mac = (studio, rear) => {
    const d = 126, h = studio ? 56 : 38, r = 18;
    const x = cos*d, t = cos*r;
    const rx = t*Math.SQRT2, ry = r/Math.SQRT2;
    const extent = x - 2*t + rx;
    const arc = `a${rx} ${ry} 0 0 0`;
    const edge = `M${-extent} 0${arc} ${rx-t} ${r/2}
      L${-t} ${(d-r)/2}${arc} ${2*t} 0L${x-t} ${r/2}${arc} ${rx-t} ${-r/2}`;
    const body = `${edge}v${h}a${rx} ${ry} 0 0 1 ${t-rx} ${r/2}
      L${t} ${h+(d-r)/2}a${rx} ${ry} 0 0 1 ${-2*t} 0L${t-x} ${h+r/2}
      a${rx} ${ry} 0 0 1 ${t-rx} ${-r/2}Z`;
    const rearIO = `
      ${studio ? '<rect x="16" y="4" width="94" height="18" fill="url(#holes)"/>' : ''}
      <g transform="translate(16 ${studio?28:11})" fill="#141416" stroke="#f7f7fa" stroke-width=".85">
        <circle cx="2" cy="7" r="4.6" fill="#838590"/>
        <path d="M10 1H24V14H10Z"/><path d="M12 3h10v8H12Z" stroke="#88888b"/>
        ${repeat(studio?4:3,i=>use('usb-c', 'translate('+(31+i*8)+' 2)'))}
        <path d="M66 3H79L77 12H68Z"/><circle cx="91" cy="7" r="5"/>
      </g>`;
    const frontIO = `<g transform="translate(0 ${h*.55-5})">
      ${use('usb-c','translate(23 0)')}${use('usb-c','translate(36 0)')}
      ${studio ? '<rect x="49" y="3.5" width="26" height="3.5" rx="1.2" fill="#141417"/>' :
      '<circle cx="102" cy="5" r="3.3" fill="#101012" stroke="#eee" stroke-width=".7"/>'}
      <circle cx="${studio?101:90}" cy="5" r="1.8" fill="#fff"/>
    </g>`;
    return `<g transform="translate(120 ${104-h/2})">
      <path d="${body}" transform="translate(0 ${h*.19+12}) scale(.86 .81)" stroke="#0b0c0e" stroke-width="3" fill="#26282c"/>
      <path d="${body}" fill="#c1c3c9" stroke="#51545d" stroke-width="1.5"/>
      <path d="M0 2H${extent}V${h}a${rx} ${ry} 0 0 1 ${t-rx} ${r/2}L${t} ${h+(d-r)/2}
        a${rx} ${ry} 0 0 1 ${-t} ${ry-r/2}Z" fill="#9397a0"/>
      <path d="M-6 ${d/2-8}v${h+1.8}M${3-extent} 0v${h+4}" stroke="#e3e5e9" stroke-width="4" stroke-linecap="butt"/>
      ${top(0, -d/2, `<rect width="${d}" height="${d}" rx="${r}" fill="#e3e4e7" stroke="#f8f9fa" stroke-width="1.5"/>
        ${logo('apple','#2d2f35',42,40,42)}`)}
      <path d="${edge}" fill="none" stroke="#ffffff" stroke-width="1.4"/>
      ${front(-x,0,rear?rearIO:frontIO)}
    </g>`;
  };
  add('m4pro', mac(false,false), usbC);
  add('m5pro', mac(false,true), usbC);
  add('m3u', mac(true,false), usbC);
  add('m5u', mac(true,true), usbC + mesh);

  const display = `<pattern id="keys" width="8.8" height="8" patternUnits="userSpaceOnUse">
      <rect width="7.6" height="6.8" rx="1.1" fill="#14161b"/>
    </pattern>
    <clipPath id="screen"><rect x="4" y="4" width="138" height="74" rx="3"/></clipPath>`;
  const wallpaper = blue => {
    const tones = blue ? ['#27386a','#3761a4','#5583d1','#79baff','#bfebff'] :
      ['#253449','#3d536b','#637c98','#96b4d0','#cce7fc'];
    return `<g clip-path="url(#screen)" fill="none" stroke-width="6.8">
      ${tones.map((color,i)=>blue ?
        `<rect x="${11+i*7}" y="${6+i*7}" width="${123-i*14}" height="97" rx="${23-i*3}" stroke="${color}"/>` :
        `<path d="M-5 ${9+i*7}H${90-8*i}q26 0 26 27v50M${126+i*7} 89V54q0-25 30-25" stroke="${color}"/>`).join('')}
    </g>`;
  };
  const laptop = blue => {
    const panel = `<rect width="146" height="5" rx="2" fill="#777a84" stroke="#abaeb9"/>
      <path d="M57 0H89L86 2.5H60Z" fill="#292b30"/>`;
    const end = `<rect width="94" height="5" fill="#3c414b" stroke="#6e7480"/>
      <path d="M42 2.5h18m6 0h6m6 0h9" stroke="#111217" stroke-width="1.8"/>`;
    const deck = `<rect width="146" height="94" fill="#8b8e98" stroke="#c7cad1" stroke-width="1.8"/>
      <rect x="10" y="8" width="123" height="47" rx="2" fill="url(#keys)"/>
      <rect x="49" y="48" width="46" height="7" rx="1" fill="#14161b"/>
      <rect x="45" y="59" width="56" height="31" rx="3" fill="#a2a5ad" stroke="#636675"/>
      <path d="M5 11V52M140 11V52" stroke-width="3" stroke="#424552" stroke-dasharray=".6 2.3"/>`;
    const screen = `<rect x="0" y="-2" width="146" height="84" rx="6" fill="#777c85" stroke="#c8cbd3"/>
      <rect width="146" height="83" rx="5" fill="#090b10"/>
      ${wallpaper(blue)}
      <path d="M61 3H85V6Q85 8 83 8H63Q61 8 61 6Z" fill="#070a11"/>
      <circle cx="73" cy="5" r="1" fill="#657b99"/>
      <rect x="4" y="81" width="138" height="3" fill="#1d2029" rx="1.5"/>`;
    return block(146,94,5,deck,panel,end,120,150.5) + front(120-26*cos,5,screen);
  };
  add('m4max', laptop(false), display);
  add('m5max', laptop(true), display);
  add('mac', place(37,6,.83,laptop(true)) + place(-1,93,.56,mac(false,false)), usbC + display);

  // Laptop GPU profiles represent the GPU across many notebook brands.
  // A common graphite chassis keeps a wattage or laptop SKU out of the art.
  const notebookDefs=`<pattern id="keypad" width="8" height="7.4" patternUnits="userSpaceOnUse">
    <rect width="7" height="6.4" rx=".8" fill="#121317" stroke="#7e8c74" stroke-width=".35"/>
    <path d="M1.4 1.8h1.5" stroke="#a6b19b" stroke-width=".55"/>
  </pattern>
  <pattern id="vents" width="3" height="2" patternUnits="userSpaceOnUse">
    <rect width="3" height="2" fill="#07080a"/><path d="M1 0V2" stroke="#646765"/>
  </pattern>
  <clipPath id="glass"><rect x="4" y="4" width="138" height="72" rx="1.8"/></clipPath>`;
  function gpuLaptop(chip, memory, pro) {
    const colors=pro?['#3d3730','#6a5942','#937c59','#c2ad8c','#e2cfb2']:
      ['#172a05','#2d4f03','#568c02','#70ad04','#76b900'];
    const accent=pro?'#d9bf94':'#76b900', ink=pro?'#161312':'#0d1308';
    const deck=`<path d="M0 0H146V89L141 94H5L0 89Z" fill="#393c3d" stroke="#a7aaae" stroke-width="1.6"/>
      <rect x="10" y="4" width="126" height="5" fill="url(#vents)"/>
      <path d="M8 11H138L141 14V60H5V14Z" fill="#161718" stroke="#686e71" stroke-width=".8"/>
      <rect x="8" y="13" width="130" height="44.4" fill="url(#keypad)"/>
      <rect x="38" y="51.5" width="42" height="6.8" rx="1.4" fill="#161817" stroke="#a4af9b" stroke-width=".65"/>
      <path d="M24 31h6m-14 7.5h6m2 0h6m2 0h6M119 14h10" stroke="${accent}" stroke-width="1.8"/>
      <path d="M6 64H32M6 67H29M6 70H26" stroke="#202221" stroke-width="1.6"/>
      <rect x="35" y="63" width="56" height="26" rx="2" fill="#414547" stroke="#232526" stroke-width="1.4"/>
      <path d="M36 88H90" stroke="#777b7c"/>
      <rect x="119" y="67" width="17" height="17" rx="1" fill="#0d1308" stroke="#bcbfbd" stroke-width=".7"/>
      <path d="M120 68H135V74H120Z" fill="${accent}"/>
      <text x="121" y="81" font-family="Arial,sans-serif" font-weight="bold" font-size="6" fill="#fff">RTX</text>`;
    const panel=`<path d="M0-4L5 0H141L146-4V4L141 8H5L0 4Z" fill="#25282a" stroke="#888c8f"/>
      <path d="M9 4H62M84 4H137" stroke="${accent}" stroke-width="1.6"/>
      <path d="M65 1H81L78 3H68Z" fill="#101113"/>`;
    const end=`<path d="M0-3L5 0H94V8H5L0 4Z" fill="#141619" stroke="#595e61"/>
      <rect x="54" y="1" width="36" height="6" fill="url(#vents)"/>
      <path d="M15 4H20M26 4H35M41 4H48" stroke="#8a9194" stroke-width="2.4"/>
      <path d="M15 4H20M26 4H35M41 4H48" stroke="#050608" stroke-width="1.6"/>`;
    const lid=`<rect y="-2" width="146" height="84" rx="3" fill="#414346" stroke="#adaeb2" stroke-width="1.4"/>
      <rect width="146" height="81" rx="2" fill="#111214"/>
      <g clip-path="url(#glass)">
        <rect width="146" height="79" fill="${ink}"/>
        ${colors.map((fill,i)=>`
          <path transform="translate(${i*9} 0)" d="M-16 85L23 40L16 32L63-5H82L34 32L41 40L5 85Z" fill="${fill}"/>
          <path transform="translate(${i*9} 0)" d="M-16 85L23 40L16 32L63-5" fill="none" stroke="${pro?'#fff2d6':'#ccf895'}" opacity=".58"/>`).join('')}
        <path d="M32 82L68 42L60 34L112-8H155V84Z" fill="${ink}"/>
        <path d="M65 79L145-3H167V25L97 78Z" fill="${pro?'#352b20':'#192804'}"/>
        <path d="M54 79L118 14L110 6" fill="none" stroke="${accent}" stroke-width=".9"/>
        <g fill="#fff" font-weight="bold" text-anchor="end" font-family="Arial,sans-serif">
          <text x="136" y="34" font-size="${pro?10:12}">${pro?'RTX PRO':'RTX'}</text>
          <text x="136" y="52" font-size="17">${chip}</text>
          <text x="136" y="66" font-size="9" fill="${pro?accent:'#b6e97e'}">${memory} GB</text>
        </g>
      </g>
      <circle cx="73" cy="2" r="1" fill="#757c80"/>
      <path d="M7 81H28M118 81H139" stroke="#676c71" stroke-width="4"/>`;
    return block(146,94,8,deck,panel,end,120,149) + front(120-26*cos,4,lid);
  }
  for (const key of MOBILE_GPUS)
    add(key,gpuLaptop(HW[key].n.split(' Laptop')[0].replace(/^RTX (?:PRO )?/,''),HW[key].mem,GPU_FAMILIES.mobilePro.includes(key)),notebookDefs);

  const vents = `<pattern id="slit" width="4" height="10" patternUnits="userSpaceOnUse">
    <rect width="4" height="10" fill="#454a55"/><rect width="2" height="10" fill="#11131b"/>
  </pattern>`;
  const halo = block(130,120,56,
    `<rect width="130" height="120" fill="#242832" stroke="#8f95a0" stroke-width="1.5"/>
    <path d="M3 4H93L126 35V113H3Z" fill="#d1d3d8"/>
    <path d="M103 4L126 27V4Z" fill="#555b66"/>
    <text x="26" y="65" font-family="Arial,sans-serif" font-weight="bold" font-size="18" fill="#626773">EVO-X2</text>`,
    `<rect width="130" height="56" fill="#272b33" stroke="#0d0e13" stroke-width="1.4"/>
    <rect x="3" y="4" width="124" height="21" fill="url(#slit)"/>
    <rect x="3" y="27" width="124" height="25" fill="#3a3e48"/>
    <circle cx="16" cy="39" r="8" fill="#15171d" stroke="#a0e251" stroke-width="2"/>
    <path d="M13 36a4 4 0 1 0 6 0M16 34v4" stroke="#acf066" stroke-width="1.3" fill="none"/>
    <rect x="29" y="37" width="19" height="3" fill="#020202"/>
    <circle cx="56" cy="39" r="3.4" fill="#0b0d10" stroke="#a6a7aa"/>
    ${repeat(2,i=>`<rect x="${66+18*i}" y="35" width="13" height="8" fill="#07090b" stroke="#a8aab1"/>
      <path d="M${68+18*i} 40h9" stroke="#3d96da" stroke-width="2"/>`)}
    ${use('usb-c','translate(106 34)')}${use('usb-c','translate(116 34)')}`,
    `<rect width="120" height="56" fill="#969ca6" stroke="#d5d6dc" stroke-width="1.4"/>
      <rect x="8" y="15" width="104" height="28" fill="url(#slit)"/>
      <path d="M0 52H120" stroke="#363a43" stroke-width="6" stroke-linecap="butt"/>`);
  const weave = `<pattern id="weave" width="6" height="5.2" patternUnits="userSpaceOnUse">
      <rect width="6" height="5.2" fill="#58432b"/>
      <path d="M0 0L3 1.7V5.2M3 1.7L6 0M0 5.2L3 3.5L6 5.2" fill="none" stroke="#d8bd91" stroke-width=".9"/>
      <path d="M0 0L3 3.5L6 0" fill="none" stroke="#fff1d0" stroke-width=".55"/>
    </pattern>`;
  const spark = block(126,126,42,
    '<rect width="126" height="126" fill="#e7d1aa" stroke="#f9ecd1" stroke-width="1.5"/>',
    `<path d="M8 38V47H23V38M102 38V47H117V38" fill="#252525"/>
    <rect width="126" height="42" fill="#cfb68b" stroke="#fae8c5" stroke-width="1.4"/>
    <rect x="23" y="1" width="80" height="40" fill="url(#weave)"/>
    <path d="M23 1V41M103 1V41" stroke="#776144" stroke-width="1.6"/>
    <g transform="translate(6 29) rotate(-90)">
      <path d="M0 0H18V11H0Z" fill="#171914"/>
      <path d="M1 6Q9-4 17 6Q10 14 5 7Q9 2 13 6" stroke="#98ca38" stroke-width="1.6" fill="none"/>
    </g>
    <text transform="translate(117 37) rotate(-90)" fill="#473623" font-family="Arial,sans-serif" font-weight="bold" font-size="5.5">DGX SPARK</text>`,
    '<rect width="126" height="42" fill="#a48a63" stroke="#c8ab79"/>');
  add('halo', halo, usbC + vents);
  add('spark', spark, weave);
  add('box', place(79,-1,.68,halo) + place(0,78,.68,spark), usbC + vents + weave);
}
