# 🔐 Système de Rôles et Permissions

## Vue d'ensemble

L'application clinique utilise **5 rôles** basés sur les groupes Active Directory :

| Rôle | Groupe AD | Badge | Accès |
|------|-----------|-------|-------|
| 👑 **ADMINISTRATEUR** | `APP_Clinique_Administrateur` | 🔴 ROUGE | **TOUT** |
| 👨‍⚕️ **MEDECIN** | `APP_Clinique_MED` | 🔵 BLEU | Patients, Salles |
| 👔 **ADMIN** | `APP_Clinique_ADM` | 🔵 BLEU | Personnel, Patients |
| 📊 **DIRECTION** | `APP_Clinique_DIR` | 🔵 BLEU | Audits, Personnel |
| 🛡️ **SECURITE** | `APP_Clinique_SECURITE` | 🔵 BLEU | Audit Personnel, Salles |

## 📋 Détail des Permissions

### 👑 ADMINISTRATEUR (Super Admin)

**Accès complet à TOUT** :
- ✅ Tous les dossiers patients
- ✅ Gestion du personnel
- ✅ **Contrôle total des salles (créer, modifier, supprimer)**
- ✅ Tous les audits (médical + personnel)
- ✅ Logs d'accès complets
- ✅ Exports CSV
- ✅ Paramètres système (futur)

**Pages accessibles** :
- `/medical/patients` - Tous les patients
- `/personnel/users` - Gestion personnel
- `/personnel/rooms` - **Contrôle complet salles (CRUD)**
- `/personnel/access-log` - Logs d'accès
- `/audit/personnel` - Audit personnel
- `/audit/medical` - Audit médical
- `/audit/export` - Exports

---

### 👨‍⚕️ MEDECIN

**Accès médical** :
- ✅ Consulter les dossiers patients
- ✅ Ajouter/modifier des patients
- ✅ Voir/modifier l'état des salles
- ❌ Pas d'accès aux audits
- ❌ Pas d'accès à la gestion du personnel

**Pages accessibles** :
- `/medical/patients`
- `/medical/patients/:id`
- `/medical/add-patient`
- `/personnel/rooms`

---

### 👔 ADMIN (Administratif)

**Accès administratif** :
- ✅ Consulter les dossiers patients
- ✅ Gérer le personnel (utilisateurs)
- ✅ Voir/modifier l'état des salles
- ❌ Pas de création/suppression de salles
- ❌ Pas d'accès aux audits médicaux
- ❌ Pas d'accès aux audits personnel

**Pages accessibles** :
- `/medical/patients`
- `/personnel/users`
- `/personnel/users/:id`
- `/personnel/rooms` (changement d'état uniquement)

---

### 📊 DIRECTION

**Accès supervision** :
- ✅ Consulter le personnel
- ✅ Audit personnel complet
- ✅ **Audit médical complet** (sensible)
- ✅ Logs d'accès
- ✅ Exports CSV
- ❌ Pas de modification des dossiers patients
- ❌ Pas de contrôle des salles

**Pages accessibles** :
- `/personnel/users`
- `/audit/personnel`
- `/audit/medical` ⚠️
- `/personnel/access-log`
- `/audit/export`

---

### 🛡️ SECURITE

**Accès sécurité** :
- ✅ Audit personnel (entrées/sorties)
- ✅ Logs d'accès complets
- ✅ Contrôle des salles
- ✅ Exports audits personnel
- ❌ Pas d'accès aux dossiers patients
- ❌ Pas d'accès aux audits médicaux

**Pages accessibles** :
- `/personnel/rooms`
- `/personnel/access-log`
- `/audit/personnel`
- `/audit/export?type=personnel`

---

## 🔄 Multi-Rôles

**Un utilisateur peut avoir plusieurs rôles** en étant membre de plusieurs groupes AD.

**Exemple** : Un médecin-chef peut être à la fois :
- `APP_Clinique_MED` → MEDECIN
- `APP_Clinique_DIR` → DIRECTION

**Accès combiné** :
- Patients + Salles (via MEDECIN)
- Audits médicaux (via DIRECTION)

**Affichage** :
- Badge : `MEDECIN` `DIRECTION`
- Menu : Cumul de tous les accès

---

## 🚪 Contrôle d'Accès

### Comment ça fonctionne ?

1. **Connexion LDAP** :
   ```javascript
   Utilisateur → LDAP → Groupes AD → Rôles
   ```

2. **Middleware** :
   ```javascript
   requireRole('MEDECIN', 'ADMIN')
   // Autorise MEDECIN OU ADMIN
   // ADMINISTRATEUR autorisé automatiquement
   ```

3. **Session** :
   ```javascript
   req.session.user = {
     username: 'med1',
     roles: ['MEDECIN'],
     displayName: 'Med 1'
   }
   ```

### Hiérarchie des Rôles

```
ADMINISTRATEUR (accès à TOUT)
    ↓
DIRECTION (audits + supervision)
    ↓
MEDECIN / ADMIN (opérationnel)
    ↓
SECURITE (surveillance)
```

---

## 🔧 Configuration Active Directory

### Créer les Groupes

Sur le contrôleur de domaine (`srv-ad1.dayc.local`) :

```powershell
# Administrateur (Super Admin)
New-ADGroup -Name "APP_Clinique_Administrateur" -GroupScope Global -GroupCategory Security -Path "OU=Services,DC=DAYC,DC=local"

# Médecin
New-ADGroup -Name "APP_Clinique_MED" -GroupScope Global -GroupCategory Security -Path "OU=Services,DC=DAYC,DC=local"

# Admin (Administratif)
New-ADGroup -Name "APP_Clinique_ADM" -GroupScope Global -GroupCategory Security -Path "OU=Services,DC=DAYC,DC=local"

# Direction
New-ADGroup -Name "APP_Clinique_DIR" -GroupScope Global -GroupCategory Security -Path "OU=Services,DC=DAYC,DC=local"

# Sécurité
New-ADGroup -Name "APP_Clinique_SECURITE" -GroupScope Global -GroupCategory Security -Path "OU=Services,DC=DAYC,DC=local"
```

### Ajouter des Utilisateurs

```powershell
# Exemple : Ajouter un médecin
Add-ADGroupMember -Identity "APP_Clinique_MED" -Members "med1"

# Exemple : Ajouter un médecin-chef (multi-rôles)
Add-ADGroupMember -Identity "APP_Clinique_MED" -Members "medchef"
Add-ADGroupMember -Identity "APP_Clinique_DIR" -Members "medchef"

# Exemple : Ajouter un administrateur
Add-ADGroupMember -Identity "APP_Clinique_Administrateur" -Members "admin.clinique"
```

---

## 📊 Traçabilité (Audit)

### Qui est tracé ?

**TOUS les utilisateurs** sont tracés, y compris les administrateurs.

### Qu'est-ce qui est tracé ?

| Action | Table | Visible par |
|--------|-------|-------------|
| Consultation patient | `audit_medical` | DIRECTION, ADMIN |
| Modification patient | `audit_medical` | DIRECTION, ADMIN |
| Accès salle | `presence_log` | SECURITE, ADMIN |
| Changement état salle | `audit_personnel` | SECURITE, ADMIN |
| Consultation audit | `audit_personnel` | SECURITE, ADMIN |

### Logs

Tous les logs incluent :
- **Qui** : `user_id`
- **Quand** : `timestamp`
- **Quoi** : `action`
- **Où** : `ip_address`
- **Résultat** : `result` (SUCCESS/DENIED/ERROR)

---

## 🛡️ Sécurité

### Principe du moindre privilège

Chaque rôle a **uniquement** les permissions nécessaires à sa fonction.

### Bonnes pratiques

1. ✅ **Ne donner le rôle ADMINISTRATEUR qu'à 1-2 personnes de confiance**
2. ✅ **Utiliser des mots de passe forts** (12+ caractères)
3. ✅ **Changer régulièrement les mots de passe**
4. ✅ **Consulter régulièrement les audits**
5. ✅ **Retirer les accès des anciens employés**
6. ✅ **Ne pas partager les comptes**

### En cas de compromission

```powershell
# Désactiver immédiatement l'utilisateur
Disable-ADAccount -Identity "nom.utilisateur"

# Retirer de tous les groupes
Get-ADUser "nom.utilisateur" | Get-ADGroup | Remove-ADGroupMember -Members "nom.utilisateur"

# Consulter les audits
# → Voir docs/AUDIT.md
```

---

## 📚 Voir aussi

- [CREATE_ADMIN.md](CREATE_ADMIN.md) - Créer un administrateur
- [SECURITY.md](../SECURITY.md) - Sécurité générale
- [README.md](../README.md) - Documentation principale

