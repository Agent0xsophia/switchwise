import { useRef, useState, type FormEvent } from "react";
import type { Appliance, PlanInputRaw, PlanResult } from "@switchwise/engine";
import { applianceLibrary, scenarios, type ScenarioKey, type ApplianceGroup } from "./data";
import { fuelSources, tariffs, disCos } from "./reference";
import { clone, money, type FieldErrors } from "./plans";
import { NumericField, SourceChip } from "./ui";
import { SolarPanel } from "./SolarBattery";
import type { SavedPlan } from "./PlanView";


function fieldError(errors: FieldErrors, key: string, show: boolean) {
  return show && errors[key] ? <small className="field-error" role="alert" id={`error-${key.replaceAll(".", "-")}`}>{errors[key]}</small> : null;
}

export function Onboarding({ input, setInput, errors, plan, onScenario, onGenerate, onHome, saved, onSave, onLoad, onDelete }: {
  input: PlanInputRaw; setInput: (changes: Partial<PlanInputRaw>) => void; errors: FieldErrors; plan: PlanResult | null;
  onScenario: (key: ScenarioKey) => void; onGenerate: () => void; onHome: () => void;
  saved: SavedPlan[]; onSave: () => void; onLoad: (value: PlanInputRaw) => void; onDelete: (id: string) => void;
}) {
  const [attempted, setAttempted] = useState(false);
  const [touched, setTouched] = useState<number[]>([]);
  const [customTariff, setCustomTariff] = useState(input.household.tariffSourceId?.startsWith("Your input") ?? false);
  const [search, setSearch] = useState("");
  const [custom, setCustom] = useState({ name: "", watts: "100", hours: "4", quantity: "1", priority: "2", flexible: false, inductive: false });
  const [customErrors, setCustomErrors] = useState<FieldErrors>({});
  const customForm = useRef<HTMLFormElement>(null);
  const customSequence = useRef(1 + Math.max(0, ...input.appliances.filter(a => a.id.startsWith("custom-")).map(a => Number(a.id.split("-").pop()) || 0)));
  const household = input.household;
  const generator = input.generator;
  const show = (number: number) => attempted || touched.includes(number);
  const patchHousehold = (changes: Partial<PlanInputRaw["household"]>) => setInput({ household: { ...household, ...changes } });
  const patchGenerator = (changes: Partial<NonNullable<PlanInputRaw["generator"]>>) => { if (generator) setInput({ generator: { ...generator, ...changes } }); };
  const availableRows = tariffs.filter(row => row.disCo === household.disCo);
  const selectedRow = tariffs.find(row => row.id === household.tariffSourceId && row.koboPerKWh === household.tariffKoboPerKWh);
  const fuelSource = fuelSources.find(row => row.id === generator?.fuelSourceId);
  const chooseTariff = (id: string) => { const row = tariffs.find(item => item.id === id); if (!row) return; setCustomTariff(false); patchHousehold({ band: row.band, tariffKoboPerKWh: row.koboPerKWh, tariffSourceId: row.id }); };
  const preset = (key: ScenarioKey) => { onScenario(key); setCustomTariff(scenarios[key].input.household.tariffSourceId?.startsWith("Your input") ?? false); };
  const chooseFuel = (fuel: "petrol" | "diesel") => {
    const source = fuelSources.find(item => item.fuel === fuel)!;
    patchGenerator({ fuel, fuelPriceKoboPerLitre: source.priceKoboPerLitre, fuelPriceLowKoboPerLitre: Math.round(source.priceKoboPerLitre * 0.95), fuelPriceHighKoboPerLitre: Math.round(source.priceKoboPerLitre * 1.05), fuelSourceId: source.id });
  };
  const addGenerator = () => {
    const source = fuelSources[0]!;
    setInput({ generator: { kva: 3.5, fuel: "petrol", fuelPriceKoboPerLitre: source.priceKoboPerLitre, fuelPriceLowKoboPerLitre: Math.round(source.priceKoboPerLitre * 0.95), fuelPriceHighKoboPerLitre: Math.round(source.priceKoboPerLitre * 1.05), fuelSourceId: source.id, litresPerKWh: 0.55, litresPerKWhLow: 0.48, litresPerKWhHigh: 0.65, assumed: true, powerFactor: 0.8, sizingMargin: 1.25 } });
  };
  const changeQuantity = (id: string, amount: number) => setInput({ appliances: input.appliances.map(a => a.id === id ? { ...a, quantity: Math.max(1, Math.min(200, a.quantity + amount)) } : a) });
  const addAppliance = (item: Appliance) => { if (!input.appliances.some(a => a.id === item.id) && input.appliances.length < 60) setInput({ appliances: [...input.appliances, clone(item)] }); };
  const stepErrors = (number: number) => Object.keys(errors).filter(key => number === 0 ? key.startsWith("household") || ["outage", "start"].includes(key) : number === 1 ? key.startsWith("generator") || key.startsWith("solar") || key.startsWith("battery") : key.startsWith("appliances"));
  const build = () => {
    setAttempted(true);
    const invalid = [0, 1, 2].find(index => stepErrors(index).length > 0);
    if (invalid !== undefined) {
      window.requestAnimationFrame(() => (document.querySelector(".form [aria-invalid=\"true\"]") as HTMLElement | null)?.focus());
      return;
    }
    onGenerate();
  };
  const submitCustom = (event: FormEvent) => {
    event.preventDefault();
    const watts = Number(custom.watts); const hours = Number(custom.hours); const quantity = Number(custom.quantity);
    const nextErrors: FieldErrors = {};
    if (!custom.name.trim() || custom.name.length > 60) nextErrors.name = "Enter a name of up to 60 characters.";
    if (!Number.isFinite(watts) || watts < 1 || watts > 20000) nextErrors.watts = "Enter running watts from 1 to 20,000.";
    if (!Number.isFinite(hours) || hours < 0.05 || hours > 24) nextErrors.hours = "Daily use must be between 0.05 and 24 hours.";
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 200) nextErrors.quantity = "Quantity must be a whole number from 1 to 200.";
    if (input.appliances.length >= 60) nextErrors.limit = "You can add up to 60 load types. Remove one first.";
    const item: Appliance = { id: `custom-${customSequence.current}`, name: custom.name.trim(), watts, hoursPerDay: hours, quantity, priority: (Number(custom.priority) || 2) as 1 | 2 | 3, flexible: custom.flexible, inductive: custom.inductive };
    if (Object.keys(nextErrors).length) { setCustomErrors(nextErrors); return; }
    setInput({ appliances: [...input.appliances, item] }); customSequence.current += 1;
    setCustom({ name: "", watts: "100", hours: "4", quantity: "1", priority: "2", flexible: false, inductive: false }); setCustomErrors({});
  };
  const groups: ApplianceGroup[] = ["Household", "Shop", "Clinic"];
  const totalErrorCount = [0, 1, 2].reduce((sum, index) => sum + stepErrors(index).length, 0);
  return <div className="calc" id="top">
    <div className="calc-head">
      <h1>Plan your power month</h1>
      <p>Fill what you know. Start from a sample if you like, and change anything later.</p>
      <ScenarioPicks onScenario={preset} />
      <div className="live" aria-live="polite"><b className="num">{plan ? money((plan.grid?.totalMonthKobo ?? 0) + (plan.generator?.spendMonthKobo ?? 0)) : "Needs a little more"}</b><span>{plan ? "/month so far. It updates as you answer." : "Finish the highlighted answers to see a monthly total."}</span></div>
    </div>
    <div className="form">
      <section className="fgroup" aria-labelledby="group-supply"><h2 id="group-supply"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>Where does power arrive?</h2><p className="hint">State, electric company, band and hours without power. Pick a sample above to start.</p>
            <div className="fields"><div className="f"><label htmlFor="household-name">Your name<input id="household-name" maxLength={60} value={household.name ?? ""} aria-invalid={show(0) && !!errors["household.name"]} aria-describedby={show(0) && errors["household.name"] ? "error-household-name" : undefined} onChange={event => patchHousehold({ name: event.target.value })} /></label>{fieldError(errors, "household.name", show(0))}</div>
              <div className="f"><label htmlFor="household-state">State<input id="household-state" maxLength={40} value={household.state} aria-invalid={show(0) && !!errors["household.state"]} onChange={event => patchHousehold({ state: event.target.value })} /></label>{fieldError(errors, "household.state", show(0))}</div>
              <div className="f"><label htmlFor="household-city">City<input id="household-city" maxLength={40} value={household.city} aria-invalid={show(0) && !!errors["household.city"]} onChange={event => patchHousehold({ city: event.target.value })} /></label>{fieldError(errors, "household.city", show(0))}</div>
              <div className="f"><label htmlFor="disco">Electric company<select id="disco" value={household.disCo} onChange={event => { const disCo = event.target.value; const first = tariffs.find(row => row.disCo === disCo)!; patchHousehold({ disCo, band: first.band, tariffKoboPerKWh: first.koboPerKWh, tariffSourceId: first.id }); setCustomTariff(false); }}>{disCos.map(disCo => <option key={disCo} value={disCo}>{disCo}</option>)}</select></label></div>
              <div className="f wide"><label htmlFor="band">Band<select id="band" value={household.band} onChange={event => { const row = availableRows.find(item => item.band === event.target.value); if (row) chooseTariff(row.id); }}>{availableRows.map(row => <option value={row.band} key={row.id}>Band {row.band} · {money(row.koboPerKWh)}/kWh</option>)}{!availableRows.some(row => row.band === household.band) && <option value={household.band}>Band {household.band} · input only</option>}</select></label>{fieldError(errors, "household.band", show(0))}<SourceChip source={selectedRow} /></div>
              {!availableRows.some(row => row.band === household.band) && <p className="inline-note wide">No reference row for {household.disCo} Band {household.band}. This sample keeps your input tariff; verify your feeder and bill.</p>}
              <div className="wide"><button type="button" className="text-link" aria-expanded={customTariff} aria-controls="billed-tariff-entry" onClick={() => setCustomTariff(!customTariff)}>{customTariff ? "Use the selected reference row" : "Enter my billed tariff"}</button>{customTariff && <div id="billed-tariff-entry"><NumericField id="billed-tariff" label="Tariff (NGN/kWh) · Your input" value={(household.tariffKoboPerKWh ?? 0) / 100} onChange={value => patchHousehold({ tariffKoboPerKWh: Math.round(value * 100), tariffSourceId: "Your input" })} min={0.01} max={500000} step={0.01} unit="NGN/kWh" /><small className="annotation">Your input replaces the selected reference tariff.</small></div>}{fieldError(errors, "household.tariff", show(0))}</div>
              <div className="f"><label htmlFor="outage-hours">Hours without power each day<input id="outage-hours" type="number" inputMode="decimal" min={0} max={24} step={1} value={input.outageHoursPerDay} aria-invalid={show(0) && !!errors.outage} onChange={event => { if (event.target.value !== "") setInput({ outageHoursPerDay: +event.target.value }); }} /></label>{fieldError(errors, "outage", show(0))}</div>
              <div className="f"><label htmlFor="outage-start">Outage starts<select id="outage-start" value={input.outageStartHour} onChange={event => setInput({ outageStartHour: +event.target.value })}>{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{String(hour).padStart(2, "0")}:00</option>)}</select></label>{fieldError(errors, "start", show(0))}</div>
            </div><p className="annotation">Grid energy is reference tariff × scheduled grid hours. Fixed or service charges are not included in these reference rows.</p>
          </section>
      <section className="fgroup" aria-labelledby="group-backup"><h2 id="group-backup"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" /></svg>Your backup power</h2><p className="hint">A generator, a battery, or both. Fuel and pump price decide most of the cost.</p>
            <div className="field-row generator-switch"><label>Fuel type<select value={generator?.fuel ?? "petrol"} onChange={event => generator ? chooseFuel(event.target.value as "petrol" | "diesel") : addGenerator()}><option value="petrol">Petrol generator</option><option value="diesel">Diesel generator</option></select></label>{!generator ? <button type="button" className="btn ghost small" onClick={addGenerator}>Add my generator</button> : <button type="button" className="text-link" onClick={() => setInput({ generator: undefined })}>Remove generator · compare grid only</button>}</div>
            {!generator ? <div className="empty-state"><p>No generator selected. You can still calculate your grid load and compare a critical-load battery.</p></div> : <>
              <div className="field-row"><NumericField id="generator-kva" label="Generator size" value={generator.kva} min={0.1} max={2000} step={0.5} unit="kVA" onChange={value => patchGenerator({ kva: value })} /><NumericField id="pump-price" label="Your pump price" value={generator.fuelPriceKoboPerLitre / 100} min={0.01} max={500000} step={0.01} unit="NGN/L" onChange={value => patchGenerator({ fuelPriceKoboPerLitre: Math.round(value * 100), fuelPriceLowKoboPerLitre: Math.round(value * 0.95), fuelPriceHighKoboPerLitre: Math.round(value * 1.05), fuelSourceId: "Your pump price" })} /></div>
              <SourceChip source={fuelSource} /><p className="annotation">{fuelSource ? `National reference ${money(fuelSource.priceKoboPerLitre)}/L; ±5% range for sensitivity only. Replace with your pump price.` : "Your pump price, with a ±5% sensitivity range. Verify at your station."}</p>
              <div className="field-row"><NumericField id="fuel-consumption" label="Fuel use · assumption" value={generator.litresPerKWh} min={0.01} max={5} step={0.01} unit="L/kWh" onChange={value => patchGenerator({ litresPerKWh: value })} /><NumericField id="fuel-low" label="Low L/kWh" value={generator.litresPerKWhLow ?? generator.litresPerKWh} min={0.01} max={5} step={0.01} onChange={value => patchGenerator({ litresPerKWhLow: value })} /><NumericField id="fuel-high" label="High L/kWh" value={generator.litresPerKWhHigh ?? generator.litresPerKWh} min={0.01} max={5} step={0.01} onChange={value => patchGenerator({ litresPerKWhHigh: value })} /></div><p className="annotation">Unmeasured consumption assumption. Replace it after a measured run; pump prices do not establish fuel efficiency.</p>
              {Object.entries(errors).filter(([key]) => key.startsWith("generator")).map(([key, error]) => <p key={key} className="field-error" role="alert">{error}</p>)}
            </>}
            <div className="solar-stack"><SolarPanel input={input} setInput={setInput} plan={plan} errors={errors} /></div>
            </section>
      <section className="fgroup" aria-labelledby="group-loads"><h2 id="group-loads"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.5" /></svg>What runs when the light goes?</h2><p className="hint">Choose the loads that matter in an outage. We size your generator and battery from these answers.</p>
            <div className="load-list">{input.appliances.map(a => <div className="load" key={a.id}><div><b>{a.name}</b><small>{a.watts}W (assumption) · {a.hoursPerDay}h/day · priority {a.priority}{a.inductive ? " · motor/compressor" : ""}{a.flexible ? " · flexible" : ""}</small></div><div className="quantity"><button type="button" aria-label={`Remove one ${a.name}`} disabled={a.quantity <= 1} onClick={() => changeQuantity(a.id, -1)}>−</button><output aria-label={`${a.name} quantity ${a.quantity}`}>{a.quantity}</output><button type="button" aria-label={`Add one ${a.name}`} disabled={a.quantity >= 200} onClick={() => changeQuantity(a.id, 1)}>+</button><button type="button" className="remove" aria-label={`Remove ${a.name}`} disabled={input.appliances.length === 1} onClick={() => setInput({ appliances: input.appliances.filter(x => x.id !== a.id) })}>×</button></div></div>)}</div>{show(2) && errors.appliances && <p className="field-error" role="alert">{errors.appliances}</p>}
            <div className="library-heading"><h3>Add a reference appliance</h3><label className="library-search">Search loads<input type="search" placeholder="Fridge, pump, clinic…" value={search} onChange={event => setSearch(event.target.value)} /></label></div><p className="annotation">Running-watt defaults are assumptions, not nameplate or start-up watts. Motor and compressor loads need separate surge sizing.</p>
            {groups.map(group => <div className="appliance-group" key={group}><b>{group}</b><div className="add-row">{applianceLibrary.filter(a => a.group === group && a.name.toLowerCase().includes(search.toLowerCase())).map(a => <button type="button" key={a.id} disabled={input.appliances.some(item => item.id === a.id) || input.appliances.length >= 60} onClick={() => addAppliance(a)}>{input.appliances.some(item => item.id === a.id) ? "Added · " : "+ "}{a.name} · {a.watts}W</button>)}</div>{!applianceLibrary.some(a => a.group === group && a.name.toLowerCase().includes(search.toLowerCase())) && <small className="annotation">No matching presets in this group.</small>}</div>)}
            <form ref={customForm} className="custom-form" onSubmit={submitCustom} noValidate><h3>Add your own appliance</h3><div className="fields"><div className="f wide"><label htmlFor="custom-name">Appliance name<input id="custom-name" maxLength={60} value={custom.name} aria-invalid={!!customErrors.name} onChange={event => setCustom(prev => ({ ...prev, name: event.target.value }))} /></label>{customErrors.name && <small className="field-error" role="alert">{customErrors.name}</small>}</div><div className="f"><label htmlFor="custom-watts">Running watts<input id="custom-watts" type="number" min={1} max={20000} step={1} value={custom.watts} aria-invalid={!!customErrors.watts} onChange={event => setCustom(prev => ({ ...prev, watts: event.target.value }))} /></label>{customErrors.watts && <small className="field-error" role="alert">{customErrors.watts}</small>}</div><div className="f"><label htmlFor="custom-hours">Hours/day<input id="custom-hours" type="number" min={0.05} max={24} step={0.05} value={custom.hours} aria-invalid={!!customErrors.hours} onChange={event => setCustom(prev => ({ ...prev, hours: event.target.value }))} /></label>{customErrors.hours && <small className="field-error" role="alert">{customErrors.hours}</small>}</div><div className="f"><label htmlFor="custom-quantity">Quantity<input id="custom-quantity" type="number" min={1} max={200} step={1} value={custom.quantity} aria-invalid={!!customErrors.quantity} onChange={event => setCustom(prev => ({ ...prev, quantity: event.target.value }))} /></label>{customErrors.quantity && <small className="field-error" role="alert">{customErrors.quantity}</small>}</div><div className="f wide"><label htmlFor="custom-priority">Priority<select id="custom-priority" value={custom.priority} onChange={event => setCustom(prev => ({ ...prev, priority: event.target.value }))}><option value="1">1 · Critical</option><option value="2">2 · Important</option><option value="3">3 · Flexible</option></select></label></div></div><div className="check-row"><label><input type="checkbox" checked={custom.flexible} onChange={event => setCustom(prev => ({ ...prev, flexible: event.target.checked }))} /> Flexible load</label><label><input type="checkbox" checked={custom.inductive} onChange={event => setCustom(prev => ({ ...prev, inductive: event.target.checked }))} /> Motor / compressor</label><button type="button" className="text-link" onClick={() => customForm.current?.requestSubmit()}>Add custom appliance +</button></div>{customErrors.limit && <p className="field-error" role="alert">{customErrors.limit}</p>}</form>
            <section className="saved" aria-label="Saved plans"><b>Saved on this device</b>{saved.length === 0 ? <p className="annotation">No saved plans yet.</p> : saved.map(item => <div className="saved-item" key={item.id}><button onClick={() => { onLoad(item.input); setCustomTariff(item.input.household.tariffSourceId?.startsWith("Your input") ?? false); }}>Load {item.input.household.name || "Saved plan"}</button><span>{item.input.household.state} · {item.savedAt ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(item.savedAt)) : "Saved date unavailable"}</span><button className="remove" aria-label={`Delete saved plan ${item.input.household.name || "Saved plan"}`} onClick={() => onDelete(item.id)}>×</button></div>)}</section>
          </section>
      {attempted && totalErrorCount > 0 && <div className="plan-error" role="alert" id="calc-errors" style={{ margin: "0 30px" }}><b>Please check these answers before building your plan.</b><ul>{[0, 1, 2].flatMap(index => stepErrors(index).map(key => <li key={key}>{errors[key]}</li>))}</ul></div>}
      <div className="submit">
        <button type="button" className="btn primary" onClick={build}>See my plan <span aria-hidden="true">→</span></button>
        <p>Your plan updates whenever you change an answer.</p>
        <div className="calc-actions"><button type="button" className="text-link" onClick={onHome}>Back</button><span className="annotation">Calculated locally. No account. Reference prices are dated observations, not a live bill or pump quote.</span></div>
      </div>
    </div>
    <p className="calc-foot">Demo mode · reference inputs; verify against your bill and local pump price. Solar figures are planning estimates and need a site design.</p>
  </div>;
}

function ScenarioPicks({ onScenario }: { onScenario: (key: ScenarioKey) => void }) {
  return <div className="presets" aria-label="Fill the answers from a sample">{(Object.keys(scenarios) as ScenarioKey[]).map(key => <button type="button" key={key} onClick={() => onScenario(key)}>Like {scenarios[key].label} · {scenarios[key].note.split(" · ")[0]}</button>)}</div>;
}
