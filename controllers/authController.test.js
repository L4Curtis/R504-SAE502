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

  // VERSION TEST - Connexion sans LDAP
  async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.render('login', { error: 'Veuillez renseigner tous les champs' });
      }

      // UTILISATEURS DE TEST (remplacer par LDAP en production)
      const testUsers = {
        'medecin': { password: 'medecin123', roles: ['MEDECIN'], name: 'Dr. Martin' },
        'admin': { password: 'admin123', roles: ['ADMIN'], name: 'Admin Dupont' },
        'direction': { password: 'direction123', roles: ['DIRECTION'], name: 'Directeur Bernard' },
        'securite': { password: 'securite123', roles: ['SECURITE'], name: 'Agent Sécurité' }
      };

      const testUser = testUsers[username];

      if (!testUser || testUser.password !== password) {
        await auditService.logPersonnelAction(
          null, 
          'LOGIN_FAILED', 
          username, 
          'INVALID_CREDENTIALS', 
          req.ip
        );
        return res.render('login', { 
          error: 'Identifiants invalides' 
        });
      }

      // Créer la session
      req.session.user = {
        userId: null,
        username: username,
        email: username + '@test.local',
        displayName: testUser.name,
        roles: testUser.roles
      };

      // Logger la connexion réussie
      await auditService.logPersonnelAction(
        null,
        'LOGIN',
        username,
        'SUCCESS',
        req.ip
      );

      res.redirect('/dashboard');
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
        error: 'Erreur de connexion: ' + error.message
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

    // Rediriger selon le rôle principal
    if (roles.includes('MEDECIN')) {
      res.render('dashboard/medical', { user });
    } else if (roles.includes('ADMIN')) {
      res.render('dashboard/admin', { user });
    } else if (roles.includes('DIRECTION')) {
      res.render('dashboard/direction', { user });
    } else if (roles.includes('SECURITE')) {
      res.render('dashboard/securite', { user });
    } else {
      res.render('dashboard/default', { user });
    }
  }
}

module.exports = new AuthController();




