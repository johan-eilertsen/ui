# Assembly UI

An interactive component catalog for React. Try [the catalog](https://ui.johaneilertsen.no/) or inspect the [registry index for v0.18.0](https://ui.johaneilertsen.no/r/v0.18.0/registry.json).

## Interface standard

Install `@assembly/interface-standard` with your pinned registry. Import `portfolio.css` first and `table-filter.css` after it. The default theme lives in the CSS theme layer. Override semantic roles at the document root for another product, including portalled controls. Fonts are supplied by the application. Preserve the distributed license. Static pages can bundle the files at build time without loading third-party code at runtime.

Call `navbar({page, revision, mark, name, role, label, lang, home})` from `navbar.mjs` at build time. Embed the returned HTML and CSS once, outside any isolated frame. The home page omits the return link. The role disappears before the name as space narrows. Use a short label and test its longest translation.

Use one `TableFilter` (also exported as `SelectionFilters`) for a filterable table. Include all available criteria in the same field. Use the adjacent actions menu for partial clearing and view changes such as column visibility. Put result count and reset on the following line. For custom implementations, keep the five data slots defined in `table-filter.css`. Run `await checkInterface(page, { filters: 1 })` from `check-interface.mjs` for a page with one visible filter group. Set the actual expected count in each test. Exercise the options and menu at 320, 390 and 1260 CSS pixels. Check keyboard selection, combined search, clearing, results and the absence of another filter dialog. Repeat after dependency updates.

For an audited view, pass an explicit inventory. Each visible table, ARIA table, grid or mobile `data-collection-view` must match exactly one entry. Declare a read-only table with `filter: false`. Give a filterable view a unique filter selector. Unmarked tables and grids are still counted. Mark mobile card lists with `data-collection-view`. Check narrow and wide presentations separately. Use expected labels and computed values for each supported locale and theme. These assertions cover declared controls, not arbitrary translations or unmarked card layouts.

```js
await checkInterface(page, {
  filters: 1,
  language: 'nb',
  labels: { '#clear': 'Nullstill' },
  typography: { '#brand': { fontSize: '16px', fontWeight: '500' } },
  inventory: [
    { selector: '#papers', filter: '#paper-filter' },
    { selector: '#summary', filter: false }
  ]
})
```

## Choose a starting point

| Task | Registry item | Use and verify |
| --- | --- | --- |
| Search a collection | [data-table](https://ui.johaneilertsen.no/#data-table) | Compose one TableFilter with Selection. Supply stable row IDs, a predicate, a localized count and sortable column values. Keep comparison IDs in the parent across filtering and sorting. |
| Filter an existing view | selection-filters | TableFilter accepts the existing SelectionFilters props. Optional actions take an id, label, run function and disabled flag. Keep the count and reset below the field. |
| Keep related controls on a row | data-table | ControlGroup names the group and equalizes direct children. Keep primary actions short. Check keyboard access if the group scrolls. |
| Collect input | [fields](https://ui.johaneilertsen.no/#fields) and choice-fields | Spread the FormField render argument onto the actual input. DatePicker and DateRangePicker use native local dates in YYYY-MM-DD format. Supply the range error. Use Checkbox for inclusion, RadioGroup for a single choice and Switch for an immediate toggle. |
| Show progress or recover | [page-states](https://ui.johaneilertsen.no/#page-states) | Start with PageHeader. Reserve space with LoadingState, explain EmptyState and keep retry next to ErrorState. Use InlineFeedback for standing status, Toast for dismissible updates and DetailPanel for details with focus return. |
| Explore related views | [explorer](https://ui.johaneilertsen.no/#explorer) | MapList and Gallery share the same selected ID. Provide a keyboard path through the list, meaningful image descriptions and localized previous and next labels. |

The collection example has 200 synthetic rows. Try narrowing the result set after selecting a comparison row. The entry stays selected. A first Backspace in an empty field marks the last chip. A second, separate press removes it. Supply a localized markedLabel that explains the next press.

Use `useResource(key, load)` from page-states with a stable loader, for example a module function or a useCallback. Include identity and scope in the key. Forward the AbortSignal to fetch. During a refresh the previous response stays available for that key. Render the error alongside retained data and call refresh to retry. A key change clears the old view. Completion after cancellation is ignored.

For SwiftUI, run `node scripts/export-theme.mjs > AssemblyTheme.swift` in a checkout of the same release and check the generated file with `swiftc -typecheck AssemblyTheme.swift` on macOS. Colors are sRGB, durations are seconds and one rem uses a baseline of 16 points. Scale typography with Dynamic Type in the client and supply the fonts there. Regenerate from the pinned CSS on upgrades.

### Page layouts

Install `@assembly/pages` for AppShell, ActionBar, ExplorerPage, FormPage and the existing page states. Keep the main landmark and navigation with the application. Place a list, table or MapList inside ExplorerPage. ActionBar measures the available width and keeps the primary action visible when secondary actions move into the keyboard-accessible menu. Supply short translated labels and unique IDs. FormPage sends FormData to the caller, disables submission while pending and focuses a new error. Keep submission, persistence and cancellation in the consumer.

```tsx
<AppShell navigation={navigation}>
  <ExplorerPage title="Prints" actions={
    <ActionBar label="Print actions" more="More actions" primary={edit} actions={[preview, reset]} />
  }>
    {collection}
  </ExplorerPage>
</AppShell>
```

## Install

Use a React and TypeScript project initialized for shadcn **Base UI** (`base-nova`), Tabler icons and Tailwind 4. Keep the project's `cn` helper and semantic shadcn theme tokens. Set `save-exact=true` in the project's `.npmrc` before installing. Run the commands for the items you need:

```sh
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/pages.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/combobox.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/filter-combobox.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/select.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/list-controls.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/table-controls.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/button.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/input.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/dialog.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/csp-provider.json
```

`combobox` exports the Base UI root as `Combobox` and the styled parts below. Control the choice with `value`/`onValueChange` (`null` means no single selection), and control the text separately with `inputValue`/`onInputValueChange`. The second argument to `onInputValueChange` carries Base UI's `reason`; use it to distinguish typing (`input-change`) from selection (`item-press`) or pressing `ComboboxClear` (`clear-press`). For objects, use `itemToStringLabel` for the visible label and `itemToStringValue` for form submission. Pass `isItemEqualToValue` if equal items may have different object references. Strings can be used directly.

```tsx
<Combobox items={materials} value={material} onValueChange={setMaterial}
  inputValue={query} onInputValueChange={(text) => setQuery(text)}
  itemToStringLabel={(item) => item.name} itemToStringValue={(item) => item.code}
  filter={(item, text) => item.name.toLowerCase().includes(text.toLowerCase())}
  autoHighlight>
  <ComboboxInputGroup>
    <ComboboxInput aria-label="Stock material" ref={inputRef} />
    <ComboboxClear aria-label="Clear material" />
    <ComboboxTrigger aria-label="Show materials" />
  </ComboboxInputGroup>
  <ComboboxContent container={fullscreenRef} positionerProps={{ sideOffset: 4 }}>
    <ComboboxEmpty>No matching materials.</ComboboxEmpty>
    <ComboboxList<Material>>
      {(item) => <ComboboxItem key={item.code} value={item} disabled={item.unavailable}>
        {item.name}<ComboboxItemIndicator />
      </ComboboxItem>}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
```

Omit `ComboboxClear` if you do not want a clear button. `ComboboxInput` accepts an `HTMLInputElement` ref. Provide localized accessible names for the input and icon-only actions. Pass `filter={null}` with an application-filtered `items` array (which may also be rendered as direct list children). Omit `container` for the default body portal, or pass the fullscreen element or its ref to keep the popup inside that element. `positionerProps` forwards Base UI placement options such as `anchor`, `side` and `collisionAvoidance`.

### FilterCombobox

`filter-combobox` includes the shared `Combobox`, `Tabs` and `Button` sources. You do not need to install them separately. Review the shadcn diff if your project already has any of these files. Import `FilterCombobox` and the optional `FilterComboboxItem` and `FilterComboboxProps` types from your shadcn UI alias.

```tsx
<FilterCombobox
  items={matchingChoices} value={filters} inputValue={query}
  open={open} editingId={editingId}
  onValueChange={setFilters} onInputValueChange={setQuery}
  onOpenChange={setOpen} onEditingIdChange={setEditingId}
  inputRef={inputRef}
  texts={{
    label: 'Workshop filters', placeholder: 'Search workshop choices',
    triggerLabel: 'Show workshop choices', emptyText: 'No matching choices.',
    editLabel: (item) => `Edit ${item.category}: ${item.label}`,
    removeLabel: (item) => `Remove ${item.category}: ${item.label}`,
  }}
/>
```

- **Choices and active filters:** `items` and `value` contain objects with a unique stable string `id`, a string `category` key and a localized `label`. Extra fields retain their types. Pass `items` already searched and sorted; the component preserves their order and hides active IDs other than the filter currently being edited. Different IDs can share a category. If your application allows only one filter per category, omit choices from already active categories unless editing that category.
- **Editing:** click the chip's label, or focus it and press Enter or Space, to clear the query, report the chip's ID and open the same list restricted to that chip's category. Selection replaces the edited filter in its existing position, or appends a filter when `editingId` is `null`. Choosing the same ID closes the list without reporting a value change. Escape or dismissal ends editing without changing the filters. The separate × button removes only its own ID. The text input keeps or regains focus after a chip action.
- **Control:** keep `value`, `inputValue`, `open` and `editingId` in the caller. Start or reset them to `[]`, `''`, `false` and `null`. Apply the proposed changes together; for example, the same edit action can update `inputValue`, `editingId` and `open`. When setting `editingId` yourself, pass an ID in `value`. A missing ID has no eligible edit choices. Selection and edit dismissal clear the edit query; other dismissals preserve the search text.
- **Labels and theme:** supply localized `texts` and, if using a visible label, pair its `htmlFor` with `id`. `texts.placeholder` is optional and displays only with no active filters. Long chip captions truncate visually, but the edit button's `title` and the choice list show the full label. Include that label in the localized action names. The chip strip scrolls horizontally while the input stays in view. In very narrow fields with active filters, open the list directly from the input or a chip rather than the chevron. The field uses semantic shadcn tokens and respects the optional `--control-height-default` as a minimum, not a fixed height. `inputRef` exposes the input; `container` can keep the popup in a themed subtree or fullscreen element.

#### Optional tabs inside the list

Pass `tabs` to FilterCombobox, SelectionFilters or the DataTable filter. Each tab has a unique nonempty string ID and label. Give an item a `tab` ID for browsing and a `category` for chip editing. Keep both independent. Omit tabs or pass an empty array to use the plain list.

```tsx
const tabs = [{ id: 'paper', label: 'Paper' }, { id: 'board', label: 'Board' }]
const items = [
  { id: 'linen', category: 'stock', tab: 'paper', label: 'Linen' },
  { id: 'grey', category: 'stock', tab: 'board', label: 'Grey board' },
]
<FilterCombobox {...field} items={items} tabs={tabs}
  texts={{ ...texts, tabsLabel: 'Stock groups', allLabel: 'All' }} />
```

All shows every eligible choice supplied by the caller, including choices with no matching tab. The strip scrolls horizontally. Switching tabs preserves typed text, selected chips and the result count. Editing a chip hides the tabs and shows replacements from the original category. Reopening starts at All. For SelectionFilters, supply the two labels in `texts.filter`.

With the popup open, press Tab to focus the active tab. Move with Left, Right, Home or End and activate with Enter or Space. Down or Shift+Tab returns to the field. Escape closes the popup. Tab again continues to the next control.

### Other controls

`select` preserves the type of each value, including numbers. Give numeric choices a separate `label` in `items` and use `SelectValue` to display it. `SelectTrigger` uses its usual chevrons unless you supply a decorative `icon` (`null` omits it). `SelectContent` accepts `listProps` for the inner list and `positionerProps` for placement and collision handling. Existing top-level placement props take precedence when both are supplied. Alignment to the trigger still defaults to `true`; set `alignItemWithTrigger={false}` to position the popup on the chosen side instead.

`list-controls` includes the same `select` source, so you do not need to install both. Its `filter` and `sort` props each take a label, literal-valued options, the current value, and a change handler. The component owns presentation; your application owns filtering, comparison, and list state. No catalog data or theme is installed.

`table-controls` exports two controlled components. `SearchFilter` takes distinct nonempty string `items`, a `value`, an `onValueChange` handler, and localized `label`, `emptyText`, `triggerLabel` and `clearLabel` strings. The empty value (`''`) means no filter. `SortButton` takes a `label`, `direction` (`false`, `'asc'`, or `'desc'`), and `onClick`. The active direction has a filled background, stronger text and a direction icon. Your table owns the sort cycle, row order, and `aria-sort` on the sorted column header. TanStack Table works with these controls but is not installed by the item.

### Selection

```sh
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/selection.json --dry-run
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/selection.json
```

`selection` installs `Selection`, `compare`, and the types `SelectionColumn`, `SelectionProps` and `SelectionSort` at `components/assembly/selection.tsx` under your shadcn components alias. It includes the existing `table-controls` and `button` sources and pins `@tanstack/react-table@9.3.8`. Use `--diff` on affected files before replacing existing controls. If your build uses the Assembly checker, update the namespace, reinstall the v0.18.0 `build-check`, keep the trusted `selection.json` payload alongside the other v0.18.0 payloads and list `selection` in the check command. The selection payload already covers both bundled controls.

```tsx
<Selection
  rows={proofs} rowKey={(proof) => proof.id}
  caption="Workshop proof runs" empty="No proof runs."
  columns={[
    { key: 'proof', label: 'Proof', cell: (proof) => proof.name },
    { key: 'printed', label: 'Printed', direction: 'desc',
      value: (proof) => proof.printedAt?.getTime() ?? null,
      cell: (proof) => proof.printedAt ? dateFormat.format(proof.printedAt) : 'Not printed' },
  ]}
  texts={{ showMore: 'Show more', rowCount: (shown, total) => `${shown} of ${total} proof runs` }}
/>
```

- Pass stable, unique row IDs and column keys, and replace the `rows` or `columns` array when its contents change. `caption` names the table and its scroll region; use a short, non-interactive caption. A column without `value` only displays its `cell`. With no columns, the component renders the empty content without a table.
- Omit `sort` (or pass `undefined`) for local sort state, which starts in input order. A sort button cycles from its column's `direction` (ascending by default) to the reverse, then back to input order. A changed accessor is used immediately; removing the active column or its accessor clears local sort. Equal values keep input order. `compare(a, b, ascending)` compares finite numbers as numbers and strings with Norwegian Bokmål numeric collation. If you mix types in a column, numbers come before strings in ascending order and after them in descending order. Null, non-finite numbers and whitespace-only strings always come last. Zero is a value. Pass epoch milliseconds for dates, not formatted date strings.
- To share sort state with a separate control, pass `sort={sort}` and `onSortChange={setSort}`, where `sort` is `SelectionSort | null`. Set an initial order with `{ key, direction }`, or use `null` for controlled input order. The column's `direction` still defines the first click when that column is not active. A header action proposes the next value; only changing the prop changes the controlled order. An unknown key or a column without `value` displays input order with no `aria-sort` and does not fire a change callback. Clear the parent state if an old sort should not resume when its column becomes sortable again. Do not switch between controlled and local mode. `onSortChange` also reports header actions in local mode.
- `Vis flere` shows another 40 rows and moves focus to the first added row. The expanded limit survives sorting and changes to the supplied rows, including filters; remount with a different React `key` if a new collection should start at 40. `texts` localizes the action and count; it does not change collation.
- The table preserves native headers and cells. At narrow widths it scrolls sideways within a named, keyboard-focusable region; sort buttons remain in their column headers and are reachable by touch or Tab. If your mobile layout hides the header, place a labeled sort control outside the table and connect it to the same controlled state. Keep the active order exposed by that control, retain focus on it when sorting, and label the values in your mobile cells. Use semantic theme values for colors and `className` for outer layout. Scope consumer styles with `data-slot="selection"`, `selection-scroll`, `selection-table` or `selection-footer`, and use `data-column` on headers and cells for column-specific rules. Do not clip or shrink sort labels to fit.
- Supply an already-loaded, reasonably sized set of rows. The limit reduces rendered cells; it is not server pagination or virtualization. Every sort processes the complete supplied set. Fetching, filtering, row selection, persistence and large-data paging belong to the caller.

- `button` exports `Button` and `buttonVariants`. Use `variant="outline"` or `variant="ghost"` as alternatives to the default. Give an icon-only button a localized accessible name, and use `aria-pressed` for toggles.
- `input` exports `Input` with native input props and an `HTMLInputElement` ref. Use `value` and `onChange` for controlled search. Leave a file input uncontrolled: pass `type="file"` and `accept=".txt"`, read `event.currentTarget.files`, and clear `ref.current.value` to `''` to let users pick the same file again. `accept` only guides the file picker; validate files before using them.
- `dialog` exports `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, and `DialogClose`. Use `open` and `onOpenChange` for controlled state. `DialogContent` provides a portal and backdrop; Base UI manages focus and Escape. Render a visible `DialogTitle` and a `DialogClose` with localized text or an accessible label. No close button or text is added automatically. Use `render={<Button variant="outline" />}` on `DialogClose` for a styled button if you installed `button`.
- `csp-provider` exports `CSPProvider`. Wrap the app using the components in `<CSPProvider>`. It always enables Base UI's `disableStyleElements`, including for portalled children. It does not generate a Content Security Policy or make arbitrary app code safe to run offline. Build and review your app's own resource policy: for one offline HTML file, hash the exact emitted script and stylesheet with SHA-256, disallow network connections, limit images to `data:` if needed, and verify the finished file without `unsafe-inline` or external resources.

### Selection filters and comparison

Install either composition on its own, or use them together with `Selection`:

```sh
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/selection-filters.json
npx shadcn@4.24.1 add https://ui.johaneilertsen.no/r/v0.18.0/selection-comparison.json
```

Import `SelectionFilters` / `SelectionFiltersProps` and `SelectionComparison` / `SelectionComparisonProps` / `SelectionComparisonProperty` from `assembly/selection-filters` and `assembly/selection-comparison` under your shadcn components alias. In a React Server Components app, supply the callbacks from a client component.

- **Filters** use a controlled query, selected items, change handlers, reset and localized texts. Provide a unique ID, category and label for each option. The combobox searches labels and supports free text alongside editable chips. A matching choice consumes its search term. A row query that matches no option remains active when adding a choice. Editing a chip shows choices in its category. Use `singlePerCategory` for replacement. Supply `count` as localized text and set `texts.more`, `texts.clearText` and `texts.clearChoices` for the action menu. The caller computes results.
- **Comparison:** Pass `rows` in the desired selection order, a unique stable `rowKey`, `rowLabel`, and `properties: readonly { key, label, cell(row) }[]` with unique property keys. `caption` names the table and its keyboard-scrollable region. `empty` is shown when there is no selected row or no property. Plain `null`, `undefined` or whitespace-only strings from `cell` display `unknown` (default `—`); `0` is not missing. The caller formats everything else, including any custom cell or column-header content. Use `className` for outer layout and let custom labels and controls fit their column. With two selections in a narrow container, each property heading sits above two equal-width values. The values stay associated with their property and selection headers. With more selections, the table can scroll within its region.
- **Keep selection separate from results:** Store selected IDs separately from query, active filters and result sort. Resolve those IDs against the full eligible collection, in selection order, not the visible result list. Use `caption` to report hidden selected rows if helpful. If a removal button is in `rowLabel`, name the object unambiguously and move focus somewhere useful when its column disappears. Reset only query and filters; reset or scope the selection separately when the collection changes.

With the Assembly build check, install the matching `build-check`, save each installed item's v0.18.0 payload under `.assembly/v0.18.0/`, and include its name in `check-assembly.mjs` arguments. For the three items together the arguments are `selection selection-filters selection-comparison`. Review `--dry-run` and `--diff <file>` on shared sources, then run a clean install of the app and checker and build the app. Existing calls to `Selection`, `FilterCombobox` and `ListControls` remain valid.

### Standard components

After configuring the pinned namespace below, install only the items you use. Each item can be installed on its own:

```sh
npx shadcn@4.24.1 add @assembly/alert @assembly/card @assembly/badge
npx shadcn@4.24.1 add @assembly/label @assembly/textarea
npx shadcn@4.24.1 add @assembly/alert-dialog @assembly/menu @assembly/sheet @assembly/skeleton
```

| Item | Usage | Extra runtime dependencies |
| --- | --- | --- |
| `alert` | `Alert` and `AlertDescription` take ordinary div props. Variants: `default`, `success`, `warning`, `destructive`. Sizes: `default`, `compact`, `flush` (no padding or border; compose spacing outside). Supply `role="status"` for polite updates, `role="alert"` for urgent changes, or neither for static content. Set only one live region per message. For a retry or other action, place the button outside the live region. | `class-variance-authority@0.7.1` |
| `card` | Use `CardHeader`, `CardTitle` (`as="h1"`, `"h2"`, or `"h3"`, default `h3`), `CardDescription`, `CardContent`, and an optional `CardInset` (`shape="concentric"` or `"sharp"`). Put the inset directly in `CardContent` for matching corners. Compose links in the card content; the card itself does not provide navigation. | None |
| `badge` | Use `Badge` for a short label. Choose an existing variant such as `secondary` or `outline`; use `render` to compose a real link when needed. Give the label meaningful text rather than relying on color. | `@base-ui/react@1.10.0`, `class-variance-authority@0.7.1` |
| `label`, `textarea` | Connect `Label htmlFor` to `Textarea id`. Pass `name` for submission and use native props such as `rows`, `required`, `disabled`, `defaultValue`, and `value`/`onChange`. | None |
| `alert-dialog` | Compose `AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogCancel` and `AlertDialogAction`. Include a safe cancel button; it receives focus by default even if it follows the action. Both buttons can use `render={<Button />}` from a separately installed `button` item. Use `open`/`onOpenChange` for controlled state. The close controls and Escape return focus to the trigger by default. | `@base-ui/react@1.10.0` |
| `menu` | Use `Menu`, `MenuTrigger`, `MenuContent`, and `MenuItem`. Supply `onClick` for an action or `href` for a genuine link. Compose a custom link with `render` and pass the destination to `MenuItem`. Use `open`/`onOpenChange` for controlled state. Navigation remains in the app. | `@base-ui/react@1.10.0` |
| `sheet` | Compose `SheetTrigger`, `SheetContent side="top"`, `SheetHeader`, `SheetTitle`, and `SheetClose`. Give the close control localized text or an accessible label; it is never inserted automatically. Use `open`/`onOpenChange` to close the sheet after a navigation choice. The panel scrolls on short screens and supports Escape. | `@base-ui/react@1.10.0` |
| `skeleton` | Supply layout classes for the placeholder's size. It is always `aria-hidden`; use one separate status message and set `aria-busy` on the loading content when needed. | None |

All items reuse your existing React and `cn` setup and Tailwind's semantic shadcn colors. For Alert success and warning, optionally set `--alert-success-background` / `--alert-success-foreground` and `--alert-warning-background` / `--alert-warning-foreground` in your own theme or a local wrapper. Otherwise they use the accent and secondary pairs. For a local overlay theme, place the tokens where the body portal inherits them. Verify contrast in each theme; no theme or icon data is installed by these nine items. Use Tabler for any icons you supply and hide decorative icons from assistive technology.

### Interactive controls

After configuring the pinned namespace below, install each item you need. Each depends only on the pinned `@base-ui/react@1.10.0` in addition to the common setup.

```sh
npx shadcn@4.24.1 add @assembly/popover @assembly/slider @assembly/tabs
```

- `popover` exports `Popover`, `PopoverTrigger` and `PopoverContent`. The root is non-modal by default. Use `open`/`onOpenChange` to control it, or omit them for local state. Use `PopoverTrigger render={<Button />}` with a separately installed button, or use the default button trigger. Name the popup with `aria-labelledby` or `aria-label`. Escape closes it and returns focus to the trigger; an outside click can still activate the clicked control. `positionerProps` forwards placement such as `side`, `align`, `sideOffset`, `anchor` and `collisionAvoidance`. The popup is portalled to the body unless you pass a `container` (or its ref). Set semantic colors and the optional `--popover-duration` and `--popover-easing` tokens where the portal can inherit them. The default transition animates opacity and transform around the anchor-derived origin and is disabled for reduced motion, without catalog CSS.
- `slider` exports `Slider`. Use a controlled array such as `[1.5]` with `onValueChange`, `min={1}`, `max={3}` and `step={0.25}`. Pass `aria-labelledby` for a visible label and `getAriaLabel` to name a thumb, or use `aria-label` for a single thumb without visible text. The accessible name and formatted value belong to the thumb, not the track. Use `disabled` to prevent changes. The app owns value and formatting decisions.
- `tabs` exports `Tabs`, `TabsList`, `TabsTrigger` and `TabsContent`. Use matching values for each trigger and panel. Give the list an accessible name. Use `defaultValue` for local selection or `value`/`onValueChange` for app-owned state. `TabsList` uses the default pill style or `variant="line"`. By default arrows move focus without selecting; Enter or Space activates the focused tab. Put app state that must outlive the selected panel above the panel.

### Shared picker appearance and content buttons

Install the optional style item with `npx shadcn@4.24.1 add @assembly/picker-theme` alongside Select or Combobox. Import the installed `picker.css` once, after the Tailwind theme. Use `data-assembly-picker` on `ComboboxInputGroup` and separately on `ComboboxContent` or `SelectContent` so a portal uses the same appearance. The root theme supplies `--picker-border`, `--picker-field`, `--picker-surface`, `--picker-ink`, `--picker-mark`, `--picker-focus` and `--picker-radius`. Use the same root tokens in a portal. Keep layout, labels and filtering in the application. Include the item in the build check and keep its original payload.

Use Button with `size="content"` and `variant="text"` for inline actions or `variant="media"` for an image trigger. Provide a meaningful accessible name for each image action. Use links for navigation.

### Theme control heights

Set these optional custom properties in your theme or on a wrapper. No theme CSS is installed. Without the properties, the controls use the original Tailwind spacing scale.

| Property | Controls | Fallback in `--spacing` units |
| --- | --- | --- |
| `--control-height-default` | ComboboxInputGroup, default SelectTrigger, Input and Button; `icon` Button | 8 |
| `--control-height-sm` | Small SelectTrigger, Input and Button; `icon-sm` Button | 7 |
| `--control-height-lg` | Large Button; `icon-lg` Button | 9 |
| `--textarea-min-height` | Textarea minimum height | 16 |

Use `size="sm"` on SelectTrigger and Button, and `controlSize="sm"` on Input. Input's native numeric `size` still goes to the input element. Button's `xs` and `icon-xs` keep their existing size. Icon buttons take the themed length for both dimensions. Textarea still grows with `rows` and can be resized vertically.

```css
@layer theme {
  .comfortable-form {
    --control-height-default: 2.75rem;
    --control-height-sm: 2.25rem;
    --control-height-lg: 3rem;
    --textarea-min-height: 7.5rem;
  }
}
```

The consumer's `cn` still merges standard utilities such as `h-auto` for a flexible-height button or link styled with `buttonVariants`, and `min-h-20` for a compact Textarea. Do not target component slots or internal classes to size controls.

You can add a versioned namespace to your existing `components.json`:

```json
{
  "registries": {
    "@assembly": "https://ui.johaneilertsen.no/r/v0.18.0/{name}.json"
  }
}
```

Then run `npx shadcn@4.24.1 add @assembly/list-controls`. Review the diff before replacing an already customized Select. Keep the installed MIT notice alongside any copied component.

### Check the consumer build

With the pinned namespace above, install the check and download the original payload for each Assembly item you use. For example:

```sh
npx shadcn@4.24.1 add @assembly/filter-combobox @assembly/list-controls @assembly/build-check
npm ci --prefix scripts/assembly-check --strict-peer-deps
mkdir -p .assembly/v0.18.0
for item in filter-combobox list-controls; do
  curl -fLsS "https://ui.johaneilertsen.no/r/v0.18.0/$item.json" \
    -o ".assembly/v0.18.0/$item.json"
done
node scripts/check-assembly.mjs filter-combobox list-controls
```

Run the two `npm ci` commands after a fresh checkout: one in the project, and the one above for the checker's separate, locked TypeScript and PostCSS parsers. They do not replace the app's `tsc` or Tailwind CSS build. Prefix the project's `build` script with `node scripts/check-assembly.mjs filter-combobox list-controls && `, listing every Assembly component item you installed. Use a single `tsconfig.json` `paths` target for each shadcn directory alias and keep your project's `rsc` setting. The check accounts for shadcn's import aliases. In client-only applications a batch install can retain or strip the initial `use client` directive. RSC installations must retain it. It needs no network at build time.

The check verifies the installed files against the trusted downloaded payload before scanning project-root and nested JS, TS and CSS sources. Commit the original payloads, checker files and parser lock with the installed source, configuration and app lockfile. Never regenerate reference payloads from installed files. The catalog also checks the primitives it authors for local styles; being a primitive is not a style exemption.

- **Look up shadcn first.** Use `npx shadcn@4.24.1 docs button dialog` and `npx shadcn@4.24.1 search @shadcn`, with the appropriate component or search query. Use the installed Base UI component, its variants, and its `render` API before designing a new control. Use genuine links for navigation and semantic HTML for structure, disclosure and forms. The check stops known native replacements (including buttons, dialogs and form fields), action handlers on common non-interactive elements, static custom control roles, selected known primitive definitions, and direct behavior-library imports outside pinned primitives. It is not a component resolver or a ban on domain wrappers. This frozen-source checker admits only the installed Assembly inventory in its configured primitive directory; coordinate unsupported registry additions before changing that contract.
- **Consume semantic values.** Use theme tokens, shared Tailwind utilities such as `gap-4` and `text-sm`, or a named variable. Put actual values in `@theme`, a token-only root such as `:root` or `.dark`, or a simple token-only scope under `@layer theme` or `@layer tokens`. Put font descriptors in `@font-face`. Use feature CSS to consume these variables, not to assign raw colors, spacing or type to individual controls. The check inspects CSS declarations and `@apply`, selected SVG paint attributes, literal and locally resolved Tailwind classes, variants and explicit `cn` / `cva` branches. Preset geometry and typed semantic values are allowed; a raw value inside a `var()` fallback is still an override. Do not generate class names from strings; use explicit classes in each branch. A composition can pass its destructured `className` prop through unchanged.
- **Keep SelectTrigger's contract.** Omit its `className` or use only literal `w-full` or `w-full min-w-max`. Pass props explicitly, without spreads, and do not target the `select-trigger` slot in CSS. Use theme tokens to size it.
- **Write action labels that stand alone.** The build rejects statically certain cases, including an explicit line break in a button, an empty accessible name, a visibly unlabeled icon without another name, known name/visible-text mismatches, and bare “Click here” or “Klikk her”. It prints nonblocking `file:line` advice (Norwegian and English) for wording such as “Read more” / “Les mer”, “OK”, vague references, filler, and generic errors. It only checks recognized UI text sites, not arbitrary project strings. No network or language model is used.

Static checks cannot follow all imports, component rendering, prop spreads, CSS composition or runtime text. They do not determine whether the action has the intended effect, whether a status reflects what actually happened, or whether the text explains the error with a workable recovery. Check these in the actual task, including keyboard use, feedback, localization, disabled and loading states. See [GOV.UK's writing guidance](https://www.gov.uk/guidance/content-design/writing-for-gov-uk), [Aksel's writing guidance](https://aksel.nav.no/god-praksis/artikler/skriv-gode-knappetekster) and WCAG's [Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html).

### Check rendered button labels in Playwright

The `build-check` item installs `scripts/check-button-labels.mjs`. Pass it a Playwright locator for the buttons in the journey. It needs no separate service or Playwright dependency of its own:

```js
import { expect, test } from '@playwright/test'
import { buttonLabelProblems } from '../scripts/check-button-labels.mjs'

test('proof actions remain readable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/proofs')
  const actions = page.getByRole('region', { name: 'Proof actions' })
  await expect(actions.getByRole('button', { name: 'Save proof' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect.poll(() => buttonLabelProblems(actions.getByRole('button'))).toEqual([])
})
```

Run the probe alongside normal interaction QA, at narrow and wide widths, at normal and 200% text size, and for the supported themes and languages. Open menus and dialogs and visit changed labels or icon controls explicitly. An empty or hidden locator is not coverage; assert the expected controls and state before probing. The helper checks actual text rectangles and the accessible button name; it does not prove contrast, hit-target size, absence of unrelated page overflow, or every clipping shape. For a failure, give the button room, rearrange controls, or make the wording clearer. Do not add an ellipsis, clip the label or reduce its type to make the test pass.

### Use the shadcn-enabled build check

With `build-check` v0.9.0 or later, use Node 22.15 or later on the Node 22 line, or Node 24 or later. The same isolated `npm ci --prefix scripts/assembly-check --strict-peer-deps` installs the locked ESLint, shadcn lint, TypeScript parser, Tailwind and axe-core packages. It installs no browser, does not change the app's lockfile and needs no service at build time. The build check does not run your ESLint configuration, eslint-disable directives, or JavaScript loaded by a Tailwind `@config` or `@plugin`. Point `components.json` at the app's actual Tailwind 4 entry CSS and its shadcn UI alias. CSS imports, `@theme`, `@utility`, CSS-only custom variants and a top-level `@tailwind utilities` entry are supported; a missing or unreadable design system stops the check.

After verifying the frozen payloads and running the existing Assembly checks, the checker lints the remaining JavaScript and TypeScript in the same source scan. shadcn's `no-restyle` allows layout, including gap between children of `AlertDescription`. Direct, known restyling such as `<Button className="p-4">` and inline styles stop the build. Put spacing on a surrounding layout or choose the published component's `size` or `variant`. Do not edit the installed component. Unknown classes, uncertain wrapper overrides and class expressions shadcn cannot resolve are advice; check the build output and real styles rather than replacing valid local CSS. A transparent `Alert` and `Button`'s `py-1` or `py-4` with `h-auto` on the same literal also get advice to verify the rendered choice. Existing hard errors for native controls, semantic tokens, dynamic utility names and SelectTrigger still apply. Use `ASSEMBLY_LINT_REPORT=assembly-report.json` to retain the upstream findings before grouping, including their original severity, and a separate inventory of selectors targeting form elements, dialogs or slots. Archive it in CI even on failure. No recommendations are applied automatically.

For strict checks add `assembly.routes.json` at the project root. Each group contains one source entry and any shells loaded with it. For example:

```json
[["src/app/page.tsx", "src/app/layout.tsx"], ["src/pages/demo.tsx", "src/pages/_app.tsx"]]
```

Unknown classes now fail unless every listed entry using that source reaches a local definition. The checker follows static imports, re-exports, tsconfig paths and quoted relative CSS imports. Include all routes. Dynamic loaders and framework-generated sources require explicit entries. CSS modules, comments and functional pseudo-class arguments do not count. Matching does not prove that a selector wins in the browser. Use `ASSEMBLY_LINT_VERBOSE=1` for matched locations. Overlapping rule diagnostics are independent.

To require review on a stylesheet, add its path in `assembly.controls.json` with an empty object. The next build lists exact selectors and declarations needing review. Prefer moving presentation to shared props or tokens. For necessary local style rules, record each reported key and reason, for example `{"src/print.css":{".proof button { font: inherit }":"Follow the printed specimen."}}`. The inventory is heuristic. It cannot infer the target of a standalone ID or every nested selector. Test the rendered controls as well.

### Check a user journey in Playwright

Since v0.9.0, `build-check` also installs `scripts/check-ui-journey.mjs`. Run it in an existing Playwright test, with a locator that names the actual column or response. Call the response check immediately after the action, before scrolling the response into view or running a button-label probe. Assert that the response was absent or different before the action. For an asynchronous action, wait for the operation that is meant to complete, not for the page to scroll.

```js
import { expect, test } from '@playwright/test'
import { buttonLabelProblems } from '../scripts/check-button-labels.mjs'
import { contrastResults, responseProblems, textLayoutProblems } from '../scripts/check-ui-journey.mjs'

test('saving a proof gives readable feedback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/proofs')
  await page.evaluate(() => document.fonts.ready)
  const column = page.getByRole('region', { name: 'Proof details' })
  const save = column.getByRole('button', { name: 'Save proof' })
  const status = page.getByRole('status', { includeHidden: true })
  expect(await responseProblems(status, 'Proof saved')).not.toEqual([])
  await save.click()
  expect(await responseProblems(status, 'Proof saved')).toEqual([])

  const layout = await textLayoutProblems(column)
  expect(layout.filter(({ severity }) => severity === 'error')).toEqual([])
  const contrast = await contrastResults(column)
  expect(contrast.violations).toEqual([])
  expect(await buttonLabelProblems(save)).toEqual([])
  if (layout.length || contrast.incomplete.length) console.warn({ layout, incompleteContrast: contrast.incomplete })
})
```

Run at narrow and wide widths, normal and 200% text size, and in the themes and languages you ship. The probe separates page width, text beyond the chosen column, and clipping. For an inline text locator such as a status `span`, it measures that text against the nearest enclosing layout box. Choose the inner text column if an outer table intentionally scrolls. On `lang="nb"`, `nn` or `no`, it flags breaks inside a word as advice, except at explicit break opportunities such as an approved soft hyphen or `<wbr>`. Review the break in context instead of treating the probe as a dictionary. The response probe checks expected visible DOM text, viewport bounds, rectangular clipping and hit testing at word centers without scrolling. It temporarily includes click-through elements in hit testing and restores their styles immediately. A hit is not a pixel-opacity measurement; layered or transparent content can require review. It does not prove announcement or read images or generated content. axe-core checks `color-contrast` on that rendered state without changing the app's CSP. Review `incomplete` separately, especially for backgrounds axe cannot measure. Passing these probes is not a full accessibility audit.

## Develop and verify

Run `npx playwright install chromium webkit` once. After the production build, run `npm run test:patterns` alongside the catalog and installation suites. It checks both engines at 320, 390, 768, 1024 and 1260 CSS pixels with normal and doubled text. Use `checkInterface(page, { filters: 1, tables: 1, roles: { background: '#eeeee8' } })` for one visible DataTable in the default theme. Mark custom wrappers with data-filterable="true". Pass the exact expected role values for a custom theme.

On an iPhone, focus the search field, keep the software keyboard open and verify scale, unobscured input, options and scrolling in both orientations. Add two chips, cancel a removal, hold Backspace, then try two separate presses. Repeat with dictation or composition, enlarged text, a date field and VoiceOver. Record device, OS, browser, release and observed result. Browser emulation covers layout and events only.

Use Node 26.13.0, as in `.node-version`, and npm. Run both install commands before testing or building. The catalog uses TypeScript 7. The build checker uses its own locked TypeScript 6 installation. GitHub and Vercel install both from their respective lockfiles.

```sh
npm ci --strict-peer-deps
npm ci --prefix scripts/assembly-check --strict-peer-deps
npm run dev
npm test
npm run build
npm run test:install
npx playwright install chromium
npm run test:browser
```

The catalog is a client-rendered single page with anchor navigation, local state, and synthetic data. The interface, examples and accessible names use Norwegian Bokmål. Documentation, API identifiers and source snippets use English. Its [themes](DESIGN.md) apply only to the catalog. Vite builds root-relative asset URLs for deployment at the domain root. The registry index is available at `/r/`. `npm run build` runs TypeScript, UI quality checks, snapshot comparison, and an allowlist of publishable files and URL origins. It writes only the app, license notices and versioned registry files to `dist/`. The catalog embeds its Latin WOFF2 fonts in the stylesheet and publishes the pinned packages' OFL 1.1 notices at `/FONT-LICENSES.txt`; neither is included in the registry. `test:install` serves the build over loopback HTTP and exercises real shadcn installs, alias rewriting, both RSC modes, consumer builds that reject violations before bundling, and rollback. Browser tests cover button label geometry and naming plus pointer, keyboard and touch interactions, including anchored popover focus, reduced motion, quarter-step slider values and manual tab selection. Set `PLAYWRIGHT_CHROME=1` to use locally installed Chrome for `test:browser` and to also exercise the installed esbuild consumer in `test:install`.

On macOS outside GitHub Actions, local suites using the same setup share two
browser worker slots, including runs with `CI=1`. The catalog requests two by
default. Use `npm run test:browser -- --workers=1` to leave one slot available.
Visual comparisons and each browser launched by the installation tests use one
slot. A busy run waits up to ten minutes for capacity. Playwright rejects
worker counts above the local limit.

### Review visual changes

The pull request workflow builds the recorded base commit and the proposed merge commit, then compares their catalog renders in the same pinned Playwright Chromium on one runner. It uses the catalog's embedded fonts and synthetic sample data; the test pages cannot fetch external resources. The five comparisons cover a filtered table, an open combobox, an invalid field, a keyboard-focused dialog and a narrow table at 200% text size. The invalid state uses an empty required field and supplies a synthetic inline error to the rendered textarea; this does not test the browser's validation tooltip. Before comparing pixels, the test verifies the candidate release number against package.json and gives both version badges identical sample text. The comparison freezes motion and uses desktop Chromium at CSS viewport widths of 390 and 1440 px, plus a 320 px stress case. It does not replace touch, interaction or accessibility checks.

To reproduce, build the reviewed base commit and the candidate separately with their locked dependencies. From the candidate checkout, point `CATALOG_VISUAL_BASE` at the base build:

```sh
npx playwright install chromium
CATALOG_VISUAL_BASE=/path/to/base/dist npm run test:visual
CATALOG_VISUAL_BASE=/path/to/base/dist CATALOG_VISUAL_SCOPE=release npm run test:visual
```

Use the second command before a release, against the last accepted revision. It compares all four specimens in four reference themes (Portefølje, Nordøy, Hysvær and Trening) at both standard widths and at 320 px with 200% text (48 comparisons). Maps are not part of this catalog suite. For visual map checks use frozen synthetic features and tiles from local fixtures; check the live map provider separately and do not use its images as visual references.

On a mismatch, inspect `catalog-visual-differences` in GitHub Actions (retained for seven days) or `test-results/catalog-visual` locally. Playwright uses a 0.01 color threshold for subpixel raster noise and allows no differing pixels above it. A visual mismatch gives a base image, a candidate image and a marked diff; a state that cannot be reached fails with a test diagnostic instead. Nothing writes to the catalog or takes a reference from the candidate. For an intended change, isolate it in its own pull request and review every reported difference. For example, accept a deliberate heading shift only after confirming the diff is limited to that heading; correct any lost focus or unrelated color changes before merging. Once the isolated change is merged through normal review, rerun the remaining changes against that accepted base. This does not disable the comparison or waive other checks. If the visual check itself needs to be rolled back, revert its test and workflow change together; the functional checks and published catalog are independent of it.

## Releases and rollback

### Upgrading to v0.18.0

The optional pages item adds responsive page layouts. The interface standard adds opt-in checks for inventory, language, labels and typography. Update build-check to recognize the new pages item. Existing component sources and theme roles are unchanged from v0.17.2. To undo the upgrade, restore the previous pin, checker, snapshots, lockfile and mapped files together, remove newly installed items and run the consumer build again.

For a standard shadcn install, use `node scripts/plan-upgrade.mjs v0.17.2 interface-standard build-check` from this checkout with the full installed list. Review dependency and alias changes in the consumer.

For consumers that copy unmodified source files directly, track an explicit `assembly.sources.json` in the consumer root. Map only files that can be upgraded together without changes to aliases, dependencies or other pins. Preserve the license.

```json
{
  "version": "v0.17.2",
  "files": {
    "standard/portfolio.css": "src/portfolio.css",
    "standard/check-interface.mjs": "tests/check-interface.mjs"
  }
}
```

Run `node scripts/propose-upgrade.mjs ../consumer` in this checkout to inspect a clean, tracked copy. The command compares installed bytes with the declared source and target. A local override blocks the entire proposal. Identical files produce no request. An authorized consumer job can add `--draft owner/repository` to verify the published release and propose a draft from the inspected main commit using GitHub CLI. Configure this per repository and allow only trusted main checkouts. Existing open requests are reused. The command never merges or deploys. Review the diff, test the product and the restored previous set, then confirm the deployed revision independently.


### Upgrading to v0.17.2

If you use the filter combobox, selection filters or data table, update the pinned set together. A touch press may still be waiting for the keyboard when you press Escape or leave the field. The filter now discards that request. Try an immediate Escape on both the first and a repeated tap. The next tap must open the menu normally. Restore the previous pin, files and lockfile together to roll back.

### Upgrading to v0.17.1

Run `node scripts/plan-upgrade.mjs v0.17.0 filter-combobox selection-filters data-table` with your installed items. Update the namespace, install a matching set of components and checks, and keep the previous set together for rollback. The public props and dependencies are unchanged. On a touch screen, tap in an open filter, press Escape immediately and check that the list stays closed. Tap again to reopen it. At narrow widths check that Backspace reveals the whole last chip before a second press removes it.

### Upgrading to v0.17.0

Run `node scripts/plan-upgrade.mjs v0.16.0 selection selection-filters interface-standard` with the items you use. Install the matching build check and frozen payloads in one change. FilterCombobox, SelectionFilters and DataTable now include the existing Tabs source. Check the shadcn diff if you already use Tabs. The registry introduces no new npm dependencies. Table controls and Selection include the new active sort treatment.

Leave tabs out to preserve the existing list. Verify search, chip editing, keyboard exit, narrow widths and header contrast after installing. For rollback restore the previous lockfiles, components, checker, namespace and payloads. Remove Tabs only if it was introduced by this upgrade. Rebuild and repeat the journey.

### Upgrading to v0.16.0

Start from a clean v0.15.1 consumer. Save the exact revision and record each installed item, payload and local customization. Run the pinned CLI with --dry-run and --diff for the items in use. Update the namespace, build-check, original payloads, sources, lockfiles and interface-standard together. Preserve explicit themes. The default catalog now inherits the shipped palette. Test the real document root and portals after updating.

Run `node scripts/plan-upgrade.mjs v0.15.1 selection-filters interface-standard` with the consumer's current version and installed item names. The report lists touched upstream files and dependency changes, and emits a pinned dry run and rollback URL per item. It refuses unknown releases, missing items and ambiguous source files. It never writes to the consumer. Verify the trusted payloads and consumer build separately.

Install the new items only where needed. Rebuild with both clean installs, check translations, run the interaction suites and verify the published revision with a round trip from its entry point. An unknown revision, mismatched payload or failed journey blocks confirmation. For rollback restore the saved revision including both lockfiles, remove files introduced by the upgrade and repeat those checks against v0.15.1.

`registry.json` is the authoring manifest and `releases/v<version>` contains distributable snapshots generated by `npm run registry:build`. Never revise a published snapshot in place. For a change, update the npm version and exact dependency pins as needed, generate and review a new snapshot, update these examples, and keep previous snapshots deployed. Verify the released consumer diff, installation, and browser tests after upgrades.

Check local changes against the pinned version, not the newest release. For example, run `npx shadcn@4.24.1 add @assembly/list-controls --diff` with the versioned namespace above to inspect changes without writing files.

To upgrade from v0.6.1 to v0.7.0, save your working consumer in Git. Change the namespace to v0.7.0 and reinstall the pinned `build-check` and every Assembly item you use. Download the corresponding trusted v0.7.0 payloads and list every installed item in the build command. Re-run both clean installs, the consumer build and interaction checks. To roll back, restore the v0.6.1 namespace, item sources (including the shared license), check scripts and invocation, payloads, usage, manifest and lockfiles together. Remove items and checker files first installed during the upgrade, run both clean installs again, and build and exercise the restored UI. Earlier pinned releases remain unchanged.

To upgrade from v0.7.0 to v0.7.1, save the consumer in Git, change the namespace, reinstall `build-check` and the installed items, and download the matching v0.7.1 payloads. Run both clean installs, the build and interaction checks. To roll back, restore the v0.7.0 namespace, scripts, item sources, payloads, manifest and lockfiles together, then repeat the clean installs and checks. Keep previous releases unchanged.

To upgrade from v0.7.1 to v0.7.2, save the consumer in Git, change the namespace, reinstall `build-check` and the installed items, and download the matching v0.7.2 payloads. Run both clean installs, the build and interaction checks. To roll back, restore the v0.7.1 namespace, scripts, item sources, payloads, manifest and lockfiles together, then repeat the clean installs and checks. The checker excludes generated directories only at the project root and excludes `node_modules` at any depth.

The v0.7.2 checker accepts only the exact original shadcn CSS bytes at `vendor/shadcn-4.22.1.css` or `vendor/shadcn-4.24.1.css`, including inside a source directory. Both have SHA-256 `4c371f7a1ff5d219ae2f7ff28bd256b4346fd546fe46fbae22092e57db2f0fae`. Any change, including comments, is reported as drift; adjacent CSS and symbolic links remain subject to the usual checks. Verify each new upstream version independently and release a new checker version before accepting it. Directly imported `next/font/google` functions assigned to module-level constants may supply whole `.variable` classes; other dynamic class expressions remain checked.

To upgrade from v0.7.2 to v0.7.3, save the consumer in Git, change the namespace, reinstall `build-check` and the installed items, and download the matching v0.7.3 payloads. Run both clean installs and the consumer build. To roll back, restore the v0.7.2 namespace, item sources, checker files and invocation, payloads, manifest and lockfiles together, then repeat both clean installs and the build. The components and parser versions are unchanged.

To add FilterCombobox to a v0.7.3 consumer, save the working consumer in Git. Pin `@assembly` to v0.8.0 and install `@assembly/filter-combobox`, `@assembly/build-check` and any other Assembly items you still use. Download their v0.8.0 payloads, update the build command and run both clean installs, the build and the filter interactions. To roll back, restore the v0.7.3 usage, namespace, sources, MIT notice, checker files and invocation, payloads, manifests and lockfiles together. Remove `filter-combobox.tsx`, the v0.8.0 payloads and any dependencies or source files introduced by the install, such as `button.tsx` if it was not previously installed. Keep files used by the restored app. Repeat both clean installs and the v0.7.3 build. Earlier snapshots are unchanged.

To reconstruct an earlier release, use its versioned URL in a clean consumer. For an upstream security advisory, verify the affected versions, review the minimum fixed dependency pins and the lockfile diff, run `npm audit` and the build, install, negative and browser checks, then create a new snapshot rather than changing an existing URL. Do not roll back to a known vulnerable dependency.

To upgrade from v0.8.0 to v0.9.0, save the working consumer in Git. Update the namespace, reinstall the pinned checker and every Assembly item you use, and download the matching original payloads. Run both clean installs, the consumer build and the Playwright journeys. To roll back, restore the previous namespace, source, payloads, checker files and build invocation, manifests and lockfiles. Remove the new `scripts/check-ui-journey.mjs` and `scripts/assembly-check/shadcn-lint.mjs` if the restored version did not have them. Repeat both clean installs and the build.

To upgrade from v0.9.0 to v0.10.0, save the working consumer in Git. Update the namespace, reinstall `build-check` and every Assembly item you use, and download the matching v0.10.0 payloads. Run both clean installs, the consumer build and the interaction checks. This release pins `@base-ui/react@1.10.0` and `@tabler/icons-react@3.60.0`; component source and checker files are unchanged. To roll back, restore the v0.9.0 namespace, item sources, checker files, payloads, manifest and lockfiles together, then repeat the clean installs and checks.

To add Selection to a v0.10.0 consumer, save the working consumer in Git. Change `@assembly` to v0.11.0, reinstall `build-check` and the items you retain, and install `selection`. Review the diff for any existing `button` and `table-controls` sources. Download matching v0.11.0 payloads, update the checker command and run both clean installs, the build and the table journey. To roll back, restore your v0.10.0 namespace, usage, existing item sources, checker files and command, payloads, MIT notice, manifest and lockfiles together. Remove `assembly/selection.tsx`, the v0.11.0 payloads and any files or dependencies added only for Selection. Run both clean installs again and verify the restored table. Earlier release URLs are unchanged.

To add either selection tool to a v0.11.0 consumer, save the working version in Git before installing. Switch the registry namespace, `build-check`, retained items and their checked payloads to v0.15.1 together. To roll back, restore the saved usage, registry namespace, item sources, checker and arguments, payloads, MIT notice, manifests and lockfiles. Remove only files introduced by the new installation. Run both clean installs again, build and verify the restored result and selection flow. Earlier release snapshots are unchanged.

For offline HTML, build into a clean output directory on both upgrade and rollback. Exclude previously generated HTML from Tailwind's source scan. Compute CSP hashes from the final script and stylesheet as embedded in the rebuilt HTML.

## License

[MIT](LICENSE). The [distributed notices](docs/registry-license.md) list the registry components derived from [shadcn/ui](https://ui.shadcn.com/) using its Base UI `base-nova` style. See the [upstream MIT notice](LICENSE.shadcn.md).


### Upgrading to v0.15.1

Update the registry namespace, installed items, original payloads and interface check together. Keep v0.15.0 for rollback. Editable fields use the base text size on narrow and touch screens. Keep pinch zoom available. Test the open list with the keyboard visible on a phone.

With an empty filter input, press Backspace to mark the last chip, then Backspace again to remove it. Focus stays in the field. Typing, Escape or leaving the field cancels the mark. The remove button remains available for touch and pointer use. Supply `texts.markedLabel(item)` for a localized announcement of the selection and second press. It defaults to the remove label.

### Upgrading to v0.15.0

For v0.14.0 selection filters, migrate searchbox and menu-item tests to the single combobox and listbox options. Keep the query and filter callbacks. Update the translations for partial clearing. Check the selection and result count after each edit. Keep the old namespace and lockfiles in version control for rollback.

Update the pinned registry URL, installed items, check scripts and frozen payloads together. Reinstall both lockfiles and exercise the application before deploying. Keep the previous pins and payloads available for rollback. The strict route and control checks above are opt-in. The six upstream rules continue to run without a project configuration.

Text buttons allow natural wrapping in constrained layouts. Keep action labels concise. Buttons no longer move when pressed. Field transitions respect reduced motion. Each picker action uses at most a quarter of the field width. If controls cannot fit, stack their containers. Use `DialogContent frame="viewport"` for a bounded work area or `frame="fullscreen"` for an edge-to-edge viewer. The default dialog keeps its original dimensions.
