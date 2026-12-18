# Assembly UI design

Assembly is a small editorial workshop for designers and front-end developers. The first view names the collection and leads straight to real controls. Readers should be able to try an interaction, understand where it fits, then copy an install command or inspect the source. Use short English headings and concrete verbs. The live samples are the product imagery; a small typeset diagram introduces the workshop without competing with the controls.

- **Type and marks:** Georgia for editorial headings; system sans for controls and body; monospace for version, commands, and index numbers. Tabler's thin line icons fit the technical drawing language. The wordmark and diagram use simple geometric strokes.
- **Color:** Paper is warm ivory with a vermilion accent and cool sample glyphs; Ink is navy with a light copper accent. Both use the same semantic tokens in `src/styles/globals.css`. The theme switch changes the entire real catalog, including portalled Select menus.
- **Layout:** One centered page axis, generous outer gutters, and a narrow index beside the specimens. On narrow screens the index comes before the samples; controls stack when they cannot fit comfortably. Use one frame per live specimen, then dividers for its rows. Use whitespace to separate specimens.
- **Motion:** No page or list animations. A fast control transition and the shadcn popup enter/exit help show focus and overlay state. Reduced-motion settings suppress those transitions. Selection, filtering, sorting, and theme changes are immediate.
- **States:** Show keyboard focus, an open and a selected Select, a disabled option and control, a filter with no results, and clipboard success/failure feedback. Use semantic focus and status rather than color alone.
- **Table specimen:** Use the existing specimen frame and divided stock rows. Search results, reset and column sort changes are immediate; the popup does not animate.
