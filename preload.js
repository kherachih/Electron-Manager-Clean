// preload.js
const { contextBridge, ipcRenderer } = require('electron');

// On expose un objet 'dbApi' à la fenêtre du renderer
contextBridge.exposeInMainWorld('dbApi', {
    // --- Clients ---
    getClients: () => ipcRenderer.invoke('db:get-clients'),
    addClient: (client) => ipcRenderer.invoke('db:add-client', client),
    updateClient: (client) => ipcRenderer.invoke('db:update-client', client),
    deleteClient: (clientId) => ipcRenderer.invoke('db:delete-client', clientId),

    // --- Campagnes ---
    getCampaigns: () => ipcRenderer.invoke('db:get-campaigns'),
    addCampaign: (campaign) => ipcRenderer.invoke('db:add-campaign', campaign),
    updateCampaign: (campaign) => ipcRenderer.invoke('db:update-campaign', campaign),
    deleteCampaign: (campaignId) => ipcRenderer.invoke('db:delete-campaign', campaignId),
    finishCampaign: (data) => ipcRenderer.invoke('db:finish-campaign', data),
    getCampaignById: (id) => ipcRenderer.invoke('db:get-campaign-by-id', id),


    // --- Paiements ---
    getPayments: () => ipcRenderer.invoke('db:get-payments'),
    addPayment: (payment) => ipcRenderer.invoke('db:add-payment', payment),
    getClientBalances: () => ipcRenderer.invoke('db:get-client-balances'),

    // --- Offres (NOUVEAU) ---
    getOffers: () => ipcRenderer.invoke('db:get-offers'),
    addOffer: (offer) => ipcRenderer.invoke('db:add-offer', offer),
    deleteOffer: (offerId) => ipcRenderer.invoke('db:delete-offer', offerId),

    // --- Dashboard ---
    getDashboardStats: () => ipcRenderer.invoke('db:get-dashboard-stats'),
});
