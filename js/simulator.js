/* ============================================================
   GSTSim — GST Portal Simulator
   A practice replica of the GST portal workflow:
   login, dashboard, GSTR-1, GSTR-3B, e-Way Bill, e-Invoice,
   challan payments, ledgers, registration, filing status.
   All data is stored locally in the browser. No real filing.
   ============================================================ */

const Simulator = (() => {
  let view = "dashboard";           // current sub-view
  let gstr1Tab = "B2B";             // active GSTR-1 tab
  let otpCallback = null;           // pending OTP action
  let modalHtml = "";

  const STATES = ["Andhra Pradesh","Assam","Bihar","Chhattisgarh","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu & Kashmir","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Odisha","Punjab","Rajasthan","Tamil Nadu","Telangana","Uttar Pradesh","Uttarakhand","West Bengal","Other State"];
  const RATES = [0,5,12,18,28];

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
    const sum = { B2B:{v:0,t:0,n:0}, "B2C-L":{v:0,t:0,n:0}, "B2C-S":{v:0,t:0,n:0}, EXP:{v:0,t:0,n:0}, CDN:{v:0,t:0,n:0}, CDNR:{v:0,t:0,n:0} };
    invs.forEach(i => { const s = sum[i.type]; if(s){ s.v += i.value; s.t += i.total; s.n++; } });
    return sum;
  }
  function gstr3bCalc(p){
    const s = gstr1Summary(p);
    const outwardValue = s.B2B.v + s["B2C-L"].v + s["B2C-S"].v + s.EXP.v + s.CDN.v + s.CDNR.v;
    const outwardTax = s.B2B.t + s["B2C-L"].t + s["B2C-S"].t + s.EXP.t + s.CDN.t + s.CDNR.t;
    // RCM tax for the period
    const k = periodKey(p);
    const rcm = DB.sim.rcmPurchases.filter(r => r.periodKey === k);
    const rcmTax = rcm.reduce((a,r)=>a+r.tax,0);
    const liability = outwardTax + rcmTax;
    const itcAvailable = DB.sim.purchases.filter(x=>x.periodKey===k).reduce((a,x)=>a+x.tax,0) + rcmTax;
    const itcReversed = 0;
    const netItc = Math.max(0, itcAvailable - itcReversed);
    const netPayable = Math.max(0, liability - netItc);
    // interest if late: due 20th of next month
    const due = new Date(p.year, p.month, 20); // month is 1-based; next month = index p.month
    const today = new Date(); today.setHours(0,0,0,0);
    let daysLate = 0;
    if(today > due) daysLate = Math.floor((today - due) / 86400000);
    const interest = netPayable * 0.18 * daysLate / 365;
    const lateFee = daysLate > 0 ? Math.min(10000, 50 * daysLate) : 0;
    return { outwardValue, outwardTax, rcmTax, liability, itcAvailable, itcReversed, netItc, netPayable, daysLate, interest, lateFee, totalPayable: netPayable + interest + lateFee };
  }
  function addTxn(type, desc, amount){
    DB.sim.ledgerTxns.unshift({ date: todayStr(), time: nowTimeStr(), type, desc, amount });
    if(DB.sim.ledgerTxns.length > 200) DB.sim.ledgerTxns.length = 200;
  }
  function dueDateStr(p, day){
    const d = new Date(p.year, p.month, day);
    return d.toLocaleDateString("en-IN", {day:"2-digit", month:"short", year:"numeric"});
  }

  /* ---------------- OTP modal ---------------- */
  function askOtp(title, onOk){
    otpCallback = onOk;
    modalHtml = `
      <div class="modal-overlay" id="otp-overlay">
        <div class="modal">
          <h3>🔐 ${esc(title)}</h3>
          <p class="small">A 6-digit OTP has been sent to your registered mobile <b>${esc(DB.sim.taxpayer.mobile)}</b> (simulated).</p>
          <div class="otp-box" id="otp-box">
            ${[0,1,2,3,4,5].map(i=>`<input maxlength="1" inputmode="numeric" data-i="${i}">`).join("")}
          </div>
          <p class="small text-center" style="text-align:center">Demo mode: enter any 6 digits.</p>
          <div class="close-row">
            <button class="sim-btn light" id="otp-cancel">Cancel</button>
            <button class="sim-btn green" id="otp-verify">Verify & Continue</button>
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
  function renderModal(){
    let m = document.getElementById("sim-modal-root");
    if(!m){ m = document.createElement("div"); m.id = "sim-modal-root"; document.body.appendChild(m); }
    m.innerHTML = modalHtml;
  }

  /* ---------------- layout ---------------- */
  function layout(content){
    const t = DB.sim.taxpayer;
    const menu = [
      ["Dashboard","dashboard","📊"],
      ["GSTR-1 (Outward Supplies)","gstr1","🧾"],
      ["GSTR-3B (Summary Return)","gstr3b","📋"],
      ["Annual Return (GSTR-9 / GSTR-4)","annual","📅"],
      ["e-Way Bill","ewaybill","🚚"],
      ["e-Invoice","einvoice","🔗"],
      ["Payments & Challan","payments","💳"],
      ["Ledgers","ledgers","📒"],
      ["Reverse Charge (RCM)","rcm","🔄"],
      ["New Registration","registration","📝"],
      ["Filing Status & Downloads","filingstatus","✅"]
    ];
    return `
    <div class="sim-shell">
      <div class="sim-banner">⚠️ Practice simulator — this is NOT the real GST portal. Nothing here is filed with the Government. Data stays in your browser.</div>
      <div class="sim-header">
        <div class="sim-header-inner">
          <div class="sim-emblem">GST</div>
          <div class="sim-title">Goods and Services Tax — Practice Portal<small>Simulated environment for learning</small></div>
          <div class="sim-user">
            <b>${esc(t.legalName)}</b><br>
            <span class="mono">${esc(t.gstin)}</span><br>
            <a href="#" id="sim-logout" style="color:#fcd34d;font-size:12px">Logout</a>
          </div>
        </div>
      </div>
      <div class="sim-layout">
        <aside class="sim-side">
          <h5>Services</h5>
          ${menu.map(m=>`<a href="#" data-view="${m[1]}" class="${view===m[1]?"active":""}">${m[2]} ${m[0]}</a>`).join("")}
          <h5>Period</h5>
          <div style="padding:4px 16px">
            <select id="sim-period" style="width:100%;padding:7px;border:1.5px solid #cbd5e1;border-radius:6px">
              ${periodOptions()}
            </select>
          </div>
          <h5>Help</h5>
          <a href="#" data-view="help">❓ How this simulator works</a>
          <a href="#" id="sim-reset">🗑️ Reset simulator data</a>
        </aside>
        <div class="sim-main">${content}</div>
      </div>
    </div>`;
  }
  function periodOptions(){
    const opts = [];
    const now = new Date();
    for(let i=0;i<6;i++){
      const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
      const p = { month: d.getMonth()+1, year: d.getFullYear() };
      const k = periodKey(p);
      opts.push(`<option value="${k}" ${k===periodKey(DB.sim.period)?"selected":""}>${periodLabel(p)}</option>`);
    }
    return opts.join("");
  }
  function parsePeriodKey(k){ const [y,m] = k.split("-").map(Number); return { month:m, year:y }; }

  /* ---------------- views ---------------- */
  function vDashboard(){
    const p = DB.sim.period, k = periodKey(p);
    const g1 = DB.sim.gstr1Filed[k], g3 = DB.sim.gstr3bFiled[k];
    const calc = gstr3bCalc(p);
    const filedCount = DB.sim.filedReturns.length;
    return `
      <h2>Dashboard</h2>
      <div class="crumb">Home / Dashboard &nbsp;|&nbsp; Period: <b>${periodLabel(p)}</b></div>
      <div class="sim-kpis">
        <div class="sim-kpi"><b>${inr(DB.sim.ledger.cash)}</b><span>Electronic Cash Ledger</span></div>
        <div class="sim-kpi"><b>${inr(DB.sim.ledger.itc)}</b><span>Electronic Credit Ledger (ITC)</span></div>
        <div class="sim-kpi"><b>${inr(DB.sim.ledger.liability)}</b><span>Electronic Liability Register</span></div>
        <div class="sim-kpi"><b>${filedCount}</b><span>Returns Filed (all periods)</span></div>
      </div>
      <div class="sim-card">
        <h3>Returns Due — ${periodLabel(p)}</h3>
        <table class="sim-table">
          <thead><tr><th>Return</th><th>Due Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            <tr><td><b>GSTR-1</b> — Outward Supplies</td><td>${dueDateStr(p,11)}</td>
              <td>${g1?`<span class="tag tag-green">Filed · ${g1.arn}</span>`:`<span class="tag tag-amber">Pending</span>`}</td>
              <td><button class="sim-btn" data-go="gstr1">${g1?"View":"File Now"}</button></td></tr>
            <tr><td><b>GSTR-3B</b> — Summary Return</td><td>${dueDateStr(p,20)}</td>
              <td>${g3?`<span class="tag tag-green">Filed · ${g3.arn}</span>`:`<span class="tag tag-amber">Pending</span>`}</td>
              <td><button class="sim-btn" data-go="gstr3b">${g3?"View":"File Now"}</button></td></tr>
            <tr><td><b>GSTR-9</b> — Annual Return</td><td>31 Dec ${p.year}</td>
              <td>${DB.sim.gstr9Filed[p.year]?`<span class="tag tag-green">Filed</span>`:`<span class="tag tag-blue">Not due yet</span>`}</td>
              <td><button class="sim-btn light" data-go="annual">Open</button></td></tr>
          </tbody>
        </table>
      </div>
      <div class="sim-card">
        <h3>Quick Actions</h3>
        <div class="flex">
          <button class="sim-btn" data-go="gstr1">🧾 Add Sales Invoice</button>
          <button class="sim-btn" data-go="gstr3b">📋 File GSTR-3B</button>
          <button class="sim-btn amber" data-go="ewaybill">🚚 Generate e-Way Bill</button>
          <button class="sim-btn amber" data-go="einvoice">🔗 Generate IRN</button>
          <button class="sim-btn green" data-go="payments">💳 Create Challan</button>
          <button class="sim-btn light" data-go="registration">📝 New Registration</button>
        </div>
      </div>
      <div class="sim-card">
        <h3>Taxpayer Details</h3>
        <table class="sim-table">
          <tbody>
            <tr><td style="width:220px"><b>Legal Name</b></td><td>${esc(DB.sim.taxpayer.legalName)}</td></tr>
            <tr><td><b>GSTIN</b></td><td class="mono">${esc(DB.sim.taxpayer.gstin)}</td></tr>
            <tr><td><b>PAN</b></td><td class="mono">${esc(DB.sim.taxpayer.pan)}</td></tr>
            <tr><td><b>State</b></td><td>${esc(DB.sim.taxpayer.state)} (${esc(DB.sim.taxpayer.stateCode)})</td></tr>
            <tr><td><b>Registration Date</b></td><td>${esc(DB.sim.taxpayer.regDate)}</td></tr>
            <tr><td><b>Filing Frequency</b></td><td>${esc(DB.sim.taxpayer.filingType)}</td></tr>
          </tbody>
        </table>
      </div>
      ${calc.netPayable>0 && !g3 ? `<div class="sim-alert warn">Estimated net tax payable for ${periodLabel(p)}: <b>${inr(calc.netPayable)}</b> (based on invoices entered so far). File GSTR-3B to settle.</div>`:""}
    `;
  }

  function vGstr1(){
    const p = DB.sim.period, k = periodKey(p);
    const filed = DB.sim.gstr1Filed[k];
    const invs = periodInvoices(p);
    const sum = gstr1Summary(p);
    const tabs = [["B2B","B2B (Registered)"],["B2C-L","B2C (Large)"],["B2C-S","B2C (Others)"],["EXP","Exports"],["CDN","CDN (Registered)"],["CDNR","CDNUR"]];
    const tabInvs = invs.filter(i=>i.type===gstr1Tab);
    const isCDN = gstr1Tab==="CDN" || gstr1Tab==="CDNR";

    let form = "";
    if(!filed){
      form = `
      <div class="sim-card">
        <h3>Add ${isCDN?"Credit / Debit Note":"Invoice"} — ${tabs.find(t=>t[0]===gstr1Tab)[1]}</h3>
        <form id="inv-form" class="sim-form">
          <div class="sim-field"><label>${isCDN?"Note No.":"Invoice No."} *</label><input name="invNo" required placeholder="e.g. INV-001"></div>
          <div class="sim-field"><label>Date *</label><input name="invDate" type="date" required value="${p.year}-${String(p.month).padStart(2,"0")}-15"></div>
          ${gstr1Tab==="B2B"||gstr1Tab==="CDN" ? `<div class="sim-field"><label>Buyer GSTIN *</label><input name="gstin" required maxlength="15" placeholder="e.g. 29ABCDE1234F1Z5"></div>`:""}
          ${gstr1Tab==="B2C-L" ? `<div class="sim-field"><label>Buyer State *</label><select name="buyerState">${STATES.map(s=>`<option>${s}</option>`).join("")}</select></div>`:""}
          ${gstr1Tab==="EXP" ? `<div class="sim-field"><label>Shipping Bill No. *</label><input name="shipNo" required placeholder="e.g. SB-2025-001"></div><div class="sim-field"><label>Shipping Bill Date *</label><input name="shipDate" type="date" required></div>`:""}
          <div class="sim-field"><label>Place of Supply *</label>
            <select name="pos"><option value="intra">Within State (CGST + SGST)</option><option value="inter">Other State (IGST)</option></select></div>
          <div class="sim-field"><label>HSN / SAC</label><input name="hsn" placeholder="e.g. 0901"></div>
          <div class="sim-field"><label>Taxable Value (₹) *</label><input name="value" type="number" min="0" step="0.01" required placeholder="0.00"></div>
          <div class="sim-field"><label>GST Rate *</label><select name="rate">${RATES.map(r=>`<option value="${r}">${r}%</option>`).join("")}</select></div>
          <div class="full"><button class="sim-btn green" type="submit">➕ Add to GSTR-1</button></div>
        </form>
      </div>`;
    }

    const rows = tabInvs.map(i => `
      <tr>
        <td class="mono">${esc(i.invNo)}</td>
        <td>${esc(i.invDate)}</td>
        <td>${i.gstin?`<span class="mono">${esc(i.gstin)}</span>`:(i.buyerState?esc(i.buyerState):"—")}</td>
        <td>${esc(i.hsn||"—")}</td>
        <td class="num">${num(i.value)}</td>
        <td class="num">${i.inter?num(i.igst):num(i.cgst)+" / "+num(i.sgst)}</td>
        <td class="num"><b>${num(i.total)}</b></td>
        <td>${filed?`<span class="tag tag-green">Locked</span>`:`<button class="sim-btn danger" data-del-inv="${i.id}">Delete</button>`}</td>
      </tr>`).join("");

    const sumRows = tabs.map(t => {
      const s = sum[t[0]];
      return `<tr><td>${t[1]}</td><td class="num">${s.n}</td><td class="num">${num(s.v)}</td><td class="num">${num(s.t)}</td></tr>`;
    }).join("");
    const totV = Object.values(sum).reduce((a,s)=>a+s.v,0);
    const totT = Object.values(sum).reduce((a,s)=>a+s.t,0);

    return `
      <h2>GSTR-1 — Return of Outward Supplies</h2>
      <div class="crumb">Returns / GSTR-1 &nbsp;|&nbsp; Period: <b>${periodLabel(p)}</b> &nbsp;|&nbsp; Due: ${dueDateStr(p,11)}</div>
      ${filed?`<div class="sim-alert success">✅ GSTR-1 filed for ${periodLabel(p)}. ARN: <b class="mono">${filed.arn}</b> on ${filed.date}. Data is locked — use GSTR-1A in a later period to amend.</div>`:""}
      <div class="sim-tabs">${tabs.map(t=>`<button data-tab="${t[0]}" class="${gstr1Tab===t[0]?"active":""}">${t[1]} (${sum[t[0]].n})</button>`).join("")}</div>
      ${form}
      <div class="sim-card">
        <h3>${tabs.find(t=>t[0]===gstr1Tab)[1]} — Entries</h3>
        ${tabInvs.length?`<table class="sim-table">
          <thead><tr><th>${isCDN?"Note No.":"Invoice No."}</th><th>Date</th><th>${gstr1Tab==="B2C-L"?"Buyer State":"Buyer GSTIN"}</th><th>HSN</th><th class="num">Taxable Value</th><th class="num">Tax (CGST/SGST or IGST)</th><th class="num">Total Tax</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table>`:`<p class="small">No entries in this table yet. Add an invoice above.</p>`}
      </div>
      <div class="sim-card">
        <h3>Summary — All Tables</h3>
        <table class="sim-table">
          <thead><tr><th>Table</th><th class="num">Count</th><th class="num">Taxable Value</th><th class="num">Tax</th></tr></thead>
          <tbody>${sumRows}</tbody>
          <tfoot><tr><td>Total</td><td class="num">${invs.length}</td><td class="num">${num(totV)}</td><td class="num">${num(totT)}</td></tr></tfoot>
        </table>
        ${!filed?`<div class="flex mt"><button class="sim-btn green" id="gstr1-submit">Submit → Verify → File GSTR-1</button>
        <span class="small">Filing is authenticated with OTP (simulated).</span></div>`:""}
      </div>`;
  }

  function vGstr3b(){
    const p = DB.sim.period, k = periodKey(p);
    const filed = DB.sim.gstr3bFiled[k];
    const g1 = DB.sim.gstr1Filed[k];
    const c = gstr3bCalc(p);
    const cash = DB.sim.ledger.cash;
    const canPay = cash >= c.totalPayable;

    return `
      <h2>GSTR-3B — Summary Return</h2>
      <div class="crumb">Returns / GSTR-3B &nbsp;|&nbsp; Period: <b>${periodLabel(p)}</b> &nbsp;|&nbsp; Due: ${dueDateStr(p,20)}</div>
      ${filed?`<div class="sim-alert success">✅ GSTR-3B filed for ${periodLabel(p)}. ARN: <b class="mono">${filed.arn}</b> on ${filed.date}.</div>`:""}
      ${!g1?`<div class="sim-alert warn">⚠️ GSTR-1 for this period is not filed yet. Table 3.1 below is auto-filled from the invoices you entered — file GSTR-1 first for a realistic flow.</div>`:""}
      <div class="sim-card">
        <h3>Table 3.1 — Tax on Outward Supplies (auto-filled from GSTR-1)</h3>
        <table class="sim-table">
          <thead><tr><th>Description</th><th class="num">Taxable Value</th><th class="num">Tax</th></tr></thead>
          <tbody>
            <tr><td>Outward taxable supplies (other than zero-rated, nil-rated, exempt)</td><td class="num">${num(c.outwardValue)}</td><td class="num">${num(c.outwardTax)}</td></tr>
            <tr><td>Reverse charge (RCM) liability</td><td class="num">—</td><td class="num">${num(c.rcmTax)}</td></tr>
            <tr><td><b>Total liability</b></td><td class="num"><b>${num(c.outwardValue)}</b></td><td class="num"><b>${num(c.liability)}</b></td></tr>
          </tbody>
        </table>
      </div>
      <div class="sim-card">
        <h3>Table 4 — Input Tax Credit</h3>
        <table class="sim-table">
          <tbody>
            <tr><td>ITC available (purchases + RCM)</td><td class="num">${num(c.itcAvailable)}</td></tr>
            <tr><td>ITC reversed</td><td class="num">${num(c.itcReversed)}</td></tr>
            <tr><td><b>Net ITC</b></td><td class="num"><b>${num(c.netItc)}</b></td></tr>
          </tbody>
        </table>
        <p class="small mt">Add purchase invoices under the <b>Ledgers</b> page (or RCM page) to increase ITC. ITC available is computed from purchases recorded for this period.</p>
      </div>
      <div class="sim-card">
        <h3>Computation of Net Payable</h3>
        <table class="sim-table">
          <tbody>
            <tr><td>Tax liability</td><td class="num">${num(c.liability)}</td></tr>
            <tr><td>Less: Net ITC</td><td class="num">(${num(c.netItc)})</td></tr>
            <tr><td><b>Net cash payable</b></td><td class="num"><b>${num(c.netPayable)}</b></td></tr>
            ${c.daysLate>0?`<tr><td>Interest @18% p.a. (${c.daysLate} days late)</td><td class="num">${num(c.interest)}</td></tr>
            <tr><td>Late fee (₹50/day, max ₹10,000)</td><td class="num">${num(c.lateFee)}</td></tr>`:""}
            <tr><td><b>Total payable</b></td><td class="num"><b>${num(c.totalPayable)}</b></td></tr>
            <tr><td>Cash ledger balance</td><td class="num">${num(cash)}</td></tr>
          </tbody>
        </table>
        ${!filed?`
        <div class="flex mt">
          ${c.totalPayable>0 && !canPay?`<button class="sim-btn amber" id="g3-pay-challan">💳 Pay ${inr(c.totalPayable)} via Challan</button>`:""}
          <button class="sim-btn green" id="g3-file" ${c.totalPayable>0 && !canPay?"disabled":""}>File GSTR-3B</button>
          ${c.totalPayable>0 && !canPay?`<span class="small">Insufficient cash ledger balance — pay through a challan first.</span>`:`<span class="small">Filing is authenticated with OTP (simulated).</span>`}
        </div>`:""}
      </div>`;
  }

  function vAnnual(){
    const p = DB.sim.period;
    const fy = p.year;
    const g9 = DB.sim.gstr9Filed[fy], g4 = DB.sim.gstr4Filed[fy];
    const isComp = DB.sim.taxpayer.filingType === "Composition";
    return `
      <h2>Annual Return</h2>
      <div class="crumb">Returns / Annual &nbsp;|&nbsp; Financial Year: <b>${fy}-${String(fy+1).slice(2)}</b> &nbsp;|&nbsp; Due: 31 Dec ${fy}</div>
      <div class="sim-card">
        <h3>GSTR-9 — Annual Return ${isComp?"(not applicable for composition dealers)":""}</h3>
        ${g9?`<div class="sim-alert success">✅ GSTR-9 filed. ARN: <b class="mono">${g9.arn}</b> on ${g9.date}.</div>`
          :`<p class="small mb">Consolidates all monthly/quarterly returns of the financial year and reconciles turnover and tax with your books.</p>
            <button class="sim-btn green" id="g9-file" ${isComp?"disabled":""}>File GSTR-9</button>`}
      </div>
      <div class="sim-card">
        <h3>GSTR-4 — Annual Return for Composition Dealers</h3>
        ${g4?`<div class="sim-alert success">✅ GSTR-4 filed. ARN: <b class="mono">${g4.arn}</b> on ${g4.date}.</div>`
          :`<p class="small mb">Due by 30th April following the financial year. Quarterly payments are made through CMP-08.</p>
            <button class="sim-btn green" id="g4-file" ${!isComp?"disabled":""}>File GSTR-4</button>`}
      </div>
      <div class="sim-card">
        <h3>CMP-08 — Quarterly Challan-cum-Return (Composition)</h3>
        <p class="small mb">Composition dealers pay tax quarterly through CMP-08 by the 18th of the month following the quarter.</p>
        <button class="sim-btn" id="cmp08-file" ${!isComp?"disabled":""}>File CMP-08 for current quarter</button>
        ${Object.keys(DB.sim.cmp08Filed).length?`<table class="sim-table mt"><thead><tr><th>Quarter</th><th>ARN</th><th>Date</th></tr></thead><tbody>
          ${Object.entries(DB.sim.cmp08Filed).map(([q,v])=>`<tr><td>${q}</td><td class="mono">${v.arn}</td><td>${v.date}</td></tr>`).join("")}</tbody></table>`:""}
      </div>`;
  }

  function vEwaybill(){
    const invs = DB.sim.invoices;
    const bills = DB.sim.ewaybills;
    return `
      <h2>e-Way Bill</h2>
      <div class="crumb">e-Way Bill / Generate & Manage</div>
      <div class="sim-card">
        <h3>Generate e-Way Bill</h3>
        <form id="ewb-form" class="sim-form">
          <div class="sim-field"><label>Invoice *</label>
            <select name="invoiceId" required>
              <option value="">— Select an invoice —</option>
              ${invs.map(i=>`<option value="${i.id}">${esc(i.invNo)} · ${inr(i.value)} · ${esc(i.invDate)}</option>`).join("")}
            </select></div>
          <div class="sim-field"><label>From (dispatch) *</label><input name="from" required placeholder="e.g. Salem, Tamil Nadu"></div>
          <div class="sim-field"><label>To (destination) *</label><input name="to" required placeholder="e.g. Kochi, Kerala"></div>
          <div class="sim-field"><label>Vehicle No. *</label><input name="vehicle" required placeholder="e.g. TN 30 AB 1234"></div>
          <div class="sim-field"><label>Distance (km) *</label><input name="distance" type="number" min="1" required placeholder="e.g. 450"></div>
          <div class="full"><button class="sim-btn green" type="submit">Generate e-Way Bill</button>
          <span class="small"> Validity: 1 day per 200 km. Add invoices in GSTR-1 first.</span></div>
        </form>
      </div>
      <div class="sim-card">
        <h3>Generated e-Way Bills (${bills.length})</h3>
        ${bills.length?`<table class="sim-table">
          <thead><tr><th>e-Way Bill No.</th><th>Invoice</th><th>Route</th><th>Vehicle</th><th>Validity</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${bills.map(b=>`<tr>
            <td class="mono">${b.no}</td><td>${esc(b.invoiceNo)}</td>
            <td>${esc(b.from)} → ${esc(b.to)}</td><td class="mono">${esc(b.vehicle)}</td>
            <td>${b.validity}</td>
            <td><span class="tag ${b.status==="Active"?"tag-green":"tag-red"}">${b.status}</span></td>
            <td>${b.status==="Active"?`<button class="sim-btn light" data-ewb-ext="${b.no}">Extend</button> <button class="sim-btn danger" data-ewb-cancel="${b.no}">Cancel</button>`:"—"}</td>
          </tr>`).join("")}</tbody></table>`:`<p class="small">No e-way bills generated yet.</p>`}
      </div>`;
  }

  function vEinvoice(){
    const invs = DB.sim.invoices.filter(i=>i.type==="B2B");
    const list = DB.sim.einvoices;
    return `
      <h2>e-Invoice (IRN)</h2>
      <div class="crumb">e-Invoice / Invoice Registration Portal (simulated)</div>
      <div class="sim-card">
        <h3>Generate IRN for a B2B Invoice</h3>
        <form id="eirn-form" class="sim-form">
          <div class="sim-field"><label>B2B Invoice *</label>
            <select name="invoiceId" required>
              <option value="">— Select a B2B invoice —</option>
              ${invs.map(i=>`<option value="${i.id}">${esc(i.invNo)} · ${inr(i.value)} · ${esc(i.invDate)}</option>`).join("")}
            </select></div>
          <div class="full"><button class="sim-btn green" type="submit">Generate IRN</button>
          <span class="small"> Add B2B invoices in GSTR-1 first. IRN can be cancelled within 24 hours.</span></div>
        </form>
      </div>
      <div class="sim-card">
        <h3>Generated IRNs (${list.length})</h3>
        ${list.length?`<table class="sim-table">
          <thead><tr><th>Invoice</th><th>IRN</th><th>Ack No.</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${list.map(e=>`<tr>
            <td>${esc(e.invoiceNo)}</td>
            <td class="mono" style="word-break:break-all">${e.irn}</td>
            <td class="mono">${e.ackNo}</td><td>${e.date}</td>
            <td><span class="tag ${e.status==="Active"?"tag-green":"tag-red"}">${e.status}</span></td>
            <td>${e.status==="Active"?`<button class="sim-btn danger" data-eirn-cancel="${e.irn}">Cancel</button>`:"—"}</td>
          </tr>`).join("")}</tbody></table>`:`<p class="small">No IRNs generated yet.</p>`}
      </div>`;
  }

  function vPayments(){
    const ch = DB.sim.challans;
    return `
      <h2>Payments & Challan</h2>
      <div class="crumb">Payments / Create Challan (CPIN)</div>
      <div class="sim-card">
        <h3>Create Challan</h3>
        <form id="challan-form" class="sim-form">
          <div class="sim-field"><label>Amount (₹) *</label><input name="amount" type="number" min="1" step="0.01" required placeholder="e.g. 25000"></div>
          <div class="sim-field"><label>Period</label><input name="period" value="${periodLabel(DB.sim.period)}" readonly></div>
          <div class="sim-field"><label>Tax Head</label>
            <select name="head"><option>CGST</option><option>SGST</option><option>IGST</option><option>Interest</option><option>Late Fee</option><option>Mixed (CGST+SGST)</option></select></div>
          <div class="sim-field"><label>Payment Mode</label>
            <select name="mode"><option>Net Banking</option><option>UPI</option><option>Debit Card</option><option>Credit Card</option><option>NEFT / RTGS</option></select></div>
          <div class="full"><button class="sim-btn green" type="submit">Generate Challan (CPIN)</button></div>
        </form>
      </div>
      <div class="sim-card">
        <h3>Challans (${ch.length})</h3>
        ${ch.length?`<table class="sim-table">
          <thead><tr><th>CPIN</th><th>Amount</th><th>Head</th><th>Mode</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${ch.map(c=>`<tr>
            <td class="mono">${c.cpin}</td><td class="num">${num(c.amount)}</td><td>${esc(c.head)}</td><td>${esc(c.mode)}</td><td>${c.date}</td>
            <td><span class="tag ${c.status==="Paid"?"tag-green":"tag-amber"}">${c.status}</span></td>
            <td>${c.status==="Pending"?`<button class="sim-btn green" data-pay="${c.cpin}">Pay Now</button>`:"—"}</td>
          </tr>`).join("")}</tbody></table>`:`<p class="small">No challans created yet.</p>`}
      </div>`;
  }

  function vLedgers(){
    const L = DB.sim.ledger;
    const tx = DB.sim.ledgerTxns;
    const p = DB.sim.period, k = periodKey(p);
    return `
      <h2>Ledgers</h2>
      <div class="crumb">Ledgers / Cash, Credit & Liability</div>
      <div class="sim-kpis">
        <div class="sim-kpi"><b>${inr(L.cash)}</b><span>Electronic Cash Ledger</span></div>
        <div class="sim-kpi"><b>${inr(L.itc)}</b><span>Electronic Credit Ledger (ITC)</span></div>
        <div class="sim-kpi"><b>${inr(L.liability)}</b><span>Electronic Liability Register</span></div>
      </div>
      <div class="sim-card">
        <h3>Add Purchase Invoice (for ITC in GSTR-3B — ${periodLabel(p)})</h3>
        <form id="purchase-form" class="sim-form">
          <div class="sim-field"><label>Supplier Invoice No. *</label><input name="invNo" required placeholder="e.g. PUR-001"></div>
          <div class="sim-field"><label>Supplier GSTIN</label><input name="gstin" maxlength="15" placeholder="e.g. 29ABCDE1234F1Z5"></div>
          <div class="sim-field"><label>Taxable Value (₹) *</label><input name="value" type="number" min="0" step="0.01" required></div>
          <div class="sim-field"><label>GST Rate *</label><select name="rate">${RATES.map(r=>`<option value="${r}">${r}%</option>`).join("")}</select></div>
          <div class="full"><button class="sim-btn" type="submit">➕ Add Purchase (ITC)</button></div>
        </form>
        ${DB.sim.purchases.filter(x=>x.periodKey===k).length?`<table class="sim-table mt">
          <thead><tr><th>Invoice</th><th>Supplier GSTIN</th><th class="num">Value</th><th class="num">ITC</th></tr></thead>
          <tbody>${DB.sim.purchases.filter(x=>x.periodKey===k).map(x=>`<tr><td class="mono">${esc(x.invNo)}</td><td class="mono">${esc(x.gstin||"—")}</td><td class="num">${num(x.value)}</td><td class="num">${num(x.tax)}</td></tr>`).join("")}</tbody></table>`:""}
      </div>
      <div class="sim-card">
        <h3>Ledger Transactions</h3>
        ${tx.length?`<table class="sim-table">
          <thead><tr><th>Date</th><th>Type</th><th>Description</th><th class="num">Amount</th></tr></thead>
          <tbody>${tx.map(t=>`<tr><td>${t.date} ${t.time||""}</td><td><span class="tag ${t.type==="Credit"?"tag-green":"tag-blue"}">${t.type}</span></td><td>${esc(t.desc)}</td><td class="num">${num(t.amount)}</td></tr>`).join("")}</tbody></table>`
          :`<p class="small">No transactions yet. Pay a challan or file a return to see ledger entries.</p>`}
      </div>`;
  }

  function vRcm(){
    const p = DB.sim.period, k = periodKey(p);
    const list = DB.sim.rcmPurchases.filter(r=>r.periodKey===k);
    return `
      <h2>Reverse Charge Mechanism (RCM)</h2>
      <div class="crumb">RCM / Purchases under reverse charge — ${periodLabel(p)}</div>
      <div class="sim-alert info">Under RCM, <b>you (the recipient)</b> pay the tax to the government. The tax is reported in GSTR-3B Table 3.1 and the same amount is claimed as ITC in Table 4.</div>
      <div class="sim-card">
        <h3>Add RCM Purchase</h3>
        <form id="rcm-form" class="sim-form">
          <div class="sim-field"><label>Supplier Name *</label><input name="supplier" required placeholder="e.g. Unregistered transporter"></div>
          <div class="sim-field"><label>Taxable Value (₹) *</label><input name="value" type="number" min="0" step="0.01" required></div>
          <div class="sim-field"><label>GST Rate *</label><select name="rate">${RATES.filter(r=>r>0).map(r=>`<option value="${r}">${r}%</option>`).join("")}</select></div>
          <div class="full"><button class="sim-btn" type="submit">➕ Add RCM Purchase</button></div>
        </form>
      </div>
      <div class="sim-card">
        <h3>RCM Purchases — ${periodLabel(p)}</h3>
        ${list.length?`<table class="sim-table">
          <thead><tr><th>Supplier</th><th class="num">Value</th><th class="num">Rate</th><th class="num">Tax Payable (RCM)</th></tr></thead>
          <tbody>${list.map(r=>`<tr><td>${esc(r.supplier)}</td><td class="num">${num(r.value)}</td><td class="num">${r.rate}%</td><td class="num">${num(r.tax)}</td></tr>`).join("")}</tbody>
          <tfoot><tr><td>Total RCM tax</td><td></td><td></td><td class="num">${num(list.reduce((a,r)=>a+r.tax,0))}</td></tr></tfoot></table>`
          :`<p class="small">No RCM purchases recorded for this period.</p>`}
      </div>`;
  }

  function vRegistration(){
    const regs = DB.sim.registrations;
    return `
      <h2>New Registration</h2>
      <div class="crumb">Registration / Apply for GSTIN (Part A → Part B)</div>
      <div class="sim-card">
        <h3>Part A — Basic Details</h3>
        <form id="reg-form" class="sim-form">
          <div class="sim-field"><label>Legal Name *</label><input name="legalName" required placeholder="e.g. Sunrise Traders"></div>
          <div class="sim-field"><label>PAN *</label><input name="pan" required maxlength="10" placeholder="ABCDE1234F"></div>
          <div class="sim-field"><label>State *</label><select name="state">${STATES.map(s=>`<option>${s}</option>`).join("")}</select></div>
          <div class="sim-field"><label>Mobile *</label><input name="mobile" required maxlength="10" placeholder="10-digit mobile"></div>
          <div class="sim-field"><label>Email *</label><input name="email" type="email" required placeholder="you@example.com"></div>
          <div class="sim-field"><label>Constitution</label>
            <select name="constitution"><option>Proprietorship</option><option>Partnership</option><option>Private Limited</option><option>LLP</option><option>HUF</option></select></div>
          <div class="full"><button class="sim-btn green" type="submit">Verify PAN & Generate TRN</button></div>
        </form>
      </div>
      <div class="sim-card">
        <h3>Applications (${regs.length})</h3>
        ${regs.length?`<table class="sim-table">
          <thead><tr><th>Legal Name</th><th>TRN</th><th>ARN</th><th>GSTIN</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${regs.map(r=>`<tr><td>${esc(r.legalName)}</td><td class="mono">${r.trn}</td><td class="mono">${r.arn}</td><td class="mono">${esc(r.gstin||"—")}</td><td>${r.date}</td><td><span class="tag tag-green">${r.status}</span></td></tr>`).join("")}</tbody></table>`
          :`<p class="small">No applications yet. Submit Part A to generate a TRN, then complete Part B.</p>`}
      </div>`;
  }

  function vFilingStatus(){
    const fr = DB.sim.filedReturns;
    const ch = DB.sim.challans.filter(c=>c.status==="Paid");
    const ew = DB.sim.ewaybills, ei = DB.sim.einvoices;
    return `
      <h2>Filing Status & Downloads</h2>
      <div class="crumb">Filing Status / All acknowledgements</div>
      <div class="sim-card">
        <h3>Filed Returns (${fr.length})</h3>
        ${fr.length?`<table class="sim-table">
          <thead><tr><th>Form</th><th>Period</th><th>ARN</th><th>Date</th><th>Status</th><th></th></tr></thead>
          <tbody>${fr.map(f=>`<tr><td><b>${esc(f.form)}</b></td><td>${esc(f.period)}</td><td class="mono">${f.arn}</td><td>${f.date}</td><td><span class="tag tag-green">${f.status}</span></td>
          <td><button class="sim-btn light" data-dl="${f.arn}">⬇ Acknowledgement</button></td></tr>`).join("")}</tbody></table>`
          :`<p class="small">No returns filed yet. File GSTR-1 or GSTR-3B to see acknowledgements here.</p>`}
      </div>
      <div class="sim-card">
        <h3>Paid Challans (${ch.length})</h3>
        ${ch.length?`<table class="sim-table">
          <thead><tr><th>CPIN</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${ch.map(c=>`<tr><td class="mono">${c.cpin}</td><td class="num">${num(c.amount)}</td><td>${c.date}</td><td><span class="tag tag-green">Paid</span></td></tr>`).join("")}</tbody></table>`
          :`<p class="small">No challans paid yet.</p>`}
      </div>
      <div class="sim-card">
        <h3>Documents</h3>
        <p class="small">e-Way Bills: <b>${ew.length}</b> &nbsp;|&nbsp; e-Invoices (IRN): <b>${ei.length}</b> &nbsp;|&nbsp; Registrations: <b>${DB.sim.registrations.length}</b></p>
      </div>`;
  }

  function vHelp(){
    return `
      <h2>How this simulator works</h2>
      <div class="crumb">Help / Guide</div>
      <div class="sim-card">
        <h3>Getting started</h3>
        <ol style="margin-left:20px;line-height:1.9">
          <li><b>Login</b> with the demo GSTIN <span class="mono">33ABCDE1234F1Z5</span> and any password, then enter any 6-digit OTP.</li>
          <li><b>GSTR-1:</b> add sales invoices under the B2B / B2C / Exports tabs, then Submit → OTP → File. You get an ARN.</li>
          <li><b>GSTR-3B:</b> Table 3.1 auto-fills from your GSTR-1 invoices. Add purchases on the Ledgers page for ITC, pay any balance through a challan, then file.</li>
          <li><b>e-Way Bill / e-Invoice:</b> generate documents from the invoices you created.</li>
          <li><b>Payments:</b> create a challan (CPIN), pay it, and watch the cash ledger update.</li>
          <li><b>Registration:</b> apply for a new GSTIN — Part A gives a TRN, Part B gives the GSTIN.</li>
        </ol>
      </div>
      <div class="sim-card">
        <h3>Good to know</h3>
        <ul style="margin-left:20px;line-height:1.9">
          <li>Everything is stored in your browser (localStorage). Use <b>Reset simulator data</b> to start fresh.</li>
          <li>Interest and late fee in GSTR-3B are computed from the period you select — try filing for an older period to see them.</li>
          <li>This simulator mimics the workflow of the official portal for learning. Always file real returns on <b>gst.gov.in</b>.</li>
        </ul>
      </div>`;
  }

  function vLogin(){
    return `
    <div class="sim-shell" style="padding:30px 16px">
      <div class="login-wrap">
        <div class="login-head">
          <div class="sim-emblem" style="margin:0 auto 10px">GST</div>
          <b>Goods and Services Tax — Practice Portal</b><br>
          <span style="font-size:12.5px;opacity:.85">Simulated login for learning</span>
        </div>
        <div class="login-body">
          <form id="login-form">
            <div class="sim-field"><label>Username (GSTIN)</label>
              <input name="gstin" value="${esc(DB.sim.taxpayer.gstin)}" required></div>
            <div class="sim-field"><label>Password</label>
              <input name="password" type="password" required placeholder="Any password (demo)"></div>
            <button class="sim-btn" style="width:100%" type="submit">Login</button>
          </form>
          <div class="demo-hint">
            <b>Demo credentials:</b> GSTIN <span class="mono">${esc(DB.sim.taxpayer.gstin)}</span> · any password · any 6-digit OTP.<br>
            <span class="small">New here? You can also try the <a href="#/courses">courses</a> and <a href="#/exam">mock exam</a> without logging in.</span>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- render + bind ---------------- */
  function render(){
    const app = document.getElementById("app");
    if(!DB.sim.loggedIn){ app.innerHTML = vLogin(); bindLogin(); return; }
    const views = { dashboard:vDashboard, gstr1:vGstr1, gstr3b:vGstr3b, annual:vAnnual, ewaybill:vEwaybill, einvoice:vEinvoice, payments:vPayments, ledgers:vLedgers, rcm:vRcm, registration:vRegistration, filingstatus:vFilingStatus, help:vHelp };
    app.innerHTML = layout((views[view]||vDashboard)());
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
    // sidebar nav
    document.querySelectorAll("[data-view]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); view = a.dataset.view; render(); }));
    document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => { view = b.dataset.go; render(); }));
    const logout = document.getElementById("sim-logout");
    if(logout) logout.addEventListener("click", e => { e.preventDefault(); DB.sim.loggedIn = false; save(); render(); });
    const reset = document.getElementById("sim-reset");
    if(reset) reset.addEventListener("click", e => { e.preventDefault(); if(confirm("Reset all simulator data? Your course progress is kept.")){ resetSim(); view="dashboard"; render(); } });
    const periodSel = document.getElementById("sim-period");
    if(periodSel) periodSel.addEventListener("change", () => { DB.sim.period = parsePeriodKey(periodSel.value); save(); render(); });

    // GSTR-1 tabs
    document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { gstr1Tab = b.dataset.tab; render(); }));
    document.querySelectorAll("[data-del-inv]").forEach(b => b.addEventListener("click", () => {
      DB.sim.invoices = DB.sim.invoices.filter(i => i.id !== b.dataset.delInv);
      save(); render();
    }));

    // invoice form
    const invForm = document.getElementById("inv-form");
    if(invForm) invForm.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(invForm);
      const value = parseFloat(fd.get("value")) || 0;
      const rate = parseFloat(fd.get("rate")) || 0;
      const inter = fd.get("pos") === "inter";
      const split = taxSplit(value, rate, inter);
      const inv = {
        id: uid("INV"), type: gstr1Tab, periodKey: periodKey(DB.sim.period),
        invNo: String(fd.get("invNo")||"").trim(), invDate: String(fd.get("invDate")||""),
        gstin: fd.get("gstin") ? String(fd.get("gstin")).trim().toUpperCase() : "",
        buyerState: fd.get("buyerState") ? String(fd.get("buyerState")) : "",
        shipNo: fd.get("shipNo") ? String(fd.get("shipNo")) : "",
        hsn: String(fd.get("hsn")||"").trim(), value, rate, inter,
        cgst: split.cgst, sgst: split.sgst, igst: split.igst, total: split.total
      };
      if(!inv.invNo || value <= 0){ alert("Invoice number and a positive taxable value are required."); return; }
      if((gstr1Tab==="B2B"||gstr1Tab==="CDN") && inv.gstin.length !== 15){ alert("Please enter a valid 15-character buyer GSTIN."); return; }
      DB.sim.invoices.push(inv);
      save(); render();
    });

    // GSTR-1 submit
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

    // GSTR-3B pay + file
    const g3Pay = document.getElementById("g3-pay-challan");
    if(g3Pay) g3Pay.addEventListener("click", () => {
      const c = gstr3bCalc(DB.sim.period);
      const cp = cpin();
      DB.sim.challans.unshift({ cpin:cp, amount: Math.round(c.totalPayable*100)/100, head:"Mixed (CGST+SGST)", mode:"Net Banking", date: todayStr(), status:"Paid", period: periodLabel(DB.sim.period) });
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
      const a = arn(); const fy = DB.sim.period.year;
      DB.sim.gstr9Filed[fy] = { arn:a, date: todayStr() };
      DB.sim.filedReturns.unshift({ form:"GSTR-9", period:"FY "+fy+"-"+String(fy+1).slice(2), arn:a, date: todayStr(), status:"Filed" });
      save(); render();
    }));
    const g4 = document.getElementById("g4-file");
    if(g4) g4.addEventListener("click", () => askOtp("File GSTR-4", () => {
      const a = arn(); const fy = DB.sim.period.year;
      DB.sim.gstr4Filed[fy] = { arn:a, date: todayStr() };
      DB.sim.filedReturns.unshift({ form:"GSTR-4", period:"FY "+fy+"-"+String(fy+1).slice(2), arn:a, date: todayStr(), status:"Filed" });
      save(); render();
    }));
    const cmp = document.getElementById("cmp08-file");
    if(cmp) cmp.addEventListener("click", () => askOtp("File CMP-08", () => {
      const a = arn(); const q = "Q" + (Math.floor(DB.sim.period.month/3)+1) + " FY" + DB.sim.period.year;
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

    // Challan
    const chf = document.getElementById("challan-form");
    if(chf) chf.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(chf);
      const amount = parseFloat(fd.get("amount")) || 0;
      if(amount <= 0){ alert("Enter a positive amount."); return; }
      DB.sim.challans.unshift({ cpin: cpin(), amount, head: String(fd.get("head")), mode: String(fd.get("mode")), date: todayStr(), status:"Pending", period: String(fd.get("period")) });
      save(); render();
    });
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
    const rf = document.getElementById("rcm-form");
    if(rf) rf.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(rf);
      const value = parseFloat(fd.get("value")) || 0;
      const rate = parseFloat(fd.get("rate")) || 0;
      if(value <= 0){ alert("Enter a positive taxable value."); return; }
      DB.sim.rcmPurchases.push({ id: uid("RCM"), periodKey: periodKey(DB.sim.period), supplier: String(fd.get("supplier")), value, rate, tax: value*rate/100 });
      save(); render();
    });

    // Registration
    const regf = document.getElementById("reg-form");
    if(regf) regf.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(regf);
      const pan = String(fd.get("pan")||"").trim().toUpperCase();
      if(!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)){ alert("Enter a valid PAN (e.g. ABCDE1234F)."); return; }
      const mobile = String(fd.get("mobile")||"").trim();
      if(!/^[0-9]{10}$/.test(mobile)){ alert("Enter a valid 10-digit mobile number."); return; }
      askOtp("Verify OTP for registration", () => {
        const trn = "TRN" + String(Date.now()).slice(-10);
        const a = arn();
        const stateCode = String(STATES.indexOf(String(fd.get("state"))) + 1).padStart(2,"0");
        const gstin = stateCode + pan + "1Z" + Math.floor(Math.random()*9+1);
        DB.sim.registrations.unshift({ trn, arn:a, gstin, legalName: String(fd.get("legalName")), date: todayStr(), status:"Approved" });
        save(); render();
      });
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
