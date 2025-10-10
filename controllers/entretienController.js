const { personnelPool } = require('../config/database');
const auditService = require('../services/auditService');

class EntretienController {
  // Vérifier l'accès à une salle pour le personnel d'entretien
  async checkAccess(req, res) {
    try {
      const { roomId, badgeUid } = req.body;
      const userId = req.session.user.userId;

      if (!roomId) {
        return res.status(400).json({ 
          error: 'ID de salle requis' 
        });
      }

      // Récupérer les informations de la salle
      const [rooms] = await personnelPool.query(
        'SELECT id, code, mode FROM room_state WHERE id = ?',
        [roomId]
      );

      if (rooms.length === 0) {
        return res.status(404).json({ 
          error: 'Salle non trouvée' 
        });
      }

      const room = rooms[0];
      
      // Vérifier si le badge est valide (si fourni)
      if (badgeUid) {
        const [badges] = await personnelPool.query(
          'SELECT id, statut FROM access_badges WHERE user_id = ? AND badge_uid = ?',
          [userId, badgeUid]
        );

        if (badges.length === 0) {
          await auditService.logPersonnelAction(
            userId,
            'BADGE_CHECK',
            `Salle ${room.code} - Badge invalide`,
            'FAILED',
            req.ip
          );

          return res.json({
            access: false,
            room: room,
            reason: 'Badge non reconnu ou non attribué'
          });
        }

        if (badges[0].statut !== 'actif') {
          await auditService.logPersonnelAction(
            userId,
            'BADGE_CHECK',
            `Salle ${room.code} - Badge désactivé`,
            'FAILED',
            req.ip
          );

          return res.json({
            access: false,
            room: room,
            reason: 'Badge désactivé'
          });
        }
      }

      // Règles d'accès pour le personnel d'entretien
      // IDLE = libre, accessible pour nettoyage
      // CLEANING = en cours de nettoyage, accessible pour personnel d'entretien
      // OPERATION = intervention médicale, INTERDIT (sécurité patient)
      const allowedModes = ['IDLE', 'CLEANING'];
      const access = allowedModes.includes(room.mode);

      let reason = '';
      if (!access) {
        if (room.mode === 'OPERATION') {
          reason = 'Salle occupée - Intervention médicale en cours (accès interdit pour sécurité patient)';
        } else {
          reason = 'Accès non autorisé pour cet état de salle';
        }
      } else {
        if (room.mode === 'IDLE') {
          reason = 'Salle libre - Accès autorisé pour nettoyage';
        } else if (room.mode === 'CLEANING') {
          reason = 'Salle en cours de nettoyage - Accès autorisé';
        }
      }

      // Logger la tentative d'accès
      await auditService.logPersonnelAction(
        userId,
        'ENTRETIEN_ACCESS_CHECK',
        `Salle ${room.code} - ${access ? 'Autorisé' : 'Refusé'}`,
        access ? 'SUCCESS' : 'DENIED',
        req.ip
      );

      res.json({
        access: access,
        room: room,
        reason: reason || 'Accès autorisé'
      });

    } catch (error) {
      console.error('Erreur vérification accès:', error);
      res.status(500).json({ 
        error: 'Erreur serveur lors de la vérification d\'accès' 
      });
    }
  }

  // Démarrer le nettoyage d'une salle
  async startCleaning(req, res) {
    try {
      const { roomId } = req.body;
      const userId = req.session.user.userId;

      // Récupérer la salle
      const [rooms] = await personnelPool.query(
        'SELECT id, code, mode FROM room_state WHERE id = ?',
        [roomId]
      );

      if (rooms.length === 0) {
        return res.status(404).json({ error: 'Salle non trouvée' });
      }

      const room = rooms[0];

      // Vérifier si la salle peut être nettoyée
      if (room.mode !== 'IDLE') {
        return res.status(403).json({ 
          error: 'Impossible de démarrer le nettoyage',
          reason: `État actuel: ${room.mode}` 
        });
      }

      // Passer la salle en mode CLEANING
      await personnelPool.query(
        'UPDATE room_state SET mode = ?, set_by = ?, set_at = NOW() WHERE id = ?',
        ['CLEANING', userId, roomId]
      );

      // Logger l'action
      await auditService.logPersonnelAction(
        userId,
        'CLEANING_START',
        `Salle ${room.code}`,
        'SUCCESS',
        req.ip
      );

      res.json({
        success: true,
        message: `Nettoyage de la salle ${room.code} démarré`,
        room: { ...room, mode: 'CLEANING' }
      });

    } catch (error) {
      console.error('Erreur démarrage nettoyage:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Terminer le nettoyage d'une salle
  async endCleaning(req, res) {
    try {
      const { roomId } = req.body;
      const userId = req.session.user.userId;

      // Récupérer la salle
      const [rooms] = await personnelPool.query(
        'SELECT id, code, mode FROM room_state WHERE id = ?',
        [roomId]
      );

      if (rooms.length === 0) {
        return res.status(404).json({ error: 'Salle non trouvée' });
      }

      const room = rooms[0];

      // Vérifier si la salle est en nettoyage
      if (room.mode !== 'CLEANING') {
        return res.status(403).json({ 
          error: 'La salle n\'est pas en cours de nettoyage',
          currentMode: room.mode 
        });
      }

      // Remettre la salle en mode IDLE
      await personnelPool.query(
        'UPDATE room_state SET mode = ?, set_by = ?, set_at = NOW() WHERE id = ?',
        ['IDLE', userId, roomId]
      );

      // Logger l'action
      await auditService.logPersonnelAction(
        userId,
        'CLEANING_END',
        `Salle ${room.code}`,
        'SUCCESS',
        req.ip
      );

      res.json({
        success: true,
        message: `Nettoyage de la salle ${room.code} terminé`,
        room: { ...room, mode: 'IDLE' }
      });

    } catch (error) {
      console.error('Erreur fin nettoyage:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
}

module.exports = new EntretienController();

