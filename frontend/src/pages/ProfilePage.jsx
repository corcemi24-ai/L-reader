import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, ArrowLeft, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProfilePage = ({ user, onLogout }) => {
  const [myBooks, setMyBooks] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchMyBooks();
    fetchMyOrders();
    fetchFavorites();
  }, []);

  const fetchMyBooks = async () => {
    try {
      const { data } = await axios.get(`${API}/books?user_id=${user.id}`);
      setMyBooks(data);
    } catch (error) {
      console.error('Error fetching my books:', error);
    }
  };

  const fetchMyOrders = async () => {
    try {
      const { data } = await axios.get(`${API}/orders`, {
        headers: { 'user-id': user.id }
      });
      setMyOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const fetchFavorites = async () => {
    try {
      const { data } = await axios.get(`${API}/favorites`, {
        headers: { 'user-id': user.id }
      });
      setFavorites(data);
    } catch (error) {
      console.error('Error fetching favorites:', error);
    }
  };

  const handleDeleteBook = async (bookId) => {
    if (!window.confirm('Are you sure you want to delete this book?')) return;

    try {
      await axios.delete(`${API}/books/${bookId}`, {
        headers: { 'user-id': user.id }
      });
      toast.success('Book deleted');
      fetchMyBooks();
    } catch (error) {
      toast.error('Failed to delete book');
    }
  };

  const handleRemoveFavorite = async (bookId) => {
    try {
      await axios.delete(`${API}/favorites/${bookId}`, {
        headers: { 'user-id': user.id }
      });
      toast.success('Removed from favorites');
      fetchFavorites();
    } catch (error) {
      toast.error('Failed to remove favorite');
    }
  };

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-amber-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              data-testid="back-to-home-btn"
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

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="bg-white rounded-3xl shadow-lg p-8 mb-8">
          <h1 className="text-4xl font-bold mb-2 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            {user.name}
          </h1>
          <p className="text-gray-600">{user.email}</p>
        </div>

        {/* My Books */}
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-6 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            My Books ({myBooks.length})
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {myBooks.map((book) => (
              <div key={book.id} data-testid={`my-book-${book.id}`} className="bg-white rounded-2xl shadow-lg overflow-hidden border border-amber-100">
                <div 
                  className="h-48 bg-gradient-to-br from-amber-50 to-amber-100 relative cursor-pointer"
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
                      <BookOpen className="w-16 h-16 text-amber-300" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold mb-1 text-amber-900">{book.title}</h3>
                  <p className="text-sm text-gray-600 mb-2">{book.author}</p>
                  <p className="text-lg font-bold text-amber-800 mb-3">${book.price}</p>
                  <Button
                    data-testid={`delete-book-btn-${book.id}`}
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeleteBook(book.id)}
                    className="w-full"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {myBooks.length === 0 && (
            <p className="text-center text-gray-500 py-12">No books listed yet</p>
          )}
        </section>

        {/* My Orders */}
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-6 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            My Orders ({myOrders.length})
          </h2>
          <div className="space-y-4">
            {myOrders.map((order) => (
              <div key={order.id} data-testid={`order-${order.id}`} className="bg-white rounded-2xl shadow-lg p-6 border border-amber-100">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-semibold text-amber-900 mb-2">{order.book_title}</h3>
                    <p className="text-gray-600">Payment Type: <span className="font-medium">{order.payment_type}</span></p>
                    <p className="text-gray-600">Status: <span className={`font-medium ${order.payment_status === 'completed' ? 'text-green-600' : 'text-yellow-600'}`}>{order.payment_status}</span></p>
                  </div>
                  <p className="text-2xl font-bold text-amber-800">${order.amount}</p>
                </div>
              </div>
            ))}
          </div>
          {myOrders.length === 0 && (
            <p className="text-center text-gray-500 py-12">No orders yet</p>
          )}
        </section>

        {/* Favorites */}
        <section>
          <h2 className="text-3xl font-bold mb-6 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            My Favorites ({favorites.length})
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {favorites.map((book) => (
              <div key={book.id} data-testid={`favorite-book-${book.id}`} className="bg-white rounded-2xl shadow-lg overflow-hidden border border-amber-100">
                <div 
                  className="h-48 bg-gradient-to-br from-amber-50 to-amber-100 relative cursor-pointer"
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
                      <BookOpen className="w-16 h-16 text-amber-300" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold mb-1 text-amber-900">{book.title}</h3>
                  <p className="text-sm text-gray-600 mb-2">{book.author}</p>
                  <p className="text-lg font-bold text-amber-800 mb-3">${book.price}</p>
                  <Button
                    data-testid={`remove-favorite-btn-${book.id}`}
                    size="sm"
                    variant="outline"
                    onClick={() => handleRemoveFavorite(book.id)}
                    className="w-full border-red-500 text-red-500 hover:bg-red-50"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {favorites.length === 0 && (
            <p className="text-center text-gray-500 py-12">No favorites yet</p>
          )}
        </section>
      </div>
    </div>
  );
};

export default ProfilePage;
