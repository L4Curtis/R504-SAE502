-- Script pour créer l'utilisateur MySQL et les permissions

-- Créer les bases de données si elles n'existent pas
CREATE DATABASE IF NOT EXISTS personnel_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS medical_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- Supprimer l'utilisateur s'il existe déjà (pour éviter les erreurs)
DROP USER IF EXISTS 'app_web'@'%';
DROP USER IF EXISTS 'app_web'@'192.168.10.14';

-- Créer l'utilisateur avec accès depuis n'importe où (recommandé pour le réseau interne)
CREATE USER 'app_web'@'%' IDENTIFIED BY 'tpRT9025';

-- Donner toutes les permissions sur les deux bases
GRANT ALL PRIVILEGES ON personnel_db.* TO 'app_web'@'%';
GRANT ALL PRIVILEGES ON medical_db.* TO 'app_web'@'%';

-- Appliquer les changements
FLUSH PRIVILEGES;

-- Afficher les permissions créées
SHOW GRANTS FOR 'app_web'@'%';




