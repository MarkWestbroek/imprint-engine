import { z } from "zod";
import type { WidgetTypeDef } from "@imprint/content-core";
import { Widget, type WidgetContext } from "@imprint/runtime-admin";
import { standardWidgets, standardWidgetsWithoutExample } from "@imprint/widgets-standard/schemas";
import { standardViewers } from "@imprint/widgets-standard/viewers";
import type { WidgetCatalogConfig } from "./registry";

type Field = { name: string; type: string; required: boolean };
type JsonSchema = { type?: string; enum?: unknown[]; items?: JsonSchema; properties?: Record<string, JsonSchema>; required?: string[] };

/** A field's type as an editor would say it: "text", "one of: a, b", "list". */
function fieldType(schema: JsonSchema): string {
  if (schema.enum) return schema.enum.join(" | ");
  if (schema.type === "array") return schema.items?.type === "object" || schema.items?.properties ? "list of items" : "list";
  if (schema.type === "object") return "group";
  if (schema.type === "integer") return "number";
  return schema.type ?? "value";
}

/** The config fields of a widget, read from its schema (what an editor fills in). */
function fieldsOf(def: WidgetTypeDef): Field[] {
  try {
    const schema = z.toJSONSchema(def.configSchema, { io: "input", unrepresentable: "any" }) as JsonSchema;
    const required = new Set(schema.required ?? []);
    return Object.entries(schema.properties ?? {}).map(([name, field]) => ({ name, type: fieldType(field), required: required.has(name) }));
  } catch {
    return [];
  }
}

/**
 * Viewer of the `widgets` widget (/widgets): the standard widget library,
 * read from `standardWidgets` at build time, so a new widget shows up by
 * itself. Per widget its label, name, version and one-line manual, its config
 * fields from the schema, and its `example` drawn by the real viewer in this
 * site's theme. A widget without an example says why
 * (`standardWidgetsWithoutExample`).
 */
export function WidgetCatalogWidget({ config, ctx }: { config: WidgetCatalogConfig; ctx: WidgetContext }) {
  const hidden = new Set(config.exclude);
  const defs = (Object.values(standardWidgets) as WidgetTypeDef[]).filter((def) => !hidden.has(def.name));
  return (
    <section className="widgetcat">
      {config.title && <h2 className="eyebrow">{config.title}</h2>}
      {config.intro && <p className="plugcat-intro">{config.intro}</p>}
      <nav className="widgetcat-index" aria-label={config.title ?? "Widgets"}>
        {defs.map((def) => (
          <a href={`#w-${def.name}`} key={def.name}>
            {def.name}
          </a>
        ))}
      </nav>
      {defs.map((def) => {
        const fields = fieldsOf(def);
        const label = (def as { label?: string }).label ?? def.name;
        return (
          <article className="widgetcat-item" id={`w-${def.name}`} key={def.name}>
            <header>
              <p className="plugcat-name">{def.name}</p>
              <h3>{label}</h3>
              {def.version && <span className="widgetcat-version">v{def.version}</span>}
            </header>
            {def.help && <p className="widgetcat-help" lang="en">{def.help}</p>}
            {def.example !== undefined ? (
              <div className="widgetcat-preview" lang="en">
                <Widget widget={{ type: def.name, config: def.configSchema.parse(def.example) }} viewers={standardViewers} ctx={ctx} />
              </div>
            ) : (
              <p className="widgetcat-none" lang="en">
                <strong>{config.noExampleLabel}</strong> {standardWidgetsWithoutExample[def.name]}
              </p>
            )}
            {fields.length > 0 && (
              <details className="widgetcat-fields">
                <summary>
                  {config.fieldsLabel} ({fields.length})
                </summary>
                <ul>
                  {fields.map((field) => (
                    <li key={field.name}>
                      <code>{field.name}</code>
                      <span>{field.type}</span>
                      {field.required && <em>{config.requiredLabel}</em>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        );
      })}
    </section>
  );
}
