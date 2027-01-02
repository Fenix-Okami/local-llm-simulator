// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.
const VALIDATION = [
  [
    "Build combination",
    519,
    10,
    37.4
  ],
  [
    "Resident",
    448,
    8.1,
    30.5
  ],
  [
    "GPU with RAM",
    55,
    30.4,
    80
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
    519,
    10.4,
    44.5
  ],
  [
    "Entire model",
    519,
    13.5,
    43.8
  ],
  [
    "Entire engine",
    519,
    14.3,
    46.9
  ],
  [
    "All contributing studies",
    519,
    12.6,
    43.4
  ],
  [
    "Later collection",
    78,
    7.9,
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
    23.5,
    72.9
  ],
  [
    "Desktop to laptop",
    2,
    10.4,
    16.7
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
    64,
    3,
    17.7
  ],
  [
    "12K from short runs",
    7,
    3,
    16.1
  ],
  [
    "16K from short runs",
    110,
    1.7,
    17.1
  ],
  [
    "20K from short runs",
    5,
    18.5,
    19.8
  ],
  [
    "24K from short runs",
    1,
    14.1,
    14.1
  ],
  [
    "32K from short runs",
    65,
    3.3,
    16.3
  ],
  [
    "48K from short runs",
    1,
    29.7,
    29.7
  ],
  [
    "64K from short runs",
    46,
    5.4,
    45.9
  ],
  [
    "96K from short runs",
    1,
    17.1,
    17.1
  ],
  [
    "128K from short runs",
    56,
    12.6,
    26.4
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
    2,
    38.9,
    69.6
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
    770,
    11.8,
    47.8
  ],
  [
    "Resident",
    625,
    9.9,
    35.5
  ],
  [
    "GPU with RAM",
    113,
    31,
    95.5
  ],
  [
    "Disk streaming",
    32,
    37.2,
    73.1
  ],
  [
    "Desktop RTX 50",
    212,
    9,
    61.3
  ],
  [
    "Primary base timings",
    560,
    11.2,
    46
  ],
  [
    "Short or unspecified, ordinary placement",
    668,
    10.7,
    41.6
  ]
];
const CONTRIBUTOR_CHECK = {"combinations":47,"tests":372,"chat":[12.8,35.3],"prose":[10.3,32.3]};
const PROJECTION_CHECK = ["Desktop RTX 50 drafting",54,9.8,36.4];
const TRANSFER_CHECK = [["Hardware",770,12.8,52.5],["Study and combination",770,15.1,51.5],["Hardware and study",770,15.3,51.9],["Model",770,15.6,50.1],["Engine",770,16,53.2]];
