import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, Heart, ShoppingCart, MessageCircle, User, LogOut, Plus, Search, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = ({ user, onLogout }) => {
  const [books, setBooks] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [cart, setCart] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddBook, setShowAddBook] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    description: '',
    price: '',
    purchase_type: 'digital',
    generate_cover: false
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBooks();
    fetchFavorites();
    fetchCart();
    fetchNotifications();
  }, []);

  const fetchBooks = async () => {
    try {
      const { data } = await axios.get(`${API}/books`);
      setBooks(data);
    } catch (error) {
      console.error('Error fetching books:', error);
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

  const fetchNotifications = async () => {
    try {
      const { data } = await axios.get(`${API}/notifications`, {
        headers: { 'user-id': user.id }
      });
      setNotifications(data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API}/books`, newBook, {
        headers: { 'user-id': user.id }
      });
      
      toast.success('Book added successfully!');
      setShowAddBook(false);
      setNewBook({ title: '', author: '', description: '', price: '', purchase_type: 'digital', generate_cover: false });
      fetchBooks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add book');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (bookId) => {
    try {
      await axios.post(`${API}/cart/${bookId}`, {}, {
        headers: { 'user-id': user.id }
      });
      toast.success('Added to cart!');
      fetchCart();
      fetchBooks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add to cart');
    }
  };

  const handleAddToFavorites = async (bookId) => {
    try {
      await axios.post(`${API}/favorites/${bookId}`, {}, {
        headers: { 'user-id': user.id }
      });
      toast.success('Added to favorites!');
      fetchFavorites();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add to favorites');
    }
  };

  const isInFavorites = (bookId) => favorites.some(fav => fav.id === bookId);
  const isInCart = (bookId) => cart.some(item => item.id === bookId);
  const isInSomeoneCart = (book) => book.in_cart_by && book.in_cart_by.length > 0;

  const filteredBooks = books.filter(book => 
    book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    book.author.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const unreadNotifications = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-amber-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/home')}>
            <BookOpen className="w-8 h-8 text-amber-700" />
            <span className="text-3xl font-bold text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>LitHub</span>
          </div>

          <div className="flex items-center gap-4">
            <Button 
              data-testid="chat-btn"
              variant="ghost" 
              size="icon" 
              className="relative hover:bg-amber-100"
              onClick={() => navigate('/chat')}
            >
              <MessageCircle className="w-5 h-5" />
            </Button>
            
            <Button 
              data-testid="cart-btn"
              variant="ghost" 
              size="icon" 
              className="relative hover:bg-amber-100"
              onClick={() => navigate('/cart')}
            >
              <ShoppingCart className="w-5 h-5" />
              {cart.length > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-amber-600 w-5 h-5 p-0 flex items-center justify-center">
                  {cart.length}
                </Badge>
              )}
            </Button>

            <Button 
              data-testid="notifications-btn"
              variant="ghost" 
              size="icon" 
              className="relative hover:bg-amber-100"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-red-600 w-5 h-5 p-0 flex items-center justify-center">
                  {unreadNotifications}
                </Badge>
              )}
            </Button>
            
            <Button 
              data-testid="profile-btn"
              variant="ghost" 
              size="icon" 
              className="hover:bg-amber-100"
              onClick={() => navigate('/profile')}
            >
              <User className="w-5 h-5" />
            </Button>
            
            <Button 
              data-testid="logout-btn"
              variant="ghost" 
              size="icon" 
              className="hover:bg-amber-100"
              onClick={onLogout}
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Search & Add Book */}
        <div className="flex flex-col md:flex-row gap-4 mb-12">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              data-testid="search-input"
              type="text"
              placeholder="Search books by title or author..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 py-6 rounded-xl border-amber-300 focus:border-amber-600"
            />
          </div>
          
          <Dialog open={showAddBook} onOpenChange={setShowAddBook}>
            <DialogTrigger asChild>
              <Button 
                data-testid="add-book-btn"
                className="bg-amber-800 hover:bg-amber-900 px-8 py-6 rounded-xl"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Book
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
                  Add New Book
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddBook} className="space-y-4 mt-4">
                <div>
                  <Label>Title</Label>
                  <Input
                    data-testid="book-title-input"
                    value={newBook.title}
                    onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Author</Label>
                  <Input
                    data-testid="book-author-input"
                    value={newBook.author}
                    onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    data-testid="book-description-input"
                    value={newBook.description}
                    onChange={(e) => setNewBook({ ...newBook, description: e.target.value })}
                    rows={4}
                    required
                  />
                </div>
                <div>
                  <Label>Price ($)</Label>
                  <Input
                    data-testid="book-price-input"
                    type="number"
                    step="0.01"
                    value={newBook.price}
                    onChange={(e) => setNewBook({ ...newBook, price: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Purchase Type</Label>
                  <Select value={newBook.purchase_type} onValueChange={(value) => setNewBook({ ...newBook, purchase_type: value })}>
                    <SelectTrigger data-testid="purchase-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="digital">Digital (Card Payment)</SelectItem>
                      <SelectItem value="physical">Physical (Cash/Card)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    data-testid="generate-cover-checkbox"
                    type="checkbox"
                    id="generate_cover"
                    checked={newBook.generate_cover}
                    onChange={(e) => setNewBook({ ...newBook, generate_cover: e.target.checked })}
                    className="w-4 h-4 text-amber-600"
                  />
                  <Label htmlFor="generate_cover" className="cursor-pointer">
                    Generate AI book cover
                  </Label>
                </div>
                <Button data-testid="submit-book-btn" type="submit" disabled={loading} className="w-full bg-amber-800 hover:bg-amber-900">
                  {loading ? 'Adding...' : 'Add Book'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Books Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredBooks.map((book) => (
            <div 
              key={book.id} 
              data-testid={`book-card-${book.id}`}
              className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-amber-100 hover:-translate-y-2"
            >
              <div 
                className="h-64 bg-gradient-to-br from-amber-50 to-amber-100 relative overflow-hidden cursor-pointer"
                onClick={() => navigate(`/book/${book.id}`)}
              >
                {book.cover_image ? (
                  <img 
                    src={`data:image/png;base64,${book.cover_image}`} 
                    alt={book.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <BookOpen className="w-20 h-20 text-amber-300" />
                  </div>
                )}
                {isInSomeoneCart(book) && (
                  <Badge className="absolute top-3 right-3 bg-red-600">Reserved</Badge>
                )}
              </div>
              
              <div className="p-5">
                <h3 
                  className="text-xl font-semibold mb-2 text-amber-900 cursor-pointer hover:text-amber-700"
                  style={{ fontFamily: 'Playfair Display, serif' }}
                  onClick={() => navigate(`/book/${book.id}`)}
                >
                  {book.title}
                </h3>
                <p className="text-gray-600 text-sm mb-1">by {book.author}</p>
                <p className="text-gray-500 text-sm mb-3 line-clamp-2">{book.description}</p>
                <p className="text-2xl font-bold text-amber-800 mb-4">${book.price}</p>
                
                <div className="flex gap-2">
                  <Button
                    data-testid={`add-to-cart-btn-${book.id}`}
                    size="sm"
                    onClick={() => handleAddToCart(book.id)}
                    disabled={isInCart(book.id) || isInSomeoneCart(book)}
                    className="flex-1 bg-amber-800 hover:bg-amber-900 disabled:opacity-50"
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    {isInCart(book.id) ? 'In Cart' : isInSomeoneCart(book) ? 'Reserved' : 'Add'}
                  </Button>
                  <Button
                    data-testid={`add-to-favorites-btn-${book.id}`}
                    size="sm"
                    variant="outline"
                    onClick={() => handleAddToFavorites(book.id)}
                    disabled={isInFavorites(book.id)}
                    className="border-amber-600 text-amber-600 hover:bg-amber-50"
                  >
                    <Heart className={`w-4 h-4 ${isInFavorites(book.id) ? 'fill-amber-600' : ''}`} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredBooks.length === 0 && (
          <div className="text-center py-20">
            <BookOpen className="w-24 h-24 text-gray-300 mx-auto mb-6" />
            <p className="text-xl text-gray-500">No books found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;
