'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

export interface Comment {
  id: string;
  author: string;
  role: string;
  avatar: string;
  text: string;
  timestamp: string;
}

interface CommentsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  comments: Comment[];
  entryId: string;
  onAddComment: (text: string) => Promise<void>;
  title?: string;
  loading?: boolean;
}

export function CommentsDialog({
  isOpen,
  onClose,
  comments,
  onAddComment,
  title = 'Comments',
  loading = false,
}: CommentsDialogProps) {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSend = async () => {
    if (!inputValue.trim()) return;

    setIsSubmitting(true);
    try {
      await onAddComment(inputValue);
      setInputValue('');
    } catch (err) {
      console.error('Error submitting comment:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSend();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6">
      <div className="relative w-full max-w-3xl h-[90vh] sm:h-[80vh] max-h-[800px] bg-white rounded-lg shadow-lg flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 shrink-0">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Comment Input */}
          <div className="p-4 sm:p-6 border-b border-gray-200 shrink-0">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Type your comment"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] text-sm sm:text-base"
                disabled={isSubmitting}
              />
              <button
                onClick={handleSend}
                disabled={isSubmitting || !inputValue.trim()}
                className="px-4 py-3 bg-[#4E99AD] hover:bg-[#4E99AD]/80 disabled:bg-gray-300 text-white font-medium rounded-md transition-colors text-sm sm:text-base"
              >
                {isSubmitting ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>

          {/* Comments List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {loading ? (
              <p className="text-center text-gray-500 py-8">Loading comments...</p>
            ) : comments.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No comments yet</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="flex gap-3 sm:gap-4">
                  <img
                    src={comment.avatar}
                    alt={comment.author}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex-shrink-0"
                  />
                  <div className="flex-1 bg-gray-50 rounded-lg p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm sm:text-base">{comment.author}</p>
                        <p className="text-xs text-gray-500">{comment.role}</p>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 sm:mt-0">{comment.timestamp}</p>
                    </div>
                    <p className="text-gray-700 text-sm">{comment.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}