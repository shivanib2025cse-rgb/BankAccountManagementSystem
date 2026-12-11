/**
 * Bank Account Management System - Modern Client Application
 * Clean Vanilla ES6+ Implementation with Enterprise Banking Capabilities
 */

const App = (() => {
    // ---- UI helpers: line icons, readable labels, Cr / Dr ledger marks ----
    const ICON_PATHS = {
        "check": "<path d=\"M20 6 9 17l-5-5\"/>",
        "x": "<path d=\"M18 6 6 18M6 6l12 12\"/>",
        "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4M12 8h.01\"/>",
        "deposit": "<path d=\"M12 3v12\"/><path d=\"m7 10 5 5 5-5\"/><path d=\"M5 21h14\"/>",
        "withdraw": "<path d=\"M12 15V3\"/><path d=\"m7 8 5-5 5 5\"/><path d=\"M5 21h14\"/>",
        "trending": "<path d=\"m22 7-8.5 8.5-5-5L2 17\"/><path d=\"M16 7h6v6\"/>",
        "snowflake": "<path d=\"M12 2v20M2 12h20M5 5l14 14M19 5 5 19\"/>",
        "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4\"/>",
        "book": "<path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>",
        "list": "<path d=\"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01\"/>",
        "card": "<rect width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"2\"/><path d=\"M2 10h20\"/>",
        "unlock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 9.9-1\"/>",
        "user": "<circle cx=\"12\" cy=\"8\" r=\"5\"/><path d=\"M20 21a8 8 0 0 0-16 0\"/>",
        "pin": "<path d=\"M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>",
        "download": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5\"/><path d=\"M12 15V3\"/>",
        "printer": "<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><path d=\"M6 9V3h12v6\"/><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\"/>"
};
    const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
    const KEEP_UPPER = new Set(['FD', 'EMI', 'OD', 'IFSC', 'KYC', 'PIN', 'CSV']);
    const humanize = (value) => {
        if (value === null || value === undefined) return '';
        const words = String(value).replace(/_/g, ' ').toLowerCase().split(' ');
        return words.map((w, i) => KEEP_UPPER.has(w.toUpperCase()) ? w.toUpperCase() : (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(' ');
    };
    const CREDIT_TYPES = ['DEPOSIT', 'TRANSFER_IN', 'INTEREST', 'FD_MATURE'];
    const ledgerTag = (txnType) => {
        const cr = CREDIT_TYPES.includes(txnType);
        return `<span class="ledger"><span class="ledger-mark ${cr ? 'cr' : 'dr'}" title="${cr ? 'Credit' : 'Debit'}">${cr ? 'Cr' : 'Dr'}</span>${humanize(txnType)}</span>`;
    };
    // Application State
    const state = {
        accounts: [],
        customers: [],
        branches: [],
        loans: [],
        fds: [],
        transactions: [],
        stats: null,
        branchReport: [],
        activeTab: 'dashboard',
        accountFilter: 'all',
        theme: localStorage.getItem('novabank_theme') || 'light',
        token: null,
        inactivityTimer: null,
        logoutTimer: null,
        activityListenersAttached: false
    };

    const API_BASE = '/api';

    // Format helpers
    const formatCurrency = (num) => {
        const val = Number(num) || 0;
        return 'Rs. ' + val.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        } catch {
            return dateStr;
        }
    };

    const formatDateTime = (tsStr) => {
        if (!tsStr) return '-';
        try {
            const d = new Date(tsStr);
            if (isNaN(d.getTime())) return tsStr;
            return d.toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
        } catch {
            return tsStr;
        }
    };

    // Generic API requester
    async function apiRequest(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const defaultHeaders = {
            'Accept': 'application/json'
        };
        if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
            defaultHeaders['Content-Type'] = 'application/json';
            options.body = JSON.stringify(options.body);
        }
        options.headers = { ...defaultHeaders, ...options.headers };
        // Security: Bearer authentication prevents anonymous callers from reaching banking APIs.
        if (state.token) options.headers.Authorization = `Bearer ${state.token}`;

        try {
            const res = await fetch(url, options);
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                const errMsg = data.error || data.message || `HTTP ${res.status}: ${res.statusText}`;
                throw new Error(errMsg);
            }
            return data;
        } catch (err) {
            console.error(`[API Error] ${endpoint}:`, err);
            throw err;
        }
    }

    async function authenticate() {
        const gate = document.getElementById('authGate');
        const form = document.getElementById('loginForm');
        const pinSetup = document.getElementById('firstPinSetup');
        const message = document.getElementById('authMessage');
        form?.addEventListener('submit', async (e) => {
            e.preventDefault(); message.textContent = '';
            try {
                const result = await apiRequest('/auth/login', { method: 'POST', body: {
                    username: document.getElementById('loginUsername').value,
                    password: document.getElementById('loginPassword').value
                }});
                state.token = result.token;
                const loginLine = document.getElementById('lastLoginInfo');
                if (loginLine) loginLine.textContent = result.lastLoginAt ? `Last sign-in ${formatDateTime(result.lastLoginAt)} from ${result.lastLoginIp || 'an unknown IP'}` : 'This is your first recorded sign-in';
                const pin = await apiRequest('/auth/pin-status');
                if (!pin.hasPin) { form.hidden = true; pinSetup.hidden = false; }
                else { gate.style.display = 'none'; startInactivityTimer(); checkHealth(false); loadAllData(); }
            } catch (err) { message.textContent = err.message || 'Invalid credentials'; }
        });
        document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
            e.preventDefault(); message.textContent = '';
            try {
                await apiRequest('/auth/register', { method: 'POST', body: {
                    username: document.getElementById('registerUsername').value,
                    password: document.getElementById('registerPassword').value,
                    customerId: Number(document.getElementById('registerCustomer').value)
                }});
                message.style.color = 'var(--success)'; message.textContent = 'Registration successful. Sign in above.';
            } catch (err) { message.style.color = 'var(--danger)'; message.textContent = err.message; }
        });
        document.getElementById('pinSetupForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await apiRequest('/auth/set-pin', { method: 'POST', body: { pin: document.getElementById('setupPin').value }});
                gate.style.display = 'none'; startInactivityTimer(); checkHealth(false); loadAllData();
            } catch (err) { message.textContent = err.message; }
        });
    }

    // Security: A 60-second inactivity warning lets account owners end abandoned sessions before automatic logout.
    function startInactivityTimer() {
        const warning = document.getElementById('sessionWarning');
        const reset = () => {
            clearTimeout(state.inactivityTimer);
            clearTimeout(state.logoutTimer);
            warning.hidden = true;
            state.inactivityTimer = setTimeout(() => {
                warning.hidden = false;
                state.logoutTimer = setTimeout(signOut, 60 * 1000);
            }, 9 * 60 * 1000);
        };
        if (!state.activityListenersAttached) {
            ['click','keydown','mousemove','touchstart'].forEach(name => document.addEventListener(name, reset, { passive: true }));
            document.getElementById('staySignedIn').addEventListener('click', () => { apiRequest('/health').catch(() => {}); reset(); });
            state.activityListenersAttached = true;
        }
        reset();
    }

    async function signOut() {
        if (!state.token) return;
        try { await apiRequest('/auth/logout', { method: 'POST' }); } catch (_) {}
        state.token = null; clearTimeout(state.inactivityTimer); clearTimeout(state.logoutTimer);
        document.getElementById('sessionWarning').hidden = true;
        document.getElementById('authGate').style.display = 'flex';
        document.getElementById('loginForm').hidden = false;
        document.getElementById('firstPinSetup').hidden = true;
    }

    // Toast Notifications
    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const glyph = type === 'success' ? 'check' : type === 'error' ? 'x' : 'info';
        const text = String(message ?? '').replace(/!+(?=\s|$)/g, '');
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
        toast.innerHTML = `${icon(glyph)}<span style="flex:1;">${text}</span>`;

        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(8px)';
            setTimeout(() => toast.remove(), 250);
        }, 4000);
    }

    // Clock
    function startClock() {
        const clockEl = document.getElementById('systemClock');
        if (!clockEl) return;
        const update = () => {
            const now = new Date();
            clockEl.textContent = now.toLocaleDateString('en-IN', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
        };
        update();
        setInterval(update, 1000);
    }

    // Theme Management
    function initTheme() {
        const body = document.body;
        if (state.theme === 'light') {
            body.classList.remove('theme-dark');
            body.classList.add('theme-light');
        } else {
            body.classList.remove('theme-light');
            body.classList.add('theme-dark');
        }

        const toggleBtn = document.getElementById('themeToggle');
        if (toggleBtn) {
            toggleBtn.onclick = () => {
                const isLight = body.classList.toggle('theme-light');
                if (isLight) {
                    body.classList.remove('theme-dark');
                    state.theme = 'light';
                } else {
                    body.classList.add('theme-dark');
                    state.theme = 'dark';
                }
                localStorage.setItem('novabank_theme', state.theme);
            };
        }
    }

    // Health & DB Connection Check
    async function checkHealth(reconnect = false) {
        const pill = document.getElementById('dbStatusPill');
        const text = document.getElementById('dbStatusText');
        try {
            const res = await apiRequest('/health', {
                method: reconnect ? 'POST' : 'GET'
            });
            if (res.isMySQL) {
                pill.className = 'db-status-pill online';
                text.textContent = 'PostgreSQL (Supabase)';
                if (reconnect) showToast('Connected to Supabase PostgreSQL database', 'success');
            } else {
                pill.className = 'db-status-pill fallback';
                text.textContent = 'InMemory (Demo Mode)';
                if (reconnect) showToast('Operating in InMemory Fallback (database offline)', 'info');
            }
        } catch {
            pill.className = 'db-status-pill fallback';
            text.textContent = 'Server Offline';
        }
    }

    // Navigation Tab Switching
    function switchTab(tabId) {
        state.activeTab = tabId;

        // Update Nav Menu
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
        });

        // Update Tab Panes
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.toggle('active', pane.id === `pane-${tabId}`);
        });

        // Specific Tab hooks
        if (tabId === 'transfer') {
            populateTransferDropdowns();
        } else if (tabId === 'transactions') {
            populateStatementDropdown();
        } else if (tabId === 'loans') {
            calculateEMI();
        } else if (tabId === 'fds') {
            calculateFDProjection();
        }
    }

    // Data Loaders
    async function loadAllData() {
        try {
            await Promise.all([
                loadStats(),
                loadAccounts(),
                loadCustomers(),
                loadBranches(),
                loadLoans(),
                loadFixedDeposits(),
                loadTransactions(),
                loadBranchReport()
            ]);
            populateAllDropdowns();
        } catch (err) {
            console.error('Failed to load initial data:', err);
        }
    }

    async function loadStats() {
        try {
            const data = await apiRequest('/stats');
            state.stats = data;
            renderDashboardStats();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadAccounts() {
        try {
            state.accounts = await apiRequest('/accounts');
            renderAccountsTable();
            populateAllDropdowns();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadCustomers() {
        try {
            state.customers = await apiRequest('/customers');
            renderCustomersTable();
            populateAllDropdowns();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadBranches() {
        try {
            state.branches = await apiRequest('/branches');
            renderBranchesTable();
            populateAllDropdowns();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadLoans() {
        try {
            state.loans = await apiRequest('/loans');
            renderLoansTable();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadFixedDeposits() {
        try {
            state.fds = await apiRequest('/fds');
            renderFixedDepositsTable();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadTransactions() {
        try {
            state.transactions = await apiRequest('/transactions?limit=50');
            renderDashboardTransactions();
            renderGlobalTransactions();
        } catch (err) {
            console.error(err);
        }
    }

    async function loadBranchReport() {
        try {
            state.branchReport = await apiRequest('/branches/report');
            renderBranchReport();
        } catch (err) {
            console.error(err);
        }
    }

    // Render Dashboard
    function renderDashboardStats() {
        if (!state.stats) return;
        document.getElementById('statDeposits').textContent = formatCurrency(state.stats.totalDeposits);
        document.getElementById('statAccounts').textContent = state.stats.totalAccounts;
        document.getElementById('statCustomers').textContent = state.stats.totalCustomers;
        document.getElementById('statBranches').textContent = state.stats.totalBranches;
        document.getElementById('statLoans').textContent = state.stats.totalLoans;
    }

    function renderDashboardTransactions() {
        const tbody = document.getElementById('dashboardTxnBody');
        if (!tbody) return;

        if (!state.transactions || state.transactions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No transactions found.</td></tr>';
            return;
        }

        const recent = state.transactions.slice(0, 7);
        tbody.innerHTML = recent.map(t => {
            const isCredit = ['DEPOSIT', 'TRANSFER_IN', 'INTEREST', 'FD_MATURE'].includes(t.txnType);
            const badgeClass = isCredit ? 'badge-credit' : 'badge-debit';
            return `
                <tr>
                    <td><strong>#${t.txnId}</strong></td>
                    <td><code>${t.accountNo}</code></td>
                    <td>${ledgerTag(t.txnType)}</td>
                    <td class="num"><strong class="${isCredit ? 'amount-cr' : 'amount-dr'}">${isCredit ? '+' : '−'}${formatCurrency(t.amount)}</strong></td>
                    <td class="num">${formatCurrency(t.balanceAfter)}</td>
                    <td><small class="text-muted">${formatDateTime(t.txnDate)}</small></td>
                </tr>
            `;
        }).join('');
    }

    function renderBranchReport() {
        const tbody = document.getElementById('reportTableBody');
        const dashBars = document.getElementById('dashboardBranchBars');
        const repBars = document.getElementById('reportBranchBars');

        if (!state.branchReport || state.branchReport.length === 0) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No report data.</td></tr>';
            return;
        }

        if (tbody) {
            tbody.innerHTML = state.branchReport.map(b => `
                <tr>
                    <td><strong>#${b.branchId}</strong></td>
                    <td><strong>${b.branchName}</strong></td>
                    <td><code>${b.ifscCode}</code></td>
                    <td>${b.city || '-'}</td>
                    <td>${b.totalAccounts} ${b.totalAccounts === 1 ? 'account' : 'accounts'}</td>
                    <td class="num"><strong>${formatCurrency(b.totalBalance)}</strong></td>
                </tr>
            `).join('');
        }

        const maxBal = Math.max(...state.branchReport.map(b => b.totalBalance || 0), 1);
        const barsHtml = [...state.branchReport].sort((x, y) => (y.totalBalance || 0) - (x.totalBalance || 0)).map(b => {
            const pct = Math.round(((b.totalBalance || 0) / maxBal) * 100);
            return `
                <div class="branch-bar-item">
                    <div class="branch-bar-header">
                        <strong>${b.branchName} (${b.city || ''})</strong>
                        <span>${formatCurrency(b.totalBalance)} · ${b.totalAccounts} ${b.totalAccounts === 1 ? 'account' : 'accounts'}</span>
                    </div>
                    <div class="branch-bar-bg">
                        <div class="branch-bar-fill" style="width: ${pct}%;"></div>
                    </div>
                </div>
            `;
        }).join('');

        if (dashBars) dashBars.innerHTML = barsHtml;
        if (repBars) repBars.innerHTML = barsHtml;
    }

    // Render Accounts Table
    function renderAccountsTable() {
        const tbody = document.getElementById('accountsTableBody');
        if (!tbody) return;

        const search = (document.getElementById('accountSearchInput')?.value || '').toLowerCase().trim();

        let filtered = state.accounts.filter(a => {
            if (state.accountFilter !== 'all' && a.accountType !== state.accountFilter) {
                return false;
            }
            if (search) {
                const matchAcc = String(a.accountNo).includes(search);
                const matchCust = (a.customerName || '').toLowerCase().includes(search);
                const matchIfsc = (a.ifscCode || '').toLowerCase().includes(search);
                const matchBranch = (a.branchName || '').toLowerCase().includes(search);
                return matchAcc || matchCust || matchIfsc || matchBranch;
            }
            return true;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No accounts match the criteria.</td></tr>';
            return;
        }

        tbody.innerHTML = filtered.map(a => {
            const isSavings = a.accountType === 'SAVINGS';
            const badgeClass = isSavings ? 'badge-savings' : 'badge-current';
            const typeLabel = isSavings ? 'Savings · 4%' : 'Current · OD';
            const isFrozen = (a.status || 'ACTIVE') === 'FROZEN';
            const statusBadge = isFrozen ? '<span class="badge badge-frozen" style="margin-left:4px;">Frozen</span>' : '';

            return `
                <tr>
                    <td><strong>#${a.accountNo}</strong></td>
                    <td>
                        <strong>${a.customerName}</strong> ${statusBadge}
                        <div style="font-size: 12px; color: var(--text-muted);">${a.phone || ''}</div>
                    </td>
                    <td>${a.branchName}</td>
                    <td><code>${a.ifscCode}</code></td>
                    <td><span class="badge ${badgeClass}">${typeLabel}</span></td>
                    <td class="num"><strong style="color: ${a.balance >= 0 ? 'var(--text-primary)' : 'var(--danger)'};">${formatCurrency(a.balance)}</strong></td>
                    <td>${formatDate(a.openedOn)}</td>
                    <td>
                        <div class="row-actions">
                            <button class="btn btn-secondary btn-sm btn-icon" onclick="App.quickDeposit(${a.accountNo})" title="Deposit" aria-label="Deposit">${icon('deposit')}</button>
                            <button class="btn btn-secondary btn-sm btn-icon" onclick="App.quickWithdraw(${a.accountNo})" title="Withdraw" aria-label="Withdraw">${icon('withdraw')}</button>
                            <button class="btn btn-secondary btn-sm btn-icon" onclick="App.applyInterest(${a.accountNo})" title="Add yearly interest" aria-label="Add yearly interest">${icon('trending')}</button>
                            <button class="btn btn-secondary btn-sm" onclick="App.toggleAccountStatus(${a.accountNo}, '${a.status || 'ACTIVE'}')" title="${isFrozen ? 'Unfreeze account' : 'Freeze account'}">${isFrozen ? icon('sun') + 'Unfreeze' : icon('snowflake') + 'Freeze'}</button>
                            <button class="btn btn-secondary btn-sm btn-icon" onclick="App.viewPassbook(${a.accountNo})" title="View passbook" aria-label="View passbook">${icon('book')}</button>
                            <button class="btn btn-secondary btn-sm btn-icon" onclick="App.viewAccountStatement(${a.accountNo})" title="Mini statement" aria-label="Mini statement">${icon('list')}</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function filterAccounts(type) {
        state.accountFilter = type;
        document.querySelectorAll('.filter-pill').forEach(pill => {
            pill.classList.toggle('active', pill.getAttribute('data-filter') === type);
        });
        renderAccountsTable();
    }

    // Render Loans Table
    function renderLoansTable() {
        const tbody = document.getElementById('loansTableBody');
        if (!tbody) return;

        if (!state.loans || state.loans.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No loan applications on record.</td></tr>';
            return;
        }

        tbody.innerHTML = state.loans.map(l => {
            const statusClass = l.status === 'APPROVED' ? 'badge-approved' : l.status === 'CLOSED' ? 'badge-closed' : 'badge-pending';
            let actions = '-';

            if (l.status === 'PENDING') {
                actions = `
                    <div style="display:flex; gap:4px;">
                        <button class="btn btn-secondary btn-sm" onclick="App.updateLoanStatus(${l.loanId}, 'APPROVED')">${icon('check')}Approve</button>
                        <button class="btn btn-secondary btn-sm" onclick="App.updateLoanStatus(${l.loanId}, 'REJECTED')">${icon('x')}Reject</button>
                    </div>
                `;
            } else if (l.status === 'APPROVED') {
                actions = `
                    <button class="btn btn-primary btn-sm" onclick="App.openPayLoanModal(${l.loanId}, ${l.amount})">${icon('card')}Pay EMI</button>
                `;
            }

            return `
                <tr>
                    <td><strong>#${l.loanId}</strong></td>
                    <td><strong>${l.customerName || 'Customer #' + l.customerId}</strong></td>
                    <td>${l.branchName || 'Branch #' + l.branchId}</td>
                    <td><span class="badge badge-accent">${humanize(l.loanType)}</span></td>
                    <td class="num"><strong>${formatCurrency(l.amount)}</strong></td>
                    <td>${l.interestRate}% p.a.</td>
                    <td><span class="badge ${statusClass}">${humanize(l.status)}</span></td>
                    <td>${actions}</td>
                </tr>
            `;
        }).join('');
    }

    // Render Fixed Deposits Table
    function renderFixedDepositsTable() {
        const tbody = document.getElementById('fdsTableBody');
        if (!tbody) return;

        if (!state.fds || state.fds.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted">No fixed deposits currently registered.</td></tr>';
            return;
        }

        tbody.innerHTML = state.fds.map(fd => {
            const statusClass = fd.status === 'ACTIVE' ? 'badge-approved' : fd.status === 'MATURED' ? 'badge-matured' : 'badge-premature';
            const action = fd.status === 'ACTIVE'
                ? `<button class="btn btn-secondary btn-sm" onclick="App.closeFixedDeposit(${fd.fdId})" title="Close FD early">${icon('unlock')}Close early</button>`
                : '-';

            return `
                <tr>
                    <td><strong>#${fd.fdId}</strong></td>
                    <td><code>Account #${fd.accountNo}</code></td>
                    <td><strong>${fd.customerName || 'Customer #' + fd.customerId}</strong></td>
                    <td class="num"><strong>${formatCurrency(fd.principalAmount)}</strong></td>
                    <td><span class="badge badge-accent">${fd.interestRate}%</span></td>
                    <td>${fd.tenureMonths} months</td>
                    <td>${formatDate(fd.maturityDate)}</td>
                    <td class="num"><strong>${formatCurrency(fd.maturityAmount)}</strong></td>
                    <td><span class="badge ${statusClass}">${humanize(fd.status)}</span></td>
                    <td>${action}</td>
                </tr>
            `;
        }).join('');
    }

    // Render Customers Table
    function renderCustomersTable() {
        const tbody = document.getElementById('customersTableBody');
        if (!tbody) return;

        if (!state.customers || state.customers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No customers registered.</td></tr>';
            return;
        }

        tbody.innerHTML = state.customers.map(c => `
            <tr>
                <td><strong>#${c.customerId}</strong></td>
                <td><strong>${c.name}</strong></td>
                <td><code>${c.phone}</code></td>
                <td>${c.email || '-'}</td>
                <td>${c.address || '-'}</td>
                <td>
                    <div style="display:flex; gap:6px;">
                        <button class="btn btn-secondary btn-sm" onclick="App.viewCustomerPortfolio(${c.customerId})">${icon('user')}Profile</button>
                        <button class="btn btn-secondary btn-sm" onclick="App.openNewAccountForCustomer(${c.customerId})">Open account</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Render Branches Table
    function renderBranchesTable() {
        const tbody = document.getElementById('branchesTableBody');
        if (!tbody) return;

        if (!state.branches || state.branches.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No branches found.</td></tr>';
            return;
        }

        tbody.innerHTML = state.branches.map(b => {
            const rep = (state.branchReport || []).find(r => r.branchId === b.branchId);
            const totalAcc = rep ? rep.totalAccounts : 0;
            const totalBal = rep ? rep.totalBalance : 0.0;

            return `
                <tr>
                    <td><strong>#${b.branchId}</strong></td>
                    <td><strong>${b.branchName}</strong></td>
                    <td><code>${b.ifscCode}</code></td>
                    <td>${b.city || '-'}</td>
                    <td><span class="badge badge-accent">${totalAcc}</span></td>
                    <td><strong>${formatCurrency(totalBal)}</strong></td>
                </tr>
            `;
        }).join('');
    }

    // Render Global Transactions Table
    function renderGlobalTransactions() {
        const tbody = document.getElementById('transactionsTableBody');
        if (!tbody) return;

        if (!state.transactions || state.transactions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No transaction logs available.</td></tr>';
            return;
        }

        tbody.innerHTML = state.transactions.map(t => {
            const isCredit = ['DEPOSIT', 'TRANSFER_IN', 'INTEREST', 'FD_MATURE'].includes(t.txnType);
            const badgeClass = isCredit ? 'badge-credit' : 'badge-debit';
            return `
                <tr>
                    <td><strong>#${t.txnId}</strong></td>
                    <td><code>Account #${t.accountNo}</code></td>
                    <td>${ledgerTag(t.txnType)}</td>
                    <td class="num"><strong class="${isCredit ? 'amount-cr' : 'amount-dr'}">${isCredit ? '+' : '−'}${formatCurrency(t.amount)}</strong></td>
                    <td class="num">${formatCurrency(t.balanceAfter)}</td>
                    <td>${formatDateTime(t.txnDate)}</td>
                </tr>
            `;
        }).join('');
    }

    // Dropdown Populators
    function populateAllDropdowns() {
        populateCustomerDropdowns();
        populateBranchDropdowns();
        populateAccountDropdowns();
        populateTransferDropdowns();
        populateStatementDropdown();
        populateFDDropdown();
    }

    function populateCustomerDropdowns() {
        const selects = [
            document.getElementById('accCustomerId'),
            document.getElementById('loanCustId')
        ];
        selects.forEach(sel => {
            if (!sel) return;
            const curVal = sel.value;
            sel.innerHTML = '<option value="">Choose customer</option>' +
                state.customers.map(c => `<option value="${c.customerId}">${c.name} (#${c.customerId} - ${c.phone})</option>`).join('');
            if (curVal) sel.value = curVal;
        });
    }

    function populateBranchDropdowns() {
        const selects = [
            document.getElementById('accBranchId'),
            document.getElementById('loanBranchId')
        ];
        selects.forEach(sel => {
            if (!sel) return;
            const curVal = sel.value;
            sel.innerHTML = '<option value="">Choose branch</option>' +
                state.branches.map(b => `<option value="${b.branchId}">${b.branchName} (${b.ifscCode} - ${b.city})</option>`).join('');
            if (curVal) sel.value = curVal;
        });
    }

    function populateAccountDropdowns() {
        const selects = [
            document.getElementById('depositAccountSelect'),
            document.getElementById('withdrawAccountSelect'),
            document.getElementById('payLoanAccount')
        ];
        selects.forEach(sel => {
            if (!sel) return;
            const curVal = sel.value;
            sel.innerHTML = '<option value="">Choose account</option>' +
                state.accounts.map(a => `<option value="${a.accountNo}">#${a.accountNo} - ${a.customerName} (${humanize(a.accountType)} · ${formatCurrency(a.balance)})</option>`).join('');
            if (curVal) sel.value = curVal;
        });
    }

    function populateFDDropdown() {
        const sel = document.getElementById('fdSourceAccount');
        if (!sel) return;
        const curVal = sel.value;
        sel.innerHTML = '<option value="">Choose source account</option>' +
            state.accounts.map(a => `<option value="${a.accountNo}">#${a.accountNo} - ${a.customerName} (Bal: ${formatCurrency(a.balance)})</option>`).join('');
        if (curVal) sel.value = curVal;
    }

    function populateTransferDropdowns() {
        const fromSel = document.getElementById('transferFrom');
        const toSel = document.getElementById('transferTo');
        if (!fromSel || !toSel) return;

        const options = state.accounts.map(a =>
            `<option value="${a.accountNo}">#${a.accountNo} - ${a.customerName} (${humanize(a.accountType)} · ${formatCurrency(a.balance)})</option>`
        ).join('');

        const fromVal = fromSel.value;
        const toVal = toSel.value;

        fromSel.innerHTML = '<option value="">Select source account...</option>' + options;
        toSel.innerHTML = '<option value="">Select destination account...</option>' + options;

        if (fromVal) fromSel.value = fromVal;
        if (toVal) toSel.value = toVal;
        updateTransferSourceBalance();
    }

    function populateStatementDropdown() {
        const sel = document.getElementById('statementAccountSelect');
        if (!sel) return;
        const curVal = sel.value;
        sel.innerHTML = '<option value="">All accounts (full ledger)</option>' +
            state.accounts.map(a => `<option value="${a.accountNo}">Account #${a.accountNo} (${a.customerName}, ${humanize(a.accountType)})</option>`).join('');
        if (curVal) sel.value = curVal;
    }

    function updateTransferSourceBalance() {
        const fromAccNo = parseInt(document.getElementById('transferFrom')?.value);
        const text = document.getElementById('transferSourceBalanceText');
        if (!text) return;
        if (!fromAccNo) {
            text.textContent = 'Available balance: -';
            return;
        }
        const acc = state.accounts.find(a => a.accountNo === fromAccNo);
        if (acc) {
            text.innerHTML = `Available balance: <strong>${formatCurrency(acc.balance)}</strong> (${humanize(acc.accountType)})`;
        }
    }

    function setTransferAmount(amt) {
        const input = document.getElementById('transferAmount');
        if (input) input.value = amt;
    }

    function updateDepositPreview() {
        const accNo = parseInt(document.getElementById('depositAccountSelect')?.value);
        const text = document.getElementById('depositCurrentBal');
        if (!text) return;
        if (!accNo) {
            text.textContent = 'Current balance: -';
            return;
        }
        const acc = state.accounts.find(a => a.accountNo === accNo);
        text.innerHTML = acc ? `Current balance: <strong>${formatCurrency(acc.balance)}</strong>` : '-';
    }

    function updateWithdrawPreview() {
        const accNo = parseInt(document.getElementById('withdrawAccountSelect')?.value);
        const text = document.getElementById('withdrawCurrentBal');
        const note = document.getElementById('withdrawRuleNote');
        if (!text) return;
        if (!accNo) {
            text.textContent = 'Current balance: -';
            return;
        }
        const acc = state.accounts.find(a => a.accountNo === accNo);
        if (acc) {
            text.innerHTML = `Current balance: <strong>${formatCurrency(acc.balance)}</strong>`;
            if (acc.accountType === 'SAVINGS') {
                note.innerHTML = `${icon('info')}<span><strong>Savings account:</strong> keeps a minimum balance of Rs. 1,000.00. You can withdraw up to <strong>${formatCurrency(Math.max(0, acc.balance - 1000))}</strong> now.</span>`;
            } else {
                note.innerHTML = `ℹ️ <strong>Current Account:</strong> Overdraft allowed up to Rs. 10,000.00. Max withdrawable now: <strong>${formatCurrency(acc.balance + 10000)}</strong>.`;
            }
        }
    }

    function handleAccTypeChange() {
        const type = document.getElementById('accType')?.value;
        const help = document.getElementById('accTypeRuleHelp');
        const initBal = document.getElementById('accInitialBalance');
        if (type === 'SAVINGS') {
            if (help) help.textContent = 'Minimum opening deposit: Rs. 1000.00 (4% yearly interest)';
            if (initBal && Number(initBal.value) < 1000) initBal.value = '1000.00';
        } else {
            if (help) help.textContent = 'No minimum balance required (Overdraft up to Rs. 10,000, 0% interest)';
        }
    }

    // Modal Control
    function openModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add('open');
    }

    function closeModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
    }

    // --- INTERACTIVE FINANCIAL TOOLS (NEW FEATURES) ---

    // 1. EMI Calculator (Reducing Balance Formula: E = P * r * (1+r)^n / ((1+r)^n - 1))
    function calculateEMI() {
        const amountEl = document.getElementById('emiAmount');
        const rateEl = document.getElementById('emiRate');
        const tenureEl = document.getElementById('emiTenure');

        if (!amountEl || !rateEl || !tenureEl) return;

        const P = parseFloat(amountEl.value);
        const annualRate = parseFloat(rateEl.value);
        const n = parseInt(tenureEl.value);

        document.getElementById('emiAmountLabel').textContent = formatCurrency(P);
        document.getElementById('emiRateLabel').textContent = annualRate.toFixed(2) + '%';
        document.getElementById('emiTenureLabel').textContent = `${n} months (${(n / 12).toFixed(1)} yrs)`;

        const r = (annualRate / 12.0) / 100.0;
        const factor = Math.pow(1.0 + r, n);
        const emi = (P * r * factor) / (factor - 1.0);
        const totalPayment = emi * n;
        const totalInterest = totalPayment - P;

        document.getElementById('emiMonthlyPayment').textContent = formatCurrency(emi);
        document.getElementById('emiTotalInterest').textContent = formatCurrency(totalInterest);
        document.getElementById('emiTotalPayable').textContent = formatCurrency(totalPayment);
    }

    // 2. Fixed Deposit Calculator (Quarterly Compounding Formula: A = P * (1 + r/(4*100))^(4 * t/12))
    function calculateFDProjection() {
        const principalEl = document.getElementById('fdCalcPrincipal');
        const tenureEl = document.getElementById('fdCalcTenure');
        if (!principalEl || !tenureEl) return;

        const P = parseFloat(principalEl.value) || 0;
        const months = parseInt(tenureEl.value);
        const selectedOpt = tenureEl.options[tenureEl.selectedIndex];
        const annualRate = parseFloat(selectedOpt.getAttribute('data-rate')) || 6.5;

        const quarterlyRate = (annualRate / 100.0) / 4.0;
        const quarters = (months / 12.0) * 4.0;
        const maturity = P * Math.pow(1.0 + quarterlyRate, quarters);
        const interest = maturity - P;

        document.getElementById('fdProjPrincipal').textContent = formatCurrency(P);
        document.getElementById('fdProjInterest').textContent = formatCurrency(interest);
        document.getElementById('fdProjMaturity').textContent = formatCurrency(maturity);
    }

    function updateFDSourceBalance() {
        const accNo = parseInt(document.getElementById('fdSourceAccount')?.value);
        const text = document.getElementById('fdSourceBalText');
        if (!text) return;
        if (!accNo) {
            text.textContent = 'Available balance: -';
            return;
        }
        const acc = state.accounts.find(a => a.accountNo === accNo);
        text.innerHTML = acc ? `Available balance: <strong>${formatCurrency(acc.balance)}</strong>` : '-';
    }

    function updateFDModalProjection() {
        const principal = parseFloat(document.getElementById('fdPrincipal')?.value) || 0;
        const tenureSel = document.getElementById('fdTenure');
        if (!tenureSel) return;
        const months = parseInt(tenureSel.value);
        const rate = parseFloat(tenureSel.options[tenureSel.selectedIndex].getAttribute('data-rate')) || 6.5;

        const quarterlyRate = (rate / 100.0) / 4.0;
        const quarters = (months / 12.0) * 4.0;
        const maturity = principal * Math.pow(1.0 + quarterlyRate, quarters);

        const d = new Date();
        d.setMonth(d.getMonth() + months);

        const box = document.getElementById('fdModalProjection');
        if (box) {
            box.innerHTML = `Estimated maturity value: <strong>${formatCurrency(maturity)}</strong> at ${rate}% p.a. (matures ${formatDate(d.toISOString())})`;
        }
    }

    // --- ACTION HANDLERS ---

    async function handleOpenAccountSubmit(e) {
        e.preventDefault();
        const customerId = parseInt(document.getElementById('accCustomerId').value);
        const branchId = parseInt(document.getElementById('accBranchId').value);
        const accountType = document.getElementById('accType').value;
        const initialBalance = parseFloat(document.getElementById('accInitialBalance').value) || 0;

        try {
            const res = await apiRequest('/accounts', {
                method: 'POST',
                body: { customerId, branchId, accountType, initialBalance }
            });
            showToast(res.message || 'Account opened successfully', 'success');
            closeModal('modalOpenAccount');
            e.target.reset();
            await loadAllData();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function handleOpenFDSubmit(e) {
        e.preventDefault();
        const accountNo = parseInt(document.getElementById('fdSourceAccount').value);
        const principalAmount = parseFloat(document.getElementById('fdPrincipal').value);
        const tenureSel = document.getElementById('fdTenure');
        const tenureMonths = parseInt(tenureSel.value);
        const interestRate = parseFloat(tenureSel.options[tenureSel.selectedIndex].getAttribute('data-rate')) || 6.5;

        try {
            const res = await apiRequest('/fds', {
                method: 'POST',
                body: { accountNo, principalAmount, interestRate, tenureMonths }
            });
            showToast(res.message || 'Fixed deposit certificate issued', 'success');
            closeModal('modalOpenFD');
            e.target.reset();
            await loadAllData();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function closeFixedDeposit(fdId) {
        if (!confirm(`Are you sure you want to liquidate Fixed Deposit #${fdId}? If closed prematurely, a 1% penalty on interest applies.`)) {
            return;
        }

        try {
            const res = await apiRequest(`/fds/${fdId}/close`, { method: 'POST' });
            showToast(res.message, 'success');
            await loadAllData();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function toggleAccountStatus(accNo, currentStatus) {
        const newStatus = (currentStatus === 'FROZEN') ? 'ACTIVE' : 'FROZEN';
        const actionName = (newStatus === 'FROZEN') ? 'Freeze' : 'Unfreeze';

        if (!confirm(`Are you sure you want to ${actionName} Account #${accNo}?`)) {
            return;
        }

        try {
            const res = await apiRequest(`/accounts/${accNo}/status`, {
                method: 'POST',
                body: { status: newStatus }
            });
            showToast(res.message, 'success');
            await loadAccounts();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function updateLoanStatus(loanId, status) {
        if (!confirm(`Set status of Loan #${loanId} to ${status}?`)) return;

        try {
            const res = await apiRequest(`/loans/${loanId}/status`, {
                method: 'POST',
                body: { status }
            });
            showToast(res.message, 'success');
            await loadLoans();
            await loadStats();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    function openPayLoanModal(loanId, remainingAmount) {
        const loan = state.loans.find(l => l.loanId === loanId);
        document.getElementById('payLoanId').value = loanId;
        document.getElementById('payLoanAmount').value = Math.min(remainingAmount, 5000);
        document.getElementById('payLoanMeta').innerHTML = `
            <div><strong>Loan #${loanId}</strong> (${loan ? humanize(loan.loanType) : ''} loan)</div>
            <div style="font-size:13px; color:var(--text-muted); margin-top:4px;">
                Customer: <strong>${loan ? loan.customerName : ''}</strong> | Outstanding: <strong>${formatCurrency(remainingAmount)}</strong>
            </div>
        `;
        openModal('modalPayLoan');
    }

    async function handlePayLoanSubmit(e) {
        e.preventDefault();
        const loanId = parseInt(document.getElementById('payLoanId').value);
        const accountNo = parseInt(document.getElementById('payLoanAccount').value);
        const amount = parseFloat(document.getElementById('payLoanAmount').value);

        try {
            const res = await apiRequest(`/loans/${loanId}/pay`, {
                method: 'POST',
                body: { accountNo, amount }
            });
            showToast(res.message || 'Payment debited successfully', 'success');
            closeModal('modalPayLoan');
            await loadAllData();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function viewCustomerPortfolio(customerId) {
        const content = document.getElementById('customerPortfolioContent');
        openModal('modalCustomerPortfolio');
        content.innerHTML = '<div class="text-center text-muted">Loading portfolio</div>';

        try {
            const data = await apiRequest(`/customers/${customerId}/portfolio`);
            const c = data.customer;
            const accs = data.accounts || [];
            const fds = data.fixedDeposits || [];
            const loans = data.loans || [];

            content.innerHTML = `
                <div class="passbook-card" style="margin-bottom: 20px;">
                    <div class="card-top">
                        <div>
                            <h2>${c.name}</h2>
                            <span style="color:var(--text-muted); font-size:13px;">Customer #${c.customerId}</span>
                        </div>
                        <div style="text-align:right;">
                            <span style="font-size:12px; color:var(--text-muted);">Contact</span>
                            <div><strong>${c.phone}</strong></div>
                            <div style="font-size:13px; color:var(--text-secondary);">${c.email || 'No email registered'}</div>
                        </div>
                    </div>
                    <div style="font-size:13px; color:var(--text-secondary); margin-top:8px; display:flex; gap:8px; align-items:center;">
                        ${icon('pin')}${c.address || 'No address registered'}
                    </div>
                </div>

                <div class="portfolio-kpis">
                    <div class="portfolio-kpi-item">
                        <span>Deposits</span>
                        <strong>${formatCurrency(data.totalDeposits)}</strong>
                    </div>
                    <div class="portfolio-kpi-item">
                        <span>FD investments</span>
                        <strong>${formatCurrency(data.totalInvestments)}</strong>
                    </div>
                    <div class="portfolio-kpi-item">
                        <span>Loans outstanding</span>
                        <strong style="color:var(--danger);">${formatCurrency(data.totalDebt)}</strong>
                    </div>
                    <div class="portfolio-kpi-item">
                        <span>Net position</span>
                        <strong>${formatCurrency(data.netWorth)}</strong>
                    </div>
                </div>

                <h4 style="margin: 24px 0 8px; font-size: 14px; font-weight: 500;">Accounts (${accs.length})</h4>
                <div class="table-responsive" style="margin-bottom: 16px;">
                    <table class="data-table">
                        <thead>
                            <tr><th>Account #</th><th>Type</th><th>Branch</th><th class="num">Balance</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            ${accs.length ? accs.map(a => `
                                <tr>
                                    <td><strong>#${a.accountNo}</strong></td>
                                    <td><span class="badge ${a.accountType === 'SAVINGS' ? 'badge-savings' : 'badge-current'}">${humanize(a.accountType)}</span></td>
                                    <td>${a.branchName}</td>
                                    <td class="num"><strong>${formatCurrency(a.balance)}</strong></td>
                                    <td><span class="badge ${a.status === 'ACTIVE' ? 'badge-approved' : 'badge-frozen'}">${humanize(a.status)}</span></td>
                                </tr>
                            `).join('') : '<tr><td colspan="5" class="text-center text-muted">No accounts opened.</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <h4 style="margin: 24px 0 8px; font-size: 14px; font-weight: 500;">Fixed deposits (${fds.length})</h4>
                <div class="table-responsive" style="margin-bottom: 16px;">
                    <table class="data-table">
                        <thead>
                            <tr><th>FD #</th><th class="num">Principal</th><th>Rate</th><th>Maturity date</th><th class="num">Maturity value</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            ${fds.length ? fds.map(f => `
                                <tr>
                                    <td><strong>#${f.fdId}</strong></td>
                                    <td class="num"><strong>${formatCurrency(f.principalAmount)}</strong></td>
                                    <td>${f.interestRate}%</td>
                                    <td>${formatDate(f.maturityDate)}</td>
                                    <td class="num"><strong>${formatCurrency(f.maturityAmount)}</strong></td>
                                    <td><span class="badge ${f.status === 'ACTIVE' ? 'badge-approved' : 'badge-premature'}">${humanize(f.status)}</span></td>
                                </tr>
                            `).join('') : '<tr><td colspan="6" class="text-center text-muted">No fixed deposits.</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <h4 style="margin: 24px 0 8px; font-size: 14px; font-weight: 500;">Loans (${loans.length})</h4>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr><th>Loan #</th><th>Facility</th><th class="num">Remaining principal</th><th>Interest</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            ${loans.length ? loans.map(l => `
                                <tr>
                                    <td><strong>#${l.loanId}</strong></td>
                                    <td><span class="badge badge-accent">${humanize(l.loanType)}</span></td>
                                    <td class="num"><strong>${formatCurrency(l.amount)}</strong></td>
                                    <td>${l.interestRate}%</td>
                                    <td><span class="badge ${l.status === 'APPROVED' ? 'badge-approved' : l.status === 'CLOSED' ? 'badge-closed' : 'badge-pending'}">${humanize(l.status)}</span></td>
                                </tr>
                            `).join('') : '<tr><td colspan="5" class="text-center text-muted">No active loans.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            `;
        } catch (err) {
            content.innerHTML = `<div class="text-center" style="color:var(--danger);">${err.message}</div>`;
        }
    }

    function exportTransactionsCSV() {
        const accNo = parseInt(document.getElementById('statementAccountSelect')?.value) || 0;
        const url = `${API_BASE}/transactions/csv${accNo > 0 ? '?accountNo=' + accNo : ''}`;
        window.open(url, '_blank');
        showToast('Exporting the ledger as CSV', 'info');
    }

    async function handleDepositSubmit(e) {
        e.preventDefault();
        const accNo = parseInt(document.getElementById('depositAccountSelect').value);
        const amount = parseFloat(document.getElementById('depositAmount').value);

        try {
            const res = await apiRequest(`/accounts/${accNo}/deposit`, {
                method: 'POST',
                body: { amount }
            });
            showToast(res.message || 'Deposit completed', 'success');
            closeModal('modalDeposit');
            e.target.reset();
            await loadAllData();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function handleWithdrawSubmit(e) {
        e.preventDefault();
        const accNo = parseInt(document.getElementById('withdrawAccountSelect').value);
        const amount = parseFloat(document.getElementById('withdrawAmount').value);
        const transactionPin = document.getElementById('withdrawtransactionPin').value;

        try {
            const res = await apiRequest(`/accounts/${accNo}/withdraw`, {
                method: 'POST',
                body: { amount, transactionPin }
            });
            showToast(res.message || 'Withdrawal completed', 'success');
            closeModal('modalWithdraw');
            e.target.reset();
            await loadAllData();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function handleTransferSubmit(e) {
        e.preventDefault();
        const fromAccount = parseInt(document.getElementById('transferFrom').value);
        const toAccount = parseInt(document.getElementById('transferTo').value);
        const amount = parseFloat(document.getElementById('transferAmount').value);
        const transactionPin = document.getElementById('transferPin').value;

        const btn = document.getElementById('btnSubmitTransfer');
        const resultBox = document.getElementById('transferResultBox');
        const resultText = document.getElementById('transferResultText');

        btn.disabled = true;
        btn.textContent = 'Executing sp_transfer_funds...';

        try {
            const res = await apiRequest('/transfer', {
                method: 'POST',
                body: { fromAccount, toAccount, amount, transactionPin }
            });

            resultBox.style.display = 'block';
            resultText.innerHTML = `<span style="color:var(--success); font-weight:500;">${res.message}</span>`;
            showToast(res.message, 'success');
            document.getElementById('transferAmount').value = '';
            document.getElementById('transferPin').value = '';
            await loadAllData();
        } catch (err) {
            resultBox.style.display = 'block';
            resultText.innerHTML = `<span style="color:var(--danger); font-weight:500;">${err.message}</span>`;
            showToast(err.message, 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Transfer funds';
        }
    }

    async function handleAddCustomerSubmit(e) {
        e.preventDefault();
        const name = document.getElementById('custName').value.trim();
        const phone = document.getElementById('custPhone').value.trim();
        const email = document.getElementById('custEmail').value.trim();
        const address = document.getElementById('custAddress').value.trim();

        try {
            const res = await apiRequest('/customers', {
                method: 'POST',
                body: { name, phone, email, address }
            });
            showToast(res.message || 'Customer registered', 'success');
            closeModal('modalAddCustomer');
            e.target.reset();
            await loadCustomers();
            await loadStats();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function handleAddBranchSubmit(e) {
        e.preventDefault();
        const branchName = document.getElementById('brName').value.trim();
        const ifscCode = document.getElementById('brIfsc').value.trim().toUpperCase();
        const city = document.getElementById('brCity').value.trim();

        try {
            const res = await apiRequest('/branches', {
                method: 'POST',
                body: { branchName, ifscCode, city }
            });
            showToast(res.message || 'Branch registered', 'success');
            closeModal('modalAddBranch');
            e.target.reset();
            await loadBranches();
            await loadStats();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function handleApplyLoanSubmit(e) {
        e.preventDefault();
        const customerId = parseInt(document.getElementById('loanCustId').value);
        const branchId = parseInt(document.getElementById('loanBranchId').value);
        const loanType = document.getElementById('loanType').value;
        const amount = parseFloat(document.getElementById('loanAmount').value);
        const interestRate = parseFloat(document.getElementById('loanInterestRate').value);

        try {
            const res = await apiRequest('/loans', {
                method: 'POST',
                body: { customerId, branchId, loanType, amount, interestRate }
            });
            showToast(res.message || 'Loan application submitted', 'success');
            closeModal('modalApplyLoan');
            e.target.reset();
            await loadLoans();
            await loadStats();
        } catch (err) {
            showToast(`[Trigger Rejection] ${err.message}`, 'error');
        }
    }

    function quickDeposit(accNo) {
        const sel = document.getElementById('depositAccountSelect');
        if (sel) sel.value = accNo;
        updateDepositPreview();
        openModal('modalDeposit');
    }

    function quickWithdraw(accNo) {
        const sel = document.getElementById('withdrawAccountSelect');
        if (sel) sel.value = accNo;
        updateWithdrawPreview();
        openModal('modalWithdraw');
    }

    async function applyInterest(accNo) {
        const acc = state.accounts.find(a => a.accountNo === accNo);
        const isSavings = acc && acc.accountType === 'SAVINGS';
        const confirmMsg = isSavings
            ? `Calculate and credit 4% annual interest to Savings Account #${accNo}?`
            : `Apply interest calculation for Current Account #${accNo}? (Current accounts earn 0% interest).`;

        if (!confirm(confirmMsg)) return;

        try {
            const res = await apiRequest(`/accounts/${accNo}/interest`, {
                method: 'POST'
            });
            showToast(res.message, 'success');
            await loadAllData();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function viewPassbook(accNo) {
        const content = document.getElementById('accountDetailsContent');
        openModal('modalAccountDetails');
        content.innerHTML = '<div class="text-center text-muted">Loading passbook</div>';

        try {
            const ad = await apiRequest(`/accounts/${accNo}`);
            content.innerHTML = `
                <div class="passbook-card">
                    <div class="card-top">
                        <div>
                            <span class="badge ${ad.accountType === 'SAVINGS' ? 'badge-savings' : 'badge-current'}">${humanize(ad.accountType)} account</span>
                            <span class="badge ${ad.status === 'ACTIVE' ? 'badge-approved' : 'badge-frozen'}" style="margin-left:4px;">${humanize(ad.status || 'ACTIVE')}</span>
                            <h2 style="margin-top: 8px; font-family: var(--font-mono); font-weight: 500; font-size: 18px;">${ad.accountNo}</h2>
                        </div>
                        <div style="text-align: right;">
                            <span style="font-size: 12px; color: var(--text-muted);">Branch</span>
                            <div style="font-weight: 500;">${ad.branchName}</div>
                            <code style="font-size: 12px; color: var(--text-secondary);">${ad.ifscCode}</code>
                        </div>
                    </div>
                    <div class="acc-balance">
                        <span style="font-size: 12px; color: var(--text-muted); display: block; font-weight: 400;">Current balance</span>
                        ${formatCurrency(ad.balance)}
                    </div>
                    <div class="card-grid">
                        <div>
                            <span>Account holder</span>
                            <strong>${ad.customerName}</strong>
                        </div>
                        <div>
                            <span>Customer ID</span>
                            <strong>#${ad.customerId}</strong>
                        </div>
                        <div>
                            <span>Phone</span>
                            <strong>${ad.phone}</strong>
                        </div>
                        <div>
                            <span>Email</span>
                            <strong>${ad.email || 'N/A'}</strong>
                        </div>
                        <div>
                            <span>Opened on</span>
                            <strong>${formatDate(ad.openedOn)}</strong>
                        </div>
                        <div>
                            <span>Interest rate</span>
                            <strong>${ad.accountType === 'SAVINGS' ? '4.00% p.a.' : '0.00% (Overdraft Rs. 10,000)'}</strong>
                        </div>
                    </div>
                </div>
                <div style="margin-top: 16px; display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;">
                    <button class="btn btn-secondary btn-sm" onclick="App.viewAccountStatement(${ad.accountNo})">${icon('list')}Mini statement</button>
                    <button class="btn btn-secondary btn-sm" onclick="App.exportTransactionsCSV()">${icon('download')}Export CSV</button>
                    <button class="btn btn-secondary btn-sm" onclick="window.print()">${icon('printer')}Print passbook</button>
                </div>
            `;
        } catch (err) {
            content.innerHTML = `<div class="text-center" style="color:var(--danger);">${err.message}</div>`;
        }
    }

    async function viewAccountStatement(accNo) {
        closeModal('modalAccountDetails');
        switchTab('transactions');
        const sel = document.getElementById('statementAccountSelect');
        if (sel) {
            sel.value = accNo;
            loadAccountMiniStatement();
        }
    }

    async function loadAccountMiniStatement() {
        const accNo = parseInt(document.getElementById('statementAccountSelect').value);
        const banner = document.getElementById('statementBanner');
        const meta = document.getElementById('statementMeta');
        const tbody = document.getElementById('transactionsTableBody');

        if (!accNo) {
            if (banner) banner.style.display = 'none';
            renderGlobalTransactions();
            return;
        }

        const acc = state.accounts.find(a => a.accountNo === accNo);
        if (banner && meta && acc) {
            banner.style.display = 'block';
            meta.innerHTML = `
                Showing the last 10 transactions for <strong>Account #${acc.accountNo}</strong> (${acc.customerName}, ${humanize(acc.accountType)}, current balance <strong>${formatCurrency(acc.balance)}</strong>)
            `;
        }

        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Loading mini-statement...</td></tr>';

        try {
            const txns = await apiRequest(`/accounts/${accNo}/statement`);
            if (!txns || txns.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No transactions found for this account.</td></tr>';
                return;
            }

            tbody.innerHTML = txns.map(t => {
                const isCredit = ['DEPOSIT', 'TRANSFER_IN', 'INTEREST', 'FD_MATURE'].includes(t.txnType);
                const badgeClass = isCredit ? 'badge-credit' : 'badge-debit';
                return `
                    <tr>
                        <td><strong>#${t.txnId}</strong></td>
                        <td><code>Account #${t.accountNo}</code></td>
                        <td>${ledgerTag(t.txnType)}</td>
                        <td class="num"><strong class="${isCredit ? 'amount-cr' : 'amount-dr'}">${isCredit ? '+' : '−'}${formatCurrency(t.amount)}</strong></td>
                        <td class="num">${formatCurrency(t.balanceAfter)}</td>
                        <td>${formatDateTime(t.txnDate)}</td>
                    </tr>
                `;
            }).join('');
        } catch (err) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="color:var(--danger);">${err.message}</td></tr>`;
        }
    }

    function openNewAccountForCustomer(customerId) {
        const sel = document.getElementById('accCustomerId');
        if (sel) sel.value = customerId;
        openModal('modalOpenAccount');
    }

    function refreshTransactions() {
        const sel = document.getElementById('statementAccountSelect');
        if (sel && sel.value) {
            loadAccountMiniStatement();
        } else {
            loadTransactions();
        }
        showToast('Transactions refreshed', 'info');
    }

    // Initialization
    function init() {
        initTheme();
        startClock();
        authenticate();

        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-tab');
                if (tab) switchTab(tab);
            });
        });

        const globalSearch = document.getElementById('globalSearchInput');
        if (globalSearch) {
            globalSearch.addEventListener('input', (e) => {
                const val = e.target.value;
                const accSearch = document.getElementById('accountSearchInput');
                if (accSearch) accSearch.value = val;
                if (state.activeTab !== 'accounts' && val.trim().length > 0) {
                    switchTab('accounts');
                }
                renderAccountsTable();
            });
        }

        const btnRefreshDb = document.getElementById('btnRefreshDb');
        if (btnRefreshDb) {
            btnRefreshDb.onclick = (e) => {
                e.stopPropagation();
                checkHealth(true).then(() => loadAllData());
            };
        }

        const dbStatusPill = document.getElementById('dbStatusPill');
        if (dbStatusPill) {
            dbStatusPill.onclick = () => {
                checkHealth(true).then(() => loadAllData());
            };
        }

        document.querySelectorAll('.modal-backdrop').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.remove('open');
            });
        });

        if (state.token) { checkHealth(false); loadAllData(); }
        calculateEMI();
        calculateFDProjection();
    }

    // Public API
    return {
        init,
        switchTab,
        openModal,
        closeModal,
        filterAccounts,
        renderAccountsTable,
        handleOpenAccountSubmit,
        handleDepositSubmit,
        handleWithdrawSubmit,
        handleTransferSubmit,
        handleAddCustomerSubmit,
        handleAddBranchSubmit,
        handleApplyLoanSubmit,
        handleOpenFDSubmit,
        closeFixedDeposit,
        handlePayLoanSubmit,
        toggleAccountStatus,
        updateLoanStatus,
        openPayLoanModal,
        viewCustomerPortfolio,
        exportTransactionsCSV,
        calculateEMI,
        calculateFDProjection,
        updateFDModalProjection,
        updateFDSourceBalance,
        handleAccTypeChange,
        quickDeposit,
        quickWithdraw,
        applyInterest,
        viewPassbook,
        viewAccountStatement,
        loadAccountMiniStatement,
        openNewAccountForCustomer,
        refreshTransactions,
        setTransferAmount,
        updateTransferSourceBalance,
        updateDepositPreview,
        updateWithdrawPreview
        ,signOut
    };
})();

// Boot Application
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// Mobile navigation: the sidebar slides in from the menu button on small screens
document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('menuToggle');
    const scrim = document.getElementById('navScrim');
    if (!toggle) return;
    const setOpen = (open) => {
        document.body.classList.toggle('nav-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => setOpen(!document.body.classList.contains('nav-open')));
    scrim?.addEventListener('click', () => setOpen(false));
    document.querySelectorAll('.nav-item').forEach(item => item.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
});
