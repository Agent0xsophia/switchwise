# Nigeria energy data sources — live check 18 December 2026

Use these figures as dated source observations, not a universal billing schedule. Electricity prices are **kobo/kWh** (₦ × 100); a feeder's band and customer class control the bill. Fuel retail prices can vary by outlet and day. **Accessed** means fetched live on 2026-12-18. “Unverified” means no live source in this check gave a number for that row; do not substitute a national price in a city field.

## Electricity tariff bands

NERC band service commitments: A = 20+ hours/day, B = 16–20, C = 12–16, D = 8–12, E = under 8. The table is PriceRadar’s current all-DisCo tracker, which says it compiles NERC MYTO and DisCo notices. It is a tracker rather than each DisCo’s billing notice, so product UI should attach its observation date and prompt users to verify their bill/feeder. [1]

| DisCo | A (kobo/kWh) | B | C | D | E | Fixed/service charge published in checked source | Source publication date | Status / accessed |
|---|---:|---:|---:|---:|---:|---|---|---|
| Ikeja Electric | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Eko | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Abuja AEDC | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Kano KEDCO | 20,680 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Ibadan IBEDC | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| JED | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live; see official JED conflict below |
| Port Harcourt PHED | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Enugu EEDC | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Benin BEDC | 20,950 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Yola | 20,750 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Jos | 20,720 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |
| Kaduna | 20,870 | 7,150 | 5,680 | 5,470 | 3,610 | Not stated | ©2026 | Tracker verified live, 2026-12-18 |

### JED official tariff page: customer-class detail and conflict

JED’s own tariff page says its displayed rates took effect **1 July 2024**, directed by NERC. It gives rates by meter/customer class, not one all-customer band rate. It also does not publish a fixed/service charge on that page. [2]

| JED band | R1 lifeline | MD1 | MD2 | Non-MD | Status / accessed |
|---|---:|---:|---:|---:|---|
| A | 400 | 20,950 | 20,950 | 20,950 | Official page verified live, 2026-12-18 |
| B | 400 | 6,802 | 7,197 | 6,326 | Official page verified live, 2026-12-18 |
| C | 400 | 5,801 | 5,945 | 5,283 | Official page verified live, 2026-12-18 |
| D | 400 | 5,424 | 5,424 | 4,012 | Official page verified live, 2026-12-18 |
| E | 400 | 5,295 | 5,424 | 3,990 | Official page verified live, 2026-12-18 |

**Product rule:** label the tracker values as “reference tariff”; for JED, prefer the official class-specific row after the user selects class. The tracker B–E figures conflict with JED’s 2024 official displayed schedule. No current official tariff schedule was verified live for the other eleven named DisCos in this check.

## Fuel prices (PMS and AGO)

DailyFuels’ Nigeria page was live-updated **2026-12-18**. It reports a national retail reference of **₦1,094/L PMS** and **₦1,468/L AGO (diesel)**. It says it reviews weekly and sources official agencies plus vetted providers, but it does not expose station-level observations or city values in the fetched page. [3]

| Geography | PMS ₦/L | AGO ₦/L | Source date | Status / accessed |
|---|---:|---:|---|---|
| Nigeria national | 1,094 | 1,468 | 2026-12-18 | DailyFuels verified live, 2026-12-18 |
| Lagos | unverified | unverified | — | No city figure published in fetched DailyFuels page; 2026-12-18 |
| Kano | unverified | unverified | — | No city figure published in fetched DailyFuels page; 2026-12-18 |
| Abuja (FCT) | unverified | unverified | — | No city figure published in fetched DailyFuels page; 2026-12-18 |
| Port Harcourt | unverified | unverified | — | No city figure published in fetched DailyFuels page; 2026-12-18 |

A trade-press report dated **2026-12-15** said Dangote cut *gantry/ex-depot* PMS to **₦1,082/L** and diesel to **₦1,487/L**. [4] These are not comparable to DailyFuels’ retail national values. The PMS difference is ₦12/L and AGO difference is ₦19/L, but it is a market-level mismatch, not proof of a conflicting pump price. NBS city/state monthly data and a live NNPC price notice were **unverified in this check**; leave city fields null until those source records are ingested.

## Solar specific yield reference

The following are planning assumptions, not PVGIS live outputs. A search result based on Global Solar Atlas reports Nigeria city PV-yield range 3.43–4.71 kWh/kWp/day, and another result gives Nigerian raw irradiation examples of Lagos 4.42 and Kano 6.08 kWh/m²/day. Neither source supplied a live PVGIS configuration/result for all three cities in this check. [5] [6]

| City | Specific yield (kWh/kWp/day) | Source / basis | Status / accessed |
|---|---:|---|---|
| Lagos | 3.8 | Conservative within 3.43–4.71 city PV-yield range | Assumption; PVGIS unverified, 2026-12-18 |
| Abuja | 4.2 | Mid-range planning assumption | Assumption; PVGIS unverified, 2026-12-18 |
| Kano | 4.7 | Upper end of cited city PV-yield range | Assumption; PVGIS unverified, 2026-12-18 |

For production sizing, query PVGIS with latitude/longitude, mounting plane, azimuth, losses and period, then save its annual kWh/kWp and divide by 365. Do not label the three numbers above “PVGIS”.

## Appliance catalogue for estimator defaults

These are **typical running watts**, not nameplate or startup watts. The cited appliance reference gives refrigerators 100–250 W running and 800–1,200 W startup; the remaining values are transparent defaults to be replaced by measured/nameplate data. [7]

| Appliance | Typical W | Evidence/status | Appliance | Typical W | Evidence/status |
|---|---:|---|---|---:|---|
| LED bulb | 9 | assumption | LED tube | 18 | assumption |
| Ceiling fan | 60 | assumption | Standing fan | 75 | assumption |
| Refrigerator | 150 | source range | Chest freezer | 180 | assumption |
| Shop display freezer | 300 | assumption | Cold room compressor | 1,500 | assumption |
| TV 32-inch LED | 50 | assumption | TV 55-inch LED | 100 | assumption |
| Decoder | 20 | assumption | Router/ONT | 15 | assumption |
| Laptop | 65 | assumption | Phone charger | 10 | assumption |
| Desktop PC | 200 | assumption | Printer (printing) | 400 | assumption |
| Iron | 1,200 | assumption | Blender | 500 | assumption |
| Microwave | 1,200 | source range | Electric kettle | 2,000 | assumption |
| Water pump 0.5 HP | 500 | assumption | Water pump 1 HP | 900 | assumption |
| AC 1 HP | 900 | assumption | AC 1.5 HP | 1,300 | assumption |
| Washing machine | 500 | assumption | CCTV camera | 8 | assumption |
| CCTV NVR + PoE | 40 | assumption | POS terminal | 10 | assumption |
| Clinic/vaccine fridge | 200 | assumption | Nebulizer | 100 | assumption |
| Small centrifuge | 250 | assumption | Wi‑Fi router | 15 | assumption |

Include motor/compressor start surge separately in inverter sizing. For the fridge cited range, use 150 W running and 1,000 W provisional startup if no nameplate is provided; this is a midpoint assumption, not a guaranteed load.

## Source registry

[1]: https://www.priceradar.ng/electricity-tariffs "Nigeria electricity tariff by DisCo and band"
[2]: https://www.jedplc.com/tariff.php "JED PLC tariff classification"
[3]: https://dailyfuels.com/nigeria/ "Nigeria fuel prices today"
[4]: https://www.legit.ng/business-economy/energy/1746800-crude-oil-prices-fall-dangote-refinery-nigerian-depots-announce-petrol-diesel-rates/ "Dangote refinery and depot fuel rates"
[5]: https://zeus.africa/research/nigeria-solar-resource/ "Nigeria solar resource by city"
[6]: https://www.researchgate.net/publication/359997409_Solar_Energy_Potentials_of_Some_Selected_Locations_in_Northeastern_Nigeria "Solar energy potentials of selected Nigerian locations"
[7]: https://ecosolarkits.com/blogs/guides/appliance-wattage-chart "Appliance wattage chart"
