# PlacementReady

A browser app for campus placements. It tells a student how ready they are for a job and what to study, and helps an organisation shortlist applicants against its requirements.

## Chosen vertical
Campus: career development and placement preparation, for students of any branch or field.

## Problem
Students apply with one generic resume and prepare from generic syllabi. They do not know which requirements of a particular job they can actually prove, or what to study first with limited time.

## Solution
Paste or upload a resume, paste a job description, and give the weeks and weekly hours available. The app returns:
- a readiness score and verdict
- each required skill with the resume line that supports it
- a week-by-week study plan that fits the time budget
- interview questions for the job's skills
- concrete resume fixes
- progress ticks, a projected score, and a plan you can download or copy

## Using the interface
- Skills are detected live while you type or paste; resumes can be dragged onto the box
- Sliders for weeks and hours re-plan instantly
- Results are in four tabs; skills can be filtered and show the matching words highlighted
- Interview practice shows one question at a time
- Works on phones, with a keyboard, and in light or dark mode

For organisations (`recruit.html`): add a job description and many resumes, mark each skill as Must have, Important, Bonus or Ignore, then set a minimum score and the number of places. The dashboard shows summary figures, a sortable and searchable candidate table with evidence and manual override, a skill grid, side-by-side comparison of up to three candidates, and CSV export. Students and recruiters have separate themes and layouts.

## Approach and logic
The decisions are rule based, so every result can be explained and tested. No AI model or API is used.

1. **Job parsing.** Skills are matched against a catalogue (`src/skills.js` and `src/sectors.js`) covering computing, mechanical, civil, electrical, electronics, chemical, management, commerce, design, healthcare, hospitality, law and teaching. Students can type any other skill, which is then treated as required. Each is *required* (weight 3) or *preferred* (weight 1) based on section headings and phrases such as "nice to have". A skill mentioned more than once gets +1.
2. **Evidence rating.** Missing = 0, listed only = 0.5, used in a project or experience section = 0.8, used with a measurable result = 1.
3. **Score.** Weighted average of evidence, 0-100. "Ready to apply" needs 75+ and no missing required skill; "Almost there" needs 50+.
4. **Planning.** 15% of the time is kept for mock interviews. Gaps are ordered required first, then by score gain per study hour, and added while they fit. A required skill too big to finish is started with the remaining time (at least 6 hours) and does not raise the projected score. Revising a listed skill costs 40% of learning it.

5. **Shortlisting.** Weights are Must have 4, Important 3, Bonus 1. A candidate is excluded for a missing must-have (optionally one not shown in a project) or a score below the minimum. Others are ranked by score, then proven skills; ties for the last place are all included.

### Responsible screening
- Names are hidden by default, and names and contact details are masked in quoted lines (best effort).
- Every decision shows its reason, and a reviewer can override it. Overrides are marked in the export.
- The ranking reflects wording in a resume, not ability. It should support a human decision, not replace it.

## Technology
HTML, CSS and JavaScript modules with no framework or build step. PDF.js (pinned, from jsDelivr, loaded only for PDF uploads). Node's built-in test runner.

| File | Role |
|---|---|
| `src/analyzer.js` | parsing, evidence, scoring, resume checks |
| `src/sectors.js` | skills outside computing |
| `src/planner.js` | study plan, projected score, export |
| `src/app.js` | user interface |
| `src/screen.js` | shortlisting, redaction, CSV |
| `src/recruit.js` | recruiter state and controls |
| `src/recruit-views.js` | table, skill grid, comparison |
| `student.css`, `recruiter.css` | the two themes |
| `src/practice.js` | interview practice |
| `src/dom.js` | DOM helpers and tabs |
| `src/files.js` | resume file reading |

## Run and test
    npm start        # then open http://localhost:8000
    npm test         # Node 20 or newer

## Deploy
It is a static site. On GitHub: Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.

## Security and privacy
- Resume and job text are processed in the browser and are never sent or stored.
- CSV cells are escaped so a resume cannot inject a spreadsheet formula.
- Only the ids of ticked skills are saved in `localStorage`.
- User text is inserted with `textContent`, and a Content Security Policy limits script sources.
- Uploads are limited to 2 MB and 5 pages.

## Assumptions and limitations
- Resumes and job descriptions are in English with ordinary section headings.
- The catalogue covers common entry-level skills, not every specialism; others must be typed in the "Other skills" box.
- Study hours are rough estimates, not measured data.
- Alternatives such as "Python or Java" are counted as two separate requirements.
- Scanned (image) PDFs cannot be read.
- The score is a preparation guide, not a prediction of selection.
