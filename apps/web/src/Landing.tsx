import { useMemo } from "react";
import { calculatePlan } from "@switchwise/engine";
import { scenarios } from "./data";
import { clone, modelledComparison, money } from "./plans";
import { Reveal } from "./Motion";
import { tariffs, fuelSources, TODAY } from "./reference";
import type { LearnSlug } from "./Learn";

export const blogPosts: { slug: LearnSlug; title: string; text: string; image: string; alt: string }[] = [
  { slug: "generator-vs-grid", title: "Why your generator costs more than your grid bill", text: "Fuel, litres per kWh, and what six hours a night adds up to.", image: "/photos/photo-shop-night.jpg", alt: "A small shop lit at night" },
  { slug: "band-a-to-band-e", title: "Band A to Band E, in plain words", text: "What your band means for your bill, and why it changes the answer.", image: "/photos/photo-band-meter.jpg", alt: "A hand holding a prepaid meter card at a meter" },
  { slug: "inverter-or-generator", title: "Inverter or generator? How to decide", text: "Battery hours, solar yield in Lagos, Abuja and Kano, and payback.", image: "/photos/photo-solar-roof.jpg", alt: "A house with solar panels on the roof" },
];

export function PhotoNote() {
  return <span className="ph">Placeholder photo, to be replaced</span>;
}

export function PriceStrip() {
  const diesel = fuelSources.find(row => row.fuel === "diesel");
  const petrol = fuelSources.find(row => row.fuel === "petrol");
  const a = tariffs.find(row => row.band === "A");
  const b = tariffs.find(row => row.band === "B");
  const sourceDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${TODAY}T00:00:00Z`));
  return <div className="prices"><div className="wrap">
    <span className="lead"><i aria-hidden="true" />Reference prices</span>
    {diesel && <div className="item"><b className="num">{money(diesel.priceKoboPerLitre)}</b><span>Diesel, per litre</span></div>}
    {petrol && <div className="item"><b className="num">{money(petrol.priceKoboPerLitre)}</b><span>Petrol, per litre</span></div>}
    {a && <div className="item"><b className="num">{money(a.koboPerKWh)}</b><span>Band A, per kWh</span></div>}
    {b && <div className="item"><b className="num">{money(b.koboPerKWh)}</b><span>Band B, per kWh</span></div>}
    <span className="note">Dated {sourceDate}. National reference, not your station price.</span>
  </div></div>;
}

export function Footer() {
  const a = tariffs.find(row => row.band === "A");
  const diesel = fuelSources.find(row => row.fuel === "diesel");
  const sourceDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${TODAY}T00:00:00Z`));
  void a; void diesel;
  return <footer><div className="wrap footer-cols"><div><a className="logo" href="/">switch<b>wise</b><sup>NG</sup></a><p>Calculated on your device with reference prices dated {sourceDate}. Not a quote. Check against your bill and your pump.</p></div><div><p className="built">Built with OpenUI and Monid.</p><a href="/learn/questions">Data & pricing questions</a><a href="/learn/partners">Partners & credits</a></div></div></footer>;
}

const HomeIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
const ShopIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M4 9h16l-1-5H5zM5 9v11h14V9M9 20v-6h6v6" /></svg>;
const ClinicIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" /><path d="M12 8v8M8 12h8" /></svg>;

export function Landing({ onStart, onSample, onLearn }: { onStart: () => void; onSample: () => void; onLearn: (slug: LearnSlug | null) => void }) {
  const sample = useMemo(() => {
    try { return { input: clone(scenarios.amaka.input), plan: calculatePlan(scenarios.amaka.input), error: "" }; }
    catch (error) { return { input: scenarios.amaka.input, plan: null, error: error instanceof Error ? error.message : "The reference sample is unavailable." }; }
  }, []);
  const { plan, input } = sample;
  const grid = plan?.grid?.totalMonthKobo ?? 355600;
  const generator = plan?.generator?.spendMonthKobo ?? 1918900;
  const total = grid + generator;
  const gridPct = total ? grid / total * 100 : 13;
  const genPct = total ? generator / total * 100 : 71;
  const rows = plan ? modelledComparison(sample.input, plan) : [];
  const cheapest = rows.filter(row => row.total !== null && row.total < total).sort((a, b) => a.total! - b.total!)[0];
  const cheapestSaving = cheapest ? total - cheapest.total! : 0;
  const fixText = cheapest ? `${cheapest.name}: about ${money(cheapestSaving)} less a month.` : "Your setup is already the cheapest modelled option.";
  const go = (slug: LearnSlug | null) => (event: React.MouseEvent) => { event.preventDefault(); onLearn(slug); };
  return <div id="landing">
    <section className="hero wrap" id="top" aria-labelledby="hero-title">
      <Reveal className="hero-copy">
        <span className="deco d1" aria-hidden="true" /><span className="deco d2" aria-hidden="true" /><span className="deco d3" aria-hidden="true" />
        <span className="deco plus p1" aria-hidden="true">+</span><span className="deco plus p2" aria-hidden="true">+</span>
        <p className="kicker">For Nigerian homes and small businesses</p>
        <h1 id="hero-title">Know what your power really costs. <span className="accent">Before the next blackout.</span></h1>
        <p className="sub">Grid, generator and inverter, added up into one monthly number, with the cheapest way to keep the lights on.</p>
        <div className="actions"><button className="btn primary" onClick={onStart}>Plan my power month <span aria-hidden="true">→</span></button><button className="btn ghost" onClick={onSample}>See a sample plan</button></div>
        <p className="tiny">No account. Three short questions. Works on your phone.</p>
      </Reveal>
      <Reveal className="hero-panel">
        <span className="hp-tag">Sample · Amaka's Lagos home</span>
        <p className="hp-total num">{money(total)}<small> a month</small></p>
        <p className="hp-sub">Grid {money(grid)} · Generator {money(generator)}</p>
        <div className="hp-bar" aria-hidden="true"><i className="g" style={{ width: `${gridPct}%` }} /><i className="o" style={{ width: `${genPct}%` }} /></div>
        <p className="hp-fix"><b>Cheapest first</b>{fixText}</p>
      </Reveal>
    </section>

    <PriceStrip />

    <section className="sec"><div className="wrap">
      <div className="facts">
        <div className="fact"><div className="b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" /></svg></div><div><h3>One monthly number</h3><p>Your DisCo bill and your generator fuel, together, with a range.</p></div></div>
        <div className="fact"><div className="b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4" /><path d="M12 17.5v.5" /></svg></div><div><h3>Three questions</h3><p>Where power arrives, your backup, what runs when it drops.</p></div></div>
        <div className="fact"><div className="b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg></div><div><h3>On your device</h3><p>Calculated on your phone. Saved plans stay with you.</p></div></div>
      </div>
    </div></section>

    <section className="sec paper" id="how"><div className="wrap">
      <p className="kicker">How it works</p>
      <h2>Simple in. A clear plan out.</h2>
      <p className="lead">Tell us how power reaches your home or shop. Switchwise does the maths in front of you.</p>
      <div className="steps">
        <div className="step"><span className="n">01</span><h3>Your supply</h3><p>State, electric company, band and how many hours the light goes each day.</p></div>
        <div className="step"><span className="n">02</span><h3>Your backup</h3><p>Generator size, petrol or diesel, and the price you pay at the pump.</p></div>
        <div className="step"><span className="n">03</span><h3>Your loads</h3><p>Tap what you run: fridge, fans, TV, pumps. Add your own if it is missing.</p></div>
      </div>
    </div></section>

    <section className="sec" id="preview"><div className="wrap preview">
      <div className="device" aria-hidden="true"><div className="scr">
        <div className="bar" />
        <div className="k">Amaka's power month</div>
        <div className="t">{money(total)}<small> /month</small></div>
        <div className="split"><i style={{ width: `${gridPct}%`, background: "var(--green)" }} /><i style={{ width: `${genPct}%`, background: "var(--amber)" }} /></div>
        <div className="legend"><span><i style={{ background: "var(--green)" }} />Grid {money(grid)}</span><span><i style={{ background: "var(--amber)" }} />Generator {money(generator)}</span></div>
        <div className="strip">{(plan?.schedule ?? Array.from({ length: 24 }, (_, h) => ({ hour: h, grid: h < 18 }))).map(slot => <i key={slot.hour} className={slot.grid ? "" : "o"} />)}</div>
        <div className="fix"><b>Cheapest fix first</b><span>{fixText}</span></div>
      </div></div>
      <div>
        <p className="kicker">Your plan</p>
        <h2>Everything on one page.</h2>
        <p className="lead">Your monthly total, where the money goes, whether your generator fits, the options side by side, and a plain-language reading written by OpenUI from your own numbers.</p>
        <div className="who">
          <div><HomeIcon /><div><b>Families</b><span>Stop guessing what the generator really costs you.</span></div></div>
          <div><ShopIcon /><div><b>Shops</b><span>Protect the freezer and find the generator that fits.</span></div></div>
          <div><ClinicIcon /><div><b>Clinics</b><span>Know what it costs to keep the cold chain running.</span></div></div>
        </div>
        <p style={{ marginTop: 22 }}><button className="btn primary" onClick={onStart}>Plan my power month <span aria-hidden="true">→</span></button></p>
        {!plan && <p className="tiny" role="status">{sample.error} Sample household figures shown.</p>}
      </div>
    </div></section>

    <section className="sec paper sample"><div className="wrap preview">
      <div>
        <p className="kicker">Sample plan</p>
        <h2>This is what Amaka sees.</h2>
        <p className="lead" style={{ marginTop: 10 }}>A real calculation from the Switchwise engine for a sample Lagos home on Band B, with a petrol generator running six hours every evening. Every number shows where it came from.</p>
        <button className="btn ghost" onClick={onSample}>Try it with my details <span aria-hidden="true">→</span></button>
      </div>
      <div className="sample-card">
        <div className="sample-label"><b>Amaka, {input.household.state}</b><span className="tag">Sample household</span></div>
        <div className="sample-total num">{money(total)}<small> /month</small></div>
        <div className="row"><span>Grid, {input.household.disCo}, Band {input.household.band}</span><b>{money(grid)}</b></div>
        <div className="row"><span>Generator, petrol, {input.outageHoursPerDay} hrs a day</span><b>{money(generator)}</b></div>
        {cheapest && <div className="row rec"><span>{cheapest.name}</span><b>{money(cheapest.total!)}</b></div>}
        <div className="row"><span>Generator fit</span><b>{plan?.generator ? `${plan.generator.sizing.currentKVA} kVA, ${plan.generator.sizing.verdict === "about_right" ? "OK" : plan.generator.sizing.verdict === "too_small" ? "may be too small" : "extra headroom"}` : "3.5 kVA, OK"}</b></div>
      </div>
    </div></section>

    <section className="sec" id="blog"><div className="wrap">
      <p className="kicker">Blog</p>
      <h2>Power cost notes for Nigeria.</h2>
      <p className="lead">Short, honest posts about tariffs, fuel and backup power. Written by us, sourced, no hype.</p>
      <div className="blog">
        {blogPosts.map(post => <a className="post" key={post.slug} href={`/learn/${post.slug}`} onClick={go(post.slug)}>
          <div className="art"><img src={post.image} alt={post.alt} loading="lazy" width={1024} height={576} /></div>
          <div className="bd"><span className="meta">Guide</span><h2>{post.title}</h2><p>{post.text}</p><span className="more">Read more <span aria-hidden="true">→</span></span></div>
        </a>)}
      </div>
      <p className="blog-more"><a className="text-link" href="/learn" onClick={go(null)}>See all guides <span aria-hidden="true">→</span></a></p>
    </div></section>

    <section className="close"><div className="wrap">
      <div><h2>Plan your power month.</h2><p>Three short questions. One honest monthly number. The cheapest fix first.</p></div>
      <button className="btn" onClick={onStart}>Start with my house <span aria-hidden="true">→</span></button>
    </div></section>
    <Footer />
  </div>;
}
