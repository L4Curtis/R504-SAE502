const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const medicalController = require('../controllers/medicalController');
const personnelController = require('../controllers/personnelController');
const auditController = require('../controllers/auditController');
const entretienController = require('../controllers/entretienController');
const { requireAuth, requireRole } = require('../middleware/auth');

// Routes publiques
router.get('/', (req, res) => res.redirect('/login'));
router.get('/login', authController.showLogin.bind(authController));
router.post('/login', authController.login.bind(authController));
router.get('/logout', authController.logout.bind(authController));

// Dashboard principal (authentifié)
router.get('/dashboard', requireAuth, authController.dashboard.bind(authController));

// Routes médicales (MEDECIN, ADMIN)
router.get('/medical/patients', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR', 'DIRECTION'), 
  medicalController.listPatients.bind(medicalController)
);

router.get('/medical/patients/new', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.showAddPatient.bind(medicalController)
);

router.post('/medical/patients', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.createPatient.bind(medicalController)
);

router.get('/medical/patients/:id', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR', 'DIRECTION'), 
  medicalController.getPatient.bind(medicalController)
);

router.get('/medical/patients/:id/edit', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.showEditPatient.bind(medicalController)
);

router.post('/medical/patients/:id/edit', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.updatePatient.bind(medicalController)
);

router.post('/medical/patients/:id/delete', 
  requireAuth, 
  requireRole('ADMINISTRATEUR'), 
  medicalController.deletePatient.bind(medicalController)
);

router.get('/api/medical/encounters/:patientId', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR', 'DIRECTION'), 
  medicalController.getEncounters.bind(medicalController)
);

router.post('/api/medical/encounters', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.createEncounter.bind(medicalController)
);

router.post('/api/medical/encounters/:id/close', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.closeEncounter.bind(medicalController)
);

router.post('/api/medical/encounters/:id/delete', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.deleteEncounter.bind(medicalController)
);

router.post('/api/medical/observations', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.addObservation.bind(medicalController)
);

router.post('/api/medical/treatments', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR'), 
  medicalController.addTreatment.bind(medicalController)
);

router.get('/api/medical/observations/:encounterId', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR', 'DIRECTION'), 
  medicalController.getObservations.bind(medicalController)
);

router.get('/api/medical/treatments/:encounterId', 
  requireAuth, 
  requireRole('MEDECIN', 'ADMIN', 'ADMINISTRATEUR', 'DIRECTION'), 
  medicalController.getTreatments.bind(medicalController)
);

// Routes personnel (ADMIN, DIRECTION)
router.get('/personnel/users', 
  requireAuth, 
  requireRole('ADMIN', 'DIRECTION'), 
  personnelController.listUsers.bind(personnelController)
);

router.get('/personnel/users/:id', 
  requireAuth, 
  requireRole('ADMIN', 'DIRECTION'), 
  personnelController.getUser.bind(personnelController)
);

// Routes salles (MEDECIN, SECURITE, ENTRETIEN)
router.get('/personnel/rooms', 
  requireAuth, 
  requireRole('MEDECIN', 'SECURITE', 'ADMIN', 'ENTRETIEN'), 
  personnelController.listRooms.bind(personnelController)
);

router.get('/api/personnel/rooms/state',
  requireAuth,
  requireRole('MEDECIN', 'SECURITE', 'ADMIN', 'ENTRETIEN'),
  personnelController.getRoomsState.bind(personnelController)
);

router.post('/api/personnel/rooms/state', 
  requireAuth,
  requireRole('MEDECIN', 'SECURITE', 'ADMIN'), 
  personnelController.changeRoomState.bind(personnelController)
);

// Créer une salle (ADMINISTRATEUR uniquement)
router.post('/api/personnel/rooms',
  requireAuth,
  requireRole('ADMINISTRATEUR'),
  personnelController.createRoom.bind(personnelController)
);

// Supprimer une salle (ADMINISTRATEUR uniquement)
router.delete('/api/personnel/rooms/:id',
  requireAuth,
  requireRole('ADMINISTRATEUR'),
  personnelController.deleteRoom.bind(personnelController)
);

router.post('/api/personnel/rooms/entry', 
  requireAuth, 
  personnelController.logRoomEntry.bind(personnelController)
);

router.post('/api/personnel/rooms/exit', 
  requireAuth, 
  personnelController.logRoomExit.bind(personnelController)
);

router.get('/personnel/access-log', 
  requireAuth, 
  requireRole('SECURITE', 'DIRECTION'), 
  personnelController.getRoomAccessLog.bind(personnelController)
);

// Routes badges (ADMINISTRATEUR uniquement)
router.get('/api/personnel/users/:userId/badges',
  requireAuth,
  requireRole('ADMINISTRATEUR'),
  personnelController.getUserBadges.bind(personnelController)
);

router.post('/api/personnel/badges',
  requireAuth,
  requireRole('ADMINISTRATEUR'),
  personnelController.createBadge.bind(personnelController)
);

router.delete('/api/personnel/badges/:badgeId',
  requireAuth,
  requireRole('ADMINISTRATEUR'),
  personnelController.revokeBadge.bind(personnelController)
);

// Routes audit (DIRECTION, SECURITE)
router.get('/audit/personnel', 
  requireAuth, 
  requireRole('DIRECTION', 'SECURITE'), 
  auditController.personnelAudit.bind(auditController)
);

router.get('/audit/medical', 
  requireAuth, 
  requireRole('DIRECTION'), 
  auditController.medicalAudit.bind(auditController)
);

router.get('/audit/export', 
  requireAuth, 
  requireRole('DIRECTION', 'SECURITE'), 
  auditController.exportLogs.bind(auditController)
);

// Routes personnel d'entretien
router.post('/api/entretien/check-access',
  requireAuth,
  requireRole('ENTRETIEN'),
  entretienController.checkAccess.bind(entretienController)
);

router.post('/api/entretien/start-cleaning',
  requireAuth,
  requireRole('ENTRETIEN'),
  entretienController.startCleaning.bind(entretienController)
);

router.post('/api/entretien/end-cleaning',
  requireAuth,
  requireRole('ENTRETIEN'),
  entretienController.endCleaning.bind(entretienController)
);

module.exports = router;

