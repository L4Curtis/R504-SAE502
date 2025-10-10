# ⚡ Guide de Démarrage Rapide

Ce guide vous permet de démarrer l'application rapidement pour des tests ou un environnement de développement.

## 🚀 Installation Rapide (Développement)

### 1. Prérequis

Assurez-vous d'avoir installé :
- Node.js 18+ : `node --version`
- MySQL 8+ : `mysql --version`
- Accès à un serveur Active Directory

### 2. Installation en 5 minutes

```bash
# 1. Installer les dépendances
npm install

# 2. Configurer l'environnement
cp .env.example .env
nano .env  # Modifier avec vos paramètres

# 3. Initialiser les bases de données
mysql -h votre-serveur-mysql -u root -p < sql/init_personnel_db.sql
mysql -h votre-serveur-mysql -u root -p < sql/init_medical_db.sql

# 4. Créer l'utilisateur MySQL
mysql -h votre-serveur-mysql -u root -p
```

```sql
CREATE USER 'app_clinique'@'%' IDENTIFIED BY 'votre_password';
GRANT ALL PRIVILEGES ON personnel_db.* TO 'app_clinique'@'%';
GRANT ALL PRIVILEGES ON medical_db.* TO 'app_clinique'@'%';
FLUSH PRIVILEGES;
EXIT;
```

```bash
# 5. Tester les connexions
node scripts/test-db.js
node scripts/test-ldap.js

# 6. Démarrer l'application
npm run dev
```

Accédez à `http://localhost:3000` 🎉

## 🔧 Scripts Utiles

### Générer une clé secrète
```bash
node scripts/generate-secret.js
```

### Tester la connexion LDAP
```bash
node scripts/test-ldap.js
```

### Tester la base de données
```bash
node scripts/test-db.js
```

### Créer un utilisateur
```bash
node scripts/create-admin.js Dupont Jean jean.dupont@dayc.local 1 1
```

## 🐳 Démarrage avec Docker

Si vous préférez utiliser Docker :

```bash
# 1. Construire et démarrer
docker-compose up -d

# 2. Voir les logs
docker-compose logs -f app

# 3. Arrêter
docker-compose down
```

## 📊 Configuration Minimale

### Fichier .env minimal

```env
# Serveur
NODE_ENV=development
PORT=3000
SESSION_SECRET=votre-cle-secrete-generee

# Base de données
DB_HOST=localhost
DB_USER=app_clinique
DB_PASSWORD=votre_password

# LDAP
LDAP_URL=ldap://srv-ad1.dayc.local:389
LDAP_BASE_DN=dc=dayc,dc=local
LDAP_BIND_DN=cn=app_clinique,cn=Users,dc=dayc,dc=local
LDAP_BIND_PASSWORD=password_ldap
LDAP_SEARCH_BASE=cn=Users,dc=dayc,dc=local

# Groupes AD
AD_GROUP_MED=APP_Clinique_MED
AD_GROUP_ADM=APP_Clinique_ADM
AD_GROUP_DIR=APP_Clinique_DIR
AD_GROUP_SECURITE=APP_Clinique_SECURITE
```

## ✅ Vérification Rapide

### 1. L'application démarre-t-elle ?
```bash
curl http://localhost:3000
# Doit retourner du HTML (page de login)
```

### 2. Les bases de données sont-elles accessibles ?
```bash
mysql -h localhost -u app_clinique -p -e "SHOW TABLES FROM personnel_db;"
mysql -h localhost -u app_clinique -p -e "SHOW TABLES FROM medical_db;"
```

### 3. LDAP fonctionne-t-il ?
```bash
ldapsearch -x -H ldap://srv-ad1.dayc.local:389 \
  -D "cn=app_clinique,cn=Users,dc=dayc,dc=local" \
  -W -b "dc=dayc,dc=local" "(cn=*)" | head -20
```

## 🧪 Données de Test

### Créer des rôles et départements

```sql
-- Connectez-vous à MySQL
mysql -h localhost -u app_clinique -p personnel_db

-- Insérer des rôles
INSERT INTO roles (code, libelle) VALUES
  ('MED', 'Médecin'),
  ('INF', 'Infirmier'),
  ('ADM', 'Administratif'),
  ('DIR', 'Direction'),
  ('SEC', 'Sécurité');

-- Insérer des départements
INSERT INTO departments (nom) VALUES
  ('Chirurgie'),
  ('Médecine générale'),
  ('Urgences'),
  ('Administration'),
  ('Direction');

-- Vérifier
SELECT * FROM roles;
SELECT * FROM departments;
```

### Créer un patient de test

```sql
-- Dans medical_db
mysql -h localhost -u app_clinique -p medical_db

INSERT INTO patients (ipp, nom, prenom, date_naissance, sexe, adresse, contact)
VALUES ('IPP001', 'Martin', 'Sophie', '1985-03-15', 'F', '12 rue de la Paix', '0601020304');

SELECT * FROM patients;
```

## 🔍 Dépannage Rapide

### Erreur : "Cannot connect to MySQL"
```bash
# Vérifier que MySQL tourne
sudo systemctl status mysql

# Vérifier les credentials
mysql -h localhost -u app_clinique -p

# Vérifier le fichier .env
cat .env | grep DB_
```

### Erreur : "LDAP connection failed"
```bash
# Tester la connectivité
ping srv-ad1.dayc.local

# Tester LDAP
ldapsearch -x -H ldap://srv-ad1.dayc.local:389 -b "dc=dayc,dc=local"

# Vérifier le pare-feu
sudo ufw status
```

### Erreur : "Port 3000 already in use"
```bash
# Trouver le processus
lsof -i :3000

# Tuer le processus
kill -9 <PID>

# Ou utiliser un autre port
PORT=3001 npm run dev
```

## 📱 Test de Connexion

### Compte de test AD requis

Pour tester l'application, vous avez besoin d'un compte Active Directory qui soit membre d'au moins un des groupes :
- `APP_Clinique_MED`
- `APP_Clinique_ADM`
- `APP_Clinique_DIR`
- `APP_Clinique_SECURITE`

### Créer un compte de test dans AD

Sur votre contrôleur de domaine :

```powershell
# Créer un utilisateur de test
New-ADUser -Name "Test Medecin" `
  -GivenName "Test" `
  -Surname "Medecin" `
  -SamAccountName "test.medecin" `
  -UserPrincipalName "test.medecin@dayc.local" `
  -AccountPassword (ConvertTo-SecureString "P@ssw0rd123!" -AsPlainText -Force) `
  -Enabled $true

# Ajouter au groupe
Add-ADGroupMember -Identity "APP_Clinique_MED" -Members "test.medecin"
```

Puis connectez-vous avec :
- **Username** : `test.medecin`
- **Password** : `P@ssw0rd123!`

## 🎯 Prochaines Étapes

Une fois l'application fonctionnelle en développement :

1. 📖 Lire [README.md](README.md) pour la documentation complète
2. 🔐 Consulter [SECURITY.md](SECURITY.md) pour les bonnes pratiques de sécurité
3. 🚀 Suivre [INSTALL.md](INSTALL.md) pour le déploiement en production
4. 🧪 Tester toutes les fonctionnalités
5. 📊 Configurer le monitoring et les sauvegardes

## 💡 Astuces

### Mode debug
```bash
# Afficher tous les logs
DEBUG=* npm run dev

# Logs SQL uniquement
DEBUG=mysql npm run dev
```

### Rechargement automatique
```bash
# Utiliser nodemon (installé en dev)
npm run dev

# Ou installer globalement
npm install -g nodemon
nodemon server.js
```

### Vérifier les routes
```bash
# Lister toutes les routes (à ajouter dans server.js si besoin)
npm install express-list-routes
node -e "const app = require('./server'); const listRoutes = require('express-list-routes'); listRoutes(app);"
```

## 📞 Besoin d'Aide ?

- 📚 Documentation : [README.md](README.md)
- 🔒 Sécurité : [SECURITY.md](SECURITY.md)
- 🚀 Installation production : [INSTALL.md](INSTALL.md)
- 🐛 Issues : Contactez votre administrateur système

---

**Bon développement ! 🚀**




