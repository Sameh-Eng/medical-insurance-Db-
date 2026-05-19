-- Schema Setup for Medical Insurance Claim Processing System
CREATE DATABASE IF NOT EXISTS medical_insurance;
USE medical_insurance;

CREATE TABLE Roles (
    role_id INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    role_id INT,
    FOREIGN KEY (role_id) REFERENCES Roles(role_id)
);

CREATE TABLE Patients (
    patient_id INT AUTO_INCREMENT PRIMARY KEY,
    national_id VARCHAR(50) UNIQUE NOT NULL,
    user_id INT,
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
);

CREATE TABLE InsuranceCompanies (
    company_id INT AUTO_INCREMENT PRIMARY KEY,
    company_name VARCHAR(100) NOT NULL,
    license_no VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE Policies (
    policy_id INT AUTO_INCREMENT PRIMARY KEY,
    policy_number VARCHAR(50) UNIQUE NOT NULL,
    patient_id INT,
    company_id INT,
    coverage_amount DECIMAL(10,2) CHECK (coverage_amount > 0),
    premium_amount DECIMAL(10,2) CHECK (premium_amount > 0),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('Active','Expired','Suspended') DEFAULT 'Active',
    FOREIGN KEY (patient_id) REFERENCES Patients(patient_id),
    FOREIGN KEY (company_id) REFERENCES InsuranceCompanies(company_id),
    CONSTRAINT chk_dates CHECK (end_date > start_date)
);

CREATE TABLE Hospitals (
    hospital_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    license_no VARCHAR(50) UNIQUE NOT NULL,
    type ENUM('Public', 'Private', 'Clinic') NOT NULL
);

CREATE TABLE Doctors (
    doctor_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    license_no VARCHAR(50) UNIQUE NOT NULL,
    hospital_id INT,
    FOREIGN KEY (hospital_id) REFERENCES Hospitals(hospital_id)
);

CREATE TABLE Admissions (
    admission_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT,
    hospital_id INT,
    doctor_id INT,
    admission_date DATE NOT NULL,
    discharge_date DATE,
    diagnosis TEXT NOT NULL,
    treatment TEXT,
    FOREIGN KEY (patient_id) REFERENCES Patients(patient_id),
    FOREIGN KEY (hospital_id) REFERENCES Hospitals(hospital_id),
    FOREIGN KEY (doctor_id) REFERENCES Doctors(doctor_id)
);

CREATE TABLE HospitalBills (
    bill_id INT AUTO_INCREMENT PRIMARY KEY,
    admission_id INT UNIQUE,
    total_amount DECIMAL(10,2) CHECK (total_amount >= 0),
    medication_cost DECIMAL(10,2) DEFAULT 0,
    service_cost DECIMAL(10,2) DEFAULT 0,
    payment_status ENUM('Paid', 'Unpaid', 'Partial') DEFAULT 'Unpaid',
    FOREIGN KEY (admission_id) REFERENCES Admissions(admission_id)
);

CREATE TABLE Claims (
    claim_id INT AUTO_INCREMENT PRIMARY KEY,
    claim_number VARCHAR(50) UNIQUE NOT NULL,
    policy_id INT,
    bill_id INT,
    claim_amount DECIMAL(10,2) CHECK (claim_amount > 0),
    submission_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Pending','Approved','Rejected') DEFAULT 'Pending',
    FOREIGN KEY (policy_id) REFERENCES Policies(policy_id),
    FOREIGN KEY (bill_id) REFERENCES HospitalBills(bill_id)
);

CREATE TABLE ClaimReviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    claim_id INT,
    reviewer_id INT,
    decision ENUM('Approved', 'Rejected') NOT NULL,
    approved_amount DECIMAL(10,2),
    rejection_reason TEXT,
    review_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (claim_id) REFERENCES Claims(claim_id),
    FOREIGN KEY (reviewer_id) REFERENCES Users(user_id)
);

CREATE TABLE Reimbursements (
    reimbursement_id INT AUTO_INCREMENT PRIMARY KEY,
    claim_id INT UNIQUE,
    amount_paid DECIMAL(10,2) NOT NULL,
    payment_method ENUM('Bank Transfer', 'Check', 'Cash') NOT NULL,
    reference_number VARCHAR(100),
    reimbursement_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (claim_id) REFERENCES Claims(claim_id)
);

CREATE TABLE FraudFlags (
    flag_id INT AUTO_INCREMENT PRIMARY KEY,
    claim_id INT,
    flagged_by INT,
    reason TEXT NOT NULL,
    severity ENUM('Low','Medium','High') NOT NULL,
    resolved TINYINT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (claim_id) REFERENCES Claims(claim_id),
    FOREIGN KEY (flagged_by) REFERENCES Users(user_id)
);

-- Note: The staff hospital relation. The guide assumes staff can fetch 'own hospital records'
-- So we might add hospital_id to Users table or a Staff table. For simplicity, we assume
-- Staff is a user whose role is staff and their hospital_id is stored in an extension table.
CREATE TABLE StaffDetails (
    user_id INT PRIMARY KEY,
    hospital_id INT,
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (hospital_id) REFERENCES Hospitals(hospital_id)
);

-- ==========================================
-- INDEXES
-- ==========================================
CREATE INDEX idx_claims_policy ON Claims(policy_id);
CREATE INDEX idx_claims_status ON Claims(status);
CREATE INDEX idx_claims_submission ON Claims(submission_date);
CREATE INDEX idx_policies_patient ON Policies(patient_id);
CREATE INDEX idx_bills_status ON HospitalBills(payment_status);
CREATE INDEX idx_fraud_claim ON FraudFlags(claim_id);

-- ==========================================
-- VIEWS
-- ==========================================
CREATE VIEW vw_active_claims AS
SELECT c.*, p.policy_number, p.patient_id, pt.national_id, u.username as patient_name,
       b.total_amount as bill_total, b.medication_cost, b.service_cost,
       a.diagnosis, a.hospital_id, h.name as hospital_name
FROM Claims c
JOIN Policies p ON c.policy_id = p.policy_id
JOIN Patients pt ON p.patient_id = pt.patient_id
JOIN Users u ON pt.user_id = u.user_id
JOIN HospitalBills b ON c.bill_id = b.bill_id
JOIN Admissions a ON b.admission_id = a.admission_id
JOIN Hospitals h ON a.hospital_id = h.hospital_id;

CREATE VIEW vw_policy_utilization AS
SELECT p.*, ic.company_name, 
       COALESCE(SUM(c.claim_amount), 0) as total_claimed,
       (p.coverage_amount - COALESCE(SUM(c.claim_amount), 0)) as remaining_coverage
FROM Policies p
JOIN InsuranceCompanies ic ON p.company_id = ic.company_id
LEFT JOIN Claims c ON p.policy_id = c.policy_id AND c.status != 'Rejected'
GROUP BY p.policy_id;

CREATE VIEW vw_fraud_monitor AS
SELECT f.*, c.claim_number, c.claim_amount, u.username as flagger_name
FROM FraudFlags f
JOIN Claims c ON f.claim_id = c.claim_id
LEFT JOIN Users u ON f.flagged_by = u.user_id;

-- ==========================================
-- TRIGGERS
-- ==========================================
DELIMITER //
CREATE TRIGGER trg_check_policy_expiry
BEFORE INSERT ON Claims
FOR EACH ROW
BEGIN
    DECLARE policy_state VARCHAR(20);
    SELECT status INTO policy_state FROM Policies WHERE policy_id = NEW.policy_id;
    
    IF policy_state != 'Active' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Cannot submit a claim — this policy is expired or suspended.';
    END IF;
END //

CREATE TRIGGER trg_flag_high_claims
AFTER INSERT ON Claims
FOR EACH ROW
BEGIN
    DECLARE avg_claim DECIMAL(10,2);
    
    SELECT AVG(claim_amount) INTO avg_claim FROM Claims;
    
    IF avg_claim IS NOT NULL AND NEW.claim_amount > (2.5 * avg_claim) THEN
        INSERT INTO FraudFlags (claim_id, flagged_by, reason, severity)
        VALUES (NEW.claim_id, NULL, 'Claim amount exceeds 2.5x the average claim amount automatically', 'High');
    END IF;
END //
DELIMITER ;

-- ==========================================
-- PROCEDURES
-- ==========================================
DELIMITER //
CREATE PROCEDURE SubmitClaim(
    IN p_policy_id INT,
    IN p_bill_id INT,
    IN p_claim_amount DECIMAL(10,2),
    IN p_notes TEXT,
    OUT p_claim_number VARCHAR(50)
)
BEGIN
    DECLARE v_remaining DECIMAL(10,2);
    
    -- Check utilization
    SELECT remaining_coverage INTO v_remaining 
    FROM vw_policy_utilization 
    WHERE policy_id = p_policy_id;
    
    IF p_claim_amount > v_remaining THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Your claim amount exceeds your remaining policy coverage.';
    ELSE
        -- Generate claim number
        SET p_claim_number = CONCAT('CLM-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', FLOOR(RAND() * 10000));
        
        INSERT INTO Claims (claim_number, policy_id, bill_id, claim_amount, status)
        VALUES (p_claim_number, p_policy_id, p_bill_id, p_claim_amount, 'Pending');
    END IF;
END //

CREATE PROCEDURE ReviewClaim(
    IN p_claim_id INT,
    IN p_decision ENUM('Approved', 'Rejected'),
    IN p_approved_amount DECIMAL(10,2),
    IN p_reviewer_id INT,
    IN p_rejection_reason TEXT
)
BEGIN
    DECLARE exit handler for sqlexception
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
    
    INSERT INTO ClaimReviews (claim_id, reviewer_id, decision, approved_amount, rejection_reason)
    VALUES (p_claim_id, p_reviewer_id, p_decision, p_approved_amount, p_rejection_reason);
    
    UPDATE Claims SET status = p_decision WHERE claim_id = p_claim_id;
    
    COMMIT;
END //
DELIMITER ;

-- ==========================================
-- SEED BASIC ROLES
-- ==========================================
INSERT IGNORE INTO Roles (role_name) VALUES ('admin'), ('insurance_officer'), ('hospital_staff'), ('patient');
