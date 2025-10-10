-- Script d'initialisation pour medical_db

USE medical_db;

-- personnel médical
CREATE TABLE IF NOT EXISTS users_medical (
  id       BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  nom      VARCHAR(100) NOT NULL,
  prenom   VARCHAR(100) NOT NULL,
  fonction VARCHAR(100) NOT NULL,
  service  VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

-- patients
CREATE TABLE IF NOT EXISTS patients (
  id             BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  ipp            VARCHAR(64) NOT NULL UNIQUE,
  nom            VARCHAR(100) NOT NULL,
  prenom         VARCHAR(100) NOT NULL,
  date_naissance DATE NOT NULL,
  sexe           ENUM('F','M','X') NOT NULL,
  adresse        VARCHAR(255),
  contact        VARCHAR(255),
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- épisodes (séjours/consultations/opérations)
CREATE TABLE IF NOT EXISTS encounters (
  id         BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  patient_id BIGINT UNSIGNED NOT NULL,
  type       ENUM('consultation','hospitalisation','operation','urgence') NOT NULL,
  start_at   DATETIME NOT NULL,
  end_at     DATETIME NULL,
  service    VARCHAR(100) NOT NULL,
  CONSTRAINT fk_enc_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  INDEX ix_enc_patient_time (patient_id, start_at)
) ENGINE=InnoDB;

-- observations (constantes, bio…)
CREATE TABLE IF NOT EXISTS observations (
  id           BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  encounter_id BIGINT UNSIGNED NOT NULL,
  code         VARCHAR(64)  NOT NULL,
  valeur       VARCHAR(64)  NOT NULL,
  unite        VARCHAR(32)  NULL,
  date_mesure  DATETIME NOT NULL,
  CONSTRAINT fk_obs_enc FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  INDEX ix_obs_enc_code (encounter_id, code)
) ENGINE=InnoDB;

-- traitements
CREATE TABLE IF NOT EXISTS treatments (
  id           BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  encounter_id BIGINT UNSIGNED NOT NULL,
  medicament   VARCHAR(128) NOT NULL,
  dose         VARCHAR(64)  NULL,
  frequence    VARCHAR(64)  NULL,
  voie         VARCHAR(64)  NULL,
  debut        DATETIME     NOT NULL,
  fin          DATETIME     NULL,
  CONSTRAINT fk_trt_enc FOREIGN KEY (encounter_id) REFERENCES encounters(id),
  INDEX ix_trt_enc (encounter_id, debut)
) ENGINE=InnoDB;

-- audit médical
CREATE TABLE IF NOT EXISTS audit_med (
  id             BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  ts             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_user_id  BIGINT UNSIGNED NULL,
  action         VARCHAR(32) NOT NULL,
  patient_id     BIGINT UNSIGNED NULL,
  result         VARCHAR(32)  NULL,
  ip             VARCHAR(64)  NULL,
  INDEX ix_audit_med_ts (ts),
  INDEX ix_audit_med_patient (patient_id)
) ENGINE=InnoDB;

COMMIT;




