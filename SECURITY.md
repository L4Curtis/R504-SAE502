# 🔐 Guide de Sécurité - Clinique Sécurisée

Documentation des mesures de sécurité implémentées et recommandations.

## 🛡️ Mesures de Sécurité Implémentées

### 1. Authentification et Sessions

#### Authentification Active Directory
- ✅ Authentification centralisée via LDAP/Active Directory
- ✅ Aucun mot de passe stocké localement
- ✅ Vérification des groupes AD pour les permissions
- ✅ Rate limiting sur les tentatives de connexion (5 max / 15 min)

#### Gestion des Sessions
```javascript
// Configuration dans server.js
session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: true,           // HTTPS uniquement en production
    httpOnly: true,         // Pas d'accès JavaScript
    maxAge: 8 * 60 * 60 * 1000  // 8 heures
  }
})
```

**Recommandations :**
- Utiliser HTTPS en production (secure: true)
- Régénérer SESSION_SECRET régulièrement
- Configurer une durée de session adaptée

### 2. Sécurité des Headers HTTP

Protection via Helmet.js :

```javascript
helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
      fontSrc: ["'self'", "https://cdn.jsdelivr.net"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
})
```

Headers de sécurité activés :
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security` (HSTS)
- Content Security Policy (CSP)

### 3. Protection contre les Attaques

#### SQL Injection
- ✅ Utilisation de requêtes préparées (MySQL2 placeholders)
- ✅ Aucune concaténation de strings SQL

```javascript
// ✅ BON
await pool.query('SELECT * FROM users WHERE id = ?', [userId]);

// ❌ MAUVAIS
await pool.query(`SELECT * FROM users WHERE id = ${userId}`);
```

#### XSS (Cross-Site Scripting)
- ✅ EJS échappe automatiquement les variables avec `<%= %>`
- ✅ CSP configuré pour bloquer les scripts inline non autorisés
- ✅ Validation des entrées utilisateur

#### CSRF (Cross-Site Request Forgery)
- ✅ Sessions avec cookies httpOnly
- ✅ Vérification de l'origine des requêtes
- ✅ Token de session unique par utilisateur

#### Rate Limiting
```javascript
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 5,                     // 5 tentatives max
  message: 'Trop de tentatives de connexion'
});
```

### 4. Sécurité de la Base de Données

#### Permissions MySQL
```sql
-- Utilisateur applicatif avec permissions minimales
GRANT SELECT, INSERT, UPDATE, DELETE ON personnel_db.* TO 'app_clinique'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON medical_db.* TO 'app_clinique'@'%';

-- Pas de DROP, CREATE, ALTER
-- Pas d'accès root depuis l'application
```

#### Connexions Sécurisées
- ✅ Pool de connexions avec limite
- ✅ Timeout configuré
- ✅ Chiffrement des communications (si SSL activé)

**Recommandation** : Activer SSL/TLS pour MySQL
```javascript
const pool = mysql.createPool({
  // ...
  ssl: {
    ca: fs.readFileSync('/path/to/ca-cert.pem'),
  }
});
```

### 5. Audit et Traçabilité

#### Logs d'Audit
Toutes les actions sont tracées :

**Audit Personnel** (`personnel_db.audit_log`)
- Connexions/déconnexions
- Changements d'état des salles
- Accès aux fonctionnalités

**Audit Médical** (`medical_db.audit_med`)
- Consultation de dossiers patients
- Création/modification de données médicales
- Suppression de données

**Présences** (`personnel_db.presence_log`)
- Entrées/sorties des salles
- Durée de présence
- Résultat (autorisé/refusé)

#### Exemple d'enregistrement
```javascript
await auditService.logPersonnelAction(
  userId,        // Qui
  'LOGIN',       // Quoi
  username,      // Sur quoi
  'SUCCESS',     // Résultat
  req.ip         // D'où
);
```

### 6. Contrôle d'Accès (RBAC)

#### Middleware de vérification des rôles
```javascript
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const userRoles = req.session.user.roles || [];
    const hasRole = allowedRoles.some(role => userRoles.includes(role));
    
    if (!hasRole) {
      return res.status(403).render('error', {
        error: 'Accès refusé'
      });
    }
    next();
  };
}
```

#### Matrice de permissions

| Fonctionnalité | MEDECIN | ADMIN | DIRECTION | SECURITE |
|----------------|---------|-------|-----------|----------|
| Dossiers médicaux | ✅ R/W | ✅ R/W | ❌ | ❌ |
| Gestion personnel | ❌ | ✅ R/W | ✅ R | ❌ |
| Salles d'opération | ✅ R/W | ✅ R | ❌ | ✅ R/W |
| Audit personnel | ❌ | ❌ | ✅ R | ✅ R |
| Audit médical | ❌ | ❌ | ✅ R | ❌ |
| Export logs | ❌ | ❌ | ✅ | ✅ |

## 🚨 Bonnes Pratiques

### 1. Gestion des Secrets

#### Variables d'environnement
```bash
# .env - NE JAMAIS COMMITER CE FICHIER
SESSION_SECRET=$(openssl rand -base64 32)
DB_PASSWORD=utilisez_un_mot_de_passe_fort
LDAP_BIND_PASSWORD=utilisez_un_mot_de_passe_fort
```

#### Protection du fichier .env
```bash
chmod 600 /var/www/html/.env
chown www-data:www-data /var/www/html/.env
```

### 2. Mises à Jour

#### Dépendances Node.js
```bash
# Vérifier les vulnérabilités
npm audit

# Corriger automatiquement
npm audit fix

# Mettre à jour les packages
npm update
```

#### Système
```bash
# Ubuntu/Debian
sudo apt update
sudo apt upgrade

# Redémarrer l'application
sudo systemctl restart clinique-app
```

### 3. Sauvegardes Sécurisées

#### Chiffrer les sauvegardes
```bash
#!/bin/bash
# Backup chiffré
mysqldump -h bdd-med-01.dayc.local personnel_db | \
  gpg --encrypt --recipient admin@dayc.local > \
  /backup/personnel_$(date +%F).sql.gpg
```

#### Stockage hors site
- Copier les backups sur un serveur distant
- Utiliser rsync avec SSH
- Tester régulièrement la restauration

### 4. Monitoring

#### Logs à surveiller
```bash
# Tentatives de connexion échouées
sudo journalctl -u clinique-app | grep "LOGIN_FAILED"

# Erreurs applicatives
sudo journalctl -u clinique-app -p err

# Accès refusés (403)
sudo grep "403" /var/log/nginx/clinique-access.log
```

#### Alertes à configurer
- Nombre anormal de tentatives de connexion
- Erreurs répétées de connexion BDD
- Erreurs LDAP
- Espace disque faible
- Utilisation CPU/RAM élevée

### 5. Réseau et Firewall

#### Configuration pfSense (géré séparément)
L'application ne gère PAS la sécurité réseau. Cela doit être fait au niveau pfSense :
- Segmentation VLAN
- Règles de pare-feu
- VPN d'accès distant
- IDS/IPS

#### Recommandations réseau
- Isoler le serveur web dans un VLAN dédié
- Autoriser uniquement les flux nécessaires :
  - Port 80/443 depuis VLAN utilisateurs
  - Port 3306 vers serveur BDD
  - Port 389 vers Active Directory
- Bloquer tout le reste

### 6. Conformité et Réglementations

#### RGPD
- ✅ Traçabilité des accès aux données
- ✅ Logs d'audit complets
- ✅ Droit d'accès aux données
- ⚠️ Implémenter la suppression/anonymisation sur demande

#### Hébergement de Données de Santé (HDS)
Si soumis à la certification HDS :
- Chiffrement des données au repos
- Chiffrement en transit (TLS)
- Gestion des habilitations
- Traçabilité complète
- Plan de continuité d'activité
- Procédures de sauvegarde/restauration

#### Données sensibles
Les données médicales sont dans `medical_db` :
- ⚠️ Considérer le chiffrement au niveau colonnes sensibles
- ⚠️ Pseudonymisation pour les données de test
- ⚠️ Durée de rétention définie

## 🔴 Checklist de Sécurité Production

Avant la mise en production, vérifier :

### Configuration
- [ ] SESSION_SECRET généré aléatoirement (>32 caractères)
- [ ] Mots de passe BDD forts et uniques
- [ ] Mot de passe LDAP bind sécurisé
- [ ] NODE_ENV=production
- [ ] HTTPS activé avec certificat valide
- [ ] CSP correctement configuré

### Système
- [ ] Pare-feu configuré (UFW/iptables)
- [ ] Permissions fichiers correctes (640 pour .env)
- [ ] Service systemd avec restrictions de sécurité
- [ ] Logs rotationnés (logrotate)
- [ ] Sauvegardes automatiques configurées

### Application
- [ ] npm audit sans vulnérabilités critiques
- [ ] Rate limiting activé
- [ ] Headers de sécurité (Helmet)
- [ ] Validation des entrées utilisateur
- [ ] Audit et logs fonctionnels

### Réseau
- [ ] Segmentation VLAN correcte
- [ ] Règles firewall pfSense validées
- [ ] Accès limité au strict nécessaire
- [ ] VPN pour accès distant

### Documentation
- [ ] Procédures de sauvegarde documentées
- [ ] Plan de reprise d'activité
- [ ] Procédure d'incident de sécurité
- [ ] Contacts d'urgence définis

## 📞 Incidents de Sécurité

### Procédure en cas de compromission

1. **Isolement immédiat**
   ```bash
   sudo systemctl stop clinique-app
   sudo ufw deny from any to any
   ```

2. **Préservation des preuves**
   ```bash
   sudo journalctl -u clinique-app > /tmp/incident_$(date +%F_%H%M).log
   mysqldump -h bdd-med-01.dayc.local audit_log > /tmp/audit_$(date +%F_%H%M).sql
   ```

3. **Analyse**
   - Identifier le vecteur d'attaque
   - Évaluer l'étendue de la compromission
   - Déterminer les données affectées

4. **Remédiation**
   - Corriger la vulnérabilité
   - Changer tous les mots de passe
   - Révoquer les sessions actives
   - Mettre à jour les dépendances

5. **Communication**
   - Informer la direction
   - Notifier les utilisateurs si nécessaire
   - Déclarer à la CNIL si données personnelles affectées

### Contacts d'urgence
- Direction Informatique : it@dayc.local
- RSSI : rssi@dayc.local
- Direction : direction@dayc.local

---

**Note** : Ce document doit être régulièrement mis à jour en fonction des évolutions de l'application et des menaces identifiées.




