"""Build the Lima cycling pilot from a checksum-verified Geofabrik PBF."""
import gzip
import hashlib
import json
import math
import sys
from collections import Counter, defaultdict
from pathlib import Path

import osmium

ZONES = {
    "Lima Centro": (-77.055, -12.070, -77.015, -12.033),
    "Miraflores": (-77.046, -12.135, -77.008, -12.104),
    "Barranco": (-77.039, -12.166, -77.007, -12.135),
    "San Isidro": (-77.073, -12.104, -77.016, -12.078),
    "Surco": (-77.007, -12.173, -76.951, -12.105),
}


def cycle_kind(tags):
    if tags.get("access") == "private" or tags.get("bicycle") in ("no", "private"):
        return None
    values = {tags.get(k) for k in ("cycleway", "cycleway:left", "cycleway:right", "cycleway:both")}
    if tags.get("highway") == "cycleway":
        return "cycleway"
    known = values & {"track", "lane", "shared_lane", "opposite_lane", "opposite_track"}
    kinds = {v.removeprefix("opposite_") for v in known}
    if len(kinds) > 1:
        return "unknown"
    if kinds:
        return next(iter(kinds))
    if tags.get("highway") in ("path", "footway", "track") and tags.get("bicycle") in ("yes", "designated"):
        return "path"


def inside(point, bounds):
    return bounds[0] <= point[0] <= bounds[2] and bounds[1] <= point[1] <= bounds[3]


def length(a, b):
    return 111195 * math.hypot(b[1]-a[1], (b[0]-a[0])*math.cos(math.radians((a[1]+b[1])/2)))


def feature(kind, coords, attrs):
    return {"type": "Feature", "geometry": {"type": kind, "coordinates": coords}, "properties": attrs}


class Extract(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.lines = []
        self.parking = []
        self.services = []
        self.service_points = set()
        self.stats = {zone: Counter() for zone in ZONES}
        self.edges = defaultdict(set)
        self.parking_points = set()

    def add_parking(self, point, obj, kind):
        for zone, bounds in ZONES.items():
            if not inside(point, bounds):
                continue
            if point in self.parking_points:
                self.stats[zone]["parkingDuplicates"] += 1
                continue
            self.parking_points.add(point)
            attrs = {"osm": f"{kind}/{obj.id}", "zone": zone}
            for key in ("name", "capacity", "access", "bicycle_parking"):
                if obj.tags.get(key):
                    attrs[key] = obj.tags[key]
            self.parking.append(feature("Point", point, attrs))
            self.stats[zone]["parking"] += 1

    def add_service(self, point, obj, kind):
        if obj.tags.get("service:bicycle:repair") not in ("yes", "designated") and obj.tags.get("amenity") != "bicycle_repair_station":
            return
        if point in self.service_points or obj.tags.get("access") in ("private", "no"):
            return
        for zone, bounds in ZONES.items():
            if inside(point, bounds):
                self.service_points.add(point)
                self.services.append(feature("Point", point, {
                    "osm": f"{kind}/{obj.id}", "zone": zone, "name": obj.tags.get("name", ""),
                    "kind": "self-service" if obj.tags.get("amenity") == "bicycle_repair_station" else "workshop",
                }))
                self.stats[zone]["services"] += 1
                break

    def node(self, obj):
        if not obj.location.valid():
            return
        point = (round(obj.location.lon, 6), round(obj.location.lat, 6))
        if obj.tags.get("amenity") == "bicycle_parking":
            self.add_parking(point, obj, "node")
        self.add_service(point, obj, "node")

    def way(self, obj):
        if obj.tags.get("highway") in (None, "construction", "proposed") and obj.tags.get("amenity") != "bicycle_parking":
            return
        kind = cycle_kind(obj.tags)
        parking = obj.tags.get("amenity") == "bicycle_parking"
        if not kind and not parking:
            return
        coords = [(round(n.lon, 6), round(n.lat, 6)) if n.location.valid() else None for n in obj.nodes]
        if parking and coords and all(coords):
            vertices = coords[:-1] if len(coords) > 1 and coords[0] == coords[-1] else coords
            self.add_parking(tuple(round(sum(p[i] for p in vertices) / len(vertices), 6) for i in range(2)), obj, "way")
        if not kind:
            return
        for zone, bounds in ZONES.items():
            runs = []
            current = []
            for a, b in zip(coords, coords[1:]):
                key = tuple(sorted((a, b))) if a and b else None
                valid = key and a != b and inside(a, bounds) and inside(b, bounds)
                if valid and key not in self.edges[zone]:
                    self.edges[zone].add(key)
                    self.stats[zone]["meters"] += length(a, b)
                    if not current:
                        current.append(a)
                    current.append(b)
                else:
                    if valid:
                        self.stats[zone]["duplicateEdges"] += 1
                    elif (a is None) != (b is None) and inside(a or b, bounds):
                        self.stats[zone]["incompleteEdges"] += 1
                    if current:
                        runs.append(current)
                        current = []
            if current:
                runs.append(current)
            for run in runs:
                self.lines.append(feature("LineString", run, {"kind": kind, "zone": zone, "osm": f"way/{obj.id}"}))
                self.stats[zone][kind] += 1


def component_sizes(edges):
    links = defaultdict(set)
    for a, b in edges:
        links[a].add(b)
        links[b].add(a)
    sizes = []
    while links:
        pending = [next(iter(links))]
        size = 0
        while pending:
            point = pending.pop()
            if point in links:
                size += 1
                pending.extend(links.pop(point))
        sizes.append(size)
    return sorted(sizes, reverse=True)


def main():
    source, checksum, output = map(Path, sys.argv[1:])
    digest = hashlib.md5()
    with source.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(block)
    actual = digest.hexdigest()
    if actual != checksum.read_text().split()[0]:
        raise SystemExit("Geofabrik checksum mismatch")
    with osmium.io.Reader(str(source)) as reader:
        header = reader.header()
        timestamp = header.get("osmosis_replication_timestamp")
    if not timestamp:
        raise SystemExit("PBF has no replication timestamp")
    extract = Extract()
    extract.apply_file(str(source), locations=True, idx="sparse_mem_array")
    output.mkdir(parents=True, exist_ok=True)
    sizes = {}
    for name, features in (("cycleways", extract.lines), ("parking", extract.parking), ("services", extract.services)):
        data = json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")).encode()
        (output / f"{name}.geojson").write_bytes(data)
        sizes[name] = {"bytes": len(data), "gzip": len(gzip.compress(data))}
    for zone, stats in extract.stats.items():
        stats["meters"] = round(stats["meters"])
        components = component_sizes(extract.edges[zone])
        stats["components"] = len(components)
        stats["largestComponentVertices"] = max(components, default=0)
    manifest = {"timestamp": timestamp, "sourceMd5": actual, "sourceBytes": source.stat().st_size,
                "bounds": ZONES, "stats": extract.stats, "sizes": sizes}
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
