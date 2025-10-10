const { personnelPool } = require('../config/database');
const auditService = require('../services/auditService');

class PersonnelController {
  // Liste du personnel
  async listUsers(req, res) {
    try {
      const [users] = await personnelPool.query(
        `SELECT 
          u.id, u.nom, u.prenom, u.email, u.tel, u.statut, u.ldap_roles,
          r.libelle as role,
          d.nom as departement,
          (SELECT COUNT(*) FROM access_badges WHERE user_id = u.id AND statut = 'actif') as badge_count
         FROM users u
         LEFT JOIN roles r ON u.role_id = r.id
         LEFT JOIN departments d ON u.dept_id = d.id
         ORDER BY u.nom, u.prenom`
      );

      res.render('personnel/users', {
        user: req.session.user,
        users
      });
    } catch (error) {
      console.error('Erreur récupération personnel:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer la liste du personnel'
      });
    }
  }

  // Détails d'un utilisateur
  async getUser(req, res) {
    try {
      const userId = req.params.id;

      const [users] = await personnelPool.query(
        `SELECT 
          u.*,
          r.libelle as role,
          d.nom as departement
         FROM users u
         LEFT JOIN roles r ON u.role_id = r.id
         LEFT JOIN departments d ON u.dept_id = d.id
         WHERE u.id = ?`,
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).render('error', {
          user: req.session.user,
          error: 'Utilisateur non trouvé',
          message: 'Cet utilisateur n\'existe pas'
        });
      }

      // Récupérer les badges
      const [badges] = await personnelPool.query(
        'SELECT * FROM access_badges WHERE user_id = ?',
        [userId]
      );

      res.render('personnel/user-detail', {
        user: req.session.user,
        personnel: users[0],
        badges
      });
    } catch (error) {
      console.error('Erreur récupération utilisateur:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer les informations de l\'utilisateur'
      });
    }
  }

  // Liste des salles et leur état
  async listRooms(req, res) {
    try {
      const [rooms] = await personnelPool.query(
        `SELECT 
          rs.*,
          u.nom as set_by_nom,
          u.prenom as set_by_prenom
         FROM room_state rs
         LEFT JOIN users u ON rs.set_by = u.id
         ORDER BY rs.code`
      );

      res.render('personnel/rooms', {
        user: req.session.user,
        rooms
      });
    } catch (error) {
      console.error('Erreur récupération salles:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer la liste des salles'
      });
    }
  }

  // API: Récupérer l'état des salles (JSON)
  async getRoomsState(req, res) {
    try {
      const [rooms] = await personnelPool.query(
        `SELECT 
          rs.id,
          rs.code,
          rs.mode,
          rs.set_at,
          u.nom as set_by_nom,
          u.prenom as set_by_prenom
         FROM room_state rs
         LEFT JOIN users u ON rs.set_by = u.id
         ORDER BY rs.code`
      );

      res.json(rooms);
    } catch (error) {
      console.error('Erreur récupération état salles:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Changer l'état d'une salle
  async changeRoomState(req, res) {
    try {
      const { roomId, mode } = req.body;
      const userId = req.session.user.userId;

      await personnelPool.query(
        `UPDATE room_state 
         SET mode = ?, set_by = ?, set_at = NOW()
         WHERE id = ?`,
        [mode, userId, roomId]
      );

      // Logger l'action
      await auditService.logPersonnelAction(
        userId,
        'ROOM_STATE_CHANGE',
        `Room ${roomId} -> ${mode}`,
        'SUCCESS',
        req.ip
      );

      res.json({ success: true });
    } catch (error) {
      console.error('Erreur changement état salle:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Historique des accès aux salles
  async getRoomAccessLog(req, res) {
    try {
      const roomFilter = req.query.room || null;
      const limit = parseInt(req.query.limit) || 200;
      
      // Récupérer les logs combinés (presence + RFID)
      const logs = await auditService.getCombinedAccessLog(roomFilter, limit);
      
      // Récupérer la liste des salles pour le filtre
      const [rooms] = await personnelPool.query('SELECT code FROM room_state ORDER BY code');

      res.render('personnel/access-log', {
        user: req.session.user,
        logs,
        rooms,
        selectedRoom: roomFilter,
        limit
      });
    } catch (error) {
      console.error('Erreur récupération logs d\'accès:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer l\'historique des accès'
      });
    }
  }

  // Enregistrer une entrée dans une salle
  async logRoomEntry(req, res) {
    try {
      const { roomId, userId } = req.body;

      const [result] = await personnelPool.query(
        `INSERT INTO presence_log (room_id, user_id, enter_at, result)
         VALUES (?, ?, NOW(), 'ALLOWED')`,
        [roomId, userId]
      );

      await auditService.logPersonnelAction(
        userId,
        'ROOM_ENTRY',
        `Room ${roomId}`,
        'SUCCESS',
        req.ip
      );

      res.json({ success: true, id: result.insertId });
    } catch (error) {
      console.error('Erreur enregistrement entrée:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Enregistrer une sortie d'une salle
  async logRoomExit(req, res) {
    try {
      const { presenceId } = req.body;

      await personnelPool.query(
        `UPDATE presence_log 
         SET exit_at = NOW()
         WHERE id = ?`,
        [presenceId]
      );

      res.json({ success: true });
    } catch (error) {
      console.error('Erreur enregistrement sortie:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Créer une nouvelle salle (ADMINISTRATEUR uniquement)
  async createRoom(req, res) {
    try {
      const { code, mode } = req.body;
      const userId = req.session.user.userId;

      // Validation
      if (!code || !code.trim()) {
        return res.status(400).json({ 
          success: false, 
          message: 'Le code de la salle est requis' 
        });
      }

      const validModes = ['IDLE', 'OPERATION', 'CLEANING'];
      if (!validModes.includes(mode)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Mode invalide' 
        });
      }

      // Vérifier si la salle existe déjà
      const [existing] = await personnelPool.query(
        'SELECT id FROM room_state WHERE code = ?',
        [code.trim().toUpperCase()]
      );

      if (existing.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Une salle avec ce code existe déjà' 
        });
      }

      // Créer la salle
      const [result] = await personnelPool.query(
        `INSERT INTO room_state (code, mode, set_by, set_at)
         VALUES (?, ?, ?, NOW())`,
        [code.trim().toUpperCase(), mode, userId]
      );

      // Logger l'action
      await auditService.logPersonnelAction(
        userId,
        'ROOM_CREATE',
        `Salle créée: ${code.trim().toUpperCase()}`,
        'SUCCESS',
        req.ip
      );

      res.json({ 
        success: true, 
        id: result.insertId,
        message: 'Salle créée avec succès'
      });
    } catch (error) {
      console.error('Erreur création salle:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur lors de la création' 
      });
    }
  }

  // Supprimer une salle (ADMINISTRATEUR uniquement)
  async deleteRoom(req, res) {
    try {
      const roomId = req.params.id;
      const userId = req.session.user.userId;

      // Vérifier si la salle existe
      const [rooms] = await personnelPool.query(
        'SELECT code FROM room_state WHERE id = ?',
        [roomId]
      );

      if (rooms.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Salle non trouvée' 
        });
      }

      const roomCode = rooms[0].code;

      // Vérifier s'il y a des logs de présence associés
      const [logs] = await personnelPool.query(
        'SELECT COUNT(*) as count FROM presence_log WHERE room_id = ?',
        [roomId]
      );

      if (logs[0].count > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Impossible de supprimer : des logs d\'accès existent pour cette salle' 
        });
      }

      // Supprimer la salle
      await personnelPool.query(
        'DELETE FROM room_state WHERE id = ?',
        [roomId]
      );

      // Logger l'action
      await auditService.logPersonnelAction(
        userId,
        'ROOM_DELETE',
        `Salle supprimée: ${roomCode}`,
        'SUCCESS',
        req.ip
      );

      res.json({ 
        success: true,
        message: 'Salle supprimée avec succès'
      });
    } catch (error) {
      console.error('Erreur suppression salle:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur lors de la suppression' 
      });
    }
  }

  // Récupérer les badges d'un utilisateur
  async getUserBadges(req, res) {
    try {
      const userId = req.params.userId;
      
      const [badges] = await personnelPool.query(
        `SELECT * FROM access_badges WHERE user_id = ? ORDER BY issued_at DESC`,
        [userId]
      );
      
      res.json({ success: true, badges });
    } catch (error) {
      console.error('Erreur récupération badges:', error);
      res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
  }

  // Créer ou mettre à jour un badge
  async createBadge(req, res) {
    try {
      const { userId, badgeUid, statut } = req.body;
      const adminId = req.session.user.userId;
      
      if (!userId || !badgeUid) {
        return res.status(400).json({ 
          success: false, 
          message: 'userId et badgeUid sont requis' 
        });
      }
      
      // Vérifier si le badge existe déjà pour cet utilisateur
      const [existing] = await personnelPool.query(
        'SELECT id FROM access_badges WHERE badge_uid = ?',
        [badgeUid]
      );
      
      if (existing.length > 0) {
        // Mettre à jour le badge existant
        await personnelPool.query(
          `UPDATE access_badges 
           SET statut = ?, revoked_at = NULL 
           WHERE badge_uid = ?`,
          [statut || 'actif', badgeUid]
        );
        
        await auditService.logPersonnelAction(
          adminId,
          'BADGE_UPDATE',
          `Badge ${badgeUid} mis à jour pour user ${userId}`,
          'SUCCESS',
          req.ip
        );
        
        return res.json({ success: true, message: 'Badge mis à jour' });
      }
      
      // Créer un nouveau badge
      const [result] = await personnelPool.query(
        `INSERT INTO access_badges (user_id, badge_uid, statut, issued_at)
         VALUES (?, ?, ?, NOW())`,
        [userId, badgeUid, statut || 'actif']
      );
      
      await auditService.logPersonnelAction(
        adminId,
        'BADGE_CREATE',
        `Badge ${badgeUid} créé pour user ${userId}`,
        'SUCCESS',
        req.ip
      );
      
      res.json({ 
        success: true, 
        id: result.insertId,
        message: 'Badge créé avec succès' 
      });
    } catch (error) {
      console.error('Erreur création badge:', error);
      if (error.code === 'ER_DUP_ENTRY') {
        res.status(400).json({ 
          success: false, 
          message: 'Ce badge ID existe déjà' 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: 'Erreur serveur' 
        });
      }
    }
  }

  // Révoquer un badge
  async revokeBadge(req, res) {
    try {
      const badgeId = req.params.badgeId;
      const adminId = req.session.user.userId;
      
      // Récupérer les infos du badge
      const [badges] = await personnelPool.query(
        'SELECT badge_uid, user_id FROM access_badges WHERE id = ?',
        [badgeId]
      );
      
      if (badges.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Badge non trouvé' 
        });
      }
      
      const badge = badges[0];
      
      // Révoquer le badge
      await personnelPool.query(
        `UPDATE access_badges 
         SET statut = 'desactive', revoked_at = NOW() 
         WHERE id = ?`,
        [badgeId]
      );
      
      await auditService.logPersonnelAction(
        adminId,
        'BADGE_REVOKE',
        `Badge ${badge.badge_uid} révoqué pour user ${badge.user_id}`,
        'SUCCESS',
        req.ip
      );
      
      res.json({ success: true, message: 'Badge révoqué' });
    } catch (error) {
      console.error('Erreur révocation badge:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur' 
      });
    }
  }
}

module.exports = new PersonnelController();

