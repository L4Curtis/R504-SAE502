# 📋 Guide d'Installation - Clinique Sécurisée

Guide d'installation pas à pas pour déployer l'application en production.

## 🎯 Prérequis

### Systèmes requis
- Serveur Linux (Ubuntu 22.04 LTS ou Debian 11+)
- Node.js 18.x ou supérieur
- MySQL 8.0
- Serveur Active Directory accessible
- Accès réseau aux serveurs de la clinique

### Accès nécessaires
- Accès SSH au serveur srv-web.dayc.local
- Credentials admin MySQL sur bdd-med-01.dayc.local
- Compte de service AD pour la liaison LDAP
- Droits sudo sur le serveur web

## 📦 Étape 1 : Préparation du Serveur

### 1.1 Installer Node.js

```bash
# Ajouter le dépôt NodeSource
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -

# Installer Node.js
sudo apt update
sudo apt install -y nodejs

# Vérifier l'installation
node --version  # doit afficher v18.x ou supérieur
npm --version
```

### 1.2 Installer les dépendances système

```bash
sudo apt install -y git curl nginx mysql-client ldap-utils
```

### 1.3 Créer l'utilisateur applicatif

```bash
# Créer l'utilisateur www-data s'il n'existe pas
sudo useradd -r -s /bin/bash -d /var/www -m www-data

# Créer le répertoire de l'application
sudo mkdir -p /var/www/html
sudo chown -R www-data:www-data /var/www/html
```

## 🗄️ Étape 2 : Configuration de la Base de Données

### 2.1 Créer les bases de données

Connectez-vous au serveur MySQL :

```bash
mysql -h bdd-med-01.dayc.local -u root -p
```

Exécutez les commandes SQL suivantes :

```sql
-- Créer les bases
CREATE DATABASE IF NOT EXISTS personnel_db DEFAULT CHARACTER SET utf8mb4 DEFAULT COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS medical_db DEFAULT CHARACTER SET utf8mb4 DEFAULT COLLATE utf8mb4_0900_ai_ci;

-- Créer l'utilisateur applicatif
CREATE USER 'app_clinique'@'%' IDENTIFIED BY 'VOTRE_MOT_DE_PASSE_FORT';

-- Accorder les permissions
GRANT ALL PRIVILEGES ON personnel_db.* TO 'app_clinique'@'%';
GRANT ALL PRIVILEGES ON medical_db.* TO 'app_clinique'@'%';

FLUSH PRIVILEGES;
EXIT;
```

### 2.2 Initialiser les schémas

```bash
# Se placer dans le répertoire SQL
cd /var/www/html/sql

# Initialiser personnel_db
mysql -h bdd-med-01.dayc.local -u app_clinique -p personnel_db < init_personnel_db.sql

# Initialiser medical_db
mysql -h bdd-med-01.dayc.local -u app_clinique -p medical_db < init_medical_db.sql
```

### 2.3 Vérifier les tables créées

```bash
mysql -h bdd-med-01.dayc.local -u app_clinique -p -e "SHOW TABLES FROM personnel_db;"
mysql -h bdd-med-01.dayc.local -u app_clinique -p -e "SHOW TABLES FROM medical_db;"
```

## 🔐 Étape 3 : Configuration Active Directory

### 3.1 Créer le compte de service LDAP

Sur votre contrôleur de domaine Active Directory :

1. Ouvrir "Utilisateurs et ordinateurs Active Directory"
2. Créer un nouvel utilisateur `app_clinique`
3. Définir un mot de passe fort et cocher "Le mot de passe n'expire jamais"
4. Ajouter cet utilisateur au groupe permettant les requêtes LDAP

### 3.2 Créer les groupes applicatifs

Créer les groupes de sécurité suivants dans l'AD :

```
APP_Clinique_MED       → Médecins
APP_Clinique_ADM       → Administratifs
APP_Clinique_DIR       → Direction
APP_Clinique_SECURITE  → Service sécurité
```

### 3.3 Tester la connexion LDAP

```bash
# Installer ldap-utils si ce n'est pas fait
sudo apt install ldap-utils

# Tester la connexion
ldapsearch -x -H ldap://srv-ad1.dayc.local:389 \
  -D "cn=app_clinique,cn=Users,dc=dayc,dc=local" \
  -W -b "dc=dayc,dc=local" "(cn=*)"
```

## 🚀 Étape 4 : Installation de l'Application

### 4.1 Copier les fichiers

```bash
# Se placer dans le répertoire
cd /var/www/html

# Définir les permissions
sudo chown -R www-data:www-data /var/www/html
sudo chmod -R 755 /var/www/html
```

### 4.2 Installer les dépendances Node.js

```bash
# Se connecter en tant que www-data
sudo -u www-data bash

# Installer les dépendances
cd /var/www/html
npm install --production

# Quitter le shell www-data
exit
```

### 4.3 Configurer les variables d'environnement

```bash
# Copier le fichier d'exemple
sudo cp /var/www/html/.env.example /var/www/html/.env

# Éditer avec vos paramètres
sudo nano /var/www/html/.env
```

**Paramètres à modifier obligatoirement :**

```env
# SESSION_SECRET → Générer une clé aléatoire forte
SESSION_SECRET=$(openssl rand -base64 32)

# DB_PASSWORD → Le mot de passe MySQL créé précédemment
DB_PASSWORD=votre_mot_de_passe_mysql

# LDAP_BIND_PASSWORD → Le mot de passe du compte de service AD
LDAP_BIND_PASSWORD=votre_mot_de_passe_ldap
```

### 4.4 Tester l'application

```bash
# Tester le démarrage
sudo -u www-data NODE_ENV=production node /var/www/html/server.js

# Vérifier dans un autre terminal
curl http://localhost:3000

# Si OK, arrêter avec Ctrl+C
```

## ⚙️ Étape 5 : Configuration Systemd (Production)

### 5.1 Créer le service systemd

```bash
sudo nano /etc/systemd/system/clinique-app.service
```

Contenu du fichier :

```ini
[Unit]
Description=Clinique Sécurisée - Application Web
Documentation=file:///var/www/html/README.md
After=network.target mysql.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/var/www/html
Environment=NODE_ENV=production
EnvironmentFile=/var/www/html/.env
ExecStart=/usr/bin/node /var/www/html/server.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=clinique-app

# Sécurité
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/www/html
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true

[Install]
WantedBy=multi-user.target
```

### 5.2 Activer et démarrer le service

```bash
# Recharger systemd
sudo systemctl daemon-reload

# Activer au démarrage
sudo systemctl enable clinique-app

# Démarrer le service
sudo systemctl start clinique-app

# Vérifier le statut
sudo systemctl status clinique-app

# Voir les logs
sudo journalctl -u clinique-app -f
```

## 🌐 Étape 6 : Configuration Nginx (Reverse Proxy)

### 6.1 Créer la configuration Nginx

```bash
sudo nano /etc/nginx/sites-available/clinique-app
```

Contenu :

```nginx
server {
    listen 80;
    server_name srv-web.dayc.local;

    # Redirection HTTPS (optionnel mais recommandé)
    # return 301 https://$server_name$request_uri;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Logs
    access_log /var/log/nginx/clinique-access.log;
    error_log /var/log/nginx/clinique-error.log;
}
```

### 6.2 Activer la configuration

```bash
# Créer le lien symbolique
sudo ln -s /etc/nginx/sites-available/clinique-app /etc/nginx/sites-enabled/

# Tester la configuration
sudo nginx -t

# Recharger Nginx
sudo systemctl reload nginx
```

### 6.3 Configuration SSL/TLS (optionnel mais recommandé)

Si vous avez un certificat SSL :

```bash
sudo nano /etc/nginx/sites-available/clinique-app
```

Ajouter :

```nginx
server {
    listen 443 ssl http2;
    server_name srv-web.dayc.local;

    ssl_certificate /etc/ssl/certs/clinique.crt;
    ssl_certificate_key /etc/ssl/private/clinique.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location / {
        proxy_pass http://localhost:3000;
        # ... reste de la config
    }
}
```

## ✅ Étape 7 : Vérification Post-Installation

### 7.1 Vérifier les services

```bash
# Vérifier que tout tourne
sudo systemctl status clinique-app
sudo systemctl status nginx
sudo systemctl status mysql  # sur le serveur BDD
```

### 7.2 Tester l'application

1. Ouvrir un navigateur
2. Aller sur `http://srv-web.dayc.local`
3. Se connecter avec un compte du domaine membre d'un groupe APP_Clinique_*
4. Vérifier l'accès au tableau de bord

### 7.3 Vérifier les logs

```bash
# Logs de l'application
sudo journalctl -u clinique-app -n 50

# Logs Nginx
sudo tail -f /var/log/nginx/clinique-access.log

# Logs MySQL (audit)
mysql -h bdd-med-01.dayc.local -u app_clinique -p -e "SELECT * FROM personnel_db.audit_log ORDER BY ts DESC LIMIT 10;"
```

## 🔒 Étape 8 : Sécurisation

### 8.1 Configurer le pare-feu

```bash
# UFW (Ubuntu)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 8.2 Configurer les sauvegardes

Créer un script de sauvegarde :

```bash
sudo nano /usr/local/bin/backup-clinique.sh
```

Contenu :

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/clinique"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Backup BDD
mysqldump -h bdd-med-01.dayc.local -u app_clinique -p'VOTRE_PASSWORD' personnel_db > $BACKUP_DIR/personnel_$DATE.sql
mysqldump -h bdd-med-01.dayc.local -u app_clinique -p'VOTRE_PASSWORD' medical_db > $BACKUP_DIR/medical_$DATE.sql

# Compresser
gzip $BACKUP_DIR/*.sql

# Garder seulement les 7 derniers jours
find $BACKUP_DIR -name "*.gz" -mtime +7 -delete
```

Rendre exécutable et planifier :

```bash
sudo chmod +x /usr/local/bin/backup-clinique.sh

# Ajouter au cron (tous les jours à 2h du matin)
sudo crontab -e
# Ajouter : 0 2 * * * /usr/local/bin/backup-clinique.sh
```

### 8.3 Rotation des logs

```bash
sudo nano /etc/logrotate.d/clinique-app
```

Contenu :

```
/var/log/nginx/clinique-*.log {
    daily
    rotate 30
    compress
    delaycompress
    notifempty
    create 0640 www-data adm
    sharedscripts
    postrotate
        systemctl reload nginx
    endscript
}
```

## 🎉 Installation Terminée !

L'application est maintenant opérationnelle.

### Accès :
- **URL** : http://srv-web.dayc.local ou https://srv-web.dayc.local
- **Authentification** : Credentials Active Directory

### Commandes utiles :

```bash
# Redémarrer l'application
sudo systemctl restart clinique-app

# Voir les logs en temps réel
sudo journalctl -u clinique-app -f

# Vérifier le statut
sudo systemctl status clinique-app

# Arrêter l'application
sudo systemctl stop clinique-app
```

## 📞 Support

En cas de problème, consulter :
- [README.md](README.md) - Documentation générale
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - Guide de dépannage
- Logs : `sudo journalctl -u clinique-app`




