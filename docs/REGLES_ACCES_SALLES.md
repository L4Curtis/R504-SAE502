# 🚪 Règles d'Accès aux Salles - Guide Complet

## Vue d'ensemble

Ce document décrit les **règles d'accès aux salles** en fonction des rôles et des états des salles dans l'application de la clinique sécurisée.

---

## 📊 États des Salles

Les salles peuvent avoir 3 états différents dans la table `room_state` :

| État | Code | Description | Couleur |
|------|------|-------------|---------|
| **Libre** | `IDLE` | Salle vide, disponible | 🟢 Vert |
| **Nettoyage** | `CLEANING` | Nettoyage en cours | 🔵 Bleu |
| **Opération** | `OPERATION` | Intervention médicale en cours | 🔴 Rouge |

---

## 👥 Rôles et Accès

### 🩺 **MÉDECIN (MED)**

| État de la salle | Accès | Raison |
|------------------|-------|--------|
| **IDLE** (Libre) | ✅ **AUTORISÉ** | Peut commencer une intervention |
| **CLEANING** (Nettoyage) | ❌ **INTERDIT** | Attendre la fin du nettoyage |
| **OPERATION** (Opération) | ✅ **AUTORISÉ** | Peut rejoindre l'intervention |

**Comportement :**
- Quand un médecin entre dans une salle IDLE, elle passe automatiquement en mode OPERATION
- Les médecins peuvent accéder aux salles en OPERATION (pour assister un collègue)
- Ils NE PEUVENT PAS entrer pendant le nettoyage (risque de contamination)

---

### 🧹 **PERSONNEL D'ENTRETIEN (ENT)**

| État de la salle | Accès | Raison |
|------------------|-------|--------|
| **IDLE** (Libre) | ✅ **AUTORISÉ** | Peut démarrer le nettoyage |
| **CLEANING** (Nettoyage) | ✅ **AUTORISÉ** | Peut aider ou continuer le nettoyage |
| **OPERATION** (Opération) | ❌ **INTERDIT** | ⚠️ **SÉCURITÉ PATIENT** - Intervention en cours |

**Comportement :**
- Quand le personnel d'entretien entre dans une salle IDLE, elle passe en mode CLEANING
- Plusieurs agents d'entretien peuvent travailler ensemble dans une salle en CLEANING
- Ils NE PEUVENT JAMAIS entrer pendant une OPERATION (contrainte de sécurité absolue)

---

### 👮 **SÉCURITÉ (SEC)**

| État de la salle | Accès | Raison |
|------------------|-------|--------|
| **IDLE** (Libre) | ✅ **AUTORISÉ** | Ronde de sécurité |
| **CLEANING** (Nettoyage) | ✅ **AUTORISÉ** | Surveillance autorisée |
| **OPERATION** (Opération) | ⚠️ **CONDITIONNEL** | Uniquement en cas d'urgence |

**Comportement :**
- Accès général à toutes les salles pour surveillance
- Peut vérifier l'état sans modifier le statut
- Accès OPERATION uniquement si urgence sécurité

---

### 🏥 **ADMINISTRATEUR (ADMINISTRATEUR)**

| État de la salle | Accès | Raison |
|------------------|-------|--------|
| **IDLE** (Libre) | ✅ **AUTORISÉ** | Accès complet |
| **CLEANING** (Nettoyage) | ✅ **AUTORISÉ** | Gestion et supervision |
| **OPERATION** (Opération) | ✅ **AUTORISÉ** | Supervision autorisée |

**Comportement :**
- Accès complet à toutes les salles dans tous les états
- Peut modifier manuellement l'état des salles
- Peut forcer l'évacuation si nécessaire

---

## 🔄 Transitions d'État Automatiques

### Entrée dans une salle IDLE (Libre)

```
Personnel entre → Salle passe en nouvel état

MÉDECIN entre       →  IDLE → OPERATION
ENTRETIEN entre     →  IDLE → CLEANING
SÉCURITÉ entre      →  IDLE (reste IDLE)
ADMINISTRATEUR entre →  IDLE (reste IDLE)
```

### Sortie d'une salle

```
Dernière personne sort → Salle revient à IDLE

OPERATION avec 1 personne → personne sort → IDLE
CLEANING avec 1 personne  → personne sort → IDLE
OPERATION avec 2+ personnes → 1 sort → reste OPERATION
```

### Cas spécial : Médecin entre pendant CLEANING

```
Salle en CLEANING → MÉDECIN badge → Personnel ENT FORCÉ à sortir
                  → Salle passe en OPERATION
                  
⚠️ Priorité absolue aux interventions médicales !
```

---

## 🚨 Contrainte Principale de Sécurité

> **⚠️ RÈGLE ABSOLUE :**  
> Quand un médecin est en intervention (salle en mode OPERATION),  
> AUCUN autre personnel (sauf autres médecins) ne peut entrer.

**Raisons :**
- 🩺 **Stérilité** : Environnement stérile requis
- 👨‍⚕️ **Concentration** : Ne pas perturber l'intervention
- 🔒 **Sécurité patient** : Risque d'infection, contamination
- 📋 **Protocole médical** : Respect des normes chirurgicales

**Exceptions :**
- Autre médecin (pour assister)
- Urgence sécurité absolue (incendie, etc.)
- Administrateur avec raison valable

---

## 🔐 Vérification d'Accès avec Badge RFID

### Workflow de vérification

1. **Utilisateur scanne son badge** devant le lecteur RFID
2. **Système vérifie** :
   - ✅ Badge valide et actif ?
   - ✅ Utilisateur existe ?
   - ✅ Rôle de l'utilisateur ?
   - ✅ État actuel de la salle ?
3. **Décision d'accès** selon les règles ci-dessus
4. **Résultat** :
   - ✅ **AUTORISÉ** → Porte s'ouvre, log créé
   - ❌ **REFUSÉ** → Porte reste fermée, log créé avec raison

### Messages de refus

| Raison | Message affiché |
|--------|----------------|
| Salle OPERATION pour ENT | "Intervention médicale en cours - Accès interdit pour sécurité patient" |
| Salle CLEANING pour MED | "Nettoyage en cours - Attendre la fin du nettoyage" |
| Badge invalide | "Badge non reconnu ou désactivé" |
| Badge expiré | "Badge révoqué - Contacter l'administrateur" |

---

## 📋 Tableau Récapitulatif Complet

|  | 🟢 IDLE | 🔵 CLEANING | 🔴 OPERATION |
|---|---------|-------------|--------------|
| **🩺 MÉDECIN** | ✅ Oui | ❌ Non | ✅ Oui |
| **🧹 ENTRETIEN** | ✅ Oui | ✅ Oui | ❌ Non |
| **👮 SÉCURITÉ** | ✅ Oui | ✅ Oui | ⚠️ Urgence |
| **🏥 ADMIN** | ✅ Oui | ✅ Oui | ✅ Oui |

**Légende :**
- ✅ Oui = Accès autorisé sans restriction
- ❌ Non = Accès refusé systématiquement
- ⚠️ Urgence = Accès uniquement en cas d'urgence

---

## 🔧 Implémentation Technique

### Fichier : `controllers/entretienController.js`

```javascript
// Personnel d'entretien
const allowedModes = ['IDLE', 'CLEANING'];
const access = allowedModes.includes(room.mode);
```

### Fichier : `badgeuse.py` (système RFID)

```python
# Vérification du rôle et de l'état de la salle
if role_code == 'ENT' and room_mode == 'OPERATION':
    return 'denied'  # Accès refusé
elif role_code == 'ENT' and room_mode in ['IDLE', 'CLEANING']:
    return 'authorized'  # Accès autorisé
```

---

## 🎯 Exemples Pratiques

### Exemple 1 : Agent d'entretien veut nettoyer

```
Salle : OP1
État : IDLE (Libre)
Agent : Yanis Gangnant (Badge 93AA8013, Rôle: ENT)

Action : Yanis scanne son badge
Résultat : ✅ AUTORISÉ
         → Porte s'ouvre
         → Salle passe en CLEANING
         → Log créé : "Yanis Gangnant - Entrée salle OP1"
```

### Exemple 2 : Agent d'entretien tente d'entrer pendant opération

```
Salle : OP1
État : OPERATION (Médecin en intervention)
Agent : Yanis Gangnant (Badge 93AA8013, Rôle: ENT)

Action : Yanis scanne son badge
Résultat : ❌ REFUSÉ
         → Porte reste fermée
         → Message : "Intervention médicale en cours"
         → Log créé : "Yanis Gangnant - Accès refusé OP1 (OPERATION)"
```

### Exemple 3 : Plusieurs agents d'entretien

```
Salle : OP1
État : CLEANING (Agent 1 déjà à l'intérieur)
Agent 2 : Marie Dupont (Badge 12AB34CD, Rôle: ENT)

Action : Marie scanne son badge
Résultat : ✅ AUTORISÉ
         → Porte s'ouvre
         → Salle reste en CLEANING
         → Les deux agents peuvent travailler ensemble
```

### Exemple 4 : Médecin prioritaire

```
Salle : OP1
État : CLEANING (2 agents d'entretien à l'intérieur)
Médecin : Dr. Lucas Colin (Badge 69A44183, Rôle: MED)

Action : Dr. Colin scanne son badge
Résultat : ✅ AUTORISÉ
         → Les agents d'entretien sont AUTOMATIQUEMENT sortis
         → Salle passe en OPERATION
         → Priorité absolue aux interventions médicales
```

---

## 🔍 Vérification et Tests

### Test 1 : Personnel d'entretien - Salle libre

```bash
curl -X POST http://srv-web.dayc.local:3000/api/entretien/check-access \
  -H "Content-Type: application/json" \
  -d '{"roomId": 2, "badgeUid": "93AA8013"}'

# Résultat attendu : {"access": true, "reason": "Salle libre - Accès autorisé pour nettoyage"}
```

### Test 2 : Personnel d'entretien - Salle en nettoyage

```bash
curl -X POST http://srv-web.dayc.local:3000/api/entretien/check-access \
  -H "Content-Type: application/json" \
  -d '{"roomId": 2, "badgeUid": "93AA8013"}'

# Résultat attendu : {"access": true, "reason": "Salle en cours de nettoyage - Accès autorisé"}
```

### Test 3 : Personnel d'entretien - Salle en opération

```bash
curl -X POST http://srv-web.dayc.local:3000/api/entretien/check-access \
  -H "Content-Type: application/json" \
  -d '{"roomId": 2, "badgeUid": "93AA8013"}'

# Résultat attendu : {"access": false, "reason": "Intervention médicale en cours"}
```

---

## 📞 Support

Pour toute question sur les règles d'accès :
- **Administrateur Système** : Modifications des règles
- **Direction** : Validation des protocoles
- **Médecin Chef** : Questions sur les protocoles médicaux

---

**Version :** 2.0  
**Dernière mise à jour :** 10/10/2025  
**Statut :** Règles corrigées - Personnel d'entretien peut accéder aux salles en CLEANING


