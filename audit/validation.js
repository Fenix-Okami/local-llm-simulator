// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.
const VALIDATION = [
  [
    "Build combination",
    530,
    9.5,
    36.8
  ],
  [
    "Resident",
    457,
    8,
    30.4
  ],
  [
    "GPU with RAM",
    57,
    29.7,
    77.2
  ],
  [
    "Disk streaming",
    16,
    34.9,
    107.8
  ],
  [
    "Tuned runs with settings hidden",
    7,
    60.5,
    69.7
  ],
  [
    "Expert cache trial",
    7,
    20.2,
    50.4
  ],
  [
    "Entire device",
    530,
    10.5,
    46.3
  ],
  [
    "Entire model",
    530,
    13.7,
    43.1
  ],
  [
    "Entire engine",
    530,
    14.4,
    46.4
  ],
  [
    "All contributing studies",
    530,
    12.7,
    43.4
  ],
  [
    "Later collection",
    78,
    7.8,
    24.6
  ],
  [
    "Field follow-up",
    7,
    26.3,
    69.7
  ],
  [
    "CPU and archived builds",
    8,
    23.4,
    73
  ],
  [
    "Desktop to laptop",
    2,
    10.6,
    16.9
  ],
  [
    "GB10 free GiB stress test",
    3,
    76.2,
    147.9
  ],
  [
    "InferSSD workstation",
    3,
    31.6,
    128.1
  ],
  [
    "DwarfStar SSD update",
    3,
    23.3,
    38.1
  ],
  [
    "8K from short runs",
    65,
    3,
    17.5
  ],
  [
    "12K from short runs",
    7,
    3,
    16.1
  ],
  [
    "16K from short runs",
    115,
    1.7,
    16.2
  ],
  [
    "20K from short runs",
    5,
    18.5,
    19.8
  ],
  [
    "24K from short runs",
    2,
    13.1,
    13.9
  ],
  [
    "32K from short runs",
    66,
    3.2,
    16.1
  ],
  [
    "48K from short runs",
    1,
    29.7,
    29.7
  ],
  [
    "64K from short runs",
    47,
    5.3,
    45
  ],
  [
    "96K from short runs",
    1,
    17.1,
    17.1
  ],
  [
    "128K from short runs",
    58,
    12.6,
    26.3
  ],
  [
    "160K from short runs",
    4,
    12.2,
    35.7
  ],
  [
    "192K from short runs",
    2,
    10.4,
    11.8
  ],
  [
    "224K from short runs",
    3,
    4.4,
    17.3
  ],
  [
    "256K from short runs",
    3,
    15.1,
    64.8
  ],
  [
    "Alternate KV at long context",
    36,
    5,
    45.1
  ],
  [
    "Same targets from short runs",
    53,
    3.8,
    13.8
  ],
  [
    "Closest shorter preset",
    53,
    2.1,
    8.5
  ]
];
const MEMORY_CHECK = [59,5.3,6.5];
const SIMPLE_VALIDATION = [
  [
    "All base timings",
    773,
    11.7,
    49.1
  ],
  [
    "Resident",
    626,
    9.7,
    36
  ],
  [
    "GPU with RAM",
    115,
    30.4,
    93
  ],
  [
    "Disk streaming",
    32,
    37.2,
    73.1
  ],
  [
    "Desktop RTX 50",
    214,
    9,
    61.1
  ],
  [
    "Primary base timings",
    556,
    11,
    45.9
  ],
  [
    "Short or unspecified, ordinary placement",
    670,
    10.7,
    41.7
  ]
];
const CONTRIBUTOR_CHECK = {"combinations":47,"tests":372,"chat":[12.8,35.3],"prose":[10.3,32.3]};
const PROJECTION_CHECK = ["Desktop RTX 50 drafting",57,8.4,36.1];
const TRANSFER_CHECK = [["Hardware",773,12.7,52.6],["Study and combination",773,15.2,52.2],["Hardware and study",773,15.3,52.1],["Model",773,15.6,49.9],["Engine",773,16.1,55.5]];
