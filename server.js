const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const { testConnections } = require('./config/database');
const ldapService = require('./config/ldap');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Sécurité - CSP désactivé pour HTTP
app.use(helmet({
  contentSecurityPolicy: false
}));

// Logging
app.use(morgan('combined'));

// Body parser
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Sessions
app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,  // false pour HTTP, true pour HTTPS
    httpOnly: true,
    maxAge: 8 * 60 * 60 * 1000 // 8 heures
  }
}));

// Vues EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Fichiers statiques
app.use(express.static(path.join(__dirname, 'public')));

// Variables globales pour les vues
app.use((req, res, next) => {
  res.locals.appName = process.env.APP_NAME || 'Clinique Sécurisée';
  res.locals.currentPath = req.path;
  next();
});

// Routes
app.use('/', routes);

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).render('error', {
    user: req.session?.user || null,
    error: 'Page non trouvée',
    message: 'La page que vous recherchez n\'existe pas.'
  });
});

// Gestion des erreurs serveur
app.use((err, req, res, next) => {
  console.error('Erreur serveur:', err);
  res.status(500).render('error', {
    user: req.session?.user || null,
    error: 'Erreur serveur',
    message: 'Une erreur inattendue s\'est produite.'
  });
});

// Démarrage du serveur
async function startServer() {
  try {
    console.log('🔍 Vérification des connexions...');
    
    // Tester la connexion à la base de données
    const dbConnected = await testConnections();
    if (!dbConnected) {
      console.error('❌ Impossible de se connecter à la base de données');
      process.exit(1);
    }

    // Tester la connexion LDAP
    try {
      await ldapService.testConnection();
    } catch (error) {
      console.warn('⚠️  Connexion LDAP impossible:', error.message);
      console.warn('⚠️  L\'application démarre mais l\'authentification ne fonctionnera pas');
    }

    // Démarrer le serveur
    app.listen(PORT, () => {
      console.log('');
      console.log('✅ Serveur démarré avec succès');
      console.log(`🌐 Application disponible sur: http://localhost:${PORT}`);
      console.log(`📝 Environnement: ${process.env.NODE_ENV || 'development'}`);
      console.log('');
    });
  } catch (error) {
    console.error('❌ Erreur lors du démarrage:', error);
    process.exit(1);
  }
}

startServer();

