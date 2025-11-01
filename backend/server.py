from fastapi import FastAPI, APIRouter, HTTPException, Request, Header, Body
from fastapi import File, UploadFile
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import socketio
import bcrypt
import base64
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, 
    CheckoutSessionResponse, 
    CheckoutStatusResponse, 
    CheckoutSessionRequest
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Socket.io setup
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ===== Models =====
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class Book(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    author: str
    description: str
    price: float
    cover_image: Optional[str] = None
    seller_id: str
    seller_name: str
    purchase_type: str  # "physical" or "digital"
    location: Optional[Dict[str, Any]] = None  # For physical books
    stock: int = 1
    in_cart_by: List[str] = Field(default_factory=list)  # User IDs who have this in cart
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BookCreate(BaseModel):
    title: str
    author: str
    description: str
    price: float
    purchase_type: str
    location: Optional[Dict[str, Any]] = None
    generate_cover: bool = False

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    book_id: str
    book_title: str
    amount: float
    payment_type: str  # "cash" or "card"
    payment_status: str  # "pending", "completed", "failed"
    session_id: Optional[str] = None
    pickup_location: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Favorite(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    book_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sender_id: str
    sender_name: str
    receiver_id: Optional[str] = None  # None for public chat
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    message: str
    type: str  # "order", "favorite", "chat"
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ImageGenRequest(BaseModel):
    prompt: str

class CartReserve(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    book_id: str
    reserved_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime

# ===== Auth Routes =====
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(400, "Email already registered")
    
    # Hash password
    hashed = bcrypt.hashpw(user_data.password.encode(), bcrypt.gensalt())
    
    # Create user
    user = User(email=user_data.email, name=user_data.name)
    user_dict = user.model_dump()
    user_dict['password'] = hashed.decode()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    return {"id": user.id, "email": user.email, "name": user.name}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(401, "Invalid credentials")
    
    if not bcrypt.checkpw(credentials.password.encode(), user['password'].encode()):
        raise HTTPException(401, "Invalid credentials")
    
    return {"id": user['id'], "email": user['email'], "name": user['name']}

@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(404, "User not found")
    return user

# ===== Books Routes =====
@api_router.post("/books")
async def create_book(book_data: BookCreate, user_id: str = Header(...)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(401, "User not found")
    
    cover_image = None
    if book_data.generate_cover:
        try:
            image_gen = OpenAIImageGeneration(api_key=os.environ.get('EMERGENT_LLM_KEY'))
            prompt = f"Book cover design for '{book_data.title}' by {book_data.author}, professional, elegant, minimalist"
            images = await image_gen.generate_images(prompt=prompt, model="gpt-image-1", number_of_images=1)
            if images and len(images) > 0:
                cover_image = base64.b64encode(images[0]).decode('utf-8')
        except Exception as e:
            logging.error(f"Image generation error: {e}")
    
    book = Book(
        title=book_data.title,
        author=book_data.author,
        description=book_data.description,
        price=book_data.price,
        cover_image=cover_image,
        seller_id=user['id'],
        seller_name=user['name'],
        purchase_type=book_data.purchase_type,
        location=book_data.location
    )
    
    book_dict = book.model_dump()
    book_dict['created_at'] = book_dict['created_at'].isoformat()
    await db.books.insert_one(book_dict)
    
    return book_dict

@api_router.get("/books")
async def get_books(user_id: Optional[str] = None):
    query = {}
    if user_id:
        query['seller_id'] = user_id
    
    books = await db.books.find(query, {"_id": 0}).to_list(1000)
    return books

@api_router.get("/books/{book_id}")
async def get_book(book_id: str):
    book = await db.books.find_one({"id": book_id}, {"_id": 0})
    if not book:
        raise HTTPException(404, "Book not found")
    return book

@api_router.delete("/books/{book_id}")
async def delete_book(book_id: str, user_id: str = Header(...)):
    book = await db.books.find_one({"id": book_id})
    if not book:
        raise HTTPException(404, "Book not found")
    if book['seller_id'] != user_id:
        raise HTTPException(403, "Not authorized")
    
    await db.books.delete_one({"id": book_id})
    return {"message": "Book deleted"}

# ===== Cart Routes =====
@api_router.post("/cart/{book_id}")
async def add_to_cart(book_id: str, user_id: str = Header(...)):
    book = await db.books.find_one({"id": book_id})
    if not book:
        raise HTTPException(404, "Book not found")
    
    # Check if already in someone's cart and not expired
    if book.get('in_cart_by'):
        # Check cart reservations
        for cart_user_id in book['in_cart_by']:
            reserve = await db.cart_reserves.find_one({"book_id": book_id, "user_id": cart_user_id})
            if reserve and datetime.fromisoformat(reserve['expires_at']) > datetime.now(timezone.utc):
                raise HTTPException(400, "Book already in someone's cart")
    
    # Add to cart
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
    cart_reserve = CartReserve(
        user_id=user_id,
        book_id=book_id,
        expires_at=expires_at
    )
    reserve_dict = cart_reserve.model_dump()
    reserve_dict['reserved_at'] = reserve_dict['reserved_at'].isoformat()
    reserve_dict['expires_at'] = reserve_dict['expires_at'].isoformat()
    
    await db.cart_reserves.insert_one(reserve_dict)
    
    # Update book
    current_in_cart = book.get('in_cart_by', [])
    if user_id not in current_in_cart:
        current_in_cart.append(user_id)
    await db.books.update_one({"id": book_id}, {"$set": {"in_cart_by": current_in_cart}})
    
    return {"message": "Added to cart", "expires_at": expires_at.isoformat()}

@api_router.get("/cart")
async def get_cart(user_id: str = Header(...)):
    reserves = await db.cart_reserves.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    
    # Filter active reservations
    active_reserves = []
    for reserve in reserves:
        expires_at = datetime.fromisoformat(reserve['expires_at'])
        if expires_at > datetime.now(timezone.utc):
            book = await db.books.find_one({"id": reserve['book_id']}, {"_id": 0})
            if book:
                book['expires_at'] = reserve['expires_at']
                active_reserves.append(book)
    
    return active_reserves

@api_router.delete("/cart/{book_id}")
async def remove_from_cart(book_id: str, user_id: str = Header(...)):
    await db.cart_reserves.delete_one({"book_id": book_id, "user_id": user_id})
    
    # Update book
    book = await db.books.find_one({"id": book_id})
    if book and user_id in book.get('in_cart_by', []):
        updated_cart = [uid for uid in book['in_cart_by'] if uid != user_id]
        await db.books.update_one({"id": book_id}, {"$set": {"in_cart_by": updated_cart}})
    
    return {"message": "Removed from cart"}

# ===== Favorites Routes =====
@api_router.post("/favorites/{book_id}")
async def add_favorite(book_id: str, user_id: str = Header(...)):
    book = await db.books.find_one({"id": book_id})
    if not book:
        raise HTTPException(404, "Book not found")
    
    existing = await db.favorites.find_one({"user_id": user_id, "book_id": book_id})
    if existing:
        return {"message": "Already in favorites"}
    
    favorite = Favorite(user_id=user_id, book_id=book_id)
    fav_dict = favorite.model_dump()
    fav_dict['created_at'] = fav_dict['created_at'].isoformat()
    await db.favorites.insert_one(fav_dict)
    
    # Notify seller
    notification = Notification(
        user_id=book['seller_id'],
        message=f"Someone added '{book['title']}' to favorites!",
        type="favorite"
    )
    notif_dict = notification.model_dump()
    notif_dict['created_at'] = notif_dict['created_at'].isoformat()
    await db.notifications.insert_one(notif_dict)
    
    # Send socket notification
    await sio.emit('notification', notif_dict, room=book['seller_id'])
    
    return {"message": "Added to favorites"}

@api_router.get("/favorites")
async def get_favorites(user_id: str = Header(...)):
    favorites = await db.favorites.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    book_ids = [fav['book_id'] for fav in favorites]
    books = await db.books.find({"id": {"$in": book_ids}}, {"_id": 0}).to_list(1000)
    
    return books

@api_router.delete("/favorites/{book_id}")
async def remove_favorite(book_id: str, user_id: str = Header(...)):
    await db.favorites.delete_one({"user_id": user_id, "book_id": book_id})
    return {"message": "Removed from favorites"}

@api_router.get("/favorites/users/{book_id}")
async def get_book_favorited_by(book_id: str):
    favorites = await db.favorites.find({"book_id": book_id}, {"_id": 0}).to_list(1000)
    user_ids = [fav['user_id'] for fav in favorites]
    users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0, "password": 0}).to_list(1000)
    return users

# ===== Orders/Payments Routes =====
@api_router.post("/orders")
async def create_order(order_data: dict, user_id: str = Header(...), request: Request = None):
    book_id = order_data.get('book_id')
    payment_type = order_data.get('payment_type')  # "cash" or "card"
    pickup_location = order_data.get('pickup_location')
    
    book = await db.books.find_one({"id": book_id})
    if not book:
        raise HTTPException(404, "Book not found")
    
    if payment_type == "cash":
        # Create order directly
        order = Order(
            user_id=user_id,
            book_id=book_id,
            book_title=book['title'],
            amount=book['price'],
            payment_type="cash",
            payment_status="pending",
            pickup_location=pickup_location
        )
        order_dict = order.model_dump()
        order_dict['created_at'] = order_dict['created_at'].isoformat()
        await db.orders.insert_one(order_dict)
        
        # Notify seller
        notification = Notification(
            user_id=book['seller_id'],
            message=f"New cash order for '{book['title']}'!",
            type="order"
        )
        notif_dict = notification.model_dump()
        notif_dict['created_at'] = notif_dict['created_at'].isoformat()
        await db.notifications.insert_one(notif_dict)
        await sio.emit('notification', notif_dict, room=book['seller_id'])
        
        return order_dict
    
    else:  # card payment
        # Stripe checkout
        stripe_key = os.environ.get('STRIPE_API_KEY')
        origin_url = order_data.get('origin_url', str(request.base_url).rstrip('/'))
        success_url = f"{origin_url}/order-success?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{origin_url}/cart"
        
        webhook_url = f"{origin_url}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
        
        checkout_request = CheckoutSessionRequest(
            amount=float(book['price']),
            currency="usd",
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={
                "user_id": user_id,
                "book_id": book_id,
                "book_title": book['title']
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Create pending order
        order = Order(
            user_id=user_id,
            book_id=book_id,
            book_title=book['title'],
            amount=book['price'],
            payment_type="card",
            payment_status="pending",
            session_id=session.session_id
        )
        order_dict = order.model_dump()
        order_dict['created_at'] = order_dict['created_at'].isoformat()
        await db.orders.insert_one(order_dict)
        
        # Create payment transaction
        transaction = {
            "session_id": session.session_id,
            "user_id": user_id,
            "book_id": book_id,
            "amount": book['price'],
            "currency": "usd",
            "payment_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.payment_transactions.insert_one(transaction)
        
        return {"checkout_url": session.url, "session_id": session.session_id}

@api_router.get("/orders")
async def get_orders(user_id: str = Header(...)):
    orders = await db.orders.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    return orders

@api_router.get("/orders/checkout-status/{session_id}")
async def get_checkout_status(session_id: str):
    stripe_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url="")
    
    try:
        status = await stripe_checkout.get_checkout_status(session_id)
        
        # Update order
        if status.payment_status == "paid":
            # Check if already processed
            transaction = await db.payment_transactions.find_one({"session_id": session_id})
            if transaction and transaction.get('payment_status') != 'paid':
                # Update transaction
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"payment_status": "paid"}}
                )
                
                # Update order
                order = await db.orders.find_one({"session_id": session_id})
                if order:
                    await db.orders.update_one(
                        {"session_id": session_id},
                        {"$set": {"payment_status": "completed"}}
                    )
                    
                    # Remove from cart
                    await db.cart_reserves.delete_one({"book_id": order['book_id'], "user_id": order['user_id']})
                    
                    # Notify seller
                    book = await db.books.find_one({"id": order['book_id']})
                    if book:
                        notification = Notification(
                            user_id=book['seller_id'],
                            message=f"Book '{book['title']}' sold!",
                            type="order"
                        )
                        notif_dict = notification.model_dump()
                        notif_dict['created_at'] = notif_dict['created_at'].isoformat()
                        await db.notifications.insert_one(notif_dict)
                        await sio.emit('notification', notif_dict, room=book['seller_id'])
        
        return status.model_dump()
    except Exception as e:
        raise HTTPException(500, f"Error checking status: {str(e)}")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request, stripe_signature: str = Header(None)):
    stripe_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url="")
    
    body = await request.body()
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, stripe_signature)
        return {"status": "received"}
    except Exception as e:
        raise HTTPException(400, f"Webhook error: {str(e)}")

# ===== Messages Routes =====
@api_router.get("/messages/public")
async def get_public_messages():
    messages = await db.messages.find({"receiver_id": None}, {"_id": 0}).sort("timestamp", 1).to_list(100)
    return messages

@api_router.get("/messages/private/{other_user_id}")
async def get_private_messages(other_user_id: str, user_id: str = Header(...)):
    messages = await db.messages.find({
        "$or": [
            {"sender_id": user_id, "receiver_id": other_user_id},
            {"sender_id": other_user_id, "receiver_id": user_id}
        ]
    }, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    return messages

# ===== Notifications Routes =====
@api_router.get("/notifications")
async def get_notifications(user_id: str = Header(...)):
    notifications = await db.notifications.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str):
    await db.notifications.update_one({"id": notification_id}, {"$set": {"read": True}})
    return {"message": "Marked as read"}

# ===== Image Generation Route =====
@api_router.post("/generate-image")
async def generate_image(request: ImageGenRequest):
    try:
        image_gen = OpenAIImageGeneration(api_key=os.environ.get('EMERGENT_LLM_KEY'))
        images = await image_gen.generate_images(
            prompt=request.prompt,
            model="gpt-image-1",
            number_of_images=1
        )
        
        if images and len(images) > 0:
            image_base64 = base64.b64encode(images[0]).decode('utf-8')
            return {"image_base64": image_base64}
        else:
            raise HTTPException(500, "No image was generated")
    except Exception as e:
        raise HTTPException(500, f"Image generation failed: {str(e)}")

# ===== Socket.io Events =====
@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"Client disconnected: {sid}")

@sio.event
async def join_room(sid, data):
    user_id = data.get('user_id')
    if user_id:
        sio.enter_room(sid, user_id)
        print(f"User {user_id} joined room")

@sio.event
async def send_public_message(sid, data):
    sender_id = data.get('sender_id')
    sender_name = data.get('sender_name')
    message_text = data.get('message')
    
    message = Message(
        sender_id=sender_id,
        sender_name=sender_name,
        receiver_id=None,
        message=message_text
    )
    msg_dict = message.model_dump()
    msg_dict['timestamp'] = msg_dict['timestamp'].isoformat()
    
    await db.messages.insert_one(msg_dict)
    await sio.emit('public_message', msg_dict)

@sio.event
async def send_private_message(sid, data):
    sender_id = data.get('sender_id')
    sender_name = data.get('sender_name')
    receiver_id = data.get('receiver_id')
    message_text = data.get('message')
    
    message = Message(
        sender_id=sender_id,
        sender_name=sender_name,
        receiver_id=receiver_id,
        message=message_text
    )
    msg_dict = message.model_dump()
    msg_dict['timestamp'] = msg_dict['timestamp'].isoformat()
    
    await db.messages.insert_one(msg_dict)
    
    # Send to receiver
    await sio.emit('private_message', msg_dict, room=receiver_id)
    
    # Notify receiver
    notification = Notification(
        user_id=receiver_id,
        message=f"New message from {sender_name}",
        type="chat"
    )
    notif_dict = notification.model_dump()
    notif_dict['created_at'] = notif_dict['created_at'].isoformat()
    await db.notifications.insert_one(notif_dict)
    await sio.emit('notification', notif_dict, room=receiver_id)

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Create socket app (this will be the main ASGI app)
app = socketio.ASGIApp(sio, app)