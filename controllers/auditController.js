const auditService = require('../services/auditService');

class AuditController {
  // Audit personnel (direction et sécurité)
  async personnelAudit(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = 50;
      const offset = (page - 1) * limit;

      const logs = await auditService.getPersonnelAuditLog(limit, offset);

      res.render('audit/personnel', {
        user: req.session.user,
        logs,
        page,
        limit
      });
    } catch (error) {
      console.error('Erreur récupération audit personnel:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer l\'audit personnel'
      });
    }
  }

  // Audit médical (direction)
  async medicalAudit(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = 50;
      const offset = (page - 1) * limit;
      const patientId = req.query.patientId || null;

      const logs = await auditService.getMedicalAuditLog(limit, offset, patientId);

      res.render('audit/medical', {
        user: req.session.user,
        logs,
        page,
        limit,
        patientId
      });
    } catch (error) {
      console.error('Erreur récupération audit médical:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer l\'audit médical'
      });
    }
  }

  // Exporter les logs (CSV)
  async exportLogs(req, res) {
    try {
      const type = req.query.type || 'personnel';
      let logs = [];

      if (type === 'personnel') {
        logs = await auditService.getPersonnelAuditLog(1000, 0);
      } else {
        logs = await auditService.getMedicalAuditLog(1000, 0);
      }

      // Générer CSV
      let csv = '';
      
      if (type === 'personnel') {
        csv = 'ID,Date/Heure,Action,Cible,Résultat,IP,Utilisateur\n';
        logs.forEach(log => {
          csv += `${log.id},${log.ts},${log.action},${log.cible || ''},${log.result || ''},${log.ip || ''},${log.nom || ''} ${log.prenom || ''}\n`;
        });
      } else {
        csv = 'ID,Date/Heure,Action,Patient ID,Résultat,IP\n';
        logs.forEach(log => {
          csv += `${log.id},${log.ts},${log.action},${log.patient_id || ''},${log.result || ''},${log.ip || ''}\n`;
        });
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=audit_${type}_${Date.now()}.csv`);
      res.send(csv);
    } catch (error) {
      console.error('Erreur export logs:', error);
      res.status(500).json({ error: 'Erreur lors de l\'export' });
    }
  }
}

module.exports = new AuditController();




