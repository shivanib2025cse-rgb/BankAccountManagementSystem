import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MagicBento from './components/MagicBento';

// Small custom visual for the loans card (MagicBento accepts JSX as `visual`).
const RATES = [
  { label: 'Home Loan', rate: '8.5%' },
  { label: 'Fixed Deposit', rate: '7.1%' },
  { label: 'Savings', rate: '4.0%' }
];
const LoansVisual = (
  <div style={{ display: 'grid', gap: 6, width: '100%' }}>
    {RATES.map(r => (
      <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderRadius: 10, background: 'rgba(127,127,127,0.12)', fontSize: 13 }}>
        <span>{r.label}</span><strong>{r.rate}</strong>
      </div>
    ))}
  </div>
);

// Each card reuses a built-in MagicBento visual and opens the matching NovaBank tab.
const items = [
  { title: 'Analytics & Reports', description: 'Deposit trends and branch insights', visual: 'analytics', tab: 'reports' },
  { title: 'Branch Liquidity', description: 'Balances grouped by branch', visual: 'dashboard', tab: 'branches' },
  { title: 'Passbook & Statements', description: 'Mini-statements and full ledger', visual: 'collaboration', colSpan: 2, tab: 'transactions' },
  { title: 'Fund Transfers', description: 'Atomic transfers via sp_transfer_funds', visual: 'automation', colSpan: 2, rowSpan: 2, tab: 'transfer' },
  { title: 'Accounts & Customers', description: 'Savings, current and KYC records', visual: 'integration', tab: 'accounts' },
  { title: 'Secure Banking', description: 'Session timeout and transaction PIN', visual: 'security', tab: 'accounts' },
  { title: 'Loans & Fixed Deposits', description: 'EMI calculator and FD interest', visual: LoansVisual, colSpan: 2, tab: 'loans' }
];

const openTab = item => {
  document.querySelector(`.nav-item[data-tab="${item.tab}"]`)?.click();
};

const currentTheme = () => (document.body.classList.contains('theme-light') ? 'light' : 'dark');

function Bento() {
  const [theme, setTheme] = useState(currentTheme);

  // Follow the site's dark/light toggle.
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(currentTheme()));
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <MagicBento
      items={items}
      theme={theme}
      columns={4}
      rowHeight={200}
      gap={12}
      radius={20}
      enableBorderGlow={true}
      enableSpotlight={true}
      spotlightRadius={300}
      clickEffect={true}
      onItemClick={openTab}
    />
  );
}

const mount = document.getElementById('magic-bento-root');
if (mount) createRoot(mount).render(<Bento />);
