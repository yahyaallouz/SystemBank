import { useState, useEffect } from 'react';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, LayoutDashboard, ArrowRight, ShieldCheck, PieChart, Send, ArrowLeftRight, CreditCard, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const Dashboard = () => {
  const { user } = useAuth();
  const [comptes, setComptes] = useState([]);

  // Admin fast transfer state
  const [transferForm, setTransferForm] = useState({ from: '', to: '', montant: '', description: '' });
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferMsg, setTransferMsg] = useState(null);

  // User fast transfer state (by account number)
  const [userTransfer, setUserTransfer] = useState({ from: '', to_numero: '', montant: '', description: '' });
  const [userLookup, setUserLookup] = useState(null);
  const [userLookupError, setUserLookupError] = useState('');
  const [userLookupLoading, setUserLookupLoading] = useState(false);
  const [userTransferMsg, setUserTransferMsg] = useState(null);
  const [userTransferLoading, setUserTransferLoading] = useState(false);

  useEffect(() => {
    fetchComptes();
  }, []);

  const fetchComptes = async () => {
    try {
      const res = await API.get('/comptes');
      setComptes(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFastTransfer = async (e) => {
    e.preventDefault();
    if (transferForm.from === transferForm.to) {
      setTransferMsg({ type: 'error', text: 'Le compte source et destination doivent être différents.' });
      return;
    }
    setTransferLoading(true);
    setTransferMsg(null);
    try {
      await API.post('/transactions/transfer', {
        from_compte_id: transferForm.from,
        to_compte_id: transferForm.to,
        montant: parseFloat(transferForm.montant),
        description: transferForm.description || 'Virement rapide (Admin)',
      });
      setTransferMsg({ type: 'success', text: `✅ Virement de ${transferForm.montant} MAD effectué avec succès !` });
      setTransferForm({ from: '', to: '', montant: '', description: '' });
      fetchComptes();
    } catch (err) {
      setTransferMsg({ type: 'error', text: err.response?.data?.message || 'Erreur lors du virement.' });
    } finally {
      setTransferLoading(false);
    }
  };

  // User: lookup destination account by number
  const lookupUserDestination = async (numero) => {
    if (!numero || numero.length < 3) { setUserLookup(null); setUserLookupError(''); return; }
    setUserLookupLoading(true);
    setUserLookupError('');
    setUserLookup(null);
    try {
      const res = await API.get(`/comptes/find/${numero}`);
      // Check not same as source
      const fromC = comptes.find(c => c.id == userTransfer.from);
      if (fromC && res.data.numero_compte === fromC.numero_compte) {
        setUserLookupError('Le compte destinataire doit être différent du compte source.');
      } else {
        setUserLookup(res.data);
      }
    } catch {
      setUserLookupError('Compte introuvable. Vérifiez le numéro saisi.');
    } finally {
      setUserLookupLoading(false);
    }
  };

  const handleUserFastTransfer = async (e) => {
    e.preventDefault();
    if (!userLookup) { setUserTransferMsg({ type: 'error', text: 'Veuillez valider le compte destinataire.' }); return; }
    setUserTransferLoading(true);
    setUserTransferMsg(null);
    try {
      await API.post('/transactions/transfer', {
        from_compte_id: userTransfer.from,
        to_compte_id: userLookup.id,
        montant: parseFloat(userTransfer.montant),
        description: userTransfer.description || 'Virement rapide',
      });
      setUserTransferMsg({ type: 'success', text: `✅ Virement de ${userTransfer.montant} MAD envoyé à ${userLookup.titulaire} !` });
      setUserTransfer({ from: '', to_numero: '', montant: '', description: '' });
      setUserLookup(null);
      fetchComptes();
    } catch (err) {
      setUserTransferMsg({ type: 'error', text: err.response?.data?.message || 'Erreur lors du virement.' });
    } finally {
      setUserTransferLoading(false);
    }
  };

  const totalBalance = comptes.reduce((acc, c) => acc + parseFloat(c.solde), 0);
  const fromCompte = comptes.find(c => c.id == transferForm.from);

  return (
    <div className="container">
      {/* Header */}
      <div style={{ marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '800' }}>
            {user?.is_admin ? 'Système Administration' : 'Tableau de Bord'}
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {user?.is_admin ? 'Statistiques globales et outils de gestion rapide.' : 'Aperçu de vos comptes et virement rapide.'}
          </p>
        </div>
        {user?.is_admin && (
          <div style={{ background: '#fef3c7', color: '#92400e', padding: '0.5rem 1rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', fontSize: '0.875rem' }}>
            <ShieldCheck size={20} /> Mode Administrateur
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div className="card">
          <div className="card-title">
            {user?.is_admin ? 'Liquidités Globales' : 'Solde Total'}
            <TrendingUp size={18} color="var(--accent-blue)" />
          </div>
          <div className="amount-large">{new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2 }).format(totalBalance)} MAD</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.5rem' }}>Mise à jour en direct</div>
        </div>

        <div className="card">
          <div className="card-title">
            {user?.is_admin ? 'Comptes Système' : 'Mes Comptes'}
            <LayoutDashboard size={18} color="var(--text-muted)" />
          </div>
          <div className="amount-large">{comptes.length}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.5rem' }}>Comptes actifs</div>
        </div>

        <div className="card card-dark">
          <div className="card-title">Accès Rapide <PieChart size={18} color="#94a3b8" /></div>
          <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <Link to="/accounts" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', fontSize: '1rem' }}>
              <CreditCard size={18} /> {user?.is_admin ? 'Gérer les comptes' : 'Mes comptes'} <ArrowRight size={18} style={{ marginLeft: 'auto' }} />
            </Link>
            {user?.is_admin && (
              <Link to="/users" style={{ color: '#fbbf24', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', fontSize: '1rem' }}>
                <ShieldCheck size={18} /> Gérer les utilisateurs <ArrowRight size={18} style={{ marginLeft: 'auto' }} />
              </Link>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1.5rem' }}>
        {/* Recent Accounts Table */}
        <div className="card">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>
            {user?.is_admin ? 'Derniers Comptes (Global)' : 'Mes Comptes'}
          </h2>
          {comptes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              Aucun compte trouvé. <Link to="/accounts" style={{ color: 'var(--accent-blue)' }}>Créer un compte</Link>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #f1f5f9' }}>
                    <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Titulaire</th>
                    <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>N° Compte</th>
                    <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Type</th>
                    <th style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Solde</th>
                  </tr>
                </thead>
                <tbody>
                  {comptes.slice(0, 8).map(c => (
                    <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem', fontWeight: '600', fontSize: '0.9rem' }}>{c.titulaire}</td>
                      <td style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>{c.numero_compte}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span className={`pill pill-${c.type_compte === 'courant' ? 'freelance' : 'family'}`}>
                          {c.type_compte === 'courant' ? 'Courant' : 'Épargne'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: '700', fontSize: '0.9rem' }}>{new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2 }).format(c.solde)} MAD</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Fast Transfer Widget — ADMIN: dropdown selects */}
        {user?.is_admin && (
          <div className="card" style={{ border: '2px solid #e0e7ff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <div style={{ background: '#6366f1', color: 'white', padding: '0.5rem', borderRadius: '10px' }}>
                <ArrowLeftRight size={22} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>Virement Rapide</h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Transfert instantané entre comptes</p>
              </div>
            </div>
            <AnimatePresence>
              {transferMsg && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{ padding: '0.75rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem', fontWeight: '600',
                    background: transferMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                    color: transferMsg.type === 'success' ? '#065f46' : '#dc2626',
                    border: `1px solid ${transferMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}` }}>
                  {transferMsg.text}
                </motion.div>
              )}
            </AnimatePresence>
            <form onSubmit={handleFastTransfer} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>DE</label>
                <select className="input-field" style={{ marginTop: 0 }} value={transferForm.from} onChange={e => setTransferForm({...transferForm, from: e.target.value})} required>
                  <option value="">Sélectionner le compte source</option>
                  {comptes.map(c => <option key={c.id} value={c.id}>{c.numero_compte} — {c.titulaire} ({new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2 }).format(c.solde)} MAD)</option>)}
                </select>
                {fromCompte && <div style={{ fontSize: '0.78rem', color: '#6366f1', marginTop: '0.25rem', fontWeight: '600' }}>Solde: {new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2 }).format(fromCompte.solde)} MAD</div>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: '36px', height: '36px', background: '#f8fafc', border: '2px solid #e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ArrowRight size={18} color="#6366f1" />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>VERS</label>
                <select className="input-field" style={{ marginTop: 0 }} value={transferForm.to} onChange={e => setTransferForm({...transferForm, to: e.target.value})} required>
                  <option value="">Sélectionner le destinataire</option>
                  {comptes.filter(c => c.id != transferForm.from).map(c => <option key={c.id} value={c.id}>{c.numero_compte} — {c.titulaire}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>MONTANT (MAD)</label>
                <input type="number" step="0.01" min="0.01" className="input-field" style={{ marginTop: 0 }} placeholder="0.00" value={transferForm.montant} onChange={e => setTransferForm({...transferForm, montant: e.target.value})} required />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>NOTE (optionnel)</label>
                <input type="text" className="input-field" style={{ marginTop: 0 }} placeholder="Ex: Remboursement..." value={transferForm.description} onChange={e => setTransferForm({...transferForm, description: e.target.value})} />
              </div>
              <button type="submit" disabled={transferLoading}
                style={{ background: transferLoading ? '#a5b4fc' : 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '12px', padding: '0.875rem', fontWeight: '700', fontSize: '1rem', cursor: transferLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                {transferLoading ? <RefreshCw size={18} /> : <Send size={18} />}
                {transferLoading ? 'Traitement...' : 'Confirmer le Virement'}
              </button>
            </form>
          </div>
        )}

        {/* Fast Transfer Widget — USER: account number lookup */}
        {!user?.is_admin && (
          <div className="card" style={{ border: '2px solid #e0e7ff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <div style={{ background: '#6366f1', color: 'white', padding: '0.5rem', borderRadius: '10px' }}>
                <Send size={22} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>Virement Rapide</h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Saisissez le numéro de compte destinataire</p>
              </div>
            </div>
            <AnimatePresence>
              {userTransferMsg && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{ padding: '0.75rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    background: userTransferMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                    color: userTransferMsg.type === 'success' ? '#065f46' : '#dc2626',
                    border: `1px solid ${userTransferMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}` }}>
                  {userTransferMsg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  {userTransferMsg.text}
                </motion.div>
              )}
            </AnimatePresence>
            <form onSubmit={handleUserFastTransfer} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>DE (MON COMPTE)</label>
                <select className="input-field" style={{ marginTop: 0 }} value={userTransfer.from} onChange={e => setUserTransfer({...userTransfer, from: e.target.value})} required>
                  <option value="">Sélectionner votre compte</option>
                  {comptes.map(c => <option key={c.id} value={c.id}>{c.numero_compte} — {new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2 }).format(c.solde)} MAD</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: '36px', height: '36px', background: '#f8fafc', border: '2px solid #e2e8f0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ArrowRight size={18} color="#6366f1" />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>VERS (N° DE COMPTE)</label>
                <div style={{ position: 'relative' }}>
                  <input type="text" className="input-field" style={{ marginTop: 0 }} placeholder="Ex: 1000000036"
                    value={userTransfer.to_numero}
                    onChange={e => { setUserTransfer({...userTransfer, to_numero: e.target.value}); lookupUserDestination(e.target.value); }}
                    required />
                  {userLookupLoading && <span style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>...</span>}
                </div>
                {userLookup && !userLookupError && (
                  <div style={{ marginTop: '0.4rem', padding: '0.5rem 0.75rem', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0', fontSize: '0.82rem', color: '#065f46', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <CheckCircle size={14} /> <strong>{userLookup.titulaire}</strong> — {userLookup.type_compte}
                  </div>
                )}
                {userLookupError && (
                  <div style={{ marginTop: '0.4rem', padding: '0.5rem 0.75rem', background: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', fontSize: '0.82rem', color: '#dc2626' }}>
                    {userLookupError}
                  </div>
                )}
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>MONTANT (MAD)</label>
                <input type="number" step="0.01" min="0.01" className="input-field" style={{ marginTop: 0 }} placeholder="0.00" value={userTransfer.montant} onChange={e => setUserTransfer({...userTransfer, montant: e.target.value})} required />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>NOTE (optionnel)</label>
                <input type="text" className="input-field" style={{ marginTop: 0 }} placeholder="Ex: Remboursement loyer..." value={userTransfer.description} onChange={e => setUserTransfer({...userTransfer, description: e.target.value})} />
              </div>
              <button type="submit" disabled={userTransferLoading || !userLookup}
                style={{ background: (!userLookup || userTransferLoading) ? '#a5b4fc' : 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '12px', padding: '0.875rem', fontWeight: '700', fontSize: '1rem', cursor: (!userLookup || userTransferLoading) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                {userTransferLoading ? <RefreshCw size={18} /> : <Send size={18} />}
                {userTransferLoading ? 'Traitement...' : 'Envoyer le Virement'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;


