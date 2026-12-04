/* ============================================================
   GSTSim store — localStorage-backed state for progress,
   simulator data and exam results.
   ============================================================ */

const STORE_KEY = "gstsim_v1";

/* Deep-clone helper with fallback for older browsers */
function clone(obj){
  if(typeof structuredClone === "function") return structuredClone(obj);
  return JSON.parse(JSON.stringify(obj));
}

const DEFAULT_STATE = {
  progress: {
    completedModules: [],        // ["p1","l3",...]
    quizScores: {},              // moduleId -> {score, total, passed, date}
    examAttempts: [],            // [{score,total,passed,date}]
    examBest: null               // {score,total,passed,date}
  },
  sim: {
    loggedIn: false,
    taxpayer: {
      gstin: "33ABCDE1234F1Z5",
      legalName: "Malabar Spice Traders",
      tradeName: "Malabar Spice Traders",
      pan: "ABCDE1234F",
      state: "Tamil Nadu",
      stateCode: "33",
      address: "14, Market Street, Salem, Tamil Nadu 636001",
      mobile: "9876543210",
      email: "accounts@malabarspice.example",
      regDate: "01/07/2017",
      filingType: "Monthly"      // or "QRMP" / "Composition"
    },
    period: currentPeriod(),     // {month: 11, year: 2025}
    invoices: [],                // sales invoices reported in GSTR-1
    purchases: [],               // purchase invoices (for ITC)
    filedReturns: [],            // {form, period, arn, date, status, amount}
    ewaybills: [],               // {no, invoiceNo, date, from, to, vehicle, status}
    einvoices: [],               // {irn, invoiceNo, date, ackNo, status}
    challans: [],                // {cpin, amount, date, status, heads}
    ledger: { cash: 0, itc: 0, liability: 0 },
    ledgerTxns: [],              // {date, type, desc, amount, balance}
    registrations: [],           // {trn, arn, gstin, date, status, legalName}
    gstr1Filed: {},              // periodKey -> {arn, date}
    gstr3bFiled: {},             // periodKey -> {arn, date}
    gstr3bOverride: {},          // periodKey -> manually confirmed Table 3.1 values
    itcReversed: {},             // periodKey -> ITC reversed amount (Table 4)
    gstr9Filed: {},              // fyKey -> {arn, date}
    gstr4Filed: {},              // fyKey -> {arn, date}
    cmp08Filed: {},              // quarterKey -> {arn, date}
    rcmPurchases: [],            // {id, date, supplier, value, rate, tax}
    refunds: [],                 // {arn, reason, amount, period, date, status}
    grievances: [],              // {ticketNo, category, subject, date, status}
    notices: [],                 // {refNo, form, description, date, status, reply}
    hsnSummary: [],              // {id, periodKey, hsn, desc, uqc, qty, value, rate, igst, cgst, sgst}
    docsIssued: []               // {id, periodKey, nature, srFrom, srTo, total, cancelled}
  }
};

function currentPeriod(){
  const d = new Date();
  // Default to the previous month (the one you'd be filing for)
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return { month: prev.getMonth() + 1, year: prev.getFullYear() };
}

function periodKey(p){ return p.year + "-" + String(p.month).padStart(2,"0"); }
function periodLabel(p){
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  return months[p.month-1] + " " + p.year;
}

let DB = load();

function load(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return clone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    // Shallow-merge with defaults so new fields always exist
    const merged = clone(DEFAULT_STATE);
    merged.progress = Object.assign(merged.progress, parsed.progress || {});
    merged.sim = Object.assign(merged.sim, parsed.sim || {});
    merged.sim.taxpayer = Object.assign(clone(DEFAULT_STATE.sim.taxpayer), (parsed.sim||{}).taxpayer || {});
    merged.sim.ledger = Object.assign(clone(DEFAULT_STATE.sim.ledger), (parsed.sim||{}).ledger || {});
    return merged;
  }catch(e){
    return clone(DEFAULT_STATE);
  }
}

function save(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(DB)); }catch(e){}
}

function resetAll(){
  DB = clone(DEFAULT_STATE);
  save();
}

function resetSim(){
  const keepProgress = DB.progress;
  DB = clone(DEFAULT_STATE);
  DB.progress = keepProgress;
  save();
}

/* ---------- helpers ---------- */
function uid(prefix){
  return (prefix || "ID") + "-" + Math.random().toString(36).slice(2,9).toUpperCase();
}
function todayStr(){
  const d = new Date();
  return String(d.getDate()).padStart(2,"0") + "/" + String(d.getMonth()+1).padStart(2,"0") + "/" + d.getFullYear();
}
function nowTimeStr(){
  const d = new Date();
  return String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0") + ":" + String(d.getSeconds()).padStart(2,"0");
}
function inr(n){
  return "₹" + Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits:2});
}
function num(n){ return Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits:2}); }
function esc(s){
  return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
