-- Script d'initialisation pour personnel_db
-- Base de données déjà créée, on l'utilise directement

USE personnel_db;

-- roles
CREATE TABLE IF NOT EXISTS roles (
  id        BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  code      VARCHAR(32)  NOT NULL UNIQUE,
  libelle   VARCHAR(128) NOT NULL
) ENGINE=InnoDB;

-- departments
CREATE TABLE IF NOT EXISTS departments (
  id   BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nom  VARCHAR(128) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- users (personnel)
CREATE TABLE IF NOT EXISTS users (
  id        BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nom       VARCHAR(100) NOT NULL,
  prenom    VARCHAR(100) NOT NULL,
  email     VARCHAR(190),
  tel       VARCHAR(40),
  role_id   BIGINT UNSIGNED NOT NULL,
  dept_id   BIGINT UNSIGNED,
  statut    ENUM('actif','inactif') NOT NULL DEFAULT 'actif',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role  FOREIGN KEY (role_id) REFERENCES roles(id),
  CONSTRAINT fk_users_dept  FOREIGN KEY (dept_id) REFERENCES departments(id)
) ENGINE=InnoDB;

-- badges d'accès
CREATE TABLE IF NOT EXISTS access_badges (
  id         BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id    BIGINT UNSIGNED NOT NULL,
  badge_uid  VARCHAR(128) NOT NULL UNIQUE,
  statut     ENUM('actif','desactive') NOT NULL DEFAULT 'actif',
  issued_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at DATETIME NULL,
  CONSTRAINT fk_badge_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- salles / état courant
CREATE TABLE IF NOT EXISTS room_state (
  id      BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  code    VARCHAR(64) NOT NULL UNIQUE,
  mode    ENUM('IDLE','OPERATION','CLEANING') NOT NULL DEFAULT 'IDLE',
  set_by  BIGINT UNSIGNED NULL,
  set_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_roomstate_user FOREIGN KEY (set_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- journal des présences/accès
CREATE TABLE IF NOT EXISTS presence_log (
  id        BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  room_id   BIGINT UNSIGNED NOT NULL,
  user_id   BIGINT UNSIGNED NOT NULL,
  enter_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_at   DATETIME NULL,
  result    ENUM('ALLOWED','DENIED') NOT NULL DEFAULT 'ALLOWED',
  CONSTRAINT fk_pl_room FOREIGN KEY (room_id) REFERENCES room_state(id),
  CONSTRAINT fk_pl_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX ix_pl_room_time (room_id, enter_at),
  INDEX ix_pl_user_time (user_id, enter_at)
) ENGINE=InnoDB;

-- audit
CREATE TABLE IF NOT EXISTS audit_log (
  id             BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  ts             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_user_id  BIGINT UNSIGNED NULL,
  action         VARCHAR(64) NOT NULL,
  cible          VARCHAR(128) NULL,
  result         VARCHAR(32)  NULL,
  ip             VARCHAR(64)  NULL,
  CONSTRAINT fk_audit_user FOREIGN KEY (actor_user_id) REFERENCES users(id),
  INDEX ix_audit_ts (ts)
) ENGINE=InnoDB;

-- Données de test/initialisation

-- Roles
INSERT IGNORE INTO roles (code, libelle) VALUES
('MED', 'Médecin'),
('INF', 'Infirmier'),
('ADM', 'Administratif'),
('DIR', 'Direction'),
('SEC', 'Sécurité'),
('ENT', 'Entretien');

-- Départements
INSERT IGNORE INTO departments (nom) VALUES
('Chirurgie'),
('Médecine générale'),
('Urgences'),
('Administration'),
('Direction'),
('Sécurité'),
('Services techniques');

-- Salles
INSERT IGNORE INTO room_state (code, mode) VALUES
('OP1', 'IDLE'),
('OP2', 'IDLE'),
('OP3', 'IDLE'),
('URGENCES', 'IDLE'),
('CONSULTATION_1', 'IDLE'),
('CONSULTATION_2', 'IDLE'),
('ADMIN', 'IDLE');

COMMIT;




