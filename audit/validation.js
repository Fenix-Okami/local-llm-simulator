// Generated with node tools/audit.cjs --write. Label, cases, median and p90 absolute percentage errors.
const VALIDATION = [
  [
    "Build combination",
    450,
    10,
    36
  ],
  [
    "Resident",
    390,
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
    450,
    11.2,
    40.6
  ],
  [
    "Entire model",
    450,
    13.3,
    39.9
  ],
  [
    "Entire engine",
    450,
    14.9,
    38.6
  ],
  [
    "All contributing studies",
    450,
    12.4,
    37.1
  ],
  [
    "Later collection",
    78,
    8.1,
    24.7
  ],
  [
    "Field follow-up",
    7,
    35.4,
    69.7
  ],
  [
    "CPU and archived builds",
    8,
    23.6,
    72.4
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
    54,
    2.9,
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
    103,
    1.5,
    12.9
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
    60,
    3.4,
    12.3
  ],
  [
    "48K from short runs",
    1,
    29.7,
    29.7
  ],
  [
    "64K from short runs",
    42,
    5.5,
    49.8
  ],
  [
    "96K from short runs",
    1,
    17.1,
    17.1
  ],
  [
    "128K from short runs",
    55,
    13.5,
    26.3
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
    717,
    12.7,
    43
  ],
  [
    "Resident",
    588,
    10.8,
    36.5
  ],
  [
    "GPU with RAM",
    103,
    27.2,
    70.8
  ],
  [
    "Disk streaming",
    26,
    34.2,
    62
  ],
  [
    "Desktop RTX 50",
    187,
    9,
    52.4
  ],
  [
    "Primary base timings",
    544,
    12.1,
    41
  ],
  [
    "Short or unspecified, ordinary placement",
    619,
    11.5,
    37.2
  ]
];
const CONTRIBUTOR_CHECK = {"combinations":45,"tests":365,"chat":[12.4,34.8],"prose":[10.2,31.5]};
const PROJECTION_CHECK = ["Desktop RTX 50 drafting",54,9.8,36.4];
const TRANSFER_CHECK = [["Hardware",717,14.1,49.4],["Study and combination",717,15,45.3],["Hardware and study",717,15.2,46.1],["Model",717,15.5,46.1],["Engine",717,16.9,49.1]];
