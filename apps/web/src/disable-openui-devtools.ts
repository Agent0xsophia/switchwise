// Keep the product UI free of the optional OpenUI developer inspector.
// The library checks this shared symbol before importing its remote devtools.
const flags = globalThis as Record<symbol, boolean | undefined>;
flags[Symbol.for("openui.devtools.autoMount")] = true;
export {};
