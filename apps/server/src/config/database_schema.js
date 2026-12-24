const tableStatements = [
    // 1. Employee Groups
    `CREATE TABLE IF NOT EXISTS dj_employee_group (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        group_name VARCHAR(150) NOT NULL,
        description VARCHAR(500) NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_employee_group_name (group_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 2. Employee
    `CREATE TABLE IF NOT EXISTS dj_employee (
        employee_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(150) NULL,
        email VARCHAR(254) NOT NULL,
        category_id BIGINT UNSIGNED NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (employee_id),
        UNIQUE KEY uq_dj_employee_email (email),
        KEY idx_dj_employee_category (category_id),
        CONSTRAINT fk_dj_employee_category
            FOREIGN KEY (category_id)
            REFERENCES dj_employee_group (id)
            ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 3. Privileged Actions
    `CREATE TABLE IF NOT EXISTS dj_privileged_action (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        action_code VARCHAR(120) NOT NULL,
        admin_user BIGINT UNSIGNED NULL,
        user_level VARCHAR(100) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_privileged_action_code (action_code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 4. Customer Group Action Mapping
    `CREATE TABLE IF NOT EXISTS dj_privileged_employee_group (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        action_id BIGINT UNSIGNED NOT NULL,
        customer_group_id BIGINT UNSIGNED NOT NULL,
        customer_group VARCHAR(150) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_privileged_customer_group_action
            (action_id, customer_group_id),
        CONSTRAINT fk_dj_privileged_group_action
            FOREIGN KEY (action_id)
            REFERENCES dj_privileged_action (id)
            ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    // 5. Customer Action Mapping
    `CREATE TABLE IF NOT EXISTS dj_privileged_employee_group_users (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        action_id BIGINT UNSIGNED NOT NULL,
        customer_id BIGINT UNSIGNED NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_dj_privileged_customer_action
            (action_id, customer_id),
        CONSTRAINT fk_dj_privileged_user_action
            FOREIGN KEY (action_id)
            REFERENCES dj_privileged_action (id)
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
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (client_id),
        UNIQUE KEY uq_dj_clients_email (email),
        KEY idx_dj_clients_name (client_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

module.exports = {
    tableStatements,
};
