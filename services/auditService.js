const { personnelPool, medicalPool } = require('../config/database');

class AuditService {
  // Enregistrer une action dans personnel_db.audit_log
  async logPersonnelAction(actorUserId, action, target, result, ip) {
    try {
      const [rows] = await personnelPool.query(
        `INSERT INTO audit_log (actor_user_id, action, cible, result, ip, ts)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [actorUserId, action, target, result, ip]
      );
      return rows.insertId;
    } catch (error) {
      console.error('Erreur audit personnel:', error);
      throw error;
    }
  }

  // Enregistrer une action dans medical_db.audit_med
  async logMedicalAction(actorUserId, action, patientId, result, ip) {
    try {
      const [rows] = await medicalPool.query(
        `INSERT INTO audit_med (actor_user_id, action, patient_id, result, ip, ts)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [actorUserId, action, patientId, result, ip]
      );
      return rows.insertId;
    } catch (error) {
      console.error('Erreur audit médical:', error);
      throw error;
    }
  }

  // Récupérer l'historique des audits personnel
  async getPersonnelAuditLog(limit = 100, offset = 0) {
    try {
      const [rows] = await personnelPool.query(
        `SELECT 
          al.id, al.ts, al.action, al.cible, al.result, al.ip,
          u.nom, u.prenom
         FROM audit_log al
         LEFT JOIN users u ON al.actor_user_id = u.id
         ORDER BY al.ts DESC
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );
      return rows;
    } catch (error) {
      console.error('Erreur récupération audit personnel:', error);
      throw error;
    }
  }

  // Récupérer l'historique des audits médicaux
  async getMedicalAuditLog(limit = 100, offset = 0, patientId = null) {
    try {
      let query = `
        SELECT 
          am.id, am.ts, am.action, am.result, am.ip,
          am.patient_id, am.actor_user_id,
          p.nom as patient_nom, p.prenom as patient_prenom,
          u.nom as actor_nom, u.prenom as actor_prenom
        FROM audit_med am
        LEFT JOIN patients p ON am.patient_id = p.id
        LEFT JOIN personnel_db.users u ON am.actor_user_id = u.id
      `;
      
      const params = [];
      
      if (patientId) {
        query += ' WHERE am.patient_id = ?';
        params.push(patientId);
      }
      
      query += ' ORDER BY am.ts DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const [rows] = await medicalPool.query(query, params);
      return rows;
    } catch (error) {
      console.error('Erreur récupération audit médical:', error);
      throw error;
    }
  }

  // Récupérer les logs d'accès aux salles (entrées/sorties réelles)
  async getRoomAccessLog(roomId = null, limit = 100) {
    try {
      let query = `
        SELECT 
          pl.id, pl.enter_at, pl.exit_at, pl.result,
          rs.code as room_code, rs.id as room_id,
          u.nom, u.prenom, u.id as user_id
        FROM presence_log pl
        JOIN room_state rs ON pl.room_id = rs.id
        JOIN users u ON pl.user_id = u.id
      `;
      
      const params = [];
      
      if (roomId) {
        query += ' WHERE pl.room_id = ?';
        params.push(roomId);
      }
      
      query += ' ORDER BY pl.enter_at DESC LIMIT ?';
      params.push(limit);

      const [rows] = await personnelPool.query(query, params);
      return rows;
    } catch (error) {
      console.error('Erreur récupération logs d\'accès:', error);
      throw error;
    }
  }

  // Récupérer les logs RFID (vérifications, badgeages, actions)
  async getRfidAccessLog(roomCode = null, limit = 100) {
    try {
      let query = `
        SELECT 
          al.id, al.ts, al.action, al.cible, al.result, al.ip,
          u.nom, u.prenom
        FROM audit_log al
        LEFT JOIN users u ON al.actor_user_id = u.id
        WHERE al.action IN ('Check accès', 'entry salle', 'exit salle', 'action non précisée')
      `;
      
      const params = [];
      
      if (roomCode) {
        query += ' AND al.cible LIKE ?';
        params.push(`%Salle: ${roomCode}%`);
      }
      
      query += ' ORDER BY al.ts DESC LIMIT ?';
      params.push(limit);

      const [rows] = await personnelPool.query(query, params);
      return rows;
    } catch (error) {
      console.error('Erreur récupération logs RFID:', error);
      throw error;
    }
  }

  // Récupérer tous les logs d'accès combinés (presence_log + audit RFID)
  async getCombinedAccessLog(roomFilter = null, limit = 200) {
    try {
      // Union de presence_log et audit_log RFID
      let query = `
        (
          SELECT 
            'presence' as source,
            pl.enter_at as ts,
            CONCAT(u.prenom, ' ', u.nom) as user_name,
            rs.code as room_code,
            CASE 
              WHEN pl.exit_at IS NULL THEN 'Entrée (en cours)'
              ELSE CONCAT('Entrée → Sortie (', 
                TIMESTAMPDIFF(MINUTE, pl.enter_at, pl.exit_at), 
                ' min)')
            END as action_detail,
            pl.result as result,
            '-' as badge_info,
            NULL as ip
          FROM presence_log pl
          JOIN room_state rs ON pl.room_id = rs.id
          JOIN users u ON pl.user_id = u.id
          ${roomFilter ? 'WHERE rs.code = ?' : ''}
        )
        UNION ALL
        (
          SELECT 
            'rfid' as source,
            al.ts,
            COALESCE(CONCAT(u_badge.prenom, ' ', u_badge.nom), 
              COALESCE(CONCAT(u_actor.prenom, ' ', u_actor.nom), '-')
            ) as user_name,
            SUBSTRING_INDEX(SUBSTRING_INDEX(al.cible, 'Salle: ', -1), ')', 1) as room_code,
            CASE 
              WHEN al.action = 'Check accès' THEN 
                CONCAT('Vérification badge (', 
                  SUBSTRING_INDEX(SUBSTRING_INDEX(al.cible, '(', -1), ')', 1),
                  ')')
              WHEN al.action = 'entry salle' THEN 'Entrée via badge RFID'
              WHEN al.action = 'exit salle' THEN 'Sortie via badge RFID'
              ELSE al.action
            END as action_detail,
            al.result,
            SUBSTRING_INDEX(al.cible, ' ', 1) as badge_info,
            al.ip
          FROM audit_log al
          LEFT JOIN users u_actor ON al.actor_user_id = u_actor.id
          LEFT JOIN access_badges ab ON ab.badge_uid = SUBSTRING_INDEX(al.cible, ' ', 1)
          LEFT JOIN users u_badge ON ab.user_id = u_badge.id
          WHERE al.action IN ('Check accès', 'entry salle', 'exit salle', 'action non précisée')
          ${roomFilter ? 'AND al.cible LIKE ?' : ''}
        )
        ORDER BY ts DESC
        LIMIT ?
      `;

      const params = [];
      if (roomFilter) {
        params.push(roomFilter);
        params.push(`%Salle: ${roomFilter}%`);
      }
      params.push(limit);

      const [rows] = await personnelPool.query(query, params);
      return rows;
    } catch (error) {
      console.error('Erreur récupération logs combinés:', error);
      throw error;
    }
  }
}

module.exports = new AuditService();

