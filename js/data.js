/* ============================================================
   GSTSim content data — all notes & questions are original
   educational content written for this practice platform.
   ============================================================ */

const COURSES = [
{
  id: "portal",
  title: "GST Portal Walkthrough",
  tagline: "Learn every GST portal workflow, in the order you meet it at work.",
  description: "Registration to annual return: watch the workflow, then do the same steps yourself on the free simulator. Every module ends with a short quiz.",
  icon: "🖥️",
  modules: [
  { id:"p1", title:"GST Registration — Overview & Part A (TRN)", minutes:10,
    notes:["Registration is the first step of the GST journey. A person who becomes liable to register applies in Part A of the registration form and receives a Temporary Reference Number (TRN). The TRN is valid for 30 days and is used to complete the rest of the application.",
    "Part A asks for basic identity details — PAN, mobile number, email ID and State. The portal verifies the PAN against the income-tax database and sends an OTP to the mobile number. Only after OTP verification does the system generate the TRN and open Part B."],
    points:["Part A = basic details + PAN verification + OTP","TRN is valid for 30 days","One TRN per State application","PAN is mandatory for registration"],
    quiz:[
      {q:"What does an applicant receive after completing Part A of the registration application?",options:["GSTIN","Temporary Reference Number (TRN)","Registration Certificate","ARN"],answer:1,explain:"Part A generates a TRN, which is used to complete Part B within 30 days."},
      {q:"For how many days is a TRN valid?",options:["7 days","15 days","30 days","90 days"],answer:2,explain:"The TRN remains valid for 30 days from the date of generation."},
      {q:"Which detail is verified against the income-tax database during Part A?",options:["Bank account","PAN","Aadhaar","Electricity bill"],answer:1,explain:"The portal validates the PAN entered in Part A before sending the OTP."}
    ]},
  { id:"p2", title:"Registration Part B, Portal Login & Certificate (REG-06)", minutes:12,
    notes:["Part B collects the full business details — trade name, constitution of business, place of business, date of commencement, authorised signatory, bank account and document uploads. The application is submitted with an electronic verification code (EVC) or a Digital Signature Certificate (DSC).",
    "After approval, the portal issues the Registration Certificate in Form REG-06 and a GSTIN. The GSTIN is a 15-character code: 2-digit State code, 10-character PAN, 1 entity code, the letter Z, and a check digit. Login uses the GSTIN as the username, a password, and an OTP."],
    points:["Part B = full business details + documents + EVC/DSC","REG-06 is the registration certificate","GSTIN has 15 characters","Username for login = GSTIN"],
    quiz:[
      {q:"In which form is the GST registration certificate issued?",options:["REG-01","REG-06","REG-10","REG-20"],answer:1,explain:"Form REG-06 is the certificate of registration issued after approval."},
      {q:"What is the username used to log in to the GST portal?",options:["PAN","Mobile number","GSTIN","Email ID"],answer:2,explain:"The GSTIN acts as the username; password and OTP complete the login."},
      {q:"How many characters does a GSTIN have?",options:["12","13","15","16"],answer:2,explain:"A GSTIN is 15 characters long, starting with the 2-digit State code."}
    ]},
  { id:"p3", title:"Amendments — Authorised Signatory & Bank Account", minutes:8,
    notes:["Businesses change over time — a new authorised signatory is appointed, or the bank account changes. Such changes are reported through the amendment application on the portal. Changes to legal name, trade name, address, authorised signatory and bank details require approval by the officer; other changes take effect on submission.",
    "Bank account details must be furnished within 30 days of registration (or before the first return, whichever is earlier). If the bank details are not furnished, the portal restricts filing of returns until they are provided."],
    points:["Amendments are filed online under 'Amendment of Registration'","Bank details within 30 days of registration","Some changes need officer approval, others are instant","Returns are blocked if bank details are missing"],
    quiz:[
      {q:"Within what time must bank account details be furnished after registration?",options:["7 days","15 days","30 days","60 days"],answer:2,explain:"Bank details must be furnished within 30 days of registration or before the first return, whichever is earlier."},
      {q:"Which of the following changes generally needs officer approval?",options:["Mobile number","Change of legal name","Email ID","Password"],answer:1,explain:"Changes to legal name, trade name and address are approved by the proper officer."},
      {q:"What happens if bank details are not furnished in time?",options:["Nothing","Returns filing is restricted","GSTIN is cancelled automatically","Penalty of ₹10,000"],answer:1,explain:"The portal restricts return filing until bank details are provided."}
    ]},
  { id:"p4", title:"Introduction to GSTR-1 and GSTR-3B", minutes:10,
    notes:["GSTR-1 is the return of outward supplies — the sales you made during the month. It is filed by the 11th of the following month (monthly filers). The details you report here flow to your buyers' GSTR-2A/2B and become their input tax credit.",
    "GSTR-3B is the summary return where you declare your total tax liability, claim input tax credit, and pay the net tax. It is filed by the 20th of the following month. Think of it this way: GSTR-1 tells the department what you sold; GSTR-3B settles the tax bill."],
    points:["GSTR-1 = outward supplies, due by 11th","GSTR-3B = summary return + payment, due by 20th","GSTR-1 data feeds buyers' ITC statements","Both are monthly for regular taxpayers"],
    quiz:[
      {q:"What is the due date for filing GSTR-1 (monthly filers)?",options:["10th","11th","15th","20th"],answer:1,explain:"Monthly GSTR-1 is due by the 11th of the following month."},
      {q:"What is the due date for filing GSTR-3B (monthly filers)?",options:["11th","15th","20th","25th"],answer:2,explain:"Monthly GSTR-3B is due by the 20th of the following month."},
      {q:"Which return reports your outward supplies (sales)?",options:["GSTR-3B","GSTR-4","GSTR-1","GSTR-9"],answer:2,explain:"GSTR-1 is the return of outward supplies."}
    ]},
  { id:"p5", title:"Invoice Manager — B2B Inter-State, Intra-State & B2C Invoices", minutes:14,
    notes:["In GSTR-1, invoices to registered buyers (with GSTIN) are reported in the B2B table. If the buyer is in another State, the supply is inter-State and tax is IGST; if in the same State, it is intra-State and tax is split into CGST and SGST.",
    "Invoices to unregistered buyers above ₹2.5 lakh (inter-State) are reported in B2C (Large). Smaller B2C supplies are reported in aggregate in B2C (Others) — you only report the total value and tax, not each invoice."],
    points:["B2B = buyer has GSTIN, invoice-wise reporting","Inter-State → IGST; Intra-State → CGST + SGST","B2C (Large) = unregistered buyer, invoice value above ₹2.5 lakh","B2C (Others) = aggregate of small supplies"],
    quiz:[
      {q:"An invoice issued to a registered buyer is reported in which table of GSTR-1?",options:["B2C (Large)","B2B","CDNUR","HSN Summary"],answer:1,explain:"Invoices to registered buyers are reported invoice-wise in the B2B table."},
      {q:"For an intra-State supply, the tax is split as:",options:["IGST only","CGST + SGST","CGST only","SGST only"],answer:1,explain:"Intra-State supplies attract CGST and SGST in equal halves."},
      {q:"B2C (Large) covers invoices to unregistered buyers where the invoice value exceeds:",options:["₹1 lakh","₹2.5 lakh","₹5 lakh","₹10 lakh"],answer:1,explain:"Inter-State B2C invoices above ₹2.5 lakh are reported invoice-wise in B2C (Large)."}
    ]},
  { id:"p6", title:"Credit & Debit Notes, Invoice List & Export", minutes:10,
    notes:["A credit note is issued when a sale is reduced or returned; a debit note when it increases. Credit/debit notes issued to registered buyers are reported in the CDN (Registered) table of GSTR-1, linked to the original invoice. Notes to unregistered buyers go in CDNUR.",
    "The Invoice List (documents issued) table captures the serial numbers of invoices, credit notes and debit notes issued during the period — even if some are not taxable. Exports are reported in the Exports table with the shipping bill details."],
    points:["CDN (Registered) = notes to GSTIN holders","CDNUR = notes to unregistered buyers","Documents Issued table = invoice serial numbers","Exports need shipping bill number & date"],
    quiz:[
      {q:"A credit note issued to a registered buyer is reported in:",options:["CDNUR","CDN (Registered)","B2C (Others)","Exports"],answer:1,explain:"Credit/debit notes to registered buyers are reported in the CDN (Registered) table."},
      {q:"Which table of GSTR-1 captures invoice serial numbers issued during the period?",options:["HSN Summary","Documents Issued","B2B","NIL Rated"],answer:1,explain:"The Documents Issued table records the range of invoice numbers issued."},
      {q:"Exports in GSTR-1 require which document details?",options:["E-way bill number","Shipping bill number and date","LR number","Invoice copy only"],answer:1,explain:"Exports are reported with shipping bill number and date."}
    ]},
  { id:"p7", title:"e-Way Bill — When Required & Generate from an Invoice", minutes:12,
    notes:["An e-way bill is an electronic document required for the movement of goods where the consignment value exceeds ₹50,000. It has two parts: Part A (details of goods and transporter) and Part B (vehicle details). The system generates a 12-digit e-way bill number.",
    "The validity of an e-way bill is generally one day for every 200 km of travel by road. You can generate an e-way bill from an existing invoice, or create it standalone. The transporter must carry the e-way bill along with the invoice."],
    points:["Required when consignment value exceeds ₹50,000","Part A = goods + transporter; Part B = vehicle","Validity = 1 day per 200 km (road)","12-digit e-way bill number"],
    quiz:[
      {q:"An e-way bill is required when the consignment value exceeds:",options:["₹10,000","₹25,000","₹50,000","₹1,00,000"],answer:2,explain:"E-way bill is mandatory for movement of goods with consignment value above ₹50,000."},
      {q:"What is the general validity of an e-way bill for road transport?",options:["1 day per 100 km","1 day per 200 km","2 days per 200 km","3 days per 200 km"],answer:1,explain:"Validity is one day for every 200 km travelled by road."},
      {q:"Part B of the e-way bill contains:",options:["Invoice details","Vehicle details","HSN codes","Payment details"],answer:1,explain:"Part A covers goods and transporter details; Part B covers vehicle details."}
    ]},
  { id:"p8", title:"e-Way Bill Portal — Standalone, Cancel, Consolidated & Bulk", minutes:10,
    notes:["You can generate an e-way bill standalone (without an invoice on the portal), cancel it within 24 hours of generation, or extend its validity if the vehicle breaks down or the goods are transhipped. A consolidated e-way bill combines multiple e-way bills into one for a single vehicle.",
    "Bulk generation tools let transporters and large businesses create many e-way bills at once using spreadsheets. Every action — generation, update, extension, cancellation — is recorded and visible to the department in real time."],
    points:["Standalone generation is possible without a portal invoice","Cancellation allowed within 24 hours","Consolidated e-way bill = many bills, one vehicle","Bulk tools for high-volume users"],
    quiz:[
      {q:"Within what time can an e-way bill be cancelled after generation?",options:["12 hours","24 hours","48 hours","72 hours"],answer:1,explain:"An e-way bill can be cancelled within 24 hours of generation."},
      {q:"A consolidated e-way bill is used to:",options:["Combine multiple e-way bills for one vehicle","Cancel many e-way bills together","Extend validity for all bills","Generate IRN"],answer:0,explain:"Consolidated e-way bill combines several e-way bills for a single vehicle."},
      {q:"Validity of an e-way bill can be extended when:",options:["The vehicle breaks down or goods are transhipped","The buyer asks for it","The invoice is cancelled","Always, without reason"],answer:0,explain:"Extension is allowed for reasons like vehicle breakdown or transhipment."}
    ]},
  { id:"p9", title:"e-Invoice — IRN, Bulk Upload & Cancellation", minutes:12,
    notes:["e-Invoicing means reporting invoice details to the Invoice Registration Portal (IRP) and receiving an Invoice Reference Number (IRN) and a QR code. Businesses with aggregate turnover above ₹5 crore must e-invoice their B2B supplies.",
    "You can generate an IRN for a single invoice, or upload many invoices in bulk using a JSON file. An IRN can be cancelled within 24 hours; after that, a credit/debit note is the way to correct it. The IRN is valid for 30 days for reporting."],
    points:["Mandatory for turnover above ₹5 crore (B2B)","IRN + QR code generated by IRP","Bulk upload via JSON file","Cancellation within 24 hours"],
    quiz:[
      {q:"e-Invoicing is mandatory for businesses with aggregate turnover above:",options:["₹1 crore","₹2 crore","₹5 crore","₹10 crore"],answer:2,explain:"Businesses with turnover above ₹5 crore must report B2B invoices through e-invoicing."},
      {q:"What does the IRP generate for each reported invoice?",options:["GSTIN","IRN and QR code","E-way bill number","ARN"],answer:1,explain:"The Invoice Registration Portal generates an IRN and QR code for each invoice."},
      {q:"An IRN can be cancelled within:",options:["12 hours","24 hours","48 hours","7 days"],answer:1,explain:"IRNs can be cancelled within 24 hours of generation."}
    ]},
  { id:"p10", title:"Search Taxpayer, GSTR-1 Overview & B2B Invoices", minutes:8,
    notes:["The 'Search Taxpayer' facility lets you verify any GSTIN — legal name, trade name, registration status and filing status. Always verify a buyer's GSTIN before issuing a B2B invoice; an invalid GSTIN means the buyer cannot claim ITC.",
    "In GSTR-1, the B2B table is the heart of the return. Each invoice needs the buyer's GSTIN, invoice number and date, place of supply, taxable value, and the tax split (CGST/SGST or IGST). Errors here directly affect your buyer's credit."],
    points:["Search Taxpayer verifies GSTIN status","B2B table needs buyer GSTIN + invoice details","Place of supply decides IGST vs CGST+SGST","Wrong GSTIN = buyer loses ITC"],
    quiz:[
      {q:"Why should you verify a buyer's GSTIN before issuing a B2B invoice?",options:["For marketing","An invalid GSTIN means the buyer cannot claim ITC","It is optional","To get a discount"],answer:1,explain:"If the GSTIN is invalid or cancelled, the buyer cannot claim input tax credit."},
      {q:"Which details are mandatory in the B2B table of GSTR-1?",options:["Buyer's GSTIN, invoice number, taxable value and tax","Only invoice amount","Only HSN code","Only buyer's name"],answer:0,explain:"B2B reporting requires GSTIN, invoice details, taxable value and tax split."},
      {q:"The place of supply in a B2B invoice determines:",options:["Invoice colour","Whether tax is IGST or CGST+SGST","Payment mode","Delivery date"],answer:1,explain:"Place of supply decides if the supply is inter-State (IGST) or intra-State (CGST+SGST)."}
    ]},
  { id:"p11", title:"GSTR-1 — B2C (Large), Exports & Credit/Debit Notes (Registered)", minutes:10,
    notes:["B2C (Large) captures inter-State supplies to unregistered buyers where the invoice value exceeds ₹2.5 lakh — reported invoice by invoice with the buyer's State code. Exports are reported with the shipping bill number and date, and are zero-rated.",
    "Credit/debit notes to registered buyers (CDN Registered) must be linked to the original invoice number. A credit note reduces your tax liability; a debit note increases it. Both flow to the buyer's GSTR-2B."],
    points:["B2C (Large) = unregistered buyer, above ₹2.5 lakh","Exports are zero-rated supplies","CDN Registered links to original invoice","Credit note reduces liability; debit note increases it"],
    quiz:[
      {q:"B2C (Large) in GSTR-1 covers:",options:["All B2C supplies","Inter-State supplies to unregistered buyers above ₹2.5 lakh","Exports","Nil-rated supplies"],answer:1,explain:"B2C (Large) reports invoice-wise inter-State supplies to unregistered buyers above ₹2.5 lakh."},
      {q:"Exports are treated as:",options:["Exempt supplies","Zero-rated supplies","Taxable at 18%","Non-GST supplies"],answer:1,explain:"Exports are zero-rated; tax is not charged but ITC is available."},
      {q:"A credit note issued to a registered buyer will:",options:["Increase the seller's liability","Reduce the seller's tax liability and the buyer's ITC","Have no effect","Increase the buyer's ITC"],answer:1,explain:"A credit note reduces the seller's liability and correspondingly the buyer's ITC."}
    ]},
  { id:"p12", title:"GSTR-1 — CDNUR, B2C (Others), HSN Summary & Documents Issued", minutes:10,
    notes:["CDNUR reports credit/debit notes issued to unregistered buyers. B2C (Others) is an aggregate table — you report the total taxable value and tax for small supplies to unregistered buyers, grouped by rate and State.",
    "The HSN Summary table requires the HSN/SAC-wise breakup of your supplies. The Documents Issued table records the serial numbers of invoices and notes issued. Both tables are mandatory and are cross-checked by the system."],
    points:["CDNUR = notes to unregistered buyers","B2C (Others) = aggregate small B2C supplies","HSN Summary is mandatory","Documents Issued = invoice serial numbers"],
    quiz:[
      {q:"CDNUR in GSTR-1 reports credit/debit notes issued to:",options:["Registered buyers","Unregistered buyers","Exports","Composition dealers"],answer:1,explain:"CDNUR covers credit/debit notes issued to unregistered buyers."},
      {q:"B2C (Others) requires:",options:["Invoice-wise details","Aggregate value and tax of small supplies","Only HSN codes","Shipping bill details"],answer:1,explain:"B2C (Others) is reported as aggregate totals, not invoice-wise."},
      {q:"Which table in GSTR-1 gives the HSN-wise breakup of supplies?",options:["B2B","HSN Summary","Exports","NIL Rated"],answer:1,explain:"The HSN Summary table reports supplies HSN/SAC-wise."}
    ]},
  { id:"p13", title:"File GSTR-1 & Amend with GSTR-1A", minutes:10,
    notes:["After entering all tables, you submit GSTR-1, verify the summary, and file it with an OTP or DSC. Once filed, the data is locked — but mistakes can be corrected in the next period's GSTR-1, or through GSTR-1A, the amendment return, which allows correction of a filed GSTR-1.",
    "Amendments made in GSTR-1A flow to the buyer's GSTR-2B. Remember: you cannot amend a filed GSTR-1 directly; the correction always happens in a later period."],
    points:["Submit → verify → file with OTP/DSC","Filed GSTR-1 cannot be edited directly","GSTR-1A amends a filed GSTR-1","Corrections flow to buyer's GSTR-2B"],
    quiz:[
      {q:"After GSTR-1 is filed, mistakes can be corrected through:",options:["Editing the filed return","GSTR-1A (amendment return)","A fresh GSTR-1 for the same period","Email to the department"],answer:1,explain:"GSTR-1A is the amendment return used to correct a filed GSTR-1."},
      {q:"Filing of GSTR-1 is authenticated using:",options:["Password only","OTP or DSC","PAN card","Bank login"],answer:1,explain:"GSTR-1 is filed using OTP (EVC) or a Digital Signature Certificate."},
      {q:"Amendments in GSTR-1A flow to the buyer's:",options:["GSTR-1","GSTR-2B","GSTR-3B","GSTR-9"],answer:1,explain:"Amendments made by the supplier appear in the buyer's GSTR-2B."}
    ]},
  { id:"p14", title:"GSTR-3B — Overview, Table 3.1 & Table 4 ITC", minutes:12,
    notes:["GSTR-3B is a self-declared summary return. Table 3.1 captures the tax on your outward supplies — taxable value and tax for B2B, B2C, exports, nil-rated and exempt supplies. Table 3.2 covers inter-State supplies to unregistered persons, composition dealers and UIN holders.",
    "Table 4 is where you claim Input Tax Credit — ITC available, ITC reversed, and net ITC. Table 5 captures exempt, nil-rated and non-GST supplies. The system computes your net tax payable after setting off ITC."],
    points:["Table 3.1 = tax on outward supplies","Table 3.2 = inter-State supplies to unregistered/UIN/composition","Table 4 = Input Tax Credit","Table 5 = exempt/nil/non-GST supplies"],
    quiz:[
      {q:"Table 3.1 of GSTR-3B captures:",options:["ITC details","Tax on outward supplies","Payment details","HSN summary"],answer:1,explain:"Table 3.1 reports taxable value and tax on outward supplies."},
      {q:"Table 4 of GSTR-3B is used for:",options:["Claiming Input Tax Credit","Reporting exports","HSN summary","Documents issued"],answer:0,explain:"Table 4 captures ITC available, reversed and net ITC."},
      {q:"Table 5 of GSTR-3B reports:",options:["B2B supplies","Exempt, nil-rated and non-GST supplies","ITC reversal","Inter-State supplies"],answer:1,explain:"Table 5 captures exempt, nil-rated and non-GST outward supplies."}
    ]},
  { id:"p15", title:"GSTR-3B — Payment, Interest, Challan & Filing", minutes:12,
    notes:["After the summary is entered, the portal computes your net cash liability. If you file after the due date, interest at 18% per annum is charged on the net cash liability for each day of delay, along with a late fee. Payment is made through a challan (CPIN) generated on the portal.",
    "You can pay using net banking, UPI, cards or NEFT/RTGS. After payment, the challan amount is credited to your electronic cash ledger. Only then can you file GSTR-3B — the system checks that the liability is fully paid."],
    points:["Interest = 18% p.a. on net cash liability","Late fee applies for delayed filing","Payment via challan (CPIN)","Liability must be paid before filing"],
    quiz:[
      {q:"Interest on delayed GSTR-3B payment is charged at:",options:["12% p.a.","18% p.a.","24% p.a.","36% p.a."],answer:1,explain:"Interest is charged at 18% per annum on the net cash liability."},
      {q:"Interest is calculated on:",options:["Gross tax liability","Net cash liability","ITC amount","Turnover"],answer:1,explain:"Interest applies to the net cash liability after ITC set-off."},
      {q:"Before filing GSTR-3B, you must:",options:["Pay the net liability through a challan","Wait for officer approval","File GSTR-9 first","Get an ARN"],answer:0,explain:"The net liability must be paid via challan before GSTR-3B can be filed."}
    ]},
  { id:"p16", title:"Ledgers, Filing Status & Downloads", minutes:8,
    notes:["The electronic cash ledger shows money you deposited; the electronic credit ledger shows your ITC balance; the electronic liability register shows tax payable. Every payment, ITC utilisation and filing updates these ledgers in real time.",
    "The Filing Status page shows every return you have filed with its ARN and date. The Downloads section lets you download acknowledgements, certificates and statements for your records."],
    points:["Cash ledger = money deposited","Credit ledger = ITC balance","Liability register = tax payable","Filing Status shows ARNs of filed returns"],
    quiz:[
      {q:"The electronic credit ledger shows:",options:["Cash deposited","ITC balance","Tax payable","Challan history"],answer:1,explain:"The electronic credit ledger reflects your available input tax credit."},
      {q:"The electronic cash ledger shows:",options:["ITC balance","Money deposited by you","Tax payable","Refunds due"],answer:1,explain:"The cash ledger records payments made through challans."},
      {q:"Where can you see the ARN of a filed return?",options:["Dashboard only","Filing Status page","Ledgers","Search Taxpayer"],answer:1,explain:"The Filing Status page lists filed returns with their ARNs."}
    ]},
  { id:"p17", title:"Second GSTIN, GSTR-2A & IMS", minutes:10,
    notes:["A business operating in multiple States gets a separate GSTIN for each State — the first two digits of the GSTIN are the State code. Each GSTIN files its own returns independently, even though the PAN is common.",
    "GSTR-2A is an auto-generated statement of inward supplies — what your suppliers reported in their GSTR-1. The Invoice Management System (IMS) lets you accept, reject or keep pending the invoices appearing in your 2A/2B, giving you control over your ITC."],
    points:["Separate GSTIN per State, common PAN","GSTR-2A = inward supplies reported by suppliers","IMS lets you accept/reject/pending invoices","2A is auto-generated, cannot be edited"],
    quiz:[
      {q:"A business operating in two States will have:",options:["One GSTIN","Separate GSTIN for each State","No GSTIN for the second State","A single GSTIN with two codes"],answer:1,explain:"Each State registration has its own GSTIN, though the PAN is common."},
      {q:"GSTR-2A is generated from:",options:["Your own GSTR-1","Suppliers' GSTR-1 filings","Your GSTR-3B","Bank statements"],answer:1,explain:"GSTR-2A auto-populates from what your suppliers reported in GSTR-1."},
      {q:"In IMS, you can:",options:["Edit invoices","Accept, reject or keep invoices pending","File returns","Generate challans"],answer:1,explain:"IMS lets you accept, reject or keep pending the invoices in your 2A/2B."}
    ]},
  { id:"p18", title:"GSTR-2B & Reconciliation", minutes:10,
    notes:["GSTR-2B is a static, auto-generated statement of inward supplies for a period. Unlike 2A, it does not change during the month — it is the statement you reconcile against before claiming ITC in GSTR-3B.",
    "Reconciliation means matching your purchase register and invoices against GSTR-2B. Invoices missing from 2B may indicate the supplier has not filed GSTR-1 — claiming ITC on them carries risk. Rule 36(4) limits ITC on invoices not reflected in 2B."],
    points:["GSTR-2B is static for the period","Reconcile purchase register with 2B","Missing invoices = supplier may not have filed","Rule 36(4) limits ITC beyond 2B"],
    quiz:[
      {q:"GSTR-2B is:",options:["Filed by you","Auto-generated and static for the period","An amendment return","A payment challan"],answer:1,explain:"GSTR-2B is auto-generated and remains static for the period."},
      {q:"Reconciliation means matching:",options:["Sales with GSTR-1","Purchase register with GSTR-2B","Bank balance with cash ledger","ITC with liability"],answer:1,explain:"You reconcile your purchase records against GSTR-2B before claiming ITC."},
      {q:"If an invoice is missing from GSTR-2B, it usually means:",options:["The supplier has not filed GSTR-1","You made a mistake","The invoice is exempt","The portal is down"],answer:0,explain:"Invoices appear in 2B only after the supplier files GSTR-1."}
    ]},
  { id:"p19", title:"Reverse Charge Mechanism (RCM) — Full Practice", minutes:12,
    notes:["Under normal (forward) charge, the supplier collects tax from the buyer and deposits it. Under Reverse Charge Mechanism, the buyer (recipient) pays the tax directly to the government. RCM applies to notified categories of goods and services under Section 9(3) and 9(4) of the CGST Act.",
    "In practice, you record the RCM purchase in your books, pay the tax through GSTR-3B (Table 3.1), and then claim the same amount as ITC in Table 4 — provided you are eligible. The tax is paid in cash first; ITC is claimed in the same return."],
    points:["RCM: buyer pays tax to the government","Applies to notified goods/services — Section 9(3)/9(4)","Tax paid in cash, ITC claimed in same return","Recorded in GSTR-3B Table 3.1 and Table 4"],
    quiz:[
      {q:"Under RCM, who pays the tax to the government?",options:["Supplier","Recipient (buyer)","Transporter","Government"],answer:1,explain:"Under reverse charge, the recipient pays the tax directly to the government."},
      {q:"RCM applies to:",options:["All supplies","Notified categories of goods and services","Only exports","Only services"],answer:1,explain:"RCM applies to categories notified under Section 9(3) and 9(4) of the CGST Act."},
      {q:"How is RCM tax handled in GSTR-3B?",options:["Ignored","Paid in Table 3.1 and ITC claimed in Table 4","Reported only in GSTR-1","Paid through challan only"],answer:1,explain:"RCM tax is reported in Table 3.1 and the ITC is claimed in Table 4 of GSTR-3B."}
    ]},
  { id:"p20", title:"Challan PMT-06, Payment Gateway & Tracking", minutes:10,
    notes:["A challan is the payment document for depositing tax. When you create a challan, the system generates a CPIN (Challan Payment Identification Number) with the amount, period and tax heads (CGST, SGST, IGST, cess, interest, fee).",
    "You can pay the challan through net banking, UPI, debit/credit cards, or NEFT/RTGS. After payment, the amount is credited to your electronic cash ledger within a short time. You can track challan status and download payment receipts from the portal."],
    points:["CPIN = Challan Payment Identification Number","Challan shows tax heads breakup","Payment modes: net banking, UPI, cards, NEFT/RTGS","Amount credits to electronic cash ledger"],
    quiz:[
      {q:"CPIN stands for:",options:["Central Payment ID Number","Challan Payment Identification Number","Credit Payment Invoice Number","Cash Payment Identification Note"],answer:1,explain:"CPIN is the Challan Payment Identification Number generated for each challan."},
      {q:"After paying a challan, the amount is credited to:",options:["Credit ledger","Electronic cash ledger","Liability register","Bank account directly"],answer:1,explain:"Challan payments are credited to the electronic cash ledger."},
      {q:"Which payment modes are available for challans?",options:["Cash only","Net banking, UPI, cards, NEFT/RTGS","Cheque only","Demand draft only"],answer:1,explain:"Challans can be paid via net banking, UPI, cards, or NEFT/RTGS."}
    ]},
  { id:"p21", title:"Annual Return — GSTR-9 & GSTR-9C", minutes:10,
    notes:["GSTR-9 is the annual return that consolidates all your monthly/quarterly returns for a financial year. It is due by 31st December following the financial year. It reconciles the turnover and tax reported during the year with your audited books.",
    "GSTR-9C is the reconciliation statement between your annual return and your audited financial statements. Taxpayers with turnover above ₹5 crore must file GSTR-9C, certified by an auditor or a chartered accountant."],
    points:["GSTR-9 due by 31st December","Consolidates the full financial year","GSTR-9C reconciles with audited books","GSTR-9C mandatory above ₹5 crore turnover"],
    quiz:[
      {q:"What is the due date for filing GSTR-9 (annual return)?",options:["30th September","31st October","31st December","31st March"],answer:2,explain:"GSTR-9 is due by 31st December following the financial year."},
      {q:"GSTR-9C is a reconciliation between:",options:["GSTR-1 and GSTR-3B","Annual return and audited financial statements","Two GSTINs","Cash ledger and bank"],answer:1,explain:"GSTR-9C reconciles the annual return with audited financial statements."},
      {q:"GSTR-9C is mandatory for taxpayers with turnover above:",options:["₹1 crore","₹2 crore","₹5 crore","₹10 crore"],answer:2,explain:"Taxpayers with aggregate turnover above ₹5 crore must file GSTR-9C."}
    ]},
  { id:"p22", title:"Composition — Registration, CMP-08 & GSTR-4", minutes:12,
    notes:["The composition scheme is a simplified scheme for small businesses with turnover up to ₹1.5 crore (₹75 lakh in special category States). Composition dealers pay tax at a flat rate — 1% for traders and manufacturers, 5% for restaurants, 6% for service providers — and cannot charge GST on their invoices.",
    "Composition dealers file a quarterly challan-cum-return in CMP-08 by the 18th of the month following the quarter, and the annual return GSTR-4 by 30th April. They cannot claim ITC on their purchases."],
    points:["Turnover limit: ₹1.5 crore (₹75 lakh special category)","Rates: 1% traders, 5% restaurants, 6% services","CMP-08 quarterly by 18th","GSTR-4 annual by 30th April"],
    quiz:[
      {q:"The turnover limit for the composition scheme is:",options:["₹50 lakh","₹1 crore","₹1.5 crore","₹5 crore"],answer:2,explain:"Composition is available up to ₹1.5 crore turnover (₹75 lakh in special category States)."},
      {q:"Composition dealers file CMP-08:",options:["Monthly","Quarterly by the 18th","Annually","With every invoice"],answer:1,explain:"CMP-08 is a quarterly challan-cum-return due by the 18th of the month following the quarter."},
      {q:"Can a composition dealer claim ITC?",options:["Yes, fully","Yes, partially","No","Only on capital goods"],answer:2,explain:"Composition dealers cannot claim input tax credit."}
    ]},
  { id:"p23", title:"QRMP Scheme & IFF", minutes:10,
    notes:["The QRMP (Quarterly Return Monthly Payment) scheme is for taxpayers with turnover up to ₹5 crore. They file GSTR-1 and GSTR-3B quarterly, but pay tax monthly through a challan in PMT-06.",
    "To help buyers claim ITC on time, QRMP taxpayers can use the Invoice Furnishing Facility (IFF) — a monthly facility to report B2B invoices in the first two months of the quarter. The IFF data flows to the buyer's GSTR-2B."],
    points:["QRMP for turnover up to ₹5 crore","Quarterly returns, monthly payment via PMT-06","IFF = monthly B2B invoice reporting","IFF data flows to buyer's GSTR-2B"],
    quiz:[
      {q:"QRMP scheme is available for taxpayers with turnover up to:",options:["₹1.5 crore","₹2 crore","₹5 crore","₹10 crore"],answer:2,explain:"QRMP is for taxpayers with aggregate turnover up to ₹5 crore."},
      {q:"Under QRMP, returns are filed:",options:["Monthly","Quarterly, with monthly payment","Annually","Half-yearly"],answer:1,explain:"QRMP taxpayers file returns quarterly but pay tax monthly via PMT-06."},
      {q:"IFF is used to:",options:["Pay tax","Report B2B invoices monthly in the first two months of the quarter","Claim refunds","Register new GSTINs"],answer:1,explain:"The Invoice Furnishing Facility lets QRMP taxpayers report B2B invoices monthly."}
    ]},
  { id:"p24", title:"TDS Deductor — Registration & GSTR-7", minutes:10,
    notes:["Tax Deducted at Source (TDS) under Section 51 applies when the government or specified authorities make payments to suppliers. The deductor must register on the portal and deduct tax at 2% (1% CGST + 1% SGST) on the payment value.",
    "The deductor deposits the TDS through a challan and files GSTR-7 by the 10th of the following month. The supplier sees the TDS in their GSTR-2A/2B and can claim it as ITC."],
    points:["TDS under Section 51, rate 2%","GSTR-7 due by 10th","Supplier claims TDS as ITC via 2A/2B","Deductor must register separately"],
    quiz:[
      {q:"TDS under GST is deducted at the rate of:",options:["1%","2%","5%","18%"],answer:1,explain:"TDS is deducted at 2% — 1% CGST and 1% SGST."},
      {q:"GSTR-7 (TDS return) is due by:",options:["10th","11th","15th","20th"],answer:0,explain:"GSTR-7 is due by the 10th of the following month."},
      {q:"The supplier claims TDS as ITC through:",options:["GSTR-1","GSTR-2A/2B","GSTR-9","Challan"],answer:1,explain:"TDS deducted appears in the supplier's GSTR-2A/2B and can be claimed as ITC."}
    ]},
  { id:"p25", title:"E-Commerce Operator — Registration & GSTR-8 (TCS)", minutes:10,
    notes:["E-commerce operators who collect consideration on behalf of suppliers must register and collect Tax Collected at Source (TCS) under Section 52 at 1% (0.5% CGST + 0.5% SGST) on the net value of supplies.",
    "The operator files GSTR-8 by the 10th of the following month. The supplier claims the TCS as ITC through GSTR-2A/2B. Certain e-commerce operators must also register mandatorily even if their turnover is below the threshold."],
    points:["TCS under Section 52, rate 1%","GSTR-8 due by 10th","Supplier claims TCS as ITC via 2A/2B","Mandatory registration for specified operators"],
    quiz:[
      {q:"TCS under GST is collected at the rate of:",options:["0.5%","1%","2%","5%"],answer:1,explain:"TCS is collected at 1% — 0.5% CGST and 0.5% SGST."},
      {q:"GSTR-8 is the return for:",options:["TDS","TCS by e-commerce operators","Annual return","Composition dealers"],answer:1,explain:"GSTR-8 is filed by e-commerce operators for TCS collected."},
      {q:"TCS is claimed by the supplier as ITC through:",options:["GSTR-3B Table 4 directly","GSTR-2A/2B","Refund application","GSTR-9"],answer:1,explain:"TCS collected appears in the supplier's GSTR-2A/2B and is claimed as ITC."}
    ]},
  { id:"p26", title:"OIDAR (GSTR-5A) & Non-Resident Taxable Person (GSTR-5)", minutes:10,
    notes:["OIDAR stands for Online Information Database Access or Retrieval — online services supplied from outside India to unregistered persons in India. The foreign supplier registers under the simplified scheme and files GSTR-5A by the 20th of the following month.",
    "A Non-Resident Taxable Person (NRTP) — a person not residing in India who supplies goods or services in India — must register and file GSTR-5 by the 20th of the following month, or within 7 days after the last day of validity of the registration, whichever is earlier."],
    points:["OIDAR = online services from outside India","GSTR-5A due by 20th","NRTP files GSTR-5 by 20th","NRTP registration valid for 90 days (extendable)"],
    quiz:[
      {q:"OIDAR refers to:",options:["Online Information Database Access or Retrieval","Offline Invoice Data and Records","Online Import Duty and Registration","Overseas Investment Declaration"],answer:0,explain:"OIDAR covers online information database access or retrieval services."},
      {q:"GSTR-5A is filed by:",options:["NRTP","OIDAR suppliers","Composition dealers","ISD"],answer:1,explain:"GSTR-5A is filed by OIDAR suppliers by the 20th of the following month."},
      {q:"GSTR-5 is filed by:",options:["OIDAR suppliers","Non-Resident Taxable Persons","TDS deductors","E-commerce operators"],answer:1,explain:"GSTR-5 is the return for Non-Resident Taxable Persons."}
    ]},
  { id:"p27", title:"Input Service Distributor (ISD) — GSTR-6", minutes:10,
    notes:["An Input Service Distributor is an office of a business that receives input service invoices and distributes the ITC to its units in different States. ISD registration is separate from the regular GSTINs of the units.",
    "The ISD distributes credit through the portal and files GSTR-6 by the 13th of the following month. Distribution must follow the prescribed manner — based on turnover of the receiving units and the period of the invoice."],
    points:["ISD distributes ITC of input services to units","Separate ISD registration","GSTR-6 due by 13th","Distribution based on turnover ratio"],
    quiz:[
      {q:"The main function of an ISD is to:",options:["Collect tax from customers","Distribute ITC of input services to units in different States","File annual returns","Issue e-way bills"],answer:1,explain:"An ISD distributes input tax credit of input services to its units."},
      {q:"GSTR-6 is filed by:",options:["Composition dealers","Input Service Distributors","NRTP","OIDAR suppliers"],answer:1,explain:"GSTR-6 is the monthly return for Input Service Distributors."},
      {q:"GSTR-6 is due by:",options:["10th","11th","13th","20th"],answer:2,explain:"GSTR-6 is due by the 13th of the following month."}
    ]},
  { id:"p28", title:"SEZ Supply, Exports & Refunds (RFD-01)", minutes:12,
    notes:["Supplies to a Special Economic Zone (SEZ) developer or unit are treated as inter-State supplies. They can be made either with payment of IGST (and refund of the tax) or without payment of IGST under a bond/LUT (Letter of Undertaking).",
    "Exports are zero-rated. Refunds of unutilised ITC or IGST paid on exports are claimed through Form RFD-01 on the portal. The department must process the refund within 60 days of receiving a complete application."],
    points:["SEZ supplies = deemed inter-State supplies","Exports are zero-rated","Refund claimed via RFD-01","Refund to be processed within 60 days"],
    quiz:[
      {q:"Supplies to SEZ are treated as:",options:["Intra-State supplies","Inter-State supplies","Exempt supplies","Non-GST supplies"],answer:1,explain:"Supplies to SEZ developers/units are deemed inter-State supplies."},
      {q:"Refund of unutilised ITC is claimed through:",options:["GSTR-9","RFD-01","GSTR-3B","CMP-08"],answer:1,explain:"Refunds are claimed through Form RFD-01 on the portal."},
      {q:"The department must process a refund application within:",options:["30 days","45 days","60 days","90 days"],answer:2,explain:"Refunds must be processed within 60 days of receiving a complete application."}
    ]},
  { id:"p29", title:"GSTR-1 Amendments, DRC-01B, Cancellation & GSTR-10, GST Practitioner", minutes:12,
    notes:["DRC-01B is an intimation of tax liability issued by the system when a mismatch is detected — for example, when the tax in GSTR-3B is less than the tax in GSTR-1. The taxpayer must pay the difference or explain it.",
    "When registration is cancelled, the taxpayer must file a final return in GSTR-10 within 3 months of the cancellation date, declaring closing stock and tax payable. A GST Practitioner is a qualified person who can file returns on behalf of taxpayers after enrolment on the portal."],
    points:["DRC-01B = intimation of liability on mismatch","GSTR-10 = final return after cancellation, within 3 months","GST Practitioner files on behalf of taxpayers","Practitioner enrolment via GSTP-01"],
    quiz:[
      {q:"DRC-01B is issued when:",options:["A refund is due","A mismatch between GSTR-1 and GSTR-3B tax is detected","Registration is cancelled","An e-way bill expires"],answer:1,explain:"DRC-01B intimates liability when GSTR-3B tax is less than GSTR-1 tax."},
      {q:"GSTR-10 must be filed within what time of cancellation?",options:["30 days","1 month","3 months","6 months"],answer:2,explain:"The final return GSTR-10 is due within 3 months of the cancellation date."},
      {q:"A GST Practitioner can:",options:["Issue GSTINs","File returns on behalf of taxpayers","Cancel registrations","Audit businesses"],answer:1,explain:"Enrolled GST Practitioners can file returns and do other compliance work for taxpayers."}
    ]},
  { id:"p30", title:"Multi-State Registration & Filing Between Your GSTINs", minutes:10,
    notes:["A business with units in multiple States holds a separate GSTIN for each State. Each GSTIN has its own returns, ledgers and filing calendar — but they share one PAN and one set of books at the head office.",
    "Supplies between your own GSTINs in different States are inter-State supplies and attract IGST. The receiving GSTIN can claim ITC of the IGST paid, so the tax flows through the system without a real cost."],
    points:["One GSTIN per State, common PAN","Each GSTIN files independently","Inter-GSTIN supplies = inter-State, IGST applies","Receiving GSTIN claims ITC of IGST paid"],
    quiz:[
      {q:"Supplies between your own GSTINs in different States are:",options:["Intra-State supplies","Inter-State supplies attracting IGST","Exempt supplies","Not supplies at all"],answer:1,explain:"Supplies between distinct GSTINs in different States are inter-State supplies."},
      {q:"The IGST paid on inter-GSTIN supplies is:",options:["A cost to the business","Claimed as ITC by the receiving GSTIN","Refunded automatically","Ignored"],answer:1,explain:"The receiving GSTIN claims ITC of the IGST paid on the supply."},
      {q:"Each GSTIN in a multi-State business files returns:",options:["Together in one return","Independently for its own State","Only at year-end","Only if turnover exceeds ₹5 crore"],answer:1,explain:"Each GSTIN files its own returns for its State independently."}
    ]}
  ]
},
{
  id: "law",
  title: "GST Law & Concepts for Exams",
  tagline: "The law behind the portal — supply, ITC, returns, refunds and more.",
  description: "Concept-first modules covering the CGST Act, IGST Act and key rules. Built for CA, CMA, CS and GST practitioner exam preparation.",
  icon: "⚖️",
  modules: [
  { id:"l1", title:"Introduction to GST & Constitutional Framework", minutes:12,
    notes:["Goods and Services Tax was introduced on 1 July 2017 through the 101st Constitutional Amendment. It subsumed a large number of earlier indirect taxes — excise duty, service tax, VAT, octroi and entry tax — into one tax on the supply of goods and services.",
    "GST is a dual tax: the Centre levies CGST and the States levy SGST on intra-State supplies, while IGST applies to inter-State supplies and is apportioned between the Centre and the destination State. The GST Council recommends tax rates, exemptions and thresholds."],
    points:["GST launched on 1 July 2017 (101st Amendment)","CGST + SGST for intra-State; IGST for inter-State","GST Council recommends rates and exemptions","One tax replaced many earlier indirect taxes"],
    quiz:[
      {q:"GST was introduced in India on:",options:["1 April 2016","1 July 2017","1 April 2018","1 January 2019"],answer:1,explain:"GST came into force on 1 July 2017."},
      {q:"Which Constitutional Amendment introduced GST?",options:["99th","100th","101st","102nd"],answer:2,explain:"The 101st Constitutional Amendment introduced GST."},
      {q:"On an intra-State supply, the taxes levied are:",options:["IGST only","CGST and SGST","CGST only","Central excise and VAT"],answer:1,explain:"Intra-State supplies attract CGST (Centre) and SGST (State)."},
      {q:"Who recommends GST rates and exemptions?",options:["Parliament","GST Council","RBI","NITI Aayog"],answer:1,explain:"The GST Council recommends rates, exemptions, thresholds and other key matters."}
    ]},
  { id:"l2", title:"Supply under GST", minutes:14,
    notes:["GST is levied on the 'supply' of goods or services. Section 7 of the CGST Act defines the scope of supply: sale, transfer, barter, exchange, licence, rental, lease or gift made for consideration in the course or furtherance of business.",
    "Certain activities are neither supply of goods nor services — for example, services by an employee to the employer in the course of employment. Import of services for consideration is also treated as a supply."],
    points:["Section 7 CGST Act defines scope of supply","Supply must be for consideration in course of business","Employee-to-employer services are not supply","Import of services = supply"],
    quiz:[
      {q:"The scope of supply is defined in which section of the CGST Act?",options:["Section 5","Section 7","Section 9","Section 16"],answer:1,explain:"Section 7 of the CGST Act defines the scope of supply."},
      {q:"Which of the following is NOT a supply?",options:["Sale of goods","Services by an employee to the employer","Rental of a building","Barter of goods"],answer:1,explain:"Services by an employee to the employer in the course of employment are neither supply of goods nor services."},
      {q:"Import of services for consideration is treated as:",options:["Not a supply","A supply","An exempt supply","A non-GST supply"],answer:1,explain:"Import of services for consideration is treated as a supply under Section 7."},
      {q:"For a transaction to be a supply, it must generally be:",options:["Free of cost","For consideration in the course or furtherance of business","Only in cash","Only between companies"],answer:1,explain:"Supply requires consideration and must be in the course or furtherance of business."}
    ]},
  { id:"l3", title:"Charge of GST & Levy", minutes:12,
    notes:["Section 9 of the CGST Act is the charging section — it levies CGST on intra-State supplies, and Section 7 of the IGST Act levies IGST on inter-State supplies. The standard rate slabs are 0%, 5%, 12%, 18% and 28%, plus compensation cess on specified goods.",
    "Tax is charged at the rate applicable to the goods or services supplied. The levy is on the value of supply, and the person liable to pay is generally the supplier — except under reverse charge, where the recipient pays."],
    points:["Section 9 CGST Act = charging section for CGST","Rate slabs: 0%, 5%, 12%, 18%, 28%","Compensation cess on specified goods","Supplier generally pays; recipient under RCM"],
    quiz:[
      {q:"The charging section for CGST is:",options:["Section 7","Section 9","Section 16","Section 24"],answer:1,explain:"Section 9 of the CGST Act levies CGST on intra-State supplies."},
      {q:"Which of the following is NOT a standard GST rate slab?",options:["5%","12%","15%","28%"],answer:2,explain:"Standard slabs are 0%, 5%, 12%, 18% and 28%. 15% is not a slab."},
      {q:"Compensation cess is levied on:",options:["All goods","Specified goods like tobacco and luxury cars","Only services","Only exports"],answer:1,explain:"Compensation cess applies to specified goods such as tobacco and luxury automobiles."},
      {q:"Under the normal levy, tax is payable by:",options:["Recipient","Supplier","Transporter","Government"],answer:1,explain:"Under forward charge, the supplier collects and pays the tax."}
    ]},
  { id:"l4", title:"Place of Supply", minutes:14,
    notes:["Place of supply decides whether a supply is inter-State (IGST) or intra-State (CGST + SGST). For goods, the place of supply is generally where the movement of goods terminates for delivery. For services, it depends on the nature of the service and the location of the recipient.",
    "Special rules exist for services like transport, hotel accommodation, telecommunication and events. Getting the place of supply wrong means the wrong tax is charged — and it must be corrected in the return."],
    points:["Place of supply decides IGST vs CGST+SGST","Goods: where movement terminates for delivery","Services: depends on nature and recipient location","Special rules for transport, hotels, telecom, events"],
    quiz:[
      {q:"Place of supply is important because it decides:",options:["Invoice format","Whether IGST or CGST+SGST applies","Payment mode","Delivery date"],answer:1,explain:"Place of supply determines if the supply is inter-State or intra-State."},
      {q:"For goods, the place of supply is generally:",options:["Supplier's location","Where movement of goods terminates for delivery","Buyer's PAN State","Port of loading"],answer:1,explain:"For goods, place of supply is where the movement terminates for delivery to the recipient."},
      {q:"For services, place of supply depends on:",options:["Supplier's bank","Nature of service and recipient's location","Invoice number","Vehicle type"],answer:1,explain:"For services, place of supply depends on the nature of the service and the location of the recipient."},
      {q:"If place of supply is wrongly determined, the result is:",options:["No effect","Wrong tax charged (IGST vs CGST+SGST)","Refund automatically","Cancellation of GSTIN"],answer:1,explain:"Wrong place of supply leads to the wrong tax being charged and must be corrected."}
    ]},
  { id:"l5", title:"Time & Value of Supply", minutes:14,
    notes:["Time of supply decides the period in which tax is payable. For goods (Section 12), it is generally the earlier of the date of invoice or the date of payment. For services (Section 13), it is the earlier of the date of invoice or the date of payment, with specific rules for advances.",
    "Value of supply (Section 15) is the transaction value — the price actually paid or payable. Related-person supplies and supplies between distinct persons are valued at open market value. Invoices must be issued within prescribed time limits."],
    points:["Time of supply = earlier of invoice date or payment date","Section 12 = goods; Section 13 = services","Value = transaction value (price paid/payable)","Related persons: open market value"],
    quiz:[
      {q:"Time of supply for goods is generally:",options:["Date of delivery only","Earlier of invoice date or payment date","End of the month","Date of filing return"],answer:1,explain:"For goods, time of supply is the earlier of the invoice date or payment date."},
      {q:"Section 13 of the CGST Act deals with time of supply of:",options:["Goods","Services","Exports","Imports"],answer:1,explain:"Section 13 prescribes time of supply for services."},
      {q:"Value of supply under Section 15 is:",options:["MRP","Transaction value — price actually paid or payable","Market value always","Cost of production"],answer:1,explain:"Value of supply is the transaction value — the price actually paid or payable."},
      {q:"Supplies between related persons are valued at:",options:["Cost","Open market value","MRP","Nil"],answer:1,explain:"Related-person supplies are valued at open market value."}
    ]},
  { id:"l6", title:"Input Tax Credit", minutes:16,
    notes:["Input Tax Credit (ITC) is the credit of GST paid on inputs, input services and capital goods. Section 16 lays down the conditions: the recipient must possess a tax invoice, must have received the goods or services, must have reported the supply in GSTR-3B, and the supplier must have paid the tax.",
    "Section 17(5) blocks ITC on certain items — motor vehicles (with exceptions), food and beverages, personal use items and others. ITC must be claimed by 30th November following the financial year or the furnishing of the annual return, whichever is earlier."],
    points:["ITC = credit of GST on inputs, input services, capital goods","Section 16 conditions: invoice, receipt, reporting, tax paid","Section 17(5) blocks ITC on specified items","ITC deadline: 30th November after the financial year"],
    quiz:[
      {q:"ITC is the credit of GST paid on:",options:["Only raw materials","Inputs, input services and capital goods","Only capital goods","Only services"],answer:1,explain:"ITC covers GST paid on inputs, input services and capital goods."},
      {q:"Which is NOT a condition for claiming ITC under Section 16?",options:["Possession of tax invoice","Receipt of goods/services","Reporting in GSTR-3B","Payment in cash only"],answer:3,explain:"ITC conditions are invoice, receipt, reporting in GSTR-3B and tax paid by supplier — not cash payment."},
      {q:"ITC on motor vehicles is generally blocked under:",options:["Section 16","Section 17(5)","Section 9","Section 24"],answer:1,explain:"Section 17(5) blocks ITC on motor vehicles, food and beverages, and personal-use items, with exceptions."},
      {q:"The last date to claim ITC for a financial year is:",options:["31st March","30th September","30th November","31st December"],answer:2,explain:"ITC must be claimed by 30th November following the financial year or filing of annual return, whichever is earlier."}
    ]},
  { id:"l7", title:"Registration", minutes:12,
    notes:["Registration is mandatory when turnover crosses the prescribed threshold — ₹40 lakh for goods and ₹20 lakh for services (with conditions and State-wise variations). Certain persons must register regardless of turnover — for example, inter-State suppliers, e-commerce operators and casual taxable persons.",
    "The application is filed online in Part A (TRN) and Part B. Registration is effective from the date of the application if approved. A person who fails to register is liable for tax, interest and penalty from the date registration was due."],
    points:["Threshold: ₹40 lakh goods / ₹20 lakh services","Some persons must register regardless of turnover","Application: Part A (TRN) + Part B","Failure to register attracts tax, interest, penalty"],
    quiz:[
      {q:"The registration threshold for suppliers of goods is generally:",options:["₹10 lakh","₹20 lakh","₹40 lakh","₹1.5 crore"],answer:2,explain:"The threshold for goods is ₹40 lakh (with conditions); for services it is ₹20 lakh."},
      {q:"Which person must register regardless of turnover?",options:["A small local shop","Inter-State supplier","A farmer selling own produce","A salaried employee"],answer:1,explain:"Inter-State suppliers must register regardless of turnover."},
      {q:"Registration application is filed in:",options:["One part only","Part A (TRN) and Part B","Only Part B","Form RFD-01"],answer:1,explain:"Registration is applied in Part A (generating TRN) and Part B."},
      {q:"A person who fails to register when liable faces:",options:["No consequences","Tax, interest and penalty from the due date","Only a warning","Cancellation of PAN"],answer:1,explain:"Failure to register attracts tax, interest and penalty from the date registration was due."}
    ]},
  { id:"l8", title:"Tax Invoice, E-Way Bill & E-Invoice", minutes:12,
    notes:["A tax invoice must be issued at the time of supply. For goods, the invoice must be issued before or at the time of removal of goods; for services, within 30 days of the supply (45 days for banks and financial institutions). The invoice must contain prescribed particulars — number, date, names and GSTINs, description, quantity, value and tax charged.",
    "The e-way bill is required for movement of goods above ₹50,000, and e-invoicing (IRN) is mandatory for businesses with turnover above ₹5 crore. Together, these three documents form the backbone of GST documentation."],
    points:["Tax invoice at time of supply","Services invoice within 30 days (45 for banks/FIs)","E-way bill above ₹50,000 consignment value","E-invoice mandatory above ₹5 crore turnover"],
    quiz:[
      {q:"A tax invoice for goods must be issued:",options:["Within 30 days after supply","Before or at the time of removal of goods","At month-end","At year-end"],answer:1,explain:"For goods, the tax invoice is issued before or at the time of removal."},
      {q:"A tax invoice for services must be issued within:",options:["7 days","15 days","30 days","90 days"],answer:2,explain:"Service invoices are due within 30 days of supply (45 days for banks and financial institutions)."},
      {q:"E-way bill is required for movement of goods with consignment value above:",options:["₹25,000","₹50,000","₹1 lakh","₹5 lakh"],answer:1,explain:"E-way bill is mandatory above ₹50,000 consignment value."},
      {q:"E-invoicing (IRN) is mandatory for turnover above:",options:["₹1 crore","₹2 crore","₹5 crore","₹10 crore"],answer:2,explain:"Businesses with turnover above ₹5 crore must e-invoice B2B supplies."}
    ]},
  { id:"l9", title:"Returns & Payment of Tax", minutes:14,
    notes:["Returns are the mechanism through which taxpayers report their supplies, claim ITC and pay tax. Regular taxpayers file GSTR-1 (outward supplies) and GSTR-3B (summary return with payment). Composition dealers file CMP-08 and GSTR-4; QRMP taxpayers file quarterly with monthly payments.",
    "Tax is paid through the electronic cash ledger after generating a challan (CPIN). Interest at 18% per annum applies on delayed payment of net cash liability, and late fees apply for delayed filing of returns."],
    points:["GSTR-1 + GSTR-3B for regular taxpayers","CMP-08 + GSTR-4 for composition dealers","Payment via challan (CPIN) to cash ledger","Interest 18% p.a.; late fee for delayed filing"],
    quiz:[
      {q:"A regular taxpayer files:",options:["GSTR-4 only","GSTR-1 and GSTR-3B","Only GSTR-9","CMP-08 only"],answer:1,explain:"Regular taxpayers file GSTR-1 (outward supplies) and GSTR-3B (summary return)."},
      {q:"Tax is paid through:",options:["Cash deposit at bank","Challan (CPIN) credited to electronic cash ledger","Cheque to officer","UPI to supplier"],answer:1,explain:"Tax is paid via challan (CPIN) and credited to the electronic cash ledger."},
      {q:"Interest on delayed tax payment is charged at:",options:["12% p.a.","18% p.a.","24% p.a.","No interest"],answer:1,explain:"Interest is charged at 18% per annum on the net cash liability."},
      {q:"QRMP taxpayers file returns:",options:["Monthly","Quarterly with monthly payment","Annually","Half-yearly"],answer:1,explain:"QRMP taxpayers file quarterly returns but pay tax monthly via PMT-06."}
    ]},
  { id:"l10", title:"Refunds", minutes:12,
    notes:["Refunds arise when ITC accumulates beyond the tax liability — for example, for exporters or inverted duty structures — or when IGST is paid on exports. The refund application is filed in Form RFD-01 on the portal.",
    "The department must process the refund within 60 days of receiving a complete application. If delayed beyond 60 days, interest at 6% per annum is payable to the taxpayer. Refunds below ₹1,000 are not processed."],
    points:["Refund via Form RFD-01","Processing within 60 days","Interest 6% p.a. if delayed beyond 60 days","Refunds below ₹1,000 not processed"],
    quiz:[
      {q:"Refund applications are filed in:",options:["GSTR-9","RFD-01","GSTR-3B","CMP-08"],answer:1,explain:"Refunds are claimed through Form RFD-01."},
      {q:"Refunds must be processed within:",options:["30 days","45 days","60 days","90 days"],answer:2,explain:"Refunds must be processed within 60 days of a complete application."},
      {q:"If a refund is delayed beyond 60 days, interest payable to the taxpayer is:",options:["3% p.a.","6% p.a.","12% p.a.","18% p.a."],answer:1,explain:"Interest at 6% per annum is payable on delayed refunds."},
      {q:"Refunds below which amount are not processed?",options:["₹100","₹500","₹1,000","₹5,000"],answer:2,explain:"Refunds below ₹1,000 are not processed."}
    ]},
  { id:"l11", title:"Demands, Recovery & Liability", minutes:12,
    notes:["When the department finds tax short-paid or not paid, it issues a demand notice. Section 73 covers demands not involving fraud, suppression or wilful misstatement; Section 74 covers cases involving fraud or suppression, with higher penalties.",
    "Recovery can be made through attachment of bank accounts, goods or property, and through the recovery machinery of the State. The taxpayer can pay the demand through a challan or contest it through appeal."],
    points:["Section 73 = no fraud; Section 74 = fraud/suppression","Recovery via attachment of bank, goods, property","Demand can be paid or appealed","DRC-01B intimates liability on mismatch"],
    quiz:[
      {q:"Section 73 of the CGST Act covers demands:",options:["Involving fraud","Not involving fraud or suppression","Only for exports","Only for composition dealers"],answer:1,explain:"Section 73 covers demands not involving fraud, suppression or wilful misstatement."},
      {q:"Section 74 covers demands:",options:["Without fraud","Involving fraud, suppression or wilful misstatement","Only for refunds","Only for TDS"],answer:1,explain:"Section 74 covers demands involving fraud, suppression or wilful misstatement."},
      {q:"Recovery of tax dues can be made through:",options:["Only court cases","Attachment of bank accounts, goods or property","Verbal request","Cancellation of PAN"],answer:1,explain:"Recovery can be made by attaching bank accounts, goods or property."},
      {q:"DRC-01B is:",options:["A refund form","An intimation of tax liability on mismatch","A registration form","An e-way bill"],answer:1,explain:"DRC-01B intimates liability when GSTR-3B tax is less than GSTR-1 tax."}
    ]},
  { id:"l12", title:"Assessment, Audit & Inspection", minutes:12,
    notes:["Assessment is the determination of tax liability by the department. Section 59 provides for self-assessment by the taxpayer; Section 60 covers assessment of persons who have not filed returns; Section 62 covers assessment of non-filers.",
    "Audit under Section 65 is conducted by the department; Section 66 provides for special audit. Taxpayers must maintain records for 72 months from the due date of furnishing the annual return. Inspection and search powers are provided under Sections 67 and 70."],
    points:["Section 59 = self-assessment; Section 62 = non-filers","Section 65 = departmental audit; Section 66 = special audit","Records to be maintained for 72 months","Inspection/search: Sections 67 and 70"],
    quiz:[
      {q:"Self-assessment by the taxpayer is provided under:",options:["Section 59","Section 62","Section 65","Section 73"],answer:0,explain:"Section 59 provides for self-assessment of tax by the taxpayer."},
      {q:"Assessment of non-filers is provided under:",options:["Section 59","Section 60","Section 62","Section 66"],answer:2,explain:"Section 62 covers assessment of persons who have not filed returns."},
      {q:"Records must be maintained for:",options:["12 months","36 months","60 months","72 months"],answer:3,explain:"Records must be maintained for 72 months from the due date of the annual return."},
      {q:"Departmental audit is provided under:",options:["Section 59","Section 65","Section 70","Section 73"],answer:1,explain:"Section 65 provides for departmental audit of taxpayers."}
    ]},
  { id:"l13", title:"Offences, Penalties & Appeals", minutes:14,
    notes:["Offences under GST include supplying goods without invoice, issuing invoices without supply, collecting tax without registration, and fraudulently claiming ITC. Section 122 prescribes penalties for these offences — generally the higher of ₹10,000 or the tax evaded.",
    "A person aggrieved by an order can appeal to the Appellate Authority under Section 107 within 3 months (extendable by 1 month). Appeals against the Appellate Authority go to the GST Appellate Tribunal under Section 109, and thereafter to the High Court and Supreme Court."],
    points:["Section 122 = penalties for offences","First appeal: Section 107, within 3 months (+1 month)","Tribunal: Section 109","Further appeal to High Court / Supreme Court"],
    quiz:[
      {q:"Penalties for offences under GST are prescribed under:",options:["Section 73","Section 122","Section 107","Section 109"],answer:1,explain:"Section 122 prescribes penalties for offences like supply without invoice or fraudulent ITC."},
      {q:"First appeal under GST is filed under:",options:["Section 73","Section 107","Section 109","Section 122"],answer:1,explain:"First appeal lies to the Appellate Authority under Section 107."},
      {q:"The time limit for first appeal is:",options:["30 days","3 months, extendable by 1 month","6 months","1 year"],answer:1,explain:"Appeal must be filed within 3 months, extendable by a further 1 month."},
      {q:"Appeals against the Appellate Authority go to:",options:["High Court directly","GST Appellate Tribunal","CBIC","GST Council"],answer:1,explain:"Appeals against the Appellate Authority lie before the GST Appellate Tribunal under Section 109."}
    ]},
  { id:"l14", title:"Composition, QRMP & Special Schemes", minutes:14,
    notes:["The composition scheme (Section 10) is for small businesses up to ₹1.5 crore turnover. They pay a flat rate of tax, cannot charge GST, and cannot claim ITC. They file CMP-08 quarterly and GSTR-4 annually.",
    "QRMP is for taxpayers up to ₹5 crore turnover — quarterly returns with monthly payments. Special schemes include TDS (Section 51), TCS (Section 52), ISD, OIDAR and NRTP, each with its own registration and return."],
    points:["Composition: up to ₹1.5 crore, flat rate, no ITC","QRMP: up to ₹5 crore, quarterly returns, monthly payment","TDS Section 51; TCS Section 52","ISD, OIDAR, NRTP have separate returns"],
    quiz:[
      {q:"The composition scheme is provided under:",options:["Section 9","Section 10","Section 51","Section 52"],answer:1,explain:"Section 10 provides for the composition scheme."},
      {q:"Composition dealers pay tax at:",options:["Normal rates","Flat rates (1% traders, 5% restaurants, 6% services)","Zero rate","18% on all supplies"],answer:1,explain:"Composition dealers pay flat rates — 1% for traders/manufacturers, 5% for restaurants, 6% for services."},
      {q:"TDS under GST is provided under:",options:["Section 10","Section 51","Section 52","Section 24"],answer:1,explain:"Section 51 provides for tax deducted at source (TDS)."},
      {q:"TCS under GST is provided under:",options:["Section 10","Section 51","Section 52","Section 24"],answer:2,explain:"Section 52 provides for tax collected at source (TCS) by e-commerce operators."}
    ]}
  ]
}
];
