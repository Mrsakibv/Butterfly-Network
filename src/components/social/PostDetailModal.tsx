import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, X } from 'lucide-react';
import { PostCard, type Post } from './PostCard';

interface PostDetailModalProps {
  post: Post | null;
  loading: boolean;
  error: string;
  onClose: () => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  loading,
  error,
  onClose,
}) => {
  const isOpen = Boolean(post || loading || error);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:items-center sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-detail-title"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-purple-300/20 bg-[#090712] shadow-[0_30px_120px_rgba(0,0,0,0.75)]"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0b0814]/95 px-5 py-3 backdrop-blur-xl">
              <div>
                <h2 id="post-detail-title" className="text-sm font-bold text-white">
                  Post
                </h2>
                <p className="text-[11px] text-slate-500">Community conversation</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close post"
                className="rounded-full border border-white/10 bg-white/[0.04] p-2 text-slate-400 transition hover:border-purple-300/30 hover:bg-purple-500/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loading ? (
              <div role="status" className="flex items-center justify-center gap-3 p-12 text-sm text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-purple-300" />
                Loading post...
              </div>
            ) : error ? (
              <p role="alert" className="p-8 text-center text-sm text-slate-300">
                {error}
              </p>
            ) : post ? (
              <PostCard post={post} isDetailView onPostDeleted={onClose} />
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
