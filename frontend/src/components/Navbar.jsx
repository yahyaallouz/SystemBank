import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, LogOut, Receipt, Users, ShieldCheck } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <nav className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '3rem' }}>
          <Link to="/" style={{ textDecoration: 'none', color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ background: '#2563eb', padding: '0.25rem', borderRadius: '4px' }}>
              <LayoutDashboard size={20} />
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: '800', letterSpacing: '-0.5px' }}>Digipay</span>
          </Link>

          <div className="nav-links">
            <Link to="/" className={isActive('/') ? 'active' : ''}>
               {user?.is_admin ? 'Admin Dashboard' : 'Dashboard'}
            </Link>
            <Link to="/accounts" className={isActive('/accounts') ? 'active' : ''}>
               {user?.is_admin ? 'Manage All Accounts' : 'My Accounts'}
            </Link>
            <Link to="/transactions" className={isActive('/transactions') ? 'active' : ''}>Transactions</Link>
            {user?.is_admin && (
              <Link to="/users" className={isActive('/users') ? 'active' : ''} style={{ color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldCheck size={16} /> Users
              </Link>
            )}
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.875rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end' }}>
                  {user.is_admin && <span style={{ background: '#fbbf24', color: '#78350f', fontSize: '0.65rem', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>ADMIN</span>}
                  {user.name}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{user.email}</div>
              </div>
              <div style={{ position: 'relative' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '2px solid #1e293b' }}>
                  <img src={`https://ui-avatars.com/api/?name=${user.name}&background=random`} alt="avatar" />
                </div>
              </div>
              <button onClick={handleLogout} title="Déconnexion" style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" style={{ color: 'white', textDecoration: 'none', fontSize: '0.875rem' }}>Login</Link>
              <Link to="/register" className="btn-blue" style={{ textDecoration: 'none' }}>Get Started</Link>
            </>
          )}
        </div>
      </nav>
    </>
  );
};

export default Navbar;
