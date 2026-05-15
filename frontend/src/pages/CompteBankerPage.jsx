import { useState, useEffect } from 'react';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash2, Edit2, CreditCard, Search, User, ArrowLeftRight, TrendingUp, TrendingDown, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CompteBanker = () => {
  const { user } = useAuth();
  const [comptes, setComptes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showTransModal, setShowTransModal] = useState(false);
  const [editingCompte, setEditingCompte] = useState(null);
  const [selectedCompte, setSelectedCompte] = useState(null);

  const [formData, setFormData] = useState({
    titulaire: '', numero_compte: '', solde: 0, type_compte: 'courant',
    date_creation: new Date().toISOString().split('T')[0]
  });

  const [transData, setTransData] = useState({
    type: 'depot', montant: '', to_numero: '', description: ''
  });

  // For account lookup
  const [lookupResult, setLookupResult] = useState(null); // { id, titulaire, numero_compte }
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [transMsg, setTransMsg] = useState(null);

  useEffect(() => { fetchComptes(); }, []);

  const fetchComptes = async () => {
    try {
      const res = await API.get('/comptes');
      setComptes(res.data);
    } catch (err) { console.error(err); }
  };

  // Lookup destination account by number
  const lookupAccount = async (numero) => {
    if (!numero || numero.length < 3) { setLookupResult(null); setLookupError(''); return; }
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await API.get(`/comptes/find/${numero}`);
      if (res.data.id === selectedCompte?.id) {
        setLookupError('Vous ne pouvez pas virer vers le même compte.');
      } else {
        setLookupResult(res.data);
      }
    } catch (err) {
      setLookupError('Compte introuvable. Vérifiez le numéro.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleTransaction = async (e) => {
    e.preventDefault();
    setTransMsg(null);
    try {
      let endpoint = '';
      let payload = {
        compte_id: selectedCompte.id,
        montant: parseFloat(transData.montant),
        description: transData.description
      };

      if (transData.type === 'depot') endpoint = '/transactions/deposit';
      else if (transData.type === 'retrait') endpoint = '/transactions/withdraw';
      else if (transData.type === 'virement') {
        if (!lookupResult) { setTransMsg({ type: 'error', text: 'Veuillez valider le compte destinataire.' }); return; }
        endpoint = '/transactions/transfer';
        payload = {
          from_compte_id: selectedCompte.id,
          to_compte_id: lookupResult.id,
          montant: parseFloat(transData.montant),
          description: transData.description
        };
      }

      await API.post(endpoint, payload);
      setTransMsg({ type: 'success', text: `${transData.type === 'depot' ? 'Dépôt' : transData.type === 'retrait' ? 'Retrait' : 'Virement'} effectué avec succès !` });
      setTransData({ type: 'depot', montant: '', to_numero: '', description: '' });
      setLookupResult(null);
      fetchComptes();
    } catch (err) {
      setTransMsg({ type: 'error', text: err.response?.data?.message || "Erreur lors de la transaction." });
    }
  };

  const deleteCompte = async (id) => {
    if (window.confirm('Voulez-vous vraiment supprimer ce compte bancaire ?')) {
      try {
        await API.delete(`/comptes/${id}`);
        fetchComptes();
      } catch (err) { alert("Erreur lors de la suppression."); }
    }
  };

  const openEdit = (compte) => {
    setEditingCompte(compte);
    setFormData({
      titulaire: compte.titulaire, numero_compte: compte.numero_compte,
      solde: compte.solde, type_compte: compte.type_compte, date_creation: compte.date_creation
    });
    setShowModal(true);
  };

  const openTransaction = (compte) => {
    setSelectedCompte(compte);
    setTransData({ type: 'depot', montant: '', to_numero: '', description: '' });
    setLookupResult(null); setLookupError(''); setTransMsg(null);
    setShowTransModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCompte) {
        await API.put(`/comptes/${editingCompte.id}`, formData);
      } else {
        await API.post('/comptes', formData);
      }
      setShowModal(false); setEditingCompte(null);
      setFormData({ titulaire: '', numero_compte: '', solde: 0, type_compte: 'courant', date_creation: new Date().toISOString().split('T')[0] });
      fetchComptes();
    } catch (err) { alert("Erreur lors de l'enregistrement."); }
  };

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '800' }}>
            {user?.is_admin ? 'Gestion Globale des Comptes' : 'Mes Comptes Bancaires'}
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {user?.is_admin ? 'Interface administrateur — tous les comptes du système.' : 'Gérez et effectuez des opérations sur vos comptes.'}
          </p>
        </div>
        <button onClick={() => { 
          setEditingCompte(null); 
          setFormData({ titulaire: '', numero_compte: Math.floor(1000000000 + Math.random() * 9000000000).toString(), solde: 0, type_compte: 'courant', date_creation: new Date().toISOString().split('T')[0] });
          setShowModal(true); 
        }} className="btn-blue" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Nouveau Compte
        </button>
      </div>

      <div className="card">
        <div style={{ position: 'relative', marginBottom: '2rem' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input type="text" className="input-field" style={{ paddingLeft: '3rem', marginTop: 0 }} placeholder="Rechercher un compte..." />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid #f1f5f9' }}>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Compte</th>
                {user?.is_admin && <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>User ID</th>}
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Type</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Solde</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {comptes.length === 0 ? (
                <tr><td colSpan={user?.is_admin ? 6 : 5} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Aucun compte trouvé.</td></tr>
              ) : (
                comptes.map(compte => (
                  <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} key={compte.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div className="icon-wrapper"><CreditCard size={20} color="var(--accent-blue)" /></div>
                        <div>
                          <div style={{ fontWeight: '700' }}>{compte.titulaire}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{compte.numero_compte}</div>
                        </div>
                      </div>
                    </td>
                    {user?.is_admin && (
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                          <User size={14} /> #{compte.user_id}
                        </div>
                      </td>
                    )}
                    <td style={{ padding: '1rem' }}>
                      <span className={`pill pill-${compte.type_compte === 'courant' ? 'freelance' : 'family'}`}>
                        {compte.type_compte === 'courant' ? 'Courant' : 'Épargne'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', fontWeight: '700' }}>{new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2 }).format(compte.solde)} MAD</td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <button onClick={() => openTransaction(compte)} title="Gérer fonds" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '0.4rem', borderRadius: '8px', cursor: 'pointer', color: '#6366f1' }}>
                          <ArrowLeftRight size={18} />
                        </button>
                        <button onClick={() => openEdit(compte)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-blue)' }}><Edit2 size={18} /></button>
                        <button onClick={() => deleteCompte(compte.id)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-red)' }}><Trash2 size={18} /></button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal CRUD Account */}
      {showModal && (
        <div className="modal-overlay">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card" style={{ width: '100%', maxWidth: '500px' }}>
            <h2 style={{ marginTop: 0, marginBottom: '2rem' }}>{editingCompte ? 'Modifier le Compte' : 'Nouveau Compte Bancaire'}</h2>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>Nom du Titulaire</label>
                <input type="text" className="input-field" value={formData.titulaire} onChange={e => setFormData({ ...formData, titulaire: e.target.value })} required />
              </div>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>Numéro de Compte (Auto-généré)</label>
                <input type="text" className="input-field" value={formData.numero_compte} readOnly style={{ background: '#f1f5f9', cursor: 'not-allowed', color: 'var(--text-muted)' }} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.25rem' }}>
                <div>
                  <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>Solde Initial (MAD)</label>
                  <input type="number" step="0.01" className="input-field" value={formData.solde} onChange={e => setFormData({ ...formData, solde: e.target.value })} required />
                </div>
                <div>
                  <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>Type de Compte</label>
                  <select className="input-field" value={formData.type_compte} onChange={e => setFormData({ ...formData, type_compte: e.target.value })} required>
                    <option value="courant">Courant</option>
                    <option value="épargne">Épargne</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: '2.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>Date de Création</label>
                <input type="date" className="input-field" value={formData.date_creation} onChange={e => setFormData({ ...formData, date_creation: e.target.value })} required />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn-blue" style={{ flex: 1, padding: '1rem' }}>Enregistrer</button>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, background: '#f1f5f9', border: 'none', borderRadius: '12px', cursor: 'pointer' }}>Annuler</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Modal Transaction (Dépôt, Retrait, Virement) */}
      {showTransModal && (
        <div className="modal-overlay">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card" style={{ width: '100%', maxWidth: '500px' }}>
            <h2 style={{ marginTop: 0, marginBottom: '0.5rem' }}>Gérer les Fonds</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              Compte : <strong>{selectedCompte?.numero_compte}</strong> ({selectedCompte?.titulaire}) — Solde : <strong>{new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2 }).format(selectedCompte?.solde)} MAD</strong>
            </p>

            {/* Type Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: '#f1f5f9', padding: '0.25rem', borderRadius: '12px' }}>
              {['depot', 'retrait', 'virement'].map(t => (
                <button key={t} onClick={() => { setTransData({...transData, type: t, to_numero: ''}); setLookupResult(null); setLookupError(''); setTransMsg(null); }}
                  style={{ flex: 1, padding: '0.6rem', border: 'none', borderRadius: '10px', fontSize: '0.875rem', fontWeight: '600', cursor: 'pointer',
                    background: transData.type === t ? 'white' : 'transparent',
                    color: transData.type === t ? 'black' : 'var(--text-muted)',
                    boxShadow: transData.type === t ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            {/* Feedback message */}
            <AnimatePresence>
              {transMsg && (
                <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{ padding: '0.75rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    background: transMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                    color: transMsg.type === 'success' ? '#065f46' : '#dc2626',
                    border: `1px solid ${transMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}` }}>
                  {transMsg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />} {transMsg.text}
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleTransaction}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>Montant (MAD)</label>
                <input type="number" step="0.01" min="0.01" className="input-field" value={transData.montant}
                  onChange={e => setTransData({ ...transData, montant: e.target.value })} required />
              </div>

              {/* VIREMENT — Account number lookup */}
              {transData.type === 'virement' && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>N° de Compte Destinataire</label>
                  <div style={{ position: 'relative' }}>
                    <input type="text" className="input-field" placeholder="Ex: 1000000036"
                      value={transData.to_numero}
                      onChange={e => { setTransData({...transData, to_numero: e.target.value}); lookupAccount(e.target.value); }}
                      required
                    />
                    {lookupLoading && <span style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Recherche...</span>}
                  </div>
                  {/* Lookup feedback */}
                  {lookupResult && !lookupError && (
                    <div style={{ marginTop: '0.5rem', padding: '0.6rem 1rem', background: '#ecfdf5', borderRadius: '10px', border: '1px solid #a7f3d0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#065f46' }}>
                      <CheckCircle size={16} /> <strong>{lookupResult.titulaire}</strong> — {lookupResult.numero_compte} ({lookupResult.type_compte})
                    </div>
                  )}
                  {lookupError && (
                    <div style={{ marginTop: '0.5rem', padding: '0.6rem 1rem', background: '#fef2f2', borderRadius: '10px', border: '1px solid #fecaca', fontSize: '0.85rem', color: '#dc2626' }}>
                      {lookupError}
                    </div>
                  )}
                </div>
              )}

              <div style={{ marginBottom: '2.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '600' }}>Description (Optionnel)</label>
                <input type="text" className="input-field" value={transData.description}
                  onChange={e => setTransData({ ...transData, description: e.target.value })} placeholder="Ex: Paiement facture" />
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn-blue" style={{ flex: 1, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  {transData.type === 'depot' && <TrendingUp size={18} />}
                  {transData.type === 'retrait' && <TrendingDown size={18} />}
                  {transData.type === 'virement' && <Send size={18} />}
                  Confirmer
                </button>
                <button type="button" onClick={() => setShowTransModal(false)} style={{ flex: 1, background: '#f1f5f9', border: 'none', color: 'black', borderRadius: '12px', cursor: 'pointer' }}>Annuler</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default CompteBanker;
