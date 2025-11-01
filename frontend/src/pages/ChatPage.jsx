import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import io from 'socket.io-client';
import { BookOpen, ArrowLeft, Send, Users, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatPage = ({ user, onLogout }) => {
  const [socket, setSocket] = useState(null);
  const [publicMessages, setPublicMessages] = useState([]);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const preselectedUserId = searchParams.get('user');
    if (preselectedUserId) {
      fetchUser(preselectedUserId);
    }

    const newSocket = io(BACKEND_URL);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Socket connected');
      newSocket.emit('join_room', { user_id: user.id });
    });

    newSocket.on('public_message', (msg) => {
      setPublicMessages(prev => [...prev, msg]);
    });

    newSocket.on('private_message', (msg) => {
      setPrivateMessages(prev => [...prev, msg]);
    });

    fetchPublicMessages();
    fetchUsers();

    return () => {
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchPrivateMessages(selectedUser.id);
    }
  }, [selectedUser]);

  useEffect(() => {
    scrollToBottom();
  }, [publicMessages, privateMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchUser = async (userId) => {
    try {
      const { data } = await axios.get(`${API}/users/${userId}`);
      setSelectedUser(data);
    } catch (error) {
      console.error('Error fetching user:', error);
    }
  };

  const fetchPublicMessages = async () => {
    try {
      const { data } = await axios.get(`${API}/messages/public`);
      setPublicMessages(data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const fetchPrivateMessages = async (otherUserId) => {
    try {
      const { data } = await axios.get(`${API}/messages/private/${otherUserId}`, {
        headers: { 'user-id': user.id }
      });
      setPrivateMessages(data);
    } catch (error) {
      console.error('Error fetching private messages:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get(`${API}/books`);
      const sellerIds = [...new Set(data.map(book => book.seller_id))];
      const usersData = await Promise.all(
        sellerIds.map(id => axios.get(`${API}/users/${id}`).then(res => res.data).catch(() => null))
      );
      setUsers(usersData.filter(u => u && u.id !== user.id));
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleSendPublicMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || !socket) return;

    socket.emit('send_public_message', {
      sender_id: user.id,
      sender_name: user.name,
      message: message.trim()
    });

    setMessage('');
  };

  const handleSendPrivateMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || !socket || !selectedUser) return;

    socket.emit('send_private_message', {
      sender_id: user.id,
      sender_name: user.name,
      receiver_id: selectedUser.id,
      message: message.trim()
    });

    setPrivateMessages(prev => [...prev, {
      sender_id: user.id,
      sender_name: user.name,
      receiver_id: selectedUser.id,
      message: message.trim(),
      timestamp: new Date().toISOString()
    }]);

    setMessage('');
  };

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-amber-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              data-testid="back-to-home-chat-btn"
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
        <Tabs defaultValue={selectedUser ? "private" : "public"} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger data-testid="public-chat-tab" value="public" className="data-[state=active]:bg-amber-800 data-[state=active]:text-white">
              <Users className="w-4 h-4 mr-2" />
              Public Chat
            </TabsTrigger>
            <TabsTrigger data-testid="private-chat-tab" value="private" className="data-[state=active]:bg-amber-800 data-[state=active]:text-white">
              <UserIcon className="w-4 h-4 mr-2" />
              Private Chat
            </TabsTrigger>
          </TabsList>

          <TabsContent value="public" className="space-y-4">
            <div className="bg-white rounded-3xl shadow-lg border border-amber-200 overflow-hidden">
              <div className="bg-gradient-to-r from-amber-100 to-amber-200 px-6 py-4">
                <h2 className="text-2xl font-bold text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
                  Community Discussion
                </h2>
              </div>
              
              <ScrollArea className="h-[500px] p-6">
                <div className="space-y-4">
                  {publicMessages.map((msg, idx) => (
                    <div 
                      key={idx} 
                      data-testid={`public-message-${idx}`}
                      className={`flex ${msg.sender_id === user.id ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[70%] rounded-2xl p-4 ${
                        msg.sender_id === user.id 
                          ? 'bg-amber-800 text-white' 
                          : 'bg-gray-100 text-gray-900'
                      }`}>
                        <p className="font-semibold text-sm mb-1">{msg.sender_name}</p>
                        <p>{msg.message}</p>
                        <p className="text-xs opacity-70 mt-1">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              <form data-testid="public-chat-form" onSubmit={handleSendPublicMessage} className="p-4 border-t border-amber-200">
                <div className="flex gap-2">
                  <Input
                    data-testid="public-message-input"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 border-amber-300 focus:border-amber-600 rounded-xl"
                  />
                  <Button 
                    data-testid="send-public-message-btn"
                    type="submit" 
                    className="bg-amber-800 hover:bg-amber-900 rounded-xl"
                  >
                    <Send className="w-5 h-5" />
                  </Button>
                </div>
              </form>
            </div>
          </TabsContent>

          <TabsContent value="private" className="grid md:grid-cols-3 gap-6">
            {/* Users List */}
            <div className="bg-white rounded-3xl shadow-lg border border-amber-200 overflow-hidden">
              <div className="bg-gradient-to-r from-amber-100 to-amber-200 px-4 py-3">
                <h3 className="font-semibold text-amber-900">Users</h3>
              </div>
              <ScrollArea className="h-[500px]">
                <div className="p-2 space-y-2">
                  {users.map(u => (
                    <div
                      key={u.id}
                      data-testid={`user-list-item-${u.id}`}
                      onClick={() => setSelectedUser(u)}
                      className={`p-3 rounded-xl cursor-pointer transition-colors ${
                        selectedUser?.id === u.id 
                          ? 'bg-amber-100 border-2 border-amber-600' 
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-200 flex items-center justify-center">
                          <UserIcon className="w-5 h-5 text-amber-700" />
                        </div>
                        <span className="font-medium">{u.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Chat Area */}
            <div className="md:col-span-2 bg-white rounded-3xl shadow-lg border border-amber-200 overflow-hidden">
              {selectedUser ? (
                <>
                  <div className="bg-gradient-to-r from-amber-100 to-amber-200 px-6 py-4">
                    <h3 className="text-xl font-bold text-amber-900" style={{ fontFamily: 'Playfair Display, serif' }}>
                      Chat with {selectedUser.name}
                    </h3>
                  </div>

                  <ScrollArea className="h-[400px] p-6">
                    <div className="space-y-4">
                      {privateMessages.map((msg, idx) => (
                        <div 
                          key={idx} 
                          data-testid={`private-message-${idx}`}
                          className={`flex ${msg.sender_id === user.id ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[70%] rounded-2xl p-4 ${
                            msg.sender_id === user.id 
                              ? 'bg-amber-800 text-white' 
                              : 'bg-gray-100 text-gray-900'
                          }`}>
                            <p>{msg.message}</p>
                            <p className="text-xs opacity-70 mt-1">
                              {new Date(msg.timestamp).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>

                  <form data-testid="private-chat-form" onSubmit={handleSendPrivateMessage} className="p-4 border-t border-amber-200">
                    <div className="flex gap-2">
                      <Input
                        data-testid="private-message-input"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type your message..."
                        className="flex-1 border-amber-300 focus:border-amber-600 rounded-xl"
                      />
                      <Button 
                        data-testid="send-private-message-btn"
                        type="submit" 
                        className="bg-amber-800 hover:bg-amber-900 rounded-xl"
                      >
                        <Send className="w-5 h-5" />
                      </Button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="h-[500px] flex items-center justify-center text-gray-400">
                  <p>Select a user to start chatting</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ChatPage;
