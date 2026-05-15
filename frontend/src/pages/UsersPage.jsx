import { useState, useEffect } from 'react';
import API from '../api/axios';
import { Trash2, ShieldCheck, ShieldOff, Users, CreditCard, UserCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await API.get('/users');
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id, name) => {
    if (!window.confirm(`Supprimer l'utilisateur "${name}" et tous ses comptes ?`)) return;
    try {
      await API.delete(`/users/${id}`);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || "Erreur lors de la suppression.");
    }
  };

  const toggleAdmin = async (id) => {
    try {
      await API.patch(`/users/${id}/toggle-admin`);
      fetchUsers();
    } catch (err) {
      alert("Erreur lors du changement de rôle.");
    }
  };

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Users size={32} /> Gestion des Utilisateurs
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Tous les utilisateurs inscrits sur la plateforme.
          </p>
        </div>
        <div style={{ background: '#fef3c7', color: '#92400e', padding: '0.5rem 1rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', fontSize: '0.875rem' }}>
          <ShieldCheck size={18} /> Interface Administrateur
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', fontWeight: '800' }}>{users.length}</div>
          <div style={{ color: 'var(--text-muted)' }}>Utilisateurs Totaux</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', fontWeight: '800' }}>{users.filter(u => u.is_admin).length}</div>
          <div style={{ color: 'var(--text-muted)' }}>Administrateurs</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', fontWeight: '800' }}>{users.reduce((acc, u) => acc + (u.comptes_count || 0), 0)}</div>
          <div style={{ color: 'var(--text-muted)' }}>Comptes Bancaires</div>
        </div>
      </div>

      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid #f1f5f9' }}>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Utilisateur</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Rôle</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Comptes</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Inscrit le</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Chargement...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Aucun utilisateur trouvé.</td></tr>
              ) : (
                users.map(u => (
                  <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                          <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=random`} style={{ width: '100%', height: '100%' }} alt={u.name} />
                        </div>
                        <div>
                          <div style={{ fontWeight: '700' }}>{u.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {u.is_admin ? (
                        <span style={{ background: '#fef3c7', color: '#92400e', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <ShieldCheck size={12} /> Admin
                        </span>
                      ) : (
                        <span style={{ background: '#f1f5f9', color: '#64748b', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '700' }}>
                          Utilisateur
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
                        <CreditCard size={16} /> {u.comptes_count || 0} compte(s)
                      </div>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                      {new Date(u.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => toggleAdmin(u.id)}
                          title={u.is_admin ? "Révoquer admin" : "Promouvoir admin"}
                          style={{ background: u.is_admin ? '#fef3c7' : '#f0fdf4', border: 'none', padding: '0.4rem', borderRadius: '8px', cursor: 'pointer', color: u.is_admin ? '#92400e' : '#16a34a' }}>
                          {u.is_admin ? <ShieldOff size={18} /> : <ShieldCheck size={18} />}
                        </button>
                        <button
                          onClick={() => deleteUser(u.id, u.name)}
                          style={{ background: '#fef2f2', border: 'none', padding: '0.4rem', borderRadius: '8px', cursor: 'pointer', color: 'var(--accent-red)' }}>
                          <Trash2 size={18} />
                        </button>
                      </div>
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

export default UsersPage;
