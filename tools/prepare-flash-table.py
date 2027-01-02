#!/usr/bin/env python3
"""Copy Unsloth's standalone BF16 Flash-Next table into the UD-IQ2_XS split.

For Basalt's GGUF converter, which requires consecutive split numbers.
Use only with the input identified below. Both original files stay intact.
The copy needs another 102.4 GB. No model code is imported or executed.
"""

import argparse
import hashlib
import shutil
import struct
from pathlib import Path


NAME = "Qwen3.8-Flash-Next-engram-BF16.gguf_file"
SIZE = 102400491712
SHA256 = "fd191dd766b7b9616bc648dad1d9dec7bff7cf0a6d27cb2c9edcde9be2aef966"
HEADER_SHA256 = "d96516046b6cba4b6caeb75d275e6e99bba17b89d3ba43fac0a822764da7a4e7"


def split_header(header):
    """Change two GGUF UINT16 values. Leave dtype, dimensions and offsets intact."""
    if len(header) != 192 or hashlib.sha256(header).hexdigest() != HEADER_SHA256:
        raise ValueError(f"Expected the standalone {NAME} header")
    updated = bytearray(header)
    # split.no uses a zero-based index. split.tensors.count is already 1,224.
    struct.pack_into("<H", updated, 44, 2)
    struct.pack_into("<H", updated, 104, 3)
    return updated


def stream(source, target):
    header = source.read(192)
    checksum = hashlib.sha256(header)
    target.write(split_header(header))
    while block := source.read(8 << 20):
        checksum.update(block)
        target.write(block)
    if checksum.hexdigest() != SHA256:
        raise ValueError("Unexpected BF16 table hash. Check the source revision and download.")


def prepare(source, target):
    if source.stat().st_size != SIZE:
        raise ValueError(f"Expected {SIZE:,} bytes from {NAME}")
    if shutil.disk_usage(target.parent).free < SIZE:
        raise OSError("Insufficient free space for the 102.4 GB copy")
    with source.open("rb") as original:
        output = target.open("xb")
        try:
            with output:
                stream(original, output)
        except BaseException:
            target.unlink(missing_ok=True)
            raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help=NAME)
    parser.add_argument("output", type=Path, help="A new GGUF file for the third shard")
    args = parser.parse_args()
    prepare(args.source, args.output)
    print("Verified input. Wrote BF16 split 3 of 3 to", args.output)
