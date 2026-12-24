# Test fixtures

* `eurostat_2026-10-14/` — **real** Eurostat dissemination API responses captured on
  2026-10-14 by `python -m scripts.data_pipeline.run --save-raw`. They are used so that
  tests run offline. They are not used by the production dashboard.
  `tran_sf_roadus.json` (now with all ages and sexes) and `tran_sf_roadro.json` were captured
  on 2026-10-17 when the age, sex and road-type breakdowns were added; `manifest.json` records
  each file's own request URL and retrieval time. Eurostat's release date is the same
  (2026-08-25) for both captures of `tran_sf_roadus`.
* `legislation_2026-10-15/` — **real** responses of the EU Publications Office's SPARQL endpoint,
  captured by `python -m scripts.legislation.run --save-raw`. `proposal_steps.json` was captured on
  2026-12-24, when the progress of proposals was added, and holds only the steps dated up to
  2026-10-15 so that it matches the other files.
* Synthetic JSON-stat documents used for edge cases are constructed inside the tests
  (`tests/conftest.py::make_jsonstat`) and are clearly marked as synthetic. They must never
  be copied into `public/data/`.
