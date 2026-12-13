"""Reproduce the CMS education dimuon mass spectrum with only Python's stdlib."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
from collections import Counter
from pathlib import Path


SOURCE_URL = "https://opendata.cern.ch/record/700"
DOI = "10.7483/OPENDATA.CMS.CB8H.MFFA"


def read_events(path: Path):
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        for raw in reader:
            row = {key.strip(): value for key, value in raw.items()}
            energy = float(row["E1"]) + float(row["E2"])
            momentum_squared = sum(
                (float(row[f"{axis}1"]) + float(row[f"{axis}2"])) ** 2
                for axis in ("px", "py", "pz")
            )
            mass_squared = energy * energy - momentum_squared
            # Published numbers are rounded; a tiny negative value can result.
            calculated_mass = math.sqrt(max(0.0, mass_squared))
            yield {
                "mass": float(row["M"]),
                "calculated_mass": calculated_mass,
                "opposite_charge": int(row["Q1"]) * int(row["Q2"]) == -1,
                "run": int(row["Run"]),
            }


def histogram(masses, width=0.5, maximum=110.0):
    bins = [0] * math.ceil(maximum / width)
    for mass in masses:
        if 0 <= mass < maximum:
            bins[int(mass / width)] += 1
    return bins


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=Path("dataset/MuRun2010B.csv"))
    parser.add_argument("--output", type=Path, default=Path("public/data/analysis.json"))
    args = parser.parse_args()

    events = list(read_events(args.input))
    masses = [event["mass"] for event in events]
    opposite = [event["mass"] for event in events if event["opposite_charge"]]
    same = [event["mass"] for event in events if not event["opposite_charge"]]
    errors = [abs(event["mass"] - event["calculated_mass"]) for event in events]
    z_window = [mass for mass in opposite if 80 <= mass < 100]
    z_bins = histogram(z_window, width=1.0, maximum=110)
    peak_bin = max(range(80, 100), key=lambda index: z_bins[index])
    sha256 = hashlib.sha256(args.input.read_bytes()).hexdigest()

    result = {
        "source": SOURCE_URL,
        "doi": DOI,
        "input_file": args.input.name,
        "sha256": sha256,
        "event_count": len(events),
        "opposite_charge_count": len(opposite),
        "same_charge_count": len(same),
        "run_count": len(Counter(event["run"] for event in events)),
        "mass_reconstruction": {
            "median_absolute_difference_gev": sorted(errors)[len(errors) // 2],
            "within_0_02_gev": sum(error <= 0.02 for error in errors),
        },
        "z_region": {
            "window_80_100_count": len(z_window),
            "highest_one_gev_bin_start": peak_bin,
            "highest_one_gev_bin_count": z_bins[peak_bin],
        },
        "histogram": {
            "bin_width_gev": 0.5,
            "max_gev": 110,
            "all": histogram(masses),
            "opposite_charge": histogram(opposite),
            "same_charge": histogram(same),
        },
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: value for key, value in result.items() if key != "histogram"}, indent=2))


if __name__ == "__main__":
    main()
