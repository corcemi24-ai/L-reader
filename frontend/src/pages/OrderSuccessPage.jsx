import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const OrderSuccessPage = ({ user, onLogout }) => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('checking');
  const [orderDetails, setOrderDetails] = useState(null);
  const navigate = useNavigate();
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (sessionId) {
      checkPaymentStatus();
    }
  }, [sessionId]);

  const checkPaymentStatus = async (attempt = 0) => {
    if (attempt >= 5) {
      setStatus('error');
      return;
    }

    try {
      const { data } = await axios.get(`${API}/orders/checkout-status/${sessionId}`);
      
      if (data.payment_status === 'paid') {
        setStatus('success');
        setOrderDetails(data);
      } else if (data.status === 'expired') {
        setStatus('expired');
      } else {
        // Still pending, retry after 2 seconds
        setTimeout(() => checkPaymentStatus(attempt + 1), 2000);
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setTimeout(() => checkPaymentStatus(attempt + 1), 2000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-2xl w-full text-center">
        <div className="flex items-center justify-center gap-3 mb-8">
          <BookOpen className="w-12 h-12 text-amber-700" />
          <span className="text-4xl font-bold text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>LitHub</span>
        </div>

        {status === 'checking' && (
          <div data-testid="payment-checking" className="bg-white rounded-3xl shadow-2xl p-12">
            <Loader2 className="w-20 h-20 text-amber-600 animate-spin mx-auto mb-6" />
            <h1 className="text-3xl font-bold mb-4 text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
              Processing Payment
            </h1>
            <p className="text-gray-600 text-lg">Please wait while we confirm your order...</p>
          </div>
        )}

        {status === 'success' && (
          <div data-testid="payment-success" className="bg-white rounded-3xl shadow-2xl p-12">
            <CheckCircle className="w-24 h-24 text-green-600 mx-auto mb-6" />
            <h1 className="text-4xl font-bold mb-4 text-green-700" style={{ fontFamily: 'Playfair Display, serif' }}>
              Order Successful!
            </h1>
            <p className="text-gray-600 text-lg mb-8">
              Thank you for your purchase. Your order has been confirmed.
            </p>
            {orderDetails && (
              <div className="bg-amber-50 rounded-2xl p-6 mb-8 text-left">
                <h2 className="text-xl font-semibold mb-4 text-amber-900">Order Details</h2>
                <div className="space-y-2 text-gray-700">
                  <p><span className="font-medium">Amount:</span> ${(orderDetails.amount_total / 100).toFixed(2)}</p>
                  <p><span className="font-medium">Status:</span> {orderDetails.payment_status}</p>
                </div>
              </div>
            )}
            <div className="flex gap-4 justify-center">
              <Button
                data-testid="view-orders-btn"
                onClick={() => navigate('/profile')}
                className="bg-amber-800 hover:bg-amber-900 px-8 py-6 text-lg rounded-xl"
              >
                View My Orders
              </Button>
              <Button
                data-testid="continue-browsing-btn"
                onClick={() => navigate('/home')}
                variant="outline"
                className="border-amber-600 text-amber-600 px-8 py-6 text-lg rounded-xl"
              >
                Continue Browsing
              </Button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div data-testid="payment-error" className="bg-white rounded-3xl shadow-2xl p-12">
            <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">❌</span>
            </div>
            <h1 className="text-4xl font-bold mb-4 text-red-700" style={{ fontFamily: 'Playfair Display, serif' }}>
              Payment Status Unknown
            </h1>
            <p className="text-gray-600 text-lg mb-8">
              We couldn't verify your payment status. Please check your email or contact support.
            </p>
            <Button
              data-testid="back-home-error-btn"
              onClick={() => navigate('/home')}
              className="bg-amber-800 hover:bg-amber-900 px-8 py-6 text-lg rounded-xl"
            >
              Back to Home
            </Button>
          </div>
        )}

        {status === 'expired' && (
          <div data-testid="payment-expired" className="bg-white rounded-3xl shadow-2xl p-12">
            <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">⏰</span>
            </div>
            <h1 className="text-4xl font-bold mb-4 text-yellow-700" style={{ fontFamily: 'Playfair Display, serif' }}>
              Session Expired
            </h1>
            <p className="text-gray-600 text-lg mb-8">
              Your payment session has expired. Please try again.
            </p>
            <Button
              data-testid="try-again-btn"
              onClick={() => navigate('/cart')}
              className="bg-amber-800 hover:bg-amber-900 px-8 py-6 text-lg rounded-xl"
            >
              Try Again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderSuccessPage;
