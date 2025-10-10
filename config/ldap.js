const ldap = require('ldapjs');
require('dotenv').config();

class LDAPService {
  constructor() {
    this.ldapUrl = process.env.LDAP_URL;
    this.baseDN = process.env.LDAP_BASE_DN;
    this.bindDN = process.env.LDAP_BIND_DN;
    this.bindPassword = process.env.LDAP_BIND_PASSWORD;
    this.searchBase = process.env.LDAP_SEARCH_BASE;
  }

  // Créer un client LDAP
  createClient() {
    return ldap.createClient({
      url: this.ldapUrl,
      timeout: 5000,
      connectTimeout: 10000
    });
  }

  // Authentifier un utilisateur (méthode améliorée)
  async authenticate(username, password) {
    return new Promise((resolve, reject) => {
      const client = this.createClient();
      
      console.log('🔍 Tentative d\'authentification pour:', username);
      
      // Étape 1 : Se connecter avec le compte de service
      client.bind(this.bindDN, this.bindPassword, (bindErr) => {
        if (bindErr) {
          console.error('❌ Erreur bind compte de service:', bindErr.message);
          client.unbind();
          reject(new Error('Erreur de configuration LDAP'));
          return;
        }
        
        console.log('✅ Compte de service connecté, recherche de l\'utilisateur...');
        
        // Étape 2 : Chercher l'utilisateur par sAMAccountName (identifiant de connexion Windows)
        const searchOpts = {
          filter: `(sAMAccountName=${username})`,
          scope: 'sub',
          attributes: ['dn', 'cn', 'mail', 'memberOf', 'displayName', 'sAMAccountName']
        };
        
        console.log('🔎 Filtre de recherche:', searchOpts.filter);
        console.log('🔎 Base de recherche:', this.baseDN);
        
        client.search(this.baseDN, searchOpts, (searchErr, searchRes) => {
          if (searchErr) {
            console.error('❌ Erreur recherche LDAP:', searchErr.message);
            client.unbind();
            reject(new Error('Erreur de recherche LDAP'));
            return;
          }
          
          let userDN = null;
          let userData = null;
          
          searchRes.on('searchEntry', (entry) => {
            userDN = entry.objectName.toString();
            console.log('✅ Utilisateur trouvé - DN:', userDN);
            
            // Récupérer les attributs de l'entrée
            const attrs = {};
            entry.attributes.forEach(attr => {
              attrs[attr.type] = attr.values.length === 1 ? attr.values[0] : attr.values;
            });
            
            console.log('📋 Attributs trouvés:', Object.keys(attrs));
            
            userData = {
              username: attrs.sAMAccountName || attrs.cn,
              email: attrs.mail,
              displayName: attrs.displayName || attrs.cn,
              groups: Array.isArray(attrs.memberOf) 
                ? attrs.memberOf 
                : (attrs.memberOf ? [attrs.memberOf] : [])
            };
            
            console.log('📋 Groupes de l\'utilisateur:', userData.groups);
          });
          
          searchRes.on('error', (err) => {
            console.error('❌ Erreur lors de la recherche:', err.message);
            client.unbind();
            reject(new Error('Erreur de recherche'));
          });
          
          searchRes.on('end', () => {
            client.unbind();
            
            if (!userDN) {
              console.error('❌ Utilisateur non trouvé dans l\'AD:', username);
              reject(new Error('Utilisateur non trouvé'));
              return;
            }
            
            // Étape 3 : Authentifier l'utilisateur avec son mot de passe
            const userClient = this.createClient();
            
            console.log('🔐 Tentative d\'authentification avec le DN:', userDN);
            
            userClient.bind(userDN, password, (authErr) => {
              if (authErr) {
                console.error('❌ Mot de passe invalide pour:', username);
                userClient.unbind();
                reject(new Error('Identifiants invalides'));
                return;
              }
              
              console.log('✅ Authentification LDAP réussie pour:', username);
              userClient.unbind();
              resolve(userData);
            });
          });
        });
      });
    });
  }

  // Déterminer les rôles d'un utilisateur basé sur ses groupes AD
  getUserRoles(groups) {
    const roles = [];
    const groupMap = {
      [process.env.AD_GROUP_ADMIN_SUPER]: 'ADMINISTRATEUR',
      [process.env.AD_GROUP_MED]: 'MEDECIN',
      [process.env.AD_GROUP_ADM]: 'ADMIN',
      [process.env.AD_GROUP_DIR]: 'DIRECTION',
      [process.env.AD_GROUP_SECURITE]: 'SECURITE',
      [process.env.AD_GROUP_ENTRETIEN]: 'ENTRETIEN'
    };

    groups.forEach(group => {
      // Extraire le CN du groupe (ex: CN=APP_Clinique_MED,OU=...)
      const cnMatch = group.match(/CN=([^,]+)/);
      if (cnMatch && groupMap[cnMatch[1]]) {
        roles.push(groupMap[cnMatch[1]]);
      }
    });

    console.log('🎭 Rôles attribués:', roles);
    return roles;
  }

  // Vérifier la connexion LDAP
  async testConnection() {
    return new Promise((resolve, reject) => {
      const client = this.createClient();

      client.bind(this.bindDN, this.bindPassword, (err) => {
        if (err) {
          client.unbind();
          reject(err);
          return;
        }

        console.log('✓ Connexion LDAP établie');
        client.unbind();
        resolve(true);
      });
    });
  }
}

module.exports = new LDAPService();
