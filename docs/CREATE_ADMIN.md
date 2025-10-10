# 🛡️ Créer un Compte Administrateur

## Prérequis
- Accès au contrôleur de domaine Active Directory (`srv-ad1.dayc.local`)
- Droits administrateur sur l'AD

## Étapes de création

### 1. Sur le Contrôleur de Domaine (PowerShell)

```powershell
# Se connecter au serveur AD
Enter-PSSession -ComputerName srv-ad1.dayc.local

# Créer le groupe APP_Clinique_Administrateur
New-ADGroup -Name "APP_Clinique_Administrateur" `
            -GroupScope Global `
            -GroupCategory Security `
            -Path "OU=Services,DC=DAYC,DC=local" `
            -Description "Administrateurs de l'application clinique - Accès complet"

# Créer un utilisateur administrateur
New-ADUser -Name "Admin Clinique" `
           -SamAccountName "admin.clinique" `
           -UserPrincipalName "admin.clinique@dayc.local" `
           -GivenName "Admin" `
           -Surname "Clinique" `
           -DisplayName "Admin Clinique" `
           -Path "OU=Services,DC=DAYC,DC=local" `
           -AccountPassword (ConvertTo-SecureString "MotDePasseSecurise123!" -AsPlainText -Force) `
           -Enabled $true `
           -PasswordNeverExpires $false `
           -ChangePasswordAtLogon $false

# Ajouter l'utilisateur au groupe
Add-ADGroupMember -Identity "APP_Clinique_Administrateur" -Members "admin.clinique"

# Vérifier
Get-ADGroupMember -Identity "APP_Clinique_Administrateur"
```

### 2. Via l'interface graphique ADUC (Active Directory Users and Computers)

1. **Créer le groupe** :
   - Ouvrir ADUC sur `srv-ad1.dayc.local`
   - Naviguer vers `OU=Services`
   - Clic droit → Nouveau → Groupe
   - Nom : `APP_Clinique_Administrateur`
   - Type : Sécurité
   - Étendue : Globale

2. **Créer l'utilisateur** :
   - Dans `OU=Services`
   - Clic droit → Nouveau → Utilisateur
   - Prénom : Admin
   - Nom : Clinique
   - Nom d'ouverture de session : `admin.clinique`
   - Définir le mot de passe

3. **Ajouter au groupe** :
   - Double-clic sur l'utilisateur créé
   - Onglet "Membre de"
   - Ajouter → Taper `APP_Clinique_Administrateur` → OK

## Connexion à l'application

- **URL** : `http://srv-web.dayc.local:3000`
- **Nom d'utilisateur** : `admin.clinique`
- **Mot de passe** : (celui défini lors de la création)

## Privilèges de l'Administrateur

L'administrateur a **accès complet** à :

✅ **Médical** :
- Tous les dossiers patients
- Ajout/modification/suppression de patients
- Historique médical complet

✅ **Personnel** :
- Gestion des comptes utilisateurs
- Consultation des logs d'accès
- Contrôle d'accès aux salles

✅ **Salles** :
- Changement d'état de toutes les salles
- Ajout/modification/suppression de salles
- Historique complet des états

✅ **Audit** :
- Audit personnel (tous les accès)
- Audit médical (toutes les consultations)
- Export des rapports
- Traçabilité complète

✅ **Exports** :
- Export CSV de tous les audits
- Rapports personnalisés

## Sécurité

⚠️ **IMPORTANT** :

1. **Ne jamais partager le compte administrateur**
2. **Toutes les actions sont tracées** dans les audits
3. **Changer régulièrement le mot de passe**
4. **Utiliser un mot de passe fort** (12+ caractères, majuscules, minuscules, chiffres, symboles)
5. **Ne pas laisser la session ouverte sans surveillance**
6. **Respecter la confidentialité médicale** (RGPD, secret médical)

## Ajouter d'autres administrateurs

Pour ajouter un utilisateur existant au groupe administrateur :

```powershell
Add-ADGroupMember -Identity "APP_Clinique_Administrateur" -Members "nom.utilisateur"
```

Ou via ADUC :
- Ouvrir le groupe `APP_Clinique_Administrateur`
- Onglet "Membres"
- Ajouter → Sélectionner l'utilisateur → OK

## Retirer les droits administrateur

```powershell
Remove-ADGroupMember -Identity "APP_Clinique_Administrateur" -Members "nom.utilisateur" -Confirm:$false
```

L'utilisateur perdra immédiatement l'accès administrateur lors de sa prochaine connexion.

## Dépannage

**L'administrateur n'a pas accès ?**

1. Vérifier que l'utilisateur est bien dans le groupe :
   ```powershell
   Get-ADGroupMember -Identity "APP_Clinique_Administrateur"
   ```

2. Vérifier les variables d'environnement sur le serveur web :
   ```bash
   cat /var/www/html/.env | grep AD_GROUP
   ```
   Doit contenir :
   ```
   AD_GROUP_ADMIN_SUPER=APP_Clinique_Administrateur
   ```

3. Redémarrer l'application :
   ```bash
   cd /var/www/html
   npm start
   ```

4. Vérifier les logs lors de la connexion :
   ```bash
   tail -f /var/www/html/app.log
   ```
   Doit afficher :
   ```
   🎭 Rôles attribués: [ 'ADMINISTRATEUR' ]
   ```




