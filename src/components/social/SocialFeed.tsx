import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getPostById, getPosts } from '../../services/social';
import { PostCard, type Post } from './PostCard';
import { PostDetailModal } from './PostDetailModal';
import { useAuth } from '../../hooks/useAuth';
import { useRouter } from '../../hooks/useRouter';
import { Loader2 } from 'lucide-react';

interface SocialFeedProps {
  refresh?: number;
}

export const SocialFeed: React.FC<SocialFeedProps> = ({ refresh = 0 }) => {
  const { user } = useAuth();
  const { search } = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const pushedPostHistoryRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const POSTS_PER_PAGE = 20;

  useEffect(() => {
    loadPosts(true);
  }, [user, refresh]);

  useEffect(() => {
    const postId = new URLSearchParams(search).get('post');

    if (!postId) {
      setSelectedPost(null);
      setDetailLoading(false);
      setDetailError('');
      pushedPostHistoryRef.current = false;
      return;
    }

    if (loading) return;

    const listedPost = posts.find((post) => post.id === postId);
    if (listedPost) {
      setSelectedPost(listedPost);
      setDetailLoading(false);
      setDetailError('');
      return;
    }

    let cancelled = false;
    setSelectedPost(null);
    setDetailLoading(true);
    setDetailError('');

    void getPostById(postId, user?.id).then(({ data, error: postError }) => {
      if (cancelled) return;

      if (postError || !data) {
        setDetailError('This post is unavailable or may have been removed.');
      } else {
        setSelectedPost(data as Post);
      }

      setDetailLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [loading, posts, search, user?.id]);

  const handleOpenPost = useCallback((post: Post) => {
    const currentPostId = new URLSearchParams(window.location.search).get('post');
    if (currentPostId !== post.id) {
      window.history.pushState(
        { socialPostModal: true },
        '',
        `/social?post=${encodeURIComponent(post.id)}`
      );
      pushedPostHistoryRef.current = true;
    }

    setDetailError('');
    setSelectedPost(post);
  }, []);

  const handleClosePost = useCallback(() => {
    setSelectedPost(null);
    setDetailLoading(false);
    setDetailError('');

    if (pushedPostHistoryRef.current) {
      pushedPostHistoryRef.current = false;
      window.history.back();
      return;
    }

    window.history.replaceState({}, '', '/social');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  const loadPosts = async (reset = false) => {
    if (reset) {
      setLoading(true);
      setOffset(0);
      setHasMore(true);
    } else {
      setLoadingMore(true);
    }

    setError('');

    try {
      const limit = user ? POSTS_PER_PAGE : 20;
      const currentOffset = reset ? 0 : offset;

      const { data, error: fetchError } = await getPosts(limit, currentOffset, user?.id);

      if (fetchError) {
        setError('Failed to load posts');
        console.error('Posts fetch error:', fetchError);
        return;
      }

      const newPosts = data || [];

      if (reset) {
        setPosts(newPosts);
      } else {
        setPosts(prev => [...prev, ...newPosts]);
      }

      setHasMore(newPosts.length === limit);
      if (!reset) {
        setOffset(currentOffset + newPosts.length);
      }
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('Posts loading error:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      loadPosts(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
        <p className="text-red-400">{error}</p>
        <button
          onClick={() => loadPosts(true)}
          className="mt-4 text-sm text-purple-400 hover:text-purple-300 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="bg-gradient-to-br from-purple-950/20 to-violet-950/20 border border-purple-500/20 rounded-xl p-12 text-center">
        <p className="text-slate-400 text-lg">No posts yet</p>
        <p className="text-slate-500 text-sm mt-2">
          Be the first to share something!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          onOpenPost={handleOpenPost}
        />
      ))}

      {user && hasMore && (
        <div className="flex justify-center pt-4">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600/20 to-violet-600/20 hover:from-purple-600/30 hover:to-violet-600/30 border border-purple-500/30 text-purple-300 px-6 py-3 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingMore ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading...
              </>
            ) : (
              'Load More'
            )}
          </button>
        </div>
      )}

      {!user && (
        <div className="bg-purple-600/10 border border-purple-500/20 rounded-xl p-6 text-center mt-6">
          <p className="text-purple-300 font-medium mb-2">
            Want to see more posts?
          </p>
          <p className="text-slate-400 text-sm">
            Log in to view all posts and interact with the community
          </p>
        </div>
      )}

      <PostDetailModal
        post={selectedPost}
        loading={detailLoading}
        error={detailError}
        onClose={handleClosePost}
      />
    </div>
  );
};
