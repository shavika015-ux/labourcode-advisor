export interface ServicePackage { name: string; forWho: string; popular: boolean; items: string[] }
export interface QA { q: string; a: string }
export interface Step { when: string; title: string; text: string }
export interface ServiceDetail {
  group: string; crumb: string; title: string; lead: string;
  stats: { value: string; label: string }[];
  overview: string; who: string[]; laws: string[];
  included: { title: string; text: string }[];
  steps: Step[]; docs: string[]; note: string; deliverables: string[];
  packages: ServicePackage[]; faqs: QA[]; related: string[]; help: string;
}

/** Transcribed from the supplied design, keyed by the two-letter service code. */
export const serviceDetails: Record<string, ServiceDetail> = {
  "CM": {
    "group": "Labour Code & compliance",
    "crumb": "Compliance management",
    "title": "Monthly labour law compliance, managed for you",
    "lead": "PF, ESI, Professional Tax, Labour Welfare Fund, Shops Act and statutory registers handled on a monthly calendar – with proof of every filing in your client portal.",
    "stats": [
      {
        "value": "Monthly",
        "label": "Compliance calendar"
      },
      {
        "value": "All states",
        "label": "State rules mapped"
      },
      {
        "value": "100%",
        "label": "Proof of filing shared"
      }
    ],
    "overview": "Every statutory obligation for your entity – central and state – becomes a dated task on your compliance calendar. Our team prepares and files each return, shares challans and acknowledgements in the portal, and flags anything that needs your input well before the deadline.",
    "who": [
      "You run payroll in-house but keep missing due dates",
      "You operate in more than one state",
      "Your HQ needs a monthly compliance status",
      "You want one partner accountable for filings"
    ],
    "laws": [
      "EPF & MP Act / SS Code",
      "ESI Act / SS Code",
      "Professional Tax (state)",
      "Labour Welfare Fund (state)",
      "Shops & Establishments (state)",
      "Code on Wages"
    ],
    "included": [
      {
        "title": "Compliance calendar",
        "text": "Every central and state due date for your entity, tracked as a task."
      },
      {
        "title": "PF & ESI filings",
        "text": "Monthly ECR, challans and returns, with UAN and IP management."
      },
      {
        "title": "PT & LWF",
        "text": "State-wise deductions, payments and periodic returns."
      },
      {
        "title": "Registers & records",
        "text": "Statutory registers maintained electronically, ready for inspection."
      },
      {
        "title": "Renewals",
        "text": "Shops Act and licence renewals tracked and filed on time."
      },
      {
        "title": "Monthly status report",
        "text": "One-page summary of filed, pending and upcoming items for HQ."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Onboarding",
        "text": "Collect registrations, past filings and payroll data."
      },
      {
        "when": "Week 1–2",
        "title": "Gap check",
        "text": "Identify missed or incorrect past filings."
      },
      {
        "when": "Week 2",
        "title": "Calendar setup",
        "text": "Build your state-wise compliance calendar."
      },
      {
        "when": "Ongoing",
        "title": "Monthly cycle",
        "text": "Prepare, file and share proof every month."
      },
      {
        "when": "Ongoing",
        "title": "Reporting",
        "text": "Monthly status report and quarterly review call."
      }
    ],
    "docs": [
      "Registration certificates (PF, ESI, PT, Shops Act)",
      "Monthly payroll register",
      "Employee joining and exit details",
      "Portal login credentials (shared securely)",
      "Previous returns and challans",
      "Branch addresses and headcount by state"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Live compliance calendar in the portal",
      "Challans and acknowledgements every month",
      "Updated statutory registers",
      "Monthly compliance status report",
      "Alerts for changes in state rules"
    ],
    "packages": [
      {
        "name": "Essential",
        "forWho": "Single state, up to 100 employees",
        "popular": false,
        "items": [
          "PF, ESI, PT, LWF filings",
          "Compliance calendar",
          "Monthly report"
        ]
      },
      {
        "name": "Multi-state",
        "forWho": "Up to 5 states, up to 1,000 employees",
        "popular": true,
        "items": [
          "Everything in Essential",
          "Shops Act renewals",
          "Registers maintained",
          "Quarterly review call"
        ]
      },
      {
        "name": "Enterprise",
        "forWho": "Multi-entity, all states",
        "popular": false,
        "items": [
          "Everything in Multi-state",
          "Dedicated manager",
          "HQ reporting pack",
          "Inspection support"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Do you need access to our payroll system?",
        "a": "No. We work from your monthly payroll register, or we can connect to your system if you prefer."
      },
      {
        "q": "What if past filings were missed?",
        "a": "We identify gaps during onboarding and help you regularise them, including any interest or damages."
      },
      {
        "q": "Who is responsible for payments?",
        "a": "Payments are made from your accounts; we prepare challans and confirm once paid."
      },
      {
        "q": "Can you cover new states as we expand?",
        "a": "Yes – new registrations and filings are added to your calendar as you open locations."
      }
    ],
    "related": [
      "PT",
      "PF",
      "AU"
    ],
    "help": "Need help with Compliance management?"
  },
  "AU": {
    "group": "Labour Code & compliance",
    "crumb": "Labour law audit",
    "title": "Labour law audit and due diligence",
    "lead": "A clear, state-wise picture of where you stand on labour law compliance – before an inspection, funding round, acquisition or Labour Code transition.",
    "stats": [
      {
        "value": "2–4 weeks",
        "label": "Typical audit"
      },
      {
        "value": "State-wise",
        "label": "Gap report"
      },
      {
        "value": "Prioritised",
        "label": "Fix-it plan"
      }
    ],
    "overview": "We review registrations, returns, registers, contracts, wage records and policies against central and state labour laws, then grade every finding by risk. You get a practical action plan, not just a list of problems.",
    "who": [
      "You expect an inspection or have received a notice",
      "You are raising funds or being acquired",
      "You acquired a company and inherited its records",
      "You have never had an independent compliance review"
    ],
    "laws": [
      "Four Labour Codes",
      "State Shops & Establishments Acts",
      "Contract labour rules",
      "PoSH Act",
      "State PT & LWF rules"
    ],
    "included": [
      {
        "title": "Registrations review",
        "text": "Check every registration and licence is valid and correct."
      },
      {
        "title": "Returns & payments",
        "text": "Verify PF, ESI, PT and LWF filings and payments."
      },
      {
        "title": "Wages & benefits",
        "text": "Minimum wages, bonus, gratuity and leave compliance."
      },
      {
        "title": "Contracts & policies",
        "text": "Appointment letters, standing orders and HR policies."
      },
      {
        "title": "Contractor compliance",
        "text": "Vendor and contract labour records."
      },
      {
        "title": "Risk-graded report",
        "text": "High, medium and low findings with cost to fix."
      }
    ],
    "steps": [
      {
        "when": "Day 1–3",
        "title": "Scoping",
        "text": "Agree entities, states and period."
      },
      {
        "when": "Week 1",
        "title": "Data collection",
        "text": "Records shared via the portal."
      },
      {
        "when": "Week 2–3",
        "title": "Review",
        "text": "Document and process review, site visit if needed."
      },
      {
        "when": "Week 3–4",
        "title": "Report",
        "text": "Findings and action plan presented."
      },
      {
        "when": "After report",
        "title": "Remediation",
        "text": "Optional support to fix the gaps."
      }
    ],
    "docs": [
      "Registrations and licences",
      "Last 12–36 months of returns and challans",
      "Payroll and attendance records",
      "Appointment letters and HR policies",
      "Contractor agreements and records",
      "Any notices received"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Risk-graded audit report",
      "State-wise compliance scorecard",
      "Prioritised action plan",
      "Board / investor summary",
      "Presentation call with your team"
    ],
    "packages": [
      {
        "name": "Health check",
        "forWho": "Single entity, one state",
        "popular": false,
        "items": [
          "Key registrations & returns",
          "Summary report",
          "One review call"
        ]
      },
      {
        "name": "Full audit",
        "forWho": "Single entity, multiple states",
        "popular": true,
        "items": [
          "Complete document review",
          "Risk-graded report",
          "Action plan",
          "Presentation"
        ]
      },
      {
        "name": "Due diligence",
        "forWho": "M&A or investment",
        "popular": false,
        "items": [
          "Target company review",
          "Liability estimate",
          "Investor-ready summary",
          "Q&A support"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Is the audit confidential?",
        "a": "Yes. All records and findings are covered by an NDA and shared only with people you nominate."
      },
      {
        "q": "Do you visit our sites?",
        "a": "Where needed – for factories, warehouses or large offices we can inspect registers and notices on site."
      },
      {
        "q": "Can you fix what you find?",
        "a": "Yes. Many clients move straight into remediation or ongoing compliance management."
      },
      {
        "q": "How far back do you check?",
        "a": "Usually 12 to 36 months, depending on the purpose of the audit."
      }
    ],
    "related": [
      "IN",
      "CM",
      "CC"
    ],
    "help": "Need help with Labour law audit?"
  },
  "HR": {
    "group": "Labour Code & compliance",
    "crumb": "HR policy & handbook",
    "title": "Labour Code-compliant HR policies and employee handbooks",
    "lead": "Policies, standing orders and appointment letters drafted for Indian law and your culture – updated for the four Labour Codes and state rules.",
    "stats": [
      {
        "value": "3–6 weeks",
        "label": "Typical drafting"
      },
      {
        "value": "EN / JP",
        "label": "Bilingual on request"
      },
      {
        "value": "Code-ready",
        "label": "Aligned to new Codes"
      }
    ],
    "overview": "We start from your existing documents and practices, map them to the Codes and state rules, and draft clear policies your managers can apply. Where needed we prepare standing orders and support certification.",
    "who": [
      "Your policies were written before the Labour Codes",
      "You are a foreign subsidiary using a global handbook",
      "You are formalising HR as you grow",
      "You need certified standing orders"
    ],
    "laws": [
      "Industrial Relations Code",
      "Code on Wages",
      "OSH Code",
      "Social Security Code",
      "PoSH Act"
    ],
    "included": [
      {
        "title": "Policy review",
        "text": "Gap check of current policies against the Codes."
      },
      {
        "title": "Employee handbook",
        "text": "Leave, attendance, conduct, benefits and exit."
      },
      {
        "title": "Standing orders",
        "text": "Drafting and certification support where applicable."
      },
      {
        "title": "Appointment letters",
        "text": "Templates for permanent, fixed-term and trainee roles."
      },
      {
        "title": "Manager guides",
        "text": "Short guides for applying policies consistently."
      },
      {
        "title": "Translations",
        "text": "Japanese or other languages on request."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Discovery",
        "text": "Review current documents and practices."
      },
      {
        "when": "Week 1–2",
        "title": "Gap report",
        "text": "Where policies fall short of the law."
      },
      {
        "when": "Week 2–4",
        "title": "Drafting",
        "text": "New policies and handbook drafted."
      },
      {
        "when": "Week 4–5",
        "title": "Review",
        "text": "Two rounds of comments with HR and legal."
      },
      {
        "when": "Week 5–6",
        "title": "Rollout",
        "text": "Final versions and employee communication."
      }
    ],
    "docs": [
      "Current HR policies and handbook",
      "Sample appointment letters",
      "Leave and attendance rules in practice",
      "Org chart and locations",
      "Global policies from HQ (if any)"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Employee handbook (Word & PDF)",
      "Individual policy documents",
      "Appointment letter templates",
      "Standing orders draft (if needed)",
      "Manager quick-reference guide"
    ],
    "packages": [
      {
        "name": "Policy refresh",
        "forWho": "Update existing policies",
        "popular": false,
        "items": [
          "Gap review",
          "Up to 8 policies updated",
          "One review round"
        ]
      },
      {
        "name": "Full handbook",
        "forWho": "New or rebuilt handbook",
        "popular": true,
        "items": [
          "Complete handbook",
          "Letter templates",
          "Two review rounds",
          "Manager guide"
        ]
      },
      {
        "name": "Handbook + standing orders",
        "forWho": "Establishments needing certification",
        "popular": false,
        "items": [
          "Everything in Full handbook",
          "Standing orders",
          "Certification support"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Can you adapt our global handbook?",
        "a": "Yes – we keep your global principles and add the India-specific rules required by law."
      },
      {
        "q": "Do policies differ by state?",
        "a": "Some do, such as working hours and holidays. We add state annexures where needed."
      },
      {
        "q": "Do we need standing orders?",
        "a": "It depends on headcount and type of establishment; we confirm applicability for you."
      },
      {
        "q": "Will you train managers?",
        "a": "We can run a short session for HR and line managers at rollout."
      }
    ],
    "related": [
      "LC",
      "PS",
      "AU"
    ],
    "help": "Need help with HR policy & handbook?"
  },
  "PS": {
    "group": "Labour Code & compliance",
    "crumb": "PoSH compliance",
    "title": "PoSH compliance: policy, Internal Committee and training",
    "lead": "Everything you need under the Sexual Harassment of Women at Workplace Act – policy, Internal Committee setup with an external member, awareness training and annual reporting.",
    "stats": [
      {
        "value": "IC setup",
        "label": "Incl. external member"
      },
      {
        "value": "Annual",
        "label": "Report filing"
      },
      {
        "value": "EN / HI",
        "label": "Training languages"
      }
    ],
    "overview": "We help you meet every PoSH obligation: a clear policy, a properly constituted Internal Committee, regular training for employees and IC members, and the annual report – plus guidance if a complaint is received.",
    "who": [
      "You have not yet formed an Internal Committee",
      "Your IC lacks a qualified external member",
      "Employees have not had awareness training",
      "You need help with annual reports or an inquiry"
    ],
    "laws": [
      "PoSH Act, 2013",
      "PoSH Rules, 2013",
      "State notifications"
    ],
    "included": [
      {
        "title": "PoSH policy",
        "text": "Drafted for your organisation and locations."
      },
      {
        "title": "Internal Committee",
        "text": "Constitution, orders and external member."
      },
      {
        "title": "Employee training",
        "text": "Awareness sessions online or on site."
      },
      {
        "title": "IC training",
        "text": "Inquiry process and documentation for members."
      },
      {
        "title": "Annual report",
        "text": "Preparation and filing with the district officer."
      },
      {
        "title": "Inquiry support",
        "text": "Process guidance when a complaint is received."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Review",
        "text": "Check current policy and committee."
      },
      {
        "when": "Week 1–2",
        "title": "Policy & IC",
        "text": "Draft policy and constitute the IC."
      },
      {
        "when": "Week 2–4",
        "title": "Training",
        "text": "Employee and IC training sessions."
      },
      {
        "when": "Week 3–4",
        "title": "Display & records",
        "text": "Notices, registers and records set up."
      },
      {
        "when": "Yearly",
        "title": "Annual cycle",
        "text": "Refresher training and annual report."
      }
    ],
    "docs": [
      "Existing PoSH or anti-harassment policy",
      "List of locations and headcount",
      "Proposed IC members",
      "Previous annual reports (if any)"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "PoSH policy",
      "IC constitution order",
      "Training attendance records",
      "Display notices",
      "Annual report filed"
    ],
    "packages": [
      {
        "name": "Setup",
        "forWho": "New to PoSH compliance",
        "popular": false,
        "items": [
          "Policy",
          "IC constitution",
          "One employee session"
        ]
      },
      {
        "name": "Annual programme",
        "forWho": "Ongoing compliance",
        "popular": true,
        "items": [
          "External member",
          "Employee & IC training",
          "Annual report"
        ]
      },
      {
        "name": "Multi-location",
        "forWho": "Several offices or plants",
        "popular": false,
        "items": [
          "Everything in Annual",
          "Location-wise ICs",
          "Training at each site"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Do you provide the external member?",
        "a": "Yes – an experienced external member who meets the Act's requirements."
      },
      {
        "q": "Is training available in Hindi?",
        "a": "Yes, in English and Hindi, online or in person."
      },
      {
        "q": "What happens when a complaint is filed?",
        "a": "We guide the IC through the timelines, hearings and report under the Act."
      },
      {
        "q": "Who files the annual report?",
        "a": "We prepare it with your IC and file it with the district officer."
      }
    ],
    "related": [
      "HR",
      "AU",
      "CM"
    ],
    "help": "Need help with PoSH compliance?"
  },
  "PF": {
    "group": "Registrations & licences",
    "crumb": "EPF & ESIC registration",
    "title": "EPF and ESIC registration, amendments and closures",
    "lead": "New PF and ESI registrations, adding branches, changing signatories or addresses, and closing codes – handled end to end on the government portals.",
    "stats": [
      {
        "value": "Online",
        "label": "Shram Suvidha & portals"
      },
      {
        "value": "All states",
        "label": "Branch codes"
      },
      {
        "value": "KYC",
        "label": "UAN & IP support"
      }
    ],
    "overview": "We check applicability, prepare the documents and complete the online registration for EPF and ESIC, then set up your establishment for monthly filings – including employee UAN and IP generation.",
    "who": [
      "You are hiring your first employees in India",
      "You opened a new branch or plant",
      "Your company details or signatories changed",
      "You need to surrender or close a code"
    ],
    "laws": [
      "Social Security Code",
      "EPF Scheme",
      "ESI Act and regulations"
    ],
    "included": [
      {
        "title": "Applicability check",
        "text": "Confirm when registration is required for you."
      },
      {
        "title": "New registration",
        "text": "Online application for PF and ESI codes."
      },
      {
        "title": "Branch codes",
        "text": "Sub-codes for new locations."
      },
      {
        "title": "Amendments",
        "text": "Address, signatory and DSC changes."
      },
      {
        "title": "Employee onboarding",
        "text": "UAN, IP and KYC set-up for staff."
      },
      {
        "title": "Closure",
        "text": "Surrender or closure when operations stop."
      }
    ],
    "steps": [
      {
        "when": "Day 1",
        "title": "Check",
        "text": "Confirm applicability and entity details."
      },
      {
        "when": "Day 1–3",
        "title": "Documents",
        "text": "Collect and verify documents and DSC."
      },
      {
        "when": "Day 3–5",
        "title": "Apply",
        "text": "File online applications."
      },
      {
        "when": "Typically 1–2 weeks",
        "title": "Codes issued",
        "text": "Receive establishment codes."
      },
      {
        "when": "Following month",
        "title": "Set-up",
        "text": "Employee registration and first filing."
      }
    ],
    "docs": [
      "Certificate of incorporation, PAN and GST",
      "Address proof of the establishment",
      "Director / signatory KYC and DSC",
      "Bank details (cancelled cheque)",
      "Employee list with joining dates"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "EPF establishment code",
      "ESIC employer code",
      "Portal logins set up",
      "Employee UANs and IP numbers",
      "First-month filing guidance"
    ],
    "packages": [
      {
        "name": "Single registration",
        "forWho": "PF or ESI",
        "popular": false,
        "items": [
          "Applicability check",
          "Online registration",
          "Portal set-up"
        ]
      },
      {
        "name": "PF + ESI",
        "forWho": "Both registrations",
        "popular": true,
        "items": [
          "Both codes",
          "Employee onboarding",
          "First filing support"
        ]
      },
      {
        "name": "Branch / amendment",
        "forWho": "Existing registrations",
        "popular": false,
        "items": [
          "Branch codes or changes",
          "DSC update",
          "Confirmation copies"
        ]
      }
    ],
    "faqs": [
      {
        "q": "When must we register?",
        "a": "Thresholds depend on the Code and type of establishment; we confirm the exact position for you."
      },
      {
        "q": "Can foreign directors sign?",
        "a": "Yes, with valid KYC and a digital signature registered on the portal."
      },
      {
        "q": "How long does it take?",
        "a": "Usually one to two weeks once documents and DSC are ready."
      },
      {
        "q": "Do you handle monthly filings too?",
        "a": "Yes, through our compliance management service."
      }
    ],
    "related": [
      "CM",
      "PY",
      "SE"
    ],
    "help": "Need help with EPF & ESIC registration?"
  },
  "SE": {
    "group": "Registrations & licences",
    "crumb": "Shops & Establishment registration",
    "title": "Shops & Establishment registration and renewal in every state",
    "lead": "Registration, renewal, amendments and closure under each state's Shops & Establishments Act – tracked so licences never lapse.",
    "stats": [
      {
        "value": "28 states",
        "label": "+ union territories"
      },
      {
        "value": "Renewal",
        "label": "Reminders built in"
      },
      {
        "value": "Amendments",
        "label": "Headcount & address"
      }
    ],
    "overview": "Every state has its own Shops & Establishments rules, forms and renewal cycles. We file the right application for each location and add renewals to your compliance calendar.",
    "who": [
      "You are opening an office, shop or warehouse",
      "Your registration is due for renewal",
      "Headcount, address or employer details changed",
      "You are closing a location"
    ],
    "laws": [
      "State Shops & Establishments Acts",
      "OSH Code (where applicable)"
    ],
    "included": [
      {
        "title": "New registration",
        "text": "Application under the state Act."
      },
      {
        "title": "Renewals",
        "text": "Tracked and filed before expiry."
      },
      {
        "title": "Amendments",
        "text": "Changes in headcount, address or employer."
      },
      {
        "title": "Closure",
        "text": "Intimation when a location closes."
      },
      {
        "title": "Display & records",
        "text": "Certificate display and register guidance."
      },
      {
        "title": "Multi-state tracker",
        "text": "All locations in one view."
      }
    ],
    "steps": [
      {
        "when": "Day 1",
        "title": "Location details",
        "text": "Collect address, headcount and lease."
      },
      {
        "when": "Day 2–4",
        "title": "Application",
        "text": "File under the state Act."
      },
      {
        "when": "Varies by state",
        "title": "Certificate",
        "text": "Registration certificate issued."
      },
      {
        "when": "On issue",
        "title": "Calendar",
        "text": "Renewal added to your calendar."
      },
      {
        "when": "Per state cycle",
        "title": "Renewal",
        "text": "Filed before expiry."
      }
    ],
    "docs": [
      "Lease or ownership proof of premises",
      "Entity documents (COI, PAN)",
      "Employer / manager ID and photo",
      "Number of employees at the location",
      "Previous certificate (for renewals)"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Registration certificate",
      "Renewal schedule",
      "Amendment acknowledgements",
      "Location-wise tracker"
    ],
    "packages": [
      {
        "name": "One location",
        "forWho": "Registration or renewal",
        "popular": false,
        "items": [
          "Application filing",
          "Certificate copy",
          "Renewal reminder"
        ]
      },
      {
        "name": "Multi-location",
        "forWho": "Up to 10 locations",
        "popular": true,
        "items": [
          "All locations",
          "Tracker",
          "Amendments"
        ]
      },
      {
        "name": "Annual care",
        "forWho": "All renewals and changes",
        "popular": false,
        "items": [
          "Every renewal",
          "All amendments",
          "Closures"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Is registration online in every state?",
        "a": "Most states are online; a few still need physical submissions, which we handle."
      },
      {
        "q": "How long is a registration valid?",
        "a": "It depends on the state – some are lifetime, others need periodic renewal."
      },
      {
        "q": "Do warehouses need it?",
        "a": "Usually yes, as commercial establishments; we confirm by state."
      },
      {
        "q": "What if our licence already lapsed?",
        "a": "We help you renew and handle any late fee or regularisation."
      }
    ],
    "related": [
      "PF",
      "PT",
      "CM"
    ],
    "help": "Need help with Shops & Establishment registration?"
  },
  "CL": {
    "group": "Registrations & licences",
    "crumb": "Contractor (CLRA) licence",
    "title": "Contract labour registration and licences",
    "lead": "Principal employer registration and contractor licences under contract labour rules and the OSH Code – with the returns and records that go with them.",
    "stats": [
      {
        "value": "Principal",
        "label": "Employer registration"
      },
      {
        "value": "Contractor",
        "label": "Licences"
      },
      {
        "value": "Returns",
        "label": "Half-yearly & annual"
      }
    ],
    "overview": "We register you as a principal employer, help your contractors obtain licences, and keep the registers and returns in order so contract labour does not become an inspection risk.",
    "who": [
      "You engage contractors for security, housekeeping or manpower",
      "You are a manpower or facility contractor",
      "Your contractor headcount has grown",
      "You received an observation on contract labour"
    ],
    "laws": [
      "OSH Code (contract labour)",
      "State contract labour rules"
    ],
    "included": [
      {
        "title": "Applicability check",
        "text": "Confirm registration and licence requirements."
      },
      {
        "title": "Principal employer",
        "text": "registration Online application and certificate."
      },
      {
        "title": "Contractor licences",
        "text": "Applications for each contractor and site."
      },
      {
        "title": "Registers",
        "text": "Contract labour registers and records."
      },
      {
        "title": "Returns",
        "text": "Periodic returns for principal employer and contractors."
      },
      {
        "title": "Amendments & renewals",
        "text": "Changes in headcount or contractors."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Map contractors",
        "text": "List contractors, sites and headcount."
      },
      {
        "when": "Week 1–2",
        "title": "Register",
        "text": "Principal employer registration."
      },
      {
        "when": "Week 2–4",
        "title": "Licences",
        "text": "Contractor licence applications."
      },
      {
        "when": "Week 3–4",
        "title": "Records",
        "text": "Registers and display set up."
      },
      {
        "when": "Ongoing",
        "title": "Ongoing",
        "text": "Returns and renewals tracked."
      }
    ],
    "docs": [
      "Contractor agreements",
      "Contractor-wise headcount per site",
      "Entity and premises documents",
      "Contractor PF/ESI registrations",
      "Existing registrations (if any)"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Principal employer certificate",
      "Contractor licences",
      "Contract labour registers",
      "Filed returns",
      "Contractor compliance checklist"
    ],
    "packages": [
      {
        "name": "Registration",
        "forWho": "Principal employer only",
        "popular": false,
        "items": [
          "Applicability check",
          "Registration certificate"
        ]
      },
      {
        "name": "Registration + licences",
        "forWho": "Up to 5 contractors",
        "popular": true,
        "items": [
          "Registration",
          "Contractor licences",
          "Registers set-up"
        ]
      },
      {
        "name": "Annual programme",
        "forWho": "Ongoing contract labour compliance",
        "popular": false,
        "items": [
          "Returns",
          "Renewals",
          "Monthly contractor checks"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Are we liable for contractor wages?",
        "a": "As principal employer you can be held responsible if the contractor fails to pay; we help you monitor this."
      },
      {
        "q": "Do thresholds differ by state?",
        "a": "Yes – applicability thresholds vary, and the OSH Code sets new ones. We confirm for each site."
      },
      {
        "q": "Can you check contractor PF and ESI?",
        "a": "Yes, through our contractor compliance service."
      },
      {
        "q": "Is the licence per site?",
        "a": "Generally per establishment; we map this for each location."
      }
    ],
    "related": [
      "CC",
      "FL",
      "AU"
    ],
    "help": "Need help with Contractor (CLRA) licence?"
  },
  "FL": {
    "group": "Registrations & licences",
    "crumb": "Factory licence",
    "title": "Factory licence, plan approval and renewals",
    "lead": "Factory registration and licensing under the OSH Code and state rules – including plan approval, renewals, amendments and the statutory returns that follow.",
    "stats": [
      {
        "value": "Plan",
        "label": "Approval support"
      },
      {
        "value": "Licence",
        "label": "New & renewal"
      },
      {
        "value": "Returns",
        "label": "Annual & half-yearly"
      }
    ],
    "overview": "We coordinate with your engineers and consultants on plan approval, file the licence application, and set up the registers, notices and returns required to run the factory compliantly.",
    "who": [
      "You are setting up a new plant",
      "You are expanding capacity or headcount",
      "Your licence is due for renewal",
      "You changed occupier or manager"
    ],
    "laws": [
      "OSH Code",
      "State factory rules"
    ],
    "included": [
      {
        "title": "Plan approval",
        "text": "Coordination of drawings and application."
      },
      {
        "title": "Licence application",
        "text": "New factory licence filing."
      },
      {
        "title": "Renewals & amendments",
        "text": "Changes in workers, power or occupier."
      },
      {
        "title": "Registers & notices",
        "text": "Statutory registers and displays."
      },
      {
        "title": "Annual returns",
        "text": "Preparation and filing."
      },
      {
        "title": "Inspection readiness",
        "text": "Pre-inspection checklist."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Assess",
        "text": "Capacity, workers and process details."
      },
      {
        "when": "Varies by state",
        "title": "Plan approval",
        "text": "Drawings submitted for approval."
      },
      {
        "when": "After approval",
        "title": "Licence",
        "text": "Licence application filed."
      },
      {
        "when": "On licence",
        "title": "Set-up",
        "text": "Registers, notices and returns."
      },
      {
        "when": "Ongoing",
        "title": "Ongoing",
        "text": "Renewals and returns tracked."
      }
    ],
    "docs": [
      "Site plan and building drawings",
      "Process flow and machinery list",
      "Power load details",
      "Occupier and manager details",
      "Fire and pollution clearances (as applicable)"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Plan approval",
      "Factory licence",
      "Registers and display set",
      "Return filing calendar"
    ],
    "packages": [
      {
        "name": "Licence renewal",
        "forWho": "Existing factory",
        "popular": false,
        "items": [
          "Renewal filing",
          "Amendments",
          "Certificate copy"
        ]
      },
      {
        "name": "New factory",
        "forWho": "Plan approval + licence",
        "popular": true,
        "items": [
          "Plan approval support",
          "New licence",
          "Registers set-up"
        ]
      },
      {
        "name": "Annual care",
        "forWho": "Ongoing factory compliance",
        "popular": false,
        "items": [
          "Annual returns",
          "Renewals",
          "Inspection checklist"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Do you prepare engineering drawings?",
        "a": "No – your architect or engineer prepares them; we handle the application and follow-up."
      },
      {
        "q": "How long does a new licence take?",
        "a": "It varies by state and whether plan approval is required; we share a realistic timeline after assessment."
      },
      {
        "q": "Is the licence linked to headcount?",
        "a": "Yes, licences are tied to workers and power; changes need an amendment."
      },
      {
        "q": "Can you help during inspections?",
        "a": "Yes, through our notice and inspection support service."
      }
    ],
    "related": [
      "CL",
      "IN",
      "CM"
    ],
    "help": "Need help with Factory licence?"
  },
  "PT": {
    "group": "Registrations & licences",
    "crumb": "Professional Tax & LWF",
    "title": "Professional Tax and Labour Welfare Fund in every state",
    "lead": "State-wise PT and LWF registrations, deductions, payments and returns – with rates and due dates kept current as states revise them.",
    "stats": [
      {
        "value": "State-wise",
        "label": "Rates & slabs"
      },
      {
        "value": "Monthly",
        "label": "to annual cycles"
      },
      {
        "value": "Alerts",
        "label": "On rate changes"
      }
    ],
    "overview": "Only some states levy Professional Tax or Labour Welfare Fund, and each sets its own slabs and due dates. We register your entity where required, compute deductions, file returns and keep your payroll team updated.",
    "who": [
      "You have employees in states that levy PT or LWF",
      "You are unsure which states apply to you",
      "You missed past PT or LWF payments",
      "Your payroll team struggles with state slabs"
    ],
    "laws": [
      "State Professional Tax Acts",
      "State Labour Welfare Fund Acts"
    ],
    "included": [
      {
        "title": "Applicability map",
        "text": "Which states apply to your locations."
      },
      {
        "title": "Registrations",
        "text": "PT enrolment and registration certificates."
      },
      {
        "title": "Deduction checks",
        "text": "Slab-wise deductions validated each month."
      },
      {
        "title": "Payments & returns",
        "text": "Challans and returns filed on time."
      },
      {
        "title": "Rate updates",
        "text": "Alerts when states revise rates."
      },
      {
        "title": "Regularisation",
        "text": "Past dues and late fees handled."
      }
    ],
    "steps": [
      {
        "when": "Day 1–2",
        "title": "Map",
        "text": "Locations and employees by state."
      },
      {
        "when": "Week 1–2",
        "title": "Register",
        "text": "PT and LWF registrations where needed."
      },
      {
        "when": "First cycle",
        "title": "Validate",
        "text": "Check payroll deductions."
      },
      {
        "when": "Ongoing",
        "title": "File",
        "text": "Payments and returns per state cycle."
      },
      {
        "when": "Yearly",
        "title": "Review",
        "text": "Annual review of rates and applicability."
      }
    ],
    "docs": [
      "Entity documents (COI, PAN)",
      "Employee count and salaries by state",
      "Existing PT/LWF registrations",
      "Previous returns and challans"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "State applicability map",
      "Registration certificates",
      "Monthly deduction check",
      "Challans and returns"
    ],
    "packages": [
      {
        "name": "Registration",
        "forWho": "One state",
        "popular": false,
        "items": [
          "Applicability check",
          "Registration certificate"
        ]
      },
      {
        "name": "Filing",
        "forWho": "Up to 5 states",
        "popular": true,
        "items": [
          "Monthly / periodic filings",
          "Deduction checks",
          "Rate alerts"
        ]
      },
      {
        "name": "All states",
        "forWho": "Nationwide workforce",
        "popular": false,
        "items": [
          "All applicable states",
          "Regularisation support",
          "Annual review"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Does every state levy PT?",
        "a": "No – only some states do. We map the ones that apply to your locations."
      },
      {
        "q": "Who pays LWF?",
        "a": "Usually both employer and employee contribute, at state-specific rates."
      },
      {
        "q": "What if we paid late?",
        "a": "We calculate interest or penalty and help you regularise."
      },
      {
        "q": "Can this be part of monthly compliance?",
        "a": "Yes – most clients include PT and LWF in compliance management."
      }
    ],
    "related": [
      "CM",
      "PY",
      "SE"
    ],
    "help": "Need help with Professional Tax & LWF?"
  },
  "PY": {
    "group": "Payroll & people",
    "crumb": "Payroll outsourcing",
    "title": "Payroll outsourcing for Indian employers and foreign subsidiaries",
    "lead": "Accurate, on-time monthly payroll – salary processing, PF, ESI, PT, LWF and TDS, payslips and bank files – with English reporting your HQ can read.",
    "stats": [
      {
        "value": "On time",
        "label": "Every month"
      },
      {
        "value": "All states",
        "label": "Statutory rules"
      },
      {
        "value": "English",
        "label": "HQ-ready reports"
      }
    ],
    "overview": "We run your payroll every month to an agreed calendar: inputs, calculations, approvals, payslips, bank transfer files and statutory payments. Each cycle is reconciled and reported, so finance and HQ see exactly what was paid.",
    "who": [
      "Your in-house payroll depends on one person",
      "You are a foreign subsidiary without a local payroll team",
      "Statutory deductions keep going wrong",
      "You need confidential leadership payroll"
    ],
    "laws": [
      "Code on Wages",
      "Social Security Code",
      "Income-tax (TDS)",
      "State PT & LWF"
    ],
    "included": [
      {
        "title": "Monthly processing",
        "text": "Salaries, arrears, bonus and reimbursements."
      },
      {
        "title": "Statutory deductions",
        "text": "PF, ESI, PT, LWF and TDS calculated."
      },
      {
        "title": "Payslips",
        "text": "Secure digital payslips for employees."
      },
      {
        "title": "Bank files",
        "text": "Upload-ready salary transfer files."
      },
      {
        "title": "Full & final",
        "text": "Exit settlements, gratuity and leave encashment."
      },
      {
        "title": "Reports",
        "text": "Cost reports and reconciliations for finance and HQ."
      }
    ],
    "steps": [
      {
        "when": "Week 1–2",
        "title": "Set-up",
        "text": "Salary structures, components and policies."
      },
      {
        "when": "Month 1",
        "title": "Parallel run",
        "text": "One cycle alongside your current payroll."
      },
      {
        "when": "Month 2",
        "title": "Go live",
        "text": "We run the full cycle."
      },
      {
        "when": "Ongoing",
        "title": "Monthly cycle",
        "text": "Inputs → approval → pay → file."
      },
      {
        "when": "Yearly",
        "title": "Year-end",
        "text": "Form 16 and annual reconciliations."
      }
    ],
    "docs": [
      "Employee master data and salary structures",
      "Last 3 months of payroll registers",
      "Tax declarations and proofs",
      "Statutory registrations",
      "Leave and attendance policy"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Monthly payroll register",
      "Payslips",
      "Bank transfer file",
      "Statutory challans",
      "HQ cost report",
      "Form 16 at year-end"
    ],
    "packages": [
      {
        "name": "Starter",
        "forWho": "Up to 50 employees",
        "popular": false,
        "items": [
          "Payroll + payslips",
          "Statutory deductions",
          "Bank file"
        ]
      },
      {
        "name": "Growth",
        "forWho": "51 – 500 employees",
        "popular": true,
        "items": [
          "Everything in Starter",
          "HQ reporting",
          "Portal access",
          "F&F settlements"
        ]
      },
      {
        "name": "Enterprise",
        "forWho": "500+ or multi-entity",
        "popular": false,
        "items": [
          "Everything in Growth",
          "Multi-entity",
          "Dedicated manager",
          "Agreed SLAs"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Which payroll software do you use?",
        "a": "We can work in your system or ours, and validate outputs every month."
      },
      {
        "q": "How do you keep salary data confidential?",
        "a": "Access is restricted to named team members, and data is shared only through the secure portal."
      },
      {
        "q": "Can you pay in multiple states?",
        "a": "Yes – state PT and LWF are handled automatically."
      },
      {
        "q": "Do you prepare Form 16?",
        "a": "Yes, at year-end along with annual reconciliations."
      }
    ],
    "related": [
      "CM",
      "EO",
      "PT"
    ],
    "help": "Need help with Payroll outsourcing?"
  },
  "CC": {
    "group": "Payroll & people",
    "crumb": "Contractor compliance",
    "title": "Contractor and vendor compliance verification",
    "lead": "Monthly checks that your manpower and facility contractors pay wages, PF and ESI correctly – so their non-compliance does not become your liability.",
    "stats": [
      {
        "value": "Monthly",
        "label": "Vendor checks"
      },
      {
        "value": "Scorecards",
        "label": "Per contractor"
      },
      {
        "value": "Hold / release",
        "label": "Payment advice"
      }
    ],
    "overview": "Each month we collect wage registers, challans and returns from your contractors, verify them against headcount and minimum wages, and give you a clear go / no-go for releasing their payments.",
    "who": [
      "You engage manpower, security or housekeeping contractors",
      "You have many contractors across sites",
      "An audit flagged contractor compliance",
      "You want evidence before releasing invoices"
    ],
    "laws": [
      "OSH Code (contract labour)",
      "Code on Wages",
      "Social Security Code"
    ],
    "included": [
      {
        "title": "Document collection",
        "text": "Contractors upload monthly records."
      },
      {
        "title": "Wage verification",
        "text": "Minimum wage and payment checks."
      },
      {
        "title": "PF & ESI checks",
        "text": "Challans matched to headcount."
      },
      {
        "title": "Scorecards",
        "text": "Contractor-wise compliance scores."
      },
      {
        "title": "Payment advice",
        "text": "Release or hold recommendation."
      },
      {
        "title": "Audit trail",
        "text": "Evidence kept for inspections."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Onboard contractors",
        "text": "List vendors and sites."
      },
      {
        "when": "Week 1",
        "title": "Checklist",
        "text": "Share monthly document checklist."
      },
      {
        "when": "Monthly",
        "title": "Verify",
        "text": "Check records each month."
      },
      {
        "when": "Monthly",
        "title": "Report",
        "text": "Scorecard and payment advice."
      },
      {
        "when": "As needed",
        "title": "Escalate",
        "text": "Follow up on gaps with vendors."
      }
    ],
    "docs": [
      "List of contractors and sites",
      "Contractor agreements",
      "Monthly invoices and headcount",
      "Contractor registrations and licences"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Monthly contractor scorecard",
      "Payment hold / release advice",
      "Gap follow-up log",
      "Inspection-ready evidence file"
    ],
    "packages": [
      {
        "name": "Up to 5 contractors",
        "forWho": "Single site",
        "popular": false,
        "items": [
          "Monthly checks",
          "Scorecards"
        ]
      },
      {
        "name": "Up to 20 contractors",
        "forWho": "Multi-site",
        "popular": true,
        "items": [
          "Everything in Basic",
          "Payment advice",
          "Vendor follow-up"
        ]
      },
      {
        "name": "Enterprise",
        "forWho": "20+ contractors",
        "popular": false,
        "items": [
          "All contractors",
          "Site audits",
          "Quarterly review"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Do contractors upload documents themselves?",
        "a": "Yes – they get limited access to upload records; you see only the results."
      },
      {
        "q": "What happens if a contractor fails?",
        "a": "We advise holding payment until gaps are fixed and follow up with the vendor."
      },
      {
        "q": "Does this replace the CLRA licence?",
        "a": "No – licences and registrations are covered by our contract labour licence service."
      },
      {
        "q": "Can you visit sites?",
        "a": "Yes, periodic site checks are available."
      }
    ],
    "related": [
      "CL",
      "AU",
      "CM"
    ],
    "help": "Need help with Contractor compliance?"
  },
  "IN": {
    "group": "Payroll & people",
    "crumb": "Notice & inspection support",
    "title": "Labour inspection and notice support",
    "lead": "When an inspector visits or a notice arrives, we prepare the response, organise records, attend hearings where needed and track the matter to closure.",
    "stats": [
      {
        "value": "24h",
        "label": "First response"
      },
      {
        "value": "Hearings",
        "label": "Representation support"
      },
      {
        "value": "Closure",
        "label": "Tracked to the end"
      }
    ],
    "overview": "We review the notice or inspection findings, tell you the real risk and options, prepare replies and supporting records, and represent or accompany you through hearings until the matter is closed.",
    "who": [
      "You received a notice from PF, ESI or a labour department",
      "An inspection is scheduled or under way",
      "You face a claim or recovery demand",
      "You want to be ready before an inspection"
    ],
    "laws": [
      "Social Security Code",
      "Code on Wages",
      "OSH Code",
      "IR Code",
      "State labour laws"
    ],
    "included": [
      {
        "title": "Notice review",
        "text": "Risk and options explained in plain English."
      },
      {
        "title": "Reply drafting",
        "text": "Responses with supporting documents."
      },
      {
        "title": "Records preparation",
        "text": "Registers and returns organised."
      },
      {
        "title": "Hearings",
        "text": "Attendance and representation support."
      },
      {
        "title": "Settlement & closure",
        "text": "Payments, compliance and closure orders."
      },
      {
        "title": "Readiness checks",
        "text": "Pre-inspection review of records."
      }
    ],
    "steps": [
      {
        "when": "Day 0",
        "title": "Share notice",
        "text": "Upload the notice or inspection report."
      },
      {
        "when": "Within 24 hours",
        "title": "Assessment",
        "text": "Risk, deadlines and options."
      },
      {
        "when": "Before deadline",
        "title": "Reply",
        "text": "Draft and file the response."
      },
      {
        "when": "As scheduled",
        "title": "Hearing",
        "text": "Represent or accompany you."
      },
      {
        "when": "Until closed",
        "title": "Closure",
        "text": "Final order and lessons learned."
      }
    ],
    "docs": [
      "The notice or inspection report",
      "Relevant registers and returns",
      "Payroll and attendance records",
      "Previous correspondence"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Risk assessment note",
      "Filed reply with annexures",
      "Hearing notes",
      "Closure confirmation",
      "Recommendations to prevent repeats"
    ],
    "packages": [
      {
        "name": "Single notice",
        "forWho": "One matter",
        "popular": false,
        "items": [
          "Assessment",
          "Reply drafting",
          "One hearing"
        ]
      },
      {
        "name": "Inspection support",
        "forWho": "Visit or inspection",
        "popular": true,
        "items": [
          "Readiness review",
          "On-site support",
          "Follow-up replies"
        ]
      },
      {
        "name": "Retainer",
        "forWho": "Ongoing support",
        "popular": false,
        "items": [
          "All notices",
          "Hearings",
          "Quarterly readiness check"
        ]
      }
    ],
    "faqs": [
      {
        "q": "How quickly can you respond?",
        "a": "We review the notice and give an initial assessment within 24 hours."
      },
      {
        "q": "Do you attend hearings?",
        "a": "Yes, our team can accompany or represent you where permitted."
      },
      {
        "q": "Are you a law firm?",
        "a": "No – for litigation we work alongside your lawyers or our partner law firms."
      },
      {
        "q": "Can you help prevent future notices?",
        "a": "Yes – most clients move to compliance management after closure."
      }
    ],
    "related": [
      "AU",
      "CM",
      "FL"
    ],
    "help": "Need help with Notice & inspection support?"
  },
  "RR": {
    "group": "Labour Code & compliance",
    "crumb": "Registers & annual returns",
    "title": "Statutory registers and annual returns, always inspection-ready",
    "lead": "Wage, attendance, leave and employee registers kept up to date in the right format, with periodic and annual returns prepared and filed for every location.",
    "stats": [
      {
        "value": "Digital",
        "label": "Registers in your portal"
      },
      {
        "value": "All locations",
        "label": "One consistent format"
      },
      {
        "value": "On time",
        "label": "Returns tracked by date"
      }
    ],
    "overview": "We confirm which registers and returns apply to each of your establishments, build them from your payroll and attendance data, and keep them current every month. Returns are prepared for your approval, filed, and stored with their acknowledgements in the client portal.",
    "who": [
      "Your registers are incomplete or still on paper",
      "You run several branches with different formats",
      "You are unsure which returns apply to you",
      "You want records ready before an inspection"
    ],
    "laws": [
      "Code on Wages",
      "OSH Code",
      "Social Security Code",
      "State Shops & Establishments Acts",
      "State rules"
    ],
    "included": [
      {
        "title": "Applicability check",
        "text": "Which registers and returns apply to each location."
      },
      {
        "title": "Employee & wage registers",
        "text": "Built from your monthly payroll data."
      },
      {
        "title": "Attendance & leave records",
        "text": "Kept in the format the rules ask for."
      },
      {
        "title": "Periodic returns",
        "text": "Prepared, approved by you and filed."
      },
      {
        "title": "Notices & displays",
        "text": "Abstracts and notices to display at each site."
      },
      {
        "title": "Digital archive",
        "text": "Every register and acknowledgement in the portal."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Applicability",
        "text": "List registers and returns for each site."
      },
      {
        "when": "Week 1–2",
        "title": "Data setup",
        "text": "Map payroll and attendance fields."
      },
      {
        "when": "Week 2–4",
        "title": "Back records",
        "text": "Rebuild missing periods where data exists."
      },
      {
        "when": "Ongoing",
        "title": "Monthly update",
        "text": "Registers refreshed after each payroll."
      },
      {
        "when": "As due",
        "title": "Returns",
        "text": "Prepared and filed before the due date."
      }
    ],
    "docs": [
      "Registration certificates for each location",
      "Monthly payroll register",
      "Attendance and leave data",
      "Employee master with joining and exit dates",
      "Earlier registers and returns"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Updated registers for every location",
      "Filed returns with acknowledgements",
      "Notices and abstracts to display",
      "List of applicable returns with dates",
      "Inspection-ready folder in the portal"
    ],
    "packages": [
      {
        "name": "Single site",
        "forWho": "One location",
        "popular": false,
        "items": [
          "Applicability check",
          "Monthly registers",
          "Annual returns"
        ]
      },
      {
        "name": "Multi-site",
        "forWho": "Several branches or states",
        "popular": true,
        "items": [
          "Everything in Single site",
          "State-wise formats",
          "Display notices",
          "Quarterly review"
        ]
      },
      {
        "name": "Clean-up",
        "forWho": "One-time project",
        "popular": false,
        "items": [
          "Rebuild past registers",
          "File pending returns",
          "Handover to your team"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Can registers be kept electronically?",
        "a": "In many cases yes. We confirm the accepted format for each law and state before setting them up."
      },
      {
        "q": "We have missing past records. Can you help?",
        "a": "Yes. We rebuild what your payroll and attendance data supports and clearly mark what cannot be recovered."
      },
      {
        "q": "Do you need our payroll software?",
        "a": "No. A monthly export from your payroll and attendance system is enough."
      },
      {
        "q": "Who signs the returns?",
        "a": "Your authorised signatory approves and signs. We prepare and file."
      }
    ],
    "related": [
      "CM",
      "AU",
      "IN"
    ],
    "help": "Need help with Registers & annual returns?"
  },
  "TR": {
    "group": "Labour Code & compliance",
    "crumb": "Labour law training",
    "title": "Labour law training your managers will actually use",
    "lead": "Practical sessions for HR, payroll, plant and line managers on the Labour Codes, wages, leave, discipline and inspections – built around your own policies.",
    "stats": [
      {
        "value": "Online / on-site",
        "label": "Your choice of format"
      },
      {
        "value": "Role-based",
        "label": "HR, payroll, managers"
      },
      {
        "value": "EN / HI",
        "label": "Other languages on request"
      }
    ],
    "overview": "We start with a short call to understand your workforce and recent issues, then design sessions around real situations your team faces. Each session ends with a quick knowledge check and a take-away guide.",
    "who": [
      "Your managers handle leave and discipline inconsistently",
      "Your HR team is new to the Labour Codes",
      "You have plants or branches with local HR",
      "Your global HQ needs an India briefing"
    ],
    "laws": [
      "Code on Wages",
      "Social Security Code",
      "Industrial Relations Code",
      "OSH Code",
      "PoSH Act"
    ],
    "included": [
      {
        "title": "Needs call",
        "text": "Understand roles, locations and recent issues."
      },
      {
        "title": "Tailored content",
        "text": "Examples built on your own policies."
      },
      {
        "title": "Live sessions",
        "text": "Online or on-site, with time for questions."
      },
      {
        "title": "Knowledge check",
        "text": "Short quiz with results for HR."
      },
      {
        "title": "Take-away guides",
        "text": "One-page guides for managers."
      },
      {
        "title": "Attendance records",
        "text": "Participation certificates and logs."
      }
    ],
    "steps": [
      {
        "when": "Day 1–3",
        "title": "Needs call",
        "text": "Agree topics, roles and format."
      },
      {
        "when": "Week 1–2",
        "title": "Content",
        "text": "Draft material for your review."
      },
      {
        "when": "Week 2–3",
        "title": "Sessions",
        "text": "Deliver live training by role."
      },
      {
        "when": "After session",
        "title": "Check",
        "text": "Quiz and feedback summary."
      },
      {
        "when": "Optional",
        "title": "Refresh",
        "text": "Updates when the rules change."
      }
    ],
    "docs": [
      "HR policies and handbook",
      "Participant list by role and location",
      "Recent issues or questions from managers",
      "Preferred dates and language"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Training deck and recordings (if agreed)",
      "One-page manager guides",
      "Quiz results and attendance log",
      "Participation certificates",
      "Summary of follow-up actions"
    ],
    "packages": [
      {
        "name": "Single session",
        "forWho": "One topic, one group",
        "popular": false,
        "items": [
          "Live online session",
          "Take-away guide",
          "Attendance log"
        ]
      },
      {
        "name": "Role-based programme",
        "forWho": "HR, payroll and managers",
        "popular": true,
        "items": [
          "Three tailored sessions",
          "Knowledge checks",
          "Manager guides",
          "Feedback summary"
        ]
      },
      {
        "name": "Annual programme",
        "forWho": "Multi-location",
        "popular": false,
        "items": [
          "Quarterly sessions",
          "On-site options",
          "Rule-change updates",
          "New manager onboarding"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Do you run PoSH training as well?",
        "a": "Yes. Awareness and Internal Committee training is covered under our PoSH compliance service."
      },
      {
        "q": "Can sessions be in Hindi or Japanese?",
        "a": "Hindi is available. Other languages can be arranged on request."
      },
      {
        "q": "How many people can join?",
        "a": "We recommend small groups for managers so there is time for questions. Large awareness sessions are possible online."
      },
      {
        "q": "Do you share recordings?",
        "a": "Yes, if agreed in advance for your internal use."
      }
    ],
    "related": [
      "PS",
      "HR",
      "LC"
    ],
    "help": "Need help with Labour law training?"
  },
  "BW": {
    "group": "Registrations & licences",
    "crumb": "BOCW registration",
    "title": "BOCW registration for construction projects and contractors",
    "lead": "Establishment registration, worker registration support and cess guidance for building and other construction work – handled project by project.",
    "stats": [
      {
        "value": "Per project",
        "label": "Site-wise tracking"
      },
      {
        "value": "Cess",
        "label": "Estimate & payment support"
      },
      {
        "value": "State-wise",
        "label": "Local rules checked"
      }
    ],
    "overview": "Construction work has its own registration, welfare and cess rules. We check whether your project is covered, register the establishment, support registration of eligible workers with the state welfare board, and help you estimate and pay cess on time.",
    "who": [
      "You are building a factory, warehouse or office",
      "You are a contractor starting a new site",
      "You are a principal employer with construction vendors",
      "You received a cess or registration notice"
    ],
    "laws": [
      "BOCW Act / OSH Code",
      "BOCW Cess Act / SS Code",
      "State BOCW rules",
      "Contract labour rules"
    ],
    "included": [
      {
        "title": "Applicability check",
        "text": "Whether your project and contractors are covered."
      },
      {
        "title": "Establishment registration",
        "text": "Application prepared and filed for each site."
      },
      {
        "title": "Cess support",
        "text": "Estimate, payment and assessment paperwork."
      },
      {
        "title": "Worker registration",
        "text": "Help for eligible workers to register with the board."
      },
      {
        "title": "Site records",
        "text": "Registers and notices for the project."
      },
      {
        "title": "Closure",
        "text": "Completion notice and final cess papers."
      }
    ],
    "steps": [
      {
        "when": "Day 1–3",
        "title": "Project review",
        "text": "Scope, value, dates and contractors."
      },
      {
        "when": "Week 1",
        "title": "Documents",
        "text": "Collect project and contractor papers."
      },
      {
        "when": "Week 1–2",
        "title": "Filing",
        "text": "Submit the registration application."
      },
      {
        "when": "As per state",
        "title": "Follow-up",
        "text": "Answer queries until it is issued."
      },
      {
        "when": "Ongoing",
        "title": "Project period",
        "text": "Records, cess and closure."
      }
    ],
    "docs": [
      "Work order or construction agreement",
      "Project cost estimate and timeline",
      "Site address and approved plan",
      "Contractor list with headcount",
      "Company registration and signatory ID proof"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "BOCW registration certificate",
      "Cess estimate and payment proof",
      "Site registers and notices",
      "Worker registration status list",
      "Project closure file"
    ],
    "packages": [
      {
        "name": "Registration",
        "forWho": "One project site",
        "popular": false,
        "items": [
          "Applicability check",
          "Application & follow-up",
          "Certificate"
        ]
      },
      {
        "name": "Project compliance",
        "forWho": "Full project period",
        "popular": true,
        "items": [
          "Everything in Registration",
          "Cess support",
          "Site records",
          "Worker registration help"
        ]
      },
      {
        "name": "Multi-site",
        "forWho": "Developers & large contractors",
        "popular": false,
        "items": [
          "All sites tracked",
          "Contractor compliance",
          "Monthly status report"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Does office interior work count?",
        "a": "It depends on the nature and size of the work and the state. We check this first."
      },
      {
        "q": "Who pays the cess – owner or contractor?",
        "a": "It depends on the arrangement and the rules that apply. We review your contract and advise before payment."
      },
      {
        "q": "Is BOCW separate from a contract labour licence?",
        "a": "Yes. A project may need both. We check them together."
      },
      {
        "q": "What about the new Labour Codes?",
        "a": "The Codes bring construction rules under the OSH and Social Security Codes. We confirm the current process in your state before filing."
      }
    ],
    "related": [
      "CL",
      "FL",
      "CC"
    ],
    "help": "Need help with BOCW registration?"
  },
  "TL": {
    "group": "Registrations & licences",
    "crumb": "Trade licence",
    "title": "Trade licence registration and renewal",
    "lead": "Municipal trade licences for offices, shops, warehouses and kitchens – new applications, renewals and changes managed for every location.",
    "stats": [
      {
        "value": "City-wise",
        "label": "Local body rules checked"
      },
      {
        "value": "Renewals",
        "label": "Tracked before expiry"
      },
      {
        "value": "One contact",
        "label": "For all locations"
      }
    ],
    "overview": "Trade licences are issued by the local municipal body, so forms, fees and documents differ by city. We confirm what your premises need, prepare the application, follow up with the local office and track every renewal date.",
    "who": [
      "You are opening a new office, store or warehouse",
      "Your licence has expired or is about to",
      "You changed address, activity or signatory",
      "You manage many outlets in different cities"
    ],
    "laws": [
      "Municipal corporation Acts",
      "Local body by-laws",
      "State Shops & Establishments Acts"
    ],
    "included": [
      {
        "title": "Requirement check",
        "text": "Which licence your activity and city need."
      },
      {
        "title": "New application",
        "text": "Forms, documents and fee calculation."
      },
      {
        "title": "Renewals",
        "text": "Filed before expiry, with reminders."
      },
      {
        "title": "Amendments",
        "text": "Address, activity or signatory changes."
      },
      {
        "title": "Local follow-up",
        "text": ""
      },
      {
        "title": "Licence tracker",
        "text": "Queries and inspections coordinated. All locations and dates in the portal."
      }
    ],
    "steps": [
      {
        "when": "Day 1–3",
        "title": "Check",
        "text": "Confirm the local rules and fees."
      },
      {
        "when": "Week 1",
        "title": "Documents",
        "text": "Collect premises and company papers."
      },
      {
        "when": "Week 1–2",
        "title": "Application",
        "text": "File with the municipal body."
      },
      {
        "when": "As per city",
        "title": "Follow-up",
        "text": "Handle queries and any site visit."
      },
      {
        "when": "On approval",
        "title": "Issue & track",
        "text": "Share the licence and set the renewal date."
      }
    ],
    "docs": [
      "Rent agreement or ownership proof",
      "Company registration and PAN",
      "Signatory ID and address proof",
      "Premises layout or photos",
      "Owner NOC and other local clearances, if asked"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Trade licence for each location",
      "Fee receipts and application copies",
      "Renewal calendar",
      "Licence tracker in the portal",
      "Display copy for the premises"
    ],
    "packages": [
      {
        "name": "Single location",
        "forWho": "New or renewal",
        "popular": false,
        "items": [
          "Requirement check",
          "Application",
          "Follow-up"
        ]
      },
      {
        "name": "Multi-location",
        "forWho": "Several outlets or cities",
        "popular": true,
        "items": [
          "Everything in Single location",
          "Renewal tracking",
          "Amendments",
          "Monthly status"
        ]
      },
      {
        "name": "Location set-up",
        "forWho": "Opening a new site",
        "popular": false,
        "items": [
          "Trade licence",
          "Shops Act registration",
          "PT & LWF registration",
          "Display notices"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Who issues a trade licence?",
        "a": "The municipal body for the address of your premises. Choose a state at the top of the page to see where you would apply."
      },
      {
        "q": "Is a trade licence the same as Shops Act registration?",
        "a": "No. A trade licence comes from the municipal body; Shops Act registration comes under state labour law. Many premises need both."
      },
      {
        "q": "Does an office need a trade licence?",
        "a": "It depends on the city and activity. We check this before applying."
      },
      {
        "q": "How long does it take?",
        "a": "It varies by local body. We share a realistic timeline after the first check."
      },
      {
        "q": "Can you renew an expired licence?",
        "a": "Yes. We advise on late fees and file the renewal or a fresh application."
      }
    ],
    "related": [
      "SE",
      "FL",
      "PT"
    ],
    "help": "Need help with Trade licence?"
  },
  "ST": {
    "group": "Payroll & people",
    "crumb": "Contract staffing",
    "title": "Contract staffing with compliance built in",
    "lead": "Fixed-term and project staff for your teams in India – onboarded, paid and compliant from day one, with one monthly invoice.",
    "stats": [
      {
        "value": "One invoice",
        "label": "For all contract staff"
      },
      {
        "value": "Compliant",
        "label": "PF, ESI & licences covered"
      },
      {
        "value": "Flexible",
        "label": "Scale up or down"
      }
    ],
    "overview": "We help you engage contract staff the right way: clear terms, correct wages, statutory benefits and the right licences. You direct the daily work; we take care of onboarding, payroll, compliance and exits.",
    "who": [
      "You need people for a fixed project or season",
      "You want to test a role before a permanent hire",
      "You use many small staffing vendors",
      "Your headcount approval is limited"
    ],
    "laws": [
      "OSH Code (contract labour)",
      "Code on Wages",
      "Social Security Code",
      "Industrial Relations Code (fixed-term)"
    ],
    "included": [
      {
        "title": "Role & model review",
        "text": "Choose between contract, fixed-term or other models."
      },
      {
        "title": "Onboarding",
        "text": "Documents, letters and statutory enrolment."
      },
      {
        "title": "Monthly payroll",
        "text": "Wages, payslips and deductions."
      },
      {
        "title": "Statutory compliance",
        "text": "PF, ESI, PT, LWF and licence coverage."
      },
      {
        "title": "Attendance & billing",
        "text": "Approved hours turned into one invoice."
      },
      {
        "title": "Exit & replacement",
        "text": "Clean exits and full & final settlement."
      }
    ],
    "steps": [
      {
        "when": "Day 1–3",
        "title": "Requirement",
        "text": "Roles, locations, duration and budget."
      },
      {
        "when": "Week 1",
        "title": "Commercials",
        "text": "Agree terms and service levels."
      },
      {
        "when": "Week 1–2",
        "title": "Onboarding",
        "text": "Letters, documents and enrolment."
      },
      {
        "when": "Ongoing",
        "title": "Monthly cycle",
        "text": "Attendance, payroll and invoice."
      },
      {
        "when": "Quarterly",
        "title": "Review",
        "text": "Convert, extend or close roles."
      }
    ],
    "docs": [
      "Role descriptions and locations",
      "Expected headcount and duration",
      "Salary budget",
      "Site rules and shift timings",
      "Approver names for attendance"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Signed letters and employee files",
      "Monthly payslips and payroll register",
      "Compliance proof with every invoice",
      "Headcount and cost report",
      "Exit and settlement records"
    ],
    "packages": [
      {
        "name": "Starter",
        "forWho": "Small teams",
        "popular": false,
        "items": [
          "Onboarding & letters",
          "Monthly payroll",
          "Compliance proof"
        ]
      },
      {
        "name": "Growth",
        "forWho": "Multiple roles or sites",
        "popular": true,
        "items": [
          "Everything in Starter",
          "Attendance setup",
          "Monthly cost report",
          "Dedicated contact"
        ]
      },
      {
        "name": "Vendor consolidation",
        "forWho": "Many vendors today",
        "popular": false,
        "items": [
          "Vendor review",
          "Transition plan",
          "Single invoice",
          "Quarterly review"
        ]
      }
    ],
    "faqs": [
      {
        "q": "How is this different from Employer of Record?",
        "a": "EOR is for companies without an Indian entity hiring regular employees. Contract staffing is for project or fixed-duration roles, usually alongside your own entity."
      },
      {
        "q": "Can contract staff do core work?",
        "a": "There are limits under contract labour rules. We review each role before you engage staff."
      },
      {
        "q": "Can we make someone permanent later?",
        "a": "Yes. We help with the transfer, continuity and paperwork."
      },
      {
        "q": "Do you also find the candidates?",
        "a": "Tell us the roles on the scoping call and we confirm what we can support."
      }
    ],
    "related": [
      "EO",
      "CC",
      "PY"
    ],
    "help": "Need help with Contract staffing?"
  },
  "OE": {
    "group": "Payroll & people",
    "crumb": "Employee onboarding & exit",
    "title": "Smooth joinings, clean exits, complete records",
    "lead": "Appointment letters, statutory enrolment, employee files, resignations and full & final settlements – handled on time, every time.",
    "stats": [
      {
        "value": "Day 1",
        "label": "Joining kit ready"
      },
      {
        "value": "F&F",
        "label": "Calculated and documented"
      },
      {
        "value": "Digital",
        "label": "Employee files"
      }
    ],
    "overview": "We run the paperwork around every joiner and leaver. New employees get the right letter and statutory enrolment. Leavers get a correct, documented settlement. HR sees the status of each case in the portal.",
    "who": [
      "Joining papers are often incomplete",
      "Full & final settlements get delayed",
      "PF and ESI enrolment is missed for new joiners",
      "You hire across several cities"
    ],
    "laws": [
      "Code on Wages",
      "Social Security Code",
      "Industrial Relations Code",
      "State Shops & Establishments Acts"
    ],
    "included": [
      {
        "title": "Offer & appointment letters",
        "text": "Templates aligned to the Codes."
      },
      {
        "title": "Document collection",
        "text": "KYC, declarations and nominations."
      },
      {
        "title": "PF & ESI enrolment",
        "text": "UAN and IP number generated or linked."
      },
      {
        "title": "Employee files",
        "text": "Complete digital file for each person."
      },
      {
        "title": "Exit processing",
        "text": "Resignation, notice period and clearances."
      },
      {
        "title": "Full & final",
        "text": "Dues, leave encashment, gratuity and letters."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Setup",
        "text": "Agree templates and approvals."
      },
      {
        "when": "Before day 1",
        "title": "Joining",
        "text": "Collect documents and issue letters."
      },
      {
        "when": "Joining month",
        "title": "Enrolment",
        "text": "PF, ESI and nominations completed."
      },
      {
        "when": "On resignation",
        "title": "Exit",
        "text": "Clearances and settlement working."
      },
      {
        "when": "After payment",
        "title": "Closure",
        "text": "Letters issued and the file archived."
      }
    ],
    "docs": [
      "Letter templates and salary structure",
      "New joiner list with dates",
      "HR and leave policy",
      "Exit list with last working days",
      "Approver names"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Signed letters and forms",
      "PF and ESI enrolment proof",
      "Complete digital employee file",
      "Full & final statement",
      "Relieving and experience letters"
    ],
    "packages": [
      {
        "name": "Joinings",
        "forWho": "New hires only",
        "popular": false,
        "items": [
          "Letters",
          "Document collection",
          "PF & ESI enrolment"
        ]
      },
      {
        "name": "Joinings & exits",
        "forWho": "Full employee cycle",
        "popular": true,
        "items": [
          "Everything in Joinings",
          "Exit processing",
          "Full & final settlement",
          "Portal tracking"
        ]
      },
      {
        "name": "File clean-up",
        "forWho": "One-time project",
        "popular": false,
        "items": [
          "Review current files",
          "Collect missing papers",
          "Digital archive"
        ]
      }
    ],
    "faqs": [
      {
        "q": "How fast must a full & final be paid?",
        "a": "The Code on Wages sets short timelines for final wages. We plan each exit so payment is not delayed."
      },
      {
        "q": "Do you run background checks?",
        "a": "We can coordinate with your verification vendor and store the reports in the employee file."
      },
      {
        "q": "Can you use our letter format?",
        "a": "Yes. We review it against the Codes and suggest changes."
      },
      {
        "q": "Do employees deal with you directly?",
        "a": "Only if you prefer. We can work through your HR team or contact joiners ourselves."
      }
    ],
    "related": [
      "PY",
      "HR",
      "PF"
    ],
    "help": "Need help with Employee onboarding & exit?"
  },
  "AL": {
    "group": "Payroll & people",
    "crumb": "Attendance & leave management",
    "title": "Attendance and leave data your payroll can trust",
    "lead": "Shift, overtime and leave rules set up correctly, checked every month and handed to payroll without last-minute corrections.",
    "stats": [
      {
        "value": "Rules first",
        "label": "Hours, overtime, leave"
      },
      {
        "value": "Monthly",
        "label": "Clean data for payroll"
      },
      {
        "value": "Any system",
        "label": "Biometric, app or sheet"
      }
    ],
    "overview": "We turn your working-hour, overtime and leave rules into a setup that follows the law and your policy. Each month we check exceptions with your managers and give payroll a clean, approved file.",
    "who": [
      "Payroll is delayed by attendance corrections",
      "You run shifts or overtime",
      "Leave rules differ by state or branch",
      "You are moving from sheets to a system"
    ],
    "laws": [
      "OSH Code (hours & leave)",
      "Code on Wages (overtime)",
      "State Shops & Establishments Acts",
      "Company leave policy"
    ],
    "included": [
      {
        "title": "Rule mapping",
        "text": "Hours, weekly offs, overtime and leave by state."
      },
      {
        "title": "System setup",
        "text": "Configure your current tool or a new one."
      },
      {
        "title": "Leave balances",
        "text": "Opening balances checked and loaded."
      },
      {
        "title": "Monthly checks",
        "text": "Missing punches and exceptions resolved."
      },
      {
        "title": "Payroll file",
        "text": "Approved attendance handed over on time."
      },
      {
        "title": "Reports",
        "text": "Overtime, absence and leave trends."
      }
    ],
    "steps": [
      {
        "when": "Week 1",
        "title": "Review",
        "text": "Current rules, system and problems."
      },
      {
        "when": "Week 1–2",
        "title": "Design",
        "text": "Agree rules for each location."
      },
      {
        "when": "Week 2–4",
        "title": "Setup",
        "text": "Configure, load balances and test."
      },
      {
        "when": "Month 1",
        "title": "Parallel month",
        "text": "Compare with the old process."
      },
      {
        "when": "Ongoing",
        "title": "Monthly run",
        "text": "Checks, approvals and payroll file."
      }
    ],
    "docs": [
      "Leave and attendance policy",
      "Shift rosters and holiday list",
      "Employee list with locations",
      "Current leave balances",
      "Access to the attendance system"
    ],
    "note": "Upload securely through the client portal – no email attachments needed.",
    "deliverables": [
      "Rule sheet by location",
      "Configured attendance setup",
      "Monthly approved attendance file",
      "Leave balance statement",
      "Overtime and absence report"
    ],
    "packages": [
      {
        "name": "Setup only",
        "forWho": "One-time project",
        "popular": false,
        "items": [
          "Rule mapping",
          "System setup",
          "Opening balances"
        ]
      },
      {
        "name": "Monthly management",
        "forWho": "Ongoing",
        "popular": true,
        "items": [
          "Everything in Setup only",
          "Monthly checks",
          "Payroll file",
          "Reports"
        ]
      },
      {
        "name": "With payroll",
        "forWho": "Combined service",
        "popular": false,
        "items": [
          "Attendance management",
          "Payroll outsourcing",
          "Compliance filings",
          "One contact"
        ]
      }
    ],
    "faqs": [
      {
        "q": "Do you provide the attendance software?",
        "a": "We work with your current system. If you need one, we can suggest options including ZefoHR."
      },
      {
        "q": "Can you handle night shifts and overtime?",
        "a": "Yes. Rules are mapped by state and role before setup."
      },
      {
        "q": "Who approves corrections?",
        "a": "Your managers. We follow up and record every approval."
      },
      {
        "q": "Can employees see their leave balance?",
        "a": "Yes, if your system has an employee app or portal."
      }
    ],
    "related": [
      "PY",
      "CM",
      "OE"
    ],
    "help": "Need help with Attendance & leave management?"
  }
};
