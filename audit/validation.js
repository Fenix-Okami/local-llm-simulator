// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.
const VALIDATION = [
  [
    "Build combination",
    491,
    10.2,
    36.4
  ],
  [
    "Resident",
    427,
    8.8,
    30.7
  ],
  [
    "GPU with RAM",
    50,
    28.1,
    65.7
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
    491,
    11.1,
    41.6
  ],
  [
    "Entire model",
    491,
    13,
    39.7
  ],
  [
    "Entire engine",
    491,
    13.8,
    42.6
  ],
  [
    "All contributing studies",
    491,
    12.3,
    40.8
  ],
  [
    "Later collection",
    78,
    8.1,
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
    73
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
    56,
    2.9,
    17.2
  ],
  [
    "12K from short runs",
    7,
    3,
    16.1
  ],
  [
    "16K from short runs",
    103,
    1.5,
    14.5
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
    62,
    3.4,
    13.3
  ],
  [
    "48K from short runs",
    1,
    29.7,
    29.7
  ],
  [
    "64K from short runs",
    43,
    5.6,
    48.8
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
    12.7,
    26.5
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
    755,
    12.6,
    46.2
  ],
  [
    "Resident",
    618,
    10.5,
    37.3
  ],
  [
    "GPU with RAM",
    106,
    29.7,
    70.7
  ],
  [
    "Disk streaming",
    31,
    34.9,
    67.9
  ],
  [
    "Desktop RTX 50",
    212,
    10,
    61.3
  ],
  [
    "Primary base timings",
    564,
    12.2,
    43.1
  ],
  [
    "Short or unspecified, ordinary placement",
    654,
    11.4,
    39.2
  ]
];
const CONTRIBUTOR_CHECK = {"combinations":45,"tests":365,"chat":[12.4,34.8],"prose":[10.2,31.5]};
const PROJECTION_CHECK = ["Desktop RTX 50 drafting",54,9.8,36.4];
const TRANSFER_CHECK = [["Hardware",755,14,51.7],["Study and combination",755,14.8,50],["Hardware and study",755,15.3,50.7],["Model",755,15.3,48.4],["Engine",755,16.4,51.6]];
