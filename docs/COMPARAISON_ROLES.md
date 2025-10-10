# 📊 Comparaison des Rôles

## Tableau de Comparaison

| Fonctionnalité | 👑 ADMIN | 👨‍⚕️ MEDECIN | 👔 ADMIN | 📊 DIRECTION | 🛡️ SECURITE |
|----------------|----------|--------------|----------|--------------|-------------|
| **Dossiers Patients** |
| Consulter | ✅ | ✅ | ✅ | ❌ | ❌ |
| Ajouter | ✅ | ✅ | ✅ | ❌ | ❌ |
| Modifier | ✅ | ✅ | ✅ | ❌ | ❌ |
| Supprimer | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Personnel** |
| Consulter | ✅ | ❌ | ✅ | ✅ | ❌ |
| Gérer | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Salles** |
| Voir état | ✅ | ✅ | ✅ | ❌ | ✅ |
| Changer état | ✅ | ✅ | ✅ | ❌ | ✅ |
| Créer salles | ✅ | ❌ | ❌ | ❌ | ❌ |
| Supprimer salles | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Audit** |
| Audit Personnel | ✅ | ❌ | ❌ | ✅ | ✅ |
| Audit Médical | ✅ | ❌ | ❌ | ✅ | ❌ |
| Logs d'Accès | ✅ | ❌ | ❌ | ✅ | ✅ |
| **Exports** |
| Exporter CSV | ✅ | ❌ | ❌ | ✅ | ✅ |
| **Paramètres** |
| Configuration | ✅ | ❌ | ❌ | ❌ | ❌ |

## Cas d'Usage

### 👑 ADMINISTRATEUR
**Super Admin - Accès complet**

📝 **Utilisation typique** :
- Gestion globale de l'application
- Configuration système
- Résolution de problèmes
- Contrôle total

⚠️ **À réserver à** : DSI, Responsable IT (1-2 personnes max)

---

### 👨‍⚕️ MEDECIN
**Soins et suivi patients**

📝 **Utilisation typique** :
- Consulter dossiers patients
- Ajouter observations médicales
- Gérer état des salles (OP, Urgences)
- Suivi quotidien

👥 **Pour** : Médecins, Chirurgiens, Infirmiers

---

### 👔 ADMIN (Administratif)
**Gestion administrative**

📝 **Utilisation typique** :
- Enregistrement nouveaux patients
- Mise à jour informations administratives
- Gestion planning personnel
- Coordination salles

👥 **Pour** : Secrétaires médicales, Gestionnaires

---

### 📊 DIRECTION
**Supervision et contrôle**

📝 **Utilisation typique** :
- Consultation audits
- Analyse activité médicale
- Contrôle accès personnel
- Rapports statistiques

👥 **Pour** : Directeur, Chef de service, Responsable qualité

---

### 🛡️ SECURITE
**Surveillance et traçabilité**

📝 **Utilisation typique** :
- Contrôle accès bâtiment
- Surveillance entrées/sorties
- Audit des présences
- Gestion badges

👥 **Pour** : Agent sécurité, Responsable sûreté

---

## Exemples Multi-Rôles

### Médecin-Chef
**Groupes** : `APP_Clinique_MED` + `APP_Clinique_DIR`

**Accès combiné** :
- ✅ Dossiers patients (MEDECIN)
- ✅ Salles (MEDECIN)
- ✅ Audits médicaux (DIRECTION)
- ✅ Audits personnel (DIRECTION)

### Responsable Administratif
**Groupes** : `APP_Clinique_ADM` + `APP_Clinique_DIR`

**Accès combiné** :
- ✅ Patients (ADMIN)
- ✅ Personnel (ADMIN)
- ✅ Tous les audits (DIRECTION)
- ✅ Exports (DIRECTION)

### Chef de Sécurité
**Groupes** : `APP_Clinique_SECURITE` + `APP_Clinique_DIR`

**Accès combiné** :
- ✅ Salles (SECURITE)
- ✅ Audits personnel (SECURITE + DIRECTION)
- ✅ Audit médical (DIRECTION uniquement)
- ✅ Exports complets (DIRECTION)

---

## Matrice de Décision

### Quel rôle pour quelle personne ?

```
┌─────────────────────────────────────────────────┐
│ Besoin d'accès à TOUT ?                        │
│ → ADMINISTRATEUR                               │
└─────────────────────────────────────────────────┘
                    ↓ Non
┌─────────────────────────────────────────────────┐
│ Doit consulter/modifier dossiers patients ?    │
│ → MEDECIN ou ADMIN                             │
└─────────────────────────────────────────────────┘
                    ↓ Non
┌─────────────────────────────────────────────────┐
│ Doit superviser l'activité (audits) ?         │
│ → DIRECTION                                     │
└─────────────────────────────────────────────────┘
                    ↓ Non
┌─────────────────────────────────────────────────┐
│ Contrôle accès physique / sécurité ?           │
│ → SECURITE                                      │
└─────────────────────────────────────────────────┘
```

---

## Sécurité par Rôle

| Rôle | Niveau Sensibilité | Recommandations |
|------|-------------------|-----------------|
| 👑 ADMINISTRATEUR | 🔴 CRITIQUE | MFA obligatoire, mot de passe 16+ caractères, audit mensuel |
| 📊 DIRECTION | 🟠 ÉLEVÉ | Audit médical sensible, mot de passe 12+ caractères |
| 👨‍⚕️ MEDECIN | 🟡 MOYEN | Accès dossiers patients, secret médical |
| 👔 ADMIN | 🟡 MOYEN | Données personnelles patients, RGPD |
| 🛡️ SECURITE | 🟢 STANDARD | Accès physique, pas de données médicales |

---

## FAQ

**Q: Un médecin peut-il avoir le rôle ADMINISTRATEUR ?**
R: Oui, mais **non recommandé**. Séparer les fonctions médicales et IT.

**Q: Puis-je créer de nouveaux rôles ?**
R: Oui, en modifiant `config/ldap.js` et les middlewares. Voir documentation développeur.

**Q: Comment retirer temporairement un accès ?**
R: Retirer l'utilisateur du groupe AD concerné. Effet immédiat à la prochaine connexion.

**Q: Les actions de l'ADMINISTRATEUR sont-elles tracées ?**
R: **OUI**, absolument toutes. L'administrateur est tracé comme les autres.

**Q: Peut-on limiter l'ADMINISTRATEUR à certains audits ?**
R: Non. Par définition, l'ADMINISTRATEUR a accès à **TOUT**. Utiliser DIRECTION pour limiter.
