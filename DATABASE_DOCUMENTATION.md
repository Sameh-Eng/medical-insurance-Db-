# Medical Insurance Claim Processing System — Database Documentation

## 1. Project Overview

This system is a **full-stack medical insurance claim processing platform** that connects four types of users — **Admins**, **Patients**, **Insurance Officers**, and **Hospital Staff** — through a centralized MySQL relational database. The system handles the complete lifecycle of a medical insurance claim: from patient registration and policy assignment, through hospital admission and billing, to claim submission, fraud detection, review, and reimbursement.

---

## 2. Entity-Relationship Model

```mermaid
erDiagram
    Roles ||--o{ Users : "has"
    Users ||--o| Patients : "is a"
    Users ||--o| StaffDetails : "is a"
    Patients ||--o{ Policies : "owns"
    Patients ||--o{ Admissions : "admitted to"
    InsuranceCompanies ||--o{ Policies : "provides"
    Hospitals ||--o{ Admissions : "hosts"
    Hospitals ||--o{ Doctors : "employs"
    Doctors ||--o{ Admissions : "treats"
    Admissions ||--|| HospitalBills : "generates"
    Policies ||--o{ Claims : "covered by"
    HospitalBills ||--o{ Claims : "justified by"
    Claims ||--o{ ClaimReviews : "reviewed in"
    Claims ||--o| Reimbursements : "paid via"
    Claims ||--o{ FraudFlags : "flagged in"
    Users ||--o{ ClaimReviews : "reviews"
    Users ||--o{ FraudFlags : "flags"
```

---

## 3. Database Tables

### 3.1 Core User Management

#### `Roles`
Stores the four system roles. Seeded on database creation.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `role_id` | INT | PK, AUTO_INCREMENT | Unique role identifier |
| `role_name` | VARCHAR(50) | UNIQUE, NOT NULL | `admin`, `insurance_officer`, `hospital_staff`, `patient` |

#### `Users`
Central authentication table. All system actors are stored here.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `user_id` | INT | PK, AUTO_INCREMENT | Unique user identifier |
| `username` | VARCHAR(50) | UNIQUE, NOT NULL | Login username |
| `password_hash` | VARCHAR(255) | NOT NULL | bcrypt-hashed password (12 rounds) |
| `email` | VARCHAR(100) | UNIQUE, NOT NULL | User email address |
| `role_id` | INT | FK → Roles(role_id) | Determines access level |

#### `Patients`
Extension table for users with `role_id = 4` (patient). Links a user to their medical identity.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `patient_id` | INT | PK, AUTO_INCREMENT | Unique patient identifier |
| `national_id` | VARCHAR(50) | UNIQUE, NOT NULL | Egyptian National ID (14 digits) |
| `user_id` | INT | FK → Users(user_id) | Links to authentication record |

#### `StaffDetails`
Extension table for hospital staff. Links a user to their assigned hospital.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `user_id` | INT | PK, FK → Users(user_id) | Staff user reference |
| `hospital_id` | INT | FK → Hospitals(hospital_id) | Assigned hospital |

> **Design Decision**: We use a **role-based inheritance model** where `Users` is the parent table and `Patients`/`StaffDetails` are child extension tables. This avoids NULLable columns and keeps the schema normalized.

---

### 3.2 Insurance Domain

#### `InsuranceCompanies`
Registered insurance providers.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `company_id` | INT | PK, AUTO_INCREMENT | Unique company identifier |
| `company_name` | VARCHAR(100) | NOT NULL | Display name |
| `license_no` | VARCHAR(50) | UNIQUE, NOT NULL | Government-issued license |

#### `Policies`
Insurance policies linking patients to coverage from a specific company.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `policy_id` | INT | PK, AUTO_INCREMENT | Unique policy identifier |
| `policy_number` | VARCHAR(50) | UNIQUE, NOT NULL | Human-readable policy code (e.g. `POL-100`) |
| `patient_id` | INT | FK → Patients(patient_id) | Policy holder |
| `company_id` | INT | FK → InsuranceCompanies(company_id) | Issuing company |
| `coverage_amount` | DECIMAL(10,2) | CHECK > 0 | Maximum coverage limit |
| `premium_amount` | DECIMAL(10,2) | CHECK > 0 | Monthly premium |
| `start_date` | DATE | NOT NULL | Policy activation date |
| `end_date` | DATE | NOT NULL | Policy expiry date |
| `status` | ENUM | `'Active'`, `'Expired'`, `'Suspended'` | Current state |

**Constraints**:
- `CHECK (coverage_amount > 0)` — prevents zero-value policies.
- `CHECK (end_date > start_date)` — ensures valid date ranges.

---

### 3.3 Hospital & Medical Domain

#### `Hospitals`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `hospital_id` | INT | PK, AUTO_INCREMENT | Unique hospital identifier |
| `name` | VARCHAR(100) | NOT NULL | Hospital name |
| `license_no` | VARCHAR(50) | UNIQUE, NOT NULL | Government license |
| `type` | ENUM | `'Public'`, `'Private'`, `'Clinic'` | Facility classification |

#### `Doctors`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `doctor_id` | INT | PK, AUTO_INCREMENT | Unique doctor identifier |
| `name` | VARCHAR(100) | NOT NULL | Full name |
| `license_no` | VARCHAR(50) | UNIQUE, NOT NULL | Medical license |
| `hospital_id` | INT | FK → Hospitals(hospital_id) | Affiliated hospital |

#### `Admissions`
Records each hospital visit/stay by a patient.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `admission_id` | INT | PK, AUTO_INCREMENT | Unique admission identifier |
| `patient_id` | INT | FK → Patients(patient_id) | Admitted patient |
| `hospital_id` | INT | FK → Hospitals(hospital_id) | Treating facility |
| `doctor_id` | INT | FK → Doctors(doctor_id) | Assigned physician |
| `admission_date` | DATE | NOT NULL | Date of admission |
| `discharge_date` | DATE | NULLABLE | NULL = still admitted |
| `diagnosis` | TEXT | NOT NULL | Medical diagnosis |
| `treatment` | TEXT | NULLABLE | Treatment administered |

#### `HospitalBills`
Financial record for each admission. **1:1 relationship** with Admissions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `bill_id` | INT | PK, AUTO_INCREMENT | Unique bill identifier |
| `admission_id` | INT | UNIQUE, FK → Admissions | Linked admission (1:1) |
| `total_amount` | DECIMAL(10,2) | CHECK ≥ 0 | Total bill amount |
| `medication_cost` | DECIMAL(10,2) | DEFAULT 0 | Medication charges |
| `service_cost` | DECIMAL(10,2) | DEFAULT 0 | Service/procedure charges |
| `payment_status` | ENUM | `'Paid'`, `'Unpaid'`, `'Partial'` | Bill payment state |

---

### 3.4 Claims Processing

#### `Claims`
The central business entity. A claim requests reimbursement for a medical expense under a specific policy.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `claim_id` | INT | PK, AUTO_INCREMENT | Unique claim identifier |
| `claim_number` | VARCHAR(50) | UNIQUE, NOT NULL | Generated code (e.g. `CLM-20250512-4821`) |
| `policy_id` | INT | FK → Policies(policy_id) | Policy being claimed against |
| `bill_id` | INT | FK → HospitalBills(bill_id), NULLABLE | Supporting hospital bill |
| `claim_amount` | DECIMAL(10,2) | CHECK > 0 | Requested reimbursement |
| `submission_date` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Auto-set on insert |
| `status` | ENUM | `'Pending'`, `'Approved'`, `'Rejected'` | Current review state |

#### `ClaimReviews`
Audit trail of decisions made on claims by insurance officers or admins.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `review_id` | INT | PK, AUTO_INCREMENT | Unique review identifier |
| `claim_id` | INT | FK → Claims(claim_id) | Reviewed claim |
| `reviewer_id` | INT | FK → Users(user_id) | Who reviewed it |
| `decision` | ENUM | `'Approved'`, `'Rejected'` | The verdict |
| `approved_amount` | DECIMAL(10,2) | NULLABLE | Amount approved (may differ from claim_amount) |
| `rejection_reason` | TEXT | NULLABLE | Reason if rejected |
| `review_date` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | When reviewed |

#### `Reimbursements`
Payment record after a claim is approved. **1:1 relationship** with Claims.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `reimbursement_id` | INT | PK, AUTO_INCREMENT | Unique reimbursement identifier |
| `claim_id` | INT | UNIQUE, FK → Claims | Linked claim (1:1) |
| `amount_paid` | DECIMAL(10,2) | NOT NULL | Amount disbursed |
| `payment_method` | ENUM | `'Bank Transfer'`, `'Check'`, `'Cash'` | Payment channel |
| `reference_number` | VARCHAR(100) | NULLABLE | Transaction reference |
| `reimbursement_date` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Payment date |

#### `FraudFlags`
Suspicious claims flagged either automatically by triggers or manually by officers.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `flag_id` | INT | PK, AUTO_INCREMENT | Unique flag identifier |
| `claim_id` | INT | FK → Claims(claim_id) | Flagged claim |
| `flagged_by` | INT | FK → Users(user_id), NULLABLE | NULL = system-flagged |
| `reason` | TEXT | NOT NULL | Why it was flagged |
| `severity` | ENUM | `'Low'`, `'Medium'`, `'High'` | Risk level |
| `resolved` | TINYINT | DEFAULT 0 | 0 = open, 1 = resolved |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | When flagged |

---

## 4. Indexes

| Index Name | Table | Column(s) | Purpose |
|------------|-------|-----------|---------|
| `idx_claims_policy` | Claims | `policy_id` | Speed up claim lookups by policy |
| `idx_claims_status` | Claims | `status` | Fast filtering by Pending/Approved/Rejected |
| `idx_claims_submission` | Claims | `submission_date` | Efficient date-range queries and sorting |
| `idx_policies_patient` | Policies | `patient_id` | Quick policy lookup per patient |
| `idx_bills_status` | HospitalBills | `payment_status` | Filter unpaid bills |
| `idx_fraud_claim` | FraudFlags | `claim_id` | Fast fraud flag lookup per claim |

> All foreign key columns automatically receive indexes in MySQL/InnoDB.

---

## 5. Views

### `vw_active_claims`
Joins Claims → Policies → Patients → Users → HospitalBills → Admissions → Hospitals to provide a single denormalized view of all claims with full context.

**Use case**: Insurance officers reviewing claims with all supporting data in one query.

### `vw_policy_utilization`
Aggregates total claimed amount per policy and calculates remaining coverage.

```sql
remaining_coverage = coverage_amount - SUM(claim_amount WHERE status != 'Rejected')
```

**Use case**: Dashboard statistics, patient policy cards, fraud risk assessment.

### `vw_fraud_monitor`
Joins FraudFlags with Claims and Users to show flagged claims with flagger details.

**Use case**: Fraud monitoring dashboard for insurance officers.

---

## 6. Triggers

### `trg_check_policy_expiry` (BEFORE INSERT on Claims)
**Purpose**: Prevents claim submission against expired or suspended policies.

```
IF policy.status != 'Active' THEN
    SIGNAL SQLSTATE '45000' → "Cannot submit a claim — policy is expired or suspended."
```

**Business Rule**: A patient cannot file a claim if their policy has lapsed.

### `trg_flag_high_claims` (AFTER INSERT on Claims)
**Purpose**: Automatic fraud detection. If a new claim amount exceeds **2.5× the system-wide average claim**, it is automatically flagged as high severity.

```
IF new_claim_amount > 2.5 × AVG(all_claims) THEN
    INSERT INTO FraudFlags (severity = 'High', reason = 'Exceeds 2.5x average')
```

**Business Rule**: Unusually large claims should be automatically flagged for human review.

---

## 7. Stored Procedures

### `SubmitClaim(policy_id, bill_id, claim_amount, notes) → claim_number`
**Purpose**: Handles the full claim submission logic with validation.

**Steps**:
1. Checks remaining coverage via `vw_policy_utilization`.
2. If `claim_amount > remaining_coverage` → raises error.
3. Generates a unique claim number: `CLM-YYYYMMDD-RAND`.
4. Inserts into `Claims` with status `'Pending'`.
5. Returns the generated claim number via OUT parameter.

**Why a procedure?** Combines validation + generation + insertion in a single atomic operation, ensuring data integrity.

### `ReviewClaim(claim_id, decision, approved_amount, reviewer_id, rejection_reason)`
**Purpose**: Processes an officer's/admin's decision on a pending claim.

**Steps** (within a transaction):
1. Inserts a record into `ClaimReviews` (audit trail).
2. Updates `Claims.status` to the decision (`'Approved'` or `'Rejected'`).
3. If any step fails → `ROLLBACK` and `RESIGNAL`.

**Why a procedure?** Uses explicit `START TRANSACTION` / `COMMIT` / `ROLLBACK` to ensure both the review record and status update happen atomically.

---

## 8. Security Model (RBAC)

The system implements **Role-Based Access Control** at two layers:

### Database Layer
- 4 roles defined in `Roles` table.
- Each `Users` row maps to exactly one role via `role_id`.

### Application Layer (JWT Middleware)
- `authenticateToken`: Verifies JWT token on every API request.
- `requireRole(roleName)`: Checks `req.user.role_name` against the required role.

| Role | Access Level |
|------|-------------|
| `admin` | Full system access: users, policies, claims, reports |
| `insurance_officer` | Review claims, manage fraud flags, process reimbursements |
| `hospital_staff` | Create admissions and bills for their assigned hospital |
| `patient` | View own policies/claims, submit new claims |

**Row-Level Security**: Patients can only access data where `policy.patient_id` matches their own `patient_id`. This is enforced in the application layer via `verifyPatientAccess()`.

---

## 9. Data Flow: Claim Lifecycle

```mermaid
flowchart TD
    A["Patient registers & gets a Policy"] --> B["Patient visits Hospital"]
    B --> C["Staff creates Admission record"]
    C --> D["Staff generates HospitalBill"]
    D --> E["Patient submits Claim via SubmitClaim procedure"]
    E --> F{"trg_check_policy_expiry"}
    F -- Policy Active --> G["Claim created with status = Pending"]
    F -- Policy Expired --> X["❌ REJECTED by trigger"]
    G --> H{"trg_flag_high_claims"}
    H -- Amount > 2.5× avg --> I["Auto FraudFlag created"]
    H -- Normal amount --> J["Awaiting review"]
    I --> J
    J --> K["Admin/Officer reviews via ReviewClaim procedure"]
    K -- Approved --> L["Status = Approved → Reimbursement issued"]
    K -- Rejected --> M["Status = Rejected with reason"]
```

---

## 10. Normalization Analysis

The schema follows **Third Normal Form (3NF)**:

| Normal Form | Satisfied? | Evidence |
|-------------|-----------|----------|
| **1NF** | ✅ | All columns are atomic (no arrays/nested data). All tables have primary keys. |
| **2NF** | ✅ | No partial dependencies. All non-key columns depend on the full primary key (all PKs are single-column). |
| **3NF** | ✅ | No transitive dependencies. For example, `company_name` is stored in `InsuranceCompanies` and referenced by FK, not duplicated in `Policies`. |

**Intentional Denormalization**: The three views (`vw_active_claims`, `vw_policy_utilization`, `vw_fraud_monitor`) provide denormalized read-optimized access without violating the underlying normalized storage.

---

## 11. Key Relationships Summary

| Relationship | Type | Description |
|-------------|------|-------------|
| Users → Roles | Many:1 | Each user has one role |
| Users → Patients | 1:1 | A patient is a specialized user |
| Patients → Policies | 1:Many | One patient can have multiple policies |
| InsuranceCompanies → Policies | 1:Many | One company issues many policies |
| Hospitals → Doctors | 1:Many | Doctors belong to one hospital |
| Patients → Admissions | 1:Many | A patient can be admitted multiple times |
| Admissions → HospitalBills | 1:1 | Each admission has exactly one bill |
| Policies → Claims | 1:Many | Multiple claims per policy |
| Claims → ClaimReviews | 1:Many | A claim can be reviewed multiple times |
| Claims → Reimbursements | 1:1 | One reimbursement per approved claim |
| Claims → FraudFlags | 1:Many | A claim can have multiple flags |
