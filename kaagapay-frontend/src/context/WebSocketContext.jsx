import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { useAuth } from './AuthContext';

const WebSocketContext = createContext(null);

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within WebSocketProvider');
  }
  return context;
};

export const WebSocketProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const eventListenersRef = useRef(new Map());

  // WebSocket server URL - configure based on your backend
  const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';

  const connect = () => {
    if (!token || !user) {
      console.log('WebSocket: No token or user, skipping connection');
      return;
    }

    try {
      // Clean up existing connection
      if (wsRef.current) {
        wsRef.current.close();
      }

      // Create WebSocket connection with authentication
      const ws = new WebSocket(`${WS_URL}?token=${token}`);
      
      ws.onopen = () => {
        console.log('WebSocket: Connected');
        setIsConnected(true);
        
        // Send initial authentication/identification
        ws.send(JSON.stringify({
          type: 'auth',
          user_id: user.id,
          role: user.role,
          rhu: user.rhu_assigned
        }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('WebSocket: Message received', data);
          
          setLastMessage(data);
          
          // Trigger registered event listeners
          const listeners = eventListenersRef.current.get(data.type) || [];
          listeners.forEach(callback => callback(data));
          
          // Trigger wildcard listeners
          const wildcardListeners = eventListenersRef.current.get('*') || [];
          wildcardListeners.forEach(callback => callback(data));
        } catch (error) {
          console.error('WebSocket: Failed to parse message', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket: Error', error);
      };

      ws.onclose = () => {
        console.log('WebSocket: Disconnected');
        setIsConnected(false);
        
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('WebSocket: Attempting to reconnect...');
          connect();
        }, 3000);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('WebSocket: Connection failed', error);
    }
  };

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  };

  const send = (type, data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, ...data }));
    } else {
      console.warn('WebSocket: Cannot send message, not connected');
    }
  };

  // Subscribe to specific event types
  const subscribe = (eventType, callback) => {
    if (!eventListenersRef.current.has(eventType)) {
      eventListenersRef.current.set(eventType, []);
    }
    eventListenersRef.current.get(eventType).push(callback);

    // Return unsubscribe function
    return () => {
      const listeners = eventListenersRef.current.get(eventType) || [];
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  };

  // Connect when user is authenticated
  useEffect(() => {
    if (user && token) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [user, token]);

  const value = {
    isConnected,
    lastMessage,
    send,
    subscribe,
    reconnect: connect
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};
