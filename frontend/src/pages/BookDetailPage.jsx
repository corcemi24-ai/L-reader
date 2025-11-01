import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, Heart, ShoppingCart, MapPin, ArrowLeft, MessageCircle, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { toast } from 'sonner';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BookDetailPage = ({ user, onLogout }) => {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [cart, setCart] = useState([]);
  const [favoritedBy, setFavoritedBy] = useState([]);
  const [showMap, setShowMap] = useState(false);
  const [pickupLocation, setPickupLocation] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBook();
    fetchFavorites();
    fetchCart();
    fetchFavoritedBy();
  }, [bookId]);

  const fetchBook = async () => {
    try {
      const { data } = await axios.get(`${API}/books/${bookId}`);
      setBook(data);
    } catch (error) {
      toast.error('Book not found');
      navigate('/home');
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

  const fetchFavoritedBy = async () => {
    try {
      const { data } = await axios.get(`${API}/favorites/users/${bookId}`);
      setFavoritedBy(data);
    } catch (error) {
      console.error('Error fetching favorited by:', error);
    }
  };

  const handleAddToCart = async () => {
    try {
      await axios.post(`${API}/cart/${bookId}`, {}, {
        headers: { 'user-id': user.id }
      });
      toast.success('Added to cart!');
      fetchCart();
      fetchBook();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add to cart');
    }
  };

  const handleAddToFavorites = async () => {
    try {
      await axios.post(`${API}/favorites/${bookId}`, {}, {
        headers: { 'user-id': user.id }
      });
      toast.success('Added to favorites!');
      fetchFavorites();
      fetchFavoritedBy();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add to favorites');
    }
  };

  const handleOrderWithCash = async () => {
    if (!pickupLocation) {
      toast.error('Please select a pickup location');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/orders`, {
        book_id: bookId,
        payment_type: 'cash',
        pickup_location: pickupLocation
      }, {
        headers: { 'user-id': user.id }
      });
      toast.success('Order placed! Seller will contact you.');
      navigate('/profile');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Order failed');
    } finally {
      setLoading(false);
    }
  };

  const handleOrderWithCard = async () => {
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/orders`, {
        book_id: bookId,
        payment_type: 'card',
        origin_url: window.location.origin
      }, {
        headers: { 'user-id': user.id }
      });
      window.location.href = data.checkout_url;
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Order failed');
      setLoading(false);
    }
  };

  const isInFavorites = favorites.some(fav => fav.id === bookId);
  const isInCart = cart.some(item => item.id === bookId);
  const isInSomeoneCart = book && book.in_cart_by && book.in_cart_by.length > 0;

  if (!book) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-amber-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              data-testid="back-btn"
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

      {/* Book Detail */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Book Image */}
          <div className="">
            <div className="aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl bg-gradient-to-br from-amber-50 to-amber-100 relative">
              {book.cover_image ? (
                <img 
                  src={`data:image/png;base64,${book.cover_image}`} 
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <BookOpen className="w-32 h-32 text-amber-300" />
                </div>
              )}
              {isInSomeoneCart && (
                <Badge className="absolute top-4 right-4 bg-red-600 text-lg px-4 py-2">Reserved</Badge>
              )}
            </div>
          </div>

          {/* Book Info */}
          <div className="space-y-6">
            <div>
              <h1 className="text-5xl font-bold mb-4 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
                {book.title}
              </h1>
              <p className="text-2xl text-gray-600 mb-6">by {book.author}</p>
              <p className="text-gray-700 leading-relaxed text-lg">{book.description}</p>
            </div>

            <div className="flex items-center gap-4">
              <Badge variant="outline" className="px-4 py-2 text-base">
                {book.purchase_type === 'physical' ? 'Physical Copy' : 'Digital'}
              </Badge>
              <p className="text-gray-600">Seller: {book.seller_name}</p>
            </div>

            <div className="border-t border-b border-amber-200 py-6">
              <p className="text-5xl font-bold text-amber-800">${book.price}</p>
            </div>

            <div className="space-y-3">
              <Button
                data-testid="add-to-cart-detail-btn"
                onClick={handleAddToCart}
                disabled={isInCart || isInSomeoneCart}
                className="w-full py-6 text-lg bg-amber-800 hover:bg-amber-900 disabled:opacity-50 rounded-xl"
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                {isInCart ? 'Already in Cart' : isInSomeoneCart ? 'Reserved by Someone' : 'Add to Cart'}
              </Button>

              <Button
                data-testid="add-to-favorites-detail-btn"
                onClick={handleAddToFavorites}
                disabled={isInFavorites}
                variant="outline"
                className="w-full py-6 text-lg border-amber-600 text-amber-600 hover:bg-amber-50 rounded-xl"
              >
                <Heart className={`w-5 h-5 mr-2 ${isInFavorites ? 'fill-amber-600' : ''}`} />
                {isInFavorites ? 'In Favorites' : 'Add to Favorites'}
              </Button>

              {book.purchase_type === 'physical' && (
                <Button
                  data-testid="order-cash-btn"
                  onClick={() => setShowMap(true)}
                  variant="outline"
                  disabled={loading || isInSomeoneCart}
                  className="w-full py-6 text-lg border-green-600 text-green-600 hover:bg-green-50 rounded-xl"
                >
                  <MapPin className="w-5 h-5 mr-2" />
                  Order with Cash
                </Button>
              )}

              <Button
                data-testid="order-card-btn"
                onClick={handleOrderWithCard}
                disabled={loading || isInSomeoneCart}
                className="w-full py-6 text-lg bg-blue-600 hover:bg-blue-700 rounded-xl"
              >
                Order with Card
              </Button>
            </div>

            {/* Favorited By */}
            {favoritedBy.length > 0 && (
              <div className="bg-amber-50 rounded-2xl p-6">
                <h3 className="text-xl font-semibold mb-4 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
                  Also Liked By
                </h3>
                <div className="space-y-3">
                  {favoritedBy.map(user => (
                    <div key={user.id} className="flex items-center justify-between bg-white rounded-xl p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-200 flex items-center justify-center">
                          <UserIcon className="w-5 h-5 text-amber-700" />
                        </div>
                        <span className="font-medium">{user.name}</span>
                      </div>
                      <Button
                        data-testid={`message-user-btn-${user.id}`}
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/chat?user=${user.id}`)}
                        className="border-amber-600 text-amber-600"
                      >
                        <MessageCircle className="w-4 h-4 mr-1" />
                        Message
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Map Dialog */}
      <Dialog open={showMap} onOpenChange={setShowMap}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
              Select Pickup Location
            </DialogTitle>
          </DialogHeader>
          <div className="h-[500px] rounded-xl overflow-hidden">
            <MapContainer 
              center={[40.4093, 49.8671]} 
              zoom={13} 
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <LocationMarker setPickupLocation={setPickupLocation} />
            </MapContainer>
          </div>
          {pickupLocation && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Location: {pickupLocation.lat.toFixed(4)}, {pickupLocation.lng.toFixed(4)}
              </p>
              <Button
                data-testid="confirm-location-btn"
                onClick={handleOrderWithCash}
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Processing...' : 'Confirm Order'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const LocationMarker = ({ setPickupLocation }) => {
  const [position, setPosition] = useState(null);

  useMapEvents({
    click(e) {
      setPosition(e.latlng);
      setPickupLocation(e.latlng);
    },
  });

  return position === null ? null : <Marker position={position} />;
};

export default BookDetailPage;
