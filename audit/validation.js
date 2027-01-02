// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.
const VALIDATION = [
  [
    "Build combination",
    516,
    10.8,
    37.9
  ],
  [
    "Resident",
    445,
    9,
    30.8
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
    516,
    11.4,
    45.2
  ],
  [
    "Entire model",
    516,
    13.4,
    43.9
  ],
  [
    "Entire engine",
    516,
    14.3,
    47.1
  ],
  [
    "All contributing studies",
    516,
    12.7,
    43.2
  ],
  [
    "Later collection",
    78,
    8.3,
    24.7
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
    23.6,
    72.8
  ],
  [
    "Desktop to laptop",
    2,
    10.4,
    16.6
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
    63,
    3,
    18
  ],
  [
    "12K from short runs",
    7,
    3,
    16.1
  ],
  [
    "16K from short runs",
    109,
    1.5,
    15.3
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
    12.3,
    47.8
  ],
  [
    "Resident",
    625,
    10.2,
    36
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
    9.9,
    61.3
  ],
  [
    "Primary base timings",
    562,
    12,
    44.8
  ],
  [
    "Short or unspecified, ordinary placement",
    668,
    11,
    41.1
  ]
];
const CONTRIBUTOR_CHECK = {"combinations":46,"tests":369,"chat":[12.8,35.4],"prose":[10.2,32.5]};
const PROJECTION_CHECK = ["Desktop RTX 50 drafting",54,9.8,36.4];
const TRANSFER_CHECK = [["Hardware",770,13.3,52.5],["Study and combination",770,15.3,51.4],["Hardware and study",770,15.2,51.9],["Model",770,15.6,50.1],["Engine",770,15.9,51.8]];
