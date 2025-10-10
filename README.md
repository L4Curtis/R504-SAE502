# 🏥 Clinique Sécurisée - Application de Gestion Médicale

Application web interne pour la gestion médicale et administrative d'un établissement de santé, avec authentification Active Directory et traçabilité complète.

## 🎯 Description

L'application Clinique Sécurisée permet de centraliser la gestion médicale et administrative d'une clinique tout en respectant les contraintes de sécurité réseau et d'authentification Active Directory.

### Fonctionnalités principales

- **Authentification sécurisée** via Active Directory (LDAP)
- **Gestion des dossiers médicaux** (patients, traitements, observations, épisodes)
- **Gestion du personnel** (utilisateurs, badges, rôles)
- **Contrôle des salles** d'opération et de consultation
- **Audit complet** avec traçabilité de toutes les actions
- **Gestion des accès** aux différentes salles

## 🏗️ Architecture Technique

### Stack Technologique

- **Backend**: Node.js 18+ avec Express.js
- **Base de données**: MySQL 8.0
- **Authentification**: LDAP (Active Directory)
- **Frontend**: EJS, Bootstrap 5
- **Sécurité**: Helmet, express-session, rate-limiting

### Infrastructure

| Composant | Serveur | Description |
|-----------|---------|-------------|
| Application Web | srv-web.dayc.local | Serveur Node.js/Express |
| Active Directory | srv-ad1.dayc.local | Authentification LDAP |
| Base de données | bdd-med-01.dayc.local | MySQL avec 2 schémas |

### Bases de Données

1. **personnel_db** - Gestion du personnel et des accès
   - Tables: users, roles, departments, access_badges, room_state, presence_log, audit_log

2. **medical_db** - Données médicales
   - Tables: patients, encounters, observations, treatments, users_medical, audit_med

## 👥 Gestion des Rôles

L'application utilise les groupes Active Directory pour gérer les permissions :

| Groupe AD | Rôle | Permissions |
|-----------|------|-------------|
| APP_Clinique_MED | MEDECIN | Gestion complète des dossiers médicaux, contrôle des salles |
| APP_Clinique_ADM | ADMIN | Gestion personnel + dossiers médicaux |
| APP_Clinique_DIR | DIRECTION | Supervision, consultation des audits |
| APP_Clinique_SECURITE | SECURITE | Logs d'accès, contrôle des salles |

## 📦 Installation

### Prérequis

- Node.js 18.x ou supérieur
- MySQL 8.0
- Accès à un serveur Active Directory
- npm ou yarn

### Étapes d'installation

1. **Cloner le projet**
```bash
cd /var/www/html
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configurer l'environnement**
```bash
cp .env.example .env
nano .env
```

Modifier les variables selon votre environnement :
```env
# Base de données
DB_HOST=bdd-med-01.dayc.local
DB_USER=app_clinique
DB_PASSWORD=votre_mot_de_passe

# Active Directory
LDAP_URL=ldap://srv-ad1.dayc.local:389
LDAP_BASE_DN=dc=dayc,dc=local

# Session
SESSION_SECRET=generer_une_cle_secrete_forte
```

4. **Initialiser les bases de données**
```bash
mysql -h bdd-med-01.dayc.local -u root -p < sql/init_personnel_db.sql
mysql -h bdd-med-01.dayc.local -u root -p < sql/init_medical_db.sql
```

5. **Créer l'utilisateur de base de données**
```sql
CREATE USER 'app_clinique'@'%' IDENTIFIED BY 'votre_mot_de_passe';
GRANT ALL PRIVILEGES ON personnel_db.* TO 'app_clinique'@'%';
GRANT ALL PRIVILEGES ON medical_db.* TO 'app_clinique'@'%';
FLUSH PRIVILEGES;
```

## 🚀 Démarrage

### Mode développement
```bash
npm run dev
```

### Mode production
```bash
npm start
```

L'application sera accessible sur `http://srv-web.dayc.local:3000`

### Configuration avec systemd (production)

Créer le fichier `/etc/systemd/system/clinique-app.service` :

```ini
[Unit]
Description=Clinique Sécurisée - Application Web
After=network.target mysql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/html
Environment=NODE_ENV=production
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Activer et démarrer :
```bash
sudo systemctl daemon-reload
sudo systemctl enable clinique-app
sudo systemctl start clinique-app
sudo systemctl status clinique-app
```

## 📖 Utilisation

### Connexion

1. Accéder à `https://srv-web.dayc.local`
2. Se connecter avec les identifiants du domaine `dayc.local`
3. L'utilisateur est redirigé vers son tableau de bord selon son rôle

### Modules disponibles

#### 👨‍⚕️ Module Médical (MEDECIN, ADMIN)
- Consultation et création de dossiers patients
- Gestion des épisodes médicaux (consultations, hospitalisations, opérations)
- Saisie des observations (constantes vitales)
- Gestion des traitements et prescriptions

#### 👥 Module Personnel (ADMIN, DIRECTION)
- Liste et gestion du personnel
- Consultation des badges d'accès
- Gestion des rôles et départements

#### 🚪 Module Salles (MEDECIN, SECURITE)
- Visualisation de l'état des salles (IDLE, OPERATION, CLEANING)
- Changement d'état des salles d'opération
- Enregistrement des entrées/sorties

#### 🔍 Module Audit (DIRECTION, SECURITE)
- Consultation de l'historique des actions
- Logs d'accès aux salles
- Export CSV des audits

## 🔐 Sécurité

### Mesures de sécurité implémentées

- ✅ Authentification Active Directory (LDAP)
- ✅ Sessions sécurisées avec cookies httpOnly
- ✅ Protection CSRF via express-session
- ✅ Headers de sécurité avec Helmet
- ✅ Rate limiting sur les tentatives de connexion
- ✅ Audit complet de toutes les actions critiques
- ✅ Pas de stockage de mots de passe en local
- ✅ Gestion des rôles basée sur les groupes AD

### Traçabilité

Toutes les actions sont enregistrées :
- **Connexions/déconnexions** → `personnel_db.audit_log`
- **Actions médicales** → `medical_db.audit_med`
- **Accès aux salles** → `personnel_db.presence_log`

## 📁 Structure du Projet

```
/var/www/html/
├── config/
│   ├── database.js      # Configuration MySQL
│   └── ldap.js          # Configuration LDAP/AD
├── controllers/
│   ├── authController.js
│   ├── medicalController.js
│   ├── personnelController.js
│   └── auditController.js
├── middleware/
│   └── auth.js          # Authentification et rôles
├── routes/
│   └── index.js         # Routes principales
├── services/
│   └── auditService.js  # Service d'audit
├── views/
│   ├── layout.ejs
│   ├── login.ejs
│   ├── error.ejs
│   ├── dashboard/       # Tableaux de bord par rôle
│   ├── medical/         # Vues médicales
│   ├── personnel/       # Vues personnel
│   └── audit/           # Vues audit
├── sql/
│   ├── init_personnel_db.sql
│   └── init_medical_db.sql
├── server.js
├── package.json
└── .env
```

## 🧪 Tests

### Tester la connexion LDAP
```bash
node -e "require('./config/ldap').testConnection().then(() => console.log('OK')).catch(console.error)"
```

### Tester les connexions BDD
```bash
node -e "require('./config/database').testConnections()"
```

## 🔧 Maintenance

### Consulter les logs
```bash
# Logs systemd
sudo journalctl -u clinique-app -f

# Logs applicatifs (si configurés)
tail -f /var/log/clinique-app.log
```

### Sauvegardes

Sauvegarder les bases de données quotidiennement :
```bash
mysqldump -h bdd-med-01.dayc.local -u app_clinique -p personnel_db > backup_personnel_$(date +%F).sql
mysqldump -h bdd-med-01.dayc.local -u app_clinique -p medical_db > backup_medical_$(date +%F).sql
```

### Mise à jour

```bash
cd /var/www/html
git pull  # Si utilisation de Git
npm install
sudo systemctl restart clinique-app
```

## 📊 Monitoring

### Vérifier l'état de l'application
```bash
sudo systemctl status clinique-app
curl http://localhost:3000
```

### Métriques importantes à surveiller
- Nombre de connexions actives
- Temps de réponse de la BDD
- Taux d'échec des authentifications LDAP
- Espace disque pour les logs d'audit

## ⚠️ Dépannage

### Problème : Impossible de se connecter

1. Vérifier la connectivité LDAP :
   ```bash
   ldapsearch -x -h srv-ad1.dayc.local -b "dc=dayc,dc=local"
   ```

2. Vérifier les groupes AD de l'utilisateur

3. Consulter les logs d'audit pour voir les tentatives échouées

### Problème : Erreur de connexion BDD

1. Vérifier la connectivité :
   ```bash
   mysql -h bdd-med-01.dayc.local -u app_clinique -p
   ```

2. Vérifier les permissions de l'utilisateur MySQL

### Problème : Sessions expirées

- Ajuster `maxAge` dans `server.js` (actuellement 8 heures)
- Vérifier la configuration des cookies sécurisés

## 📝 Licence

Application interne - Clinique DAYC © 2024

## 👨‍💻 Support

Pour toute assistance :
- Direction Informatique : it@dayc.local
- Documentation interne : wiki.dayc.local

---

**Note importante** : Cette application gère des données médicales sensibles. Assurez-vous de respecter les réglementations en vigueur (RGPD, hébergement de données de santé).




