import connectMongoose from "../lib/mongoose.js";
import CompanyDocument from "../models/CompanyDocument.js";
import PolicyChunk from "../models/PolicyChunk.js";
import { chunkText, generateBatchEmbeddings } from "../lib/embeddings.js";
import fs from "fs";
import path from "path";

const HR_POLICY_FULL_TEXT = `# HUMAN RESOURCES POLICY MANUAL
**UrbanGaon Group**
*a perfect balance*

Applicable to Permanent / Regular Employees of UrbanGaon Group and its sister & subsidiary companies.

## Table of Contents
01. Introduction
02. Work Policy (Monday to Saturday)
03. Leave and Holiday Policy
04. Leave Entitlement
05. Holidays
06. Leave Approval Process
07. Compensatory Offs
08. Election Day Voting Leave
09. Sandwich Leave Policy
10. Unauthorized Leave Penalty (In case of Sick Leave)
11. Female Staff Working Hours
12. Office Uniform Policy
13. Office Uniform
14. Replacement Rules
15. Accessories
16. Hygiene & Grooming
17. Staff Welfare Policy
18. Staff Birthday Celebration
19. Staff Work Anniversary Recognition
20. Late Working Benefits
21. Reimbursement Policy – Local Travel (Within City)
22. Out-of-City Travel
23. Monthly Reimbursement
24. Travel Benefits
25. Annual Office Tour
26. Quarterly Local Outings
27. Insurance & ESI Policy
28. Resignation & Relieving Process
29. Overtime Policy for Contract Staff (Drivers & Others)
30. Overtime Calculation
31. Festival Celebration
32. Employee Feedback
33. Non-Compliance Penalty Policy
34. Policy Compliance & Amendments

---

### 01. Introduction
This HR Policy sets out the guidelines and procedures applicable to employees of UrbanGaon Group, its sister companies and subsidiary companies. It covers leave, advances, staff welfare, travel benefits, and other employment-related policies to ensure a structured and fair work environment. This policy applies exclusively to Permanent / Regular employees and does not extend to staff currently on probation. Probationary team members are expected to maintain standard work schedules without compensatory time off, as this period focuses on onboarding and performance evaluation.

---

### 02. Work Policy (Monday to Saturday)
At UrbanGaon, the standard work schedule is from Monday to Saturday, with working hours from 09:30 AM to 06:30 PM. We recognize that Saturdays are critical for customer operations, and all teams are expected to ensure adequate coverage during business hours. Employees may be required to work occasional extended hours or adjusted shifts to meet customer needs, with advance notice provided whenever possible. To support work-life balance, compensatory time off or flexible scheduling options may be offered for weekend or late-hour assignments, subject to manager approval. All employees are expected to prioritize responsiveness and service quality during customer-facing hours while adhering to scheduled shifts unless alternative arrangements are pre-approved.

---

### 03. Leave and Holiday Policy

#### 1. Punch-In Time
a. All employees must punch in by 9:30 AM.
b. All attendance shall be recorded only in the biometric/Beehive app attendance system.
c. Employees shall record attendance twice a day:
   - At the time of coming to office;
   - At the time of leaving office, irrespective of time.
d. Late Arrival & Salary Deduction: If an employee arrives after 9:40 AM for 3 or more days in a month, they will be liable for a half-day salary deduction for every 3 days of late arrival.
e. Half-Day Leave: This shall be applicable for up to 4.5 hours of absence from the scheduled working hours.
   - First Half: 9:30 AM to 2:00 PM
   - Second Half: 2:00 PM to 6:30 PM

#### Lunch Break
f. Employees are entitled to a 30 minutes' lunch break between 1:00 PM and 1:30 PM, along with two 15-minute tea/coffee breaks to be taken within the standard office hours of 9:30 AM to 6:30 PM. All team members must ensure that their break does not disrupt work continuity, and attendance will be monitored accordingly. Sales and client-facing staff may adjust their lunch timings with prior approval from their manager to accommodate meetings or site visits. However, the total working hours must remain compliant with company policy. Excessive delays or extended breaks without authorization may be subject to review.

#### Quarterly Punctuality Reward
g. Employees with zero late arrivals & timely departures (9:30 AM – 6:30 PM) for 3 consecutive months will get a ₹1,000 Amazon voucher as reward.

#### Missed Punch-Out
h. If an employee punches in but fails to punch out and the employee provides a valid reason (e.g., system error, emergency), the record is corrected after approval from the Department Head or HR. In cases of wilful absence, a half-day salary deduction will apply.

---

### 04. Leave Entitlement
You shall be entitled to a total of 30 (Thirty) leaves in a Financial Year. The bifurcation of leaves shall be as under:
1. **Casual Leave (CL) – 6 Days**: Will be lapsed by the end of financial year. Shall be credited w.e.f. the date of joining.
2. **Sick Leave (SL) – 6 Days**: Will be lapsed by the end of financial year. Shall be credited w.e.f. the date of joining.
3. **Earned Leave (EL) – 18 Days**: Shall be credited on a pro-rata basis upon successful completion of the probation period. A maximum of 9 EL will be encashed by the end of the Financial year based on the formula:
   \`Encashment = (Monthly Gross Pay ÷ 26) × Number of Earned Leave Balance\`.
   The remaining EL balance will be lapsed.
4. **Maternity Leave**: Eligible women employees shall be entitled to maternity leave as per the Maternity Benefit Act, 1961, as amended from time to time. Eligible employees may avail up to 26 weeks of maternity leave, subject to applicable statutory conditions.
5. **Paternity Leave**: Male employees may avail paternity leave on the birth of their child, subject to prior approval and submission of relevant supporting documents subject to management approval.

---

### 05. Holidays
In addition to leaves, the Company shall notify a list of declared holidays in the beginning of each financial year.

---

### 06. Leave Approval Process
a. All planned leave requests must be submitted 7 days in advance and approved by the management via HRMS Portal or email.
b. In case of Emergency: Verbal approval via phone call / WhatsApp is acceptable, but written confirmation must follow.
c. Emergency definition: Leave in the case of Emergency is granted for urgent, unforeseen situations that require immediate attention, including:
   - Employee health issues (e.g., hospitalization, contagious illness, or medical procedures)
   - Serious illness of an immediate family member (spouse, children, parents, or dependents)
d. For medical/sick leaves, a doctor's prescription / medical certificate must be submitted, otherwise absent will be marked.

---

### 07. Compensatory Offs
e. Sunday Work: Full-day work on Sunday = 1 compensatory day off (to be availed within the same month on any weekday by taking prior approval from the reporting manager in advance).

---

### 08. Election Day Voting Leave
f. Paid time off for employees to vote on election days:
   - All eligible voters (with valid voter ID) may take up to 2 hours of paid leave to cast their ballots, provided they notify their manager at least 48 hours in advance.
   - Remote/field employees coordinate flexible voting times with supervisors.
   - After voting, employees must submit a brief self-declaration form to HR confirming participation. Fraudulent claims result in disciplinary action.

---

### 09. Sandwich Leave Policy
g. Taking leave before/after weekends or any holiday (Sandwich Leave) is strictly NOT permitted.
   - For example: If an employee takes leave on Saturday and Monday, with Sunday being a weekly off, all 3 days will be treated as leave (Saturday + Sunday + Monday).
h. Exception: Management may approve under valid exceptional circumstances.

---

### 10. Unauthorized Leave Penalty (In case of Sick Leave)
i. If an employee fails to submit required supporting documents for availing sick leave or submits false, forged, or misleading documents, it shall be considered a violation of Company Leave Policy. In such cases, the leave may be treated as unauthorized absence, and the employee may be subject to **double deduction of leave/absence**, along with appropriate disciplinary action.

---

### 11. Female Staff Working Hours & Safety
j. Female employees shall NOT work beyond 8:00 PM under any circumstances (including emergencies).
k. Mandatory Cab Reimbursement: Female employees working after 7:00 PM shall receive mandatory cab reimbursement (strictly No Bike Travel) via company-approved providers (Ola Corporate / Uber for Business).

---

### 12. Office Uniform Policy
#### 1. Initial Uniform Allocation
At the time of joining, all employees receive:
a. 2 pairs of full uniforms (summer & winter sets).
b. 2 company T-shirts (for Casual Saturdays/events).

---

### 13. Office Uniform Guidelines
| Category | Summer Uniform (March–September) | Winter Uniform (October–February) |
| :--- | :--- | :--- |
| **Male (Office Staff)** | **Mon–Fri**: Formal collared full-sleeve shirts (tucked-in), trousers, formal black shoes.<br>**Saturdays**: Office T-shirts + jeans (no ripped/torn clothing).<br>**Prohibited**: Sleeveless shirts, flip-flops, shorts, round neck T-shirts. | **Mon–Fri**: Blazer, formal collared full-sleeve shirts (tucked-in), trousers, formal shoes; 1 Black sweater (self-purchased, V-neck/crew).<br>**Casual Saturdays**: Office T-shirts + jeans (no ripped/torn clothing).<br>**Prohibited**: Sleeveless shirts, flip-flops, shorts, round neck T-shirts. |
| **Female (Office Staff)** | **Mon–Fri**: Formal Kurtas/blouses/shirts with trousers/skirts (Knee length), sarees, formal shoes.<br>**Saturdays**: Office T-shirts + jeans (no ripped/torn clothing).<br>**Prohibited**: Spaghetti straps, beachwear, excessively tight clothing. | **Mon–Fri**: Blazer, formal Kurtas/blouses with trousers/skirts (Knee length), sarees, formal shoes; 1 Black sweater (self-purchased, V-neck/crew).<br>**Saturdays**: Office T-shirts + jeans (no ripped/torn clothing).<br>**Prohibited**: Spaghetti straps, beachwear, excessively tight clothing. |
| **Office Boys** | Company-issued Uniform, Black trousers, Black shoes. | Company-issued Uniform, Black sweater (optional), Black shoes. |
| **Drivers** | Company-issued Uniform, Black shoes. | Company-issued Uniform, Black sweater (optional), Black shoes. |

---

### 14. Replacement Rules
| Employee Category | Uniform Replacement Policy | T-Shirt Policy |
| :--- | :--- | :--- |
| **Salary ≥ ₹20,000** | Self-purchase after initial issue | Old-for-new exchange (no limits) |
| **Salary < ₹20,000** | Free replacement every 2 years | Old-for-new exchange (no limits) |

---

### 15. Accessories & Identification
a. ID cards must be worn visibly at all times in office premises.
b. Minimal jewellery for safety.

---

### 16. Hygiene & Grooming
c. Hair: Neatly trimmed (Male), neatly tied (Female).
d. Personal Hygiene: Clean clothes, minimal perfume/after-shave.

---

### 17. Staff Welfare Policy
#### 1. Company Foundation Day Celebration
a. Celebrated every year on **June 29** with award distributions, recognition ceremonies, and team bonding. Outstanding employees are honoured with Yearly Performance Awards. Staff enjoy a half-day work schedule followed by a themed dinner and guest speaker.
b. Budget finalised by management-nominated committee.

---

### 18. Staff Birthday Celebration
c. Small celebration during office hours with a **budget cap of ₹800/-** per employee. Includes a cake with employee's name, a signed greeting card from the Director, and desk decoration with balloons by the Talent team.

---

### 19. Staff Work Anniversary Recognition
d. Structured work anniversary recognition based on joining date on official ID card.
e. Talent team presents personalized anniversary card signed by Director and Department Head.
f. Creative card designs by Marketing team reflecting years of service.
g. Commemorative social media posts shared by 11:00 AM on official channels with hashtag \`#Anniversary\`.
h. Talent team conducts annual audit in January to verify employment dates.
i. Special milestone gifts awarded for 5, 10, or 15 years of service.
j. Remote and leave staff accommodated upon return.

---

### 20. Late Working Benefits & Refreshments
l. Benefits for employees working beyond standard hours:
   - **Snack (upto ₹100/-)**: for employees working before 8:00 AM or beyond 8:00 PM.
   - **Dinner (upto ₹200/-)**: for employees working beyond 9:00 PM.
m. Refreshments ordered by Admin Department. If absent, employees may self-order and submit monthly reimbursement claim.

---

### 21. Reimbursement Policy – Local Travel (Within City)
Employees inform Talent Team via email in advance for management approval:
- **Car Reimbursement**: ₹7 per km.
- **Bike Reimbursement**: ₹3.85 per km.

---

### 22. Out-of-City Travel
Reimbursement for hotel, tickets, and food as per company guidelines.

---

### 23. Monthly Reimbursement Submission & Payout Timeline
a. Submission Window: Between 1st and 5th of each month for expenses incurred during the previous month.
b. Processing & Payout: Processed and disbursed by **cheque only** (no cash) between 1st and 15th of the same month.
c. Requirements: Original receipts, completed reimbursement form, and HR approval.

---

### 24. Travel Benefits – Annual Family Travel
a. Permanent employees are eligible for **one round-trip 3rd AC train ticket annually (up & down)** covering employee, spouse, and two dependent children.
   - Booked via IRCTC or company-approved travel agents. Strictly no class upgrades.
   - Submit original tickets with payment proof/boarding confirmation within 15 days of travel.
   - Non-rail routes: prior HR approval required for non-AC bus fare reimbursement.
   - Requires prior management approval in advance via email.

---

### 25. Annual Office Tour
b. Organised once company reaches strength of at least 50 employees. Yearly getaway spanning 2 nights and 3 days within India.
   - Immediate family (spouse and children) encouraged; parents welcome at employee's expense (or included for single employees).
   - Budget per employee determined by HR team.

---

### 26. Quarterly Local Outings
c. Organized local outdoor lunch/dinner with a **budget of ₹1,000 per person** arranged quarterly for relaxation and team bonding.
d. Half-day working schedule must be approved by HOD and coordinated in advance with HR.

---

### 27. Insurance & ESI Policy
a. **Coverage**: Only for employee, spouse, and children.
b. **Exclusions**: Parents and siblings are not covered.
c. **Health Insurance Cover**: Maximum ₹2 Lakh per employee.
d. **Accidental Cover**: Maximum ₹10 Lakh per employee.
e. Mandatory medical checkup & company-sponsored blood test within 1 week of joining.
f. ESI Exclusion: Employees covered under Employees' State Insurance (ESI) scheme are not eligible for additional company health/accident insurance as they receive statutory benefits under ESI Act.

---

### 28. Resignation & Relieving Process
a. Notice Period: 30 days or as per employment terms.
b. Relieving Letter issued upon successful exit.
c. **Full & Final Settlement (F&F)**: Processed in accordance with Code on Wages, 2019. As per Section 17(2), wages payable upon resignation, dismissal, removal or retrenchment must be paid within **two working days** of separation.

---

### 29. Overtime Policy for Contract Staff (Drivers & Others)
a. Eligibility: Confirmed contractual staff only (excludes temporary/seasonal workers).
b. Overtime Rate Calculation: Overtime is calculated at 2 times (double) the normal rate of wages based on 26 working days × 8 hours:
   - **Normal Hourly Rate** = Applicable Monthly Wages ÷ 26 ÷ 8
   - **OT Hourly Rate** = Normal Hourly Rate × 2
   *Example*: If monthly wages = ₹30,000:
   - Normal hourly rate = ₹30,000 ÷ 26 ÷ 8 = ₹144.23/hour
   - OT rate = ₹144.23 × 2 = ₹288.46/hour
c. Minimum OT: 1+ hours beyond duty hours (subject to management approval).

---

### 30. Festival Celebration
a. Festive decorations organized for Republic Day (26 Jan), Holi (Mar), Foundation Day (29 June), Independence Day (15 Aug), and Diwali (Nov).
b. All permanent employees (including those on probation) receive a **Diwali gift hamper**.

---

### 31. Employee Feedback & Suggestion System
- Quarterly Townhall Meetings for open leadership dialogue.
- Official written suggestions via email to: \`talent@urbangaon.com\`.
- Physical Suggestion Box in office reviewed in monthly HR meetings.

---

### 32. Non-Compliance Penalty Policy
| Sr. No. | Violation Level | Action Taken | Documentation |
| :--- | :--- | :--- | :--- |
| 1. | Minor (1st Offense) | Verbal warning + Policy re-training | Email to employee |
| 2. | Moderate (2nd Offense) | Written warning | HR file entry |
| 3. | Major (3rd Offense) | Final warning + 1-day suspension | Disciplinary meeting |
| 4. | Repeat/Serious Violation | Termination (as per contract) | Legal review |

- **48-Hour Appeal Process**: Employees may contest penalties with evidence within 48 hours.
- **Correction Period**: 7-day grace period to resolve issues (uniform, attendance, dress code).
- **Annual Policy Review**: Every year on April 1st.

---

### 33. Policy Compliance & Amendments
- Effective Date: 01st April, 2026.
- Last Reviewed: 30 September, 2026.
- Next Scheduled Review: 01 April, 2027.
- Talent Department & Authorized Signatory: UrbanGaon Properties (P) LTD.
`;

async function main() {
  console.log("Connecting to MongoDB...");
  await connectMongoose();

  // 1. Find or create the HR Policy document
  let doc = await CompanyDocument.findOne({
    $or: [
      { title: "HR Policy final" },
      { driveFileName: "HR Manual 4.0 -Final Signed Copy.pdf" },
    ],
  });

  if (!doc) {
    console.log("Creating new HR Policy final document...");
    doc = new CompanyDocument({
      title: "HR Policy final",
      category: "HR Policy",
      description: "UrbanGaon Human Resources Policy Manual (Attendance, Leaves, Uniform, Travel, Insurance, Welfare, Resignation, Overtime)",
      driveFileName: "HR Manual 4.0 -Final Signed Copy.pdf",
      uploadedBy: "admin@urbangaon.com",
      isActive: true,
    });
  }

  doc.extractedText = HR_POLICY_FULL_TEXT;
  doc.title = "HR Policy final";
  doc.category = "HR Policy";
  doc.description = "UrbanGaon Human Resources Policy Manual — Covers Attendance, Leave (CL, SL, EL), Sandwich Leave, Uniform & Dress Code, Female Working Hours & Cab, Local Travel (Car ₹7/km, Bike ₹3.85/km), Annual Family Travel (3rd AC), Health Insurance (₹2L) & Accidental (₹10L), Late Working Food, Notice Period (30 days), and Disciplinary Penalties.";
  doc.isActive = true;
  await doc.save();

  console.log(`Document saved with ID: ${doc._id}. Text length: ${doc.extractedText.length}`);

  // 2. Generate chunks and vector embeddings
  console.log("Chunking document...");
  const chunks = chunkText(HR_POLICY_FULL_TEXT, 700, 120);
  console.log(`Generated ${chunks.length} chunks. Generating embeddings...`);

  const embeddedChunks = await generateBatchEmbeddings(chunks);

  // 3. Remove old chunks for this document
  await PolicyChunk.deleteMany({
    $or: [{ documentId: doc._id }, { documentTitle: "HR Policy final" }],
  });

  // 4. Insert new chunks
  const chunkDocs = embeddedChunks.map((c) => ({
    documentId: doc._id,
    driveFileId: doc.driveFileId || "hr_policy_manual",
    documentTitle: doc.title,
    category: doc.category,
    chunkIndex: c.chunkIndex,
    content: c.content,
    embedding: c.embedding,
    tokenCount: c.tokenCount,
  }));

  await PolicyChunk.insertMany(chunkDocs);

  doc.isVectorIndexed = true;
  doc.chunkCount = chunkDocs.length;
  await doc.save();

  console.log(`Successfully indexed ${chunkDocs.length} chunks for "${doc.title}"!`);

  // 5. Update local documents/policies-cache.json
  const cachePath = path.join(process.cwd(), "documents", "policies-cache.json");
  let cacheItems = [];
  if (fs.existsSync(cachePath)) {
    try {
      cacheItems = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
    } catch {
      cacheItems = [];
    }
  }

  // Update or append HR Policy
  const existingIdx = cacheItems.findIndex(
    (item) => item.filename === "HR Manual 4.0 -Final Signed Copy.pdf" || item.filename === "HR Policy final"
  );

  const cacheEntry = {
    filename: "HR Manual 4.0 -Final Signed Copy.pdf",
    title: "HR Policy final",
    category: "HR Policy",
    text: HR_POLICY_FULL_TEXT,
  };

  if (existingIdx >= 0) {
    cacheItems[existingIdx] = cacheEntry;
  } else {
    cacheItems.push(cacheEntry);
  }

  fs.writeFileSync(cachePath, JSON.stringify(cacheItems, null, 2), "utf-8");
  console.log("Updated documents/policies-cache.json with full HR Policy Manual!");

  console.log("REINDEX COMPLETE!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Reindex error:", err);
  process.exit(1);
});
