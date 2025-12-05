import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { USERS } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Send, 
  MoreVertical, 
  Phone, 
  Video, 
  ShieldAlert, 
  Check, 
  CheckCheck,
  AlertTriangle,
  Image as ImageIcon
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

// Mock Chat Data
const CONVERSATIONS = [
  {
    id: 1,
    userId: 1, // Sarah
    lastMessage: "That sounds like a great hiking spot! 🏔️",
    timestamp: "10:30 AM",
    unread: 0,
    online: true,
  },
  {
    id: 2,
    userId: 2, // James
    lastMessage: "Are you going to the mixer on Friday?",
    timestamp: "Yesterday",
    unread: 2,
    online: false,
  },
  {
    id: 3,
    userId: 3, // Elena
    lastMessage: "I loved that book too!",
    timestamp: "Mon",
    unread: 0,
    online: false,
  }
];

const MOCK_MESSAGES = {
  1: [
    { id: 1, sender: "them", content: "Hi! I saw you're into architecture too?", time: "10:00 AM" },
    { id: 2, sender: "me", content: "Yes! I actually work as an architect downtown.", time: "10:05 AM" },
    { id: 3, sender: "them", content: "No way! I've been trying to find good spots to sketch in the city.", time: "10:15 AM" },
    { id: 4, sender: "me", content: "You should check out the rooftop garden at the Salesforce Park. Great views.", time: "10:20 AM" },
    { id: 5, sender: "them", content: "That sounds like a great hiking spot! 🏔️", time: "10:30 AM" },
  ]
};

export default function Chat() {
  const [selectedChat, setSelectedChat] = useState(CONVERSATIONS[0]);
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState(MOCK_MESSAGES[1]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const activeUser = USERS.find(u => u.id === selectedChat.userId) || USERS[0];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageInput.trim()) return;

    // Safety Check: prevent external links
    if (messageInput.includes("http") || messageInput.includes(".com") || messageInput.includes("www")) {
      toast({
        variant: "destructive",
        title: "Safety Alert",
        description: "For your safety, sending external links is not permitted before meeting in person.",
      });
      return;
    }

    const newMessage = {
      id: messages.length + 1,
      sender: "me",
      content: messageInput,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages([...messages, newMessage]);
    setMessageInput("");

    // Mock reply
    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: prev.length + 1,
        sender: "them",
        content: "I'd love to check that out sometime!",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    }, 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <Navbar />
      
      <div className="flex-grow container mx-auto p-4 md:py-8 flex h-[calc(100vh-64px)]">
        <div className="bg-card border border-border rounded-2xl shadow-xl w-full flex overflow-hidden">
          
          {/* Sidebar - Conversations */}
          <div className="w-full md:w-80 border-r border-border flex flex-col bg-secondary/10">
            <div className="p-4 border-b border-border">
              <h2 className="font-serif text-xl font-bold text-primary">Messages</h2>
            </div>
            
            <ScrollArea className="flex-1">
              <div className="flex flex-col">
                {CONVERSATIONS.map((chat) => {
                  const user = USERS.find(u => u.id === chat.userId);
                  if (!user) return null;
                  
                  return (
                    <button
                      key={chat.id}
                      onClick={() => setSelectedChat(chat)}
                      className={`flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors text-left border-b border-border/50 ${
                        selectedChat.id === chat.id ? "bg-secondary/80" : ""
                      }`}
                    >
                      <div className="relative">
                        <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                          <AvatarImage src={user.image} />
                          <AvatarFallback>{user.name[0]}</AvatarFallback>
                        </Avatar>
                        {chat.online && (
                          <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-1">
                          <span className="font-bold text-sm text-primary truncate">{user.name}</span>
                          <span className="text-[10px] text-muted-foreground">{chat.timestamp}</span>
                        </div>
                        <p className={`text-xs truncate ${chat.unread > 0 ? "font-bold text-foreground" : "text-muted-foreground"}`}>
                          {chat.lastMessage}
                        </p>
                      </div>
                      {chat.unread > 0 && (
                        <div className="h-5 w-5 rounded-full bg-gold text-primary text-[10px] font-bold flex items-center justify-center">
                          {chat.unread}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          {/* Main Chat Area */}
          <div className="hidden md:flex flex-1 flex-col bg-white dark:bg-slate-950 relative">
            
            {/* Chat Header */}
            <div className="h-16 border-b border-border flex items-center justify-between px-6 bg-white/80 backdrop-blur-md z-10">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 border border-border">
                  <AvatarImage src={activeUser.image} />
                  <AvatarFallback>{activeUser.name[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    {activeUser.name}
                    {activeUser.verified && <div className="text-emerald-500"><CheckCheck className="h-3 w-3" /></div>}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedChat.online ? "Online Now" : "Offline"} • {activeUser.safetyRating} Safety Score
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                  <Phone className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                  <Video className="h-5 w-5" />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem className="text-destructive gap-2">
                      <ShieldAlert className="h-4 w-4" /> Report User
                    </DropdownMenuItem>
                    <DropdownMenuItem className="gap-2">
                      <AlertTriangle className="h-4 w-4" /> Block User
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Safety Banner */}
            <div className="bg-gold/10 px-4 py-2 flex items-center justify-center gap-2 text-xs font-medium text-primary/80 border-b border-gold/20">
              <ShieldAlert className="h-3 w-3" />
              <span>Safety Tip: Never share financial information or address details until you've met in person.</span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-secondary/5" ref={scrollRef}>
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
                >
                  <div 
                    className={`
                      max-w-[70%] px-4 py-3 rounded-2xl text-sm shadow-sm
                      ${msg.sender === "me" 
                        ? "bg-primary text-primary-foreground rounded-tr-none" 
                        : "bg-white border border-border rounded-tl-none"
                      }
                    `}
                  >
                    <p>{msg.content}</p>
                    <span className={`text-[10px] block mt-1 text-right ${
                      msg.sender === "me" ? "text-primary-foreground/60" : "text-muted-foreground"
                    }`}>
                      {msg.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-border">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                  <ImageIcon className="h-5 w-5" />
                </Button>
                <div className="flex-1 relative">
                  <Input 
                    placeholder="Type a message..." 
                    className="pr-10 py-6 bg-secondary/20 border-transparent focus:bg-white focus:border-primary/20 transition-all"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                  />
                </div>
                <Button 
                  size="icon" 
                  className="h-12 w-12 rounded-full bg-gold text-primary hover:bg-gold/90 shrink-0"
                  onClick={handleSendMessage}
                >
                  <Send className="h-5 w-5 ml-0.5" />
                </Button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
