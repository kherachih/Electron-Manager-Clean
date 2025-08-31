document.addEventListener('DOMContentLoaded', () => {
    // --- 1. Element References ---
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page');

    // Table Bodies
    const clientTableBody = document.getElementById('clientTableBody');
    const campaignTableBody = document.getElementById('campaignTableBody');
    const debtTableBody = document.getElementById('debtTableBody');
    const offerTableBody = document.getElementById('offerTableBody');

    // Modals & Forms
    const clientModal = document.getElementById('clientModal');
    const clientForm = document.getElementById('clientForm');
    const campaignModal = document.getElementById('campaignModal');
    const campaignForm = document.getElementById('campaignForm');
    const offerModal = document.getElementById('offerModal');
    const offerForm = document.getElementById('offerForm');
    const editCampaignModal = document.getElementById('editCampaignModal');
    const editCampaignForm = document.getElementById('editCampaignForm');
    const finalizeCampaignModal = document.getElementById('finalizeCampaignModal');
    const finalizeCampaignForm = document.getElementById('finalizeCampaignForm');
    const paymentConfirmationModal = document.getElementById('paymentConfirmationModal');

    // Campaign Modal Fields
    const campaignClient = document.getElementById('campaignClient');
    const campaignOfferSelect = document.getElementById('campaignOfferSelect');
    const campaignStartDateInput = document.getElementById('campaignStartDate');

    // Finalize Campaign Modal Fields
    const consumedBudget = document.getElementById('consumedBudget');

    // Edit Campaign Modal Fields
    const editCampaignId = document.getElementById('editCampaignId');
    const editCampaignClientName = document.getElementById('editCampaignClientName');
    const editCampaignOfferName = document.getElementById('editCampaignOfferName');
    const editCampaignStartDate = document.getElementById('editCampaignStartDate');

    // Global state
    let offersForCampaign = [];
    
    // --- 2. Initialization ---
    function showPage(pageId) {
        pages.forEach(page => page.classList.add('hidden'));
        const targetPage = document.getElementById(pageId);
        
        navLinks.forEach(link => {
            if (link.getAttribute('href') === `#${pageId}`) {
                link.classList.add('bg-slate-700');
            } else {
                link.classList.remove('bg-slate-700');
            }
        });

        if (targetPage) {
            targetPage.classList.remove('hidden');
            // Charger les données de la page active
            switch (pageId) {
                case 'dashboard': initDashboard(); break;
                case 'clients': loadClients(); break;
                case 'campaigns': loadCampaigns(); break;
                case 'offers': loadOffers(); break;
                case 'payments': loadPayments(); break;
            }
        }
    }

    function setupNavigation() {
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const pageId = link.getAttribute('href').substring(1);
                showPage(pageId);
            });
        });
    }

    function initializeApp() {
        setupNavigation();
        setupModalListeners();
        setupFormListeners();
        
        // Affiche la page initiale
        showPage('dashboard');
    }

    initializeApp();

    // --- 3. Data Loading Functions ---
    async function loadClients() {
        clientTableBody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-slate-500">Chargement des clients...</td></tr>';
        try {
            const clients = await window.dbApi.getClients();
            clientTableBody.innerHTML = '';
            
            if (clients.length === 0) {
                clientTableBody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-slate-500">Aucun client trouvé.</td></tr>';
                return;
            }
            
            clients.forEach(client => {
                const row = document.createElement('tr');
                row.className = 'border-b hover:bg-slate-50';
                
                // Gérer l'affichage des réseaux sociaux
                let socialMediaLinks = '';
                if (client.socialMedia) {
                    if (client.socialMedia.facebook) {
                        socialMediaLinks += `<a href="${client.socialMedia.facebook}" target="_blank" class="text-blue-600 hover:underline mr-2"><svg class="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clip-rule="evenodd"></path></svg></a>`;
                    }
                    if (client.socialMedia.instagram) {
                        socialMediaLinks += `<a href="https://instagram.com/${client.socialMedia.instagram}" target="_blank" class="text-pink-600 hover:underline mr-2"><svg class="w-6 h-6 text-pink-600" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.386 1.363.435 2.427.048 1.067.06 1.407.06 3.808s-.012 2.741-.06 3.808c-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.386-2.427.435-1.067.048-1.407.06-3.808.06s-2.741-.012-3.808-.06c-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.386-1.363-.435-2.427-.048-1.067-.06-1.407-.06-3.808s.012-2.741.06-3.808c.049-1.064.218 1.791.465 2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 016.08 2.525c.636-.247 1.363-.386 2.427-.435C9.531 2.013 9.885 2 12.315 2zM12 7a5 5 0 100 10 5 5 0 000-10zm0 8a3 3 0 110-6 3 3 0 010 6zm5.75-9.25a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5z" clip-rule="evenodd"></path></svg></a>`;
                    }
                    if (client.socialMedia.tiktok) {
                        socialMediaLinks += `<a href="https://tiktok.com/@${client.socialMedia.tiktok}" target="_blank" class="text-black hover:underline mr-2"><svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-2.43.05-4.86-.95-6.43-2.8-1.51-1.8-2.2-4.14-2.08-6.35.17-2.89 1.91-5.11 4.19-6.51 2.46-1.52 5.38-1.66 7.92-.37.04 1.52.02 3.04.01 4.56-.95-.31-1.9-.52-2.85-.63-1.92-.23-3.84.07-5.54.87-1.9 1.12-2.95 3.14-2.95 5.36 0 2.14 1.02 4.14 2.92 5.23 1.52.89 3.33 1.17 5.03.74 1.2-.31 2.25-1.15 2.85-2.34.62-1.21.76-2.6.76-3.96.01-2.56-.01-5.12.01-7.68z"></path></svg></a>`;
                    }
                }
                
                if (!socialMediaLinks) {
                    socialMediaLinks = '<span class="text-slate-400">Aucun réseau</span>';
                }

                let phoneHtml = client.phone;
                if (client.phone) {
                    let phoneNumber = client.phone.startsWith('0') ? '213' + client.phone.substring(1) : client.phone;
                    phoneHtml = `<a href="https://wa.me/${phoneNumber}" target="_blank" class="text-blue-600 hover:underline">${client.phone}</a>`;
                }
                
                row.innerHTML = `
                    <td class="p-4">${client.fullName}</td>
                    <td class="p-4">${phoneHtml}</td>
                    <td class="p-4 flex items-center">${socialMediaLinks}</td>
                    <td class="p-4">
                        <button class="text-blue-600 hover:text-blue-800 mr-2" onclick="viewClientDetails('${client.id}')">Détails</button>
                        <button class="text-red-600 hover:text-red-800" onclick="deleteClient('${client.id}')">Supprimer</button>
                    </td>
                `;
                clientTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des clients:', error);
            clientTableBody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-red-500">Erreur lors du chargement des données.</td></tr>';
        }
    }
    
    async function loadCampaigns() {
        campaignTableBody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-500">Chargement des campagnes...</td></tr>';
        try {
            const campaigns = await window.dbApi.getCampaigns();
            campaignTableBody.innerHTML = '';
    
            if (campaigns.length === 0) {
                campaignTableBody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-500">Aucune campagne trouvée.</td></tr>';
                return;
            }
    
            campaigns.forEach(campaign => {
                const row = document.createElement('tr');
                row.className = 'border-b hover:bg-slate-50';
    
                const now = new Date();
                const startDate = new Date(campaign.startDate + 'T00:00:00');
                const endDate = new Date(campaign.endDate + 'T23:59:59');
    
                const isOver = now > endDate;
                let status = campaign.status;
                if (status === 'active' && isOver) {
                    status = 'awaiting-finalization';
                }
    
                let progressionHtml = '';
                if (status === 'active') {
                    const diffTime = endDate.getTime() - now.getTime();
                    const remainingDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    progressionHtml = remainingDays > 0 ? `${remainingDays} jour(s) restant(s)` : `Se termine aujourd'hui`;
                } else {
                    progressionHtml = `<span class="text-slate-500">Terminée</span>`;
                }
    
                let budgetHtml = `$${campaign.budgetPlanned.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
                if (status === 'finished' && campaign.budgetSpent > 0) {
                    budgetHtml = `$${campaign.budgetSpent.toLocaleString('en-US', { minimumFractionDigits: 2 })} / <span class="text-slate-500">$${campaign.budgetPlanned.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>`;
                }
    
                let statusText, statusClass;
                switch (status) {
                    case 'active':
                        statusText = 'Active';
                        statusClass = 'bg-green-100 text-green-800';
                        break;
                    case 'awaiting-finalization':
                        statusText = 'À finaliser';
                        statusClass = 'bg-yellow-100 text-yellow-800';
                        break;
                    default:
                        statusText = 'Terminée';
                        statusClass = 'bg-gray-100 text-gray-800';
                }

                let actionsHtml = `<span class="text-slate-400">Aucune action</span>`;
                if (status === 'active') {
                    actionsHtml = `<button class="text-blue-600 hover:text-blue-800 mr-2" onclick="editCampaign('${campaign.id}')">Modifier</button> <button class="text-red-600 hover:text-red-800" onclick="deleteCampaign('${campaign.id}')">Supprimer</button>`;
                } else if (status === 'awaiting-finalization') {
                    actionsHtml = `<button class="text-green-600 hover:text-green-800" onclick="finishCampaign('${campaign.id}', ${campaign.budgetPlanned}, '${campaign.clientId}', ${campaign.offerSold})">Terminer</button>`;
                }
    
                row.innerHTML = `
                    <td class="p-4">${campaign.clientName || 'N/A'}</td>
                    <td class="p-4">${startDate.toLocaleDateString('fr-FR')}</td>
                    <td class="p-4">${campaign.offerSold.toLocaleString('fr-FR')} DA</td>
                    <td class="p-4">${budgetHtml}</td>
                    <td class="p-4">${progressionHtml}</td>
                    <td class="p-4"><span class="px-2 py-1 text-xs rounded-full ${statusClass}">${statusText}</span></td>
                    <td class="p-4 text-center">${actionsHtml}</td>
                `;
                campaignTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des campagnes:', error);
            campaignTableBody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-red-500">Erreur lors du chargement des données.</td></tr>';
        }
    }
    
    async function loadPayments() {
        debtTableBody.innerHTML = '<tr><td colspan="3" class="p-4 text-center text-slate-500">Chargement des paiements...</td></tr>';
        try {
            const balances = await window.dbApi.getClientBalances();
            debtTableBody.innerHTML = '';
            
            if (balances.length === 0) {
                debtTableBody.innerHTML = '<tr><td colspan="3" class="p-4 text-center text-slate-500">Aucun solde trouvé.</td></tr>';
                return;
            }
            
            balances.forEach(payment => {
                const row = document.createElement('tr');
                row.className = 'border-b hover:bg-slate-50';
                
                const balanceClass = payment.balance < 0 ? 'text-red-600' : 'text-green-600';
                const statusText = payment.balance < 0 ? 'Dette' : payment.balance > 0 ? 'Crédit' : 'À jour';
                const statusClass = payment.balance < 0 ? 'bg-red-100 text-red-800' : payment.balance > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
                
                row.innerHTML = `
                    <td class="p-4">${payment.fullName}</td>
                    <td class="p-4 font-medium ${balanceClass}">${payment.balance.toLocaleString('fr-FR')} DA</td>
                    <td class="p-4">
                        <span class="px-2 py-1 text-xs rounded-full ${statusClass}">${statusText}</span>
                        <button class="text-blue-600 hover:text-blue-800 ml-2" onclick="recordPayment('${payment.id}')">Enregistrer paiement</button>
                    </td>
                `;
                debtTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des paiements:', error);
            debtTableBody.innerHTML = '<tr><td colspan="3" class="p-4 text-center text-red-500">Erreur lors du chargement des données.</td></tr>';
        }
    }
    
    async function loadOffers() {
        if (!offerTableBody) return;
        offerTableBody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-500">Chargement des offres...</td></tr>';
        try {
            const offers = await window.dbApi.getOffers();
            offerTableBody.innerHTML = '';

            if (offers.length === 0) {
                offerTableBody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-500">Aucune offre trouvée.</td></tr>';
                return;
            }

            offers.forEach(offer => {
                const row = document.createElement('tr');
                row.className = 'border-b hover:bg-slate-50';

                const networksHtml = offer.networks.map(net => 
                    `<span class="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 mr-1">${net}</span>`
                ).join(' ');

                row.innerHTML = `
                    <td class="p-4">${offer.name}</td>
                    <td class="p-4">${offer.price.toLocaleString('fr-FR')} DA</td>
                    <td class="p-4">$${offer.budget.toLocaleString('en-US')}</td>
                    <td class="p-4">${offer.duration}</td>
                    <td class="p-4">${networksHtml}</td>
                    <td class="p-4">
                        <button class="text-blue-600 hover:text-blue-800 mr-2" onclick="viewOfferDetails('${offer.id}')">Détails</button>
                        <button class="text-red-600 hover:text-red-800" onclick="deleteOffer('${offer.id}')">Supprimer</button>
                    </td>
                `;
                offerTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des offres:', error);
            offerTableBody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-red-500">Erreur lors du chargement des données.</td></tr>';
        }
    }

    // --- 4. Dashboard Initialization ---
    async function initDashboard() {
        try {
            const stats = await window.dbApi.getDashboardStats();
            
            document.querySelector('#totalProfit').textContent = `${stats.totalProfit.toLocaleString('fr-FR')} DA`;
            document.querySelector('#totalCollected').textContent = `${stats.totalCollected.toLocaleString('fr-FR')} DA`;
            document.querySelector('#totalSpent').textContent = `$${stats.totalSpent.toFixed(2)}`;
            document.querySelector('#newClients').textContent = stats.newClients;
            
            initProfitChart();
            initTopClientsChart();
        } catch (error) {
            console.error("Erreur lors de l'initialisation du tableau de bord:", error);
        }
    }
    
    function initProfitChart() {
        const ctx = document.getElementById('profitChart');
        if (!ctx) return;
        
        new Chart(ctx.getContext('2d'), {
            type: 'line',
            data: {
                labels: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'],
                datasets: [{
                    label: 'Bénéfices (DA)',
                    data: [120000, 150000, 180000, 140000, 200000, 185400],
                    borderColor: 'rgb(75, 192, 192)',
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { beginAtZero: true } }
            }
        });
    }
    
    function initTopClientsChart() {
        const ctx = document.getElementById('topClientsChart');
        if (!ctx) return;
        
        new Chart(ctx.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['Client A', 'Client B', 'Client C', 'Client D'],
                datasets: [{
                    data: [30000, 50000, 45000, 60400],
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
    
    // --- 5. Utility Functions ---
    function showNotification(message, type) {
        const notification = document.createElement('div');
        const bgColor = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';
        notification.className = `fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 ${bgColor} text-white`;
        notification.textContent = message;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
    }
    
    // --- 6. Modal Management ---
    function showClientModal() { clientModal?.classList.remove('hidden'); }
    function hideClientModal() {
        if (clientModal) {
            clientModal.classList.add('hidden');
            clientForm.reset();
            ['facebookField', 'instagramField', 'tiktokField'].forEach(id => document.getElementById(id).classList.add('hidden'));
            ['hasFacebook', 'hasInstagram', 'hasTiktok'].forEach(id => document.getElementById(id).checked = false);
        }
    }
    
    function showCampaignModal() {
        if (!campaignModal) return;
        campaignModal.classList.remove('hidden');
        loadClientsForCampaign();
        loadOffersForCampaign();
    }
    
    function hideCampaignModal() {
        if (campaignModal) {
            campaignModal.classList.add('hidden');
            campaignForm.reset();
            ['campaignOfferPrice', 'campaignOfferBudget', 'campaignOfferDuration', 'campaignOfferEndDate'].forEach(id => document.getElementById(id).textContent = '--');
        }
    }

    function showOfferModal() { offerModal?.classList.remove('hidden'); }
    function hideOfferModal() {
        if (offerModal) {
            offerModal.classList.add('hidden');
            offerForm.reset();
        }
    }

    function hidePaymentConfirmationModal() {
        paymentConfirmationModal.classList.add('hidden');
    }
    
    async function loadClientsForCampaign() {
        try {
            const clients = await window.dbApi.getClients();
            campaignClient.innerHTML = '<option value="" disabled selected>Sélectionner un client</option>';
            clients.forEach(client => {
                const option = document.createElement('option');
                option.value = client.id;
                option.textContent = client.fullName;
                campaignClient.appendChild(option);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des clients:', error);
        }
    }
    
    async function loadOffersForCampaign() {
        try {
            offersForCampaign = await window.dbApi.getOffers();
            campaignOfferSelect.innerHTML = '<option value="" disabled selected>Sélectionner une offre</option>';
            offersForCampaign.forEach(offer => {
                const option = document.createElement('option');
                option.value = offer.id;
                option.textContent = `${offer.name} (${offer.price} DA, Budget $${offer.budget})`;
                campaignOfferSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des offres:', error);
            showNotification('Erreur de chargement des offres', 'error');
        }
    }

    // --- 7. Event & Form Listeners ---
    function setupModalListeners() {
        document.getElementById('addClientBtn')?.addEventListener('click', showClientModal);
        document.getElementById('addCampaignBtn')?.addEventListener('click', showCampaignModal);
        document.getElementById('addOfferBtn')?.addEventListener('click', showOfferModal);

        document.getElementById('closeClientModal')?.addEventListener('click', hideClientModal);
        document.getElementById('cancelClientBtn')?.addEventListener('click', hideClientModal);
        document.getElementById('closeCampaignModal')?.addEventListener('click', hideCampaignModal);
        document.getElementById('cancelCampaignBtn')?.addEventListener('click', hideCampaignModal);
        document.getElementById('closeOfferModal')?.addEventListener('click', hideOfferModal);
        document.getElementById('cancelOfferBtn')?.addEventListener('click', hideOfferModal);
        document.getElementById('closeEditCampaignModal')?.addEventListener('click', () => editCampaignModal.classList.add('hidden'));
        document.getElementById('cancelEditCampaignBtn')?.addEventListener('click', () => editCampaignModal.classList.add('hidden'));
        document.getElementById('closeFinalizeModal')?.addEventListener('click', () => finalizeCampaignModal.classList.add('hidden'));
        document.getElementById('cancelFinalizeBtn')?.addEventListener('click', () => finalizeCampaignModal.classList.add('hidden'));

        // New listeners for payment confirmation modal
        document.getElementById('confirmPaymentBtn')?.addEventListener('click', handleConfirmPayment);
        document.getElementById('skipPaymentBtn')?.addEventListener('click', handleSkipPayment);
        document.getElementById('cancelPaymentConfirmationBtn')?.addEventListener('click', hidePaymentConfirmationModal);
    }

    function setupFormListeners() {
        clientForm?.addEventListener('submit', handleAddClient);
        campaignForm?.addEventListener('submit', handleAddCampaign);
        offerForm?.addEventListener('submit', handleAddOffer);
        editCampaignForm?.addEventListener('submit', handleEditCampaign);
        finalizeCampaignForm?.addEventListener('submit', handleFinalizeCampaign);

        campaignOfferSelect?.addEventListener('change', updateCampaignSummary);
        campaignStartDateInput?.addEventListener('change', updateCampaignSummary);

        document.getElementById('hasFacebook')?.addEventListener('change', (e) => document.getElementById('facebookField').classList.toggle('hidden', !e.target.checked));
        document.getElementById('hasInstagram')?.addEventListener('change', (e) => document.getElementById('instagramField').classList.toggle('hidden', !e.target.checked));
        document.getElementById('hasTiktok')?.addEventListener('change', (e) => document.getElementById('tiktokField').classList.toggle('hidden', !e.target.checked));
    }

    // --- 8. Form Handlers ---
    async function handleAddClient(e) {
        e.preventDefault();
        const client = {
            fullName: document.getElementById('clientName').value,
            phone: document.getElementById('clientPhone').value,
            socialMedia: {}
        };
        
        const socialInputs = [
            { checkbox: document.getElementById('hasFacebook'), input: document.getElementById('clientFbPage'), key: 'facebook' },
            { checkbox: document.getElementById('hasInstagram'), input: document.getElementById('clientInstagramPage'), key: 'instagram' },
            { checkbox: document.getElementById('hasTiktok'), input: document.getElementById('clientTiktokPage'), key: 'tiktok' }
        ];

        socialInputs.forEach(({ checkbox, input, key }) => {
            if (checkbox.checked && input.value) client.socialMedia[key] = input.value;
        });
        
        try {
            await window.dbApi.addClient(client);
            hideClientModal();
            showNotification('Client ajouté avec succès!', 'success');
            if (!document.getElementById('clients').classList.contains('hidden')) loadClients();
        } catch (error) {
            console.error("Erreur lors de l'ajout du client:", error);
            showNotification("Erreur lors de l'ajout du client", 'error');
        }
    }
    
    async function handleAddCampaign(e) {
        e.preventDefault();
        const offerId = parseInt(campaignOfferSelect.value);
        const selectedOffer = offersForCampaign.find(o => o.id === offerId);
        if (!selectedOffer) {
            showNotification('Veuillez sélectionner une offre valide.', 'error');
            return;
        }

        const startDateStr = campaignStartDateInput.value;
        if (!startDateStr) {
            showNotification('Veuillez sélectionner une date de début.', 'error');
            return;
        }

        const startDate = new Date(startDateStr);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + selectedOffer.duration);

        const campaign = {
            name: document.getElementById('campaignName').value,
            clientId: parseInt(document.getElementById('campaignClient').value),
            offerId: selectedOffer.id,
            offerSold: selectedOffer.price,
            budgetPlanned: selectedOffer.budget,
            budgetSpent: 0,
            status: 'active',
            startDate: startDateStr,
            endDate: endDate.toISOString().split('T')[0]
        };
        
        try {
            await window.dbApi.addCampaign(campaign);
            hideCampaignModal();
            showNotification('Campagne créée avec succès!', 'success');
            if (!document.getElementById('campaigns').classList.contains('hidden')) loadCampaigns();
        } catch (error) {
            console.error('Erreur lors de la création de la campagne:', error);
            showNotification('Erreur lors de la création de la campagne', 'error');
        }
    }

    async function handleAddOffer(e) {
        e.preventDefault();
        const platforms = Array.from(offerForm.querySelectorAll('input[name="platforms"]:checked')).map(cb => cb.value);
        if (platforms.length === 0) {
            showNotification('Veuillez sélectionner au moins une plateforme.', 'error');
            return;
        }

        const offer = {
            name: document.getElementById('offerName').value,
            price: parseFloat(document.getElementById('offerPrice').value),
            budget: parseFloat(document.getElementById('offerBudget').value),
            duration: parseInt(document.getElementById('offerDuration').value),
            platforms: platforms
        };

        try {
            await window.dbApi.addOffer(offer);
            hideOfferModal();
            showNotification('Offre créée avec succès!', 'success');
            if (!document.getElementById('offers').classList.contains('hidden')) loadOffers();
        } catch (error) {
            console.error("Erreur lors de la création de l'offre:", error);
            showNotification("Erreur lors de la création de l'offre", 'error');
        }
    }

    async function handleEditCampaign(e) {
        e.preventDefault();
        const campaignData = {
            id: editCampaignId.value,
            startDate: editCampaignStartDate.value,
        };

        try {
            await window.dbApi.updateCampaign(campaignData);
            editCampaignModal.classList.add('hidden');
            loadCampaigns();
            showNotification('Campagne modifiée avec succès', 'success');
        } catch (error) {
            console.error('Erreur lors de la modification de la campagne:', error);
            showNotification('Erreur lors de la modification', 'error');
        }
    }

    function handleFinalizeCampaign(e) {
        e.preventDefault();
        const campaignId = document.getElementById('finalizeCampaignId').value;
        const spentBudget = document.getElementById('consumedBudget').value;
        const clientId = document.getElementById('finalizeClientId').value;
        const offerSold = document.getElementById('finalizeOfferSold').value;

        if (isNaN(parseFloat(spentBudget)) || parseFloat(spentBudget) < 0) {
            showNotification('Veuillez entrer un montant de budget valide.', 'error');
            return;
        }

        finalizeCampaignModal.classList.add('hidden');

        document.getElementById('paymentConfirmCampaignId').value = campaignId;
        document.getElementById('paymentConfirmSpentBudget').value = spentBudget;
        document.getElementById('paymentConfirmClientId').value = clientId;
        document.getElementById('paymentConfirmOfferSold').value = offerSold;
        document.getElementById('paymentConfirmAmount').textContent = `${parseFloat(offerSold).toLocaleString('fr-FR')} DA`;
        
        paymentConfirmationModal.classList.remove('hidden');
    }

    async function handleConfirmPayment() {
        const campaignId = document.getElementById('paymentConfirmCampaignId').value;
        const spentBudget = parseFloat(document.getElementById('paymentConfirmSpentBudget').value);
        const clientId = document.getElementById('paymentConfirmClientId').value;
        const offerSold = parseFloat(document.getElementById('paymentConfirmOfferSold').value);

        try {
            await window.dbApi.addPayment({
                clientId: clientId,
                amount: offerSold,
                description: `Paiement pour la campagne terminée (ID: ${campaignId})`
            });

            await window.dbApi.finishCampaign({ id: campaignId, budgetSpent: spentBudget });

            hidePaymentConfirmationModal();
            loadCampaigns();
            if (!document.getElementById('payments').classList.contains('hidden')) {
                loadPayments();
            }
            showNotification('Paiement enregistré et campagne terminée!', 'success');
        } catch (error) {
            console.error('Erreur lors de la confirmation du paiement:', error);
            showNotification('Erreur: ' + error.message, 'error');
        }
    }

    async function handleSkipPayment() {
        const campaignId = document.getElementById('paymentConfirmCampaignId').value;
        const spentBudget = parseFloat(document.getElementById('paymentConfirmSpentBudget').value);

        try {
            await window.dbApi.finishCampaign({ id: campaignId, budgetSpent: spentBudget });

            hidePaymentConfirmationModal();
            loadCampaigns();
            if (!document.getElementById('payments').classList.contains('hidden')) {
                loadPayments();
            }
            showNotification('Campagne terminée, dette ajoutée au client.', 'info');
        } catch (error) {
            console.error('Erreur lors de la finalisation (sans paiement):', error);
            showNotification('Erreur: ' + error.message, 'error');
        }
    }

    // --- 9. Dynamic UI Functions ---
    function updateCampaignSummary() {
        const offerId = campaignOfferSelect.value;
        const startDateStr = document.getElementById('campaignStartDate').value;

        const priceSpan = document.getElementById('campaignOfferPrice');
        const budgetSpan = document.getElementById('campaignOfferBudget');
        const durationSpan = document.getElementById('campaignOfferDuration');
        const endDateSpan = document.getElementById('campaignOfferEndDate');

        if (!offerId) return;

        const selectedOffer = offersForCampaign.find(o => o.id == offerId);
        if (!selectedOffer) return;

        priceSpan.textContent = `${selectedOffer.price.toLocaleString('fr-FR')} DA`;
        budgetSpan.textContent = `$${selectedOffer.budget.toLocaleString('en-US')}`;
        durationSpan.textContent = `${selectedOffer.duration} jours`;

        if (startDateStr) {
            const startDate = new Date(startDateStr);
            const endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + selectedOffer.duration);
            endDateSpan.textContent = endDate.toLocaleDateString('fr-CA'); 
        } else {
            endDateSpan.textContent = 'Définir une date de début';
        }
    }

    // --- 10. Global Action Handlers (attached to window) ---
    window.viewClientDetails = function(clientId) {
        console.log('Voir les détails du client:', clientId);
    };
    
    window.deleteClient = async function(clientId) {
        if (confirm('Êtes-vous sûr de vouloir supprimer ce client?')) {
            try {
                await window.dbApi.deleteClient(clientId);
                loadClients();
                showNotification('Client supprimé avec succès', 'success');
            } catch (error) {
                console.error('Erreur lors de la suppression du client:', error);
                showNotification('Erreur lors de la suppression du client', 'error');
            }
        }
    };
    
    window.editCampaign = async function(campaignId) {
        try {
            const campaign = await window.dbApi.getCampaignById(campaignId);
            if (campaign) {
                editCampaignId.value = campaign.id;
                editCampaignClientName.textContent = campaign.clientName;
                editCampaignOfferName.textContent = campaign.offerName;
                editCampaignStartDate.value = campaign.startDate;
                editCampaignModal.classList.remove('hidden');
            } else {
                showNotification('Campagne non trouvée.', 'error');
            }
        } catch (error) {
            console.error('Erreur lors du chargement de la campagne pour modification:', error);
            showNotification('Erreur de chargement de la campagne', 'error');
        }
    };

    window.deleteCampaign = async function(campaignId) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette campagne? Cette action est irréversible.')) {
            try {
                await window.dbApi.deleteCampaign(campaignId);
                loadCampaigns();
                showNotification('Campagne supprimée avec succès', 'success');
            } catch (error) {
                console.error('Erreur lors de la suppression de la campagne:', error);
                showNotification('Erreur lors de la suppression de la campagne', 'error');
            }
        }
    };

    window.finishCampaign = function(campaignId, plannedBudget, clientId, offerSold) {
        document.getElementById('finalizeCampaignId').value = campaignId;
        document.getElementById('initialBudget').textContent = `$${plannedBudget.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
        document.getElementById('consumedBudget').value = plannedBudget.toString();
        document.getElementById('finalizeClientId').value = clientId;
        document.getElementById('finalizeOfferSold').value = offerSold;

        finalizeCampaignModal.classList.remove('hidden');
        consumedBudget.focus();
    };

    window.recordPayment = function(clientId) {
        console.log('Enregistrer un paiement pour le client:', clientId);
    };

    window.viewOfferDetails = function(offerId) {
        console.log("Voir les détails de l'offre:", offerId);
    };

    window.deleteOffer = async function(offerId) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette offre?')) {
            try {
                await window.dbApi.deleteOffer(offerId);
                loadOffers();
                showNotification('Offre supprimée avec succès', 'success');
            } catch (error) {
                console.error("Erreur lors de la suppression de l'offre:", error);
                showNotification("Erreur lors de la suppression de l'offre", 'error');
            }
        }
    };
});
