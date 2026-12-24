# Licence of the data

The [MIT licence](LICENSE) covers the source code. The data have their own terms.

| What | Where | Terms |
| --- | --- | --- |
| Data files compiled by this project: selection, structure, calculated values, descriptions and unofficial translations | `public/data/`, `data/curated/`, `schemas/` | [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/) |
| Official statistics in those files | Source: Eurostat | © European Union. Reuse allowed if the source is acknowledged: [Eurostat copyright notice](https://ec.europa.eu/eurostat/web/main/help/copyright-notice) |
| Preliminary figures and Commission documents | Source: European Commission | © European Union. CC BY 4.0 unless stated otherwise: [Commission legal notice](https://commission.europa.eu/legal-notice_en) |
| Legislation metadata | Source: EUR-Lex, Publications Office | © European Union. Reuse under Commission Decision 2011/833/EU |
| Quotes from documents of national governments, the United Nations and others | `commitments.json`, `data/curated/commitments.json` | Not ours to license. Short quotes with their source; the terms of each publisher apply |
| Saved source responses used in tests | `tests/fixtures/` | Terms of the source, as above |

## How to credit

Cite the official source of a figure first, for example:

> Source: Eurostat, dataset `tran_sf_roadus`, via Vision Zero Monitor (https://doi.org/10.5281/zenodo.25611788), CC BY 4.0.

Say so if you changed the data. Rates, percentages and target values are calculated by this
project from the official figures ([methodology](docs/METHODOLOGY.md)); do not present them as
published by Eurostat or the Commission.
