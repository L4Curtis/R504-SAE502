# 🏥 Gestion des Salles

## Vue d'ensemble

Le système de gestion des salles permet de :
- **Visualiser** l'état de toutes les salles en temps réel
- **Changer l'état** des salles (LIBRE/OPÉRATION/NETTOYAGE)
- **Créer** de nouvelles salles (ADMINISTRATEUR uniquement)
- **Supprimer** des salles (ADMINISTRATEUR uniquement)

## 🔐 Permissions

| Action | 👑 ADMIN | 👨‍⚕️ MEDECIN | 👔 ADMIN | 🛡️ SECURITE |
|--------|----------|--------------|----------|-------------|
| Voir état | ✅ | ✅ | ✅ | ✅ |
| Changer état | ✅ | ✅ | ✅ | ✅ |
| Créer salle | ✅ | ❌ | ❌ | ❌ |
| Supprimer salle | ✅ | ❌ | ❌ | ❌ |

## 📊 États des Salles

### 🟢 IDLE (LIBRE)
- La salle est disponible
- Peut être utilisée immédiatement
- Badge vert

### 🔴 OPERATION (OPÉRATION)
- Salle occupée pour une opération
- Ne pas déranger
- Badge rouge

### 🟡 CLEANING (NETTOYAGE)
- Salle en cours de nettoyage
- Non disponible temporairement
- Badge jaune

## 📖 Guide Utilisateur

### Voir l'État des Salles

1. Se connecter à l'application
2. Naviguer vers **Salles** dans le menu
3. Voir la liste de toutes les salles avec :
   - Code de la salle
   - État actuel
   - Heure du dernier changement
   - Personne qui a changé l'état

### Changer l'État d'une Salle

**Rôles autorisés** : ADMINISTRATEUR, MEDECIN, ADMIN, SECURITE

1. Aller sur `/personnel/rooms`
2. Sous chaque salle, cliquer sur le bouton correspondant :
   - **LIBRE** (vert) - Marquer la salle comme disponible
   - **OPÉRATION** (rouge) - Marquer la salle en opération
   - **NETTOYAGE** (jaune) - Marquer la salle en nettoyage
3. Confirmer l'action
4. La page se recharge automatiquement

### Créer une Nouvelle Salle

**Rôle requis** : ADMINISTRATEUR uniquement

1. Aller sur `/personnel/rooms`
2. Cliquer sur **"Ajouter une salle"** (bouton en haut à droite)
3. Dans le formulaire :
   - **Code de la salle** : Entrer un nom unique (ex: OP4, CONSULTATION_3)
     - Pas d'espaces
     - Sera automatiquement converti en MAJUSCULES
   - **État initial** : Choisir LIBRE, OPÉRATION ou NETTOYAGE
4. Cliquer sur **"Créer"**
5. La salle apparaît immédiatement dans la liste

**Exemples de codes** :
- ✅ `OP4` → Salle d'opération 4
- ✅ `CONSULTATION_3` → Salle de consultation 3
- ✅ `URGENCES_2` → Urgences 2
- ✅ `SCANNER` → Scanner
- ✅ `IRM_1` → IRM 1
- ✅ `REANIMATION_A` → Réanimation A
- ❌ `Salle 4` → Éviter les espaces

### Supprimer une Salle

**Rôle requis** : ADMINISTRATEUR uniquement

⚠️ **ATTENTION** : Cette action est irréversible !

1. Aller sur `/personnel/rooms`
2. Sous la salle à supprimer, cliquer sur **"Supprimer"** (bouton rouge)
3. Confirmer la suppression

**Restrictions** :
- ❌ Impossible de supprimer une salle si des **logs d'accès existent**
- ℹ️ Cela protège l'historique et la traçabilité

Si vous devez absolument supprimer une salle avec historique :
```sql
-- Sur la base de données (avec précaution !)
DELETE FROM presence_log WHERE room_id = X;
DELETE FROM room_state WHERE id = X;
```

## 🔧 Gestion Avancée

### Via Script

**Créer une salle via ligne de commande** :
```bash
node scripts/add-room.js OP5
node scripts/add-room.js CONSULTATION_4 IDLE
```

**Lister toutes les salles** :
```bash
mysql -h bdd-med-01.dayc.local -u app_web -ptpRT9025 -e "SELECT * FROM personnel_db.room_state;"
```

**Changer l'état manuellement** :
```sql
UPDATE personnel_db.room_state 
SET mode = 'OPERATION', set_at = NOW(), set_by = 1 
WHERE code = 'OP1';
```

### Via API

**Changer l'état** :
```javascript
POST /api/personnel/rooms/state
{
  "roomId": 1,
  "mode": "OPERATION"
}
```

**Créer une salle** (ADMINISTRATEUR) :
```javascript
POST /api/personnel/rooms
{
  "code": "OP4",
  "mode": "IDLE"
}
```

**Supprimer une salle** (ADMINISTRATEUR) :
```javascript
DELETE /api/personnel/rooms/:id
```

## 📝 Traçabilité

Toutes les actions sont **tracées automatiquement** dans `audit_personnel` :

| Action | Description |
|--------|-------------|
| `ROOM_STATE_CHANGE` | Changement d'état d'une salle |
| `ROOM_CREATE` | Création d'une nouvelle salle |
| `ROOM_DELETE` | Suppression d'une salle |

**Voir les audits** :
1. Aller sur `/audit/personnel`
2. Filtrer par action : `ROOM_*`
3. Voir qui a fait quoi et quand

## 🛡️ Sécurité

### Validations

✅ **Code de salle** :
- Obligatoire
- Unique
- Converti en MAJUSCULES
- Pas de caractères spéciaux recommandés

✅ **Mode** :
- Doit être : `IDLE`, `OPERATION` ou `CLEANING`
- Tout autre valeur est rejetée

✅ **Suppression** :
- Vérification de l'existence
- Protection si logs d'accès existent
- Audit complet de l'action

### Bonnes Pratiques

1. ✅ **Nomenclature cohérente** :
   - OP1, OP2, OP3... pour les salles d'opération
   - CONSULTATION_1, CONSULTATION_2... pour les consultations
   - Éviter les codes trop longs

2. ✅ **Ne supprimer que si nécessaire** :
   - Les salles supprimées perdent leur historique
   - Préférer marquer comme inutilisée (mode IDLE permanent)

3. ✅ **Changer l'état régulièrement** :
   - Mettre à jour en temps réel
   - Facilite la coordination du personnel
   - Améliore la traçabilité

## ❓ FAQ

**Q: Puis-je renommer une salle ?**
R: Non directement. Il faut créer une nouvelle salle et supprimer l'ancienne (si pas de logs).

**Q: Combien de salles puis-je créer ?**
R: Illimité. La base de données peut gérer des milliers de salles.

**Q: Les salles sont-elles partagées entre bases de données ?**
R: Non. Les salles sont dans `personnel_db`, mais visibles par tous les rôles autorisés.

**Q: Peut-on avoir un 4ème état personnalisé ?**
R: Nécessite une modification du code. États actuels : IDLE, OPERATION, CLEANING.

**Q: Comment voir l'historique d'une salle ?**
R: Aller sur `/personnel/access-log` et filtrer par salle.

**Q: Que se passe-t-il si je change l'état pendant une opération ?**
R: L'état change immédiatement. **Soyez prudent** ! Vérifiez avant de changer.

## 🚀 Workflow Typique

### Pour un Médecin

1. **Arrivée à l'hôpital**
   - Consulter `/personnel/rooms`
   - Voir quelle salle est disponible

2. **Début d'opération**
   - Entrer dans la salle OP1
   - Changer l'état : **OPÉRATION**

3. **Fin d'opération**
   - Changer l'état : **NETTOYAGE**
   - Sortir de la salle

4. **Après nettoyage**
   - Le personnel change : **LIBRE**

### Pour un Administrateur

1. **Nouvelle aile ouverte**
   - Créer les salles : OP6, OP7, OP8
   - État initial : LIBRE

2. **Salle condamnée**
   - Vérifier pas de logs actifs
   - Supprimer la salle

3. **Audit mensuel**
   - Consulter `/audit/personnel`
   - Filtrer `ROOM_*`
   - Exporter CSV

## 📊 Statistiques

Pour obtenir des statistiques sur l'utilisation des salles :

```sql
-- Temps moyen par état
SELECT 
  rs.code,
  rs.mode,
  AVG(TIMESTAMPDIFF(MINUTE, rs.set_at, NOW())) as minutes_moyennes
FROM room_state rs
GROUP BY rs.code, rs.mode;

-- Nombre de changements d'état par salle
SELECT 
  target,
  COUNT(*) as nb_changements
FROM audit_personnel
WHERE action = 'ROOM_STATE_CHANGE'
GROUP BY target
ORDER BY nb_changements DESC;
```

---

**Voir aussi** :
- [ROLES.md](ROLES.md) - Système de rôles complet
- [COMPARAISON_ROLES.md](COMPARAISON_ROLES.md) - Tableau comparatif
- [CREATE_ADMIN.md](CREATE_ADMIN.md) - Créer un administrateur




