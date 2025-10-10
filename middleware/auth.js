const ldapService = require('../config/ldap');
const auditService = require('../services/auditService');

// Middleware pour vérifier si l'utilisateur est connecté
function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  next();
}

// Middleware pour vérifier les rôles
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.redirect('/login');
    }

    const userRoles = req.session.user.roles || [];
    
    // L'administrateur a accès à tout
    if (userRoles.includes('ADMINISTRATEUR')) {
      return next();
    }
    
    const hasRole = allowedRoles.some(role => userRoles.includes(role));

    if (!hasRole) {
      return res.status(403).render('error', {
        user: req.session.user,
        error: 'Accès refusé',
        message: 'Vous n\'avez pas les permissions nécessaires pour accéder à cette page.'
      });
    }

    next();
  };
}

// Middleware pour logger les actions
async function logAction(action, target = null, result = 'SUCCESS') {
  return async (req, res, next) => {
    try {
      const userId = req.session?.user?.userId || null;
      const ip = req.ip || req.connection.remoteAddress;
      
      await auditService.logPersonnelAction(userId, action, target, result, ip);
    } catch (error) {
      console.error('Erreur lors du logging:', error);
    }
    next();
  };
}

// Middleware pour logger les accès médicaux
async function logMedicalAccess(action, patientId = null) {
  return async (req, res, next) => {
    try {
      const userId = req.session?.user?.userId || null;
      const ip = req.ip || req.connection.remoteAddress;
      
      await auditService.logMedicalAction(userId, action, patientId, 'SUCCESS', ip);
    } catch (error) {
      console.error('Erreur lors du logging médical:', error);
    }
    next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
  logAction,
  logMedicalAccess
};

