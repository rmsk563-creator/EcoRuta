"""Generate an ODbL station extract from a checksum-verified Peru PBF."""
import hashlib
import json
import re
import unicodedata
import sys
from pathlib import Path

import osmium

pbf = Path(sys.argv[1])
digest = hashlib.md5()
with pbf.open("rb") as stream:
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        digest.update(chunk)
checksum = digest.hexdigest()
assert checksum == Path(str(pbf) + ".md5").read_text().split()[0]

class Routes(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.stops = {}

    def relation(self, relation):
        tags = relation.tags
        route = tags.get("route")
        text = " ".join(tags.get(key, "") for key in ("network", "name", "operator")).lower()
        if route == "subway":
            kind = "metro"
        elif route in ("bus", "busway") and "metropolitano" in text and "alimentador" not in text:
            kind = "brt"
        else:
            return
        for member in relation.members:
            if member.type in ("n", "w") and member.role.startswith(("stop", "platform")):
                self.stops[member.type, member.ref] = kind

class Stops(osmium.SimpleHandler):
    def __init__(self, routes):
        super().__init__()
        self.routes = routes
        self.rows = []

    def add(self, kind, item, point):
        lon, lat = point
        if not (-77.16 <= lon <= -76.87 and -12.29 <= lat <= -11.84):
            return
        tags = item.tags
        name = tags.get("name", "").strip()
        if not name:
            return
        network = tags.get("network", "").lower()
        classification = self.routes.stops.get((kind, item.id))
        if tags.get("railway") in ("construction", "proposed", "disused") or tags.get("disused") == "yes" or tags.get("access") == "private":
            return
        if tags.get("railway") == "station" and (tags.get("station") == "subway" or tags.get("subway") == "yes" or "metro" in network):
            classification = "metro"
        elif tags.get("amenity") == "bus_station" and "metropolitano" in network:
            classification = "brt"
        if classification is None and kind == "n" and tags.get("highway") == "bus_stop":
            classification = "bus"
        if classification in ("metro", "brt") and re.match(r"^(plataforma|embarque|terminal (norte|sur)$)", name, re.I):
            return
        if classification:
            self.rows.append([f"{'node' if kind == 'n' else 'way'}/{item.id}", name, classification, round(lon, 6), round(lat, 6)])

    def node(self, item):
        if item.location.valid():
            self.add("n", item, (item.location.lon, item.location.lat))

    def way(self, item):
        if ("w", item.id) not in self.routes.stops and item.tags.get("railway") != "station" and item.tags.get("amenity") != "bus_station":
            return
        points = [(node.lon, node.lat) for node in item.nodes if node.location.valid()]
        if points and points[0] == points[-1]:
            points.pop()
        if points:
            self.add("w", item, tuple(sum(point[i] for point in points) / len(points) for i in range(2)))

routes = Routes()
routes.apply_file(pbf)
stops = Stops(routes)
stops.apply_file(pbf, locations=True)

def normalized(label):
    label = "".join(ch for ch in unicodedata.normalize("NFD", label.lower()) if not unicodedata.combining(ch))
    label = re.sub(r"^estacion\s+", "", label)
    return re.split(r" hacia el (?:norte|sur)$| - embarque", label)[0]

rows = []
names = {}
for row in sorted(stops.rows, key=lambda row: (row[2] == "bus", not row[0].startswith("node"), row[0])):
    matching = names.setdefault(normalized(row[1]), [])
    if not any(
        abs(row[3] - previous[3]) < .002 and abs(row[4] - previous[4]) < .002
        and (row[2] == previous[2] or row[2] == "bus" and previous[2] == "brt") for previous in matching):
        rows.append(row)
        matching.append(row)
with osmium.io.Reader(str(pbf)) as reader:
    timestamp = reader.header().get("osmosis_replication_timestamp")
assert timestamp
output = Path(sys.argv[2])
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps({"timestamp": timestamp, "sourceMd5": checksum,
                              "attribution": "© OpenStreetMap contributors",
                              "license": "https://opendatacommons.org/licenses/odbl/1-0/",
                              "stops": sorted(rows, key=lambda row: (row[1].casefold(), row[0]))},
                             ensure_ascii=False, separators=(",", ":")) + "\n")
