# Assembly UI glossary

- **Catalog** — the public collection of live, inspectable component specimens. Upstream shadcn links are not catalog entries.
- **Specimen** — an interactive example for one installable entry, with usage and source.
- **Registry item** — the named, installable source and dependency description for one contribution.
- **Release snapshot** — the frozen set of registry items at a versioned address. The latest catalog can change without changing an earlier snapshot.
- **List controls** — a filter and a sort order presented together. They do not own or transform the collection.
- **Table controls** — a searchable choice filter and a column sort button. The consuming table owns row selection by filter, sort order and header semantics.
- **Combobox** — a searchable choice field. The selected value can be an object or a scalar, independent of the text used to find it.
- **FilterCombobox** — a searchable field with active filters shown as editable chips. Editing replaces one filter with a choice in the same category; the application owns search and filter state.
- **CSP provider** — a wrapper that prevents Base UI from injecting style elements. The consuming application still owns its Content Security Policy.
- **Theme** — local semantic token values applied to the same primitives. The catalog starts in Portefølje and also offers Nordøy, Hysvær and the separate dark Ink theme. These themes are not installed with the components.
- **Alert** — a status or error surface. The caller decides whether a change should be announced.
- **Alert dialog** — a modal confirmation that moves focus to the safe choice by default.
- **Card inset** — a distinct surface inside card content, with a sharp corner or a radius following the card.
- **Sheet** — a modal panel anchored to the top edge that scrolls on short screens.
- **Skeleton** — a visual loading placeholder; any announcement belongs to the surrounding UI.
- **Popover** — a non-modal information surface anchored to its trigger.
- **Slider** — a bounded number field with one thumb per value and support for keyboard, pointer and touch input.
- **Tabs** — a named group of choices and their associated panels. Selection and focus are separate by default.
