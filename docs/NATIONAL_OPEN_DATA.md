# Official open data on road safety: EU and Member States

An inventory of where each Member State and the EU publish road crash and road death data,
for possible future use. **Nothing here is used on the site yet**; the site's statistics
come from Eurostat (see [DATA_SOURCES.md](DATA_SOURCES.md)).

**Rules for this list**

* Only official sources: national statistical offices, police, transport ministries and
  their road safety agencies, and national open data portals run by governments. No
  research institutes, NGOs, news sites or third-party mirrors.
* Each link was requested automatically on **14 Dec 2026**. "Reachable" records the result:
  ✅ the page answered; 🔒 the site refused automated requests (HTTP 403) or timed out.
  The address then comes from web searches and was not confirmed by loading the page; for Romania
  and for Latvia's CSDD page it is **unconfirmed** and may not be the exact page. A 🔒 site may still open normally in a browser, but it cannot be checked or
  downloaded by a script from every network.
* "Format" says how the data come: microdata (one record per crash or casualty), tables
  (PxWeb, StatLine, GENESIS, HTML or spreadsheet) or reports (PDF).
* National figures can differ from Eurostat's: national definitions, reference dates and
  revisions differ, and Eurostat applies the 30-day definition for road deaths.

## EU

| Source | Publisher | What | Format | Reachable |
| --- | --- | --- | --- | --- |
| [Eurostat `tran_sf_roadus`](https://ec.europa.eu/eurostat/databrowser/view/tran_sf_roadus/default/table) | Eurostat | Road deaths by country, road user, age and sex (used by this site) | Table, API (JSON-stat) | ✅ |
| [European Road Safety Observatory: data and analysis](https://road-safety.transport.ec.europa.eu/european-road-safety-observatory/data-and-analysis_en) | European Commission, DG MOVE | CARE-based figures, country overviews, annual statistical report | Reports, spreadsheets | ✅ |
| [data.europa.eu](https://data.europa.eu/en) | Publications Office of the EU | The EU's open data portal; harvests the national portals below | Catalogue | ✅ |

## Member States

| Country | Official road-safety data | Format | National open data portal (road-crash dataset where found) | Reachable |
| --- | --- | --- | --- | --- |
| Austria | [Statistik Austria: road traffic accidents](https://www.statistik.at/en/statistics/tourism-and-transport/accidents/road-traffic-accidents) (police data, quarterly preliminary and annual final) | Tables, reports | [data.gv.at](https://www.data.gv.at/) | ✅ |
| Belgium | [Statbel: road accidents](https://statbel.fgov.be/en/themes/mobility/traffic/road-accidents); yearly open data files, e.g. [road accidents 2023](https://statbel.fgov.be/en/open-data/road-accidents-2023) | Microdata (TXT/XLSX) | [data.gov.be](https://data.gov.be/) | ✅ |
| Bulgaria | [National Statistical Institute: Road accidents in the Republic of Bulgaria 2025](https://www.nsi.bg/en/publications/road-accidents-in-the-republic-of-bulgaria-2025-9701) (with the Ministry of Interior) | Report, tables | [data.egov.bg](https://data.egov.bg/) | NSI ✅ · portal 🔒 |
| Croatia | [Ministry of the Interior: statistics](https://mup.gov.hr/statistics-121/121) (annual *Bilten o sigurnosti cestovnog prometa*); [Croatian Bureau of Statistics: first release on road traffic accidents](https://podaci.dzs.hr/2026/en/121390) | Reports (PDF) | [data.gov.hr](https://data.gov.hr/) | ✅ |
| Cyprus | [Cyprus Police](https://www.police.gov.cy/) (road collision statistics); [Statistical Service CYSTAT](https://www.cystat.gov.cy/) | Reports | [data.gov.cy](https://www.data.gov.cy/) | portal ✅ · police 🔒 · CYSTAT pages loop on redirect |
| Czechia | [Police of the Czech Republic: road accident statistics](https://policie.gov.cz/statistiky-dopravnich-nehod) (tables by region and day, monthly reports) | HTML tables, reports | [data.gov.cz](https://data.gov.cz/) | portal ✅ · police 🔒 (HTTP 503) |
| Denmark | [Statistics Denmark StatBank](https://www.statbank.dk/) (road traffic accident tables; open API at api.statbank.dk, CC BY 4.0) | Tables, API | [datavejviser.dk](https://www.datavejviser.dk/) (Agency for Digital Government; points to datasets elsewhere) | StatBank ✅ · portal 🔒 |
| Estonia | [Statistics Estonia, table TS093](https://andmed.stat.ee/en/stat/TS093) (traffic accidents with casualties; data from the Transport Administration) | Table (PxWeb) | [andmed.eesti.ee](https://andmed.eesti.ee/) | ✅ |
| Finland | [Statistics Finland: road traffic accidents (StatFin)](https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__ton/) | Tables (PxWeb, API) | [avoindata.fi](https://www.avoindata.fi/) | StatFin ✅ · portal 🔒 |
| France | [ONISR open data](https://www.onisr.securite-routiere.gouv.fr/en/data-tools/open-data); [annual databases of injury crashes 2005–2025 on data.gouv.fr](https://www.data.gouv.fr/datasets/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2025) (BAAC extract) | Microdata (CSV) | [data.gouv.fr](https://www.data.gouv.fr/) | ONISR ✅ · data.gouv.fr 🔒 (answered once, then timed out on a re-check the same day) |
| Germany | [Destatis: road traffic accidents](https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Verkehrsunfaelle/_inhalt.html); [GENESIS-Online table 46241-0001](https://www-genesis.destatis.de/datenbank/online/statistic/46241/table/46241-0001); [Unfallatlas](https://www.statistikportal.de/de/karten/unfallatlas) (statistical offices of the Federation and the Länder; crash locations) | Tables (GENESIS, API), map, microdata | [govdata.de](https://www.govdata.de/) | ✅ |
| Greece | [ELSTAT: road traffic accidents (SDT04)](https://www.statistics.gr/en/statistics/-/publication/SDT04/-) (monthly provisional, annual) | Tables, releases | [data.gov.gr](https://data.gov.gr/) | ✅ |
| Hungary | [KSH STADAT tables](https://www.ksh.hu/stadat_eng?lang=en&theme=sza) (transport) and the quarterly KSH release *Személysérüléses közúti közlekedési balesetek* (road accidents with personal injury) | Tables (XLSX/CSV), releases | [kozadat.hu](https://kozadat.hu/) | ✅ · the specific STADAT road-accident table was not located automatically |
| Ireland | [Road Safety Authority: road traffic collision data](https://www.rsa.ie/road-safety/statistics/road-traffic-collision-data) (from An Garda Síochána; break in series from May 2026) | Tables, reports | [data.gov.ie](https://data.gov.ie/) | portal ✅ · RSA 🔒 |
| Italy | [ISTAT: road accidents with injuries, public-use microdata](https://www.istat.it/microdati/rilevazione-degli-incidenti-stradali-con-lesioni-a-persone-3/) | Microdata | [dati.gov.it](https://www.dati.gov.it/) | ✅ |
| Latvia | [Road Traffic Safety Directorate (CSDD): road accident statistics](https://csdd.lv/en/statistics/road-accidents); [Official Statistics Portal, table TRG400](https://data.stat.gov.lv/pxweb/en/OSP_OD/OSP_OD__transp__negad/TRG400.px/) | Tables (PxWeb) | [data.gov.lv](https://data.gov.lv/) | CSP ✅ · portal ✅ · CSDD 🔒 (timed out; address unconfirmed) |
| Lithuania | [Statistics Lithuania: Official Statistics Portal](https://osp.stat.gov.lt/) (road accidents, from the Police Department) | Tables | [data.gov.lt](https://data.gov.lt/) | 🔒 (portal HTTP 500, OSP 403) |
| Luxembourg | [STATEC](https://statistiques.public.lu/) with the Grand Ducal Police, e.g. [infographic on road accidents in 2023](https://statistiques.public.lu/en/publications/series/infographie/2024/infographie-03-24.html); older STATEC tables on the portal | Tables, publications | [data.public.lu](https://data.public.lu/) | ✅ |
| Malta | [National Statistics Office: road traffic accidents](https://nso.gov.mt/transport-hub-road-traffic-accidents/) (quarterly releases; police and insurance data) | Releases, tables | [open.data.gov.mt](https://open.data.gov.mt/) | 🔒 |
| Netherlands | [Rijkswaterstaat: road safety and accident figures](https://www.rijkswaterstaat.nl/wegen/wegbeheer/onderzoek/verkeersveiligheid-en-ongevallencijfers); [BRON registered crashes on data.overheid.nl](https://data.overheid.nl/dataset/53580-verkeersongevallen-nederland----ongevallen--rws-) (CC-0); [CBS StatLine 71936ned, road deaths](https://opendata.cbs.nl/statline/#/CBS/nl/dataset/71936ned/table) | Microdata (WFS/download), tables (OData) | [data.overheid.nl](https://data.overheid.nl/) | ✅ |
| Poland | [Police statistics: road traffic](https://statystyka.policja.pl/st/ruch-drogowy) (annual reports *Wypadki drogowe w Polsce*) | Reports, tables | [dane.gov.pl](https://dane.gov.pl/) | ✅ |
| Portugal | [ANSR Road Safety Observatory](https://observatorioansr.pt/) (reports, daily interactive data) | Reports, dashboards | [dados.gov.pt](https://dados.gov.pt/) | ✅ |
| Romania | [Romanian Police](https://www.politiaromana.ro/) (Directorate of Road Traffic statistics); [National Institute of Statistics, TEMPO-Online](http://statistici.insse.ro:8077/tempo-online/) | Tables, releases | [data.gov.ro](https://data.gov.ro/) | 🔒 (all three timed out; addresses unconfirmed) |
| Slovakia | [Ministry of the Interior / Police: road accident statistics, December 2025 edition](https://www.minv.sk/lnisdn/statistika/20260109_011724.703_2025-12-MS/statistika/index-public.html) (monthly and quarterly, by region and district) | HTML tables | [data.slovensko.sk](https://data.slovensko.sk/) | ✅ |
| Slovenia | [Police: road safety statistics](https://www.policija.si/o-slovenski-policiji/statistika/prometna-varnost); [Slovenian Traffic Safety Agency: road safety in 2025](https://www.avp-rs.si/wp-content/uploads/2026/04/pregled-stanja-varnosti-cestnega-prometa-v-letu-2025.pdf) | Reports, tables | [podatki.gov.si](https://podatki.gov.si/) | ✅ |
| Spain | [DGT: microdata of crashes with casualties 2025](https://www.dgt.es/menusecundario/dgt-en-cifras/dgt-en-cifras-resultados/dgt-en-cifras-detalle/Ficheros-de-microdatos-de-accidentes-con-victimas-2025/) (also historical series of deaths within 30 days); [2024 file on datos.gob.es](https://datos.gob.es/es/catalogo/e00130502-ficheros-de-microdatos-de-accidentes-con-victimas-2024) | Microdata, tables | [datos.gob.es](https://datos.gob.es/) | ✅ |
| Sweden | [Trafikanalys: road traffic injuries](https://www.trafa.se/vagtrafik/vagtrafikskador/) (official statistics, annual); [Transport Agency: STRADA extraction](https://www.transportstyrelsen.se/sv/om-oss/statistik-och-analys/statistik-inom-vagtrafik/olycksstatistik/om-strada/anvandarstod1/strada-uttagswebb/) | Tables, reports; STRADA on request | [dataportal.se](https://www.dataportal.se/) | ✅ |

## Notes

* **Most useful for automated reuse:** France, Belgium, Spain and the Netherlands publish crash
  microdata openly; Germany, Finland, Estonia, Latvia, Denmark and the Netherlands have table
  APIs (GENESIS, PxWeb, StatBank, OData).
* **Report-only countries:** Croatia, Poland, Portugal, Slovakia and Slovenia mainly publish
  reports or HTML tables; reuse would mean manual curation, as for the Commission's preliminary
  figures (DATA_SOURCES §5).
* **Access from automated checks:** sites marked 🔒 behave like the Estonian and Irish sources
  in the quote check (DATA_SOURCES §7): they work in a browser but refuse some networks. Any
  automated use would need a fallback or a manual step.
* This inventory is a snapshot; addresses of statistical tables change. Re-check before use.
