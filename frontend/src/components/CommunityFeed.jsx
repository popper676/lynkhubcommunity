import { useState, useEffect, useCallback } from 'react';
import { postApi, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function CommunityFeed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const [commenting, setCommenting] = useState({});
  const [commentText, setCommentText] = useState({});
  const [liked, setLiked] = useState({});
  const [commentsExpanded, setCommentsExpanded] = useState({});
  const [commentsData, setCommentsData] = useState({});
  const [mediaFiles, setMediaFiles] = useState([]);

  const loadFeed = useCallback(() => {
    postApi.feed(50, 0).then((data) => {
      const list = data.results || [];
      setPosts(list);
      setLiked((prev) => {
        const next = { ...prev };
        list.forEach((p) => { next[p.id] = !!p.is_liked; });
        return next;
      });
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user) loadFeed();
    else setLoading(false);
  }, [user, loadFeed]);

  const handlePost = async (e) => {
    e.preventDefault();
    const content = newPost.trim();
    if ((!content && mediaFiles.length === 0) || posting) return;
    setPosting(true);
    try {
      const payload = {
        content: (content && content.trim()) ? content.trim() : 'Shared a post',
        post_type: 'TEXT',
      };
      const result = await postApi.create(payload);
      const postId = result?.id ?? result?.pk;
      if (!postId) {
        console.error('Post created but no ID returned:', result);
      }
      for (const file of mediaFiles) {
        if (postId) {
          const isVideo = file.type.startsWith('video/');
          await postApi.addMedia(postId, file, isVideo ? 'VIDEO' : 'IMAGE');
        }
      }
      setNewPost('');
      setMediaFiles([]);
      loadFeed();
    } catch (err) {
      console.error(err);
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (post) => {
    if (!user) return;
    const wasLiked = liked[post.id];
    try {
      const result = wasLiked
        ? await postApi.unlike(post.id)
        : await postApi.like(post.id);
      setLiked((prev) => ({ ...prev, [post.id]: !wasLiked }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, like_count: result?.count ?? p.like_count } : p
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (post) => {
    const content = (commentText[post.id] || '').trim();
    if (!content || commenting[post.id]) return;
    setCommenting((prev) => ({ ...prev, [post.id]: true }));
    try {
      const result = await postApi.comment(post.id, content);
      setCommentText((prev) => ({ ...prev, [post.id]: '' }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, comment_count: result?.count ?? p.comment_count + 1 } : p
        )
      );
      if (commentsExpanded[post.id]) {
        const newComment = {
          id: result?.id,
          content,
          user: { display_name: user?.display_name || user?.email || 'You' },
          created_at: new Date().toISOString(),
        };
        setCommentsData((prev) => ({
          ...prev,
          [post.id]: [...(prev[post.id] || []), newComment],
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCommenting((prev) => ({ ...prev, [post.id]: false }));
    }
  };

  const toggleComments = async (postId) => {
    const next = !commentsExpanded[postId];
    setCommentsExpanded((prev) => ({ ...prev, [postId]: next }));
    if (next && !commentsData[postId]) {
      try {
        const list = await postApi.getComments(postId);
        setCommentsData((prev) => ({ ...prev, [postId]: list }));
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) return <div className="container"><p className="feed-loading">Loading feed...</p></div>;
  if (!user) return <div className="container"><p className="feed-empty">Login to see your community feed.</p></div>;

  return (
    <div className="feed-container">
      <form className="post-composer card-reveal" onSubmit={handlePost}>
        <textarea
          placeholder="What's on your mind? Share with your communities..."
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
          rows={3}
          className="post-input"
        />
        <div className="post-composer-actions">
          <label className="btn-media-upload">
            📷 Image / 🎬 Video
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={(e) => setMediaFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
              style={{ display: 'none' }}
            />
          </label>
          {mediaFiles.length > 0 && (
            <span className="media-files-count">{mediaFiles.length} file(s) selected</span>
          )}
          <button type="submit" className="btn-primary" disabled={posting || (!newPost.trim() && mediaFiles.length === 0)}>
            {posting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>

      <div className="posts-list">
        {posts.length === 0 && <p className="feed-empty">No posts yet. Join communities to see their posts!</p>}
        {posts.map((p) => (
          <article key={p.id} className="post-card card-reveal">
            <div className="post-header">
              <div className="post-author">
                <div className="author-avatar">👤</div>
                <div className="author-info">
                  <h4>{p.author?.display_name || p.author?.email || 'User'}</h4>
                  <span className="post-time">{p.community_name || 'General'}</span>
                </div>
              </div>
              <span className="post-badge">{p.post_type || 'TEXT'}</span>
            </div>
            <div className="post-body">
              <p>{p.content}</p>
              {p.media?.length > 0 && (
                <div className="post-media">
                  {p.media.map((m) => {
                    const src = resolveMediaUrl(m.file);
                    return m.media_type === 'IMAGE' ? (
                      <img key={m.id} src={src} alt="" className="post-media-img" />
                    ) : (
                      <video key={m.id} src={src} controls className="post-media-video" />
                    );
                  })}
                </div>
              )}
            </div>
            <div className="post-footer">
              <button
                type="button"
                className={`post-action ${liked[p.id] ? 'liked' : ''}`}
                onClick={() => handleLike(p)}
              >
                ❤️ {p.like_count ?? 0}
              </button>
              <button
                type="button"
                className="post-action"
                onClick={() => toggleComments(p.id)}
              >
                💬 {p.comment_count ?? 0} Comments
              </button>
              {commentsExpanded[p.id] && (
                <div className="comments-list">
                  {commentsData[p.id] === undefined ? (
                    <p className="comments-loading">Loading comments...</p>
                  ) : (commentsData[p.id] || []).length === 0 ? (
                    <p className="comments-empty">No comments yet.</p>
                  ) : (
                    (commentsData[p.id] || []).map((c) => (
                      <div key={c.id} className="comment-item">
                        <strong>{c.user?.display_name || c.user?.email || 'User'}</strong>
                        <span>{c.content}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
              <div className="comment-box">
                <input
                  type="text"
                  placeholder="Add a comment..."
                  value={commentText[p.id] || ''}
                  onChange={(e) => setCommentText((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && handleComment(p)}
                  className="comment-input"
                />
                <button
                  type="button"
                  className="btn-comment"
                  onClick={() => handleComment(p)}
                  disabled={commenting[p.id] || !(commentText[p.id] || '').trim()}
                >
                  {commenting[p.id] ? '...' : 'Reply'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
