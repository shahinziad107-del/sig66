import React from 'react';
import { User, Sparkles, Copy, Check } from 'lucide-react';
import { Role, Message } from '../types';

interface MessageBubbleProps {
  message: Message;
}

// Simple markdown parser for the demo to avoid heavy dependencies
// In a real app, use 'react-markdown'
const formatContent = (text: string) => {
  // Split code blocks
  const parts = text.split(/(```[\s\S]*?```)/g);
  
  return parts.map((part, index) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      // Code block
      const content = part.slice(3, -3).replace(/^[a-z]+\n/, ''); // remove lang tag loosely
      return (
        <pre key={index} className="bg-gray-900 text-gray-200 p-3 rounded-md my-2 overflow-x-auto text-sm border border-gray-700">
          <code>{content}</code>
        </pre>
      );
    }
    
    // Basic formatting for bold/italic/paragraphs
    // Replace **text** with bold
    const paragraphs = part.split('\n\n').filter(p => p.trim());
    
    return (
      <div key={index}>
        {paragraphs.map((p, pIdx) => {
          // Simple bold parser
          const segments = p.split(/(\*\*.*?\*\*)/g);
          return (
            <p key={pIdx} className="mb-2 leading-relaxed">
              {segments.map((seg, sIdx) => {
                if (seg.startsWith('**') && seg.endsWith('**')) {
                  return <strong key={sIdx} className="text-white font-bold">{seg.slice(2, -2)}</strong>;
                }
                return seg;
              })}
            </p>
          );
        })}
      </div>
    );
  });
};

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === Role.USER;
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex gap-4 md:gap-6 w-full mx-auto max-w-3xl p-4 md:p-6 ${isUser ? '' : 'bg-gray-900/30'}`}>
      <div className="flex-shrink-0 flex flex-col relative items-end">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
          isUser 
            ? 'bg-gray-700 text-gray-200' 
            : 'bg-gradient-to-br from-primary-600 to-purple-600 text-white shadow-lg shadow-primary-900/20'
        }`}>
          {isUser ? <User size={18} /> : <Sparkles size={18} />}
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium text-gray-400">
            {isUser ? 'You' : 'Nova AI'}
          </span>
          {!isUser && !message.isStreaming && (
            <button 
              onClick={handleCopy}
              className="text-gray-500 hover:text-gray-300 transition-colors p-1 rounded"
              title="Copy response"
            >
              {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
            </button>
          )}
        </div>

        <div className={`prose prose-invert max-w-none text-gray-300 ${message.error ? 'text-red-400' : ''}`}>
          {formatContent(message.content)}
          {message.isStreaming && (
            <span className="inline-block w-2 h-4 ml-1 align-middle bg-primary-500 animate-pulse"></span>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;