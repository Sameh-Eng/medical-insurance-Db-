# AI Agent Guide: Medical Insurance Claim Processing Website

## Project Summary

Build a full-stack web application frontend for a **Medical Insurance Claim Processing System** backed by a MySQL 8.0 database. The system manages patients, insurance policies, hospital admissions, bills, claims, reviews, reimbursements, and fraud detection across four user roles.

---

## Database Overview

**Engine:** MySQL 8.0 (InnoDB)  
**Total Tables:** 13  
**Normalization:** 3NF throughout — no redundant or computed columns stored; derived data exposed via views only.

### Tables & Key Columns

| Table | Primary Key | Notable Columns / Constraints |
|---|---|---|
| `Roles` | `role_id` | `role_name` UNIQUE |
| `Users` | `user_id` | `username` UNIQUE, `password_hash`, `email` UNIQUE, `role_id` FK |
| `Patients` | `patient_id` | `national_id` UNIQUE, `user_id` FK |
| `InsuranceCompanies` | `company_id` | `license_no` UNIQUE |
| `Policies` | `policy_id` | `policy_number` UNIQUE, `patient_id` FK, `company_id` FK, `coverage_amount > 0`, `premium_amount > 0`, `end_date > start_date`, status ENUM(`Active`,`Expired`,`Suspended`) |
| `Hospitals` | `hospital_id` | `license_no` UNIQUE, `type` ENUM |
| `Doctors` | `doctor_id` | `hospital_id` FK, `license_no` UNIQUE |
| `Admissions` | `admission_id` | `patient_id` FK, `hospital_id` FK, `doctor_id` FK, `admission_date`, `discharge_date`, `diagnosis`, `treatment` |
| `HospitalBills` | `bill_id` | `admission_id` FK UNIQUE, `total_amount >= 0`, `medication_cost`, `service_cost`, `payment_status` ENUM |
| `Claims` | `claim_id` | `claim_number` UNIQUE, `policy_id` FK, `bill_id` FK, `claim_amount > 0`, `status` ENUM(`Pending`,`Approved`,`Rejected`) |
| `ClaimReviews` | `review_id` | `claim_id` FK, `reviewer_id` FK, `decision` ENUM, `approved_amount`, `rejection_reason` |
| `Reimbursements` | `reimbursement_id` | `claim_id` FK UNIQUE, `amount_paid`, `payment_method` ENUM, `reference_number` |
| `FraudFlags` | `flag_id` | `claim_id` FK, `flagged_by` FK, `reason`, `severity` ENUM(`Low`,`Medium`,`High`), `resolved` TINYINT |

### Database Views (pre-built in DB)

| View | Purpose |
|---|---|
| `vw_active_claims` | All pending/active claims with full patient + hospital context |
| `vw_policy_utilization` | Each policy with total claimed vs. coverage amount + remaining |
| `vw_fraud_monitor` | All open fraud flags with claim and flagger details |

### Stored Procedures

| Procedure | Parameters | Behavior |
|---|---|---|
| `SubmitClaim` | `p_policy_id`, `p_bill_id`, `p_claim_amount`, `p_notes` → OUT `p_claim_number` | Validates claim doesn't exceed remaining coverage; inserts claim; signals error if exceeded |
| `ReviewClaim` | `p_claim_id`, `p_decision`, `p_approved_amount`, `p_reviewer_id`, `p_rejection_reason` | Wrapped in a transaction; inserts ClaimReview + updates Claim status; rolls back on error |
| *(optional)* `ProcessReimbursement` | `p_claim_id`, `p_amount`, `p_method` | Inserts reimbursement after approval check |

### Triggers (automatic — no UI needed)

| Trigger | Event | Behavior |
|---|---|---|
| `trg_flag_high_claims` | AFTER INSERT on Claims | If `claim_amount > 2.5 × AVG(claim_amount)`, auto-inserts a High-severity FraudFlag |
| `trg_check_policy_expiry` | BEFORE INSERT on Claims | Blocks insert if referenced Policy is not `Active`; signals SQLSTATE error |

### Indexes (already in DB — inform query design)

```sql
idx_claims_policy       ON Claims(policy_id)
idx_claims_status       ON Claims(status)
idx_claims_submission   ON Claims(submission_date)
idx_policies_patient    ON Policies(patient_id)
idx_bills_status        ON HospitalBills(payment_status)
idx_fraud_claim         ON FraudFlags(claim_id)
```

---

## User Roles & Access Control

| Role | DB User | What They Can Do |
|---|---|---|
| `admin` | `admin@localhost` | Full CRUD on all tables; manage users/roles |
| `insurance_officer` | `officer@localhost` | SELECT/INSERT/UPDATE on Claims, ClaimReviews, Reimbursements, FraudFlags |
| `hospital_staff` | `staff@localhost` | INSERT on Admissions & HospitalBills; SELECT own hospital records |
| `patient` | `patient@localhost` | SELECT own Policies, Claims, Reimbursements only |

---

## Website Pages & Features to Build

### 1. Authentication
- **Login page** — username + password → authenticate against `Users` table (compare SHA2 hash or bcrypt in production); set session/JWT with `role_id`, `user_id`.
- **Role-based redirect** after login to respective dashboard.
- No public registration (admin creates users).

---

### 2. Admin Dashboard (`/admin`)

**Stats cards:**
- Total active policies → `SELECT COUNT(*) FROM Policies WHERE status='Active'`
- Pending claims → `SELECT COUNT(*) FROM Claims WHERE status='Pending'`
- Open fraud flags → `SELECT COUNT(*) FROM FraudFlags WHERE resolved=0`
- Total reimbursed → `SELECT SUM(amount_paid) FROM Reimbursements`

**Sub-pages / tabs:**

#### User Management (`/admin/users`)
- List all users with role name (JOIN Users + Roles)
- Create user form: `username`, `email`, `password` (hash before insert), `role_id` dropdown
- Edit / deactivate user

#### Patients (`/admin/patients`)
- List patients with their linked user account
- View patient's policies and admissions

#### Insurance Companies (`/admin/companies`)
- Full CRUD on `InsuranceCompanies`

#### Hospitals & Doctors (`/admin/hospitals`)
- List hospitals with type filter
- Per hospital: list doctors

#### Reports
- Claims per insurer: use aggregate query (SUM/COUNT/AVG grouped by `company_name`)
- Policy utilization: query `vw_policy_utilization`
- Date-range claim report using `idx_claims_submission`

---

### 3. Patient Portal (`/patient`)

**My Policies tab:**
- List policies for logged-in patient from `vw_policy_utilization`
- Show: policy number, type, company, start/end date, coverage amount, total claimed, remaining coverage, status badge
- Color-code status: Active=green, Expired=red, Suspended=yellow

**My Claims tab:**
- List claims linked to patient's policies
- Columns: claim number, submission date, hospital, claim amount, status badge, reimbursement amount (if any)
- Filter by status

**My Admissions tab:**
- List admissions with hospital name, doctor name, diagnosis, dates
- Each admission → shows linked bill + claim status

**Submit a Claim button:**
- Form: select active policy (dropdown), select unpaid bill (from patient's admissions), enter claim amount, notes
- On submit: call `SubmitClaim` stored procedure
- Show success with generated claim number, or error (e.g., "Claim exceeds remaining coverage" or "Policy is not Active")

---

### 4. Insurance Officer Dashboard (`/officer`)

**Pending Claims Queue:**
- Source: `vw_active_claims` filtered to `status='Pending'`
- Columns: claim number, patient name, hospital, bill total, claim amount, submission date, days pending
- Sort by submission date ASC (oldest first)

**Claim Detail / Review page (`/officer/claims/:id`):**
- Show full claim context: patient info, policy details, hospital bill breakdown (total, medication, service costs), admission diagnosis
- Action panel:
  - Decision: Approve / Reject radio
  - Approved amount input (if approving)
  - Rejection reason textarea (if rejecting)
  - Submit → calls `ReviewClaim` stored procedure
- After approval → option to process reimbursement (payment method dropdown, reference number)

**Fraud Monitor tab:**
- Source: `vw_fraud_monitor`
- List all open fraud flags (severity badge: High=red, Medium=orange, Low=yellow)
- Manual flag form: claim ID, reason, severity
- Resolve button → UPDATE `FraudFlags SET resolved=1`

**Reimbursements tab:**
- List processed reimbursements with claim, patient, amount, method, date
- Filter by payment method (ENUM values)

---

### 5. Hospital Staff Portal (`/staff`)

**New Admission form:**
- Fields: patient (search by national_id), doctor (dropdown filtered by logged-in hospital), admission date, diagnosis, treatment, discharge date (optional)
- INSERT into `Admissions`

**Admissions List:**
- Only admissions for the staff's hospital
- Status: admitted / discharged
- Link to bill

**Create Bill form (per admission):**
- Fields: total amount, medication cost, service cost, bill date, payment status
- One bill per admission (enforced by UNIQUE FK)
- INSERT into `HospitalBills`

---

## API Design (Backend REST Endpoints)

All endpoints require JWT authentication. Role checked server-side before query execution. Use **parameterized prepared statements** on all queries — no string concatenation.

```
POST   /api/auth/login
GET    /api/patients/:id/policies          → with utilization from vw_policy_utilization
GET    /api/patients/:id/claims
GET    /api/patients/:id/admissions
POST   /api/claims/submit                  → calls SubmitClaim procedure
GET    /api/claims?status=Pending          → officer queue
GET    /api/claims/:id                     → full claim detail
POST   /api/claims/:id/review              → calls ReviewClaim procedure
POST   /api/claims/:id/reimburse
GET    /api/fraud-flags?resolved=0         → from vw_fraud_monitor
POST   /api/fraud-flags
PATCH  /api/fraud-flags/:id/resolve
POST   /api/admissions
POST   /api/bills
GET    /api/admin/stats
GET    /api/admin/users
POST   /api/admin/users
GET    /api/reports/claims-by-insurer
GET    /api/reports/policy-utilization
```

---

## UI/UX Design Guidance

### Aesthetic Direction
- **Medical / Clinical but modern** — clean whites, navy or deep teal primary color, crisp typography
- Use a professional sans-serif (e.g., DM Sans, Sora, or Plus Jakarta Sans)
- Status badges must be visually distinct: color-coded pills for claim status, fraud severity, policy status
- Data-dense tables with sticky headers and row hover states
- Sidebar navigation with role-specific menu items

### Key UI Components to Build
1. **Stat card** — icon + large number + label + optional trend
2. **Status badge** — color-coded pill (Pending/Approved/Rejected/Active/Expired/High/Low)
3. **Claims table** — sortable, filterable, paginated
4. **Claim detail panel** — split view: info left, action right
5. **Coverage progress bar** — `total_claimed / coverage_amount` shown visually per policy
6. **Fraud flag card** — severity indicator, reason, resolve button
7. **Procedure call feedback** — loading state + success/error toast for stored procedure calls

### Form Validation Rules (mirror DB constraints)
- `claim_amount` must be > 0
- `coverage_amount` and `premium_amount` must be > 0
- `end_date` must be after `start_date`
- Policy must be `Active` before submitting a claim (validate client-side too)
- One bill per admission only — hide "Create Bill" if bill already exists

---

## Security Requirements

1. **Password hashing** — bcrypt (cost 12) at application layer; never SHA2 in production
2. **Parameterized queries** — all DB access via prepared statements or ORM
3. **JWT** — include `user_id` and `role_id` in payload; validate on every request
4. **Role enforcement** — middleware checks role before executing any query; DB-level GRANT is a second layer
5. **Input validation** — enforce length limits, type checks, and ENUM whitelists on all inputs

---

## Tech Stack Recommendation

| Layer | Suggestion |
|---|---|
| Frontend | React + Tailwind CSS (or plain HTML/CSS/JS) |
| Backend | Node.js + Express (or Python FastAPI) |
| DB Driver | `mysql2` (Node) or `PyMySQL` / `SQLAlchemy` (Python) |
| Auth | JWT (`jsonwebtoken`) + bcrypt |
| ORM (optional) | Prisma or Sequelize (but raw queries fine given stored procedures) |

> **Note on stored procedures:** Use `CALL SubmitClaim(?, ?, ?, ?, @claim_number); SELECT @claim_number;` pattern with your DB driver. Sequelize/Prisma may require raw query fallback for procedure calls.

---

## Sample Queries the Backend Should Execute

### Active policies with utilization (patient portal)
```sql
SELECT * FROM vw_policy_utilization WHERE patient_id = ?;
```

### Officer's pending claims queue
```sql
SELECT * FROM vw_active_claims WHERE status = 'Pending' ORDER BY submission_date ASC;
```

### Submit a claim
```sql
CALL SubmitClaim(?, ?, ?, ?, @out_claim_number);
SELECT @out_claim_number AS claim_number;
```

### Review a claim
```sql
CALL ReviewClaim(?, ?, ?, ?, ?);
```

### Fraud flags dashboard
```sql
SELECT * FROM vw_fraud_monitor WHERE resolved = 0;
```

### Claims aggregate report
```sql
SELECT ic.company_name,
       COUNT(cl.claim_id) AS total_claims,
       SUM(cl.claim_amount) AS total_claimed,
       AVG(cl.claim_amount) AS avg_claim
FROM InsuranceCompanies ic
JOIN Policies pol ON ic.company_id = pol.company_id
JOIN Claims cl ON pol.policy_id = cl.policy_id
GROUP BY ic.company_name;
```

---

## Error Handling from DB

| MySQL Error / Signal | Cause | Show to User |
|---|---|---|
| SQLSTATE 45000: "Claim exceeds remaining coverage" | SubmitClaim procedure | "Your claim amount exceeds your remaining policy coverage." |
| SQLSTATE 45000: "Policy is not Active" | trg_check_policy_expiry trigger | "Cannot submit a claim — this policy is expired or suspended." |
| Duplicate entry on UNIQUE columns | Duplicate claim number, national_id, etc. | "This record already exists." |
| FK constraint violation | Referencing non-existent record | "Referenced record not found." |

---

## Extensibility Notes (future features mentioned in project)

- Mobile claim submission interface
- OCR-based hospital bill parsing (upload bill image → extract amounts)
- ML-driven fraud scoring (replace/augment the 2.5× avg trigger with a model score)
- Redis caching for `vw_active_claims` and `vw_fraud_monitor` (5-minute TTL)
- MySQL materialized views for heavy report queries
