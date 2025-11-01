import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, ArrowLeft, Trash2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CartPage = ({ user, onLogout }) => {
  const [cart, setCart] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
    const interval = setInterval(fetchCart, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchCart = async () => {
    try {
      const { data } = await axios.get(`${API}/cart`, {
        headers: { 'user-id': user.id }
      });
      setCart(data);
    } catch (error) {
      console.error('Error fetching cart:', error);
    }
  };

  const handleRemoveFromCart = async (bookId) => {
    try {
      await axios.delete(`${API}/cart/${bookId}`, {
        headers: { 'user-id': user.id }
      });
      toast.success('Removed from cart');
      fetchCart();
    } catch (error) {
      toast.error('Failed to remove from cart');
    }
  };

  const getTimeRemaining = (expiresAt) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires - now;
    
    if (diff <= 0) return 'Expired';
    
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const totalAmount = cart.reduce((sum, book) => sum + book.price, 0);

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-amber-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              data-testid="back-to-home-cart-btn"
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/home')}
              className="hover:bg-amber-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-amber-700" />
              <span className="text-3xl font-bold text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>LitHub</span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-12">
        <h1 className="text-5xl font-bold mb-12 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
          Shopping Cart
        </h1>

        {cart.length > 0 ? (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {cart.map((book) => (
                <div 
                  key={book.id} 
                  data-testid={`cart-item-${book.id}`}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden border border-amber-100"
                >
                  <div className="flex gap-6 p-6">
                    <div 
                      className="w-32 h-48 bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer"
                      onClick={() => navigate(`/book/${book.id}`)}
                    >
                      {book.cover_image ? (
                        <img 
                          src={`data:image/png;base64,${book.cover_image}`} 
                          alt={book.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <BookOpen className="w-12 h-12 text-amber-300" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <h3 
                        className="text-2xl font-semibold mb-2 text-amber-900 cursor-pointer hover:text-amber-700"
                        style={{ fontFamily: 'Playfair Display, serif' }}
                        onClick={() => navigate(`/book/${book.id}`)}
                      >
                        {book.title}
                      </h3>
                      <p className="text-gray-600 mb-2">by {book.author}</p>
                      <p className="text-2xl font-bold text-amber-800 mb-4">${book.price}</p>
                      
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                        <Clock className="w-4 h-4" />
                        <span>Reserved for: {getTimeRemaining(book.expires_at)}</span>
                      </div>

                      <Button
                        data-testid={`remove-from-cart-btn-${book.id}`}
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRemoveFromCart(book.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl shadow-lg p-8 border border-amber-100 sticky top-24">
                <h2 className="text-2xl font-bold mb-6 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
                  Order Summary
                </h2>
                
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-lg">
                    <span className="text-gray-600">Items:</span>
                    <span className="font-semibold">{cart.length}</span>
                  </div>
                  <div className="border-t border-amber-200 pt-4 flex justify-between text-2xl font-bold">
                    <span>Total:</span>
                    <span className="text-amber-800">${totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <div className="text-sm text-gray-600 mb-6">
                  <p className="mb-2">Go to each book's page to complete your order with:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Card Payment (Stripe)</li>
                    <li>Cash (Select pickup location)</li>
                  </ul>
                </div>

                <Button
                  data-testid="continue-shopping-btn"
                  onClick={() => navigate('/home')}
                  variant="outline"
                  className="w-full border-amber-600 text-amber-600 hover:bg-amber-50"
                >
                  Continue Shopping
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-20">
            <BookOpen className="w-32 h-32 text-gray-300 mx-auto mb-8" />
            <h2 className="text-3xl font-bold mb-4 text-gray-700" style={{ fontFamily: 'Playfair Display, serif' }}>
              Your cart is empty
            </h2>
            <p className="text-gray-500 mb-8">Discover amazing books and add them to your cart</p>
            <Button
              data-testid="browse-books-btn"
              onClick={() => navigate('/home')}
              className="bg-amber-800 hover:bg-amber-900 px-8 py-6 text-lg rounded-xl"
            >
              Browse Books
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
