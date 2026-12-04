/* ============================================================
   GSTSim — main app: router, landing page, courses, lessons,
   quizzes, mock exam engine, progress & certificate.
   ============================================================ */

/* ---------------- helpers ---------------- */
function findCourse(id){ return COURSES.find(c=>c.id===id); }
function findModule(courseId, moduleId){
  const c = findCourse(courseId);
  return c ? c.modules.find(m=>m.id===moduleId) : null;
}
function courseProgress(course){
  const done = course.modules.filter(m=>DB.progress.completedModules.includes(m.id)).length;
  return { done, total: course.modules.length, pct: Math.round(done/course.modules.length*100) };
}
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}
function setNav(active){
  document.querySelectorAll("#top-edu-links a").forEach(a => a.classList.toggle("active", a.dataset.nav===active));
}

/* ---------------- router ---------------- */
function route(){
  const hash = location.hash || "#/";
  const parts = hash.replace(/^#\/?/,"").split("/").filter(Boolean);
  window.scrollTo(0,0);
  stopExamTimer();

  if(parts.length === 0 || parts[0] === "simulator"){
    setNav("simulator");
    if(Simulator.getView() === "sampledata") Simulator.renderView("home");
    else Simulator.render();
    return;
  }
  if(parts[0] === "sample-data"){ setNav("sampledata"); Simulator.renderView("sampledata"); return; }
  if(parts[0] === "courses"){ setNav("courses"); Simulator.renderChrome(vCourses(), "courses"); return; }
  if(parts[0] === "course" && parts[1]){ setNav("courses"); Simulator.renderChrome(vCourseDetail(parts[1]), "courses"); return; }
  if(parts[0] === "lesson" && parts[1] && parts[2]){ setNav("courses"); Simulator.renderChrome(vLesson(parts[1], parts[2]), "courses"); bindLesson(parts[1], parts[2]); return; }
  if(parts[0] === "exam" && parts[1] === "run"){ setNav("exam"); Simulator.renderChrome(vExamRun(), "exam"); bindExamRun(); return; }
  if(parts[0] === "exam" && parts[1] === "result"){ setNav("exam"); Simulator.renderChrome(vExamResult(), "exam"); return; }
  if(parts[0] === "exam"){ setNav("exam"); Simulator.renderChrome(vExamSetup(), "exam"); bindExamSetup(); return; }
  if(parts[0] === "certificate"){ setNav("exam"); Simulator.renderChrome(vCertificate(), "exam"); return; }
  if(parts[0] === "progress"){ setNav("progress"); Simulator.renderChrome(vProgress(), "progress"); bindProgress(); return; }
  setNav("simulator"); Simulator.render();
}
window.addEventListener("hashchange", route);

/* ---------------- HOME ---------------- */
function vHome(){
  const totalModules = COURSES.reduce((a,c)=>a+c.modules.length,0);
  const totalQuizQ = COURSES.reduce((a,c)=>a+c.modules.reduce((x,m)=>x+m.quiz.length,0),0);
  return `
  <section class="hero">
    <div class="container hero-grid">
      <div>
        <h1>Master GST filing with <span class="hl">risk-free practice</span></h1>
        <p class="lead">A free GST portal simulator and exam-prep platform. File GSTR-1, GSTR-3B, e-Way Bills and challans on a practice copy of the portal — no penalties, no subscription, no credits.</p>
        <div class="hero-cta">
          <a class="btn btn-primary" href="#/simulator">🖥️ Start Practicing — Free</a>
          <a class="btn btn-outline" href="#/courses" style="background:transparent;color:#fff;border-color:#fff">Explore Courses →</a>
        </div>
        <p class="hero-note">✓ Free forever &nbsp; ✓ No card needed &nbsp; ✓ Works offline in your browser &nbsp; ✓ Mock exam + certificate</p>
      </div>
      <div class="hero-card">
        <h3>📊 Demo Taxpayer Dashboard <span>SIMULATED</span></h3>
        <div class="mini-row"><span>GSTIN</span><b class="mono">33ABCDE1234F1Z5</b></div>
        <div class="mini-row"><span>GSTR-1 (this period)</span><span class="pill pill-due">Pending</span></div>
        <div class="mini-row"><span>GSTR-3B (this period)</span><span class="pill pill-due">Pending</span></div>
        <div class="mini-row"><span>Cash ledger balance</span><b>${inr(DB.sim.ledger.cash)}</b></div>
        <div class="mini-row"><span>Returns filed</span><b>${DB.sim.filedReturns.length}</b></div>
        <div class="mini-row"><span>e-Way bills generated</span><b>${DB.sim.ewaybills.length}</b></div>
      </div>
    </div>
  </section>

  <section class="stats-band">
    <div class="container stats-grid">
      <div class="stat"><b>${totalModules}</b><span>Course Modules</span></div>
      <div class="stat"><b>${totalQuizQ}+</b><span>Practice Questions</span></div>
      <div class="stat"><b>${EXAM_BANK.length}</b><span>Mock Exam Questions</span></div>
      <div class="stat"><b>10+</b><span>Portal Workflows</span></div>
      <div class="stat"><b>₹0</b><span>Forever. No Subscription.</span></div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <h2>Everything you need to practice GST</h2>
      <p class="sub">Two learning paths — the portal workflow and the law behind it — plus a full simulator and a timed mock exam.</p>
      <div class="grid-3">
        <div class="card"><div class="icon">🖥️</div><h3>Portal Simulator</h3><p>Login, dashboard, GSTR-1, GSTR-3B, e-Way Bill, e-Invoice, challans, ledgers and registration — the same workflows as the real portal, with zero risk.</p></div>
        <div class="card"><div class="icon">📚</div><h3>Structured Courses</h3><p>${totalModules} modules from registration to annual return, plus law & concepts for exams. Every module has notes and a quiz.</p></div>
        <div class="card"><div class="icon">🎓</div><h3>Mock Exam + Certificate</h3><p>A ${EXAM_BANK.length}-question, 3-hour timed exam with a question palette, topic-wise analysis and a verifiable certificate on passing.</p></div>
        <div class="card"><div class="icon">🔐</div><h3>Real OTP & Challan Flow</h3><p>Every filing is verified with an OTP and paid by challan — just like a real taxpayer does. ARNs are generated for every return.</p></div>
        <div class="card"><div class="icon">📈</div><h3>Progress Tracking</h3><p>Completed modules, quiz scores and exam attempts are saved in your browser. Pick up exactly where you stopped.</p></div>
        <div class="card"><div class="icon">💸</div><h3>100% Free</h3><p>No credits, no paywalls, no subscription. Every feature on this site is open to everyone, forever.</p></div>
      </div>
    </div>
  </section>

  <section class="section" style="background:#fff">
    <div class="container">
      <h2>Choose your course</h2>
      <p class="sub">Start with the portal walkthrough if you want to learn filing, or the law course if you are preparing for an exam.</p>
      <div class="grid-2">
        ${COURSES.map(c => {
          const pr = courseProgress(c);
          return `<div class="card course-card">
            <span class="tag">${c.icon} ${c.modules.length} modules</span>
            <h3>${esc(c.title)}</h3>
            <p>${esc(c.tagline)}</p>
            <div class="meta"><span>📝 ${c.modules.reduce((a,m)=>a+m.quiz.length,0)} quiz questions</span><span>⏱️ ~${c.modules.reduce((a,m)=>a+m.minutes,0)} min</span></div>
            <div class="progress-bar"><i style="width:${pr.pct}%"></i></div>
            <div class="progress-label">${pr.done}/${pr.total} modules completed</div>
            <div><a class="btn btn-navy btn-sm" href="#/course/${c.id}">Open Course →</a></div>
          </div>`;
        }).join("")}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <h2>How it works</h2>
      <p class="sub">A simple loop that mirrors how professionals learn GST.</p>
      <div class="grid-3">
        <div class="card"><div class="icon">1️⃣</div><h3>Learn the module</h3><p>Read concise notes on one workflow or concept — registration, GSTR-1, ITC, refunds and more.</p></div>
        <div class="card"><div class="icon">2️⃣</div><h3>Do it on the simulator</h3><p>Open the practice portal and perform the same steps: add invoices, file returns, pay challans, generate e-way bills.</p></div>
        <div class="card"><div class="icon">3️⃣</div><h3>Take the quiz & exam</h3><p>Answer the module quiz, then attempt the 100-question mock exam to earn your certificate.</p></div>
      </div>
    </div>
  </section>

  <section class="section" style="background:#fff">
    <div class="container">
      <h2>Frequently asked questions</h2>
      <details class="faq"><summary>Is this the real GST portal?</summary><p>No. GSTSim is an educational simulator. It mimics the workflows of the official portal so you can practice safely. Always file real returns on gst.gov.in.</p></details>
      <details class="faq"><summary>Is it really free?</summary><p>Yes — every course, the full simulator and the mock exam are free with no subscription, credits or card required. Your progress is stored in your own browser.</p></details>
      <details class="faq"><summary>Who is this for?</summary><p>CA/CMA/CS students, GST practitioner aspirants, accountants, business owners and anyone who wants hands-on GST filing practice without the risk of penalties.</p></details>
      <details class="faq"><summary>What happens to my data?</summary><p>All data stays in your browser's local storage. Nothing is sent to a server. You can reset everything at any time from the simulator or progress page.</p></details>
    </div>
  </section>`;
}
function bindHome(){}

/* ---------------- COURSES ---------------- */
function vCourses(){
  return `<section class="section"><div class="container">
    <h2>Courses</h2>
    <p class="sub">Two self-paced courses. Every module has notes and a quiz — complete them all to unlock the mock exam certificate.</p>
    <div class="grid-2">
    ${COURSES.map(c => {
      const pr = courseProgress(c);
      return `<div class="card course-card">
        <span class="tag">${c.icon} ${c.modules.length} modules</span>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.description)}</p>
        <div class="meta"><span>📝 ${c.modules.reduce((a,m)=>a+m.quiz.length,0)} quiz questions</span><span>⏱️ ~${c.modules.reduce((a,m)=>a+m.minutes,0)} min</span></div>
        <div class="progress-bar"><i style="width:${pr.pct}%"></i></div>
        <div class="progress-label">${pr.done}/${pr.total} modules completed (${pr.pct}%)</div>
        <div><a class="btn btn-navy btn-sm" href="#/course/${c.id}">Open Course →</a></div>
      </div>`;
    }).join("")}
    </div>
  </div></section>`;
}

function vCourseDetail(courseId){
  const c = findCourse(courseId);
  if(!c) return `<section class="section"><div class="container"><h2>Course not found</h2><p><a href="#/courses">← Back to courses</a></p></div></section>`;
  const pr = courseProgress(c);
  return `<section class="section"><div class="container">
    <p><a href="#/courses">← All courses</a></p>
    <h2>${c.icon} ${esc(c.title)}</h2>
    <p class="sub">${esc(c.description)}</p>
    <div class="progress-bar" style="max-width:480px"><i style="width:${pr.pct}%"></i></div>
    <p class="progress-label mb">${pr.done}/${pr.total} modules completed (${pr.pct}%)</p>
    <div class="module-list">
    ${c.modules.map((m,i) => {
      const done = DB.progress.completedModules.includes(m.id);
      const qs = DB.progress.quizScores[m.id];
      return `<a class="module-item ${done?"done":""}" href="#/lesson/${c.id}/${m.id}" style="color:inherit">
        <span class="module-num">${done?"✓":i+1}</span>
        <span><h4>${esc(m.title)}</h4><span class="m-meta">⏱️ ${m.minutes} min · ${m.quiz.length} quiz questions${qs?` · Last score: ${qs.score}/${qs.total}`:""}</span></span>
        <span class="spacer"></span>
        ${done?`<span class="check-badge">Completed ✓</span>`:`<span class="btn btn-ghost btn-sm">Start →</span>`}
      </a>`;
    }).join("")}
    </div>
  </div></section>`;
}

/* ---------------- LESSON ---------------- */
function vLesson(courseId, moduleId){
  const c = findCourse(courseId);
  const m = findModule(courseId, moduleId);
  if(!c || !m) return `<section class="section"><div class="container"><h2>Lesson not found</h2><p><a href="#/courses">← Back to courses</a></p></div></section>`;
  const idx = c.modules.indexOf(m);
  const prev = c.modules[idx-1], next = c.modules[idx+1];
  const done = DB.progress.completedModules.includes(m.id);
  const qs = DB.progress.quizScores[m.id];
  return `<section class="section"><div class="container lesson-wrap">
    <p><a href="#/course/${c.id}">← ${esc(c.title)}</a></p>
    <h2>${esc(m.title)}</h2>
    <p class="sub">Module ${idx+1} of ${c.modules.length} · ⏱️ ~${m.minutes} min ${done?'· <span class="check-badge">Completed ✓</span>':""}</p>

    <div class="card lesson-notes">
      <h3 style="color:var(--navy);margin-bottom:10px">📖 Notes</h3>
      ${m.notes.map(n=>`<p>${esc(n)}</p>`).join("")}
      <div class="key-points">
        <h4>🔑 Key points</h4>
        <ul>${m.points.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>
      </div>
      ${c.id==="portal" && m.id==="p1" ? `<p><a class="btn btn-primary btn-sm" href="#/simulator">🖥️ Try it on the simulator →</a></p>`:""}
    </div>

    <div class="quiz-box" id="quiz-box">
      <h3>❓ Module Quiz</h3>
      <p class="small">Score at least 60% to mark this module complete. You can retake it anytime.</p>
      ${qs?`<p class="small">Last attempt: <b>${qs.score}/${qs.total}</b> on ${qs.date}</p>`:""}
      <div id="quiz-body">
        ${m.quiz.map((q,qi)=>`
          <div class="quiz-q" data-q="${qi}">
            <div class="q-text"><span class="qn">Q${qi+1}.</span>${esc(q.q)}</div>
            ${q.options.map((o,oi)=>`<label class="opt" data-opt="${oi}"><input type="radio" name="q${qi}" value="${oi}" class="hidden"> ${esc(o)}</label>`).join("")}
            <div class="explain hidden" id="exp-${qi}"></div>
          </div>`).join("")}
        <div class="flex mt">
          <button class="btn btn-navy" id="quiz-submit">Submit Quiz</button>
          <button class="btn btn-ghost hidden" id="quiz-retry">↻ Retake Quiz</button>
        </div>
        <div id="quiz-result"></div>
      </div>
    </div>

    <div class="flex mt" style="justify-content:space-between">
      ${prev?`<a class="btn btn-ghost" href="#/lesson/${c.id}/${prev.id}">← ${esc(prev.title)}</a>`:`<span></span>`}
      ${next?`<a class="btn btn-navy" href="#/lesson/${c.id}/${next.id}">${esc(next.title)} →</a>`:`<a class="btn btn-primary" href="#/exam">Take the Mock Exam →</a>`}
    </div>
  </div></section>`;
}

function bindLesson(courseId, moduleId){
  const m = findModule(courseId, moduleId);
  if(!m) return;
  const selections = {};
  document.querySelectorAll(".quiz-q .opt").forEach(opt => {
    opt.addEventListener("click", () => {
      const qEl = opt.closest(".quiz-q");
      const qi = parseInt(qEl.dataset.q,10);
      selections[qi] = parseInt(opt.dataset.opt,10);
      qEl.querySelectorAll(".opt").forEach(o=>o.classList.remove("selected"));
      opt.classList.add("selected");
    });
  });
  const submitBtn = document.getElementById("quiz-submit");
  const retryBtn = document.getElementById("quiz-retry");
  if(submitBtn) submitBtn.addEventListener("click", () => {
    let score = 0;
    m.quiz.forEach((q,qi) => {
      const qEl = document.querySelector(`.quiz-q[data-q="${qi}"]`);
      const sel = selections[qi];
      qEl.querySelectorAll(".opt").forEach(o => {
        const oi = parseInt(o.dataset.opt,10);
        if(oi === q.answer) o.classList.add("correct");
        else if(oi === sel) o.classList.add("wrong");
        o.style.pointerEvents = "none";
      });
      const exp = document.getElementById("exp-"+qi);
      exp.classList.remove("hidden");
      exp.innerHTML = (sel === q.answer ? "✅ Correct. " : "❌ Not quite. ") + esc(q.explain);
      if(sel === q.answer) score++;
    });
    const passed = score / m.quiz.length >= 0.6;
    DB.progress.quizScores[m.id] = { score, total: m.quiz.length, passed, date: todayStr() };
    if(passed && !DB.progress.completedModules.includes(m.id)) DB.progress.completedModules.push(m.id);
    save();
    const res = document.getElementById("quiz-result");
    res.innerHTML = `<div class="quiz-result ${passed?"pass":"fail"}">
      ${passed ? `🎉 You scored ${score}/${m.quiz.length} — module marked complete!` : `You scored ${score}/${m.quiz.length}. Score at least 60% to complete this module — review the notes and try again.`}
    </div>`;
    submitBtn.classList.add("hidden");
    retryBtn.classList.remove("hidden");
  });
  if(retryBtn) retryBtn.addEventListener("click", () => { route(); });
}

/* ---------------- EXAM ---------------- */
const EXAM = {
  questions: [], answers: {}, marked: {}, visited: {}, current: 0,
  secondsLeft: 180*60, timerId: null, submitted: false, result: null
};
function stopExamTimer(){ if(EXAM.timerId){ clearInterval(EXAM.timerId); EXAM.timerId = null; } }

function vExamSetup(){
  const best = DB.progress.examBest;
  const attempts = DB.progress.examAttempts.length;
  return `<section class="section"><div class="container" style="max-width:860px">
    <h2>🎓 GST Mock Exam</h2>
    <p class="sub">A full-length practice exam modelled on professional GST assessments.</p>
    <div class="card">
      <h3 style="color:var(--navy);margin-bottom:12px">Exam pattern</h3>
      <table class="sim-table">
        <tbody>
          <tr><td style="width:240px"><b>Total questions</b></td><td>${EXAM_BANK.length} MCQs</td></tr>
          <tr><td><b>Duration</b></td><td>180 minutes (3 hours)</td></tr>
          <tr><td><b>Marking</b></td><td>+1 for correct · −0.33 for wrong · 0 for skipped</td></tr>
          <tr><td><b>Pass mark</b></td><td>50%</td></tr>
          <tr><td><b>Palette</b></td><td>Answered (green) · Not answered (red) · Marked for review (purple) · Not visited (grey)</td></tr>
        </tbody>
      </table>
      ${best?`<div class="sim-alert ${best.passed?"success":"warn"} mt">Your best score: <b>${best.score}/${best.total}</b> (${best.pct}%) — ${best.passed?"Passed ✅":"Not passed yet"} · ${attempts} attempt(s) so far.</div>`:""}
      <div class="flex mt">
        <button class="btn btn-primary" id="exam-start">▶ Start Exam</button>
        ${best && best.passed ? `<a class="btn btn-outline" href="#/certificate">🏆 View Certificate</a>`:""}
        <a class="btn btn-ghost" href="#/progress">View Progress</a>
      </div>
      <p class="small mt">Tip: finish the courses first — the exam covers every topic in them. The timer starts when you click Start.</p>
    </div>
  </div></section>`;
}
function bindExamSetup(){
  const b = document.getElementById("exam-start");
  if(b) b.addEventListener("click", () => {
    EXAM.questions = shuffle(EXAM_BANK);
    EXAM.answers = {}; EXAM.marked = {}; EXAM.visited = {0:true};
    EXAM.current = 0; EXAM.secondsLeft = 180*60; EXAM.submitted = false; EXAM.result = null;
    location.hash = "#/exam/run";
  });
}

function fmtTime(s){
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
}

function vExamRun(){
  if(!EXAM.questions.length) return `<section class="section"><div class="container"><h2>No exam in progress</h2><p><a href="#/exam">← Go to exam setup</a></p></div></section>`;
  const q = EXAM.questions[EXAM.current];
  const total = EXAM.questions.length;
  const answered = Object.keys(EXAM.answers).length;
  return `<div class="exam-shell">
    <div class="exam-topbar">
      <b>🎓 GST Mock Exam</b>
      <span>Question ${EXAM.current+1} of ${total}</span>
      <span>Answered: ${answered}</span>
      <span class="timer" id="exam-timer">${fmtTime(EXAM.secondsLeft)}</span>
    </div>
    <div class="exam-grid">
      <div>
        <div class="exam-question">
          <div class="q-meta">Question ${EXAM.current+1} · Topic: ${esc(q.topic)} · Marks: +1 / −0.33</div>
          <div class="q-text">${esc(q.q)}</div>
          ${q.options.map((o,oi)=>`<label class="opt ${EXAM.answers[EXAM.current]===oi?"selected":""}" data-opt="${oi}"><input type="radio" name="eq" class="hidden"> ${String.fromCharCode(65+oi)}. ${esc(o)}</label>`).join("")}
        </div>
        <div class="exam-nav">
          <button class="btn btn-navy" id="ex-save-next">Save & Next</button>
          <button class="btn btn-ghost" id="ex-mark">🔖 Mark for Review</button>
          <button class="btn btn-ghost" id="ex-clear">Clear Response</button>
          <button class="btn btn-ghost" id="ex-prev" ${EXAM.current===0?"disabled":""}>← Previous</button>
          <button class="btn btn-danger" id="ex-submit" style="margin-left:auto">Submit Exam</button>
        </div>
      </div>
      <div class="palette">
        <h4>Question Palette</h4>
        <div class="palette-grid">
          ${EXAM.questions.map((_,i)=>{
            let cls = "pal-btn";
            const a = EXAM.answers[i] !== undefined, mk = EXAM.marked[i], vis = EXAM.visited[i];
            if(a && mk) cls += " answered-marked";
            else if(a) cls += " answered";
            else if(mk) cls += " marked";
            else if(vis) cls += " not-answered";
            if(i===EXAM.current) cls += " current";
            return `<button class="${cls}" data-pal="${i}">${i+1}</button>`;
          }).join("")}
        </div>
        <div class="legend">
          <span><i style="background:var(--green-2)"></i>Answered</span>
          <span><i style="background:var(--red)"></i>Not answered</span>
          <span><i style="background:var(--purple)"></i>Marked</span>
          <span><i style="background:#f3f4f6;border:1px solid var(--line)"></i>Not visited</span>
        </div>
      </div>
    </div>
  </div>`;
}

function bindExamRun(){
  if(!EXAM.questions.length) return;
  stopExamTimer();
  EXAM.timerId = setInterval(() => {
    EXAM.secondsLeft--;
    const t = document.getElementById("exam-timer");
    if(t){ t.textContent = fmtTime(Math.max(0,EXAM.secondsLeft)); if(EXAM.secondsLeft <= 300) t.classList.add("low"); }
    if(EXAM.secondsLeft <= 0){ submitExam(true); }
  }, 1000);

  document.querySelectorAll(".exam-question .opt").forEach(opt => {
    opt.addEventListener("click", () => {
      EXAM.answers[EXAM.current] = parseInt(opt.dataset.opt,10);
      document.querySelectorAll(".exam-question .opt").forEach(o=>o.classList.remove("selected"));
      opt.classList.add("selected");
    });
  });
  document.querySelectorAll("[data-pal]").forEach(b => b.addEventListener("click", () => {
    EXAM.current = parseInt(b.dataset.pal,10);
    EXAM.visited[EXAM.current] = true;
    route();
  }));
  const saveNext = document.getElementById("ex-save-next");
  if(saveNext) saveNext.addEventListener("click", () => {
    if(EXAM.current < EXAM.questions.length-1){ EXAM.current++; EXAM.visited[EXAM.current]=true; route(); }
  });
  const prev = document.getElementById("ex-prev");
  if(prev) prev.addEventListener("click", () => { if(EXAM.current>0){ EXAM.current--; route(); } });
  const mark = document.getElementById("ex-mark");
  if(mark) mark.addEventListener("click", () => {
    EXAM.marked[EXAM.current] = !EXAM.marked[EXAM.current];
    if(EXAM.current < EXAM.questions.length-1){ EXAM.current++; EXAM.visited[EXAM.current]=true; }
    route();
  });
  const clear = document.getElementById("ex-clear");
  if(clear) clear.addEventListener("click", () => { delete EXAM.answers[EXAM.current]; route(); });
  const submit = document.getElementById("ex-submit");
  if(submit) submit.addEventListener("click", () => {
    const unanswered = EXAM.questions.length - Object.keys(EXAM.answers).length;
    if(confirm(`Submit the exam?\n\n${unanswered} question(s) are unanswered.`)) submitExam(false);
  });
}

function submitExam(auto){
  if(EXAM.submitted) return;
  EXAM.submitted = true;
  stopExamTimer();
  let correct = 0, wrong = 0, skipped = 0;
  const topicStats = {};
  EXAM.questions.forEach((q,i) => {
    const sel = EXAM.answers[i];
    if(!topicStats[q.topic]) topicStats[q.topic] = { correct:0, total:0 };
    topicStats[q.topic].total++;
    if(sel === undefined) skipped++;
    else if(sel === q.answer){ correct++; topicStats[q.topic].correct++; }
    else wrong++;
  });
  const score = Math.round((correct - 0.33*wrong) * 100) / 100;
  const pct = Math.round(correct / EXAM.questions.length * 100);
  const passed = pct >= 50;
  EXAM.result = { correct, wrong, skipped, score, pct, passed, auto, date: todayStr(), topicStats, answers: {...EXAM.answers} };
  DB.progress.examAttempts.push({ score: correct, total: EXAM.questions.length, passed, date: todayStr() });
  if(!DB.progress.examBest || correct > DB.progress.examBest.score){
    DB.progress.examBest = { score: correct, total: EXAM.questions.length, passed, pct, date: todayStr() };
  }
  save();
  location.hash = "#/exam/result";
}

function vExamResult(){
  const r = EXAM.result;
  if(!r) return `<section class="section"><div class="container"><h2>No result available</h2><p><a href="#/exam">← Go to exam setup</a></p></div></section>`;
  const topics = Object.entries(r.topicStats).sort((a,b)=> (a[1].correct/a[1].total) - (b[1].correct/b[1].total));
  return `<section class="section"><div class="container">
    <h2>${r.passed ? "🎉 Congratulations — You Passed!" : "📝 Exam Result"}</h2>
    <p class="sub">${r.auto ? "Time expired — your exam was auto-submitted. " : ""}Here is your performance breakdown.</p>
    <div class="result-grid">
      <div class="result-card"><b>${r.correct}/${EXAM.questions.length}</b><span>Correct (${r.pct}%)</span></div>
      <div class="result-card"><b>${r.wrong}</b><span>Wrong (−0.33 each)</span></div>
      <div class="result-card"><b>${r.skipped}</b><span>Skipped</span></div>
      <div class="result-card"><b>${r.score}</b><span>Marks scored</span></div>
    </div>
    <div class="flex mb">
      ${r.passed ? `<a class="btn btn-primary" href="#/certificate">🏆 View Certificate</a>` : `<a class="btn btn-primary" href="#/exam">↻ Retake Exam</a>`}
      <a class="btn btn-outline" href="#/courses">Continue Learning</a>
      <a class="btn btn-ghost" href="#/simulator">Practice on Simulator</a>
    </div>
    <div class="card mb">
      <h3 style="color:var(--navy);margin-bottom:12px">Topic-wise analysis (weakest first)</h3>
      <table class="sim-table">
        <thead><tr><th>Topic</th><th class="num">Correct</th><th class="num">Total</th><th class="num">Accuracy</th></tr></thead>
        <tbody>${topics.map(([t,s])=>`<tr><td>${esc(t)}</td><td class="num">${s.correct}</td><td class="num">${s.total}</td><td class="num">${Math.round(s.correct/s.total*100)}%</td></tr>`).join("")}</tbody>
      </table>
    </div>
    <h3 style="color:var(--navy);margin:20px 0 12px">Answer review</h3>
    ${EXAM.questions.map((q,i)=>{
      const sel = r.answers[i];
      const ok = sel === q.answer;
      return `<div class="review-item">
        <div><b>Q${i+1}.</b> ${esc(q.q)} <span class="small">(${esc(q.topic)})</span></div>
        <div class="${sel===undefined?"small":ok?"correct":"wrong"}">${sel===undefined?"Skipped. ":ok?"✅ Correct. ":"❌ Wrong. "}Correct answer: <b>${String.fromCharCode(65+q.answer)}. ${esc(q.options[q.answer])}</b>${sel!==undefined && !ok?` · Your answer: ${String.fromCharCode(65+sel)}. ${esc(q.options[sel])}`:""}</div>
      </div>`;
    }).join("")}
  </div></section>`;
}

/* ---------------- CERTIFICATE ---------------- */
function vCertificate(){
  const best = DB.progress.examBest;
  if(!best || !best.passed){
    return `<section class="section"><div class="container" style="max-width:700px">
      <h2>🏆 Certificate</h2>
      <p class="sub">Pass the mock exam (50% or more) to earn your certificate.</p>
      <div class="card"><p>You have not passed the exam yet${best?` — your best score is ${best.score}/${best.total}.`:""}</p>
      <p class="mt"><a class="btn btn-primary" href="#/exam">Take the Mock Exam →</a></p></div>
    </div></section>`;
  }
  const verifyId = "GSTSIM-" + String(best.date).replace(/\D/g,"") + "-" + best.score;
  return `<section class="section"><div class="container">
    <div class="certificate">
      <div style="font-size:44px">🎓</div>
      <h1>Certificate of Completion</h1>
      <p>This is to certify that</p>
      <div class="cert-name">GSTSim Learner</div>
      <p>has successfully completed the <b>GST Mock Exam</b> on the GSTSim practice platform with a score of <b>${best.score}/${best.total} (${best.pct}%)</b> on ${best.date}.</p>
      <p class="small mt">Verification ID: <span class="mono">${verifyId}</span> · Issued by GSTSim (educational simulator — not a government certificate)</p>
    </div>
    <div style="text-align:center"><button class="btn btn-navy" onclick="window.print()">🖨️ Print Certificate</button>
    <a class="btn btn-ghost" href="#/exam">Retake Exam</a></div>
  </div></section>`;
}

/* ---------------- PROGRESS ---------------- */
function vProgress(){
  const totalModules = COURSES.reduce((a,c)=>a+c.modules.length,0);
  const done = DB.progress.completedModules.length;
  const best = DB.progress.examBest;
  const attempts = DB.progress.examAttempts;
  const quizDone = Object.keys(DB.progress.quizScores).length;
  return `<section class="section"><div class="container">
    <h2>📈 My Progress</h2>
    <p class="sub">Saved in your browser — no account needed.</p>
    <div class="progress-summary">
      <div class="result-card"><b>${done}/${totalModules}</b><span>Modules completed</span></div>
      <div class="result-card"><b>${quizDone}</b><span>Quizzes attempted</span></div>
      <div class="result-card"><b>${attempts.length}</b><span>Exam attempts</span></div>
      <div class="result-card"><b>${best?best.score+"/"+best.total:"—"}</b><span>Best exam score</span></div>
    </div>
    ${COURSES.map(c=>{
      const pr = courseProgress(c);
      return `<div class="card mb">
        <div class="flex-between"><h3 style="color:var(--navy)">${c.icon} ${esc(c.title)}</h3><span class="progress-label">${pr.done}/${pr.total} (${pr.pct}%)</span></div>
        <div class="progress-bar mt"><i style="width:${pr.pct}%"></i></div>
        <p class="mt"><a class="btn btn-navy btn-sm" href="#/course/${c.id}">Continue →</a></p>
      </div>`;
    }).join("")}
    ${attempts.length?`<div class="card mb"><h3 style="color:var(--navy);margin-bottom:10px">Exam history</h3>
      <table class="sim-table"><thead><tr><th>Date</th><th class="num">Score</th><th>Result</th></tr></thead>
      <tbody>${attempts.slice().reverse().map(a=>`<tr><td>${a.date}</td><td class="num">${a.score}/${a.total}</td><td><span class="tag ${a.passed?"tag-green":"tag-red"}">${a.passed?"Passed":"Failed"}</span></td></tr>`).join("")}</tbody></table></div>`:""}
    <div class="card">
      <h3 style="color:var(--navy);margin-bottom:8px">Reset</h3>
      <p class="small mb">Clear all progress, quiz scores and exam history stored in this browser.</p>
      <button class="btn btn-danger btn-sm" id="reset-progress">🗑️ Reset all progress</button>
    </div>
  </div></section>`;
}
function bindProgress(){
  const b = document.getElementById("reset-progress");
  if(b) b.addEventListener("click", () => {
    if(confirm("Reset ALL progress (courses, quizzes, exam history)? Simulator data is kept.")){
      DB.progress = clone(DEFAULT_STATE.progress);
      save(); route();
    }
  });
}

/* ---------------- permanent privacy & simulation notice popup ---------------- */
let privacyPopupOpen = false;

function hasAckPrivacyNotice(){
  try{ return sessionStorage.getItem("gstsim_notice_ack") === "1"; }catch(e){ return false; }
}
function markAckPrivacyNotice(){
  try{ sessionStorage.setItem("gstsim_notice_ack", "1"); }catch(e){}
}

function renderPrivacyNotice(){
  const root = document.getElementById("privacy-notice-root");
  if(!root) return;
  root.innerHTML = `
    ${privacyPopupOpen ? `
    <div class="privacy-overlay" id="privacy-notice-overlay" role="dialog" aria-modal="true" aria-labelledby="privacy-notice-title">
      <div class="privacy-modal">
        <div class="privacy-head">
          <div>
            <span class="privacy-head-eyebrow">Permanent Website Notice</span>
            <h2 id="privacy-notice-title">DATA PRIVACY &amp; EDUCATIONAL SIMULATION NOTICE</h2>
          </div>
          <button type="button" class="privacy-close" id="privacy-close-x" aria-label="Minimize notice">&times;</button>
        </div>
        <div class="privacy-body">
          <p class="privacy-intro">This website is an independent GST educational simulation platform developed exclusively for students, teachers and academic institutions.</p>
          <ol class="privacy-list">
            <li>This platform is not connected to GSTN, CBIC or the Government of India.</li>
            <li>No information entered into simulated GST forms is submitted to the official GST Portal.</li>
            <li>No actual GST registration, return filing, tax payment or e-invoice generation takes place.</li>
            <li>Students must use fictional GSTINs, PAN numbers, business details and sample financial data.</li>
            <li>Practice records are used exclusively for educational purposes.</li>
            <li>This platform does not request official GST Portal login credentials, passwords or OTPs.</li>
          </ol>
          <div class="privacy-important">
            <strong>Important:</strong> This is a practice environment, not an official government service.
          </div>
          <div class="privacy-actions">
            <button type="button" class="privacy-ack-btn" id="privacy-ack-btn">I Understand — Continue to Practice Portal</button>
          </div>
        </div>
      </div>
    </div>` : ""}
    <button type="button" class="privacy-float-pill" id="privacy-float-pill" title="Permanent Website Notice: Click to view Data Privacy & Educational Simulation Notice">
      <span class="privacy-float-dot" aria-hidden="true"></span>
      <span>🛡️ Permanent Notice: Educational Simulation</span>
    </button>
  `;

  const ackBtn = document.getElementById("privacy-ack-btn");
  if(ackBtn) ackBtn.addEventListener("click", closePrivacyNotice);
  const closeX = document.getElementById("privacy-close-x");
  if(closeX) closeX.addEventListener("click", closePrivacyNotice);
  const pill = document.getElementById("privacy-float-pill");
  if(pill) pill.addEventListener("click", openPrivacyNotice);
}

function openPrivacyNotice(){
  privacyPopupOpen = true;
  renderPrivacyNotice();
}

function closePrivacyNotice(){
  markAckPrivacyNotice();
  privacyPopupOpen = false;
  renderPrivacyNotice();
}

function initPrivacyNotice(){
  const topBtn = document.getElementById("open-privacy-notice");
  if(topBtn) topBtn.addEventListener("click", openPrivacyNotice);
  document.addEventListener("keydown", e => {
    if(e.key === "Escape" && privacyPopupOpen) closePrivacyNotice();
  });
  privacyPopupOpen = !hasAckPrivacyNotice();
  renderPrivacyNotice();
}

/* ---------------- boot ---------------- */
route();
initPrivacyNotice();
