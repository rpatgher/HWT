import { useState, useEffect, useRef } from "react";
import styles from "./styles/ChatPage.module.css";
import CustomTopBar from "../components/TopBar";
import CustomInput from "../components/Input";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from 'react-toastify';
import logo02 from '../assets/logo02.png';
import CustomDropdown from "../components/Dropdown";
import io, {Socket} from 'socket.io-client';
import { getRequest } from '../utils/apiService';


interface Message {
    role: string,
    content: string,
    step?: string,
    option?: {
        service: string,
        employees_name: string,
        date: string,
    },
    type?: string;
    confirmation?: {
        service: string,
        employees_name: string,
        date: string,
        pdf_url?: string,
    },
    error?: boolean
}

export default function ChatPage() {
    
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const chatEndRef = useRef<HTMLDivElement | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [chats, setChats] = useState<any[]>([]);
    const [blocked, setBlocked] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);

    useEffect(() => {
        const getChats = async () => {
            try {
                const response = await getRequest(`/chat`);
                setChats(response.data);
            } catch (error) {
                console.error(error);
                toast.error("Error connect to the server.");
            }
        }
        getChats();
    }, []);

    useEffect(() => {
        const s = io(`${import.meta.env.VITE_API_URL}/chat`, {
            transports: ['websocket'],
        });
        setSocket(s);
        s.on('connect', () => {
            console.log('Connected to WebSocket server');
        });
        s.on('connect_error', (err: any) => {
            console.error('Connection error:', err);
        });
        s.on('agent_status', (data: any) => {
            setLoading(true); 
            setMessages((prev) => [
                ...prev, 
                data
            ]);
            scrollToBottom();
        });
        s.on('agent_response', (data: any) => {
            console.log(data);
            const { current_chat } = data;
            const newQueryParams = new URLSearchParams(location.search);
            newQueryParams.set('chat_id', current_chat.id);
            navigate(`?${newQueryParams.toString()}`);
            setMessages((prev) => [
                ...prev, 
                data
            ]);
            if(!chats.find(chat => current_chat.id === chat.id)){
                setChats((prev) => ([
                    current_chat,
                    ...prev
                ]))
            }
            setLoading(false);
        });
        s.on('agent_error', (data: any) => {
            setMessages((prev) => [
                ...prev, 
                { 
                    role: 'error', 
                    content: data.error
                }
            ]);
            toast.error(data.error || "Something went wrong");
            setLoading(false);
        });

    }, [chats, messages]);

    useEffect(() => {
        const getChat = async (id: string) => {
            try {
                const response = await getRequest(`/chat/${id}`);
                if (response?.data?.error){
                    toast.error("Error connect to the server.");    
                    return;
                }
                if (response?.data?.state === "APPOINTMENT_CONFIRMED"){
                    setBlocked(true);
                } else {
                  setBlocked(false);
                }
                const { messages } = response.data;
                setMessages(messages.map((message: any) => {
                    let parsed = null;
                    try {
                        parsed = JSON.parse(message.content);
                    } catch (err) { }
                    if (parsed) {
                        return {
                            ...message,
                            content: parsed?.message || ''
                        }
                    } else {
                        return message;
                    }
                }));
            } catch (error) {
                console.error(error);
                navigate('/');
                toast.error("Error connect to the server.");
            }
        };
        const chat_id = queryParams.get('chat_id');
        if (chat_id){
            setQuery('');
            getChat(chat_id);
        }
    }, [location]);

    function handleSideBar() {
        setMenuOpen(prev => !prev);
    }

    const scrollToBottom = () => {
        if (!chatEndRef.current) {
            console.log('error')
            return;
        }
        chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    };
        useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (message = '') => {
        if (!socket) return;
            setLoading(true);
            const userMsg = message || query;
            setQuery('');
            const newHistory = [
                ...messages,
                { role: 'user', content: userMsg }
            ];
            setMessages(newHistory);
            
            scrollToBottom();
            const chat_id = queryParams.get('chat_id');
            socket.emit('user_message', {
                prompt: userMsg,
                ...chat_id ? { chat_id: chat_id } : {}
            });
    }

    const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (e.key === "Enter" && query !== '') {
            e.preventDefault();
            handleSendMessage();
        }
    }

  return (
  <div className={styles.mainContainer}>
    <ToastContainer />
    <CustomTopBar handleSidebar={handleSideBar} reset={() => { 
        setMessages([]);
        setQuery('');
        setBlocked(false);
    }} />

    <div className={`${styles.chatContainer} ${menuOpen ? styles.menuOpen : ""}`}>
      <CustomDropdown />

      {/* SIDEBAR */}
      <div className={`${styles.slideMenu} ${menuOpen ? styles.active : ""}`}>
        <aside>
          <h3 className={styles.sidebarTitle}>Chats</h3>
          <div className={styles.chatList}>
            <Link
              className={`${styles.chatItem} ${styles.newChat}`}
              to={`/`}
              onClick={() => {
                setMessages([]);
                setQuery('');
                setBlocked(false);
              }}
            >
              + New request
            </Link>

            {chats.map(chat => (
              <Link
                key={chat.id}
                className={styles.chatItem}
                to={`?chat_id=${chat.id}`}
              >
                {chat?.title || 'Service request'}
              </Link>
            ))}
          </div>
        </aside>
      </div>

      {/* CHAT */}
      <div className={styles.chatArea}>
        <div className={styles.chatWrapper}>

          {messages.length === 0 ? (
            <div className={styles.helloMessage}>
              <img src={logo02} alt="Company logo" />
              <h1>How can we assist you today?</h1>
              <p>Describe your issue and we'll take care of the rest.</p>
            </div>
          ) : (
            <div className={styles.chatMessageContainer}>
              {messages.map((msg, index) => {

                if (msg.step) {
                  return (
                    <div key={index} className={styles.statusIndicator}>
                      {msg.step}
                    </div>
                  );
                }

                if (msg.option) {
                  return (
                    <div
                      key={index}
                      className={`${styles.messageBubble} ${styles.assistantMessage} ${styles.appointmentCard}`}
                    >
                      <div className={styles.cardHeader}>
                        <span className={styles.cardTag}>PROPOSED APPOINTMENT</span>
                        <h4>Service visit scheduled</h4>
                      </div>

                      <div className={styles.appointmentGrid}>
                        <div>
                          <span>Service </span>
                          <strong>{msg.option.service}</strong>
                        </div>
                        <div>
                          <span>Technician </span>
                          <strong>{msg.option.employees_name}</strong>
                        </div>
                        <div>
                          <span>Date & time </span>
                          <strong>{msg.option.date}</strong>
                        </div>
                      </div>

                      <div className={styles.appointmentActions}>
                        <button 
                            className={styles.primaryBtn}
                            onClick={() => {
                                handleSendMessage("I would like to confirm the appointment.");
                            }}
                        >
                          Confirm appointment
                        </button>
                      </div>
                    </div>
                  );
                }

                if (msg.confirmation) {
                  return (
                    <div
                      key={index}
                      className={`${styles.messageBubble} ${styles.assistantMessage} ${styles.appointmentCard}`}
                    >
                      <div className={styles.cardHeader}>
                        <span className={styles.cardTagSuccess}>CONFIRMED</span>
                        <h4>Your appointment is confirmed</h4>
                      </div>

                      <div className={styles.appointmentGrid}>
                        <div>
                          <span>Service </span>
                          <strong>{msg.confirmation.service}</strong>
                        </div>
                        <div>
                          <span>Technician </span>
                          <strong>{msg.confirmation.employees_name}</strong>
                        </div>
                        <div>
                          <span>Date & time </span>
                          <strong>{msg.confirmation.date}</strong>
                        </div>
                      </div>

                      {msg.confirmation.pdf_url && (
                        <iframe
                          src={`${msg.confirmation.pdf_url}#navpanes=0&view=FitH`}
                          className={styles.pdfIframe}
                          title="Appointment confirmation"
                        />
                      )}
                    </div>
                  );
                }

                return (
                  <div
                    key={index}
                    className={`${styles.messageBubble} ${
                      msg.role === 'user'
                        ? styles.userMessage
                        : styles.assistantMessage
                    }`}
                  >
                    {msg.content}
                  </div>
                );
              })}

              <div ref={chatEndRef} />
            </div>
          )}

          {!blocked && <CustomInput
            label=""
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Describe your issue…"
            multiline
            handleKeyDown={handleKeyDown}
            disabled={loading}
          >
            {loading ? (
                <svg className={styles.sendButton} xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e3e3e3"><path d="m480-320 160-160-160-160-56 56 64 64H320v80h168l-64 64 56 56Zm0 240q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/></svg>
            ) : (
                <svg className={styles.sendButton} onClick={() => handleSendMessage()} xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#0369a1"><path d="m480-320 160-160-160-160-56 56 64 64H320v80h168l-64 64 56 56Zm0 240q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/></svg>
            )}
          </CustomInput>}

        </div>
      </div>
    </div>
  </div>
);

}