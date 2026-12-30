const tableStatements = [
    // 1. Departments
    `CREATE TABLE IF NOT EXISTS dj_department (
        id INT AUTO_INCREMENT PRIMARY KEY,
        department_name VARCHAR(100) NOT NULL,
        department_code VARCHAR(20) UNIQUE,
        status TINYINT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 2. Designations
    `CREATE TABLE IF NOT EXISTS dj_designation (
        id INT AUTO_INCREMENT PRIMARY KEY,
        department_id INT NOT NULL,
        designation_name VARCHAR(100) NOT NULL,
        designation_code VARCHAR(20),
        status TINYINT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_dj_designation_department_code (department_id, designation_code),
        KEY idx_dj_designation_department (department_id),
        CONSTRAINT fk_dj_designation_department
            FOREIGN KEY (department_id)
            REFERENCES dj_department(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 3. Employee
    `CREATE TABLE IF NOT EXISTS dj_employee (
        employee_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        employee_code VARCHAR(30) NULL,
        name VARCHAR(150) NULL,
        dob DATE NULL,
        email VARCHAR(254) NOT NULL,
        phone VARCHAR(30) NULL,
        address VARCHAR(500) NULL,
        photo VARCHAR(500) NULL,
        gender VARCHAR(20) NULL,
        date_of_joining DATE NULL,
        employment_type VARCHAR(30) NULL,
        department_id INT NULL,
        designation_id INT NULL,
        is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (employee_id),
        UNIQUE KEY uq_dj_employee_email (email),
        UNIQUE KEY uq_dj_employee_code (employee_code),
        KEY idx_dj_employee_department (department_id),
        KEY idx_dj_employee_designation (designation_id),
        CONSTRAINT fk_dj_employee_department
            FOREIGN KEY (department_id)
            REFERENCES dj_department (id)
            ON DELETE SET NULL,
        CONSTRAINT fk_dj_employee_designation
            FOREIGN KEY (designation_id)
            REFERENCES dj_designation (id)
            ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 3. Privileged Actions
    `CREATE TABLE IF NOT EXISTS dj_privileged_action (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        action_code VARCHAR(120) NOT NULL,
        action_name VARCHAR(150) NULL,
        admin_user BIGINT UNSIGNED NULL,
        user_level VARCHAR(100) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_privileged_action_code (action_code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 4. Department privilege mapping
    `CREATE TABLE IF NOT EXISTS dj_privileged_department (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        action_id BIGINT UNSIGNED NOT NULL,
        department_id BIGINT UNSIGNED NOT NULL,
        department VARCHAR(150) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_privileged_department_action
            (action_id, department_id),
        CONSTRAINT fk_dj_privileged_department_action
            FOREIGN KEY (action_id)
            REFERENCES dj_privileged_action (id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 4b. Designation privilege mapping
    `CREATE TABLE IF NOT EXISTS dj_privileged_designation (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        action_id BIGINT UNSIGNED NOT NULL,
        designation_id BIGINT UNSIGNED NOT NULL,
        designation VARCHAR(150) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_privileged_designation_action
            (action_id, designation_id),
        KEY idx_dj_privileged_designation (designation_id),
        CONSTRAINT fk_dj_privileged_designation_action
            FOREIGN KEY (action_id)
            REFERENCES dj_privileged_action (id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 5. Employee privilege mapping
    `CREATE TABLE IF NOT EXISTS dj_privileged_employees (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        action_id BIGINT UNSIGNED NOT NULL,
        employee_id BIGINT UNSIGNED NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_privileged_employee_action
            (action_id, employee_id),
        CONSTRAINT fk_dj_privileged_employees_action
            FOREIGN KEY (action_id)
            REFERENCES dj_privileged_action (id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 5b. Login session with privilege action codes captured at sign-in
    `CREATE TABLE IF NOT EXISTS dj_employee_session (
        session_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        employee_id BIGINT UNSIGNED NOT NULL,
        client_app VARCHAR(20) NOT NULL,
        session_token CHAR(64) NOT NULL,
        action_codes JSON NOT NULL,
        actions_json JSON NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (session_id),
        UNIQUE KEY uq_dj_employee_session_token (session_token),
        KEY idx_dj_employee_session_employee (employee_id),
        CONSTRAINT fk_dj_employee_session_employee
            FOREIGN KEY (employee_id)
            REFERENCES dj_employee (employee_id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 6. Clients
    `CREATE TABLE IF NOT EXISTS dj_clients (
        client_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        client_name VARCHAR(150) NOT NULL,
        email VARCHAR(254) NOT NULL,
        phone VARCHAR(20) NULL,
        company_name VARCHAR(150) NULL,
        address TEXT NULL,
        latitude DECIMAL(10, 7) NULL,
        longitude DECIMAL(10, 7) NULL,
        location_link VARCHAR(500) NULL,
        appointments_count INT UNSIGNED NOT NULL DEFAULT 0,
        requests_count INT UNSIGNED NOT NULL DEFAULT 0,
        rating DECIMAL(3, 2) NULL,
        employee_id BIGINT UNSIGNED NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (client_id),
        UNIQUE KEY uq_dj_clients_email (email),
        KEY idx_dj_clients_name (client_name),
        KEY idx_dj_clients_employee (employee_id),
        CONSTRAINT fk_dj_clients_employee
            FOREIGN KEY (employee_id)
            REFERENCES dj_employee (employee_id)
            ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 6b. Client visit history
    `CREATE TABLE IF NOT EXISTS dj_clients_visit_history (
        visit_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        employee_id BIGINT UNSIGNED NOT NULL,
        client_id BIGINT UNSIGNED NOT NULL,
        start_time DATETIME NOT NULL,
        end_time DATETIME NULL,
        visit_proof TEXT NULL,
        latitude DECIMAL(10, 7) NULL,
        longitude DECIMAL(10, 7) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (visit_id),
        KEY idx_dj_clients_visit_employee (employee_id),
        KEY idx_dj_clients_visit_client (client_id),
        KEY idx_dj_clients_visit_open (employee_id, client_id, end_time),
        CONSTRAINT fk_dj_clients_visit_employee
            FOREIGN KEY (employee_id)
            REFERENCES dj_employee (employee_id)
            ON DELETE CASCADE,
        CONSTRAINT fk_dj_clients_visit_client
            FOREIGN KEY (client_id)
            REFERENCES dj_clients (client_id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 6c. Employee location points while a visit is open
    `CREATE TABLE IF NOT EXISTS dj_employee_location_logs (
        location_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        visit_id BIGINT UNSIGNED NOT NULL,
        employee_id BIGINT UNSIGNED NOT NULL,
        client_id BIGINT UNSIGNED NOT NULL,
        latitude DECIMAL(10, 7) NOT NULL,
        longitude DECIMAL(10, 7) NOT NULL,
        accuracy DECIMAL(8, 2) NULL,
        recorded_at DATETIME NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (location_id),
        KEY idx_dj_employee_location_visit (visit_id, recorded_at),
        KEY idx_dj_employee_location_employee (employee_id, recorded_at),
        CONSTRAINT fk_dj_employee_location_visit
            FOREIGN KEY (visit_id)
            REFERENCES dj_clients_visit_history (visit_id)
            ON DELETE CASCADE,
        CONSTRAINT fk_dj_employee_location_employee
            FOREIGN KEY (employee_id)
            REFERENCES dj_employee (employee_id)
            ON DELETE CASCADE,
        CONSTRAINT fk_dj_employee_location_client
            FOREIGN KEY (client_id)
            REFERENCES dj_clients (client_id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 9. Email SMTP configuration
    `CREATE TABLE IF NOT EXISTS dj_email_configurations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        smtp_host VARCHAR(255) NOT NULL,
        smtp_port INT NOT NULL,
        smtp_username VARCHAR(255) NOT NULL,
        smtp_password TEXT NOT NULL,
        encryption ENUM('none', 'ssl', 'tls') DEFAULT 'tls',
        smtp_auth TINYINT(1) DEFAULT 1,
        from_email VARCHAR(255) NOT NULL,
        from_name VARCHAR(255),
        reply_to VARCHAR(255),
        timeout INT DEFAULT 30,
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

];

module.exports = {
    tableStatements,
};
