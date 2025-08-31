const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const Database = require('better-sqlite3');

// === CONFIGURATION DE LA BASE DE DONNÉES ===
const dbPath = path.join(app.getPath('userData'), 'admanager.db');
const db = new Database(dbPath);

// Optimisation des performances
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');

// --- MIGRATION SCRIPT ---
// Ce bloc de code vérifie si la colonne 'created_at' existe et l'ajoute si nécessaire.
// Cela corrige l'erreur 'no such column: created_at' sans perdre de données.
try {
 db.prepare('SELECT created_at FROM clients LIMIT 1').get();
} catch (error) {
 if (error.code === 'SQLITE_ERROR' && error.message.includes('no such column')) {
        // Correction de l'erreur "Cannot add a column with non-constant default"
        // On ajoute la colonne, PUIS on met à jour les lignes existantes.
        console.log("Migration: Ajout de la colonne 'created_at' à la table 'clients'.");
        db.exec('ALTER TABLE clients ADD COLUMN created_at DATETIME');
        console.log("Migration: Mise à jour des clients existants avec la date de création.");
        db.exec("UPDATE clients SET created_at = datetime('now', 'localtime') WHERE created_at IS NULL");
 } else {
 console.error("Échec de la vérification de la migration:", error);
 }
}

// Migration pour ajouter 'offerId' à la table 'campaigns'
try {
    db.prepare('SELECT offerId FROM campaigns LIMIT 1').get();
} catch (error) {
    if (error.code === 'SQLITE_ERROR' && error.message.includes('no such column')) {
        console.log("Migration: Ajout de la colonne 'offerId' à la table 'campaigns'.");
        db.exec('ALTER TABLE campaigns ADD COLUMN offerId INTEGER REFERENCES offers(id)');
    } else if (!error.message.includes('no such column')) {
        console.error("Échec de la vérification de la migration pour 'offerId':", error);
    }
}

// Création des tables
const createTables = () => {
    db.exec(`
        CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fullName TEXT NOT NULL,
    phone TEXT,
    socialMedia TEXT,
    balance REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP -- Assurez-vous que cette ligne est présente
);

        CREATE TABLE IF NOT EXISTS campaigns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            clientId INTEGER,
            offerId INTEGER,
            offerSold REAL,
            budgetPlanned REAL,
            budgetSpent REAL DEFAULT 0,
            status TEXT DEFAULT 'active',
            startDate TEXT,
            endDate TEXT,
            FOREIGN KEY (clientId) REFERENCES clients (id),
            FOREIGN KEY (offerId) REFERENCES offers(id)
        );

        CREATE TABLE IF NOT EXISTS payments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            clientId INTEGER,
            amount REAL,
            date TEXT,
            description TEXT,
            type TEXT DEFAULT 'payment',
            FOREIGN KEY (clientId) REFERENCES clients (id)
        );

        CREATE TABLE IF NOT EXISTS offers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            budget REAL NOT NULL,
            duration INTEGER NOT NULL,
            networks TEXT NOT NULL -- Sera stocké en tant que chaîne JSON
        );
    `);
};

// === PRÉPARATION DES REQUÊTES ===
const preparedStatements = {
    getClients: db.prepare('SELECT * FROM clients ORDER BY fullName'),
    getClientBalances: db.prepare('SELECT id, fullName, balance FROM clients WHERE balance != 0 ORDER BY balance')
};

// === CONFIGURATION DE LA FENÊTRE ===
function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        title: 'Ad Manager - Gestionnaire de Campagnes Publicitaires',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            enableRemoteModule: false,
            allowRunningInsecureContent: false
        },
        show: false
    });

    mainWindow.loadFile('index.html');

    // Afficher la fenêtre quand elle est prête
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Outils de développement en mode développement
    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools();
    }

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith('https')) {
            shell.openExternal(url);
            return { action: 'deny' };
        }
        return { action: 'allow' };
    });
}

// === GESTIONNAIRES IPC POUR LES CLIENTS ===
const clientHandlers = {
    getClients: async () => {
        try {
            const stmt = db.prepare('SELECT * FROM clients ORDER BY fullName');
            return stmt.all();
        } catch (error) {
            console.error('Erreur lors de la récupération des clients:', error);
            throw error;
        }
    },

    addClient: async (event, client) => {
        try {
            const stmt = db.prepare('INSERT INTO clients (fullName, phone, fbPage, balance) VALUES (?, ?, ?, ?)');
            const info = stmt.run(client.fullName, client.phone, client.fbPage, client.balance || 0);
            return { id: info.lastInsertRowid };
        } catch (error) {
            console.error('Erreur lors de l\'ajout du client:', error);
            throw error;
        }
    },

    updateClient: async (event, client) => {
        try {
            const stmt = db.prepare('UPDATE clients SET fullName = ?, phone = ?, fbPage = ?, balance = ? WHERE id = ?');
            const info = stmt.run(client.fullName, client.phone, client.fbPage, client.balance, client.id);
            return { changes: info.changes };
        } catch (error) {
            console.error('Erreur lors de la mise à jour du client:', error);
            throw error;
        }
    },

    deleteClient: async (event, clientId) => {
        try {
            const stmt = db.prepare('DELETE FROM clients WHERE id = ?');
            const info = stmt.run(clientId);
            return { changes: info.changes };
        } catch (error) {
            console.error('Erreur lors de la suppression du client:', error);
            throw error;
        }
    }
};

// === GESTIONNAIRES IPC POUR LES CAMPAGNES ===
const campaignHandlers = {
    getCampaigns: async () => {
        try {
            const stmt = db.prepare(`
                SELECT campaigns.*, clients.fullName as clientName 
                FROM campaigns 
                LEFT JOIN clients ON campaigns.clientId = clients.id 
                ORDER BY campaigns.startDate DESC
            `);
            return stmt.all();
        } catch (error) {
            console.error('Erreur lors de la récupération des campagnes:', error);
            throw error;
        }
    },

    addCampaign: async (event, campaign) => {
        try {
            const stmt = db.prepare(`
                INSERT INTO campaigns (name, clientId, offerId, offerSold, budgetPlanned, budgetSpent, status, startDate, endDate)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);
            const info = stmt.run(
                campaign.name,
                campaign.clientId,
                campaign.offerId,
                campaign.offerSold,
                campaign.budgetPlanned,
                campaign.budgetSpent || 0,
                campaign.status || 'active',
                campaign.startDate,
                campaign.endDate
            );
            return { id: info.lastInsertRowid };
        } catch (error) {
            console.error('Erreur lors de l\'ajout de la campagne:', error);
            throw error;
        }
    },

    updateCampaign: async (event, campaign) => {
        try {
            // Cette fonction ne met à jour que la date de début, car c'est le seul champ
            // modifiable dans l'interface utilisateur actuelle.
            if (!campaign.id || !campaign.startDate) {
                throw new Error("L'ID de la campagne et la date de début sont requis pour la mise à jour.");
            }
            const stmt = db.prepare(`
                UPDATE campaigns 
                SET startDate = ?
                WHERE id = ?
            `);
            const info = stmt.run(
                campaign.startDate,
                campaign.id
            );
            return { changes: info.changes };
        } catch (error) {
            console.error('Erreur lors de la mise à jour de la campagne:', error);
            throw error;
        }
    },

    deleteCampaign: async (event, campaignId) => {
        try {
            const stmt = db.prepare('DELETE FROM campaigns WHERE id = ?');
            const info = stmt.run(campaignId);
            return { changes: info.changes };
        } catch (error) {
            console.error('Erreur lors de la suppression de la campagne:', error);
            throw error;
        }
    },

    getCampaignById: async (event, campaignId) => {
        try {
            const stmt = db.prepare(`
                SELECT c.*, cl.fullName as clientName, o.name as offerName 
                FROM campaigns c
                LEFT JOIN clients cl ON c.clientId = cl.id
                LEFT JOIN offers o ON c.offerId = o.id
                WHERE c.id = ?
            `);
            return stmt.get(campaignId);
        } catch (error) {
            console.error('Erreur lors de la récupération de la campagne par ID:', error);
            throw error;
        }
    },

    finishCampaign: async (event, { id, budgetSpent }) => {
        const campaign = db.prepare('SELECT clientId, offerSold FROM campaigns WHERE id = ?').get(id);
        if (!campaign) {
            throw new Error('Campagne non trouvée');
        }

        const { clientId, offerSold } = campaign;

        const transaction = db.transaction(() => {
            // 1. Mettre à jour le statut et le budget dépensé de la campagne
            const finishStmt = db.prepare('UPDATE campaigns SET status = ?, budgetSpent = ? WHERE id = ?');
            finishStmt.run('finished', budgetSpent, id);

            // 2. Mettre à jour le solde du client (créer la dette)
            if (clientId && offerSold) {
                const balanceStmt = db.prepare('UPDATE clients SET balance = balance - ? WHERE id = ?');
                balanceStmt.run(offerSold, clientId);
            }
        });

        try {
            transaction();
            return { success: true };
        } catch (error) {
            console.error('Erreur lors de la transaction de finalisation de la campagne:', error);
            throw error;
        }
    }
};

// === GESTIONNAIRES IPC POUR LES PAIEMENTS ===
const paymentHandlers = {
    getPayments: async () => {
        try {
            const stmt = db.prepare(`
                SELECT payments.*, clients.fullName as clientName 
                FROM payments 
                LEFT JOIN clients ON payments.clientId = clients.id 
                ORDER BY payments.date DESC
            `);
            return stmt.all();
        } catch (error) {
            console.error('Erreur lors de la récupération des paiements:', error);
            throw error;
        }
    },

    addPayment: async (event, payment) => {
        try {
            const transaction = db.transaction(() => {
                // Ajouter le paiement
                const paymentStmt = db.prepare(`
                    INSERT INTO payments (clientId, amount, date, description, type)
                    VALUES (?, ?, ?, ?, ?)
                `);
                const paymentInfo = paymentStmt.run(
                    payment.clientId,
                    payment.amount,
                    payment.date || new Date().toISOString().split('T')[0],
                    payment.description || '',
                    payment.type || 'payment'
                );

                // Mettre à jour le solde du client
                const clientUpdateStmt = db.prepare('UPDATE clients SET balance = balance + ? WHERE id = ?');
                clientUpdateStmt.run(payment.amount, payment.clientId);
                
                return { id: paymentInfo.lastInsertRowid };
            });
            
            return transaction();
        } catch (error) {
            console.error('Erreur lors de l\'ajout du paiement:', error);
            throw error;
        }
    },

    getClientBalances: async () => {
        try {
            const stmt = db.prepare('SELECT id, fullName, balance FROM clients WHERE balance != 0 ORDER BY balance');
            return stmt.all();
        } catch (error) {
            console.error('Erreur lors de la récupération des soldes clients:', error);
            throw error;
        }
    }
};

// === GESTIONNAIRES IPC POUR LES OFFRES ===
const offerHandlers = {
    getOffers: async () => {
        try {
            const stmt = db.prepare('SELECT * FROM offers ORDER BY name');
            const offers = stmt.all();
            // On transforme la chaîne JSON 'networks' en tableau pour chaque offre
            return offers.map(offer => ({
                ...offer,
                networks: JSON.parse(offer.networks)
            }));
        } catch (error) {
            console.error('Erreur lors de la récupération des offres:', error);
            throw error;
        }
    },

    addOffer: async (event, offer) => {
        try {
            const stmt = db.prepare('INSERT INTO offers (name, price, budget, duration, networks) VALUES (?, ?, ?, ?, ?)');
            // On transforme le tableau 'networks' en chaîne JSON pour le stockage
            const networksJson = JSON.stringify(offer.networks);
            const info = stmt.run(offer.name, offer.price, offer.budget, offer.duration, networksJson);
            return { id: info.lastInsertRowid };
        } catch (error) {
            console.error('Erreur lors de l\'ajout de l\'offre:', error);
            throw error;
        }
    },

    deleteOffer: async (event, offerId) => {
        try {
            // On pourrait ajouter une vérification pour s'assurer que l'offre n'est pas utilisée dans une campagne
            const stmt = db.prepare('DELETE FROM offers WHERE id = ?');
            const info = stmt.run(offerId);
            if (info.changes === 0) {
                throw new Error('Aucune offre trouvée avec cet ID.');
            }
            return { changes: info.changes };
        } catch (error) {
            console.error('Erreur lors de la suppression de l\'offre:', error);
            throw error;
        }
    }
};

// === GESTIONNAIRES IPC POUR LE TABLEAU DE BORD ===
const dashboardHandlers = {
    getDashboardStats: async () => {
        try {
            const currentDate = new Date();
            const currentMonth = String(currentDate.getMonth() + 1).padStart(2, '0');
            const currentYear = currentDate.getFullYear();

            // Bénéfice total du mois
            const profitStmt = db.prepare(`
                SELECT SUM(offerSold - budgetSpent) as totalProfit
                FROM campaigns
                WHERE strftime('%m', startDate) = ? AND strftime('%Y', startDate) = ?
            `);
            const profitResult = profitStmt.get(currentMonth, String(currentYear));

            // Total encaissé
            const collectedStmt = db.prepare(`
                SELECT SUM(amount) as totalCollected
                FROM payments
                WHERE strftime('%m', date) = ? AND strftime('%Y', date) = ? AND type = 'payment'
            `);
            const collectedResult = collectedStmt.get(currentMonth, String(currentYear));

            // Total dépensé
            const spentStmt = db.prepare(`
                SELECT SUM(budgetSpent) as totalSpent
                FROM campaigns
                WHERE strftime('%m', startDate) = ? AND strftime('%Y', startDate) = ?
            `);
            const spentResult = spentStmt.get(currentMonth, String(currentYear));

            // Nombre de nouveaux clients
            const newClientsStmt = db.prepare(`
                SELECT COUNT(*) as newClients
                FROM clients
                WHERE strftime('%m', created_at) = ? AND strftime('%Y', created_at) = ?
            `);
            const newClientsResult = newClientsStmt.get(currentMonth, String(currentYear));

            return {
                totalProfit: profitResult.totalProfit || 0,
                totalCollected: collectedResult.totalCollected || 0,
                totalSpent: spentResult.totalSpent || 0,
                newClients: newClientsResult.newClients
            };
        } catch (error) {
            console.error('Erreur lors de la récupération des statistiques:', error);
            throw error;
        }
    }
};

// === ENREGISTREMENT DES HANDLERS IPC ===
const registerIPC = () => {
    // Clients
    ipcMain.handle('db:get-clients', clientHandlers.getClients);
    ipcMain.handle('db:add-client', clientHandlers.addClient);
    ipcMain.handle('db:update-client', clientHandlers.updateClient);
    ipcMain.handle('db:delete-client', clientHandlers.deleteClient);

    // Campagnes
    ipcMain.handle('db:get-campaigns', campaignHandlers.getCampaigns);
    ipcMain.handle('db:add-campaign', campaignHandlers.addCampaign);
    ipcMain.handle('db:update-campaign', campaignHandlers.updateCampaign);
    ipcMain.handle('db:delete-campaign', campaignHandlers.deleteCampaign);
    ipcMain.handle('db:finish-campaign', campaignHandlers.finishCampaign);
    ipcMain.handle('db:get-campaign-by-id', campaignHandlers.getCampaignById);

    // Paiements
    ipcMain.handle('db:get-payments', paymentHandlers.getPayments);
    ipcMain.handle('db:add-payment', paymentHandlers.addPayment);
    ipcMain.handle('db:get-client-balances', paymentHandlers.getClientBalances);

    // Offres
    ipcMain.handle('db:get-offers', offerHandlers.getOffers);
    ipcMain.handle('db:add-offer', offerHandlers.addOffer);
    ipcMain.handle('db:delete-offer', offerHandlers.deleteOffer);

    // Dashboard
    ipcMain.handle('db:get-dashboard-stats', dashboardHandlers.getDashboardStats);
};

// === ÉVÉNEMENTS DE L'APPLICATION ===
app.whenReady().then(() => {
    createTables();
    registerIPC();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        db.close();
        app.quit();
    }
});