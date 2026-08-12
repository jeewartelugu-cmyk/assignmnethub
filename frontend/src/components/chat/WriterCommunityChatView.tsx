import React, { useState, useEffect, useRef } from 'react';
import { User, WriterCommunityChatMessage, AttachmentFile } from '../../../../shared/types';
import { Send, Paperclip, Pin, Reply, Search, Download, FileText, Image as ImageIcon, Shield, MessageSquare, UserCheck, X } from 'lucide-react';
import { io } from 'socket.io-client';

interface WriterCommunityChatViewProps {
  currentUser: User;
}

export const WriterCommunityChatView: React.FC<WriterCommunityChatViewProps> = ({ currentUser }) => {
  const [messages, setMessages] = useState<WriterCommunityChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [replyTo, setReplyTo] = useState<{ messageId: string; senderName: string; text: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const uId = currentUser?._id || currentUser?.id;
    if (uId) headers['x-user-id'] = uId;
    if (currentUser?.email) headers['x-user-email'] = currentUser.email;
    if (currentUser?.role) headers['x-user-role'] = currentUser.role;
    return headers;
  };

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/v1/chat/writer-community', { headers: getHeaders(), credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (e) {
      console.error("Error fetching writer community chat messages:", e);
    }
  };

  useEffect(() => {
    fetchMessages();

    const socket = io('/', { transports: ['websocket', 'polling'] });
    socket.emit('join:room', 'writer_community');

    socket.on('new_writer_community_message', (newMsg: WriterCommunityChatMessage) => {
      setMessages(prev => [...prev, newMsg]);
    });

    socket.on('message_pinned', ({ messageId, isPinned, pinnedBy }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, isPinned, pinnedBy } : m));
    });

    return () => {
      socket.emit('leave:room', 'writer_community');
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const uploadedList: AttachmentFile[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      
      // THIS IS THE FIX: You must append BOTH the file and the fileName
      formData.append('file', file);
      formData.append('fileName', file.name); 

      try {
        const token = localStorage.getItem('token');
        const headers: any = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch('/api/v1/upload', {
          method: 'POST',
          headers,
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          uploadedList.push({
            id: `att_${Date.now()}_${i}`,
            name: file.name,
            url: data.url || data.filePath || '',
            size: file.size,
            mimeType: file.type || 'application/octet-stream'
          });
        }
      } catch (err) {
        console.error("File upload failed:", err);
      }
    }

    setAttachments(prev => [...prev, ...uploadedList]);
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && attachments.length === 0) return;

    const payload = {
      text: inputText,
      attachments,
      replyTo: replyTo || undefined
    };

    try {
      const res = await fetch('/api/v1/chat/writer-community', {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setInputText('');
        setAttachments([]);
        setReplyTo(null);
        fetchMessages();
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const handleTogglePin = async (messageId: string) => {
    if (currentUser.role !== 'DBA') return;
    try {
      await fetch(`/api/v1/chat/writer-community/${messageId}/pin`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include'
      });
      fetchMessages();
    } catch (err) {
      console.error("Failed to toggle pin:", err);
    }
  };

  const pinnedMessages = messages.filter(m => m.isPinned);
  const filteredMessages = messages.filter(m => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      m.text.toLowerCase().includes(q) ||
      m.senderName.toLowerCase().includes(q) ||
      (m.writerId && m.writerId.toLowerCase().includes(q))
    );
  });

  const renderFilePreview = (file: AttachmentFile) => {
    const isImage = file.mimeType.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
    if (isImage) {
      return (
        <div key={file.id} className="mt-2 rounded-lg overflow-hidden border border-slate-700 max-w-xs">
          <img src={file.url} alt={file.name} className="w-full max-h-48 object-cover cursor-pointer" onClick={() => window.open(file.url, '_blank')} />
          <div className="p-1 bg-slate-900/80 text-[10px] text-slate-300 flex justify-between items-center">
            <span className="truncate max-w-[180px]">{file.name}</span>
            <a href={file.url} download={file.name} target="_blank" rel="noreferrer" className="text-blue-400 p-1"><Download className="w-3.5 h-3.5" /></a>
          </div>
        </div>
      );
    }
    return (
      <div key={file.id} className="mt-2 flex items-center gap-2 p-2 rounded bg-slate-800 border border-slate-700 max-w-xs">
        <FileText className="w-4 h-4 text-blue-400 shrink-0" />
        <span className="text-xs text-slate-200 truncate flex-1">{file.name}</span>
        <a href={file.url} download={file.name} target="_blank" rel="noreferrer" className="text-slate-300 hover:text-white"><Download className="w-3.5 h-3.5" /></a>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[700px] bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              Writer Community Chat
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                All Approved Writers & DBAs
              </span>
            </h2>
            <p className="text-xs text-slate-400">Collaborate, ask questions, share notes and announcements</p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input 
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search messages or Writer IDs..."
            className="pl-9 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-64"
          />
        </div>
      </div>

      {/* Pinned Messages Banner */}
      {pinnedMessages.length > 0 && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2 overflow-x-auto">
          <Pin className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs font-bold text-amber-300 shrink-0">Pinned ({pinnedMessages.length}):</span>
          {pinnedMessages.map(pm => (
            <span key={pm.id} className="text-xs text-amber-200 truncate bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30 max-w-xs">
              <strong>{pm.senderName}:</strong> {pm.text}
            </span>
          ))}
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 no-scrollbar">
        {filteredMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
            <MessageSquare className="w-10 h-10 mb-2 text-slate-600" />
            <p className="text-sm font-semibold text-slate-400">No community messages found.</p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isMe = msg.senderId === (currentUser.id || currentUser._id);
            const isDBASender = msg.senderRole === 'DBA';

            return (
              <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  isDBASender ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
                }`}>
                  {msg.senderName ? msg.senderName.charAt(0).toUpperCase() : 'W'}
                </div>

                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-lg`}>
                  {/* Sender Header */}
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-200">{msg.senderName}</span>
                    {msg.writerId && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                        {msg.writerId}
                      </span>
                    )}
                    <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                      isDBASender ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    }`}>
                      {msg.senderRole}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {currentUser.role === 'DBA' && (
                      <button onClick={() => handleTogglePin(msg.id)} title={msg.isPinned ? "Unpin message" : "Pin message"} className="text-slate-400 hover:text-amber-400 ml-1">
                        <Pin className={`w-3.5 h-3.5 ${msg.isPinned ? 'text-amber-400 fill-amber-400' : ''}`} />
                      </button>
                    )}
                  </div>

                  {/* Message Bubble */}
                  <div className={`p-3.5 rounded-2xl shadow-lg relative group ${
                    isMe 
                      ? 'bg-blue-600 text-white rounded-tr-none' 
                      : isDBASender 
                        ? 'bg-slate-900 border border-emerald-500/40 text-slate-100 rounded-tl-none'
                        : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-tl-none'
                  }`}>
                    {/* Reply To Block */}
                    {msg.replyTo && (
                      <div className="mb-2 p-2 rounded bg-slate-950/60 border-l-2 border-blue-400 text-[11px] text-slate-300">
                        <span className="font-bold text-blue-300">Replying to {msg.replyTo.senderName}:</span>
                        <p className="truncate italic text-slate-400">{msg.replyTo.text}</p>
                      </div>
                    )}

                    {msg.text && <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.text}</p>}

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="space-y-1.5 mt-1">
                        {msg.attachments.map(att => renderFilePreview(att))}
                      </div>
                    )}

                    {/* Quick Reply Button */}
                    <button 
                      onClick={() => setReplyTo({ messageId: msg.id, senderName: msg.senderName, text: msg.text || 'Attachment' })}
                      className="absolute -right-7 top-2 opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-white transition-opacity"
                      title="Reply"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Snippet Banner */}
      {replyTo && (
        <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Reply className="w-3.5 h-3.5 text-blue-400" />
            <span>Replying to <strong>{replyTo.senderName}</strong>: <span className="italic text-slate-400 truncate max-w-md">{replyTo.text}</span></span>
          </div>
          <button onClick={() => setReplyTo(null)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Attachments Pending Banner */}
      {attachments.length > 0 && (
        <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-semibold text-slate-400">Attached:</span>
          {attachments.map((att, idx) => (
            <span key={idx} className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-200 flex items-center gap-1">
              {att.name}
              <button type="button" onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-red-400 ml-1">×</button>
            </span>
          ))}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSendMessage} className="p-3.5 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          multiple 
          className="hidden" 
        />
        <button 
          type="button" 
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="p-2.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors disabled:opacity-50"
          title="Attach files (PDF, DOCX, ZIP, Images, Samples, etc.)"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        <input 
          type="text" 
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          placeholder="Share notes, sample files, announcements, or ask questions..." 
          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
        />

        <button 
          type="submit" 
          disabled={isUploading || (!inputText.trim() && attachments.length === 0)}
          className="p-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-40 transition-colors shadow-lg flex items-center justify-center"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

export default WriterCommunityChatView;
