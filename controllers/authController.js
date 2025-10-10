const ldapService = require('../config/ldap');
const auditService = require('../services/auditService');
const { personnelPool } = require('../config/database');

class AuthController {
  // Afficher la page de connexion
  showLogin(req, res) {
    if (req.session && req.session.user) {
      return res.redirect('/dashboard');
    }
    res.render('login', { error: null });
  }

  // Traiter la connexion
  async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.render('login', { error: 'Veuillez renseigner tous les champs' });
      }

      // Authentification LDAP
      const userData = await ldapService.authenticate(username, password);
      const roles = ldapService.getUserRoles(userData.groups);

      if (roles.length === 0) {
        await auditService.logPersonnelAction(
          null, 
          'LOGIN_FAILED', 
          username, 
          'NO_ROLE', 
          req.ip
        );
        return res.render('login', { 
          error: 'Votre compte n\'a pas les permissions nécessaires' 
        });
      }

      // Rechercher ou créer l'utilisateur dans la base personnel_db
      // Chercher d'abord par email, puis par username si pas trouvé
      let [users] = await personnelPool.query(
        'SELECT id, nom, prenom FROM users WHERE email = ? OR email = ?',
        [userData.email, `${userData.username}@dayc.local`]
      );

      let userId;
      
      if (users.length === 0) {
        // L'utilisateur n'existe pas, on le crée automatiquement
        console.log('👤 Création automatique de l\'utilisateur dans la base:', userData.username);
        
        // Extraire nom et prénom du displayName
        const nameParts = userData.displayName ? userData.displayName.split(' ') : [userData.username];
        const prenom = nameParts[0] || userData.username;
        const nom = nameParts.slice(1).join(' ') || userData.username;
        
        const [result] = await personnelPool.query(
          `INSERT INTO users (nom, prenom, email, ldap_roles, tel, statut, role_id, dept_id, created_at)
           VALUES (?, ?, ?, ?, NULL, 'actif', 1, 1, NOW())`,
          [nom, prenom, userData.email || `${userData.username}@dayc.local`, roles.join(',')]
        );
        
        userId = result.insertId;
        console.log(`✅ Utilisateur créé avec l'ID: ${userId}`);
      } else {
        userId = users[0].id;
        
        // Mettre à jour les rôles LDAP à chaque connexion
        await personnelPool.query(
          'UPDATE users SET ldap_roles = ? WHERE id = ?',
          [roles.join(','), userId]
        );
      }

      // Créer la session
      req.session.user = {
        userId: userId,
        username: userData.username,
        email: userData.email,
        displayName: userData.displayName,
        roles: roles
      };

      // Logger la connexion réussie
      await auditService.logPersonnelAction(
        userId,
        'LOGIN',
        username,
        'SUCCESS',
        req.ip
      );

      // Sauvegarder la session avant de rediriger
      req.session.save((err) => {
        if (err) {
          console.error('Erreur sauvegarde session:', err);
          return res.render('login', { error: 'Erreur lors de la connexion' });
        }
        res.redirect('/dashboard');
      });
    } catch (error) {
      console.error('Erreur lors de la connexion:', error);
      
      await auditService.logPersonnelAction(
        null,
        'LOGIN_FAILED',
        req.body.username,
        'ERROR',
        req.ip
      );

      res.render('login', { 
        error: 'Identifiants invalides ou erreur de connexion' 
      });
    }
  }

  // Déconnexion
  async logout(req, res) {
    try {
      if (req.session && req.session.user) {
        await auditService.logPersonnelAction(
          req.session.user.userId,
          'LOGOUT',
          req.session.user.username,
          'SUCCESS',
          req.ip
        );
      }

      req.session.destroy((err) => {
        if (err) {
          console.error('Erreur lors de la déconnexion:', err);
        }
        res.redirect('/login');
      });
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      res.redirect('/login');
    }
  }

  // Tableau de bord principal
  dashboard(req, res) {
    const user = req.session.user;
    const roles = user.roles;

    // Rediriger selon le rôle principal (ordre d'importance)
    if (roles.includes('ADMINISTRATEUR')) {
      res.render('dashboard/administrateur', { user });
    } else if (roles.includes('MEDECIN')) {
      res.render('dashboard/medical', { user });
    } else if (roles.includes('ADMIN')) {
      res.render('dashboard/admin', { user });
    } else if (roles.includes('DIRECTION')) {
      res.render('dashboard/direction', { user });
    } else if (roles.includes('SECURITE')) {
      res.render('dashboard/securite', { user });
    } else if (roles.includes('ENTRETIEN')) {
      res.render('dashboard/entretien', { user });
    } else {
      res.render('dashboard/default', { user });
    }
  }
}

module.exports = new AuthController();

