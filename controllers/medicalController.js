const { medicalPool } = require('../config/database');
const auditService = require('../services/auditService');

class MedicalController {
  // Liste des patients
  async listPatients(req, res) {
    try {
      const [patients] = await medicalPool.query(
        `SELECT id, ipp, nom, prenom, date_naissance, sexe, contact
         FROM patients
         ORDER BY nom, prenom`
      );

      res.render('medical/patients', { 
        user: req.session.user,
        patients 
      });
    } catch (error) {
      console.error('Erreur récupération patients:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer la liste des patients'
      });
    }
  }

  // Détails d'un patient
  async getPatient(req, res) {
    try {
      const patientId = req.params.id;

      // Récupérer le patient
      const [patients] = await medicalPool.query(
        'SELECT * FROM patients WHERE id = ?',
        [patientId]
      );

      if (patients.length === 0) {
        return res.status(404).render('error', {
          user: req.session.user,
          error: 'Patient non trouvé',
          message: 'Ce patient n\'existe pas dans la base de données'
        });
      }

      // Récupérer les épisodes
      const [encounters] = await medicalPool.query(
        `SELECT * FROM encounters 
         WHERE patient_id = ? 
         ORDER BY start_at DESC`,
        [patientId]
      );

      // Logger l'accès
      await auditService.logMedicalAction(
        req.session.user.userId,
        'READ',
        patientId,
        'SUCCESS',
        req.ip
      );

      res.render('medical/patient-detail', {
        user: req.session.user,
        patient: patients[0],
        encounters
      });
    } catch (error) {
      console.error('Erreur récupération patient:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer les informations du patient'
      });
    }
  }

  // Formulaire d'ajout de patient
  showAddPatient(req, res) {
    res.render('medical/add-patient', {
      user: req.session.user
    });
  }

  // Créer un patient
  async createPatient(req, res) {
    try {
      const { ipp, nom, prenom, date_naissance, sexe, adresse, contact } = req.body;

      const [result] = await medicalPool.query(
        `INSERT INTO patients (ipp, nom, prenom, date_naissance, sexe, adresse, contact)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [ipp, nom, prenom, date_naissance, sexe, adresse, contact]
      );

      // Logger la création
      await auditService.logMedicalAction(
        req.session.user.userId,
        'CREATE',
        result.insertId,
        'SUCCESS',
        req.ip
      );

      res.redirect('/medical/patients/' + result.insertId);
    } catch (error) {
      console.error('Erreur création patient:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de créer le patient: ' + error.message
      });
    }
  }

  // Liste des épisodes d'un patient
  async getEncounters(req, res) {
    try {
      const patientId = req.params.patientId;

      const [encounters] = await medicalPool.query(
        `SELECT * FROM encounters 
         WHERE patient_id = ? 
         ORDER BY start_at DESC`,
        [patientId]
      );

      res.json(encounters);
    } catch (error) {
      console.error('Erreur récupération épisodes:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Créer un épisode
  async createEncounter(req, res) {
    try {
      const { patient_id, type, start_at, service } = req.body;

      const [result] = await medicalPool.query(
        `INSERT INTO encounters (patient_id, type, start_at, service)
         VALUES (?, ?, ?, ?)`,
        [patient_id, type, start_at, service]
      );

      await auditService.logMedicalAction(
        req.session.user.userId,
        'CREATE_ENCOUNTER',
        patient_id,
        'SUCCESS',
        req.ip
      );

      res.json({ success: true, id: result.insertId });
    } catch (error) {
      console.error('Erreur création épisode:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Ajouter une observation
  async addObservation(req, res) {
    try {
      const { encounter_id, code, valeur, unite, date_mesure } = req.body;

      const [result] = await medicalPool.query(
        `INSERT INTO observations (encounter_id, code, valeur, unite, date_mesure)
         VALUES (?, ?, ?, ?, ?)`,
        [encounter_id, code, valeur, unite, date_mesure]
      );

      res.json({ success: true, id: result.insertId });
    } catch (error) {
      console.error('Erreur ajout observation:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Ajouter un traitement
  async addTreatment(req, res) {
    try {
      const { encounter_id, medicament, dose, frequence, voie, debut } = req.body;

      const [result] = await medicalPool.query(
        `INSERT INTO treatments (encounter_id, medicament, dose, frequence, voie, debut)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [encounter_id, medicament, dose, frequence, voie, debut]
      );

      res.json({ success: true, id: result.insertId });
    } catch (error) {
      console.error('Erreur ajout traitement:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Obtenir les observations d'un épisode
  async getObservations(req, res) {
    try {
      const encounterId = req.params.encounterId;

      const [observations] = await medicalPool.query(
        `SELECT * FROM observations 
         WHERE encounter_id = ? 
         ORDER BY date_mesure DESC`,
        [encounterId]
      );

      res.json(observations);
    } catch (error) {
      console.error('Erreur récupération observations:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Obtenir les traitements d'un épisode
  async getTreatments(req, res) {
    try {
      const encounterId = req.params.encounterId;

      const [treatments] = await medicalPool.query(
        `SELECT * FROM treatments 
         WHERE encounter_id = ? 
         ORDER BY debut DESC`,
        [encounterId]
      );

      res.json(treatments);
    } catch (error) {
      console.error('Erreur récupération traitements:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Afficher le formulaire de modification d'un patient
  async showEditPatient(req, res) {
    try {
      const patientId = req.params.id;

      const [patients] = await medicalPool.query(
        'SELECT * FROM patients WHERE id = ?',
        [patientId]
      );

      if (patients.length === 0) {
        return res.status(404).render('error', {
          user: req.session.user,
          error: 'Patient non trouvé',
          message: 'Ce patient n\'existe pas dans la base de données'
        });
      }

      res.render('medical/edit-patient', {
        user: req.session.user,
        patient: patients[0]
      });
    } catch (error) {
      console.error('Erreur récupération patient:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de récupérer les informations du patient'
      });
    }
  }

  // Mettre à jour un patient
  async updatePatient(req, res) {
    try {
      const patientId = req.params.id;
      const { nom, prenom, date_naissance, sexe, adresse, contact } = req.body;

      await medicalPool.query(
        `UPDATE patients 
         SET nom = ?, prenom = ?, date_naissance = ?, sexe = ?, adresse = ?, contact = ?
         WHERE id = ?`,
        [nom, prenom, date_naissance, sexe, adresse, contact, patientId]
      );

      // Logger la modification
      await auditService.logMedicalAction(
        req.session.user.userId,
        'UPDATE',
        patientId,
        'SUCCESS',
        req.ip
      );

      res.redirect(`/medical/patients/${patientId}`);
    } catch (error) {
      console.error('Erreur modification patient:', error);
      res.status(500).render('error', {
        user: req.session.user,
        error: 'Erreur serveur',
        message: 'Impossible de modifier le patient'
      });
    }
  }

  // Supprimer un patient (ADMINISTRATEUR uniquement)
  async deletePatient(req, res) {
    try {
      const patientId = req.params.id;

      // Vérifier si le patient a des épisodes
      const [encounters] = await medicalPool.query(
        'SELECT COUNT(*) as count FROM encounters WHERE patient_id = ?',
        [patientId]
      );

      if (encounters[0].count > 0) {
        return res.status(400).json({
          error: 'Ce patient a des épisodes médicaux enregistrés et ne peut pas être supprimé'
        });
      }

      await medicalPool.query('DELETE FROM patients WHERE id = ?', [patientId]);

      // Logger la suppression
      await auditService.logMedicalAction(
        req.session.user.userId,
        'DELETE',
        patientId,
        'SUCCESS',
        req.ip
      );

      res.json({ success: true });
    } catch (error) {
      console.error('Erreur suppression patient:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Clôturer un épisode médical
  async closeEncounter(req, res) {
    try {
      const encounterId = req.params.id;

      await medicalPool.query(
        'UPDATE encounters SET end_at = NOW() WHERE id = ?',
        [encounterId]
      );

      // Récupérer l'épisode pour le log
      const [encounters] = await medicalPool.query(
        'SELECT patient_id FROM encounters WHERE id = ?',
        [encounterId]
      );

      if (encounters.length > 0) {
        await auditService.logMedicalAction(
          req.session.user.userId,
          'CLOSE_ENCOUNTER',
          encounters[0].patient_id,
          'SUCCESS',
          req.ip
        );
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Erreur clôture épisode:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  // Supprimer un épisode médical
  async deleteEncounter(req, res) {
    try {
      const encounterId = req.params.id;

      // Récupérer l'épisode pour le log
      const [encounters] = await medicalPool.query(
        'SELECT patient_id FROM encounters WHERE id = ?',
        [encounterId]
      );

      // Supprimer les observations et traitements associés
      await medicalPool.query('DELETE FROM observations WHERE encounter_id = ?', [encounterId]);
      await medicalPool.query('DELETE FROM treatments WHERE encounter_id = ?', [encounterId]);
      
      // Supprimer l'épisode
      await medicalPool.query('DELETE FROM encounters WHERE id = ?', [encounterId]);

      if (encounters.length > 0) {
        await auditService.logMedicalAction(
          req.session.user.userId,
          'DELETE_ENCOUNTER',
          encounters[0].patient_id,
          'SUCCESS',
          req.ip
        );
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Erreur suppression épisode:', error);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }
}

module.exports = new MedicalController();



