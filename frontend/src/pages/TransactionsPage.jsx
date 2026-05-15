import { useState, useEffect } from 'react';
import API from '../api/axios';
import { ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Search, Download, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatMAD = (amount) =>
  new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount) + ' MAD';

const generateReceipt = (t) => {
  const doc = new jsPDF();

  // Header
  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, 210, 38, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('SYSTEM BANK', 14, 18);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Reçu de Transaction', 14, 28);

  const typeLabel =
    t.type === 'depot' ? 'Dépôt' :
    t.type === 'retrait' ? 'Retrait' :
    'Virement';

  // Receipt ID & Date
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(`Réf: #${t.id}`, 145, 18);
  doc.text(new Date(t.created_at).toLocaleString('fr-FR'), 145, 26);

  // Main amount box
  doc.setFillColor(245, 243, 255);
  doc.roundedRect(14, 46, 182, 28, 4, 4, 'F');
  doc.setTextColor(99, 102, 241);
  doc.setFontSize(26);
  doc.setFont('helvetica', 'bold');
  const sign = t.type === 'depot' ? '+' : '-';
  doc.text(`${sign}${formatMAD(t.montant)}`, 105, 66, { align: 'center' });

  // Status badge
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(80, 78, 50, 10, 3, 3, 'F');
  doc.setFontSize(9);
  doc.setTextColor(16, 185, 129);
  doc.text('✓  Validé', 105, 85, { align: 'center' });

  // Table with details
  doc.setTextColor(30, 30, 30);
  autoTable(doc, {
    startY: 96,
    head: [['Champ', 'Détail']],
    body: [
      ['Type de transaction', typeLabel],
      ['Compte source', t.compte?.numero_compte || '—'],
      ['Titulaire source', t.compte?.titulaire || '—'],
      ...(t.type === 'virement' && t.destination_compte ? [
        ['Compte destinataire', t.destination_compte.numero_compte || '—'],
        ['Titulaire destinataire', t.destination_compte.titulaire || '—'],
      ] : []),
      ['Description', t.description || '—'],
      ['Date', new Date(t.created_at).toLocaleString('fr-FR')],
      ['Référence', `#${t.id}`],
    ],
    headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    styles: { fontSize: 11, cellPadding: 5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 70 } },
    margin: { left: 14, right: 14 },
  });

  // Footer
  const finalY = doc.lastAutoTable.finalY + 14;
  doc.setFontSize(9);
  doc.setTextColor(160, 160, 160);
  doc.text('Ce document est un reçu officiel généré automatiquement par System Bank.', 105, finalY, { align: 'center' });
  doc.text('Conservez-le pour vos archives.', 105, finalY + 6, { align: 'center' });

  doc.save(`recu-transaction-${t.id}.pdf`);
};

const TransactionsPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      transactions.filter(t =>
        (t.type || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.compte?.numero_compte || '').includes(q) ||
        (t.compte?.titulaire || '').toLowerCase().includes(q)
      )
    );
  }, [search, transactions]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await API.get('/transactions');
      setTransactions(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type) => {
    if (type === 'depot') return <ArrowDownLeft size={18} />;
    if (type === 'retrait') return <ArrowUpRight size={18} />;
    return <ArrowLeftRight size={18} />;
  };

  const getColors = (type) => {
    if (type === 'depot') return { bg: '#ecfdf5', text: '#10b981' };
    if (type === 'retrait') return { bg: '#fef2f2', text: '#ef4444' };
    return { bg: '#f5f3ff', text: '#6366f1' };
  };

  const typeLabel = (type) =>
    type === 'depot' ? 'Dépôt' : type === 'retrait' ? 'Retrait' : 'Virement';

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '800' }}>Historique des Transactions</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Suivi complet de vos mouvements financiers en MAD.</p>
        </div>
        <button onClick={fetchTransactions} style={{ background: 'white', border: '1px solid #e2e8f0', padding: '0.5rem 1rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: '600' }}>
          Rafraîchir
        </button>
      </div>

      <div className="card">
        <div style={{ position: 'relative', marginBottom: '2rem' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="input-field"
            style={{ paddingLeft: '3rem', marginTop: 0 }}
            placeholder="Rechercher une transaction..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f1f5f9', textAlign: 'left' }}>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Type</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Compte Source</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Compte Destination</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Description</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Date</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Montant</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center' }}>Reçu</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '3rem' }}>Chargement...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
                    Aucune transaction trouvée.
                  </td>
                </tr>
              ) : (
                filtered.map(t => (
                  <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    {/* Type */}
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                          width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: getColors(t.type).bg, color: getColors(t.type).text
                        }}>
                          {getIcon(t.type)}
                        </div>
                        <span style={{ fontWeight: '700' }}>{typeLabel(t.type)}</span>
                      </div>
                    </td>

                    {/* Source */}
                    <td style={{ padding: '1rem', fontSize: '0.875rem' }}>
                      <div style={{ fontWeight: '600' }}>{t.compte?.numero_compte || '—'}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{t.compte?.titulaire}</div>
                    </td>

                    {/* Destination */}
                    <td style={{ padding: '1rem', fontSize: '0.875rem' }}>
                      {t.type === 'virement' && t.destination_compte ? (
                        <>
                          <div style={{ fontWeight: '600', color: 'var(--accent-blue)' }}>{t.destination_compte.numero_compte}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{t.destination_compte.titulaire}</div>
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Description */}
                    <td style={{ padding: '1rem', fontSize: '0.875rem' }}>{t.description}</td>

                    {/* Date */}
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                      {new Date(t.created_at).toLocaleDateString('fr-FR')}
                    </td>

                    {/* Amount */}
                    <td style={{ padding: '1rem', fontWeight: '700', color: t.type === 'depot' ? '#10b981' : (t.type === 'retrait' ? '#ef4444' : '#6366f1') }}>
                      {t.type === 'depot' ? '+' : '-'}{formatMAD(t.montant)}
                    </td>

                    {/* PDF Download */}
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <button
                        onClick={() => generateReceipt(t)}
                        title="Télécharger le reçu PDF"
                        style={{
                          background: '#f5f3ff', border: '1px solid #e0e7ff', color: '#6366f1',
                          borderRadius: '8px', padding: '0.4rem 0.6rem', cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                          fontSize: '0.78rem', fontWeight: '600',
                          transition: 'background 0.2s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = '#e0e7ff'}
                        onMouseLeave={e => e.currentTarget.style.background = '#f5f3ff'}
                      >
                        <FileText size={14} /> PDF
                      </button>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TransactionsPage;
