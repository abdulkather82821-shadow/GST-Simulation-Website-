/* ============================================================
   GSTSim — GST Portal Simulator (portal-style UI)
   A practice replica of the GST portal workflow:
   home, login, dashboard, File Returns, GSTR-1, GSTR-3B,
   e-Way Bill, e-Invoice, challan payments, ledgers, RCM,
   registration, filing status.
   EDUCATIONAL SIMULATION ONLY — nothing is filed with the
   Government. All data stays in the browser.
   ============================================================ */

const Simulator = (() => {
  let view = "home";                // current sub-view
  let gstr1Tab = "B2B";             // active GSTR-1 table
  let gstr1SubTab = "taxpayer";     // Uploaded by Taxpayer / Receiver / ...
  let showInvForm = false;          // ADD DETAILS form visibility
  let editingInvId = null;          // invoice being edited
  let otpCallback = null;           // pending OTP action
  let modalHtml = "";
  let regStep = 1;                  // registration wizard step
  let regData = {};                 // registration wizard temp data
  let regTab = "new";               // new | trn
  let challanTab = "create";        // create | saved | history
  let returnsInfoDismissed = false;
  let profileTab = "notices";       // notices | saved

  const STATES = ["Andhra Pradesh","Assam","Bihar","Chhattisgarh","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu & Kashmir","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Odisha","Punjab","Rajasthan","Tamil Nadu","Telangana","Uttar Pradesh","Uttarakhand","West Bengal","Other State"];
  const RATES = [0,5,12,18,28];
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const PROTECTED = ["dashboard","returns","gstr1","gstr3b","annual","ewaybill","einvoice","payments","ledgers","rcm","filingstatus"];

  /* ---------------- utilities ---------------- */
  function arn(){ return "AA" + String(Date.now()).slice(-13); }
  function ewayNo(){ return String(Math.floor(100000000000 + Math.random()*900000000000)); }
  function irn(){ return Array.from({length:64},()=> "0123456789abcdef"[Math.floor(Math.random()*16)]).join(""); }
  function cpin(){ return "CPIN" + String(Date.now()).slice(-10); }
  function periodInvoices(p){
    const k = periodKey(p);
    return DB.sim.invoices.filter(i => i.periodKey === k);
  }
  function taxSplit(value, rate, inter){
    const tax = value * rate / 100;
    if(inter) return { cgst:0, sgst:0, igst:tax, total:tax };
    return { cgst:tax/2, sgst:tax/2, igst:0, total:tax };
  }
  function gstr1Summary(p){
    const invs = periodInvoices(p);
    const sum = { B2B:{v:0,t:0,n:0,cgst:0,sgst:0,igst:0}, "B2C-L":{v:0,t:0,n:0,cgst:0,sgst:0,igst:0}, "B2C-S":{v:0,t:0,n:0,cgst:0,sgst:0,igst:0}, EXP:{v:0,t:0,n:0,cgst:0,sgst:0,igst:0}, CDN:{v:0,t:0,n:0,cgst:0,sgst:0,igst:0}, CDNR:{v:0,t:0,n:0,cgst:0,sgst:0,igst:0} };
    invs.forEach(i => { const s = sum[i.type]; if(s){ s.v += i.value; s.t += i.total; s.n++; s.cgst += i.cgst||0; s.sgst += i.sgst||0; s.igst += i.igst||0; } });
    return sum;
  }
  function gstr3bCalc(p){
    const s = gstr1Summary(p);
    const k = periodKey(p);
    const ov = DB.sim.gstr3bOverride[k];
    let outwardValue = s.B2B.v + s["B2C-L"].v + s["B2C-S"].v + s.EXP.v + s.CDN.v + s.CDNR.v;
    let outwardTax = s.B2B.t + s["B2C-L"].t + s["B2C-S"].t + s.EXP.t + s.CDN.t + s.CDNR.t;
    let cgst = s.B2B.cgst + s["B2C-L"].cgst + s["B2C-S"].cgst + s.EXP.cgst + s.CDN.cgst + s.CDNR.cgst;
    let sgst = s.B2B.sgst + s["B2C-L"].sgst + s["B2C-S"].sgst + s.EXP.sgst + s.CDN.sgst + s.CDNR.sgst;
    let igst = s.B2B.igst + s["B2C-L"].igst + s["B2C-S"].igst + s.EXP.igst + s.CDN.igst + s.CDNR.igst;
    if(ov){ outwardValue = ov.outwardValue; outwardTax = ov.outwardTax; cgst = ov.cgst; sgst = ov.sgst; igst = ov.igst; }
    const rcm = DB.sim.rcmPurchases.filter(r => r.periodKey === k);
    const rcmTax = rcm.reduce((a,r)=>a+r.tax,0);
    const rcmValue = rcm.reduce((a,r)=>a+r.value,0);
    const liability = outwardTax + rcmTax;
    const itcAvailable = DB.sim.purchases.filter(x=>x.periodKey===k).reduce((a,x)=>a+x.tax,0) + rcmTax;
    const itcReversed = DB.sim.itcReversed[k] || 0;
    const netItc = Math.max(0, itcAvailable - itcReversed);
    const netPayable = Math.max(0, liability - netItc);
    const due = new Date(p.year, p.month, 20);
    const today = new Date(); today.setHours(0,0,0,0);
    let daysLate = 0;
    if(today > due) daysLate = Math.floor((today - due) / 86400000);
    const interest = netPayable * 0.18 * daysLate / 365;
    const lateFee = daysLate > 0 ? Math.min(10000, 50 * daysLate) : 0;
    return { outwardValue, outwardTax, cgst, sgst, igst, rcmTax, rcmValue, liability, itcAvailable, itcReversed, netItc, netPayable, daysLate, interest, lateFee, totalPayable: netPayable + interest + lateFee, overridden: !!ov };
  }
  function addTxn(type, desc, amount){
    DB.sim.ledgerTxns.unshift({ date: todayStr(), time: nowTimeStr(), type, desc, amount });
    if(DB.sim.ledgerTxns.length > 200) DB.sim.ledgerTxns.length = 200;
  }
  function dueDateStr(p, day){
    const d = new Date(p.year, p.month, day);
    return d.toLocaleDateString("en-IN", {day:"2-digit", month:"short", year:"numeric"});
  }
  function fyOf(p){ return p.month >= 4 ? p.year : p.year - 1; }
  function fyLabel(p){ const y = fyOf(p); return y + "-" + String(y+1).slice(2); }
  function quarterOf(p){ const m = p.month; return (m>=4&&m<=6)?1:(m>=7&&m<=9)?2:(m>=10&&m<=12)?3:4; }
  function fyOptions(){
    const now = new Date();
    const cur = fyOf({month: now.getMonth()+1, year: now.getFullYear()});
    const sel = fyOf(DB.sim.period);
    let out = "";
    for(let y = cur; y >= cur-2; y--){
      out += `<option value="${y}" ${y===sel?"selected":""}>${y}-${String(y+1).slice(2)}</option>`;
    }
    return out;
  }
  function downloadCSV(filename, rows){
    const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], {type:"text/csv"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  }
  function numWords(n){
    n = Math.round(n);
    if(n === 0) return "Zero";
    const ones = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
    const tens = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
    const two = x => x < 20 ? ones[x] : tens[Math.floor(x/10)] + (x%10 ? " " + ones[x%10] : "");
    const three = x => (x>=100 ? ones[Math.floor(x/100)] + " Hundred" + (x%100 ? " " : "") : "") + (x%100 ? two(x%100) : "");
    let out = "";
    const cr = Math.floor(n/10000000); n %= 10000000;
    const lk = Math.floor(n/100000); n %= 100000;
    const th = Math.floor(n/1000); n %= 1000;
    if(cr) out += two(cr) + " Crore ";
    if(lk) out += two(lk) + " Lakh ";
    if(th) out += two(th) + " Thousand ";
    if(n) out += three(n);
    return out.trim();
  }
  function parsePeriodKey(k){ const [y,m] = k.split("-").map(Number); return { month:m, year:y }; }
  function irnForInvoice(invNo){
    const e = DB.sim.einvoices.find(x => x.invoiceNo === invNo && x.status === "Active");
    return e ? { irn: e.irn, date: e.date } : null;
  }

  /* ---------------- OTP modal ---------------- */
  function askOtp(title, onOk){
    otpCallback = onOk;
    modalHtml = `
      <div class="modal-overlay" id="otp-overlay">
        <div class="modal">
          <div class="modal-head">🔐 ${esc(title)}</div>
          <div class="modal-body">
            <p class="small">A 6-digit OTP has been sent to your registered mobile <b>${esc(DB.sim.taxpayer.mobile)}</b> (simulated).</p>
            <div class="otp-box" id="otp-box">
              ${[0,1,2,3,4,5].map(i=>`<input maxlength="1" inputmode="numeric" data-i="${i}">`).join("")}
            </div>
            <p class="small" style="text-align:center">Demo mode: enter any 6 digits.</p>
            <div class="close-row">
              <button class="sim-btn light" id="otp-cancel">Cancel</button>
              <button class="sim-btn green" id="otp-verify">Verify & Continue</button>
            </div>
          </div>
        </div>
      </div>`;
    renderModal();
    const inputs = document.querySelectorAll("#otp-box input");
    inputs[0].focus();
    inputs.forEach((inp, idx) => {
      inp.addEventListener("input", () => {
        inp.value = inp.value.replace(/\D/g,"").slice(0,1);
        if(inp.value && idx < 5) inputs[idx+1].focus();
      });
      inp.addEventListener("keydown", e => {
        if(e.key === "Backspace" && !inp.value && idx > 0) inputs[idx-1].focus();
      });
    });
    document.getElementById("otp-cancel").onclick = () => { modalHtml=""; otpCallback=null; renderModal(); };
    document.getElementById("otp-verify").onclick = () => {
      const code = Array.from(inputs).map(i=>i.value).join("");
      if(code.length !== 6){ alert("Please enter the 6-digit OTP."); return; }
      modalHtml=""; const cb = otpCallback; otpCallback=null; renderModal();
      if(cb) cb();
    };
  }
  function showModal(html){
    modalHtml = html;
    renderModal();
    const close = document.getElementById("modal-close");
    if(close) close.onclick = () => { modalHtml=""; renderModal(); };
  }
  function renderModal(){
    let m = document.getElementById("sim-modal-root");
    if(!m){ m = document.createElement("div"); m.id = "sim-modal-root"; document.body.appendChild(m); }
    m.innerHTML = modalHtml;
  }

  /* ---------------- header & nav ---------------- */
  function headerHtml(loggedIn){
    const t = DB.sim.taxpayer;
    return `<div class="sim-header">
      <div class="sim-header-inner">
        <div class="sim-emblem">GST</div>
        <div class="sim-title">Goods and Services Tax<small>Government of India, States and Union Territories</small></div>
        <div class="sim-user">
          ${loggedIn
            ? `<span class="uname" id="sim-user-menu">👤 ${esc(t.legalName)} ▾</span><span class="sim-bell">🔔<i>0</i></span>`
            : `<button class="sim-login-btn" data-view="login">➜ Login</button>`}
        </div>
      </div>
    </div>`;
  }
  function navHtml(loggedIn){
    if(loggedIn){
      return `<div class="sim-nav"><div class="sim-nav-inner">
        <a href="#" data-view="home" class="${view==="home"?"active":""}">Home</a>
        <a href="#" data-view="dashboard" class="${view==="dashboard"?"active":""}">Dashboard</a>
        <div class="nav-drop"><button>Services ▾</button><div class="drop-menu">
          <a href="#" data-view="returns">File Returns</a>
          <a href="#" data-view="payments">Payments</a>
          <a href="#" data-view="ewaybill">e-Way Bill</a>
          <a href="#" data-view="einvoice">e-Invoice</a>
          <a href="#" data-view="registration">Registration</a>
          <a href="#" data-view="ledgers">Ledgers</a>
          <a href="#" data-view="rcm">Reverse Charge (RCM)</a>
          <a href="#" data-view="annual">Annual Return</a>
        </div></div>
        <a href="#" data-view="help">GST Law</a>
        <div class="nav-drop"><button>Downloads ▾</button><div class="drop-menu">
          <a href="#" data-view="filingstatus">Filing Status & Downloads</a>
        </div></div>
        <div class="nav-drop"><button>Search Taxpayer ▾</button><div class="drop-menu">
          <a href="#" id="search-taxpayer-link">Search Taxpayer</a>
        </div></div>
        <a href="#" data-view="help">Help and Taxpayer Facilities</a>
        <a href="#" data-view="einvoice">e-Invoice</a>
        <a href="#" data-view="home">News and Updates</a>
      </div></div>`;
    }
    return `<div class="sim-nav"><div class="sim-nav-inner">
      <a href="#" data-view="home" class="${view==="home"?"active":""}">Home</a>
      <div class="nav-drop"><button>Services ▾</button><div class="drop-menu">
        <a href="#" data-view="registration">Registration</a>
        <a href="#" data-view="payments">Payments</a>
        <a href="#" data-view="login">User Services</a>
        <a href="#" data-view="returns">Refunds</a>
      </div></div>
      <a href="#" data-view="help">GST Law</a>
      <div class="nav-drop"><button>Downloads ▾</button><div class="drop-menu">
        <a href="#" data-view="filingstatus">Downloads</a>
      </div></div>
      <div class="nav-drop"><button>Search Taxpayer ▾</button><div class="drop-menu">
        <a href="#" id="search-taxpayer-link">Search Taxpayer</a>
      </div></div>
      <div class="nav-drop"><button>Help ▾</button><div class="drop-menu">
        <a href="#" data-view="help">Help</a>
      </div></div>
      <a href="#" data-view="ewaybill">e-Way Bill System</a>
    </div></div>`;
  }
  function layout(content){
    const loggedIn = DB.sim.loggedIn;
    const showBanner = loggedIn || view !== "home";
    return `<div class="sim-shell">
      ${headerHtml(loggedIn)}
      ${navHtml(loggedIn)}
      ${showBanner?`<div class="sim-demo-banner">⚠ DEMO SITE — This portal is a simulation for educational purposes only. Data entered here is NOT submitted to the Government of India.</div>`:""}
      ${content}
      <div class="sim-footer">GSTSim Practice Portal — an educational simulation. Not affiliated with the Government of India, CBIC or GSTN. &nbsp;|&nbsp; <a href="#" id="sim-reset">Reset simulator data</a></div>
    </div>`;
  }
  function crumb(items){
    return `<div class="sim-crumb">${items.map((it,i)=> i<items.length-1 ? `<a href="#" data-view="${it[1]}">${it[0]}</a> ›` : esc(it[0])).join(" ")}</div>`;
  }

  /* ---------------- PUBLIC HOME (portal homepage) ---------------- */
  function vHome(){
    const news = [
      ["Advisory to Taxpayers on Improved GSTR-3B Return Filing Process","22/02/2018"],
      ["Advisory to Exporters for filing Table 6A of GSTR-1 on GST Portal","12/02/2018"],
      ["Advisory to the Exporters filing for Refund","12/02/2018"],
      ["Advisory for taxpayers on filing of GSTR-1 and GSTR-3B","05/02/2018"]
    ];
    const helpTopics = [
      ["How do I file GSTR-1, 2 and 3?","gstr1"],["How do I use a DSC?","help"],
      ["How do I add invoices using offline tool?","gstr1"],["How to offset liability from ledgers?","ledgers"],
      ["How can I use the Returns Offline tool?","returns"],["How do I register with GST?","registration"]
    ];
    return `
    ${!DB.sim.loggedIn?`<div class="sim-subnav"><div class="sim-subnav-inner">
      <a href="#" data-view="registration">Registration</a>
      <a href="#" data-view="payments">Payments</a>
      <a href="#" data-view="login">User Services</a>
      <a href="#" data-view="returns">Refunds</a>
    </div></div>`:""}
    <div class="sim-hero">
      <div class="hex" style="width:120px;height:120px;left:6%;top:20px;transform:rotate(30deg)"></div>
      <div class="hex" style="width:90px;height:90px;left:20%;top:55%;transform:rotate(30deg)"></div>
      <div class="hex" style="width:140px;height:140px;right:8%;top:15%;transform:rotate(30deg)"></div>
      <div class="hex" style="width:80px;height:80px;right:22%;top:60%;transform:rotate(30deg)"></div>
      <div class="hero-text">
        <h2>Practice GST Filing — Risk-Free</h2>
        <p>Learn GSTR-1, GSTR-3B, e-Way Bill and payments on a simulated portal.<br><b>For educational purposes only.</b></p>
        <p class="mt"><button class="sim-btn" style="background:#f5b301;border-color:#f5b301;color:#1a3a6b" data-view="login">Login to Practice →</button></p>
      </div>
    </div>
    <div class="sim-ticker">⚠ DEMO SITE — This portal is a simulation for educational purposes only. Data entered here is NOT submitted to the Government of India.</div>
    <div class="sim-page">
      <div class="dash-grid">
        <div>
          <h3 style="color:#1a3a6b;margin-bottom:10px">News &nbsp;|&nbsp; Updates &nbsp;|&nbsp; Events</h3>
          <div class="sim-card"><div class="sim-card-body news-list">
            ${news.map(n=>`<div class="small" style="color:#666;margin-top:8px">${n[1]}</div><a href="#" data-view="help">${n[0]}</a>`).join("")}
          </div></div>
        </div>
        <div>
          <h3 style="color:#1a3a6b;margin-bottom:10px">Popular help topics</h3>
          <div class="help-box">
            ${helpTopics.map(h=>`<a href="#" data-view="${h[1]}">➤ ${h[0]}</a>`).join("")}
          </div>
          <p class="small mt">▶ GST on YouTube (simulated link)</p>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- LOGIN ---------------- */
  function vLogin(){
    return `
    <div class="sim-page">
      <div class="login-wrap">
        <div class="login-head"><b>Login to GST Practice Portal</b><br><span style="font-size:12.5px;opacity:.85">Simulated login for learning</span></div>
        <div class="login-body">
          <form id="login-form">
            <div class="sim-field"><label>Username (GSTIN) <span class="req">*</span></label>
              <input name="gstin" value="${esc(DB.sim.taxpayer.gstin)}" required></div>
            <div class="sim-field"><label>Password <span class="req">*</span></label>
              <input name="password" type="password" required placeholder="Any password (demo)"></div>
            <button class="sim-btn" style="width:100%" type="submit">Login</button>
          </form>
          <div class="demo-hint">
            <b>Demo credentials:</b> GSTIN <span class="mono">${esc(DB.sim.taxpayer.gstin)}</span> · any password · any 6-digit OTP.<br>
            <span class="small">New here? Try the <a href="#/courses">courses</a> and <a href="#/exam">mock exam</a> without logging in.</span>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- DASHBOARD (Ledger Balance) ---------------- */
  function vDashboard(){
    const L = DB.sim.ledger;
    const p = DB.sim.period;
    const fy = fyOf(p);
    const fyInvs = DB.sim.invoices.filter(i => fyOf(parsePeriodKey(i.periodKey)) === fy);
    const fyTurnover = fyInvs.reduce((a,i)=>a+i.value,0);
    const t = DB.sim.taxpayer;
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Home","home"]])}
      <div class="dash-grid">
        <div>
          <div class="flex-between mb">
            <h3 style="color:#1a3a6b">Ledger Balance &nbsp;|&nbsp; ${todayStr()} <a href="#" id="ledger-download" style="font-size:13px">Download ⬇</a></h3>
          </div>
          <div class="sim-card"><div class="sim-card-body" style="padding:0">
            <table class="sim-table">
              <thead><tr><th></th><th class="num">IGST (₹)</th><th class="num">CGST (₹)</th><th class="num">SGST (₹)</th><th class="num">CESS (₹)</th></tr></thead>
              <tbody>
                <tr><td><b>Electronic Liability Register (Return related)</b></td><td class="num">${num(L.liability)}</td><td class="num">0</td><td class="num">0</td><td class="num">0</td></tr>
                <tr><td><b>Electronic Cash Ledger</b></td><td class="num">${num(L.cash)}</td><td class="num">0</td><td class="num">0</td><td class="num">0</td></tr>
                <tr><td><b>Electronic Credit Ledger</b></td><td class="num">${num(L.itc)}</td><td class="num">0</td><td class="num">0</td><td class="num">0</td></tr>
              </tbody>
            </table>
            <p class="small" style="padding:8px 12px">* Simulated view: balances are shown consolidated under IGST.</p>
          </div></div>
          <div class="flex mb">
            <button class="sim-btn" data-go="returns">File Returns ›</button>
            <button class="sim-btn" data-go="payments">Pay Tax ›</button>
          </div>
          <h4 style="color:#1a3a6b;margin:18px 0 8px">Annual Aggregate Turnover <span class="small">(includes all GSTINs of the related PAN)</span></h4>
          <div class="sim-card"><div class="sim-card-body" style="padding:0">
            <table class="sim-table">
              <thead><tr><th>Financial Year</th><th>Annual Aggregate Turnover</th></tr></thead>
              <tbody><tr><td>${fy}-${String(fy+1).slice(2)}</td><td>${fyTurnover>0 ? "Rs. " + num(fyTurnover) : "Upto Rs. 5 Cr*"}</td></tr></tbody>
            </table>
          </div></div>
          <p class="small"><i>In case of any discrepancy in the turnover displayed, please lodge your grievance (simulated).</i></p>
        </div>
        <div>
          <div class="sim-card"><div class="sim-card-body">
            <p><b>${esc(t.legalName)}</b><br><span class="mono">${esc(t.gstin)}</span></p>
            <p class="mt"><a href="#" id="view-profile">View Profile ⓘ</a></p>
          </div></div>
          <div class="sim-card">
            <div class="sim-tabs2" style="margin:0">
              <button data-ptab="notices" class="${profileTab==="notices"?"active":""}">Notices/Orders</button>
              <button data-ptab="saved" class="${profileTab==="saved"?"active":""}">Saved Forms</button>
            </div>
            <div class="sim-card-body">
              ${profileTab==="notices" ? `<p class="small">No record found</p>` : `<p class="small">No record found</p>`}
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- FILE RETURNS ---------------- */
  function vReturns(){
    const p = DB.sim.period, k = periodKey(p);
    const g1 = DB.sim.gstr1Filed[k], g3 = DB.sim.gstr3bFiled[k];
    const q = quarterOf(p);
    const retCard = (title, form, sub, body) => `
      <div class="ret-card">
        <div class="ret-card-head"><span class="t">${title}</span><span class="f">${form}${sub?`<small>${sub}</small>`:""}</span></div>
        <div class="ret-card-body">${body}</div>
      </div>`;
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Returns","returns"],["File Returns","returns"]])}
      <h2 class="sim-h1">File Returns</h2>
      <div class="sim-note">GSTR-2A can now be downloaded in excel/CSV format for your reference and use. Nil return for GSTR-1, GSTR-3B and CMP-08 can now be filed through SMS.</div>
      <div class="sim-card"><div class="sim-card-body">
        <form id="returns-form" class="sim-form" style="grid-template-columns:repeat(4,1fr)">
          <div class="sim-field"><label>GSTIN / Business <span class="req">•</span></label>
            <select disabled><option>${esc(DB.sim.taxpayer.gstin)} — ${esc(DB.sim.taxpayer.legalName)}</option></select></div>
          <div class="sim-field"><label>Financial Year <span class="req">•</span></label>
            <select name="fy">${fyOptions()}</select></div>
          <div class="sim-field"><label>Quarter <span class="req">•</span></label>
            <select name="quarter">${[1,2,3,4].map(n=>`<option value="${n}" ${n===q?"selected":""}>Quarter ${n} (${["Apr - Jun","Jul - Sep","Oct - Dec","Jan - Mar"][n-1]})</option>`).join("")}</select></div>
          <div class="sim-field"><label>Period <span class="req">•</span></label>
            <select name="month">${MONTHS.map((m,i)=>`<option value="${i+1}" ${i+1===p.month?"selected":""}>${m}</option>`).join("")}</select></div>
          <div class="full"><button class="sim-btn" type="submit" id="returns-search">Search</button>
          <span class="small" style="float:right;color:#c0392b">• Indicates Mandatory Fields</span></div>
        </form>
      </div></div>
      ${!returnsInfoDismissed?`<div class="sim-info"><span>ⓘ You have selected to file the return on monthly frequency. GSTR-1 and GSTR-3B shall be required to be filed for each month of the quarter.</span><a href="#" id="returns-info-close" style="font-weight:800">✕</a></div>`:""}
      <div class="returns-grid">
        ${retCard("Details of outward supplies of goods or services","GSTR1","",`
          <div class="ret-status">Status- ${g1?`<span class="filed">Filed</span><br><span class="small">on ${g1.date} · ARN ${g1.arn}</span>`:`<span class="due">Yet to File</span>`}</div>
          ${!g1?`<div class="ret-due">Due Date - ${dueDateStr(p,11)}</div>`:""}
          <div class="ret-actions">
            ${g1?`<button class="sim-btn" data-go="gstr1">View</button><button class="sim-btn light" id="dl-gstr1">Download</button>`
               :`<button class="sim-btn" data-go="gstr1">Prepare Online</button>`}
          </div>`)}
        ${retCard("Auto-drafted ITC Statement for the month","GSTR2B","",`
          <div class="ret-actions"><button class="sim-btn" id="view-2b">View</button><button class="sim-btn light" id="dl-2b">Download</button></div>`)}
        ${retCard("Auto-drafted ITC Statement for the quarter","GSTR-2B","Quarterly View",`
          <div class="ret-actions"><button class="sim-btn" id="view-2bq">View</button><button class="sim-btn light" id="dl-2bq">Download</button></div>`)}
        ${retCard("Monthly Return","GSTR3B","",`
          <div class="ret-status">Status- ${g3?`<span class="filed">Filed</span><br><span class="small">on ${g3.date} · ARN ${g3.arn}</span>`:`<span class="due">Yet to File</span>`}</div>
          ${!g3?`<div class="ret-due">Due Date - ${dueDateStr(p,20)}</div>`:""}
          <div class="ret-actions">
            ${g3?`<button class="sim-btn" data-go="gstr3b">View</button><button class="sim-btn light" id="dl-gstr3b">Download</button>`
               :`<button class="sim-btn" data-go="gstr3b">Prepare Online</button>`}
          </div>`)}
        ${retCard("Auto Drafted details (For view only)","GSTR2A","",`
          <div class="ret-actions"><button class="sim-btn" id="view-2a">View</button><button class="sim-btn light" id="dl-2a">Download</button></div>`)}
      </div>
    </div>`;
  }

  function itcStatementRows(p){
    const k = periodKey(p);
    const rows = [["Supplier GSTIN","Invoice No.","Invoice Date","Taxable Value (₹)","ITC (₹)"]];
    DB.sim.purchases.filter(x=>x.periodKey===k).forEach(x => rows.push([x.gstin||"—", x.invNo, "—", x.value, x.tax]));
    DB.sim.rcmPurchases.filter(x=>x.periodKey===k).forEach(x => rows.push(["RCM — " + x.supplier, "RCM", "—", x.value, x.tax]));
    return rows;
  }
  function showItcStatement(title, p){
    const rows = itcStatementRows(p);
    const body = rows.length > 1
      ? `<table class="sim-table"><thead><tr>${rows[0].map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map(r=>`<tr>${r.map((c,i)=>`<td class="${i>=3?"num":""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`
      : `<p class="small">No inward supplies recorded for ${periodLabel(p)}. Add purchase invoices on the Ledgers page.</p>`;
    showModal(`<div class="modal-head">${title} — ${periodLabel(p)}</div><div class="modal-body">${body}<div class="close-row"><button class="sim-btn" id="modal-close">Close</button></div></div>`);
  }

  /* ---------------- GSTR-1 ---------------- */
  function vGstr1(){
    const p = DB.sim.period, k = periodKey(p);
    const filed = DB.sim.gstr1Filed[k];
    const invs = periodInvoices(p);
    const tabs = [["B2B","B2B Invoices"],["B2C-L","B2C (Large) Invoices"],["B2C-S","B2C (Others) Invoices"],["EXP","Export Invoices"],["CDN","CDN (Registered)"],["CDNR","CDNUR"]];
    const tabName = tabs.find(t=>t[0]===gstr1Tab)[1];
    const tabInvs = invs.filter(i=>i.type===gstr1Tab);
    const isCDN = gstr1Tab==="CDN" || gstr1Tab==="CDNR";
    const editInv = editingInvId ? invs.find(i=>i.id===editingInvId) : null;

    const rows = tabInvs.map(i => {
      const irnInfo = irnForInvoice(i.invNo);
      return `<tr>
        <td><a href="#" data-edit-inv="${i.id}">${esc(i.invNo)}</a></td>
        <td>${esc(i.invDate)}</td>
        <td class="num">${num(i.value + i.total)}</td>
        <td class="num">${num(i.value)}</td>
        <td class="num">${num(i.igst)}</td>
        <td class="num">${num(i.cgst)}</td>
        <td class="num">${num(i.sgst)}</td>
        <td class="num">0.00</td>
        <td>${irnInfo?"E-Invoice":"—"}</td>
        <td class="mono" style="word-break:break-all">${irnInfo?irnInfo.irn.slice(0,8)+"…":""}</td>
        <td>${irnInfo?irnInfo.date:""}</td>
        <td>${filed?`<span class="tag tag-green">Locked</span>`:`<button class="icon-btn" data-edit-inv="${i.id}" title="Edit">✎</button> <button class="icon-btn del" data-del-inv="${i.id}" title="Delete">🗑</button>`}</td>
      </tr>`;
    }).join("");

    const form = (showInvForm || editInv) && !filed ? `
      <div class="sim-card"><div class="sim-card-head">${editInv?"Edit":"Add"} ${isCDN?"Credit / Debit Note":"Invoice"} — ${tabName}</div><div class="sim-card-body">
        <form id="inv-form" class="sim-form">
          <div class="sim-field"><label>${isCDN?"Note No.":"Invoice No."} <span class="req">*</span></label><input name="invNo" required value="${editInv?esc(editInv.invNo):""}" placeholder="e.g. INV-001"></div>
          <div class="sim-field"><label>Date <span class="req">*</span></label><input name="invDate" type="date" required value="${editInv?esc(editInv.invDate):`${p.year}-${String(p.month).padStart(2,"0")}-15`}"></div>
          ${gstr1Tab==="B2B"||gstr1Tab==="CDN" ? `<div class="sim-field"><label>Buyer GSTIN <span class="req">*</span></label><input name="gstin" required maxlength="15" value="${editInv?esc(editInv.gstin):""}" placeholder="e.g. 29ABCDE1234F1Z5"></div>`:""}
          ${gstr1Tab==="B2C-L" ? `<div class="sim-field"><label>Buyer State <span class="req">*</span></label><select name="buyerState">${STATES.map(s=>`<option ${editInv&&editInv.buyerState===s?"selected":""}>${s}</option>`).join("")}</select></div>`:""}
          ${gstr1Tab==="EXP" ? `<div class="sim-field"><label>Shipping Bill No. <span class="req">*</span></label><input name="shipNo" required value="${editInv?esc(editInv.shipNo):""}" placeholder="e.g. SB-2025-001"></div><div class="sim-field"><label>Shipping Bill Date <span class="req">*</span></label><input name="shipDate" type="date" required value="${editInv?esc(editInv.shipDate||""):""}"></div>`:""}
          <div class="sim-field"><label>Place of Supply <span class="req">*</span></label>
            <select name="pos"><option value="intra" ${editInv&&!editInv.inter?"selected":""}>Within State (CGST + SGST)</option><option value="inter" ${editInv&&editInv.inter?"selected":""}>Other State (IGST)</option></select></div>
          <div class="sim-field"><label>HSN / SAC</label><input name="hsn" value="${editInv?esc(editInv.hsn):""}" placeholder="e.g. 0901"></div>
          <div class="sim-field"><label>Taxable Value (₹) <span class="req">*</span></label><input name="value" type="number" min="0" step="0.01" required value="${editInv?editInv.value:""}" placeholder="0.00"></div>
          <div class="sim-field"><label>GST Rate <span class="req">*</span></label><select name="rate">${RATES.map(r=>`<option value="${r}" ${editInv&&editInv.rate===r?"selected":""}>${r}%</option>`).join("")}</select></div>
          <div class="full flex"><button class="sim-btn green" type="submit">${editInv?"Update":"Add"} Details</button>
          <button class="sim-btn light" type="button" id="inv-form-cancel">Cancel</button></div>
        </form>
      </div></div>` : "";

    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Returns","returns"],["GSTR-1/IFF","gstr1"],[tabName,"gstr1"]])}
      ${filed?`<div class="sim-alert success">✅ GSTR-1 filed for ${periodLabel(p)}. ARN: <b class="mono">${filed.arn}</b> on ${filed.date}. Data is locked — use GSTR-1A in a later period to amend.</div>`:""}
      <div class="sim-card">
        <div class="sim-teal-head"><span>${tabName} - Summary</span><span><button class="help-btn" data-view="help">HELP ?</button></span></div>
        <div class="sim-tabs">
          ${tabs.map(t=>`<button data-tab="${t[0]}" class="${gstr1Tab===t[0]?"active":""}">${t[1]}</button>`).join("")}
        </div>
        <div class="sim-tabs2" style="margin:0">
          ${[["taxpayer","Uploaded by Taxpayer"],["receiver","Uploaded by Receiver"],["modified","Modified by Receiver"],["rejected","Rejected by Receiver"]].map(t=>`<button data-subtab="${t[0]}" class="${gstr1SubTab===t[0]?"active":""}">${t[1]}</button>`).join("")}
        </div>
        <div class="sim-card-body">
          ${gstr1SubTab !== "taxpayer" ? `<p class="small">No records found</p>` : `
          <div class="flex-between mb"><h4 style="color:#1a3a6b">Processed Invoices (${tabInvs.length})</h4><span class="small">Display/Hide Columns: <b>+2 ▾</b></span></div>
          ${tabInvs.length?`<div style="overflow-x:auto"><table class="sim-table">
            <thead><tr><th>Invoice No.</th><th>Invoice Date</th><th class="num">Total Invoice Value (₹)</th><th class="num">Total Taxable Value (₹)</th><th class="num">Integrated Tax (₹)</th><th class="num">Central tax (₹)</th><th class="num">State/UT Tax (₹)</th><th class="num">Cess (₹)</th><th>Source</th><th>IRN</th><th>IRN Date</th><th>Actions</th></tr></thead>
            <tbody>${rows}</tbody></table></div>`:`<p class="small">No invoices in this table yet. Click ADD DETAILS to add one.</p>`}
          <div class="flex mt" style="justify-content:flex-end">
            <button class="sim-btn light" data-go="returns">Back</button>
            ${!filed?`<button class="sim-btn" id="inv-add-toggle">${editInv?"Close Form":"Add Details"}</button>`:""}
          </div>
          ${!filed && invs.length?`<div class="flex mt"><button class="sim-btn green" id="gstr1-submit">Submit → Verify → File GSTR-1</button><span class="small">Filing is authenticated with OTP (simulated).</span></div>`:""}
          `}
        </div>
      </div>
      ${form}
    </div>`;
  }

  /* ---------------- GSTR-3B ---------------- */
  function vGstr3b(){
    const p = DB.sim.period, k = periodKey(p);
    const filed = DB.sim.gstr3bFiled[k];
    const g1 = DB.sim.gstr1Filed[k];
    const c = gstr3bCalc(p);
    const cash = DB.sim.ledger.cash;
    const canPay = cash >= c.totalPayable;
    const dis = filed ? "disabled" : "";
    const cell = (name, val) => `<input class="cell-in" data-cell="${name}" type="number" step="0.01" value="${num(val)}" ${dis}>`;
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Returns","returns"],["GSTR-3B","gstr3b"],["Outward and Reverse Charge Inward","gstr3b"]])}
      ${filed?`<div class="sim-alert success">✅ GSTR-3B filed for ${periodLabel(p)}. ARN: <b class="mono">${filed.arn}</b> on ${filed.date}.</div>`:""}
      <div class="sim-card">
        <div class="sim-teal-head"><span>3.1 Details of Outward Supplies and inward supplies liable to reverse charge (other than those covered by Table 3.1.1)</span><span><button class="help-btn" data-view="help">Help ?</button></span></div>
        <div class="sim-card-body">
          <div class="sim-info"><span><b>Note –</b> Auto populated liability can be amended through form GSTR-1A. Kindly click <a href="#" data-view="gstr1">here on GSTR-1A</a> link to amend your liability if not yet filed. The amended data in GSTR-1A shall be updated in below table.</span></div>
          ${(!g1 || c.overridden)?`<div class="sim-warn">⚠ The information entered by you is at variance with the auto-populated data. The liability has been computed on the basis of the information declared by you in your FORM GSTR-1/1A. Kindly recheck and proceed.</div>`:""}
          <div style="overflow-x:auto"><table class="sim-table">
            <thead><tr><th>Nature of Supplies</th><th class="num">Total Taxable value (₹)</th><th class="num">Integrated Tax (₹)</th><th class="num">Central Tax (₹)</th><th class="num">State/UT Tax (₹)</th><th class="num">CESS (₹)</th></tr></thead>
            <tbody>
              <tr><td><b>(a) Outward taxable supplies (other than zero rated, nil rated and exempted)</b></td><td>${cell("a_value", c.outwardValue)}</td><td>${cell("a_igst", c.igst)}</td><td>${cell("a_cgst", c.cgst)}</td><td>${cell("a_sgst", c.sgst)}</td><td>${cell("a_cess", 0)}</td></tr>
              <tr><td><b>(b) Outward taxable supplies (zero rated)</b></td><td>${cell("b_value", 0)}</td><td>${cell("b_igst", 0)}</td><td></td><td></td><td>${cell("b_cess", 0)}</td></tr>
              <tr><td><b>(c) Other outward supplies (Nil rated, exempted)</b></td><td>${cell("c_value", 0)}</td><td></td><td></td><td></td><td></td></tr>
              <tr><td><b>(d) Inward supplies (liable to reverse charge)</b></td><td>${cell("d_value", c.rcmValue)}</td><td>${cell("d_igst", c.rcmTax)}</td><td>${cell("d_cgst", 0)}</td><td>${cell("d_sgst", 0)}</td><td>${cell("d_cess", 0)}</td></tr>
              <tr><td><b>(e) Non-GST outward supplies</b></td><td>${cell("e_value", 0)}</td><td></td><td></td><td></td><td></td></tr>
            </tbody>
          </table></div>
          ${!filed?`<div class="flex mt" style="justify-content:flex-end">
            <button class="sim-btn light" id="g3-cancel">Cancel</button>
            <button class="sim-btn" id="g3-confirm">Confirm</button>
          </div>`:""}
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>4. Eligible Input Tax Credit</span></div>
        <div class="sim-card-body">
          <table class="sim-table">
            <tbody>
              <tr><td>ITC available (purchases + RCM)</td><td class="num">${num(c.itcAvailable)}</td></tr>
              <tr><td>ITC reversed</td><td class="num"><input class="cell-in" id="itc-reversed" type="number" step="0.01" value="${num(c.itcReversed)}" style="max-width:180px" ${dis}></td></tr>
              <tr><td><b>Net ITC</b></td><td class="num"><b>${num(c.netItc)}</b></td></tr>
            </tbody>
          </table>
          <p class="small mt">Add purchase invoices on the <a href="#" data-view="ledgers">Ledgers</a> page or RCM purchases on the <a href="#" data-view="rcm">RCM</a> page to increase ITC.</p>
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>5.1 Interest and Late Fee</span></div>
        <div class="sim-card-body">
          <table class="sim-table">
            <tbody>
              <tr><td>Tax liability (Table 3.1)</td><td class="num">${num(c.liability)}</td></tr>
              <tr><td>Less: Net ITC (Table 4)</td><td class="num">(${num(c.netItc)})</td></tr>
              <tr><td><b>Net cash payable</b></td><td class="num"><b>${num(c.netPayable)}</b></td></tr>
              ${c.daysLate>0?`<tr><td>Interest @18% p.a. (${c.daysLate} days late)</td><td class="num">${num(c.interest)}</td></tr>
              <tr><td>Late fee (₹50/day, max ₹10,000)</td><td class="num">${num(c.lateFee)}</td></tr>`:""}
              <tr><td><b>Total payable</b></td><td class="num"><b>${num(c.totalPayable)}</b></td></tr>
              <tr><td>Cash ledger balance</td><td class="num">${num(cash)}</td></tr>
            </tbody>
          </table>
          ${!filed?`<div class="flex mt">
            ${c.totalPayable>0 && !canPay?`<button class="sim-btn" id="g3-pay-challan">Pay ${inr(c.totalPayable)} via Challan</button>`:""}
            <button class="sim-btn green" id="g3-file" ${c.totalPayable>0 && !canPay?"disabled":""}>File GSTR-3B</button>
            ${c.totalPayable>0 && !canPay?`<span class="small">Insufficient cash ledger balance — pay through a challan first.</span>`:`<span class="small">Filing is authenticated with OTP (simulated).</span>`}
          </div>`:""}
        </div>
      </div>
    </div>`;
  }

  /* ---------------- ANNUAL RETURN ---------------- */
  function vAnnual(){
    const p = DB.sim.period;
    const fy = fyOf(p);
    const g9 = DB.sim.gstr9Filed[fy], g4 = DB.sim.gstr4Filed[fy];
    const isComp = DB.sim.taxpayer.filingType === "Composition";
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Returns","returns"],["Annual Return","annual"]])}
      <h2 class="sim-h1">Annual Return — FY ${fy}-${String(fy+1).slice(2)}</h2>
      <div class="sim-card">
        <div class="sim-teal-head"><span>GSTR-9 — Annual Return</span></div>
        <div class="sim-card-body">
          ${g9?`<div class="sim-alert success">✅ GSTR-9 filed. ARN: <b class="mono">${g9.arn}</b> on ${g9.date}.</div>`
            :`<p class="small mb">Consolidates all monthly/quarterly returns of the financial year and reconciles turnover and tax with your books. Due by 31st December.</p>
              <button class="sim-btn green" id="g9-file" ${isComp?"disabled":""}>File GSTR-9</button>`}
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>GSTR-4 — Annual Return for Composition Dealers</span></div>
        <div class="sim-card-body">
          ${g4?`<div class="sim-alert success">✅ GSTR-4 filed. ARN: <b class="mono">${g4.arn}</b> on ${g4.date}.</div>`
            :`<p class="small mb">Due by 30th April following the financial year. Quarterly payments are made through CMP-08.</p>
              <button class="sim-btn green" id="g4-file" ${!isComp?"disabled":""}>File GSTR-4</button>`}
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>CMP-08 — Quarterly Challan-cum-Return (Composition)</span></div>
        <div class="sim-card-body">
          <p class="small mb">Composition dealers pay tax quarterly through CMP-08 by the 18th of the month following the quarter.</p>
          <button class="sim-btn" id="cmp08-file" ${!isComp?"disabled":""}>File CMP-08 for current quarter</button>
          ${Object.keys(DB.sim.cmp08Filed).length?`<table class="sim-table mt"><thead><tr><th>Quarter</th><th>ARN</th><th>Date</th></tr></thead><tbody>
            ${Object.entries(DB.sim.cmp08Filed).map(([q,v])=>`<tr><td>${q}</td><td class="mono">${v.arn}</td><td>${v.date}</td></tr>`).join("")}</tbody></table>`:""}
        </div>
      </div>
    </div>`;
  }

  /* ---------------- E-WAY BILL ---------------- */
  function vEwaybill(){
    const invs = DB.sim.invoices;
    const bills = DB.sim.ewaybills;
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["e-Way Bill","ewaybill"]])}
      <div class="sim-card">
        <div class="sim-teal-head"><span>Generate e-Way Bill</span></div>
        <div class="sim-card-body">
          <form id="ewb-form" class="sim-form">
            <div class="sim-field"><label>Invoice <span class="req">*</span></label>
              <select name="invoiceId" required>
                <option value="">— Select an invoice —</option>
                ${invs.map(i=>`<option value="${i.id}">${esc(i.invNo)} · ${inr(i.value)} · ${esc(i.invDate)}</option>`).join("")}
              </select></div>
            <div class="sim-field"><label>From (dispatch) <span class="req">*</span></label><input name="from" required placeholder="e.g. Salem, Tamil Nadu"></div>
            <div class="sim-field"><label>To (destination) <span class="req">*</span></label><input name="to" required placeholder="e.g. Kochi, Kerala"></div>
            <div class="sim-field"><label>Vehicle No. <span class="req">*</span></label><input name="vehicle" required placeholder="e.g. TN 30 AB 1234"></div>
            <div class="sim-field"><label>Distance (km) <span class="req">*</span></label><input name="distance" type="number" min="1" required placeholder="e.g. 450"></div>
            <div class="full"><button class="sim-btn green" type="submit">Generate e-Way Bill</button>
            <span class="small"> Validity: 1 day per 200 km. Add invoices in GSTR-1 first.</span></div>
          </form>
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>Generated e-Way Bills (${bills.length})</span></div>
        <div class="sim-card-body">
          ${bills.length?`<div style="overflow-x:auto"><table class="sim-table">
            <thead><tr><th>e-Way Bill No.</th><th>Invoice</th><th>Route</th><th>Vehicle</th><th>Validity</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>${bills.map(b=>`<tr>
              <td class="mono">${b.no}</td><td>${esc(b.invoiceNo)}</td>
              <td>${esc(b.from)} → ${esc(b.to)}</td><td class="mono">${esc(b.vehicle)}</td>
              <td>${b.validity}</td>
              <td><span class="tag ${b.status==="Active"?"tag-green":"tag-red"}">${b.status}</span></td>
              <td>${b.status==="Active"?`<button class="sim-btn light" data-ewb-ext="${b.no}">Extend</button> <button class="sim-btn danger" data-ewb-cancel="${b.no}">Cancel</button>`:"—"}</td>
            </tr>`).join("")}</tbody></table></div>`:`<p class="small">No e-way bills generated yet.</p>`}
        </div>
      </div>
    </div>`;
  }

  /* ---------------- E-INVOICE ---------------- */
  function vEinvoice(){
    const invs = DB.sim.invoices.filter(i=>i.type==="B2B");
    const list = DB.sim.einvoices;
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["e-Invoice","einvoice"]])}
      <div class="sim-card">
        <div class="sim-teal-head"><span>Generate IRN — Invoice Registration Portal (simulated)</span></div>
        <div class="sim-card-body">
          <form id="eirn-form" class="sim-form">
            <div class="sim-field"><label>B2B Invoice <span class="req">*</span></label>
              <select name="invoiceId" required>
                <option value="">— Select a B2B invoice —</option>
                ${invs.map(i=>`<option value="${i.id}">${esc(i.invNo)} · ${inr(i.value)} · ${esc(i.invDate)}</option>`).join("")}
              </select></div>
            <div class="full"><button class="sim-btn green" type="submit">Generate IRN</button>
            <span class="small"> Add B2B invoices in GSTR-1 first. IRN can be cancelled within 24 hours.</span></div>
          </form>
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>Generated IRNs (${list.length})</span></div>
        <div class="sim-card-body">
          ${list.length?`<div style="overflow-x:auto"><table class="sim-table">
            <thead><tr><th>Invoice</th><th>IRN</th><th>Ack No.</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>${list.map(e=>`<tr>
              <td>${esc(e.invoiceNo)}</td>
              <td class="mono" style="word-break:break-all">${e.irn}</td>
              <td class="mono">${e.ackNo}</td><td>${e.date}</td>
              <td><span class="tag ${e.status==="Active"?"tag-green":"tag-red"}">${e.status}</span></td>
              <td>${e.status==="Active"?`<button class="sim-btn danger" data-eirn-cancel="${e.irn}">Cancel</button>`:"—"}</td>
            </tr>`).join("")}</tbody></table></div>`:`<p class="small">No IRNs generated yet.</p>`}
        </div>
      </div>
    </div>`;
  }

  /* ---------------- PAYMENTS / CREATE CHALLAN ---------------- */
  function vPayments(){
    const ch = DB.sim.challans;
    const state = DB.sim.taxpayer.state || "Tamil Nadu";
    const heads = [["CGST","CGST(0005)"],["IGST","IGST(0008)"],["CESS","CESS(0009)"],["SGST", state + " SGST(0006)"]];
    const saved = ch.filter(c=>c.status==="Pending");
    const history = ch.filter(c=>c.status==="Paid");
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Payment","payments"],["Create Challan","payments"]])}
      <div class="sim-tabs2">
        <button data-ctab="create" class="${challanTab==="create"?"active":""}">Create Challan</button>
        <button data-ctab="saved" class="${challanTab==="saved"?"active":""}">Saved Challan</button>
        <button data-ctab="history" class="${challanTab==="history"?"active":""}">Challan History</button>
      </div>
      ${challanTab==="create"?`
      <div class="sim-card"><div class="sim-card-body">
        <h4 style="color:#1a3a6b;margin-bottom:10px">Tax Liability</h4>
        <div style="overflow-x:auto"><table class="sim-table" id="challan-grid">
          <thead><tr><th></th><th class="num">Tax (₹)</th><th class="num">Interest (₹)</th><th class="num">Penalty (₹)</th><th class="num">Fees (₹)</th><th class="num">Other (₹)</th><th class="num">Total (₹)</th></tr></thead>
          <tbody>
            ${heads.map(h=>`<tr data-head="${h[0]}"><td><b>${h[1]}</b></td>${["tax","interest","penalty","fees","other"].map(c=>`<td><input class="cell-in ch-cell" data-col="${c}" type="number" min="0" step="0.01" value="0"></td>`).join("")}<td class="num ch-total">0</td></tr>`).join("")}
          </tbody>
        </table></div>
        <table class="sim-table mt">
          <tbody>
            <tr><td style="width:280px"><b>Total Challan Amount:</b></td><td><b>₹ <span id="challan-total">0</span></b></td></tr>
            <tr><td><b>Total Challan Amount (In Words):</b></td><td id="challan-words">Zero</td></tr>
          </tbody>
        </table>
        <h4 style="color:#1a3a6b;margin:16px 0 8px">Payment Modes <span class="req" style="color:#c0392b">•</span></h4>
        <div class="flex" style="gap:0">
          ${["E-Payment","Over The Counter","NEFT/RTGS"].map((m,i)=>`<label class="opt ${i===0?"selected":""}" data-mode="${m}" style="border-radius:0;margin:0"><input type="radio" name="paymode" value="${m}" class="hidden" ${i===0?"checked":""}> ${m}</label>`).join("")}
        </div>
        <div class="flex mt" style="justify-content:flex-end">
          <button class="sim-btn light" id="challan-save">Save</button>
          <button class="sim-btn" id="challan-generate">Generate Challan</button>
        </div>
        <p class="small mt">E-Payment pays immediately (OTP) and credits your cash ledger. Other modes save the challan for later payment.</p>
      </div></div>`:""}
      ${challanTab==="saved"?`
      <div class="sim-card"><div class="sim-teal-head"><span>Saved Challans (${saved.length})</span></div><div class="sim-card-body">
        ${saved.length?`<table class="sim-table">
          <thead><tr><th>CPIN</th><th>Amount</th><th>Head</th><th>Mode</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${saved.map(c=>`<tr><td class="mono">${c.cpin}</td><td class="num">${num(c.amount)}</td><td>${esc(c.head)}</td><td>${esc(c.mode)}</td><td>${c.date}</td><td><span class="tag tag-amber">${c.status}</span></td><td><button class="sim-btn green" data-pay="${c.cpin}">Pay Now</button></td></tr>`).join("")}</tbody></table>`
          :`<p class="small">No saved challans. Create one from the Create Challan tab.</p>`}
      </div></div>`:""}
      ${challanTab==="history"?`
      <div class="sim-card"><div class="sim-teal-head"><span>Challan History (${history.length})</span></div><div class="sim-card-body">
        ${history.length?`<table class="sim-table">
          <thead><tr><th>CPIN</th><th>Amount</th><th>Head</th><th>Mode</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${history.map(c=>`<tr><td class="mono">${c.cpin}</td><td class="num">${num(c.amount)}</td><td>${esc(c.head)}</td><td>${esc(c.mode)}</td><td>${c.date}</td><td><span class="tag tag-green">Paid</span></td></tr>`).join("")}</tbody></table>`
          :`<p class="small">No challans paid yet.</p>`}
      </div></div>`:""}
    </div>`;
  }

  /* ---------------- LEDGERS ---------------- */
  function vLedgers(){
    const L = DB.sim.ledger;
    const tx = DB.sim.ledgerTxns;
    const p = DB.sim.period, k = periodKey(p);
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Ledgers","ledgers"]])}
      <h2 class="sim-h1">Ledgers</h2>
      <div class="sim-card"><div class="sim-card-body" style="padding:0">
        <table class="sim-table">
          <thead><tr><th></th><th class="num">IGST (₹)</th><th class="num">CGST (₹)</th><th class="num">SGST (₹)</th><th class="num">CESS (₹)</th></tr></thead>
          <tbody>
            <tr><td><b>Electronic Liability Register (Return related)</b></td><td class="num">${num(L.liability)}</td><td class="num">0</td><td class="num">0</td><td class="num">0</td></tr>
            <tr><td><b>Electronic Cash Ledger</b></td><td class="num">${num(L.cash)}</td><td class="num">0</td><td class="num">0</td><td class="num">0</td></tr>
            <tr><td><b>Electronic Credit Ledger</b></td><td class="num">${num(L.itc)}</td><td class="num">0</td><td class="num">0</td><td class="num">0</td></tr>
          </tbody>
        </table>
      </div></div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>Add Purchase Invoice (for ITC in GSTR-3B — ${periodLabel(p)})</span></div>
        <div class="sim-card-body">
          <form id="purchase-form" class="sim-form">
            <div class="sim-field"><label>Supplier Invoice No. <span class="req">*</span></label><input name="invNo" required placeholder="e.g. PUR-001"></div>
            <div class="sim-field"><label>Supplier GSTIN</label><input name="gstin" maxlength="15" placeholder="e.g. 29ABCDE1234F1Z5"></div>
            <div class="sim-field"><label>Taxable Value (₹) <span class="req">*</span></label><input name="value" type="number" min="0" step="0.01" required></div>
            <div class="sim-field"><label>GST Rate <span class="req">*</span></label><select name="rate">${RATES.map(r=>`<option value="${r}">${r}%</option>`).join("")}</select></div>
            <div class="full"><button class="sim-btn" type="submit">Add Purchase (ITC)</button></div>
          </form>
          ${DB.sim.purchases.filter(x=>x.periodKey===k).length?`<table class="sim-table mt">
            <thead><tr><th>Invoice</th><th>Supplier GSTIN</th><th class="num">Value</th><th class="num">ITC</th></tr></thead>
            <tbody>${DB.sim.purchases.filter(x=>x.periodKey===k).map(x=>`<tr><td class="mono">${esc(x.invNo)}</td><td class="mono">${esc(x.gstin||"—")}</td><td class="num">${num(x.value)}</td><td class="num">${num(x.tax)}</td></tr>`).join("")}</tbody></table>`:""}
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>Ledger Transactions</span></div>
        <div class="sim-card-body">
          ${tx.length?`<table class="sim-table">
            <thead><tr><th>Date</th><th>Type</th><th>Description</th><th class="num">Amount</th></tr></thead>
            <tbody>${tx.map(t=>`<tr><td>${t.date} ${t.time||""}</td><td><span class="tag ${t.type==="Credit"?"tag-green":"tag-blue"}">${t.type}</span></td><td>${esc(t.desc)}</td><td class="num">${num(t.amount)}</td></tr>`).join("")}</tbody></table>`
            :`<p class="small">No transactions yet. Pay a challan or file a return to see ledger entries.</p>`}
        </div>
      </div>
    </div>`;
  }

  /* ---------------- RCM ---------------- */
  function vRcm(){
    const p = DB.sim.period, k = periodKey(p);
    const list = DB.sim.rcmPurchases.filter(r=>r.periodKey===k);
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Reverse Charge","rcm"]])}
      <div class="sim-card">
        <div class="sim-teal-head"><span>Reverse Charge Mechanism (RCM) — ${periodLabel(p)}</span></div>
        <div class="sim-card-body">
          <div class="sim-info"><span>Under RCM, <b>you (the recipient)</b> pay the tax to the government. The tax is reported in GSTR-3B Table 3.1 and the same amount is claimed as ITC in Table 4.</span></div>
          <form id="rcm-form" class="sim-form">
            <div class="sim-field"><label>Supplier Name <span class="req">*</span></label><input name="supplier" required placeholder="e.g. Unregistered transporter"></div>
            <div class="sim-field"><label>Taxable Value (₹) <span class="req">*</span></label><input name="value" type="number" min="0" step="0.01" required></div>
            <div class="sim-field"><label>GST Rate <span class="req">*</span></label><select name="rate">${RATES.filter(r=>r>0).map(r=>`<option value="${r}">${r}%</option>`).join("")}</select></div>
            <div class="full"><button class="sim-btn" type="submit">Add RCM Purchase</button></div>
          </form>
          ${list.length?`<table class="sim-table mt">
            <thead><tr><th>Supplier</th><th class="num">Value</th><th class="num">Rate</th><th class="num">Tax Payable (RCM)</th></tr></thead>
            <tbody>${list.map(r=>`<tr><td>${esc(r.supplier)}</td><td class="num">${num(r.value)}</td><td class="num">${r.rate}%</td><td class="num">${num(r.tax)}</td></tr>`).join("")}</tbody>
            <tfoot><tr><td>Total RCM tax</td><td></td><td></td><td class="num">${num(list.reduce((a,r)=>a+r.tax,0))}</td></tr></tfoot></table>`
            :`<p class="small mt">No RCM purchases recorded for this period.</p>`}
        </div>
      </div>
    </div>`;
  }

  /* ---------------- REGISTRATION ---------------- */
  function vRegistration(){
    const regs = DB.sim.registrations;
    const steps = `
      <div class="steps">
        <div class="step ${regStep===1?"active":"done"}"><span class="dot">${regStep>1?"✓":"1"}</span><span class="lbl">User Credentials</span></div>
        <div class="step-line"></div>
        <div class="step ${regStep===2?"active":regStep>2?"done":""}"><span class="dot">${regStep>2?"✓":"2"}</span><span class="lbl">OTP Verification</span></div>
        <div class="step-line"></div>
        <div class="step ${regStep===3?"active":""}"><span class="dot">3</span><span class="lbl">Part B Details</span></div>
      </div>`;
    let body = "";
    if(regTab === "trn"){
      body = `
      <div class="sim-card"><div class="sim-card-body">
        <form id="trn-form" class="sim-form">
          <div class="sim-field"><label>Temporary Reference Number (TRN) <span class="req">*</span></label><input name="trn" required placeholder="TRNxxxxxxxxxx"></div>
          <div class="full"><button class="sim-btn" type="submit">Track Application</button></div>
        </form>
        <div id="trn-result" class="mt"></div>
      </div></div>`;
    } else if(regStep === 1){
      body = `
      <div class="sim-card"><div class="sim-card-body">
        <p class="small mb" style="color:#c0392b">• Indicates mandatory fields</p>
        <form id="reg-form" class="sim-form">
          <div class="sim-field"><label>I am a <span class="req">*</span></label>
            <select name="iam"><option>Select</option><option>Individual</option><option>Company</option><option>Partnership</option><option>LLP</option><option>HUF</option><option>Others</option></select></div>
          <div class="sim-field"><label>State / UT <span class="req">*</span></label>
            <select name="state"><option>Select</option>${STATES.map(s=>`<option>${s}</option>`).join("")}</select></div>
          <div class="sim-field"><label>District</label><input name="district" placeholder="Select / Enter District"></div>
          <div class="sim-field"><label>Legal Name of the Business (As mentioned in PAN) <span class="req">*</span></label><input name="legalName" required placeholder="Enter Legal Name of Business"></div>
          <div class="sim-field"><label>Permanent Account Number (PAN) <span class="req">*</span></label><input name="pan" required maxlength="10" placeholder="Enter Permanent Account Number (PAN)"></div>
          <div class="sim-field"><label>Email Address <span class="req">*</span></label><input name="email" type="email" required placeholder="Enter Email Address">
            <div class="hint">ⓘ OTP will be sent to this Email Address</div></div>
          <div class="sim-field"><label>Mobile Number <span class="req">*</span></label>
            <div style="display:flex;gap:6px"><span style="padding:9px 10px;border:1px solid #b0b8c5;border-radius:3px;background:#f2f3f4">+91</span><input name="mobile" required maxlength="10" placeholder="Enter Mobile Number"></div>
            <div class="hint">ⓘ Separate OTP will be sent to this mobile number</div></div>
          <div class="full"><button class="sim-btn" style="width:100%" type="submit">Proceed</button></div>
        </form>
      </div></div>`;
    } else if(regStep === 2){
      body = `
      <div class="sim-card"><div class="sim-card-body" style="text-align:center;padding:30px">
        <p style="font-size:40px">📩</p>
        <h3 style="color:#1a3a6b">OTP Verification</h3>
        <p class="small">An OTP has been sent to mobile <b>${esc(regData.mobile||"")}</b> and email <b>${esc(regData.email||"")}</b> (simulated).</p>
        <div class="otp-box" id="otp-box">${[0,1,2,3,4,5].map(i=>`<input maxlength="1" inputmode="numeric" data-i="${i}">`).join("")}</div>
        <p class="small">Demo mode: enter any 6 digits.</p>
        <div class="flex" style="justify-content:center">
          <button class="sim-btn light" id="reg-back">Back</button>
          <button class="sim-btn green" id="reg-otp-verify">Verify OTP</button>
        </div>
      </div></div>`;
    } else if(regStep === 3){
      body = `
      <div class="sim-card"><div class="sim-card-body">
        <h3 style="color:#1a3a6b;margin-bottom:12px">Part B — Business Details</h3>
        <form id="regb-form" class="sim-form">
          <div class="sim-field"><label>Trade Name</label><input name="tradeName" placeholder="Enter Trade Name"></div>
          <div class="sim-field"><label>Date of Commencement of Business <span class="req">*</span></label><input name="commence" type="date" required></div>
          <div class="sim-field full"><label>Principal Place of Business Address <span class="req">*</span></label><input name="address" required placeholder="Building, Street, Locality"></div>
          <div class="sim-field"><label>Pincode <span class="req">*</span></label><input name="pincode" required maxlength="6" placeholder="e.g. 636001"></div>
          <div class="sim-field"><label>Bank Account Number <span class="req">*</span></label><input name="bank" required placeholder="Enter Account Number"></div>
          <div class="sim-field"><label>IFSC <span class="req">*</span></label><input name="ifsc" required maxlength="11" placeholder="e.g. SBIN0001234"></div>
          <div class="sim-field"><label>Constitution</label>
            <select name="constitution"><option>Proprietorship</option><option>Partnership</option><option>Private Limited</option><option>LLP</option><option>HUF</option></select></div>
          <div class="full flex"><button class="sim-btn light" type="button" id="regb-back">Back</button>
          <button class="sim-btn green" type="submit">Submit Application</button></div>
        </form>
      </div></div>`;
    } else {
      const r = regs[0];
      body = `
      <div class="sim-card"><div class="sim-card-body" style="text-align:center;padding:30px">
        <p style="font-size:44px">✅</p>
        <h3 style="color:#1a3a6b">Application Submitted Successfully</h3>
        <table class="sim-table mt" style="text-align:left">
          <tbody>
            <tr><td style="width:220px"><b>Legal Name</b></td><td>${esc(r.legalName)}</td></tr>
            <tr><td><b>TRN</b></td><td class="mono">${r.trn}</td></tr>
            <tr><td><b>ARN</b></td><td class="mono">${r.arn}</td></tr>
            <tr><td><b>GSTIN</b></td><td class="mono">${r.gstin}</td></tr>
            <tr><td><b>Status</b></td><td><span class="tag tag-green">${r.status}</span></td></tr>
          </tbody>
        </table>
        <div class="flex mt" style="justify-content:center">
          <button class="sim-btn" id="reg-again">New Application</button>
          <button class="sim-btn light" data-go="filingstatus">View in Filing Status</button>
        </div>
      </div></div>`;
    }
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Registration","registration"]])}
      ${steps}
      <div class="sim-tabs2">
        <button data-regtab="new" class="${regTab==="new"?"active":""}">New Registration</button>
        <button data-regtab="trn" class="${regTab==="trn"?"active":""}">Temporary Reference Number (TRN)</button>
      </div>
      ${body}
      ${regs.length && regStep !== 4 ? `
      <div class="sim-card"><div class="sim-teal-head"><span>Applications (${regs.length})</span></div><div class="sim-card-body">
        <table class="sim-table">
          <thead><tr><th>Legal Name</th><th>TRN</th><th>ARN</th><th>GSTIN</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${regs.map(r=>`<tr><td>${esc(r.legalName)}</td><td class="mono">${r.trn}</td><td class="mono">${r.arn}</td><td class="mono">${esc(r.gstin||"—")}</td><td>${r.date}</td><td><span class="tag tag-green">${r.status}</span></td></tr>`).join("")}</tbody></table>
      </div></div>`:""}
    </div>`;
  }

  /* ---------------- FILING STATUS ---------------- */
  function vFilingStatus(){
    const fr = DB.sim.filedReturns;
    const ch = DB.sim.challans.filter(c=>c.status==="Paid");
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Filing Status","filingstatus"]])}
      <div class="sim-card">
        <div class="sim-teal-head"><span>Filed Returns (${fr.length})</span></div>
        <div class="sim-card-body">
          ${fr.length?`<div style="overflow-x:auto"><table class="sim-table">
            <thead><tr><th>Form</th><th>Period</th><th>ARN</th><th>Date</th><th>Status</th><th></th></tr></thead>
            <tbody>${fr.map(f=>`<tr><td><b>${esc(f.form)}</b></td><td>${esc(f.period)}</td><td class="mono">${f.arn}</td><td>${f.date}</td><td><span class="tag tag-green">${f.status}</span></td>
            <td><button class="sim-btn light" data-dl="${f.arn}">⬇ Acknowledgement</button></td></tr>`).join("")}</tbody></table></div>`
            :`<p class="small">No returns filed yet. File GSTR-1 or GSTR-3B to see acknowledgements here.</p>`}
        </div>
      </div>
      <div class="sim-card">
        <div class="sim-teal-head"><span>Paid Challans (${ch.length})</span></div>
        <div class="sim-card-body">
          ${ch.length?`<table class="sim-table">
            <thead><tr><th>CPIN</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>${ch.map(c=>`<tr><td class="mono">${c.cpin}</td><td class="num">${num(c.amount)}</td><td>${c.date}</td><td><span class="tag tag-green">Paid</span></td></tr>`).join("")}</tbody></table>`
            :`<p class="small">No challans paid yet.</p>`}
        </div>
      </div>
      <div class="sim-card"><div class="sim-card-body">
        <p class="small">e-Way Bills: <b>${DB.sim.ewaybills.length}</b> &nbsp;|&nbsp; e-Invoices (IRN): <b>${DB.sim.einvoices.length}</b> &nbsp;|&nbsp; Registrations: <b>${DB.sim.registrations.length}</b></p>
      </div></div>
    </div>`;
  }

  /* ---------------- HELP ---------------- */
  function vHelp(){
    const faqs = [
      ["How do I file GSTR-1?","Go to Services → File Returns, select Financial Year, Quarter and Period, then click PREPARE ONLINE on the GSTR1 card. Add invoices under B2B/B2C/Exports, then Submit → OTP → File."],
      ["How do I file GSTR-3B?","Open the GSTR3B card → PREPARE ONLINE. Table 3.1 auto-fills from your GSTR-1. Check Table 4 (ITC), pay any balance through a challan, then File with OTP."],
      ["How do I generate an e-Way Bill?","Add an invoice in GSTR-1 first, then go to e-Way Bill and generate it from that invoice. Validity is 1 day per 200 km."],
      ["How do I pay tax?","Go to Payments → Create Challan, enter the tax liability per head (CGST/IGST/CESS/SGST), choose a payment mode and Generate Challan. E-Payment credits your cash ledger instantly."],
      ["What is the difference between GSTR-2A and GSTR-2B?","GSTR-2A is a dynamic statement of inward supplies reported by your suppliers. GSTR-2B is a static, auto-drafted ITC statement for the month/quarter used for reconciliation."],
      ["Is this the real GST portal?","No. This is an educational simulation. Nothing here is submitted to the Government. Always file real returns on gst.gov.in."]
    ];
    return `
    <div class="sim-page">
      ${crumb([["Dashboard","dashboard"],["Help","help"]])}
      <h2 class="sim-h1">Help and Taxpayer Facilities</h2>
      <div class="sim-card"><div class="sim-card-body">
        ${faqs.map(f=>`<details class="faq"><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join("")}
      </div></div>
      <div class="sim-card"><div class="sim-card-body">
        <h4 style="color:#1a3a6b;margin-bottom:8px">How this simulator works</h4>
        <ol style="margin-left:20px;line-height:1.9">
          <li><b>Login</b> with the demo GSTIN <span class="mono">33ABCDE1234F1Z5</span> and any password, then enter any 6-digit OTP.</li>
          <li><b>File Returns:</b> select FY/Quarter/Period → PREPARE ONLINE on GSTR1 → ADD DETAILS → Submit → OTP → File.</li>
          <li><b>GSTR-3B:</b> Table 3.1 auto-fills from GSTR-1. Add purchases on Ledgers for ITC, pay via challan, then file.</li>
          <li><b>Payments:</b> create a challan (CPIN), pay it, and watch the cash ledger update.</li>
          <li>Everything is stored in your browser. Use <b>Reset simulator data</b> (footer) to start fresh.</li>
        </ol>
      </div></div>
    </div>`;
  }

  /* ---------------- render + bind ---------------- */
  function render(){
    const app = document.getElementById("app");
    if(PROTECTED.includes(view) && !DB.sim.loggedIn) view = "login";
    const views = { home:vHome, login:vLogin, dashboard:vDashboard, returns:vReturns, gstr1:vGstr1, gstr3b:vGstr3b, annual:vAnnual, ewaybill:vEwaybill, einvoice:vEinvoice, payments:vPayments, ledgers:vLedgers, rcm:vRcm, registration:vRegistration, filingstatus:vFilingStatus, help:vHelp };
    app.innerHTML = layout((views[view]||vHome)());
    bind();
  }

  function bindLogin(){
    const f = document.getElementById("login-form");
    if(!f) return;
    f.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(f);
      const gstin = String(fd.get("gstin")||"").trim().toUpperCase();
      if(gstin.length !== 15){ alert("Please enter a valid 15-character GSTIN."); return; }
      askOtp("Verify OTP to login", () => {
        DB.sim.loggedIn = true;
        DB.sim.taxpayer.gstin = gstin;
        save(); view = "dashboard"; render();
      });
    });
  }

  function bind(){
    document.querySelectorAll("[data-view]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); view = a.dataset.view; render(); }));
    document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => { view = b.dataset.go; render(); }));
    const reset = document.getElementById("sim-reset");
    if(reset) reset.addEventListener("click", e => { e.preventDefault(); if(confirm("Reset all simulator data? Your course progress is kept.")){ resetSim(); view="home"; render(); } });
    bindLogin();

    // user menu
    const um = document.getElementById("sim-user-menu");
    if(um) um.addEventListener("click", () => {
      showModal(`<div class="modal-head">My Account</div><div class="modal-body">
        <table class="sim-table"><tbody>
          <tr><td style="width:180px"><b>Legal Name</b></td><td>${esc(DB.sim.taxpayer.legalName)}</td></tr>
          <tr><td><b>GSTIN</b></td><td class="mono">${esc(DB.sim.taxpayer.gstin)}</td></tr>
          <tr><td><b>PAN</b></td><td class="mono">${esc(DB.sim.taxpayer.pan)}</td></tr>
          <tr><td><b>State</b></td><td>${esc(DB.sim.taxpayer.state)}</td></tr>
        </tbody></table>
        <div class="close-row"><button class="sim-btn light" id="modal-close">Close</button>
        <button class="sim-btn danger" id="sim-logout">Logout</button></div></div>`);
      document.getElementById("sim-logout").onclick = () => { modalHtml=""; renderModal(); DB.sim.loggedIn = false; save(); view="home"; render(); };
    });

    // search taxpayer
    const st = document.getElementById("search-taxpayer-link");
    if(st) st.addEventListener("click", e => {
      e.preventDefault();
      showModal(`<div class="modal-head">Search Taxpayer</div><div class="modal-body">
        <form id="search-form" class="sim-form">
          <div class="sim-field full"><label>GSTIN <span class="req">*</span></label><input name="gstin" maxlength="15" placeholder="Enter GSTIN to search" required></div>
          <div class="full"><button class="sim-btn" type="submit">Search</button></div>
        </form><div id="search-result" class="mt"></div>
        <div class="close-row"><button class="sim-btn light" id="modal-close">Close</button></div></div>`);
      document.getElementById("search-form").addEventListener("submit", ev => {
        ev.preventDefault();
        const g = String(new FormData(ev.target).get("gstin")).trim().toUpperCase();
        const res = document.getElementById("search-result");
        if(!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)){
          res.innerHTML = `<div class="sim-alert error">Invalid GSTIN format. Please enter a valid 15-character GSTIN.</div>`;
          return;
        }
        const isDemo = g === DB.sim.taxpayer.gstin.toUpperCase();
        const name = isDemo ? DB.sim.taxpayer.legalName : "Demo Taxpayer (" + g.slice(2,7) + ")";
        res.innerHTML = `<table class="sim-table"><tbody>
          <tr><td style="width:180px"><b>Legal Name</b></td><td>${esc(name)}</td></tr>
          <tr><td><b>GSTIN</b></td><td class="mono">${g}</td></tr>
          <tr><td><b>Registration Status</b></td><td><span class="tag tag-green">Active</span></td></tr>
          <tr><td><b>Filing Status</b></td><td>Regular taxpayer</td></tr>
        </tbody></table>`;
      });
    });

    // dashboard
    const dl = document.getElementById("ledger-download");
    if(dl) dl.addEventListener("click", e => {
      e.preventDefault();
      downloadCSV("ledger-balance.csv", [["Ledger","IGST (₹)","CGST (₹)","SGST (₹)","CESS (₹)"],
        ["Electronic Liability Register", DB.sim.ledger.liability, 0, 0, 0],
        ["Electronic Cash Ledger", DB.sim.ledger.cash, 0, 0, 0],
        ["Electronic Credit Ledger", DB.sim.ledger.itc, 0, 0, 0]]);
    });
    document.querySelectorAll("[data-ptab]").forEach(b => b.addEventListener("click", () => { profileTab = b.dataset.ptab; render(); }));
    const vp = document.getElementById("view-profile");
    if(vp) vp.addEventListener("click", e => { e.preventDefault(); view = "dashboard"; render(); });

    // returns page
    const rf = document.getElementById("returns-form");
    if(rf) rf.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(rf);
      const fy = parseInt(fd.get("fy"),10);
      const month = parseInt(fd.get("month"),10);
      DB.sim.period = { month, year: month >= 4 ? fy : fy + 1 };
      save(); render();
    });
    const ric = document.getElementById("returns-info-close");
    if(ric) ric.addEventListener("click", e => { e.preventDefault(); returnsInfoDismissed = true; render(); });
    const v2b = document.getElementById("view-2b");
    if(v2b) v2b.addEventListener("click", () => showItcStatement("GSTR-2B (Monthly ITC Statement)", DB.sim.period));
    const v2bq = document.getElementById("view-2bq");
    if(v2bq) v2bq.addEventListener("click", () => showItcStatement("GSTR-2B (Quarterly ITC Statement)", DB.sim.period));
    const v2a = document.getElementById("view-2a");
    if(v2a) v2a.addEventListener("click", () => showItcStatement("GSTR-2A (Auto-drafted Inward Supplies)", DB.sim.period));
    const dl2b = document.getElementById("dl-2b");
    if(dl2b) dl2b.addEventListener("click", () => downloadCSV("gstr2b.csv", itcStatementRows(DB.sim.period)));
    const dl2bq = document.getElementById("dl-2bq");
    if(dl2bq) dl2bq.addEventListener("click", () => downloadCSV("gstr2b-quarterly.csv", itcStatementRows(DB.sim.period)));
    const dl2a = document.getElementById("dl-2a");
    if(dl2a) dl2a.addEventListener("click", () => downloadCSV("gstr2a.csv", itcStatementRows(DB.sim.period)));
    const dl1 = document.getElementById("dl-gstr1");
    if(dl1) dl1.addEventListener("click", () => {
      const rows = [["Invoice No.","Date","Buyer GSTIN","Taxable Value","CGST","SGST","IGST","Total Tax"]];
      periodInvoices(DB.sim.period).forEach(i => rows.push([i.invNo, i.invDate, i.gstin||"—", i.value, i.cgst, i.sgst, i.igst, i.total]));
      downloadCSV("gstr1.csv", rows);
    });
    const dl3b = document.getElementById("dl-gstr3b");
    if(dl3b) dl3b.addEventListener("click", () => {
      const c = gstr3bCalc(DB.sim.period);
      downloadCSV("gstr3b.csv", [["Table 3.1 Taxable Value", c.outwardValue],["Table 3.1 Tax", c.outwardTax],["Net ITC", c.netItc],["Net Payable", c.netPayable]]);
    });

    // GSTR-1 tabs
    document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { gstr1Tab = b.dataset.tab; gstr1SubTab = "taxpayer"; showInvForm = false; editingInvId = null; render(); }));
    document.querySelectorAll("[data-subtab]").forEach(b => b.addEventListener("click", () => { gstr1SubTab = b.dataset.subtab; render(); }));
    const addToggle = document.getElementById("inv-add-toggle");
    if(addToggle) addToggle.addEventListener("click", () => { showInvForm = !showInvForm; editingInvId = null; render(); });
    document.querySelectorAll("[data-edit-inv]").forEach(b => b.addEventListener("click", e => {
      e.preventDefault();
      editingInvId = b.dataset.editInv; showInvForm = true; render();
    }));
    document.querySelectorAll("[data-del-inv]").forEach(b => b.addEventListener("click", () => {
      DB.sim.invoices = DB.sim.invoices.filter(i => i.id !== b.dataset.delInv);
      save(); render();
    }));
    const invCancel = document.getElementById("inv-form-cancel");
    if(invCancel) invCancel.addEventListener("click", () => { showInvForm = false; editingInvId = null; render(); });

    const invForm = document.getElementById("inv-form");
    if(invForm) invForm.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(invForm);
      const value = parseFloat(fd.get("value")) || 0;
      const rate = parseFloat(fd.get("rate")) || 0;
      const inter = fd.get("pos") === "inter";
      const split = taxSplit(value, rate, inter);
      const data = {
        type: gstr1Tab, periodKey: periodKey(DB.sim.period),
        invNo: String(fd.get("invNo")||"").trim(), invDate: String(fd.get("invDate")||""),
        gstin: fd.get("gstin") ? String(fd.get("gstin")).trim().toUpperCase() : "",
        buyerState: fd.get("buyerState") ? String(fd.get("buyerState")) : "",
        shipNo: fd.get("shipNo") ? String(fd.get("shipNo")) : "",
        shipDate: fd.get("shipDate") ? String(fd.get("shipDate")) : "",
        hsn: String(fd.get("hsn")||"").trim(), value, rate, inter,
        cgst: split.cgst, sgst: split.sgst, igst: split.igst, total: split.total
      };
      if(!data.invNo || value <= 0){ alert("Invoice number and a positive taxable value are required."); return; }
      if((gstr1Tab==="B2B"||gstr1Tab==="CDN") && data.gstin.length !== 15){ alert("Please enter a valid 15-character buyer GSTIN."); return; }
      if(editingInvId){
        const inv = DB.sim.invoices.find(i=>i.id===editingInvId);
        if(inv) Object.assign(inv, data);
        editingInvId = null;
      } else {
        DB.sim.invoices.push(Object.assign({ id: uid("INV") }, data));
      }
      showInvForm = false;
      save(); render();
    });

    const g1Submit = document.getElementById("gstr1-submit");
    if(g1Submit) g1Submit.addEventListener("click", () => {
      const invs = periodInvoices(DB.sim.period);
      if(!invs.length){ alert("Add at least one invoice before filing GSTR-1."); return; }
      askOtp("File GSTR-1", () => {
        const a = arn();
        DB.sim.gstr1Filed[periodKey(DB.sim.period)] = { arn:a, date: todayStr() };
        DB.sim.filedReturns.unshift({ form:"GSTR-1", period: periodLabel(DB.sim.period), arn:a, date: todayStr(), status:"Filed" });
        const sum = gstr1Summary(DB.sim.period);
        const totTax = Object.values(sum).reduce((x,s)=>x+s.t,0);
        DB.sim.ledger.liability += totTax;
        addTxn("Debit", "GSTR-1 filed — tax liability " + periodLabel(DB.sim.period), totTax);
        save(); render();
      });
    });

    // GSTR-3B confirm/cancel + ITC reversed
    const g3Confirm = document.getElementById("g3-confirm");
    if(g3Confirm) g3Confirm.addEventListener("click", () => {
      const get = n => parseFloat((document.querySelector(`[data-cell="${n}"]`)||{}).value) || 0;
      DB.sim.gstr3bOverride[periodKey(DB.sim.period)] = {
        outwardValue: get("a_value") + get("b_value") + get("c_value") + get("e_value"),
        outwardTax: get("a_igst") + get("a_cgst") + get("a_sgst") + get("b_igst") + get("d_igst"),
        igst: get("a_igst") + get("b_igst") + get("d_igst"),
        cgst: get("a_cgst") + get("d_cgst"),
        sgst: get("a_sgst") + get("d_sgst")
      };
      const rev = document.getElementById("itc-reversed");
      if(rev) DB.sim.itcReversed[periodKey(DB.sim.period)] = parseFloat(rev.value) || 0;
      save(); render();
    });
    const g3Cancel = document.getElementById("g3-cancel");
    if(g3Cancel) g3Cancel.addEventListener("click", () => {
      delete DB.sim.gstr3bOverride[periodKey(DB.sim.period)];
      delete DB.sim.itcReversed[periodKey(DB.sim.period)];
      save(); render();
    });
    const g3Pay = document.getElementById("g3-pay-challan");
    if(g3Pay) g3Pay.addEventListener("click", () => {
      const c = gstr3bCalc(DB.sim.period);
      const cp = cpin();
      DB.sim.challans.unshift({ cpin:cp, amount: Math.round(c.totalPayable*100)/100, head:"Mixed (CGST+SGST)", mode:"E-Payment", date: todayStr(), status:"Paid", period: periodLabel(DB.sim.period) });
      DB.sim.ledger.cash += c.totalPayable;
      addTxn("Credit", "Challan " + cp + " paid — GSTR-3B " + periodLabel(DB.sim.period), c.totalPayable);
      save(); render();
    });
    const g3File = document.getElementById("g3-file");
    if(g3File) g3File.addEventListener("click", () => {
      const c = gstr3bCalc(DB.sim.period);
      askOtp("File GSTR-3B", () => {
        const a = arn();
        DB.sim.gstr3bFiled[periodKey(DB.sim.period)] = { arn:a, date: todayStr() };
        DB.sim.filedReturns.unshift({ form:"GSTR-3B", period: periodLabel(DB.sim.period), arn:a, date: todayStr(), status:"Filed" });
        DB.sim.ledger.cash -= c.totalPayable;
        DB.sim.ledger.liability = Math.max(0, DB.sim.ledger.liability - c.liability);
        DB.sim.ledger.itc = Math.max(0, DB.sim.ledger.itc - c.netItc);
        addTxn("Debit", "GSTR-3B filed — tax paid " + periodLabel(DB.sim.period), c.totalPayable);
        save(); render();
      });
    });

    // Annual returns
    const g9 = document.getElementById("g9-file");
    if(g9) g9.addEventListener("click", () => askOtp("File GSTR-9", () => {
      const a = arn(); const fy = fyOf(DB.sim.period);
      DB.sim.gstr9Filed[fy] = { arn:a, date: todayStr() };
      DB.sim.filedReturns.unshift({ form:"GSTR-9", period:"FY "+fy+"-"+String(fy+1).slice(2), arn:a, date: todayStr(), status:"Filed" });
      save(); render();
    }));
    const g4 = document.getElementById("g4-file");
    if(g4) g4.addEventListener("click", () => askOtp("File GSTR-4", () => {
      const a = arn(); const fy = fyOf(DB.sim.period);
      DB.sim.gstr4Filed[fy] = { arn:a, date: todayStr() };
      DB.sim.filedReturns.unshift({ form:"GSTR-4", period:"FY "+fy+"-"+String(fy+1).slice(2), arn:a, date: todayStr(), status:"Filed" });
      save(); render();
    }));
    const cmp = document.getElementById("cmp08-file");
    if(cmp) cmp.addEventListener("click", () => askOtp("File CMP-08", () => {
      const a = arn(); const q = "Q" + quarterOf(DB.sim.period) + " FY" + fyOf(DB.sim.period);
      DB.sim.cmp08Filed[q] = { arn:a, date: todayStr() };
      DB.sim.filedReturns.unshift({ form:"CMP-08", period:q, arn:a, date: todayStr(), status:"Filed" });
      save(); render();
    }));

    // e-Way Bill
    const ewb = document.getElementById("ewb-form");
    if(ewb) ewb.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(ewb);
      const inv = DB.sim.invoices.find(i=>i.id===fd.get("invoiceId"));
      if(!inv){ alert("Select an invoice first."); return; }
      const dist = parseInt(fd.get("distance")) || 0;
      const days = Math.max(1, Math.ceil(dist/200));
      DB.sim.ewaybills.unshift({
        no: ewayNo(), invoiceNo: inv.invNo, from: String(fd.get("from")), to: String(fd.get("to")),
        vehicle: String(fd.get("vehicle")), distance: dist, validity: days + " day(s)", status:"Active", date: todayStr()
      });
      save(); render();
    });
    document.querySelectorAll("[data-ewb-cancel]").forEach(b => b.addEventListener("click", () => {
      const bill = DB.sim.ewaybills.find(x=>x.no===b.dataset.ewbCancel);
      if(bill){ bill.status = "Cancelled"; save(); render(); }
    }));
    document.querySelectorAll("[data-ewb-ext]").forEach(b => b.addEventListener("click", () => {
      const bill = DB.sim.ewaybills.find(x=>x.no===b.dataset.ewbExt);
      if(bill){ bill.validity = "Extended (+1 day)"; save(); render(); }
    }));

    // e-Invoice
    const eirn = document.getElementById("eirn-form");
    if(eirn) eirn.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(eirn);
      const inv = DB.sim.invoices.find(i=>i.id===fd.get("invoiceId"));
      if(!inv){ alert("Select a B2B invoice first."); return; }
      DB.sim.einvoices.unshift({ irn: irn(), invoiceNo: inv.invNo, ackNo: "ACK" + String(Date.now()).slice(-8), date: todayStr(), status:"Active" });
      save(); render();
    });
    document.querySelectorAll("[data-eirn-cancel]").forEach(b => b.addEventListener("click", () => {
      const e = DB.sim.einvoices.find(x=>x.irn===b.dataset.eirnCancel);
      if(e){ e.status = "Cancelled"; save(); render(); }
    }));

    // Challan grid
    const grid = document.getElementById("challan-grid");
    if(grid){
      const recalc = () => {
        let grand = 0;
        grid.querySelectorAll("tr[data-head]").forEach(row => {
          let t = 0;
          row.querySelectorAll(".ch-cell").forEach(c => { t += parseFloat(c.value) || 0; });
          row.querySelector(".ch-total").textContent = num(t);
          grand += t;
        });
        document.getElementById("challan-total").textContent = num(grand);
        document.getElementById("challan-words").textContent = numWords(grand) + " Rupees Only";
      };
      grid.querySelectorAll(".ch-cell").forEach(c => c.addEventListener("input", recalc));
      recalc();
      document.querySelectorAll("[data-mode]").forEach(l => l.addEventListener("click", () => {
        document.querySelectorAll("[data-mode]").forEach(x=>x.classList.remove("selected"));
        l.classList.add("selected");
      }));
      const collect = () => {
        const rows = [];
        grid.querySelectorAll("tr[data-head]").forEach(row => {
          let t = 0;
          row.querySelectorAll(".ch-cell").forEach(c => { t += parseFloat(c.value) || 0; });
          if(t > 0) rows.push({ head: row.dataset.head, amount: t });
        });
        return rows;
      };
      const mode = () => (document.querySelector('input[name="paymode"]:checked')||{}).value || "E-Payment";
      const gen = (payNow) => {
        const rows = collect();
        const total = rows.reduce((a,r)=>a+r.amount,0);
        if(total <= 0){ alert("Enter at least one tax liability amount."); return; }
        const cp = cpin();
        const head = rows.length === 1 ? rows[0].head : "Mixed (CGST+SGST)";
        const ch = { cpin:cp, amount: Math.round(total*100)/100, head, mode: mode(), date: todayStr(), status: payNow ? "Paid" : "Pending", period: periodLabel(DB.sim.period) };
        DB.sim.challans.unshift(ch);
        if(payNow){
          DB.sim.ledger.cash += ch.amount;
          addTxn("Credit", "Challan " + cp + " paid via " + ch.mode, ch.amount);
        }
        save(); render();
      };
      const g = document.getElementById("challan-generate");
      if(g) g.addEventListener("click", () => {
        if(mode() === "E-Payment") askOtp("Pay challan via E-Payment", () => gen(true));
        else gen(false);
      });
      const sv = document.getElementById("challan-save");
      if(sv) sv.addEventListener("click", () => gen(false));
    }
    document.querySelectorAll("[data-ctab]").forEach(b => b.addEventListener("click", () => { challanTab = b.dataset.ctab; render(); }));
    document.querySelectorAll("[data-pay]").forEach(b => b.addEventListener("click", () => {
      const c = DB.sim.challans.find(x=>x.cpin===b.dataset.pay);
      if(!c) return;
      askOtp("Pay challan " + c.cpin, () => {
        c.status = "Paid";
        DB.sim.ledger.cash += c.amount;
        addTxn("Credit", "Challan " + c.cpin + " paid via " + c.mode, c.amount);
        save(); render();
      });
    }));

    // Purchases (ITC)
    const pf = document.getElementById("purchase-form");
    if(pf) pf.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(pf);
      const value = parseFloat(fd.get("value")) || 0;
      const rate = parseFloat(fd.get("rate")) || 0;
      if(value <= 0){ alert("Enter a positive taxable value."); return; }
      DB.sim.purchases.push({ id: uid("PUR"), periodKey: periodKey(DB.sim.period), invNo: String(fd.get("invNo")), gstin: String(fd.get("gstin")||""), value, rate, tax: value*rate/100 });
      save(); render();
    });

    // RCM
    const rf2 = document.getElementById("rcm-form");
    if(rf2) rf2.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(rf2);
      const value = parseFloat(fd.get("value")) || 0;
      const rate = parseFloat(fd.get("rate")) || 0;
      if(value <= 0){ alert("Enter a positive taxable value."); return; }
      DB.sim.rcmPurchases.push({ id: uid("RCM"), periodKey: periodKey(DB.sim.period), supplier: String(fd.get("supplier")), value, rate, tax: value*rate/100 });
      save(); render();
    });

    // Registration wizard
    document.querySelectorAll("[data-regtab]").forEach(b => b.addEventListener("click", () => { regTab = b.dataset.regtab; regStep = 1; render(); }));
    const regf = document.getElementById("reg-form");
    if(regf) regf.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(regf);
      const pan = String(fd.get("pan")||"").trim().toUpperCase();
      if(!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)){ alert("Enter a valid PAN (e.g. ABCDE1234F)."); return; }
      const mobile = String(fd.get("mobile")||"").trim();
      if(!/^[0-9]{10}$/.test(mobile)){ alert("Enter a valid 10-digit mobile number."); return; }
      if(String(fd.get("iam")) === "Select"){ alert("Please select 'I am a'."); return; }
      if(String(fd.get("state")) === "Select"){ alert("Please select State / UT."); return; }
      regData = { iam: String(fd.get("iam")), state: String(fd.get("state")), district: String(fd.get("district")||""), legalName: String(fd.get("legalName")), pan, email: String(fd.get("email")), mobile };
      regStep = 2; render();
    });
    const regBack = document.getElementById("reg-back");
    if(regBack) regBack.addEventListener("click", () => { regStep = 1; render(); });
    const regOtp = document.getElementById("reg-otp-verify");
    if(regOtp) regOtp.addEventListener("click", () => {
      const code = Array.from(document.querySelectorAll("#otp-box input")).map(i=>i.value).join("");
      if(code.length !== 6){ alert("Please enter the 6-digit OTP."); return; }
      regStep = 3; render();
    });
    const regbBack = document.getElementById("regb-back");
    if(regbBack) regbBack.addEventListener("click", () => { regStep = 2; render(); });
    const regb = document.getElementById("regb-form");
    if(regb) regb.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(regb);
      const trn = "TRN" + String(Date.now()).slice(-10);
      const a = arn();
      const stateCode = String(STATES.indexOf(regData.state) + 1).padStart(2,"0");
      const gstin = stateCode + regData.pan + "1Z" + Math.floor(Math.random()*9+1);
      DB.sim.registrations.unshift({ trn, arn:a, gstin, legalName: regData.legalName, date: todayStr(), status:"Approved" });
      regStep = 4;
      save(); render();
    });
    const regAgain = document.getElementById("reg-again");
    if(regAgain) regAgain.addEventListener("click", () => { regStep = 1; regData = {}; render(); });
    const trnf = document.getElementById("trn-form");
    if(trnf) trnf.addEventListener("submit", e => {
      e.preventDefault();
      const trn = String(new FormData(trnf).get("trn")).trim().toUpperCase();
      const r = DB.sim.registrations.find(x=>x.trn.toUpperCase()===trn);
      document.getElementById("trn-result").innerHTML = r
        ? `<div class="sim-alert success">Application found: <b>${esc(r.legalName)}</b> · GSTIN <span class="mono">${r.gstin}</span> · Status: <b>${r.status}</b></div>`
        : `<div class="sim-alert error">No application found for this TRN. Please check and try again.</div>`;
    });

    // Downloads (acknowledgement = printable view)
    document.querySelectorAll("[data-dl]").forEach(b => b.addEventListener("click", () => {
      const f = DB.sim.filedReturns.find(x=>x.arn===b.dataset.dl);
      if(!f) return;
      const w = window.open("", "_blank");
      if(w){
        w.document.write(`<html><head><title>Acknowledgement ${f.arn}</title></head><body style="font-family:Arial;padding:40px">
          <h2>Acknowledgement of Filing (Simulated)</h2>
          <p><b>Form:</b> ${esc(f.form)}<br><b>Period:</b> ${esc(f.period)}<br><b>ARN:</b> ${esc(f.arn)}<br><b>Date:</b> ${esc(f.date)}<br><b>Status:</b> ${esc(f.status)}<br><b>GSTIN:</b> ${esc(DB.sim.taxpayer.gstin)}</p>
          <p><i>This is a simulated acknowledgement from the GSTSim practice portal. It has no legal validity.</i></p>
          <script>window.print()<\/script></body></html>`);
        w.document.close();
      }
    }));
  }

  return { render };
})();
