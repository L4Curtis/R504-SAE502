# 🧹 Personnel d'Entretien - Guide

## Vue d'ensemble

Le rôle **ENTRETIEN** est destiné au personnel d'entretien (femmes de ménage, agents de nettoyage, etc.) qui a besoin d'accéder aux salles pour le nettoyage tout en respectant les contraintes de sécurité médicale.

## 🎯 Fonctionnalités

### ✅ Accès Autorisé

Le personnel d'entretien peut :
- **Visualiser l'état de toutes les salles** en temps réel
- **Vérifier son accès** à une salle avant d'y entrer
- **Démarrer le nettoyage** d'une salle libre
- **Terminer le nettoyage** et libérer la salle
- **Voir l'historique** de ses vérifications d'accès

### 🔒 Règles de Sécurité

#### États des Salles

| État | Code | Description | Accès Entretien |
|------|------|-------------|-----------------|
| **LIBRE** | `IDLE` | Salle disponible, aucune activité | ✅ **AUTORISÉ** |
| **NETTOYAGE** | `CLEANING` | Nettoyage en cours | ✅ **AUTORISÉ** |
| **OPÉRATION** | `OPERATION` | Intervention médicale en cours | ❌ **INTERDIT** |

#### Principe de Base

> ⚠️ **Le personnel d'entretien NE PEUT JAMAIS entrer dans une salle en intervention médicale (état OPERATION)**

Cette règle est **ABSOLUE** pour des raisons de :
- **Sécurité des patients** (environnement stérile)
- **Confidentialité médicale**
- **Non-interruption des soins**

> ✅ **Le personnel d'entretien PEUT entrer dans une salle en NETTOYAGE**

Plusieurs agents d'entretien peuvent travailler ensemble dans une même salle pour :
- **Collaboration** : Travail d'équipe plus efficace
- **Formation** : Mentorat des nouveaux agents
- **Urgence** : Nettoyage rapide après incident

## 📋 Configuration

### 1. Groupe Active Directory

Créer le groupe AD suivant :
```
Nom du groupe : APP_Clinique_PERSONNELENTRETIENT
OU : Services
Type : Global - Sécurité
```

### 2. Variables d'Environnement

Ajouter dans le fichier `.env` :
```bash
AD_GROUP_ENTRETIEN=APP_Clinique_PERSONNELENTRETIENT
```

### 3. Rôle en Base de Données

Le rôle est automatiquement créé avec le code `ENT` :
```sql
INSERT INTO personnel_db.roles (code, libelle) VALUES ('ENT', 'Entretien');
```

### 4. Attribution des Badges

Les administrateurs peuvent attribuer des badges d'accès au personnel d'entretien via :
- **Interface Web** : Menu Personnel → Badge
- **Base de données** : Table `personnel_db.access_badges`

## 🖥️ Interface Utilisateur

### Dashboard Entretien

Lors de la connexion, le personnel d'entretien accède à un dashboard dédié (`/dashboard`) qui affiche :

#### 1. État des Salles en Temps Réel

Affichage visuel avec :
- 🟢 **Carte verte** = Salle LIBRE (accès autorisé)
- 🔴 **Carte rouge** = Salle OCCUPÉE ou en NETTOYAGE (accès interdit)
- **Rafraîchissement automatique** toutes les 10 secondes

#### 2. Vérification d'Accès

Formulaire permettant de :
- Sélectionner une salle
- Scanner son badge (optionnel)
- Vérifier si l'accès est autorisé

#### 3. Historique des Vérifications

Liste des 5 dernières vérifications avec :
- Heure
- Salle consultée
- Résultat (Autorisé/Refusé)
- Raison du refus

## 🔌 API Endpoints

### Vérifier l'Accès à une Salle

```http
POST /api/entretien/check-access
Content-Type: application/json

{
  "roomId": 2,
  "badgeUid": "ABC123" // optionnel
}
```

**Réponse si AUTORISÉ (salle libre) :**
```json
{
  "access": true,
  "room": {
    "id": 2,
    "code": "OP1",
    "mode": "IDLE"
  },
  "reason": "Salle libre - Accès autorisé pour nettoyage"
}
```

**Réponse si AUTORISÉ (salle en nettoyage) :**
```json
{
  "access": true,
  "room": {
    "id": 2,
    "code": "OP1",
    "mode": "CLEANING"
  },
  "reason": "Salle en cours de nettoyage - Accès autorisé"
}
```

**Réponse si REFUSÉ (intervention en cours) :**
```json
{
  "access": false,
  "room": {
    "id": 2,
    "code": "OP1",
    "mode": "OPERATION"
  },
  "reason": "Salle occupée - Intervention médicale en cours (accès interdit pour sécurité patient)"
}
```

### Démarrer le Nettoyage

```http
POST /api/entretien/start-cleaning
Content-Type: application/json

{
  "roomId": 2
}
```

**Réponse :**
```json
{
  "success": true,
  "message": "Nettoyage de la salle OP1 démarré",
  "room": {
    "id": 2,
    "code": "OP1",
    "mode": "CLEANING"
  }
}
```

### Terminer le Nettoyage

```http
POST /api/entretien/end-cleaning
Content-Type: application/json

{
  "roomId": 2
}
```

**Réponse :**
```json
{
  "success": true,
  "message": "Nettoyage de la salle OP1 terminé",
  "room": {
    "id": 2,
    "code": "OP1",
    "mode": "IDLE"
  }
}
```

### Récupérer l'État des Salles

```http
GET /api/personnel/rooms/state
```

**Réponse :**
```json
[
  {
    "id": 2,
    "code": "OP1",
    "mode": "IDLE",
    "set_at": "2025-10-09T12:00:00.000Z",
    "set_by_nom": "LEMIEUX",
    "set_by_prenom": "Curtis"
  },
  {
    "id": 3,
    "code": "CONSULTATION1",
    "mode": "OPERATION",
    "set_at": "2025-10-09T11:30:00.000Z",
    "set_by_nom": "MARTIN",
    "set_by_prenom": "Julie"
  }
]
```

## 📊 Audit & Traçabilité

Toutes les actions du personnel d'entretien sont loguées dans `personnel_db.audit_log` :

| Action | Description |
|--------|-------------|
| `ENTRETIEN_ACCESS_CHECK` | Vérification d'accès à une salle |
| `CLEANING_START` | Début du nettoyage d'une salle |
| `CLEANING_END` | Fin du nettoyage d'une salle |
| `BADGE_CHECK` | Vérification de badge (si fourni) |

### Consultation des Logs

Les administrateurs peuvent consulter les logs via :
- **Interface Web** : Menu Audit → Audit Personnel
- **Export CSV** : Menu Audit → Exporter

## 🔐 Gestion des Badges

### Attribution d'un Badge

**Par l'Administrateur** (via interface web) :
1. Menu **Personnel** → **Liste du personnel**
2. Cliquer sur **Badge** pour l'utilisateur concerné
3. Renseigner le **Badge UID** (identifiant unique)
4. Cliquer sur **Créer un badge**

**Par SQL** (si nécessaire) :
```sql
INSERT INTO personnel_db.access_badges (user_id, badge_uid, statut)
VALUES (3, 'BADGE_ENT_001', 'actif');
```

### Révocation d'un Badge

**Via interface web** :
1. Menu **Personnel** → Utilisateur → **Badge**
2. Cliquer sur **Révoquer** pour le badge concerné

**Par SQL** :
```sql
UPDATE personnel_db.access_badges 
SET statut = 'desactive', revoked_at = NOW()
WHERE id = 5;
```

### Statuts de Badge

| Statut | Description |
|--------|-------------|
| `actif` | Badge valide et utilisable |
| `desactive` | Badge révoqué, non utilisable |

## 🚀 Workflow Type

### Scénario : Nettoyage d'une Salle d'Opération

1. **Connexion** : L'agent se connecte avec ses identifiants AD
2. **Consultation** : Le dashboard affiche les salles en temps réel
3. **Vérification** : L'agent sélectionne la salle OP1 et vérifie l'accès
   - Si **OCCUPÉE** → Message : "Salle occupée - Intervention en cours" ❌
   - Si **LIBRE** → Message : "Accès autorisé" ✅
4. **Entrée** : L'agent entre dans la salle (peut badger physiquement)
5. **Nettoyage** : L'état passe automatiquement à NETTOYAGE
6. **Fin** : Une fois terminé, l'agent termine le nettoyage
7. **Libération** : La salle repasse en état LIBRE

## ⚙️ Configuration Avancée

### Modifier les Règles d'Accès

Pour autoriser l'accès en mode PREPARATION par exemple :

```javascript
// controllers/entretienController.js
const allowedModes = ['IDLE', 'PREPARATION']; // Ajouter PREPARATION
```

### Désactiver la Vérification Badge

Si les badges physiques ne sont pas encore déployés :

```javascript
// controllers/entretienController.js
// Commenter ou supprimer la section de vérification badge
/*
if (badgeUid) {
  // ... vérification badge
}
*/
```

### Intégration avec Système de Badges RFID

Pour connecter des lecteurs RFID physiques :

1. Le lecteur RFID envoie le UID du badge à l'API :
```bash
curl -X POST http://srv-web.dayc.local:3000/api/entretien/check-access \
  -H "Content-Type: application/json" \
  -d '{"roomId": 2, "badgeUid": "RFID_001"}'
```

2. L'API retourne `access: true/false`
3. Le système d'accès physique ouvre/refuse la porte

## 📞 Support

### Erreurs Courantes

| Erreur | Cause | Solution |
|--------|-------|----------|
| "Badge non reconnu" | Badge UID invalide | Vérifier le badge dans la liste du personnel |
| "Badge désactivé" | Badge révoqué | Contacter l'administrateur pour réactivation |
| "Salle occupée" | Intervention en cours | Attendre la fin de l'intervention |
| "Salle déjà en nettoyage" | Collègue en train de nettoyer | Coordonner avec l'équipe |

### Contact

Pour toute question ou problème :
- **Administrateur Système** : Gestion des badges et accès
- **Direction** : Modifications des règles d'accès
- **Support Technique** : Problèmes de connexion ou bugs

---

**Version :** 1.0  
**Dernière mise à jour :** 09/10/2025


