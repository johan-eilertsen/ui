# Assembly UI glossary

- **Catalog** — the public collection of live, inspectable component specimens. Upstream shadcn links are not catalog entries.
- **Specimen** — an interactive example with guidance, usage and source for the items it uses.
- **Registry item** — the named, installable source and dependency description for one contribution.
- **Release snapshot** — the frozen set of registry items at a versioned address. The latest catalog can change without changing an earlier snapshot.
- **List controls** — a filter and a sort order presented together. They do not own or transform the collection.
- **Table controls** — a searchable choice filter and a column sort button. The consuming table owns row selection by filter, sort order and header semantics.
- **Selection** — a generic table for an application-owned set of rows. It sorts the supplied set and reveals it in batches of 40. It does not select, fetch or filter rows.
- **Selection filters** — one combobox for search and editable choices, an adjacent actions menu and a second row for status and reset. The caller owns the query, active filters and matching rows.
- **Selection comparison** — a side-by-side view of an application-owned selection. Each selected row is a column; each property is a table row. Its order is independent of the result list.
- **Combobox** — a searchable choice field. The selected value can be an object or a scalar, independent of the text used to find it.
- **FilterCombobox** — a searchable field with active filters shown as editable chips. Editing replaces one filter with a choice in the same category; the application owns search and filter state.
- **CSP provider** — a wrapper that prevents Base UI from injecting style elements. The consuming application still owns its Content Security Policy.
- **Theme** — local semantic token values applied to the same primitives. The catalog starts in Portefølje and also offers Nordøy, Hysvær and the separate dark Ink theme. The interface standard distributes a default theme for consumers. The catalog also has its own local presentation values.
- **Alert** — a status or error surface. The caller decides whether a change should be announced.
- **Alert dialog** — a modal confirmation that moves focus to the safe choice by default.
- **Card inset** — a distinct surface inside card content, with a sharp corner or a radius following the card.
- **Sheet** — a modal panel anchored to the top edge that scrolls on short screens.
- **Skeleton** — a visual loading placeholder; any announcement belongs to the surrounding UI.
- **Popover** — a non-modal information surface anchored to its trigger.
- **Slider** — a bounded number field with one thumb per value and support for keyboard, pointer and touch input.
- **Tabs** — a named group of choices and their associated panels. Selection and focus are separate by default.

## From parts to pages

- **Foundation** supplies shared values and rules. A theme maps text and surface roles to colors and fonts.
- **Component** is a building block. A primitive such as Select handles one interaction.
- **Molecule** combines components into a single control, such as a filter with view actions.
- **Pattern** describes how a task unfolds, including focus and recovery. Note review returns the reader to the same results.
- **Template** lays out reusable controls and patterns, such as print options and a date range.
- **Page** applies a template to a concrete task and its data, such as preparing a ticket for 50 posters.

Catalog levels describe use. A single example can use several installable items.

## Compositions

- **TableFilter** is the public name for SelectionFilters when used with a collection. Both names reference the same implementation.
- **DataTable** combines TableFilter and Selection. The caller owns the query, choices, filter predicate and stable row IDs.
- **ControlGroup** keeps related controls of the same height on one axis.
- **FormField** connects a label, control and description. An error takes the place of the hint.
- **MapList** and **Gallery** display one selection in complementary views.
- **Resource key** identifies one response scope. Refreshes retain data within that scope. Changing scope discards it.
