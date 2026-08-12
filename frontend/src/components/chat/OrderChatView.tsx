import React, { useState, useEffect, useRef } from 'react';
import { User, Order, OrderChatMessage, AttachmentFile } from '../../../../shared/types';
import { Send, Paperclip, FileText, Image as ImageIcon, Download, CheckCircle, Shield, FileArchive, FileSpreadsheet } from 'lucide-react';
import { io } from 'socket.io-client';

interface OrderChatViewProps {
  order: Order;
  currentUser: User;
}

export const OrderChatView: React.FC<OrderChatViewProps> = ({ order, currentUser }) => {
  const [messages, setMessages] = useState<OrderChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [isDeliveryFile, setIsDeliveryFile] = useState(false);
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
      const res = await fetch(`/api/v1/chat/order/${order.id}`, { headers: getHeaders(), credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (e) {
      console.error("Error fetching order chat messages:", e);
    }
  };

  useEffect(() => {
    fetchMessages();

    // Socket IO connection
    const socket = io('/', { transports: ['websocket', 'polling'] });
    socket.emit('join:room', `order:${order.id}`);

    socket.on('new_order_message', (newMsg: OrderChatMessage) => {
      if (newMsg.orderId === order.id) {
        setMessages(prev => [...prev, newMsg]);
      }
    });

    return () => {
      socket.emit('leave:room', `order:${order.id}`);
      socket.disconnect();
    };
  }, [order.id]);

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
      formData.append('file', file);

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
      isDeliveryFile: isDeliveryFile || order.deliveryMethod === 'Website Chat'
    };

    try {
      const res = await fetch(`/api/v1/chat/order/${order.id}`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setInputText('');
        setAttachments([]);
        setIsDeliveryFile(false);
        fetchMessages();
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const renderFilePreview = (file: AttachmentFile) => {
    const isImage = file.mimeType.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
    const isPdf = file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isZip = /\.(zip|rar|7z)$/i.test(file.name);
    const isSpreadsheet = /\.(xls|xlsx|csv)$/i.test(file.name);

    if (isImage) {
      return (
        <div key={file.id} className="mt-2 rounded-lg overflow-hidden border border-slate-700 max-w-xs">
          <img src={file.url} alt={file.name} className="w-full max-h-48 object-cover cursor-pointer hover:opacity-90" onClick={() => window.open(file.url, '_blank')} />
          <div className="p-1.5 bg-slate-900/80 text-[11px] text-slate-300 flex justify-between items-center">
            <span className="truncate max-w-[180px]">{file.name}</span>
            <a href={file.url} download={file.name} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300 p-1">
              <Download className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      );
    }

    return (
      <div key={file.id} className="mt-2 flex items-center gap-3 p-2.5 rounded-lg bg-slate-800/80 border border-slate-700 max-w-sm">
        <div className="p-2 rounded bg-slate-700/50 text-blue-400 shrink-0">
          {isPdf && <FileText className="w-5 h-5 text-red-400" />}
          {isZip && <FileArchive className="w-5 h-5 text-yellow-400" />}
          {isSpreadsheet && <FileSpreadsheet className="w-5 h-5 text-emerald-400" />}
          {!isPdf && !isZip && !isSpreadsheet && <FileText className="w-5 h-5 text-blue-400" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-200 truncate">{file.name}</p>
          <p className="text-[10px] text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
        </div>
        <a href={file.url} download={file.name} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-slate-700 text-slate-300 hover:text-white transition-colors">
          <Download className="w-4 h-4" />
        </a>
      </div>
    );
  };

  const isWebsiteChatDelivery = order.deliveryMethod === 'Website Chat';

  return (
    <div className="flex flex-col h-[550px] bg-slate-900/90 rounded-xl border border-slate-800 shadow-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 bg-slate-800/80 border-b border-slate-700/60 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              Order #{order.id} Chat
              {isWebsiteChatDelivery && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  Website Chat Delivery Enabled
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400">Private communication between Customer, Writer & DBA</p>
          </div>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 no-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
            <Paperclip className="w-8 h-8 mb-2 opacity-50 text-slate-400" />
            <p className="text-sm font-medium text-slate-400">No messages yet in this order chat.</p>
            <p className="text-xs text-slate-500 mt-1">Start chatting or attach files below.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === (currentUser.id || currentUser._id);
            const roleBadgeColor = 
              msg.senderRole === 'CUSTOMER' ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' :
              msg.senderRole === 'WRITER' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
              'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';

            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-slate-300">{msg.senderName}</span>
                  {msg.writerId && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                      {msg.writerId}
                    </span>
                  )}
                  <span className={`text-[10px] px-1.5 py-0.2 rounded border font-bold uppercase ${roleBadgeColor}`}>
                    {msg.senderRole}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className={`p-3.5 rounded-2xl max-w-md shadow-md ${
                  isMe 
                    ? 'bg-blue-600 text-white rounded-tr-none' 
                    : 'bg-slate-800 text-slate-100 border border-slate-700/60 rounded-tl-none'
                }`}>
                  {msg.text && <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.text}</p>}

                  {msg.isDeliveryFile && (
                    <div className="mt-2 p-1.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold flex items-center gap-1.5 border border-emerald-500/30">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Official Delivered Assignment File
                    </div>
                  )}

                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="space-y-1.5 mt-1">
                      {msg.attachments.map(att => renderFilePreview(att))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Attachments Pending Banner */}
      {attachments.length > 0 && (
        <div className="px-4 py-2 bg-slate-800 border-t border-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-semibold text-slate-400">Attached:</span>
            {attachments.map((att, idx) => (
              <span key={idx} className="text-xs px-2 py-0.5 rounded bg-slate-700 text-slate-200 flex items-center gap-1">
                {att.name}
                <button type="button" onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-red-400 ml-1">×</button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSendMessage} className="p-3 bg-slate-800/90 border-t border-slate-700/60 flex items-center gap-2">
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
          className="p-2.5 rounded-lg bg-slate-700/60 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors disabled:opacity-50"
          title="Attach files (PDF, DOCX, ZIP, Images, etc.)"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        {(currentUser.role === 'WRITER' || currentUser.role === 'DBA') && isWebsiteChatDelivery && (
          <label className="flex items-center gap-1.5 text-xs text-emerald-400 cursor-pointer select-none px-2 py-1 bg-emerald-500/10 rounded border border-emerald-500/20">
            <input 
              type="checkbox" 
              checked={isDeliveryFile} 
              onChange={e => setIsDeliveryFile(e.target.checked)}
              className="rounded bg-slate-800 border-slate-600 text-emerald-500 focus:ring-0" 
            />
            Delivered Work
          </label>
        )}

        <input 
          type="text" 
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          placeholder="Type your message or attach files..." 
          className="flex-1 bg-slate-900/80 border border-slate-700/60 rounded-lg px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
        />

        <button 
          type="submit" 
          disabled={isUploading || (!inputText.trim() && attachments.length === 0)}
          className="p-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-40 transition-colors shadow-md flex items-center justify-center"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

export default OrderChatView;
