import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Send, 
  MoreVertical, 
  ShieldAlert, 
  CheckCheck,
  AlertTriangle,
  Image as ImageIcon,
  ArrowLeft
} from "lucide-react";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useConnections, useConversation, useSendMessage, useUsers, useConfirmDate } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { CalendarCheck } from "lucide-react";

export default function Chat() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [mobileBackPressed, setMobileBackPressed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const currentUserId = user?.id;
  
  // Fetch connections (accepted only for chat)
  const { data: connections = [] } = useConnections(currentUserId, "accepted");
  const { data: allUsers = [] } = useUsers();
  const sendMessage = useSendMessage();
  const confirmDate = useConfirmDate();
  
  // Get the connection for the selected user
  const activeConnection = useMemo(() => {
    if (!selectedUserId) return null;
    return connections.find(conn => 
      (conn.requesterId === currentUserId && conn.receiverId === selectedUserId) ||
      (conn.receiverId === currentUserId && conn.requesterId === selectedUserId)
    );
  }, [connections, currentUserId, selectedUserId]);
  
  // Get list of connected user IDs
  const connectedUserIds = useMemo(() => {
    return connections.map(conn => 
      conn.requesterId === currentUserId ? conn.receiverId : conn.requesterId
    );
  }, [connections, currentUserId]);
  
  // Filter users to only show connected ones
  const connectedUsers = useMemo(() => {
    return allUsers.filter(user => connectedUserIds.includes(user.id));
  }, [allUsers, connectedUserIds]);
  
  // Auto-select first connected user (only on desktop, not when mobile back was pressed)
  useEffect(() => {
    if (!selectedUserId && connectedUsers.length > 0 && !mobileBackPressed) {
      // Only auto-select on larger screens
      const isDesktop = window.innerWidth >= 768;
      if (isDesktop) {
        setSelectedUserId(connectedUsers[0].id);
      }
    }
  }, [connectedUsers, selectedUserId, mobileBackPressed]);
  
  // Handle back button on mobile
  const handleMobileBack = () => {
    setMobileBackPressed(true);
    setSelectedUserId(null);
  };
  
  // Reset mobileBackPressed when a user is selected
  const handleSelectUser = (userId: string) => {
    setMobileBackPressed(false);
    setSelectedUserId(userId);
  };
  
  // Fetch messages for selected conversation
  const { data: messages = [] } = useConversation(currentUserId, selectedUserId || undefined);
  
  const activeUser = allUsers.find(u => u.id === selectedUserId);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedUserId || !currentUserId) return;

    // Safety Check: prevent external links
    if (messageInput.includes("http") || messageInput.includes(".com") || messageInput.includes("www")) {
      toast({
        variant: "destructive",
        title: "Safety Alert",
        description: "For your safety, sending external links is not permitted before meeting in person.",
      });
      return;
    }

    sendMessage.mutate(
      {
        senderId: currentUserId,
        receiverId: selectedUserId,
        content: messageInput.trim(),
      },
      {
        onSuccess: () => {
          setMessageInput("");
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to send message. Please try again.",
          });
        },
      }
    );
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
          <div className={`w-full md:w-80 border-r border-border flex flex-col bg-secondary/10 ${selectedUserId ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-4 border-b border-border">
              <h2 className="font-serif text-xl font-bold text-primary">Messages</h2>
            </div>
            
            <ScrollArea className="flex-1">
              <div className="flex flex-col">
                {connectedUsers.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <p className="text-sm">No connections yet.</p>
                    <p className="text-xs mt-2">Connect with members to start chatting!</p>
                  </div>
                ) : (
                  connectedUsers.map((user) => {
                    const userMessages = messages.filter(m => 
                      (m.senderId === user.id && m.receiverId === currentUserId) ||
                      (m.receiverId === user.id && m.senderId === currentUserId)
                    );
                    const lastMessage = userMessages[userMessages.length - 1];
                    const unreadCount = userMessages.filter(m => 
                      m.senderId === user.id && m.receiverId === currentUserId && !m.read
                    ).length;
                    
                    return (
                      <button
                        key={user.id}
                        onClick={() => handleSelectUser(user.id)}
                        className={`flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors text-left border-b border-border/50 ${
                          selectedUserId === user.id ? "bg-secondary/80" : ""
                        }`}
                        data-testid={`button-chat-${user.id}`}
                      >
                        <div className="relative">
                          <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                            <AvatarImage src={user.image || undefined} />
                            <AvatarFallback>{(user.name || "U")[0]}</AvatarFallback>
                          </Avatar>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-baseline mb-1">
                            <span className="font-bold text-sm text-primary truncate">{user.name}</span>
                            {lastMessage && (
                              <span className="text-[10px] text-muted-foreground">
                                {format(new Date(lastMessage.createdAt), 'h:mm a')}
                              </span>
                            )}
                          </div>
                          <p className={`text-xs truncate ${unreadCount > 0 ? "font-bold text-foreground" : "text-muted-foreground"}`}>
                            {lastMessage?.content || "Start a conversation..."}
                          </p>
                        </div>
                        {unreadCount > 0 && (
                          <div className="h-5 w-5 rounded-full bg-gold text-primary text-[10px] font-bold flex items-center justify-center">
                            {unreadCount}
                          </div>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </div>

          {/* Main Chat Area */}
          <div className={`flex-1 flex-col bg-white dark:bg-slate-950 relative ${selectedUserId ? 'flex' : 'hidden md:flex'}`}>
            
            {/* Chat Header */}
            {activeUser && (
              <div className="h-16 border-b border-border flex items-center justify-between px-4 md:px-6 bg-white/80 backdrop-blur-md z-10">
                <div className="flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="md:hidden text-muted-foreground hover:text-primary"
                    onClick={handleMobileBack}
                    data-testid="button-back-to-conversations"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                  <Link 
                    href={`/profile/${activeUser.id}`}
                    className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
                    data-testid="link-chat-user-profile"
                  >
                    <Avatar className="h-10 w-10 border border-border">
                      <AvatarImage src={activeUser.image || undefined} />
                      <AvatarFallback>{(activeUser.name || "U")[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-bold text-sm flex items-center gap-2">
                        {activeUser.name}
                        {activeUser.verified && <div className="text-emerald-500"><CheckCheck className="h-3 w-3" /></div>}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {activeUser.safetyRating} Safety Score
                      </p>
                    </div>
                  </Link>
                </div>
                
                <div className="flex items-center gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {activeConnection && !activeConnection.dateConfirmed && (
                        <DropdownMenuItem 
                          className="gap-2 text-emerald-600"
                          onClick={() => {
                            confirmDate.mutate(activeConnection.id, {
                              onSuccess: () => {
                                toast({
                                  title: "Date Confirmed!",
                                  description: "You can now leave a review for this person.",
                                });
                              },
                              onError: () => {
                                toast({
                                  variant: "destructive",
                                  title: "Error",
                                  description: "Failed to confirm date.",
                                });
                              },
                            });
                          }}
                          data-testid="button-confirm-date"
                        >
                          <CalendarCheck className="h-4 w-4" /> Confirm Date
                        </DropdownMenuItem>
                      )}
                      {activeConnection?.dateConfirmed && (
                        <DropdownMenuItem className="gap-2 text-emerald-600" disabled>
                          <CalendarCheck className="h-4 w-4" /> Date Confirmed ✓
                        </DropdownMenuItem>
                      )}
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
            )}

            {/* Safety Banner */}
            {activeUser && (
              <div className="bg-gold/10 px-4 py-2 flex items-center justify-center gap-2 text-xs font-medium text-primary/80 border-b border-gold/20">
                <ShieldAlert className="h-3 w-3" />
                <span>Safety Tip: Never share financial information or address details until you've met in person.</span>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-secondary/5" ref={scrollRef}>
              {!activeUser ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p>Select a conversation to start chatting</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p>No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderId === currentUserId;
                  return (
                    <div 
                      key={msg.id} 
                      className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                    >
                      <div 
                        className={`
                          max-w-[70%] px-4 py-3 rounded-2xl text-sm shadow-sm
                          ${isMe
                            ? "bg-primary text-primary-foreground rounded-tr-none" 
                            : "bg-white border border-border rounded-tl-none"
                          }
                        `}
                        data-testid={`message-${msg.id}`}
                      >
                        <p>{msg.content}</p>
                        <span className={`text-[10px] block mt-1 text-right ${
                          isMe ? "text-primary-foreground/60" : "text-muted-foreground"
                        }`}>
                          {format(new Date(msg.createdAt), 'h:mm a')}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input Area */}
            {activeUser && (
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
                      data-testid="input-message"
                    />
                  </div>
                  <Button 
                    size="icon" 
                    className="h-12 w-12 rounded-full bg-gold text-primary hover:bg-gold/90 shrink-0"
                    onClick={handleSendMessage}
                    data-testid="button-send-message"
                  >
                    <Send className="h-5 w-5 ml-0.5" />
                  </Button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
