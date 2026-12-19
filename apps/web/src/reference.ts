export const TODAY = "2026-12-18";
export type TariffSource = {
  id: string;
  disCo: string;
  band: "A" | "B" | "C" | "D" | "E";
  koboPerKWh: number;
  fixedChargeKobo: number | null;
  sourceUrl: string;
  sourceDate: string;
  verifiedOn: string;
  publisher: string;
  note: string;
};
export type FuelSource = {
  id: string;
  fuel: "petrol" | "diesel";
  priceKoboPerLitre: number;
  sourceUrl: string;
  sourceDate: string;
  verifiedOn: string;
  region: string;
  publisher: string;
  notes: string;
};
export const tariffs: readonly TariffSource[] = [
  {"id":"ikeja-a-2026-12-18","disCo":"Ikeja Electric","band":"A","koboPerKWh":20950,"fixedChargeKobo":null,"sourceUrl":"https://www.priceradar.ng/electricity-tariffs","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","publisher":"PriceRadar","note":"Reference tariff; verify against your bill."},
  {"id":"ikeja-b-2026-12-18","disCo":"Ikeja Electric","band":"B","koboPerKWh":7150,"fixedChargeKobo":null,"sourceUrl":"https://www.priceradar.ng/electricity-tariffs","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","publisher":"PriceRadar","note":"Reference tariff; verify against your bill."},
  {"id":"eko-a-2026-12-18","disCo":"Eko Electricity","band":"A","koboPerKWh":20950,"fixedChargeKobo":null,"sourceUrl":"https://www.priceradar.ng/electricity-tariffs","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","publisher":"PriceRadar","note":"Reference tariff; verify against your bill."},
  {"id":"abuja-a-2026-12-18","disCo":"Abuja AEDC","band":"A","koboPerKWh":20950,"fixedChargeKobo":null,"sourceUrl":"https://www.priceradar.ng/electricity-tariffs","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","publisher":"PriceRadar","note":"Reference tariff; verify against your bill."},
  {"id":"kano-b-2026-12-18","disCo":"Kano KEDCO","band":"B","koboPerKWh":7150,"fixedChargeKobo":null,"sourceUrl":"https://www.priceradar.ng/electricity-tariffs","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","publisher":"PriceRadar","note":"Reference tariff; verify against your bill."},
  {"id":"jed-b-nonmd-2024-07-01","disCo":"JED","band":"B","koboPerKWh":6326,"fixedChargeKobo":null,"sourceUrl":"https://www.jedplc.com/tariff.php","sourceDate":"2024-07-01","verifiedOn":"2026-12-18","publisher":"JED Plc","note":"Official JED Non-MD rate displayed as effective 1 July 2024; customer class matters."},
  {"id":"phed-a-2026-12-18","disCo":"Port Harcourt PHED","band":"A","koboPerKWh":20950,"fixedChargeKobo":null,"sourceUrl":"https://www.priceradar.ng/electricity-tariffs","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","publisher":"PriceRadar","note":"Reference tariff; verify against your bill."}
];
export const fuelSources: readonly FuelSource[] = [
  {"id":"dailyfuels-pms-ng-2026-12-18","fuel":"petrol","priceKoboPerLitre":109400,"sourceUrl":"https://dailyfuels.com/nigeria/","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","region":"Nigeria","publisher":"DailyFuels","notes":"National retail reference, not a city or station quote. User should replace with their pump price."},
  {"id":"dailyfuels-ago-ng-2026-12-18","fuel":"diesel","priceKoboPerLitre":146800,"sourceUrl":"https://dailyfuels.com/nigeria/","sourceDate":"2026-12-18","verifiedOn":"2026-12-18","region":"Nigeria","publisher":"DailyFuels","notes":"National retail reference, not a city or station quote. User should replace with their pump price."}
];
export const disCos = tariffs.map(row => row.disCo).filter((name, index, all) => all.indexOf(name) === index);
export const solarYields: Record<string, number> = { Lagos: 3.8, Abuja: 4.2, Kano: 4.7, "Port Harcourt": 4.0, Enugu: 4.0 };
export function isStale(sourceDate: string): boolean {
  return Math.floor((Date.parse(TODAY) - Date.parse(sourceDate)) / 86_400_000) > 30;
}
