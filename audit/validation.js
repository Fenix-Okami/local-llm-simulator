// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.
const VALIDATION = [
  [
    "Build combination",
    588,
    9.8,
    36.7
  ],
  [
    "Resident",
    512,
    8.1,
    29.6
  ],
  [
    "GPU with RAM",
    60,
    29.5,
    86.7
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
    588,
    11.1,
    45.3
  ],
  [
    "Entire model",
    588,
    14.5,
    41.7
  ],
  [
    "Entire engine",
    588,
    17.9,
    50.8
  ],
  [
    "All contributing studies",
    588,
    12.9,
    43.1
  ],
  [
    "Later collection",
    78,
    6.6,
    24.1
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
    23.3,
    75.2
  ],
  [
    "Desktop to laptop",
    2,
    10.8,
    17.1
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
    80,
    3.1,
    22.1
  ],
  [
    "12K from short runs",
    7,
    3,
    16.1
  ],
  [
    "16K from short runs",
    123,
    1.8,
    18.9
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
    91,
    3.9,
    21.7
  ],
  [
    "48K from short runs",
    1,
    29.7,
    29.7
  ],
  [
    "64K from short runs",
    73,
    6.1,
    41.7
  ],
  [
    "96K from short runs",
    2,
    20.8,
    23.7
  ],
  [
    "128K from short runs",
    64,
    14.8,
    103.8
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
    5,
    10.9,
    52.4
  ],
  [
    "Alternate KV at long context",
    40,
    5.1,
    26.6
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
    843,
    11.6,
    49
  ],
  [
    "Resident",
    679,
    9.7,
    35.4
  ],
  [
    "GPU with RAM",
    132,
    30.1,
    96.8
  ],
  [
    "Disk streaming",
    32,
    37.2,
    73.1
  ],
  [
    "Desktop RTX 50",
    234,
    9.9,
    60.1
  ],
  [
    "Primary base timings",
    565,
    11,
    49.7
  ],
  [
    "Short or unspecified, ordinary placement",
    725,
    10.6,
    41
  ]
];
const CONTRIBUTOR_CHECK = {"combinations":47,"tests":372,"chat":[12.8,35.3],"prose":[10.3,32.3]};
const PROJECTION_CHECK = ["Desktop RTX 50 drafting",57,8.4,36.1];
const TRANSFER_CHECK = [["Hardware",843,13.2,52.6],["Study and combination",843,15.8,51.4],["Hardware and study",843,16.1,51.9],["Model",843,16.4,48.6],["Engine",843,19.5,60.6]];
