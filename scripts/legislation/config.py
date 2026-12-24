"""Configuration for the legislation register.

The register is defined by the EU Publications Office's own indexing: every legal act
tagged with the EuroVoc concept "road safety" (4047). A short, reviewed list of core acts
that are not tagged is added explicitly, each with the reason for inclusion.
"""

from __future__ import annotations

SCHEMA_VERSION = "1.1.0"

SPARQL_ENDPOINT = "https://publications.europa.eu/webapi/rdf/sparql"
EUROVOC_ROAD_SAFETY = "http://eurovoc.europa.eu/4047"
EURLEX_URL = "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:{celex}"

# Resource types (EU authority table "resource-type") included in the register.
ACT_TYPES: dict[str, str] = {
    "DIR": "Directive",
    "DIR_DEL": "Delegated directive",
    "DIR_IMPL": "Implementing directive",
    "REG": "Regulation",
    "REG_DEL": "Delegated regulation",
    "REG_IMPL": "Implementing regulation",
    "DEC": "Decision",
    "DEC_DEL": "Delegated decision",
    "DEC_IMPL": "Implementing decision",
    "DEC_ENTSCHEID": "Decision",
    "RECO": "Recommendation (non-binding)",
}
PROPOSAL_TYPES: dict[str, str] = {
    "PROP_DIR": "Proposal for a directive",
    "PROP_REG": "Proposal for a regulation",
    "PROP_DEC": "Proposal for a decision",
}

# Steps of a pending proposal that are meetings or paperwork rather than progress. They are only
# shown as the latest recorded activity. A step type that is not listed here or below is treated
# as a key step and keeps the source's own label.
ROUTINE_STEPS = frozenset({
    "DELIB_WP_byCONSIL", "DELIB_COREPER_byCONSIL", "DELIB_byCONSIL", "DIS_byCONSIL",
    "TABLING_toEP_PLENARY", "TABLAMEND_byEP_CMT", "VOTE_byEP",
})
# Plainer wording for the source's step labels (the meaning must stay the same).
STEP_LABELS: dict[str, str] = {
    "ADP_PROPLEG_byCOM": "Commission adopts the proposal",
    "REF_OF_byEP": "Parliament refers the proposal to the responsible committee",
    "OPI_byEESC": "Opinion of the European Economic and Social Committee",
    "OPI_byCOR": "Opinion of the European Committee of the Regions",
    "REP_R1_byEP_CMT": "Draft report in the responsible Parliament committee",
    "OPI_R1_byEP_CMT": "Another Parliament committee adopts its opinion",
    "ADP_REP_byEP_CMT": "The responsible Parliament committee adopts its report",
    "ENDORSE_CMT_DEC_NGTINST_byEP_PLEN": "Parliament endorses the start of negotiations with the Council",
    "REF_toCMT_NGTINST_byEP_PLEN": "Parliament adopts its mandate for negotiations with the Council",
    "AMEND_byEP": "Parliament votes on amendments to the proposal",
    "AMEND_R1_byEP": "Parliament adopts its position at first reading",
    "ADP_APPRGEN_byCONSIL": "Council agrees its general approach",
    "ADP_MAND_NGT_INST_COREPER_byCONSIL": "Member States' ambassadors (Coreper) adopt the Council's negotiating mandate",
    "NGT_INST_byEP_CONSIL_COM": "Negotiation between Parliament, Council and Commission (trilogue)",
    "ENDORSE_AGRPROV_COREPER_byCONSIL": "Member States' ambassadors (Coreper) endorse the provisional agreement",
    "DELIB_WP_byCONSIL": "Discussion in a Council working party",
    "DELIB_COREPER_byCONSIL": "Discussion among Member States' ambassadors (Coreper)",
    "DELIB_byCONSIL": "Discussion in the Council",
    "DIS_byCONSIL": "Discussion in the Council or its preparatory bodies",
    "TABLING_toEP_PLENARY": "Document tabled for Parliament's plenary",
    "TABLAMEND_byEP_CMT": "Amendments tabled in the responsible Parliament committee",
    "VOTE_byEP": "Vote in Parliament's plenary",
}
# The endpoint is served by several copies of the database, and in December 2026 one of them lacked
# steps that another had (about 60 % of the answers). The query is repeated and the answers combined.
STEP_QUERIES = 12
PROCEDURE_URL = "https://eur-lex.europa.eu/procedure/EN/{year}_{number}"

# Core road safety acts that the Publications Office does not index under "road safety".
# Keep this list short and give a reason for every entry; it is shown on the site.
CURATED_ADDITIONS: list[dict[str, str]] = [
    {"celex": "32006L0126",
     "reason": "Core EU rules on driving licences; indexed under 'European driving licence', not 'road safety'."},
    {"celex": "31991L0671",
     "reason": "Compulsory use of safety belts and child-restraint systems; indexed under 'safety device'."},
    {"celex": "31992L0006",
     "reason": "Speed limitation devices for heavy vehicles; not indexed under 'road safety'."},
]

HTTP_TIMEOUT_SECONDS = 120
HTTP_RETRIES = 3
HTTP_MAX_BYTES = 30 * 1024 * 1024
USER_AGENT = "vision-zero-monitor/1.0 (+https://github.com/DaLuSt/Vision-Zero-Monitor)"

# Validation thresholds.
MIN_ACTS = 50                   # a much smaller register means the query or source broke
COUNT_DROP_FAIL_FRACTION = 0.20  # fail if acts drop by more than 20 % vs the previous file
