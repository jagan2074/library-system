import { useState } from 'react';
import axios from 'axios';
import './App.css';

// ----------------------------------------------------
// 🖼️ PASTE YOUR IMAGE URL HERE
// ----------------------------------------------------
const LOGIN_IMAGE_URL = "https://images.unsplash.com/photo-1507842217343-583bb7270b66?q=80&w=2690&auto=format&fit=crop"; 

const API_URL = "http://localhost:8080/api";

function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [books, setBooks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({ total: 0, borrowed: 0, available: 0, transactions: 0 });
  
  // Login/Register State
  const [isRegistering, setIsRegistering] = useState(false);
  const [creds, setCreds] = useState({ username: '', password: '', role: 'USER' });
  const [newBook, setNewBook] = useState({ title: '', author: '', category: 'Tech' });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // --- API ---
  const refreshData = async () => {
    try {
      const b = await axios.get(`${API_URL}/books`);
      const s = await axios.get(`${API_URL}/stats`);
      const t = await axios.get(`${API_URL}/transactions`);
      setBooks(b.data); setStats(s.data); setTransactions(t.data);
    } catch {}
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg('');
    
    // REGISTER LOGIC
    if (isRegistering) {
      try {
        await axios.post(`${API_URL}/auth/register`, creds);
        setSuccessMsg("Registration successful! Please login.");
        setIsRegistering(false); // Switch back to login
      } catch (err) {
        setError(err.response?.data || "Registration failed");
      }
      return;
    }

    // LOGIN LOGIC
    try {
      const res = await axios.post(`${API_URL}/auth/login`, creds);
      setUser(res.data);
      refreshData();
    } catch { setError('Invalid Credentials'); }
  };

  const handleAdd = async () => {
    if (!newBook.title) return;
    await axios.post(`${API_URL}/books`, newBook);
    setNewBook({ ...newBook, title: '', author: '' });
    refreshData();
  };

  const handleToggle = async (id) => { await axios.put(`${API_URL}/books/${id}/toggle`); refreshData(); };
  const handleDelete = async (id) => { if(window.confirm("Delete?")) { await axios.delete(`${API_URL}/books/${id}`); refreshData(); }};

  // --- 1. SPLIT LOGIN/REGISTER SCREEN ---
  if (!user) {
    return (
      <div className="login-container">
        
        {/* LEFT SIDE: FORM */}
        <div className="login-left">
          <div>
             <h1 className="fw-bold">{isRegistering ? "Create Account" : "Welcome Back"}</h1>
             <p>{isRegistering ? "Join the library management system." : "Please enter your details to sign in."}</p>
             
             <form onSubmit={handleAuth}>
               <div className="mb-3">
                 <label className="label-text">Username</label>
                 <input 
                   className="custom-input" 
                   placeholder="Enter username" 
                   value={creds.username}   /* This fixes the memory link */
                   onChange={e => setCreds({...creds, username: e.target.value})} 
                 />
               </div>
               <div className="mb-4">
                 <label className="label-text">Password</label>
                 <input 
                   type="password" 
                   className="custom-input" 
                   placeholder="••••••••" 
                   value={creds.password}   /* This fixes the memory link */
                   onChange={e => setCreds({...creds, password: e.target.value})} 
                 />
               </div>

               {/* Role Selection only visible during Register */}
               {isRegistering && (
                 <div className="mb-4">
                   <label className="label-text">Select Role</label>
                   <select 
                     className="custom-input" 
                     value={creds.role} 
                     onChange={e => setCreds({...creds, role: e.target.value})}
                   >
                     <option value="USER">Student (User)</option>
                     <option value="ADMIN">Administrator</option>
                   </select>
                 </div>
               )}
               
               {error && <div className="alert alert-danger py-2 small">{error}</div>}
               {successMsg && <div className="alert alert-success py-2 small">{successMsg}</div>}
               
               <button className="btn-login">{isRegistering ? "Register Now" : "Sign In"}</button>
             </form>
             
             <div className="mt-4">
               {isRegistering ? (
                 <span className="text-muted small">Already have an account? <b style={{cursor:'pointer', color:'#4e73df'}} onClick={() => setIsRegistering(false)}>Login here</b></span>
               ) : (
                 <span className="text-muted small">Don't have an account? <b style={{cursor:'pointer', color:'#4e73df'}} onClick={() => setIsRegistering(true)}>Create Account</b></span>
               )}
             </div>
          </div>
        </div>

        {/* RIGHT SIDE: IMAGE */}
        <div className="login-right" style={{ backgroundImage: `url(${LOGIN_IMAGE_URL})` }}></div>
      </div>
    );
  }

  // --- 2. MAIN DASHBOARD ---
  return (
    <div className="dashboard-wrapper">
      <div className="sidebar">
        <div className="sidebar-header">🏛️ LMS PRO</div>
        <div className={`nav-item ${activeTab==='dashboard'?'active':''}`} onClick={()=>setActiveTab('dashboard')}>📊 Overview</div>
        <div className={`nav-item ${activeTab==='inventory'?'active':''}`} onClick={()=>setActiveTab('inventory')}>📚 Inventory</div>
        <div className={`nav-item ${activeTab==='logs'?'active':''}`} onClick={()=>setActiveTab('logs')}>📜 Audit Logs</div>
        <div className="nav-item mt-5 text-danger" onClick={()=>setUser(null)}>🔴 Logout</div>
      </div>

      <div className="main-content">
        <div className="d-flex justify-content-between align-items-center mb-5">
          <h2 className="fw-bold">{activeTab.toUpperCase()}</h2>
          <div className="text-muted">User: <span className="fw-bold text-primary">{user.username} ({user.role})</span></div>
        </div>

        {/* DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (
          <div className="row g-4 w-100"> {/* Added w-100 to force full width */}
            <div className="col-12 col-md-6 col-lg-3">
              <div className="stat-card" style={{borderLeftColor: '#4e73df'}}>
                <small>TOTAL ASSETS</small>
                <h2>{stats.total}</h2>
              </div>
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <div className="stat-card" style={{borderLeftColor: '#1cc88a'}}>
                <small>AVAILABLE</small>
                <h2 className="text-success">{stats.available}</h2>
              </div>
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <div className="stat-card" style={{borderLeftColor: '#f6c23e'}}>
                <small>ISSUED</small>
                <h2 className="text-warning">{stats.borrowed}</h2>
              </div>
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <div className="stat-card" style={{borderLeftColor: '#e74a3b'}}>
                <small>TRANSACTIONS</small>
                <h2 className="text-info">{stats.transactions}</h2>
              </div>
            </div>

            <div className="col-12 mt-5">
              <div className="card border-0 shadow-sm rounded-4 w-100">
                <div className="card-header bg-white py-3 border-0">
                  <h5 className="mb-0 fw-bold text-secondary">📡 Live System Activity</h5>
                </div>
                <div className="card-body p-0">
                  <table className="table table-hover mb-0 w-100">
                    <thead className="table-light"><tr><th>ID</th><th>Action</th><th>Time</th><th>Status</th></tr></thead>
                    <tbody>
                      {transactions.map(t => (
                        <tr key={t.id}>
                          <td><span className="badge bg-light text-dark border">LOG-{t.id}</span></td>
                          <td>{t.action}</td>
                          <td>{t.timestamp.split('T')[1].substring(0,5)}</td>
                          <td><span className="badge bg-success bg-opacity-10 text-success">Success</span></td>
                        </tr>
                      ))}
                      {transactions.length === 0 && <tr><td colSpan="4" className="text-center py-4 text-muted">No recent activity detected.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

{/* TAB: INVENTORY */}
        {activeTab === 'inventory' && (
          <div className="w-100"> {/* Container is full width */}
            
            {user.role === 'ADMIN' && (
              <div className="card border-0 shadow-sm p-4 mb-5 rounded-4 bg-white w-100">
                <h5 className="mb-3 fw-bold text-secondary">Add New Resource</h5>
                <div className="row g-3 w-100 m-0">
                  <div className="col-12 col-md-4 ps-0"><input className="custom-input py-2 mb-0" placeholder="Title" value={newBook.title} onChange={e => setNewBook({...newBook, title: e.target.value})} /></div>
                  <div className="col-12 col-md-3"><input className="custom-input py-2 mb-0" placeholder="Author" value={newBook.author} onChange={e => setNewBook({...newBook, author: e.target.value})} /></div>
                  <div className="col-12 col-md-3">
                    <select className="custom-input py-2 mb-0" value={newBook.category} onChange={e => setNewBook({...newBook, category: e.target.value})}>
                      <option>Tech</option><option>Fiction</option><option>Science</option>
                    </select>
                  </div>
                  <div className="col-12 col-md-2 pe-0"><button className="btn-login py-2 mt-0" onClick={handleAdd}>Add</button></div>
                </div>
              </div>
            )}

            <div className="row g-4 w-100 m-0"> {/* Row is full width */}
              {books.map(b => (
                <div className="col-12 col-md-6 col-lg-4" key={b.id}>
                  <div className="book-card h-100">
                    <div className="book-cover">{b.title.charAt(0)}</div>
                    <div className="p-4 d-flex flex-column flex-grow-1">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                         <span className="badge bg-light text-dark border">{b.category}</span>
                         <span className={`badge ${b.status==='AVAILABLE'?'bg-success':'bg-warning text-dark'} bg-opacity-25 text-dark`}>● {b.status}</span>
                      </div>
                      <h5 className="fw-bold">{b.title}</h5>
                      <p className="small text-muted mb-4">by {b.author}</p>
                      
                      <div className="mt-auto">
                        <button className={`btn w-100 btn-sm fw-bold ${b.status==='AVAILABLE'?'btn-outline-primary':'btn-outline-warning'}`} onClick={() => handleToggle(b.id)}>
                          {b.status==='AVAILABLE' ? 'Issue Book' : 'Return Book'}
                        </button>
                        {user.role === 'ADMIN' && <button className="btn btn-link text-danger w-100 small mt-2 text-decoration-none" onClick={() => handleDelete(b.id)}>Delete</button>}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* TAB: LOGS */}
        {activeTab === 'logs' && (
          <div className="card border-0 shadow-sm rounded-4 w-100"> {/* Full Width Card */}
            <div className="card-header bg-white py-3 border-0 fw-bold d-flex justify-content-between align-items-center">
              <span>Full Audit History</span>
              <span className="badge bg-primary rounded-pill">{transactions.length} Records</span>
            </div>
            <div className="card-body p-0">
              <table className="table table-hover mb-0 w-100"> {/* Full Width Table */}
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">Transaction ID</th>
                    <th>Action Performed</th>
                    <th>Timestamp</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(t => (
                    <tr key={t.id}>
                      <td className="ps-4"><span className="text-muted">#{t.id + 5000}</span></td>
                      <td className="fw-bold text-dark">{t.action}</td>
                      <td className="text-muted">{t.timestamp.replace('T', ' ').substring(0, 19)}</td>
                      <td><span className="badge bg-success bg-opacity-10 text-success px-3">Confirmed</span></td>
                    </tr>
                  ))}
                  {transactions.length === 0 && <tr><td colSpan="4" className="text-center py-5 text-muted">No audit logs available.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;