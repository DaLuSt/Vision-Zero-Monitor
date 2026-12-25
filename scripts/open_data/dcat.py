"""DCAT-AP 3 catalogue of the published datasets (public/data/catalog.jsonld).

DCAT-AP is the format in which European open data portals exchange descriptions. Terms come
from the EU Publications Office's controlled vocabularies.
"""

from __future__ import annotations

from typing import Any

SITE = "https://dalust.github.io/Vision-Zero-Monitor/"
REPO = "https://github.com/DaLuSt/Vision-Zero-Monitor"
DOI = "https://doi.org/10.5281/zenodo.25611788"  # the data record, all versions
EU_VOCABULARY = "http://publications.europa.eu/resource/authority/"
MEDIA_TYPE = {"CSV": "https://www.iana.org/assignments/media-types/text/csv",
              "JSON": "https://www.iana.org/assignments/media-types/application/json"}

CONTEXT = {
    "dcat": "http://www.w3.org/ns/dcat#", "dct": "http://purl.org/dc/terms/", "foaf": "http://xmlns.com/foaf/0.1/",
    "vcard": "http://www.w3.org/2006/vcard/ns#", "xsd": "http://www.w3.org/2001/XMLSchema#",
    "rdfs": "http://www.w3.org/2000/01/rdf-schema#", "skos": "http://www.w3.org/2004/02/skos/core#",
    "prov": "http://www.w3.org/ns/prov#",
}

# English labels of the vocabulary terms used below, as the Publications Office gives them.
LABELS = {"TRAN": "Transport", "JUST": "Justice, legal system and public safety", "STATISTICAL": "Statistical data"}

# id, date first published, title, description, theme, update frequency, keywords, JSON files, CSV tables, sources
DATASETS: list[dict[str, Any]] = [
    {"id": "statistics", "issued": "2026-10-17", "from": "observations", "title": "Road deaths in the EU and EFTA countries",
     "description": "Official annual road deaths since 1999 for the EU-27, every Member State and four countries that are not EU "
                    "Member States (Iceland, Liechtenstein, Norway and Switzerland), rates per million inhabitants, "
                    "and breakdowns by road user, vehicle, age, sex and type of road. Compiled from Eurostat, with the source, "
                    "status and retrieval date of the figures. Missing values are left empty, never estimated.",
     "theme": "TRAN", "frequency": "ANNUAL", "type": "STATISTICAL",
     "keywords": ["road safety", "road deaths", "traffic fatalities", "Eurostat"],
     "json": ["observations", "breakdowns"], "csv": ["observations", "breakdowns"],
     "sources": ["https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadus/default/table",
                 "https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadve/default/table",
                 "https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadro/default/table",
                 "https://ec.europa.eu/eurostat/databrowser/view/demo_gind/default/table"],
     "spatial": ["EUR", "ISL", "LIE", "NOR", "CHE"]},
    {"id": "preliminary", "issued": "2026-12-09", "from": "preliminary", "title": "Preliminary road deaths in the EU and EFTA countries",
     "description": "Provisional road deaths for the latest year in the EU, its Member States and four countries that are "
                    "not EU Member States (Iceland, Liechtenstein, Norway and Switzerland), as published by the European Commission before Eurostat. "
                    "A separate series that should not be mixed with the official statistics.",
     "theme": "TRAN", "frequency": "ANNUAL", "type": "STATISTICAL",
     "keywords": ["road safety", "road deaths", "provisional"],
     "json": ["preliminary"], "csv": ["preliminary"], "sources": [],
     "spatial": ["EUR", "ISL", "LIE", "NOR", "CHE"]},
    {"id": "commitments", "issued": "2026-10-17", "from": "commitments", "title": "Road safety targets of the EU and its Member States",
     "description": "EU, global and national road safety commitments with quotes from the official documents, their targets, and "
                    "target values calculated from official road deaths. It does not judge whether a target will be met.",
     "theme": "TRAN", "frequency": "IRREG", "type": None,
     "keywords": ["road safety", "Vision Zero", "targets", "policy"],
     "json": ["commitments"], "csv": ["commitment_targets"], "sources": [],
     "rights": "Quoted documents keep the terms of their publishers; see " + REPO + "/blob/main/LICENSE-DATA.md"},
    {"id": "legislation", "issued": "2026-10-17", "from": "legislation", "title": "Register of EU road safety legislation",
     "description": "EU legal acts and Commission proposals on road safety with dates, transposition deadlines, status and links "
                    "between acts. Compiled from EUR-Lex metadata; EUR-Lex remains the authentic source.",
     "theme": "JUST", "frequency": "IRREG", "type": None,
     "keywords": ["road safety", "EU law", "directives", "transposition"],
     "json": ["legislation"], "csv": ["legislation_acts", "legislation_proposals"], "sources": ["https://eur-lex.europa.eu/"]},
]


def _ref(uri: str) -> dict[str, str]:
    return {"@id": uri}


def _typed(uri: str, kind: str) -> dict[str, str]:
    return {"@id": uri, "@type": kind}


def _term(path: str, kind: str) -> dict[str, str]:
    return _typed(EU_VOCABULARY + path, kind)


def _concept(vocabulary: str, code: str) -> dict[str, Any]:
    return {"@id": f"{EU_VOCABULARY}{vocabulary}/{code}", "@type": "skos:Concept", "skos:prefLabel": _text(LABELS[code])}


def _text(value: str) -> dict[str, str]:
    return {"@value": value, "@language": "en"}


def _time(value: str) -> dict[str, str]:
    return {"@value": value, "@type": "xsd:dateTime"}


LICENCE = _term("licence/CC_BY_4_0", "dct:LicenseDocument")
PUBLISHER = {"@id": REPO + "#publisher", "@type": "foaf:Agent", "foaf:name": "Vision Zero Monitor (Daan Steur)"}


def _distribution(dataset: str, name: str, form: str, modified: str) -> dict[str, Any]:
    path = f"data/{name}.json" if form == "JSON" else f"data/csv/{name}.csv"
    schema = f"schemas/{name}.schema.json" if form == "JSON" else "data/csv/datapackage.json"
    return {
        "@id": f"{SITE}#{dataset}-{name}-{form.lower()}", "@type": "dcat:Distribution",
        "dct:title": _text(f"{name}.{form.lower()}"),
        "dcat:accessURL": _typed(SITE + path, "rdfs:Resource"), "dcat:downloadURL": _typed(SITE + path, "rdfs:Resource"),
        "dct:format": _term(f"file-type/{form}", "dct:MediaTypeOrExtent"),
        "dcat:mediaType": _typed(MEDIA_TYPE[form], "dct:MediaType"),
        "dct:conformsTo": _typed(SITE + schema, "dct:Standard"),
        "dct:license": LICENCE, "dct:modified": _time(modified),
    }


def catalogue(docs: dict[str, Any]) -> dict[str, Any]:
    modified = {d["id"]: docs[d["from"]]["generated_at"] for d in DATASETS}
    years = sorted({o["period"] for o in docs["observations"]["observations"]})
    preliminary = docs["preliminary"]
    period = {"statistics": (years[0], years[-1]), "preliminary": (preliminary["period"], preliminary["period"])}
    sources = {"preliminary": [preliminary["source"]["url"]]}

    europe = _term("country/EUR", "dct:Location")
    datasets = []
    for d in DATASETS:
        entry: dict[str, Any] = {
            "@id": f"{SITE}#dataset-{d['id']}", "@type": "dcat:Dataset",
            "dct:identifier": f"{SITE}#dataset-{d['id']}",
            "dct:title": _text(d["title"]), "dct:description": _text(d["description"]),
            "dct:publisher": PUBLISHER, "dct:creator": PUBLISHER,
            "dcat:contactPoint": {"@id": REPO + "#contact", "@type": ["vcard:Kind", "vcard:Organization"], "vcard:fn": "Vision Zero Monitor",
                                  "vcard:hasURL": _ref(REPO + "/issues")},
            "dcat:theme": _concept("data-theme", d["theme"]),
            "dcat:keyword": [_text(k) for k in d["keywords"]],
            "dct:language": _term("language/ENG", "dct:LinguisticSystem"),
            "dct:accrualPeriodicity": _term(f"frequency/{d['frequency']}", "dct:Frequency"),
            "dct:accessRights": _term("access-right/PUBLIC", "dct:RightsStatement"),
            "dct:spatial": [_term(f"country/{c}", "dct:Location") for c in d["spatial"]] if "spatial" in d else europe,
            "dct:issued": {"@value": d["issued"], "@type": "xsd:date"},
            "dct:modified": _time(modified[d["id"]]),
            "dcat:landingPage": _typed(SITE, "foaf:Document"),
            "prov:wasDerivedFrom": [_ref(u) for u in d["sources"] or sources.get(d["id"], [])],
            "dcat:distribution": [_distribution(d["id"], n, form, modified[d["id"]])
                                  for form, names in (("CSV", d["csv"]), ("JSON", d["json"])) for n in names],
        }
        if d["type"]:
            entry["dct:type"] = _concept("dataset-type", d["type"])
        if d["id"] in period:
            first, last = period[d["id"]]
            entry["dct:temporal"] = {
                "@type": "dct:PeriodOfTime",
                "dcat:startDate": {"@value": f"{first}-01-01", "@type": "xsd:date"},
                "dcat:endDate": {"@value": f"{last}-12-31", "@type": "xsd:date"},
            }
        if "rights" in d:
            for dist in entry["dcat:distribution"]:
                dist["dct:rights"] = {"@type": "dct:RightsStatement", "rdfs:label": _text(d["rights"])}
        if not entry["prov:wasDerivedFrom"]:
            del entry["prov:wasDerivedFrom"]
        datasets.append(entry)

    return {
        "@context": CONTEXT,
        "@id": SITE + "#catalog", "@type": "dcat:Catalog",
        "dct:title": _text("Vision Zero Monitor: open data on road safety in the EU"),
        "dct:description": _text("Road safety statistics, targets and legislation for the EU, compiled from official sources. "
                                 f"The data of each release are archived with a DOI: {DOI}."),
        "dct:publisher": PUBLISHER, "dct:license": LICENCE,
        "dct:language": _term("language/ENG", "dct:LinguisticSystem"),
        "dct:modified": _time(max(modified.values())),
        "foaf:homepage": _typed(SITE, "foaf:Document"),
        "dcat:themeTaxonomy": {"@id": EU_VOCABULARY + "data-theme", "@type": "skos:ConceptScheme", "dct:title": _text("Data theme")},
        "dcat:dataset": datasets,
    }
