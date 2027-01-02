// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.
const VALIDATION = [
  [
    "Build combination",
    436,
    10,
    36.3
  ],
  [
    "Resident",
    376,
    8.7,
    30.5
  ],
  [
    "GPU with RAM",
    46,
    26.4,
    66.8
  ],
  [
    "Disk streaming",
    14,
    34.2,
    64.4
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
    436,
    12,
    40.4
  ],
  [
    "Entire model",
    436,
    12.9,
    39.5
  ],
  [
    "Entire engine",
    436,
    15.2,
    38.6
  ],
  [
    "All contributing studies",
    436,
    12.4,
    37.1
  ],
  [
    "Later collection",
    78,
    9.2,
    25.3
  ],
  [
    "Field follow-up",
    7,
    35.2,
    69.7
  ],
  [
    "CPU and archived builds",
    8,
    23.5,
    73.2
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
    47,
    2.8,
    17
  ],
  [
    "12K from short runs",
    7,
    3,
    16.1
  ],
  [
    "16K from short runs",
    96,
    1.5,
    9.1
  ],
  [
    "20K from short runs",
    3,
    18.5,
    19.9
  ],
  [
    "24K from short runs",
    1,
    14.1,
    14.1
  ],
  [
    "32K from short runs",
    57,
    3.3,
    11.9
  ],
  [
    "48K from short runs",
    1,
    29.7,
    29.7
  ],
  [
    "64K from short runs",
    39,
    5.5,
    43
  ],
  [
    "96K from short runs",
    1,
    17.1,
    17.1
  ],
  [
    "128K from short runs",
    53,
    13.5,
    25.4
  ],
  [
    "160K from short runs",
    3,
    12.3,
    39.1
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
    51,
    3.8,
    14.1
  ],
  [
    "Closest shorter preset",
    51,
    2,
    8.7
  ]
];
const MEMORY_CHECK = [59,5.3,6.5];
const SIMPLE_VALIDATION = [
  [
    "All base timings",
    703,
    13,
    42.7
  ],
  [
    "Resident",
    580,
    10.7,
    35.7
  ],
  [
    "GPU with RAM",
    97,
    29.7,
    83.2
  ],
  [
    "Disk streaming",
    26,
    34.2,
    62
  ],
  [
    "Desktop RTX 50",
    186,
    9,
    52.7
  ],
  [
    "Primary base timings",
    539,
    12.4,
    40.6
  ],
  [
    "Short or unspecified, ordinary placement",
    605,
    11.2,
    36.6
  ]
];
const CONTRIBUTOR_CHECK = {"combinations":45,"tests":365,"chat":[12.4,34.8],"prose":[10.2,31.5]};
const PROJECTION_CHECK = ["Desktop RTX 50 drafting",54,9.8,36.4];
const TRANSFER_CHECK = [["Hardware",703,14.4,48.6],["Study and combination",703,14.7,43.1],["Hardware and study",703,15.3,46],["Model",703,15.2,45.8],["Engine",703,17,46.5]];
