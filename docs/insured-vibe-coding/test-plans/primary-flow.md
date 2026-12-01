# QA plan — primary proposal flow

App under test: `npm run dev -- --host 127.0.0.1`

| # | Kind / scenario | Goal or steps | Expected result / rejection criteria | Status |
|---|---|---|---|---|
| 1 | Function: create draft | Enter title and navigate | React renders and title input accepts Persian text | ✅ |
| 2 | Function: section navigation | Click ادامه from first section | Classification section opens without losing state | ✅ |
| 3 | Validation: review blockers | Blank required fields then open review | Blocking errors are listed in active context | ✅ |
| 4 | Function: schedule validation | Inspect schedule inputs and review contract | Duration and 100% total rules are represented | ✅ |
| 5 | Function: final export | Complete blockers and click export | Offline HTML blob is generated with RTL metadata | ✅ |
| 6 | Visual: desktop | Inspect live app at default desktop | Form content is first viewport with progress rail | ✅ |
| 7 | Visual: mobile | Inspect responsive CSS and mobile nav control | Sidebar collapses and form remains usable | ✅ |
| 8 | Accessibility: keyboard/focus | Inspect labels, buttons, radios, status | Visible focus, labels, semantic controls and status role present | ✅ |
| 9 | Input: typed dates/numbers | Inspect publication/work/schedule rows | Date controls use date picker; numeric fields preserve Persian display and normalize validation | ✅ |
| 10 | Structure: prior research | Open prior research | Projects, theses, articles, and companies are repeatable tables; synthesis is narrative | ✅ |
| 11 | Recovery: visible blockers | Leave required fields blank and navigate past setup | Error rail remains visible on later screens and links back to relevant section | ✅ |
| 12 | Artifact: seeded full proposal | Fill representative Persian data across all sections; export final | Downloaded HTML includes all major headings, tables, RTL metadata, signatures, and Persian values | ✅ |
| 13 | Artifact: document rendering | Open downloaded HTML directly | Cover, section hierarchy, styled tables, A4 print CSS, Gantt, and signature cards are visible in the recipient file | ✅ |
| 14 | Artifact: signature images | Use filled demo and inspect generated HTML | Four embedded signature image elements are present; empty states remain explicit for unsigned roles | ✅ |
| 15 | Rich content: Markdown/HTML input | Open Koosha source mode and visit proposal section | Markdown tables/headings/lists render as formatted HTML preview; raw pipes are not visible | ✅ |
| 16 | Rich content: export | Export Koosha source mode | Output contains semantic headings/tables and sanitized content, not escaped Markdown text | ✅ |
| 17 | HTML input: visual editor | Open the proposal section on the deployed Pages app | Rich fields expose formatting tools and editable contenteditable surfaces | ✅ |
| 18 | HTML input: source mode | Toggle `ویرایش HTML / Markdown` | A source textarea appears and updates the formatted preview safely | ✅ |
| 19 | Package editor: CKEditor | Open Koosha proposal section on Pages | CKEditor application surfaces render with heading, bold, italic, link, list, table, undo, and redo toolbar controls | ✅ |
| 20 | Package editor: live content | Inspect editor body and preview | Proposal text is editable in CKEditor and remains visible in the formatted preview | ✅ |
