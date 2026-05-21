-- MenuOS Relational Database Schema DDL
-- This file defines the tables and foreign key relationships.
-- You can import this script into DBeaver, pgAdmin, MySQL Workbench, DataGrip,
-- or any DBMS tool to instantly generate and view the visual ER diagram.

-- 1. Menus Table (Multi-menu Configurations)
CREATE TABLE menus (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

-- 2. Menu Items Table (Hierarchical menu nodes)
CREATE TABLE menu_items (
    id INT PRIMARY KEY,
    label VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    path VARCHAR(255),
    parent_id INT,
    menu_id VARCHAR(50) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    FOREIGN KEY (parent_id) REFERENCES menu_items(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_id) REFERENCES menus(id) ON DELETE CASCADE
);

-- 3. Users Table (User accounts)
CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    avatar_color VARCHAR(30) NOT NULL DEFAULT 'indigo'
);

-- 4. Groups / Roles Table
CREATE TABLE groups (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    color VARCHAR(30) NOT NULL DEFAULT 'emerald'
);

-- 5. User-Groups Mapping Table (Many-to-Many user membership)
CREATE TABLE user_groups (
    user_id VARCHAR(50),
    group_id VARCHAR(50),
    PRIMARY KEY (user_id, group_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
);

-- 6. Group Permissions Table (Many-to-Many group access mapping)
CREATE TABLE group_permissions (
    group_id VARCHAR(50),
    menu_item_id INT,
    PRIMARY KEY (group_id, menu_item_id),
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
);

-- 7. User Overrides Table (Direct granular user permission bypasses)
CREATE TABLE user_overrides (
    user_id VARCHAR(50),
    menu_item_id INT,
    override_type VARCHAR(10) NOT NULL CHECK (override_type IN ('allow', 'deny')),
    PRIMARY KEY (user_id, menu_item_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
);
