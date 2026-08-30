/**
 * BizPulse - Simple Business Analytics & Health Check
 * WebStorage Persisted Record-Based Analytics System
 */

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------
    // STORAGE & STATE
    // ----------------------------------------------------
    const STORAGE_KEY_RECORDS = 'bizpulse_analytics_records';
    let records = loadFromStorage(STORAGE_KEY_RECORDS) || [];
    let currentFilter = 'all';

    // ----------------------------------------------------
    // DOM ELEMENTS
    // ----------------------------------------------------
    const navButtons = document.querySelectorAll('.nav-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Metric Cards
    const totalRevenueVal = document.getElementById('total-revenue-val');
    const salesCountLbl = document.getElementById('sales-count-lbl');
    const totalExpensesVal = document.getElementById('total-expenses-val');
    const expenseCountLbl = document.getElementById('expense-count-lbl');
    const netProfitVal = document.getElementById('net-profit-val');
    const profitBadge = document.getElementById('profit-badge');
    const profitStatusLbl = document.getElementById('profit-status-lbl');
    const receivablesVal = document.getElementById('receivables-val');
    const receivablesCountLbl = document.getElementById('receivables-count-lbl');

    // Health Gauge
    const healthScoreNum = document.getElementById('health-score-num');
    const gaugeFill = document.getElementById('gauge-fill');
    const healthGradeBadge = document.getElementById('health-grade-badge');
    const healthStatusTitle = document.getElementById('health-status-title');
    const healthStatusDesc = document.getElementById('health-status-desc');
    const marginRatingLbl = document.getElementById('margin-rating-lbl');
    const expenseEfficiencyLbl = document.getElementById('expense-efficiency-lbl');
    const debtRiskLbl = document.getElementById('debt-risk-lbl');

    // Containers
    const chartContainer = document.getElementById('chart-container');
    const expenseCategoriesList = document.getElementById('expense-categories-list');
    const summaryReceivables = document.getElementById('summary-receivables');
    const summaryReceivablesCount = document.getElementById('summary-receivables-count');
    const summaryPayables = document.getElementById('summary-payables');
    const summaryPayablesCount = document.getElementById('summary-payables-count');
    const summaryNetPosition = document.getElementById('summary-net-position');
    const summaryNetStatus = document.getElementById('summary-net-status');

    // Records Table
    const recordsTableBody = document.getElementById('records-table-body');
    const filterButtons = document.querySelectorAll('.filter-btn');

    // Insights Container
    const insightsContainer = document.getElementById('insights-container');

    // Buttons
    const btnLoadDemo = document.getElementById('btn-load-demo');
    const btnAddRecordMain = document.getElementById('btn-add-record-main');
    const btnAddSale = document.getElementById('btn-add-sale');
    const btnAddExpense = document.getElementById('btn-add-expense');
    const btnAddDebt = document.getElementById('btn-add-debt');
    const btnClearAllRecords = document.getElementById('btn-clear-all-records');

    // Modal
    const recordModal = document.getElementById('record-modal');
    const recordForm = document.getElementById('record-form');
    const modalTitle = document.getElementById('modal-title');
    const recordTypeSelect = document.getElementById('record-type-select');
    const recordDateInput = document.getElementById('record-date-input');
    const recordAmountInput = document.getElementById('record-amount-input');
    const recordTitleInput = document.getElementById('record-title-input');
    const recordCategoryInput = document.getElementById('record-category-input');
    const recordStatusSelect = document.getElementById('record-status-select');
    const toastContainer = document.getElementById('toast-container');

    // ----------------------------------------------------
    // INITIALIZATION
    // ----------------------------------------------------
    init();

    function init() {
        // Set default date to today in form
        recordDateInput.value = new Date().toISOString().split('T')[0];
        
        bindEvents();
        updateUI();
    }

    // ----------------------------------------------------
    // EVENT BINDINGS
    // ----------------------------------------------------
    function bindEvents() {
        // Tab switching
        navButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.getAttribute('data-tab');
                switchTab(targetTab);
            });
        });

        // Filter tabs in Records Manager
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentFilter = btn.getAttribute('data-filter');
                renderRecordsTable();
            });
        });

        // Add buttons
        btnAddRecordMain.addEventListener('click', () => openModal());
        if (btnAddSale) btnAddSale.addEventListener('click', () => openModal('sale'));
        if (btnAddExpense) btnAddExpense.addEventListener('click', () => openModal('expense'));
        if (btnAddDebt) btnAddDebt.addEventListener('click', () => openModal('debt_owed_to_me'));

        // Modal Close
        document.querySelectorAll('.close-modal-btn').forEach(btn => {
            btn.addEventListener('click', closeModal);
        });

        // Modal Form Submit
        recordForm.addEventListener('submit', handleAddRecordSubmit);

        // Actions
        btnLoadDemo.addEventListener('click', handleLoadDemoData);
        btnClearAllRecords.addEventListener('click', handleClearAllRecords);
    }

    function switchTab(tabId) {
        navButtons.forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tabId));
        tabContents.forEach(c => c.classList.toggle('active', c.id === `tab-${tabId}`));
    }

    // ----------------------------------------------------
    // CALCULATIONS
    // ----------------------------------------------------
    function calculateMetrics() {
        let totalRevenue = 0;
        let salesCount = 0;
        let totalExpenses = 0;
        let expenseCount = 0;
        let totalReceivables = 0;
        let receivablesCount = 0;
        let totalPayables = 0;
        let payablesCount = 0;

        const expenseCategories = {};

        records.forEach(r => {
            const amt = parseFloat(r.amount) || 0;
            if (r.type === 'sale') {
                totalRevenue += amt;
                salesCount++;
            } else if (r.type === 'expense') {
                totalExpenses += amt;
                expenseCount++;
                const cat = r.category || 'General';
                expenseCategories[cat] = (expenseCategories[cat] || 0) + amt;
            } else if (r.type === 'debt_owed_to_me') {
                if (r.status === 'Unpaid') {
                    totalReceivables += amt;
                    receivablesCount++;
                }
            } else if (r.type === 'debt_i_owe') {
                if (r.status === 'Unpaid') {
                    totalPayables += amt;
                    payablesCount++;
                }
            }
        });

        const netProfit = totalRevenue - totalExpenses;
        const profitMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

        // Health Score Algorithm
        let profitScore = 0;
        if (profitMargin >= 30) profitScore = 40;
        else if (profitMargin >= 15) profitScore = 30;
        else if (profitMargin >= 0) profitScore = 20;

        let expenseScore = 0;
        if (totalRevenue > 0) {
            const expRatio = totalExpenses / totalRevenue;
            if (expRatio <= 0.6) expenseScore = 30;
            else if (expRatio <= 0.8) expenseScore = 20;
            else if (expRatio <= 1.0) expenseScore = 10;
        } else if (totalExpenses === 0) {
            expenseScore = 15;
        }

        let debtScore = 15;
        if (totalRevenue > 0 && totalReceivables > (0.3 * totalRevenue)) debtScore = 5;

        let payableScore = 15;
        if (totalRevenue > 0 && totalPayables > (0.3 * totalRevenue)) payableScore = 5;

        let healthScore = profitScore + expenseScore + debtScore + payableScore;
        if (records.length === 0) healthScore = 0;

        let grade = 'F';
        let gradeClass = 'grade-f';
        if (healthScore >= 90) { grade = 'A+'; gradeClass = 'grade-a'; }
        else if (healthScore >= 80) { grade = 'A'; gradeClass = 'grade-a'; }
        else if (healthScore >= 70) { grade = 'B'; gradeClass = 'grade-b'; }
        else if (healthScore >= 60) { grade = 'C'; gradeClass = 'grade-c'; }
        else if (healthScore >= 50) { grade = 'D'; gradeClass = 'grade-d'; }

        return {
            totalRevenue,
            salesCount,
            totalExpenses,
            expenseCount,
            netProfit,
            profitMargin,
            totalReceivables,
            receivablesCount,
            totalPayables,
            payablesCount,
            expenseCategories,
            healthScore,
            grade,
            gradeClass
        };
    }

    // ----------------------------------------------------
    // UPDATE UI
    // ----------------------------------------------------
    function updateUI() {
        const metrics = calculateMetrics();

        // 1. Metrics Top Row
        totalRevenueVal.textContent = formatMoney(metrics.totalRevenue);
        salesCountLbl.textContent = `${metrics.salesCount} sale records`;

        totalExpensesVal.textContent = formatMoney(metrics.totalExpenses);
        expenseCountLbl.textContent = `${metrics.expenseCount} expense records`;

        netProfitVal.textContent = formatMoney(metrics.netProfit);
        if (metrics.netProfit > 0) {
            profitBadge.textContent = `+${metrics.profitMargin}% Margin`;
            profitBadge.className = 'status-badge badge-profit';
            profitStatusLbl.textContent = 'Profitable Operations';
        } else if (metrics.netProfit < 0) {
            profitBadge.textContent = `${metrics.profitMargin}% Margin`;
            profitBadge.className = 'status-badge badge-loss';
            profitStatusLbl.textContent = 'Operating at a Loss';
        } else {
            profitBadge.textContent = '0% Margin';
            profitBadge.className = 'status-badge badge-neutral';
            profitStatusLbl.textContent = 'Balanced Revenue vs Expense';
        }

        receivablesVal.textContent = formatMoney(metrics.totalReceivables);
        receivablesCountLbl.textContent = `${metrics.receivablesCount} pending payments`;

        // 2. Health Gauge
        healthScoreNum.textContent = `${metrics.healthScore}%`;
        const circumference = 427;
        const offset = circumference - (metrics.healthScore / 100) * circumference;
        gaugeFill.style.strokeDashoffset = offset;

        if (metrics.healthScore >= 80) gaugeFill.style.stroke = '#10b981';
        else if (metrics.healthScore >= 60) gaugeFill.style.stroke = '#6366f1';
        else if (metrics.healthScore >= 40) gaugeFill.style.stroke = '#f59e0b';
        else gaugeFill.style.stroke = '#ef4444';

        healthGradeBadge.textContent = `Grade: ${metrics.grade}`;
        healthGradeBadge.className = `grade-badge ${metrics.gradeClass}`;

        if (records.length === 0) {
            healthStatusTitle.textContent = 'No Business Records Entered';
            healthStatusDesc.textContent = 'Add sales, expenses, and debts to generate your automated business health analytics.';
            marginRatingLbl.textContent = '--';
            expenseEfficiencyLbl.textContent = '--';
            debtRiskLbl.textContent = '--';
        } else {
            if (metrics.healthScore >= 80) {
                healthStatusTitle.textContent = 'Strong Financial Health!';
                healthStatusDesc.textContent = 'High profitability margins, controlled spending, and minimal debt risk.';
            } else if (metrics.healthScore >= 60) {
                healthStatusTitle.textContent = 'Healthy with Growth Opportunity';
                healthStatusDesc.textContent = 'Your business is generating steady profit; focus on lowering overhead costs.';
            } else if (metrics.healthScore >= 40) {
                healthStatusTitle.textContent = 'Moderate Financial Strain';
                healthStatusDesc.textContent = 'High expenses or pending client debts are restricting net profit margins.';
            } else {
                healthStatusTitle.textContent = 'Critical Health Warning';
                healthStatusDesc.textContent = 'Expenses exceed sales or heavy unpaid debt is impacting business stability.';
            }

            marginRatingLbl.textContent = metrics.profitMargin >= 25 ? 'High (Healthy)' : metrics.profitMargin >= 10 ? 'Average' : 'Low / Negative';
            expenseEfficiencyLbl.textContent = metrics.totalRevenue > 0 && (metrics.totalExpenses / metrics.totalRevenue) < 0.7 ? 'Efficient' : 'High Overhead';
            debtRiskLbl.textContent = metrics.totalReceivables > 1000 ? 'Attention Needed' : 'Low Risk';
        }

        // 3. Render Chart & Expense Categories
        renderChart(metrics);
        renderExpenseCategories(metrics.expenseCategories, metrics.totalExpenses);

        // 4. Render Debts Summary Box
        summaryReceivables.textContent = formatMoney(metrics.totalReceivables);
        summaryReceivablesCount.textContent = `${metrics.receivablesCount} Pending`;

        summaryPayables.textContent = formatMoney(metrics.totalPayables);
        summaryPayablesCount.textContent = `${metrics.payablesCount} Pending`;

        const netPosition = metrics.totalReceivables - metrics.totalPayables;
        summaryNetPosition.textContent = formatMoney(netPosition);
        if (netPosition > 0) {
            summaryNetStatus.textContent = 'Positive Credit';
            summaryNetStatus.className = 'status-badge badge-profit';
        } else if (netPosition < 0) {
            summaryNetStatus.textContent = 'Net Liability';
            summaryNetStatus.className = 'status-badge badge-loss';
        } else {
            summaryNetStatus.textContent = 'Balanced';
            summaryNetStatus.className = 'status-badge badge-neutral';
        }

        // 5. Render Records Table & Smart Insights
        renderRecordsTable();
        renderSmartInsights(metrics);
    }

    // ----------------------------------------------------
    // CHART RENDERER
    // ----------------------------------------------------
    function renderChart(metrics) {
        chartContainer.innerHTML = '';

        if (metrics.totalRevenue === 0 && metrics.totalExpenses === 0) {
            chartContainer.innerHTML = `<p class="empty-state">Add sales or expenses to view comparison chart.</p>`;
            return;
        }

        const maxVal = Math.max(metrics.totalRevenue, metrics.totalExpenses, 100);
        const revHeight = Math.max(8, Math.round((metrics.totalRevenue / maxVal) * 140));
        const expHeight = Math.max(8, Math.round((metrics.totalExpenses / maxVal) * 140));

        chartContainer.innerHTML = `
            <div class="chart-bar-group">
                <div class="chart-bars-flex">
                    <div class="bar bar-revenue" style="height: ${revHeight}px;" title="Sales: ${formatMoney(metrics.totalRevenue)}"></div>
                    <div class="bar bar-expense" style="height: ${expHeight}px;" title="Expenses: ${formatMoney(metrics.totalExpenses)}"></div>
                </div>
                <span class="bar-label">Current Period Overview</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 0.5rem; justify-content: center;">
                <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem;">
                    <div style="width: 12px; height: 12px; background-color: #34d399; border-radius: 3px;"></div>
                    <span>Revenue: <strong>${formatMoney(metrics.totalRevenue)}</strong></span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem;">
                    <div style="width: 12px; height: 12px; background-color: #f87171; border-radius: 3px;"></div>
                    <span>Expenses: <strong>${formatMoney(metrics.totalExpenses)}</strong></span>
                </div>
            </div>
        `;
    }

    // ----------------------------------------------------
    // EXPENSE CATEGORIES RENDERER
    // ----------------------------------------------------
    function renderExpenseCategories(categories, totalExpenses) {
        expenseCategoriesList.innerHTML = '';

        const keys = Object.keys(categories);
        if (keys.length === 0 || totalExpenses === 0) {
            expenseCategoriesList.innerHTML = `<p class="empty-state">No expense records found.</p>`;
            return;
        }

        keys.forEach(cat => {
            const amt = categories[cat];
            const pct = Math.round((amt / totalExpenses) * 100);

            const row = document.createElement('div');
            row.className = 'cat-item-row';
            row.innerHTML = `
                <div class="cat-item-info">
                    <span class="cat-item-name">${escapeHtml(cat)}</span>
                    <span class="cat-item-amt">${formatMoney(amt)} (${pct}%)</span>
                </div>
                <div class="cat-bar-bg">
                    <div class="cat-bar-fill" style="width: ${pct}%;"></div>
                </div>
            `;

            expenseCategoriesList.appendChild(row);
        });
    }

    // ----------------------------------------------------
    // RECORDS TABLE RENDERER
    // ----------------------------------------------------
    function renderRecordsTable() {
        recordsTableBody.innerHTML = '';

        let filtered = records;
        if (currentFilter !== 'all') {
            filtered = records.filter(r => r.type === currentFilter);
        }

        if (filtered.length === 0) {
            recordsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; color: #94a3b8; padding: 2rem;">
                        No business records found for this filter. Click <strong>"+ Add Record"</strong> to log entries!
                    </td>
                </tr>
            `;
            return;
        }

        filtered.forEach((rec) => {
            const tr = document.createElement('tr');

            let typeTag = '';
            let amtClass = '';
            let amtPrefix = '';

            if (rec.type === 'sale') {
                typeTag = '<span class="table-type-tag tag-sale">Sale</span>';
                amtClass = 'text-green';
                amtPrefix = '+';
            } else if (rec.type === 'expense') {
                typeTag = '<span class="table-type-tag tag-expense">Expense</span>';
                amtClass = 'text-red';
                amtPrefix = '-';
            } else if (rec.type === 'debt_owed_to_me') {
                typeTag = '<span class="table-type-tag tag-owed-me">Owed to Me</span>';
                amtClass = 'text-green';
                amtPrefix = '';
            } else if (rec.type === 'debt_i_owe') {
                typeTag = '<span class="table-type-tag tag-i-owe">Money I Owe</span>';
                amtClass = 'text-red';
                amtPrefix = '';
            }

            const statusClass = rec.status === 'Paid' ? 'badge-profit' : 'badge-neutral';

            tr.innerHTML = `
                <td>${rec.date}</td>
                <td>${typeTag}</td>
                <td><strong>${escapeHtml(rec.title)}</strong></td>
                <td>${escapeHtml(rec.category || '--')}</td>
                <td><strong class="${amtClass}">${amtPrefix}${formatMoney(rec.amount)}</strong></td>
                <td><span class="status-badge ${statusClass}">${rec.status}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm toggle-status-btn" data-id="${rec.id}">Toggle Status</button>
                    <button class="btn btn-outline-danger btn-sm del-rec-btn" data-id="${rec.id}">Delete</button>
                </td>
            `;

            recordsTableBody.appendChild(tr);
        });

        // Bind Table Action Listeners
        recordsTableBody.querySelectorAll('.toggle-status-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const rec = records.find(r => r.id === id);
                if (rec) {
                    rec.status = rec.status === 'Paid' ? 'Unpaid' : 'Paid';
                    saveToStorage(STORAGE_KEY_RECORDS, records);
                    updateUI();
                    showToast(`Updated "${rec.title}" status to ${rec.status}`, 'success');
                }
            });
        });

        recordsTableBody.querySelectorAll('.del-rec-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                records = records.filter(r => r.id !== id);
                saveToStorage(STORAGE_KEY_RECORDS, records);
                updateUI();
                showToast('Record deleted.', 'danger');
            });
        });
    }

    // ----------------------------------------------------
    // SMART INSIGHTS RENDERER
    // ----------------------------------------------------
    function renderSmartInsights(metrics) {
        insightsContainer.innerHTML = '';

        const insights = [];

        if (records.length === 0) {
            insights.push({
                type: 'warning',
                title: 'No Data Collected Yet',
                desc: 'Enter your daily sales, expenses, and pending debts to unlock automated business health analytics and recommendations.'
            });
        } else {
            // Profit Insight
            if (metrics.netProfit > 0) {
                insights.push({
                    type: 'success',
                    title: `Positive Profit Margin (${metrics.profitMargin}%)`,
                    desc: `Your business generated ${formatMoney(metrics.netProfit)} in net profit from ${formatMoney(metrics.totalRevenue)} total sales. Your business model is operating profitably.`
                });
            } else if (metrics.netProfit < 0) {
                insights.push({
                    type: 'danger',
                    title: `Operating Loss Warning (${formatMoney(metrics.netProfit)})`,
                    desc: `Expenses (${formatMoney(metrics.totalExpenses)}) exceed sales (${formatMoney(metrics.totalRevenue)}). Review non-essential overhead and delay non-urgent business expenditures.`
                });
            }

            // Debt / Receivables Insight
            if (metrics.totalReceivables > 0) {
                insights.push({
                    type: 'warning',
                    title: `${formatMoney(metrics.totalReceivables)} Uncollected Client Debt`,
                    desc: `You have ${metrics.receivablesCount} pending invoice(s) owed to your business. Following up on receivables will immediately boost your available cash reserves.`
                });
            }

            // Expense Category Insight
            const catKeys = Object.keys(metrics.expenseCategories);
            if (catKeys.length > 0) {
                let maxCat = '';
                let maxAmt = 0;
                catKeys.forEach(k => {
                    if (metrics.expenseCategories[k] > maxAmt) {
                        maxAmt = metrics.expenseCategories[k];
                        maxCat = k;
                    }
                });
                const catPct = Math.round((maxAmt / metrics.totalExpenses) * 100);
                insights.push({
                    type: 'warning',
                    title: `Largest Expense Category: "${maxCat}"`,
                    desc: `"${maxCat}" accounts for ${catPct}% (${formatMoney(maxAmt)}) of total business spending. Look for vendor discounts or volume pricing to optimize this cost.`
                });
            }

            // Cash Flow Recommendation
            insights.push({
                type: 'success',
                title: 'Recommended Cash Reserve Goal',
                desc: `Based on your monthly expense pace of ${formatMoney(metrics.totalExpenses)}, aim to maintain a liquid cash buffer of at least ${formatMoney(metrics.totalExpenses * 3)} (3 months of operations).`
            });
        }

        insights.forEach(ins => {
            const card = document.createElement('div');
            card.className = `insight-card card-${ins.type}`;
            card.innerHTML = `
                <div class="insight-card-header">
                    <h3>${escapeHtml(ins.title)}</h3>
                </div>
                <p>${escapeHtml(ins.desc)}</p>
            `;
            insightsContainer.appendChild(card);
        });
    }

    // ----------------------------------------------------
    // MODAL & HANDLERS
    // ----------------------------------------------------
    function openModal(defaultType = 'sale') {
        recordTypeSelect.value = defaultType;
        recordAmountInput.value = '';
        recordTitleInput.value = '';
        recordCategoryInput.value = '';
        recordStatusSelect.value = defaultType.startsWith('debt') ? 'Unpaid' : 'Paid';
        recordModal.classList.add('active');
    }

    function closeModal() {
        recordModal.classList.remove('active');
    }

    function handleAddRecordSubmit(e) {
        e.preventDefault();

        const type = recordTypeSelect.value;
        const date = recordDateInput.value;
        const amount = parseFloat(recordAmountInput.value);
        const title = recordTitleInput.value.trim();
        const category = recordCategoryInput.value.trim() || 'General';
        const status = recordStatusSelect.value;

        if (!title || isNaN(amount) || amount <= 0) {
            showToast('Please fill out all record details correctly.', 'danger');
            return;
        }

        const newRecord = {
            id: 'rec_' + Date.now(),
            type,
            date,
            title,
            category,
            amount,
            status
        };

        records.unshift(newRecord);
        saveToStorage(STORAGE_KEY_RECORDS, records);

        closeModal();
        updateUI();
        showToast(`Added record: "${title}"`, 'success');
    }

    function handleLoadDemoData() {
        records = [
            { id: 'rec_1', type: 'sale', date: '2026-08-05', title: 'Product Client Sales', category: 'Retail Sales', amount: 3200, status: 'Paid' },
            { id: 'rec_2', type: 'sale', date: '2026-08-12', title: 'Consulting Retainer', category: 'Services', amount: 2500, status: 'Paid' },
            { id: 'rec_3', type: 'sale', date: '2026-08-20', title: 'Custom Web Design Project', category: 'Services', amount: 1800, status: 'Paid' },
            { id: 'rec_4', type: 'expense', date: '2026-08-01', title: 'Office Building Rent', category: 'Rent & Facilities', amount: 1200, status: 'Paid' },
            { id: 'rec_5', type: 'expense', date: '2026-08-04', title: 'Inventory Stock Supply', category: 'Inventory', amount: 1500, status: 'Paid' },
            { id: 'rec_6', type: 'expense', date: '2026-08-15', title: 'Digital Marketing Campaign', category: 'Marketing', amount: 450, status: 'Paid' },
            { id: 'rec_7', type: 'expense', date: '2026-08-18', title: 'SaaS Software Subscriptions', category: 'Software Tools', amount: 250, status: 'Paid' },
            { id: 'rec_8', type: 'debt_owed_to_me', date: '2026-08-22', title: 'Invoice #104 - Acme Corp', category: 'Acme Corp', amount: 850, status: 'Unpaid' },
            { id: 'rec_9', type: 'debt_owed_to_me', date: '2026-08-25', title: 'Design Final Payment', category: 'Stark Industries', amount: 400, status: 'Unpaid' },
            { id: 'rec_10', type: 'debt_i_owe', date: '2026-08-28', title: 'Hardware Equipment Invoice', category: 'Tech Suppliers', amount: 600, status: 'Unpaid' }
        ];

        saveToStorage(STORAGE_KEY_RECORDS, records);
        updateUI();
        showToast('Loaded demo business records!', 'success');
    }

    function handleClearAllRecords() {
        if (records.length === 0) return;
        if (confirm('Are you sure you want to clear all business records?')) {
            records = [];
            saveToStorage(STORAGE_KEY_RECORDS, records);
            updateUI();
            showToast('All records cleared.', 'danger');
        }
    }

    // ----------------------------------------------------
    // STORAGE & HELPERS
    // ----------------------------------------------------
    function saveToStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error('LocalStorage write error:', e);
        }
    }

    function loadFromStorage(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('LocalStorage read error:', e);
            return null;
        }
    }

    function formatMoney(amount) {
        return '$' + (parseFloat(amount) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(20px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    function escapeHtml(str) {
        return (str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }
});
