/** Days per month used for all monthly figures (spec section 7.2). */
export const DAYS_PER_MONTH = 30.4;
/** Assumed start surge multiple for motors and compressors (spec 7.3). */
export const SURGE_FACTOR = 2.5;
/** Assumed inverter oversize (spec 7.3). */
export const INVERTER_MARGIN = 1.25;
/** Battery outage durations sized for, in hours. */
export const BATTERY_HOURS = [2, 4, 8] as const;
