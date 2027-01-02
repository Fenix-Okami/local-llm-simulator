// Published benchmark tables. The first number of each entry is the
// zero-based source line, so tools/check-release-reports.py can verify
// the exact row even when the same rate occurs elsewhere in the notes.
{
  // Strata's table lists eight reference probes and the SHA-256 digest
  // of each first shard. Preserve existing studies on overlapping files.
  QUALITY_SOURCES.strataQ4=['Strata v0.2.49','BF16 · reference prompts',
    docsURL('strata','terminal/strata_control/qwen4_family.py')+'#L1875-L2052'];
  for (const [f,kl,agree] of [
    ['q4xl',.0153,97.69], ['iq4xs',.0207,97.05], ['iq3xxs',.0337,96.44],
    ['uq5kxl',.0128,97.92], ['uq6kxl',.0122,97.83], ['uq8kxl',.012,97.97],
    ['uiq2xs',.0718,94.01], ['q2k',.0382,96.04]
  ]) {
    const p=PACK.qwen4[f], sample={study:'strataQ4',kl,agree};
    if (p.kl!=null) p.additional=[sample];
    else Object.assign(p,sample);
  }

  function table(e,tag) {
    const src=e+'Table'+tag.replaceAll('.','_');
    SRC[src]=[ENG[e].n+' · '+tag,releaseURL(e,tag)];
    return (line,h,m,f,tps,test,extra={})=>{
      const r={h,m,e,f,ver:tag,src,study:e+'-releases',tableLine:line+1,tps,...extra};
      if (r.otherProtocol) {
        r.combo=true;
        r.reason='Alternate test conditions';
      }
      if (r.hostGiB && !r.reason && (r.offload || r.hostLimited)) {
        r.combo=true;
        r.reason='Host memory outside Advanced presets';
      }
      if (r.previous) {
        delete r.combo;
        r.reason='Earlier release for this workload';
      }
      r.test=[test,r.temp!=null?'temperature '+r.temp:'',r.hostGiB?r.hostGiB+' GiB host':''].filter(Boolean).join(' · ');
      EVIDENCE.push(r);
    };
  }

  // Strata 0.2.49. The two pairs in the Glimmer rows are short and
  // 4K under greedy and sampled decoding. Prefer sampled short replies
  // where provided. Do not average the two protocols, or use prefill.
  const st=table('strata','v0.2.49');
  const host={rtx3060:251.54,rtx5060:122.94,rtx3090:125.62,rtx4090:60.48,rtx5090:503.65,pro6000:144};
  function strata(line,h,m,f,tps,pp,conditions,extra={}) {
    const memory=host[h]?{hostGiB:host[h]}:{ram:128};
    const suffix=m==='muse30' && h==='rtx3060' && f!=='gsiq2xs';
    const mode=suffix?'Default suffix lookup':m==='muse30'||m==='ink' ? 'DFlash 2' : m==='nano'?'DMTP5':'Default drafter';
    const companion=!suffix && ['muse30','ink','nano'].includes(m) ? {companion:0} : {};
    st(line,h,m,f,tps,[extra.draft===false?'Plain':mode,conditions].join(' · '),
      {...memory,draft:true,...(extra.draft===false?{}:companion),pp,...extra});
  }
  function glimmer(line,h,f,pp,window,short,at4K,sampled,sampled4K) {
    for (const [tps,temp,kind] of [[short,0,'Short'],[at4K,0,'4K'],[sampled,1,'Short'],[sampled4K,1,'4K']]) {
      if (!tps) continue;
      const primary=tps===(sampled || sampled4K || short || at4K);
      strata(line,h,'muse30',f,tps,primary?pp:null,kind+' prompt · '+window+' window',
        {temp,promptTier:kind,otherProtocol:!primary});
    }
  }
  glimmer(104,'pro6000','q4xl',12864,'128K–1M',213.5,433.2,102.1,125);
  glimmer(105,'pro6000','gnv',14455,'128K',155.8,349.5,98.3,167);
  glimmer(106,'pro6000','gsiq2xs',12417,'128K',317.7,440.1,107.6,190);
  glimmer(107,'rtx5090','q4xl',11985,'128K',224,448.9,103.7,145.5);
  glimmer(108,'rtx5090','gsiq3s',11772,'128K',212.8,473.1,84,116.7);
  glimmer(109,'rtx5090','gnv',14764,'128K',131.5,333.2,64.1,123.9);
  glimmer(110,'rtx5090','gsiq2xs',11448,'128K',325.4,444.7,106.1,234.7);
  glimmer(111,'rtx5060','gsiq3s',3109,'128K',78.3,157.2,47.3,82.1);
  glimmer(112,'rtx5060','gsiq2xs',3107,'32K',null,151.4);
  strata(112,'rtx5060','muse30','q4xl',49.9,1069,'4K prompt · 32K window · hybrid',{temp:0,promptTier:'4K',offload:true});
  glimmer(114,'spark','q4xl',1613,'128K',45.6,92.9,28.8,43.2);
  glimmer(115,'spark','gsiq3s',1669,'128K',null,113.6);
  glimmer(115,'spark','gnv',2686,'128K',null,76.1);
  glimmer(116,'rtx4090','q4xl',4488,'128K–512K',null,321.6,null,99.5);
  glimmer(116,'rtx4090','gsiq3s',4567,'128K–512K',null,355.7,null,217.6);
  glimmer(117,'rtx4090','gnv',2594,'128K',111.3,252.9,64.9,161.4);
  glimmer(119,'rtx3090','gnv',1102,'32K',60.5,111.2,29.4,43.4);
  for (const [f,pp,short,at4K] of [['gsiq2xs',563,35.1,67.5],['gsiq3s',202,18.8,36.7]]) {
    const offload=f==='gsiq3s';
    strata(120,'rtx3060','muse30',f,short,pp,'Short request · 32K window',{offload,promptTier:'Short'});
    strata(120,'rtx3060','muse30',f,at4K,null,'4K prompt · 32K window',{offload,otherProtocol:true,promptTier:'4K'});
  }
  for (const [f,tps] of [['q4xl',65.8],['gsiq3s',55.4],['gsiq2xs',66.9]]) {
    strata(128,'halo','muse30',f,tps,null,'16K prompt · Windows HIP',{ctx:16384,temp:0});
  }
  for (const [f,plain,df] of [['q4xl',33,32],['gnv',23.1,26],['gsiq3s',22.6,30]]) {
    strata(131,'m5max','muse30',f,plain,null,'Metal 4',{ctx:845,draft:false});
    strata(131,'m5max','muse30',f,df,null,'Metal 4',{ctx:845});
  }
  strata(131,'m5max','muse30','q4xl',43.1,null,'Metal 4 · 1K test',{ctx:1024,otherProtocol:true});

  // Columns are in a different order on the Mac. With multiple
  // requests or devices the headline aggregate is not a chat rate.
  for (const [line,h,f,pp,rate,condition] of [
    [138,'pro6000','sq20',22990,197,'128K window'],
    [138,'pro6000','q4xl',18868,210.2,'128K window'],
    [138,'pro6000','gsiq3s',8651,183.2,'128K window'],
    [139,'rtx5090','sq15',12840,287.9,'128K window'],
    [139,'rtx5090','gsiq3s',7946,206,'128K window'],
    [140,'rtx5060','sq15',1764,71.4,'128K window · hybrid'],
    [140,'rtx5060','gsiq3s',1753,83.6,'128K window'],
    [142,'spark','q4xl',3589,70.5,'4.1K prompt · 128K window'],
    [142,'spark','sq15',3084,69.5,'4.1K prompt · 128K window'],
    [146,'rtx3060','sq10',888,65,'32K window'],
    [146,'rtx3060','gsiq3s',428,62.5,'32K window'],
    [155,'m5max','sq20',2708,86.2,'Metal 4'],
    [155,'m5max','q4xl',1193,76.2,'Metal 4'],
    [155,'m5max','sq10',1440,78.5,'Metal 4']
  ]) strata(line,h,'ink',f,rate,pp,condition,{offload:condition.includes('hybrid'),
    hostLimited:h==='rtx3060',promptTier:h==='spark'?'4.1K':undefined});
  strata(143,'rtx4090','ink','sq15',135.5,6101,'128K window',{temp:.7});
  strata(143,'rtx4090','ink','sq15',167.3,null,'128K window',{temp:0,otherProtocol:true});
  strata(153,'halo','ink','sq10',45.4,1352,'Windows HIP · 2K',{temp:.7});
  strata(153,'halo','ink','sq10',44.5,null,'Windows HIP · 2K',{temp:0,otherProtocol:true});
  strata(162,'pro6000','qwen4','q4xl',586.3,11718,'128K–512K window');
  strata(162,'pro6000','nano','gsiq3s',454.1,5647,'128K–512K window');
  strata(163,'rtx5090','qwen4','q4xl',588.2,7595,'Short prompt · 128K window',{promptTier:'Short'});
  strata(163,'rtx5090','qwen4','q4xl',494.8,null,'4K prompt · 128K window',{promptTier:'4K',otherProtocol:true});
  strata(164,'rtx5060','qwen4','q4xl',166.1,2039,'128K window · hybrid',{offload:true});
  strata(165,'spark','qwen4','q4xl',115.4,2429,'4.1K prompt · 128K window',{promptTier:'4.1K'});
  strata(168,'rtx3060','nano','gsiq3s',63.6,1674,'512K window',{hostLimited:true});
  st(173,'halo','qwen4',null,92.75,'Windows HIP · 5 runs',{pp:1894,draft:true,ram:128,quant:'Q4_K_S',
    onlyRange:true,range:[80.3,105.2],reason:'UD and GSQ both offer Q4_K_S. Distributor unspecified.'});
  strata(173,'halo','nano','gsstd2xxs',89.6,1215,'Windows HIP');

  // 0.2.45 publishes separate PP/TG pairs by *context tier*. Only
  // the After column is copied. Keep the representative tier separate
  // from the exact input depths used for the Advanced holdouts.
  const depthTest=table('strata','v0.2.45');
  for (const [line,h,m,f,memory,cells] of [
    [97,'pro6000','qwen4','gsiq3s','144 GiB RAM',[[8,14476,866],[32,14291,779],[128,12564,740]]],
    [98,'rtx5090','qwen4','sc3','251 GiB RAM',[[8,9058,369],[32,8868,366],[128,8277,338]]],
    [99,'rtx5080','qwen4','sc3','62.7 GiB RAM',[[8,4279,181],[32,4080,218],[128,2784,180]]],
    [101,'rtx4090','qwen4','sc3','253.4 GiB RAM',[[8,8554,281],[64,8226,391],[128,7691,280]]],
    [103,'rtx3090','qwen4','gsiq2s','269 GB RAM',[[8,4330,195],[64,3893,155],[128,3597,157]]],
    [104,'rtx3060','qwen4','gsiq2s','879 GB RAM',[[8,1473,174],[32,1463,155],[64,1363,117],[128,1271,121]]],
    [109,'halo','qwen4','gsq4ks','128 GB UMA',[[8,2224,83],[32,2271,83],[64,2285,81],[128,2184,77]]],
    [113,'m5max','qwen4','gsq4ks','128 GB UMA',[[8,3818,193],[32,3400,222],[64,3397,199],[128,3132,187]]],
    [121,'pro6000','nano','gsstd2xxs','144 GiB RAM',[[8,8380,258],[32,8449,324],[64,8132,313],[128,7399,293]]],
    [122,'rtx5090','nano','gsstd2xxs','251 GiB RAM',[[8,5910,276],[32,6609,238],[64,6397,153],[128,5842,183]]],
    [123,'rtx5080','nano','gsstd2xxs','62.7 GiB RAM',[[8,3969,171],[64,4352,154]]],
    [125,'rtx4090','nano','gsstd2xxs','253.4 GiB RAM',[[8,4813,193],[32,5830,204],[64,5642,180],[128,5136,197]]],
    [127,'rtx3090','nano','gsstd2xxs','269 GB RAM',[[8,3436,118],[32,3268,70],[64,2785,39],[128,2432,18.4]]],
    [128,'rtx3060','nano','gsstd2xxs','879 GB RAM',[[8,1273,41],[32,1441,48],[64,1396,31]]],
    [137,'m5max','nano','gsiq2s','128 GB UMA',[[8,1829,136],[64,1644,97],[128,1479,128]]],
    [146,'rtx5090','muse30','gsiq2xs','251 GiB RAM',[[8,9667,107],[64,8738,92],[128,6901,86]]],
    [147,'rtx5080','muse30','gsiq2xs','62.7 GiB RAM',[[8,7400,59],[32,6949,62],[64,6006,62],[128,4721,80]]],
    [149,'rtx4090','muse30','gsiq2xs','253.4 GiB RAM',[[8,4285,93],[64,4023,78],[128,3541,93]]],
    [152,'rtx3090','muse30','gsiq2s','269 GB RAM',[[8,1643,119],[32,1559,170],[64,1431,168],[128,1261,159]]],
    [153,'rtx3060','muse30','gsiq2s','879 GB RAM',[[8,368,27.6],[32,354,28.2],[64,339,15.6],[128,303,7]]],
    [158,'halo','muse30','q4xl','128 GB UMA',[[8,288.1,23.2],[32,266.9,17.9]]],
    [162,'m5max','muse30','gsiq2xs','128 GB UMA',[[8,392,17.3],[64,244,12.2]]],
    [170,'pro6000','ds41','gsiq1s','144 GiB RAM',[[8,1157,2.4],[32,3056,6.8],[64,3633,5.3],[128,3723,8.3]]],
    [171,'rtx5090','ds41','gsiq1s','251 GiB RAM',[[8,1056,37.1],[32,2212,42.3],[64,2856,47.9],[128,2903,42.8]]],
    [172,'rtx4090','ds41','gsiq1s','253.4 GiB RAM',[[8,1224,44.2],[32,2074,54.3],[64,2228,69.1],[128,2227,67]]],
    [173,'rtx3090','ds41','gsiq1s','269 GB RAM',[[8,181,5.7],[32,383,3.5],[128,650,8.3]]],
    [174,'rtx3060','ds41','gsiq1s','879 GB RAM',[[8,224,6.8],[32,306,5.9],[64,316,6],[128,315,6.4]]],
    [176,'halo','ds41','gsiq1s','128 GB UMA',[[8,499,15.5],[32,662,19.4],[64,721,20.3],[128,698,20.9]]],
    [180,'m5max','ds41','gsiq1s','128 GB UMA',[[8,290,8.7],[32,859,13.4],[64,862,19.4],[128,786,25.6]]]
  ]) {
    for (const [k,pp,tps] of cells) {
      const draft=!(line===137 && k===64);
      const tool=!draft?'Plain':m==='muse30'?'DFlash 2':m==='ds41'?'DSpark 3':m==='nano'?'DMTP5':
        line<=101?'MTP':'Default drafting';
      const sidecar=draft && (m!=='qwen4'||f==='sc3') ? {companion:0} : {};
      depthTest(line,h,m,f,tps,[tool,k+'K tier',memory,line===170?'Engram on network storage':''].filter(Boolean).join(' · '),
        {pp,draft,ctx:k*1024,tier:true,...sidecar,combo:true,reason:'Nominal context tier',
          otherProtocol:k>8 && draft});
    }
  }

  // In 0.2.44 the single-user, temperature-1 chat column is distinct
  // from greedy, editing, peaks and the undrafted comparison.
  const nano44=table('strata','v0.2.44');
  for (const [line,h,f,plain,chat,long,greedy] of [
    [36,'rtx5090','gsiq3s',221,333,218.8,310.6],
    [37,'rtx4090','gsiq3s',161.7,212,161.6,209],
    [38,'rtx3090','gsiq3s',107.4,146.2,109,138.2],
    [42,'halo','gsiq3s',45.2,[60.7,74.9],54.9,[65.4,90.1]],
    [44,'m5max','gsiq3s',null,[91,115.9],110.3,[97.7,123.3]],
    [50,'rtx5090','gsstd2xxs',null,355,291.3,388.1],
    [51,'rtx5090','gsiq2s',null,334.5,250.2,368.1],
    [52,'rtx4090','gsiq2s',null,268.1,196.7,267.7],
    [53,'rtx4090','gsstd2xxs',null,290.2,192.6,265.3],
    [54,'rtx3090','gsiq2s',null,168.9,124.4,162.1],
    [55,'rtx3090','gsstd2xxs',null,147.5,129.6,180.1],
    [60,'halo','gsstd2xxs',null,[57.8,80.7],64,[74,97.5]],
    [63,'m5max','gsstd2xxs',null,[99.2,113.5],90.2,[116.6,141.4]]
  ]) {
    const simple={combo:true,reason:'Host memory or prompt depth unspecified'};
    const memory=h==='m5max' || h==='halo' ? {ram:128} : simple;
    if (plain) nano44(line,h,'nano',f,plain,'Plain · 64K window',memory);
    for (const [value,temp] of [[chat,1],[greedy,0]]) {
      const range=Array.isArray(value)?value:null;
      const rate=range?(value[0]+value[1])/2:value;
      nano44(line,h,'nano',f,rate,'DMTP5 · short reply · 64K window',
        {...memory,draft:true,companion:0,temp,work:'conversation',promptTier:'Short',
          ...(range?{range,onlyRange:true}:{}),otherProtocol:temp===0});
    }
    nano44(line,h,'nano',f,long,'DMTP5 · 60K chat · 64K window',
      {...simple,draft:true,companion:0,temp:1,work:'conversation',ctx:60*1024,tier:true,otherProtocol:true});
  }
  nano44(44,'m5max','nano','gsiq3s',90.2,'Plain · 60K test · 64K window',
    {ctx:60*1024,tier:true,combo:true,reason:'Nominal context tier',ram:128});

  // Some releases give a *window* but no actual prompt count. Record
  // that setting in the test description only. Retain a reported range
  // as such. The display never presents its midpoint as an observation.
  const simpleTest={combo:true,reason:'Prompt or host settings outside Advanced profiles'};
  function speedTest(send,line,h,m,f,val,test,options={}) {
    const range=Array.isArray(val);
    const tps=range?(val[0]+val[1])/2:val;
    send(line,h,m,f,tps,test,{...simpleTest,...range?{range:val,onlyRange:true}:{},...options});
  }
  const q48=table('strata','v0.2.48'),q47=table('strata','v0.2.47');
  const chat=(send,line,h,f,tps,test,options)=>speedTest(send,line,h,'qwen4',f,tps,test,{draft:true,...options});
  chat(q48,97,'rtx5080','q4xl',[320,431],'Hybrid · UD v3.5 · 128K window',{pp:4929,offload:true});
  chat(q48,97,'rtx5080','q2k',772,'Hybrid · UD v3.5 · 128K window',{pp:6264,offload:true});
  chat(q48,99,'spark','q4xl',196.1,'128K window',{pp:1710,ram:128,previous:true});
  chat(q48,99,'spark','q4xl',143.2,'256K window',{pp:1719,ram:128,previous:true});
  chat(q48,100,'rtx4090','q4xl',431.3,'UD v3.5 · 128K window',{pp:2528});
  chat(q48,100,'rtx4090','sc3',668.8,'Compact · 128K window',{pp:10209});
  chat(q48,110,'m5max','q4xl',126.8,'Metal · 512K window',{ram:128,pp:2949});
  chat(q47,84,'rtx5090','q4xl',240.4,'Plain · UD v3.5 · 128K window',{draft:false});
  chat(q47,84,'rtx5090','q4xl',470,'DFlash 2 · UD v3.5 · 128K window',{previous:true,companion:2});
  chat(q47,85,'rtx4090','sc3',206.9,'Plain · 128K and 512K windows',{draft:false});
  chat(q47,85,'rtx4090','sc3',297.5,'MTP · 128K and 512K windows',{companion:0,previous:true});
  chat(q47,85,'rtx4090','sc3',[344.6,518.7],'DFlash 2 · 128K and 512K windows',{previous:true,companion:2});
  chat(q47,87,'rtx5060','sc3',[87.8,165.1],'Plain · 128K window · Linux',{draft:false});
  chat(q47,87,'rtx5060','sc3',99.4,'DFlash 2 · 128K window · Linux',{companion:2});
  chat(q47,93,'spark','q4xl',60.6,'Plain · 128K and 512K windows',{draft:false,pp:2245});
  chat(q47,93,'spark','q4xl',90.8,'MTP · 128K window',{previous:true});
  chat(q47,93,'spark','q4xl',81.4,'DFlash 2 · 512K window',{previous:true,companion:2});

  const pulse=table('pulsar','v1.6.0');
  const single={machineLine:11,study:'pulsar',ram:128,temp:0,draft:true,work:'conversation'};
  pulse(12,'m5max','qwen4','m4text',284,'81 chats · table initially on SSD · 180 output cap',single);
  pulse(12,'m5max','muse30','p4',96,'59 chats · low reasoning effort · 180 output cap',single);

  const maya=table('maya','v2.0.1');
  speedTest(maya,30,'rtx3090','nano','mayaxsiq2xxs',72.2,'1× RTX 3090 · CUDA 13 · drafting unspecified',{ctx:1510});
  maya(30,'rtx3090','ds41',null,15.2,'1× RTX 3090 · CUDA 13',
    {ctx:1536,quant:'EXL3 3.5 bpw',reason:'No matching file in the reviewed Maya tiers'});

  // Keep the agent-turn and coding tasks separate. Repetitive renaming
  // of text already in the prompt stays visible as background only.
  const om=table('omlx','v0.8.10rc1');
  const lightning={...simpleTest,draft:true};
  om(20,'m5u','ds41','o25h',151,'Lightning MTP · writing TypeScript',{...lightning,work:'coding'});
  om(21,'m5u','ds41','o25h',121,'Lightning MTP · agent turns',lightning);
  for (const [line,h,rate] of [[22,'m5u',726],[23,'m3u',259]]) {
    om(line,h,'ds41','o25h',rate,'Lightning MTP · rename in a 2.9K-token file',
      {draft:true,work:'editing',reason:'Repetitive edit of an existing file'});
  }
  om(24,'m5u','mflash','o4e',69.3,'Lightning MTP · after 10K',{...lightning,tier:true,ctx:10240});
  om(25,'m5u','nano','o4e',156,'Lightning MTP · after 10K',{...lightning,tier:true,ctx:10240});
  om(52,'m4max','nano','o4e',50.2,'After 64K · expert offload · drafting unspecified',
    {...simpleTest,offload:true,tier:true,ctx:65536});
  const omDev=table('omlx','v0.8.10.dev2');
  for (const [line,h,f,tps,k] of [[24,'m5max','o4e',111,1024],[25,'m3u','o3e',134,1024],[27,'m5max','o4e',186,4]]) {
    omDev(line,h,'qwen4',f,tps,'Development build · '+(k===1024?'1M':'4K')+' chat · draft setting unspecified',
      {...simpleTest,tier:true,ctx:k*1024});
  }
  omDev(32,'m5u','mflash','o4e',61.8,'Development build · follow-up turns · drafting unspecified',simpleTest);
  omDev(59,'m5max','flash','o4h',17.76,'Development build · 12.5% of experts held in memory',
    {...simpleTest,offload:true});
  table('omlx','v0.8.5')(40,'m5u','qwen27','o4e',163.2,'Coding · MTP',{...simpleTest,draft:true,work:'coding'});
}
