# GSTSim — Free GST Portal Simulator & Exam Practice

A **100% free** GST practice platform: a simulated GST portal (login, dashboard, GSTR-1, GSTR-3B, e-Way Bill, e-Invoice, challans, ledgers, registration), structured courses with quizzes, and a timed mock exam with certificate. No subscription, no credits, no card — everything runs in the browser.

> ⚠️ Educational simulator only. Not affiliated with the Government of India, CBIC, or GSTN. Always file real returns on [gst.gov.in](https://www.gst.gov.in).

## Features

- **Portal Simulator** — demo login with OTP, dashboard with returns due, GSTR-1 (B2B/B2C/Exports/CDN), GSTR-3B with auto-fill, interest & late-fee computation, challan (CPIN) payments, e-Way Bill, e-Invoice (IRN), ledgers, RCM, new registration (TRN → GSTIN), filing status & downloadable acknowledgements.
- **2 Courses, 44 Modules** — *GST Portal Walkthrough* (30 modules) and *GST Law & Concepts for Exams* (14 modules). Every module has original notes, key points and a quiz.
- **146 Practice Questions** across all modules.
- **Mock Exam** — 120 MCQs, 180 minutes, +1/−0.33 marking, question palette (answered / not answered / marked / not visited), topic-wise analysis, answer review and a printable certificate on passing (≥50%).
- **Progress tracking** — completed modules, quiz scores and exam history saved in `localStorage`.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

No build step, no dependencies — plain HTML/CSS/vanilla JS.

## Project structure

```
index.html          App shell (header, footer, script includes)
css/main.css        All styles (landing, courses, exam, simulator)
js/data.js          Courses, module notes & quizzes (original content)
js/exam-data.js     120-question mock exam bank
js/store.js         localStorage state management
js/simulator.js     GST portal simulator (login, returns, payments…)
js/app.js           Router, landing, courses, quizzes, exam engine
```

## Demo credentials (simulator)

- GSTIN: `33ABCDE1234F1Z5` · any password · any 6-digit OTP
