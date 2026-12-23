import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import { PredictionProvider } from './contexts/PredictionContext'
import Upload from './pages/Upload'
import Alerts from './pages/Alerts'
import AlertDetail from './pages/AlertDetail'
import Compare from './pages/Compare'
import Dashboard from './pages/Dashboard'
import About from './pages/About'
import './styles/index.css'

function Nav() {
  const location = useLocation();
  
  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <nav>
      <Link to="/" className={isActive('/')}>Dashboard</Link>
      <Link to="/upload" className={isActive('/upload')}>Upload</Link>
      <Link to="/alerts" className={isActive('/alerts')}>Alerts</Link>
      <Link to="/compare" className={isActive('/compare')}>Compare</Link>
      <Link to="/about" className={isActive('/about')}>About</Link>
    </nav>
  );
}

function App() {
  return (
    <PredictionProvider>
      <Router>
        <Nav />
        <div className="container">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/alerts/:id" element={<AlertDetail />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </div>
      </Router>
    </PredictionProvider>
  );
}

export default App;
