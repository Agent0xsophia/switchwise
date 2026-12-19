import { createLibrary, defineComponent, useRenderNode, useTriggerAction } from "@openuidev/react-lang";
import { z } from "zod/v4";

const children = z.any().optional().describe("Nested OpenUI components.");

const Stack = defineComponent({
  name: "Stack",
  description: "A vertical group of plan content.",
  props: z.object({ gap: z.enum(["tight", "normal", "loose"]).optional(), children }),
  component: ({ props }) => {
    const render = useRenderNode();
    return <div className={`openui-stack gap-${props.gap ?? "normal"}`}>{render(props.children)}</div>;
  },
});
const Card = defineComponent({
  name: "Card",
  description: "A bordered section with an optional title.",
  props: z.object({ title: z.string().max(90).optional(), tone: z.enum(["default", "amber", "blue"]).optional(), children }),
  component: ({ props }) => {
    const render = useRenderNode();
    return <section className={`openui-card tone-${props.tone ?? "default"}`}>{props.title && <h3>{props.title}</h3>}{render(props.children)}</section>;
  },
});
const Text = defineComponent({
  name: "Text",
  description: "A concise piece of explanatory text.",
  props: z.object({ value: z.string().max(500), emphasis: z.enum(["normal", "muted", "strong"]).optional() }),
  component: ({ props }) => <p className={`openui-text ${props.emphasis ?? "normal"}`}>{props.value}</p>,
});
const Stat = defineComponent({
  name: "Stat",
  description: "A labeled metric, suitable for a plan summary.",
  props: z.object({ label: z.string().max(80), value: z.string().max(80), note: z.string().max(180).optional() }),
  component: ({ props }) => <div className="openui-stat"><span>{props.label}</span><b>{props.value}</b>{props.note && <small>{props.note}</small>}</div>,
});
const Alert = defineComponent({
  name: "Alert",
  description: "A short caution or helpful recommendation.",
  props: z.object({ title: z.string().max(100), message: z.string().max(350), level: z.enum(["info", "caution"]).optional() }),
  component: ({ props }) => <aside className={`openui-alert ${props.level ?? "info"}`}><b>{props.title}</b><p>{props.message}</p></aside>,
});
const Progress = defineComponent({
  name: "Progress",
  description: "A bounded percentage indicator.",
  props: z.object({ label: z.string().max(80), value: z.number().min(0).max(100), detail: z.string().max(120).optional() }),
  component: ({ props }) => <div className="openui-progress"><div><span>{props.label}</span><b>{Math.round(props.value)}%</b></div><i><em style={{ width: `${props.value}%` }} /></i>{props.detail && <small>{props.detail}</small>}</div>,
});
const Timeline = defineComponent({
  name: "Timeline",
  description: "An ordered list of short power-plan moments.",
  props: z.object({ title: z.string().max(80), items: z.array(z.object({ time: z.string().max(30), detail: z.string().max(160) })).max(8) }),
  component: ({ props }) => <section className="openui-timeline"><b>{props.title}</b><ol>{props.items.map((item, index) => <li key={`${item.time}-${index}`}><span>{item.time}</span>{item.detail}</li>)}</ol></section>,
});
const Button = defineComponent({
  name: "Button",
  description: "A follow-up control. Its action must be @ToAssistant only; never use links or external actions.",
  props: z.object({ label: z.string().max(80), action: z.any().optional().describe("Use only @ToAssistant(message).") }),
  component: ({ props }) => {
    const trigger = useTriggerAction();
    return <button className="openui-button" onClick={() => trigger(props.label, undefined, props.action)}>{props.label}</button>;
  },
});
const Table = defineComponent({
  name: "Table",
  description: "A compact comparison table with no more than four columns.",
  props: z.object({ title: z.string().max(80).optional(), headers: z.array(z.string().max(50)).min(1).max(4), rows: z.array(z.array(z.string().max(100)).max(4)).max(6) }),
  component: ({ props }) => <section className="openui-table">{props.title && <b>{props.title}</b>}<table><thead><tr>{props.headers.map((header, i) => <th key={i}>{header}</th>)}</tr></thead><tbody>{props.rows.map((row, i) => <tr key={i}>{props.headers.map((_, j) => <td key={j}>{row[j] ?? "—"}</td>)}</tr>)}</tbody></table></section>,
});

export const planLibrary = createLibrary({
  components: [Stack, Card, Text, Stat, Alert, Progress, Timeline, Button, Table],
  root: "Stack",
});
