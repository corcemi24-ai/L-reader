import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@/App.css';
import LandingPage from '@/pages/LandingPage';
import AuthPage from '@/pages/AuthPage';
import HomePage from '@/pages/HomePage';
import BookDetailPage from '@/pages/BookDetailPage';
import ProfilePage from '@/pages/ProfilePage';
import ChatPage from '@/pages/ChatPage';
import CartPage from '@/pages/CartPage';
import OrderSuccessPage from '@/pages/OrderSuccessPage';
import { Toaster } from '@/components/ui/sonner';

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('lithub_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('lithub_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('lithub_user');
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/home" /> : <LandingPage />} />
          <Route path="/auth" element={user ? <Navigate to="/home" /> : <AuthPage onLogin={handleLogin} />} />
          <Route path="/home" element={user ? <HomePage user={user} onLogout={handleLogout} /> : <Navigate to="/auth" />} />
          <Route path="/book/:bookId" element={user ? <BookDetailPage user={user} onLogout={handleLogout} /> : <Navigate to="/auth" />} />
          <Route path="/profile" element={user ? <ProfilePage user={user} onLogout={handleLogout} /> : <Navigate to="/auth" />} />
          <Route path="/chat" element={user ? <ChatPage user={user} onLogout={handleLogout} /> : <Navigate to="/auth" />} />
          <Route path="/cart" element={user ? <CartPage user={user} onLogout={handleLogout} /> : <Navigate to="/auth" />} />
          <Route path="/order-success" element={user ? <OrderSuccessPage user={user} onLogout={handleLogout} /> : <Navigate to="/auth" />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
