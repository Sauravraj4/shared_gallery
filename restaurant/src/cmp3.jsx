import React, { useState, useEffect } from 'react';

const API = 'https://shared-gallery-1.onrender.com';

const Cmp3 = (props) => {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // Auth form state
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Upload & gallery state
  const [message, setMessage] = useState('');
  const [image, setImage] = useState(null);
  const [images, setImages] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);

  // Connections state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [requests, setRequests] = useState([]);
  const [connections, setConnections] = useState([]);

  const authHeaders = () => ({
    Authorization: `Bearer ${token}`,
  });

  const fetchGalleryData = async () => {
    if (!token) return;
    try {
      const [photosRes, reqRes, connRes] = await Promise.all([
        fetch(`${API}/api/photos`, { headers: authHeaders() }),
        fetch(`${API}/api/connections/requests`, { headers: authHeaders() }),
        fetch(`${API}/api/connections`, { headers: authHeaders() }),
      ]);
      if (photosRes.status === 401) {
        handleLogout();
        return;
      }
      const photosData = await photosRes.json();
      const reqData = await reqRes.json();
      const connData = await connRes.json();
      setImages(photosData.photos || []);
      setRequests(reqData.requests || []);
      setConnections(connData.connections || []);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  useEffect(() => {
    if (token) {
      fetchGalleryData();
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const body = isRegister ? { username, email, password } : { email, password };
      const res = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    } catch (error) {
      setAuthError('Server error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setImages([]);
    setRequests([]);
    setConnections([]);
    setSearchResults([]);
  };

  const sendData = async () => {
    if (!image) return;
    try {
      const formData = new FormData();
      formData.append('name', message);
      formData.append('image', image);
      const response = await fetch(`${API}/api/photos`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
      if (response.ok) {
        setMessage('');
        setImage(null);
        if (props.loadData) props.loadData();
        fetchGalleryData();
      }
    } catch (error) {
      console.error('Error', error);
    }
  };

  const deleteImage = async (id) => {
    try {
      const response = await fetch(`${API}/api/photos/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (response.ok) {
        fetchGalleryData();
        if (props.loadData) props.loadData();
      }
    } catch (error) {
      console.error('Error', error);
    }
  };

  const searchUsers = async () => {
    try {
      const res = await fetch(`${API}/api/users/search?q=${encodeURIComponent(searchQuery)}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      setSearchResults(data.users || []);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const sendConnectionRequest = async (recipientId) => {
    try {
      const res = await fetch(`${API}/api/connections/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ recipientId }),
      });
      if (res.ok) {
        searchUsers();
      }
    } catch (error) {
      console.error('Request error:', error);
    }
  };

  const respondToRequest = async (connectionId, status) => {
    try {
      const res = await fetch(`${API}/api/connections/${connectionId}/respond`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchGalleryData();
      }
    } catch (error) {
      console.error('Respond error:', error);
    }
  };

  if (!token) {
    return (
      <div className='min-h-screen bg-gray-100 flex items-center justify-center p-4 sm:p-6'>
        <div className='w-full max-w-md bg-white border border-gray-200 rounded-xl shadow-md p-6 sm:p-8 text-gray-800'>
          <div className='text-center mb-6'>
            <h2 className='text-2xl font-bold text-gray-900'>
              {isRegister ? 'Create Account' : 'Login'}
            </h2>
            <p className='text-gray-500 text-sm mt-1'>
              {isRegister
                ? 'Join to share photos with your connections'
                : 'Sign in to view your shared photo gallery'}
            </p>
          </div>

          {authError && (
            <div className='bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg mb-4 text-sm'>
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className='flex flex-col gap-4'>
            {isRegister && (
              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Username</label>
                <input
                  type='text'
                  placeholder='Enter username'
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className='w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500'
                  required
                />
              </div>
            )}
            <div>
              <label className='block text-xs font-medium text-gray-600 mb-1'>Email</label>
              <input
                type='email'
                placeholder='you@example.com'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className='w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500'
                required
              />
            </div>
            <div>
              <label className='block text-xs font-medium text-gray-600 mb-1'>Password</label>
              <input
                type='password'
                placeholder='Enter password'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className='w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500'
                required
              />
            </div>
            <button
              type='submit'
              className='mt-2 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition cursor-pointer'
            >
              {isRegister ? 'Register' : 'Login'}
            </button>
          </form>

          <div className='mt-5 text-center text-sm text-gray-600'>
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setAuthError('');
              }}
              className='text-blue-600 hover:text-blue-700 font-semibold underline cursor-pointer'
            >
              {isRegister ? 'Login' : 'Register'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-100 text-gray-800 p-3 sm:p-6'>
      {/* Top Bar */}
      <header className='max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3 sm:gap-4 mb-6 bg-white border border-gray-200 px-4 sm:px-6 py-3 sm:py-4 rounded-xl shadow-sm'>
        <div className='min-w-0'>
          <h1 className='text-xl sm:text-2xl font-bold text-gray-900'>
            Shared Photo Gallery
          </h1>
          <p className='text-xs text-gray-500 mt-0.5 break-all sm:break-normal'>
            Signed in as <span className='text-gray-900 font-semibold'>{user?.username}</span> ·{' '}
            <span className='bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200'>
              ID: {user?.userId}
            </span>{' '}
            · {user?.email}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className='bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer'
        >
          Logout
        </button>
      </header>

      <div className='max-w-7xl mx-auto flex flex-col lg:flex-row gap-6'>
        {/* Left Sidebar: Upload & Connections */}
        <aside className='w-full lg:w-96 flex flex-col gap-6 shrink-0'>
          {/* Upload Card */}
          <div className='bg-white border border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm'>
            <h2 className='text-lg font-semibold mb-4 text-gray-900'>Upload New Photo</h2>
            <div className='flex flex-col gap-4'>
              <div>
                <label htmlFor='name' className='block text-xs font-medium text-gray-600 mb-1'>
                  Photo Title
                </label>
                <input
                  id='name'
                  placeholder='Enter photo name...'
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className='w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500'
                />
              </div>

              <label
                htmlFor='fileInput'
                className='border-2 border-dashed border-gray-300 hover:border-blue-500 rounded-lg h-40 flex flex-col items-center justify-center cursor-pointer transition bg-gray-50 px-4 text-center'
              >
                <span className='text-sm font-medium text-blue-600'>
                  {image ? image.name : 'Click to choose an image'}
                </span>
                <span className='text-xs text-gray-400 mt-1'>PNG, JPG, WEBP supported</span>
              </label>
              <input
                id='fileInput'
                style={{ display: 'none' }}
                type='file'
                onChange={(e) => setImage(e.target.files[0])}
              />

              <button
                onClick={sendData}
                className='w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg transition cursor-pointer'
              >
                Upload to Gallery
              </button>
            </div>
          </div>

          {/* Connections & Search Card */}
          <div className='bg-white border border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm'>
            <h2 className='text-lg font-semibold mb-3 text-gray-900'>Find & Connect Users</h2>
            <div className='flex gap-2 mb-4'>
              <input
                type='text'
                placeholder='Search ID, username or email'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='min-w-0 flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500'
              />
              <button
                onClick={searchUsers}
                className='bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer'
              >
                Search
              </button>
            </div>

            {searchResults.length > 0 && (
              <div className='mb-5'>
                <h3 className='text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2'>
                  Search Results
                </h3>
                <div className='flex flex-col gap-2'>
                  {searchResults.map((u) => (
                    <div
                      key={u._id}
                      className='flex justify-between items-center bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg text-sm'
                    >
                      <div>
                        <span className='font-medium text-gray-900'>{u.username}</span>
                        <span className='ml-2 text-xs text-blue-600'>#{u.userId}</span>
                      </div>
                      {u.connectionStatus ? (
                        <span className='text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700 capitalize'>
                          {u.connectionStatus}
                        </span>
                      ) : (
                        <button
                          onClick={() => sendConnectionRequest(u._id)}
                          className='bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-xs font-medium cursor-pointer transition'
                        >
                          Connect
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className='mb-5'>
              <h3 className='text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2'>
                Pending Requests ({requests.length})
              </h3>
              {requests.length === 0 ? (
                <p className='text-xs text-gray-400'>No pending requests</p>
              ) : (
                <div className='flex flex-col gap-2'>
                  {requests.map((req) => (
                    <div
                      key={req._id}
                      className='flex justify-between items-center bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg text-sm'
                    >
                      <span className='text-gray-900 font-medium'>{req.requester?.username}</span>
                      <div className='flex gap-1.5'>
                        <button
                          onClick={() => respondToRequest(req._id, 'accepted')}
                          className='bg-green-600 hover:bg-green-700 text-white px-2.5 py-1 rounded text-xs cursor-pointer'
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => respondToRequest(req._id, 'rejected')}
                          className='bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 rounded text-xs cursor-pointer'
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className='text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2'>
                Connected Users ({connections.length})
              </h3>
              {connections.length === 0 ? (
                <p className='text-xs text-gray-400'>No connections yet</p>
              ) : (
                <div className='flex flex-col gap-2'>
                  {connections.map((conn) => {
                    const other = conn.requester?._id === user?.id ? conn.recipient : conn.requester;
                    return (
                      <div
                        key={conn._id}
                        className='flex items-center gap-2.5 bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg text-sm'
                      >
                        <div className='w-7 h-7 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-xs font-bold text-blue-700 uppercase'>
                          {other?.username?.[0] || '?'}
                        </div>
                        <div className='truncate'>
                          <p className='text-gray-900 font-medium leading-tight'>{other?.username}</p>
                          <p className='text-xs text-gray-500 truncate'>{other?.email}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main Gallery Area */}
        <main className='flex-1'>
          <div className='flex items-center justify-between mb-4'>
            <h2 className='text-xl font-bold text-gray-900'>Shared Gallery</h2>
            <span className='text-xs bg-white border border-gray-200 px-3 py-1 rounded-full text-gray-600'>
              {images.length} {images.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>

          {images.length === 0 ? (
            <div className='bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500'>
              No photos yet. Upload one or connect with friends to see their photos!
            </div>
          ) : (
            <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5'>
              {images.map(
                (item) =>
                  item.image && (
                    <div
                      key={item._id}
                      className='group bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col'
                    >
                      <div className='overflow-hidden h-64 bg-gray-100'>
                        <img
                          src={item.image}
                          alt={item.name || 'uploaded'}
                          onClick={() => setSelectedImage(item)}
                          className='w-full h-full object-cover cursor-pointer group-hover:scale-105 transition duration-300'
                        />
                      </div>
                      <div className='p-4 flex items-center justify-between gap-2'>
                        <div className='min-w-0'>
                          <h3 className='font-semibold text-gray-900 truncate'>
                            {item.name || 'Untitled'}
                          </h3>
                          <p className='text-xs text-gray-500 truncate'>
                            By <span className='text-blue-600'>{item.user?.username || 'Unknown'}</span>
                          </p>
                        </div>
                        {item.user?._id === user?.id && (
                          <button
                            onClick={() => deleteImage(item._id)}
                            className='shrink-0 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer'
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  )
              )}
            </div>
          )}
        </main>
      </div>

      {/* Fullscreen Image Lightbox */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className='fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-3 sm:p-6'
        >
          <div className='w-full max-w-5xl flex justify-between items-center mb-4'>
            <div className='text-white'>
              <h3 className='font-semibold text-lg'>{selectedImage.name || 'Untitled'}</h3>
              <p className='text-xs text-gray-300'>
                By {selectedImage.user?.username || 'Unknown'}
              </p>
            </div>
            <button
              onClick={() => setSelectedImage(null)}
              className='bg-white text-gray-900 px-4 py-1.5 rounded-lg text-sm font-medium cursor-pointer'
            >
              Close
            </button>
          </div>
          <img
            src={selectedImage.image}
            alt={selectedImage.name || 'uploaded'}
            onClick={(e) => e.stopPropagation()}
            className='max-w-full max-h-[82vh] object-contain rounded-lg shadow-xl'
          />
        </div>
      )}
    </div>
  );
};

export default Cmp3;
