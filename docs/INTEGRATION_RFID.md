# 🔐 Intégration Système RFID - Guide

## Vue d'ensemble

Le système de badges RFID physique communique avec l'application web via MQTT et stocke les logs dans la base de données `personnel_db`. Cette documentation explique comment les deux systèmes s'intègrent.

---

## 🔄 Architecture

```
┌─────────────────┐         MQTT          ┌──────────────────┐
│  Badge RFID     │ ──────────────────▶   │  Script Python   │
│  (Lecteur ESP)  │     Topic: request     │  (badgeuse.py)   │
└─────────────────┘                        └──────────────────┘
                                                     │
                                                     ▼
                                           ┌──────────────────┐
                                           │  MySQL Database  │
                                           │  personnel_db    │
                                           └──────────────────┘
                                                     │
                                                     ▼
                                           ┌──────────────────┐
                                           │  Application Web │
                                           │  (Node.js)       │
                                           └──────────────────┘
```

---

## 📊 Tables Utilisées

### 1. `audit_log` - Tous les événements RFID

Stocke **toutes les actions** du système RFID :

| Colonne | Type | Description |
|---------|------|-------------|
| `ts` | DATETIME | Timestamp de l'événement |
| `actor_user_id` | BIGINT | ID utilisateur (NULL pour RFID) |
| `action` | VARCHAR | Type d'action |
| `cible` | VARCHAR | Badge UID + Type + Salle |
| `result` | VARCHAR | `authorized` / `denied` / NULL |
| `ip` | VARCHAR | IP source (0.0.0.0 pour RFID) |

**Actions RFID typiques :**
- `Check accès` : Vérification de badge (sans entrée/sortie)
- `entry salle` : Entrée physique via badge
- `exit salle` : Sortie physique via badge
- `action non précisée` : Actions spéciales (mode admin, etc.)

**Format de `cible` :**
```
93AA8013 (Personnel), Salle: OP1
69A44183 (Docteur), Salle: OP1
6599A1E2 (Mode admin activé), Salle: OP1
```

### 2. `presence_log` - Présences effectives

Stocke les **entrées/sorties réelles** :

| Colonne | Type | Description |
|---------|------|-------------|
| `room_id` | BIGINT | ID de la salle |
| `user_id` | BIGINT | ID utilisateur |
| `enter_at` | DATETIME | Heure d'entrée |
| `exit_at` | DATETIME | Heure de sortie (NULL si en cours) |
| `result` | VARCHAR | `ALLOWED` |

**Fonctionnement :**
- `enter_at` est défini lors de l'entrée
- `exit_at` reste NULL tant que l'utilisateur est présent
- `exit_at` est mis à jour lors de la sortie

### 3. `room_state` - État des salles

Mis à jour automatiquement par le système RFID :

| Mode | Description | Quand ? |
|------|-------------|---------|
| `IDLE` | Libre | Personne présent |
| `OPERATION` | Occupée | Au moins 1 personne (hors ENT) |
| `CLEANING` | Nettoyage | Uniquement ENT présent |

---

## 🔌 Requêtes MQTT du Système RFID

### 1. Vérification d'accès (`check_access`)

**Requête :**
```json
{
  "type": "check_access",
  "uid": "93AA8013",
  "name": "Personnel",
  "room": "OP1"
}
```

**Réponse :**
```json
{
  "uid": "93AA8013",
  "status": "authorized" ou "denied"
}
```

**Logs générés :**
- `audit_log` : 1 entrée avec action `Check accès`
- `presence_log` : Aucune (c'est juste une vérification)

---

### 2. Badgeage physique (`add_badge`)

**Requête :**
```json
{
  "type": "add_badge",
  "uid": "93AA8013",
  "name": "Personnel",
  "room": "OP1"
}
```

**Réponse :**
```json
{
  "result": "entry" ou "exit"
}
```

**Logs générés :**

**Si ENTRÉE :**
- `audit_log` : 1 entrée avec action `entry salle`
- `presence_log` : 1 entrée avec `enter_at` = NOW(), `exit_at` = NULL
- `room_state` : Mode changé en `OPERATION` ou `CLEANING`

**Si SORTIE :**
- `audit_log` : 1 entrée avec action `exit salle`
- `presence_log` : `exit_at` mis à jour sur la dernière entrée
- `room_state` : Mode changé en `IDLE` (si dernier à sortir) ou reste `OPERATION`

---

### 3. Action personnalisée (`log_action`)

**Requête :**
```json
{
  "type": "log_action",
  "action": "Mode admin activé",
  "uid": "6599A1E2",
  "name": "Badge Admin",
  "room": "OP1"
}
```

**Réponse :**
```json
{
  "logged": true
}
```

**Logs générés :**
- `audit_log` : 1 entrée avec l'action spécifiée

---

## 📈 Affichage dans l'Application Web

### Page `/personnel/access-log`

**Sources de données combinées :**

1. **Logs RFID** (depuis `audit_log`) :
   - Badge UID affiché
   - Type d'action (Vérification, Entrée, Sortie)
   - Résultat (Autorisé/Refusé)
   - Badge distinctif bleu "RFID"

2. **Logs Web** (depuis `presence_log`) :
   - Entrées/sorties via application web
   - Durée de présence calculée
   - Badge distinctif vert "WEB"

**Requête SQL combinée :**
```sql
(
  -- Logs Web
  SELECT 'presence' as source, enter_at as ts, ...
  FROM presence_log
)
UNION ALL
(
  -- Logs RFID
  SELECT 'rfid' as source, ts, ...
  FROM audit_log
  WHERE action IN ('Check accès', 'entry salle', 'exit salle', ...)
)
ORDER BY ts DESC
```

**Avantages :**
- ✅ Vue unifiée de tous les accès
- ✅ Distinction visuelle RFID vs Web
- ✅ Filtre par salle
- ✅ Auto-refresh toutes les 15s
- ✅ Statistiques en temps réel

---

## 🛠️ Fonctionnalités Implémentées

### 1. Affichage automatique des noms d'utilisateurs

**Solution implémentée :**
L'application web récupère automatiquement les noms d'utilisateurs **sans modifier le script Python** !

La requête SQL fait une jointure intelligente :
```sql
LEFT JOIN access_badges ab ON ab.badge_uid = SUBSTRING_INDEX(al.cible, ' ', 1)
LEFT JOIN users u_badge ON ab.user_id = u_badge.id
```

**Comment ça marche :**
1. On extrait le badge UID depuis la colonne `cible` de `audit_log`
2. On fait une jointure avec `access_badges` pour trouver l'utilisateur
3. On récupère le nom depuis la table `users`

**Résultat :**
✅ Les noms apparaissent automatiquement dans l'interface web
✅ Pas besoin de modifier le script Python `badgeuse.py`
✅ Fonctionne pour tous les badges enregistrés dans `access_badges`

**Exemples de badges affichés :**
- `93AA8013` → **Yanis Gangnant**
- `69A44183` → **Lucas Colin**
- `6599A1E2` → **Curtis LEMIEUX**

---

## 💡 Améliorations Possibles

### 1. Ajouter l'IP du lecteur RFID

**Modification dans `badgeuse.py` :**
```python
# Au lieu de ip='0.0.0.0', utiliser l'IP du lecteur
READER_IP = "192.168.10.100"  # IP du lecteur ESP

log_audit(ts, actor_user_id, action, cible, result, READER_IP)
```

**Résultat :**
✅ Traçabilité du lecteur physique qui a effectué l'action

---

### 2. Webhook pour notifications temps réel

**Ajouter dans `badgeuse.py` :**
```python
import requests

def notify_webapp(event_type, data):
    try:
        requests.post('http://srv-web.dayc.local:3000/api/rfid/webhook', 
                      json={'type': event_type, 'data': data})
    except:
        pass

# Appeler après chaque badgeage
notify_webapp('badge_scan', {
    'uid': uid,
    'room': room_code,
    'result': result
})
```

**Route Node.js à créer :**
```javascript
router.post('/api/rfid/webhook', (req, res) => {
  // Envoyer via WebSocket aux clients connectés
  io.emit('rfid_event', req.body);
  res.json({ received: true });
});
```

**Résultat :**
✅ Mise à jour en temps réel des dashboards sans polling

---

### 3. Statistiques avancées

**Ajouter un dashboard dédié :**
- Nombre de badgeages par jour/heure
- Taux d'accès refusés
- Badges les plus utilisés
- Durée moyenne de présence par salle
- Graphiques d'activité (Chart.js)

---

## 🔒 Sécurité & Bonnes Pratiques

### 1. Protection MQTT

✅ **Déjà implémenté :**
- TLS/SSL activé (port 8883)
- Authentification (username/password)
- Certificat CA

⚠️ **À améliorer :**
- Certificats clients pour chaque lecteur
- Révocation de certificats compromis

### 2. Prévention des doublons

✅ **Déjà implémenté :**
```python
MIN_BADGE_DELAY = 60  # 60 secondes entre deux badgeages
```

### 3. Gestion des erreurs

✅ **Déjà implémenté :**
- Logging détaillé dans `/var/log/badgeuse.log`
- Reconnexion automatique MQTT
- Rollback DB en cas d'erreur

### 4. Audit complet

✅ **Déjà implémenté :**
- Tous les événements loggés dans `audit_log`
- Consultation via interface web `/personnel/access-log`
- Export CSV disponible

---

## 📊 Requêtes Utiles

### Badges les plus utilisés

```sql
SELECT 
  SUBSTRING_INDEX(cible, ' ', 1) as badge_uid,
  COUNT(*) as nb_utilisations
FROM audit_log
WHERE action = 'Check accès'
GROUP BY badge_uid
ORDER BY nb_utilisations DESC
LIMIT 10;
```

### Accès refusés par badge

```sql
SELECT 
  SUBSTRING_INDEX(cible, ' ', 1) as badge_uid,
  SUBSTRING_INDEX(SUBSTRING_INDEX(cible, '(', -1), ')', 1) as type,
  COUNT(*) as nb_refus
FROM audit_log
WHERE action = 'Check accès' AND result = 'denied'
GROUP BY badge_uid, type
ORDER BY nb_refus DESC;
```

### Présences en cours

```sql
SELECT 
  u.nom, u.prenom,
  rs.code as salle,
  pl.enter_at,
  TIMESTAMPDIFF(MINUTE, pl.enter_at, NOW()) as duree_min
FROM presence_log pl
JOIN room_state rs ON pl.room_id = rs.id
JOIN users u ON pl.user_id = u.id
WHERE pl.exit_at IS NULL
ORDER BY pl.enter_at;
```

### Activité horaire

```sql
SELECT 
  DATE_FORMAT(ts, '%Y-%m-%d %H:00') as heure,
  COUNT(*) as nb_badgeages
FROM audit_log
WHERE action IN ('entry salle', 'exit salle')
  AND ts >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
GROUP BY heure
ORDER BY heure;
```

---

## 🚀 Tests

### 1. Tester un badgeage

```bash
# Publier un message MQTT de test
mosquitto_pub -h localhost -p 8883 --cafile /etc/mosquitto/certs/ca.crt \
  -u acdy -P tpRT9025 -t request \
  -m '{"type":"add_badge","uid":"TEST001","name":"Test User","room":"OP1"}'
```

### 2. Vérifier les logs

```sql
-- Derniers logs RFID
SELECT * FROM audit_log 
WHERE action IN ('Check accès', 'entry salle', 'exit salle')
ORDER BY ts DESC 
LIMIT 20;

-- Présences en cours
SELECT * FROM presence_log WHERE exit_at IS NULL;
```

### 3. Consulter l'interface web

```
http://srv-web.dayc.local:3000/personnel/access-log
```

---

## 📞 Support

### Logs du système RFID

```bash
tail -f /var/log/badgeuse.log
```

### Redémarrer le service RFID

```bash
sudo systemctl restart badgeuse
# ou si lancé manuellement :
pkill -f badgeuse.py
./badgeuse.py &
```

### Vérifier MQTT

```bash
mosquitto_sub -h localhost -p 8883 --cafile /etc/mosquitto/certs/ca.crt \
  -u acdy -P tpRT9025 -t badgeuse -v
```

---

**Version :** 1.0  
**Dernière mise à jour :** 10/10/2025  
**Auteur :** Équipe Technique

