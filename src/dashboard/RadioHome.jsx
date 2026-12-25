import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { AuthContext } from "../auth/AuthContext";
import { signOut } from "../firebase";
import radioLogo from "../assets/RadioHeaven_Logo.jpeg";
import "./RadioHome.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const localAudioFiles = import.meta.glob("../assets/songs/*.mp3", { eager: true, query: "?url", import: "default" });

function findLocalAudio(title) {
  const expectedTitle = title?.trim().toLocaleLowerCase();
  if (!expectedTitle) return null;

  const match = Object.entries(localAudioFiles).find(([path]) => {
    const fileName = path.split("/").at(-1).replace(/\.mp3$/i, "");
    return fileName.toLocaleLowerCase() === expectedTitle;
  });
  return match?.[1] || null;
}

async function apiRequest(user, path, options = {}) {
  const token = user ? await user.getIdToken() : null;
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) {
    const error = new Error(`Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  if (response.status === 204) return null;
  return response.json();
}

function listFrom(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.content)) return value.content;
  return value ? [value] : [];
}

function Icon({ name, size = 20 }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
    compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
    artist: <><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8m2 3a6 6 0 0 1 4 6" /></>,
    album: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="12" cy="12" r="4" /><path d="M12 8v8" /></>,
    library: <><path d="M4 5h16M4 10h16M4 15h10M4 20h10" /><path d="m18 15 3 2.5-3 2.5" /></>,
    sermon: <><path d="M12 3v18M5 8h14M7 8v3a5 5 0 0 0 10 0V8" /><path d="M5 21h14" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    play: <path d="m8 5 12 7-12 7V5Z" />,
    pause: <><path d="M8 5h3v14H8zM15 5h3v14h-3z" /></>,
    heart: <path d="M20.8 8.8c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
    collapse: <><path d="m15 18-6-6 6-6" /><path d="M20 4v16" /></>,
    community: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  };

  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Artwork({ src, title, className = "" }) {
  return src ? (
    <img className={`artwork ${className}`} src={src} alt={`${title || "Music"} artwork`} loading="lazy" />
  ) : (
    <div className={`artwork artwork-placeholder ${className}`} aria-label={`${title || "Music"} artwork`}>
      <span>{(title || "RH").trim().slice(0, 2).toUpperCase()}</span><i />
    </div>
  );
}

function TrackRow({ track, index, active, isPlaying, favorite, onPlay, onSelectTrack, onFavorite, playlists, onAddToPlaylist }) {
  const artist = (track.artistNames || []).join(", ") || track.artist || "Unknown artist";
  const cover = track.coverImageUrl || track.coverImageURL || track.albumCoverUrl;
  const duration = track.durationSeconds ?? track.lengthInSeconds;

  return (
    <div className={`track-row ${active ? "track-row-active" : ""}`}>
      <button type="button" className="track-index" aria-label={`${active && isPlaying ? "Pause" : "Play"} ${track.title}`} onClick={() => onPlay(track)}>
        {active && isPlaying ? <Icon name="pause" size={17} /> : <><span className="track-number">{String(index + 1).padStart(2, "0")}</span><Icon name="play" size={16} /></>}
      </button>
      <Artwork src={cover} title={track.title} className="track-art" />
      <button type="button" className="track-copy" onClick={() => onSelectTrack(track)}><strong>{track.title || "Untitled track"}</strong><span>{artist}</span></button>
      <span className="track-album">{track.albumTitle || track.album || "Single"}</span>
      <span className="track-duration">{Number.isFinite(duration) ? `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}` : "--:--"}</span>
      <div className="track-actions">
        {playlists.length > 0 && <select aria-label={`Add ${track.title} to playlist`} defaultValue="" onChange={event => {
          if (event.target.value) onAddToPlaylist(event.target.value, track);
          event.target.value = "";
        }}><option value="">Add to playlist</option>{playlists.map(playlist => <option key={playlist.id} value={playlist.id}>{playlist.name}</option>)}</select>}
        <button className={`icon-button ${favorite ? "is-favorite" : ""}`} title={favorite ? "Remove from favorites" : "Add to favorites"} aria-label={favorite ? "Remove from favorites" : "Add to favorites"} onClick={() => onFavorite(track)}><Icon name="heart" size={18} /></button>
      </div>
    </div>
  );
}

function MusicShelf({ title, eyebrow, items, type = "track", onTrackPlay, onAlbumClick, onArtistClick }) {
  if (!items?.length) return null;
  return (
    <section className="shelf">
      <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div></div>
      <div className="shelf-grid">{items.map((item, index) => {
        const itemTitle = item.title || item.name || "Untitled";
        const image = item.coverImageUrl || item.coverImageURL || item.imageUrl;
        const choose = type === "album" ? () => onAlbumClick(item) : type === "artist" ? () => onArtistClick(item) : () => onTrackPlay(item);
        return <button className="media-card" key={`${item.id ?? itemTitle}-${index}`} onClick={choose}>
          <span className="media-art-wrap"><Artwork src={image} title={itemTitle} /><span className="card-play"><Icon name="play" /></span></span>
          <strong>{itemTitle}</strong>
          <span>{type === "album" ? (item.artist || item.releaseYear || "Album") : type === "artist" ? "Artist" : ((item.artistNames || []).join(", ") || item.artist || item.albumTitle || "Track")}</span>
        </button>;
      })}</div>
    </section>
  );
}

export default function RadioHome() {
  const { user, backendProfile } = useContext(AuthContext);
  const [view, setView] = useState("home");
  const [theme, setTheme] = useState(() => localStorage.getItem("radioheaven-theme") || "dark");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tracks, setTracks] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [featuredAlbums, setFeaturedAlbums] = useState([]);
  const [artists, setArtists] = useState([]);
  const [sermons, setSermons] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [favorites, setFavorites] = useState(new Set());
  const [history, setHistory] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [detail, setDetail] = useState(null);
  const [detailTracks, setDetailTracks] = useState([]);
  const [detailAlbums, setDetailAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [currentTrack, setCurrentTrack] = useState(null);
  const [playbackUrl, setPlaybackUrl] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [showPlaylistForm, setShowPlaylistForm] = useState(false);
  const [playlistName, setPlaylistName] = useState("");
  const [uploadingSong, setUploadingSong] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const audioRef = useRef(null);
  const startedAtRef = useRef(null);
  const isAdmin = backendProfile?.role?.toUpperCase() === "ADMIN";

  useEffect(() => {
    localStorage.setItem("radioheaven-theme", theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    async function loadDiscovery() {
      setLoading(true);
      setError("");
      const endpoints = [
        ["tracks", "/api/public/tracks?page=0&size=40"],
        ["trending", "/api/public/trending?period=week&page=0&size=10"],
        ["recommendations", "/api/recommendations?limit=10"],
        ["albums", "/api/public/albums?page=0&size=30"],
        ["featuredAlbums", "/api/public/albums/featured"],
        ["artists", "/api/public/artists?page=0&size=12"],
        ["sermons", "/api/public/sermons?page=0&size=10"],
        ["playlists", "/api/playlists"],
        ["favorites", "/api/favorites"],
        ["history", "/api/me/listening-history?page=0&size=20"],
      ];
      const responses = await Promise.allSettled(endpoints.map(([, path]) => apiRequest(user, path)));
      if (!active) return;
      const values = Object.fromEntries(endpoints.map(([key], index) => [key, responses[index]]));
      const resolve = key => values[key].status === "fulfilled" ? values[key].value : null;
      setTracks(listFrom(resolve("tracks")));
      setTrending(listFrom(resolve("trending")));
      setRecommendations(listFrom(resolve("recommendations")));
      setAlbums(listFrom(resolve("albums")));
      setFeaturedAlbums(listFrom(resolve("featuredAlbums")));
      setArtists(listFrom(resolve("artists")));
      setSermons(listFrom(resolve("sermons")));
      setPlaylists(listFrom(resolve("playlists")));
      setFavorites(new Set(listFrom(resolve("favorites")).filter(item => item.mediaType === "TRACK" || item.mediaType === "SONG").map(item => String(item.mediaId))));
      setHistory(listFrom(resolve("history")));
      if (values.tracks.status === "rejected") setError(`Could not load music catalog: ${values.tracks.reason.message}`);
      setLoading(false);
    }
    loadDiscovery();
    return () => { active = false; };
  }, [user]);

  const favoriteTracks = useMemo(() => tracks.filter(track => favorites.has(String(track.id)) || track.isFavorite), [tracks, favorites]);
  const activeTrackId = currentTrack?.id;

  async function search(event) {
    event?.preventDefault();
    setView("search");
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest(user, `/api/public/tracks/search?q=${encodeURIComponent(searchText.trim())}&page=0&size=30`);
      setSearchResults(listFrom(result));
    } catch (requestError) {
      setError(`Search failed: ${requestError.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function playTrack(track) {
    setError("");
    setNotice("");
    try {
      let url = track.audioUrl || track.fileUrl;
      if (track.type !== "SERMON") {
        try {
          url = (await apiRequest(user, `/api/tracks/${track.id}/playback`))?.url;
        } catch (requestError) {
          const localUrl = requestError.status === 404 ? findLocalAudio(track.title) : null;
          if (!localUrl) throw requestError;
          url = localUrl;
          setNotice("Using the local audio copy. Configure this track's S3 storage key for cloud playback.");
        }
      }
      if (!url) throw new Error("The API did not return a playable audio URL.");
      setCurrentTrack(track);
      setPlaybackUrl(url);
      setIsPlaying(true);
      startedAtRef.current = new Date().toISOString();
    } catch (requestError) {
      setError(`Could not start playback: ${requestError.message}`);
    }
  }

  function togglePlayback(track) {
    const sameTrack = currentTrack
      && String(currentTrack.id) === String(track.id)
      && (currentTrack.type || "TRACK") === (track.type || "TRACK");

    if (!sameTrack) {
      playTrack(track);
      return;
    }

    if (audioRef.current?.paused) {
      audioRef.current.play().catch(playError => setError(`Could not resume playback: ${playError.message}`));
    } else {
      audioRef.current?.pause();
    }
  }

  function selectTrack(track) {
    const sameTrack = currentTrack
      && String(currentTrack.id) === String(track.id)
      && (currentTrack.type || "TRACK") === (track.type || "TRACK");
    if (sameTrack && !audioRef.current?.paused) return;
    togglePlayback(track);
  }

  async function toggleFavorite(track) {
    const id = String(track.id);
    const alreadyFavorite = favorites.has(id) || track.isFavorite;
    try {
      await apiRequest(user, `/api/favorites/${track.type === "SERMON" ? "SERMON" : "TRACK"}/${track.id}`, { method: alreadyFavorite ? "DELETE" : "POST" });
      setFavorites(previous => {
        const next = new Set(previous);
        alreadyFavorite ? next.delete(id) : next.add(id);
        return next;
      });
      const updateItems = items => items.map(item => String(item.id) === id ? { ...item, isFavorite: !alreadyFavorite } : item);
      setTracks(updateItems);
      setTrending(updateItems);
      setRecommendations(updateItems);
      setSearchResults(updateItems);
    } catch (requestError) {
      setError(`Could not update favorite: ${requestError.message}`);
    }
  }

  async function openAlbum(album) {
    setDetail(album);
    setView("album");
    setBusy(true);
    try {
      setDetailTracks(listFrom(await apiRequest(user, `/api/public/albums/${album.id}/songs?page=0&size=50`)));
    } catch (requestError) {
      setError(`Could not load album tracks: ${requestError.message}`);
      setDetailTracks([]);
    } finally {
      setBusy(false);
    }
  }

  async function openArtist(artist) {
    setDetail(artist);
    setView("artist");
    setBusy(true);
    try {
      const [artistInfo, artistTracks, artistAlbums] = await Promise.all([
        apiRequest(user, `/api/public/artists/${artist.id}`),
        apiRequest(user, `/api/public/artists/${artist.id}/tracks?page=0&size=50`),
        apiRequest(user, `/api/public/artists/${artist.id}/albums?page=0&size=20`),
      ]);
      setDetail(artistInfo);
      setDetailTracks(listFrom(artistTracks));
      setDetailAlbums(listFrom(artistAlbums));
    } catch (requestError) {
      setError(`Could not load artist: ${requestError.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function createPlaylist(event) {
    event.preventDefault();
    if (!playlistName.trim()) return;
    const query = new URLSearchParams({ name: playlistName.trim(), isPublic: "false" });
    try {
      const created = await apiRequest(user, `/api/playlists?${query}`, { method: "POST" });
      setPlaylists(previous => [...previous, created]);
      setPlaylistName("");
      setShowPlaylistForm(false);
      setNotice("Playlist created");
    } catch (requestError) {
      setError(`Could not create playlist: ${requestError.message}`);
    }
  }

  async function uploadSong(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setNotice("");
    setUploadStatus("");

    const formData = new FormData(event.currentTarget);
    const file = formData.get("audioFile");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose an audio file to upload.");
      return;
    }

    const title = String(formData.get("title") || "").trim();
    const artist = String(formData.get("artist") || "").trim();
    const album = String(formData.get("album") || "").trim();
    const lengthInSeconds = Number(formData.get("lengthInSeconds"));
    const trackNumberValue = String(formData.get("trackNumber") || "").trim();
    const coverImageURL = String(formData.get("coverImageURL") || "").trim();
    if (!title || !artist || !album || !Number.isInteger(lengthInSeconds) || lengthInSeconds < 1) {
      setError("Enter a title, artist, album, and valid duration.");
      return;
    }

    setUploadingSong(true);
    setUploadStatus("Requesting secure upload…");
    try {
      const contentType = file.type || "audio/mpeg";
      const upload = await apiRequest(user, "/api/admin/uploads/presigned", {
        method: "POST",
        body: JSON.stringify({ fileName: file.name, contentType, sizeBytes: file.size, mediaType: "TRACK" }),
      });
      if (!upload?.uploadUrl || !upload?.storageKey) {
        throw new Error("Upload service did not return an upload URL and storage key.");
      }

      setUploadStatus("Uploading audio…");
      const headers = new Headers(upload.headers || {});
      if (contentType && !headers.has("Content-Type")) headers.set("Content-Type", contentType);
      const fileResponse = await fetch(upload.uploadUrl, { method: "PUT", headers, body: file });
      if (!fileResponse.ok) throw new Error(`Cloud upload failed (${fileResponse.status}).`);

      setUploadStatus("Saving song details…");
      await apiRequest(user, "/api/admin/songs", {
        method: "POST",
        body: JSON.stringify({
          title,
          artist,
          album,
          trackNumber: trackNumberValue ? Number(trackNumberValue) : null,
          storageKey: upload.storageKey,
          isFavorite: false,
          lengthInSeconds,
          coverImageURL,
          fileUrl: "",
        }),
      });

      const refreshedCatalog = await apiRequest(user, "/api/public/tracks?page=0&size=40");
      setTracks(listFrom(refreshedCatalog));
      form.reset();
      setUploadStatus("");
      setNotice("Song uploaded and added to the catalog.");
    } catch (uploadError) {
      setUploadStatus("");
      setError(`Could not upload song: ${uploadError.message}`);
    } finally {
      setUploadingSong(false);
    }
  }

  async function addToPlaylist(playlistId, track) {
    const query = new URLSearchParams({ mediaType: track.type === "SERMON" ? "SERMON" : "TRACK", mediaId: String(track.id) });
    try {
      await apiRequest(user, `/api/playlists/${playlistId}/items?${query}`, { method: "POST" });
      setNotice("Added to playlist");
    } catch (requestError) {
      setError(`Could not add track: ${requestError.message}`);
    }
  }

  async function recordFinishedTrack() {
    if (!currentTrack || currentTrack.type === "SERMON" || !startedAtRef.current || !audioRef.current) return;
    try {
      await apiRequest(user, "/api/me/listening-history", {
        method: "POST",
        body: JSON.stringify({ trackId: currentTrack.id, startedAt: startedAtRef.current, listenedSeconds: Math.floor(audioRef.current.duration || audioRef.current.currentTime || 0), completed: true }),
      });
    } catch (requestError) {
      console.warn("Could not record listening history:", requestError);
    }
  }

  function navigate(nextView) {
    setView(nextView);
    setError("");
    setNotice("");
  }

  const navItems = [["home", "Home", "home"], ["explore", "Discover", "compass"], ["artists", "Artists", "artist"], ["albums", "Albums", "album"], ["library", "Library", "library"], ["sermons", "Sermons", "sermon"], ...(isAdmin ? [["upload", "Add music", "plus"]] : [])];
  const mobileNavItems = [["home", "Home", "home"], ["explore", "Discover", "compass"], ["community", "Community", "community"], ["library", "Library", "library"]];
  const viewTitle = { home: "Listen closer.", explore: "Explore music", community: "A listening community", artists: "Artists", albums: "Albums", library: "Your library", sermons: "Sermons", upload: "Add music", search: "Search results", album: detail?.title || "Album", artist: detail?.name || "Artist" }[view];

  function renderTracks(items) {
    if (!items?.length) return <p className="empty-note">Nothing here yet. Your catalog will appear when the API has content.</p>;
    return <div className="track-list">{items.map((track, index) => <TrackRow
      key={`${track.id}-${index}`} track={track} index={index} active={String(activeTrackId) === String(track.id)} isPlaying={isPlaying}
      favorite={favorites.has(String(track.id)) || track.isFavorite} onPlay={togglePlayback} onSelectTrack={selectTrack} onFavorite={toggleFavorite}
      playlists={playlists} onAddToPlaylist={addToPlaylist}
    />)}</div>;
  }

  return (
    <div className={`music-app ${sidebarCollapsed ? "sidebar-collapsed" : ""}`} data-theme={theme}>
      <aside className="sidebar">
        <a className="brand" href="#home" onClick={() => navigate("home")}><img src={radioLogo} className="brand-logo" alt="Radio Heaven" /><span>radio<span>heaven</span></span></a>
        <button className="collapse-toggle" title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSidebarCollapsed(value => !value)}><Icon name="collapse" /></button>
        <div className="sidebar-caption">YOUR SOUND, YOUR SPACE</div>
        <nav className="primary-nav desktop-nav" aria-label="Main navigation">{navItems.map(([id, label, icon]) => <button key={id} title={label} className={`nav-link ${view === id ? "nav-link-active" : ""}`} onClick={() => navigate(id)}><Icon name={icon} /><span>{label}</span></button>)}</nav>
        <div className="sidebar-bottom">
          <div className="profile-chip"><span className="profile-avatar">{(user?.displayName || user?.email || "R").slice(0, 1).toUpperCase()}</span><span className="profile-copy"><strong>{backendProfile?.displayName || user?.displayName || "Listener"}</strong><small>{backendProfile?.role || user?.email || "Signed in"}</small></span></div>
          <button className="nav-link sidebar-theme-toggle" onClick={() => setTheme(value => value === "dark" ? "light" : "dark")}><Icon name={theme === "dark" ? "sun" : "moon"} /><span>Switch to {theme === "dark" ? "light" : "dark"} theme</span></button>
          <button className="nav-link signout-link" onClick={signOut}><Icon name="logout" /><span>Sign out</span></button>
        </div>
        <nav className="mobile-tabs" aria-label="Mobile navigation">{mobileNavItems.map(([id, label, icon]) => <button key={id} aria-current={view === id ? "page" : undefined} className={`mobile-tab ${view === id ? "mobile-tab-active" : ""}`} onClick={() => navigate(id)}><Icon name={icon} size={19} /><span>{label}</span></button>)}</nav>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <a className="mobile-brand" href="#home" onClick={() => navigate("home")}><img src={radioLogo} alt="Radio Heaven" /></a>
          <form className="search-box" onSubmit={search} role="search"><Icon name="search" size={19} /><input aria-label="Search tracks" placeholder="Search songs, artists, albums" value={searchText} onChange={event => setSearchText(event.target.value)} />{searchText && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setSearchText("")}><Icon name="close" size={17} /></button>}</form>
          <div className="topbar-actions"><div className="topbar-note"><span className="online-dot" /> Music for the moment</div><button className="theme-toggle topbar-theme-toggle" title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} onClick={() => setTheme(value => value === "dark" ? "light" : "dark")}><Icon name={theme === "dark" ? "sun" : "moon"} /></button></div>
        </header>

        <div className="content-area">
          {(error || notice) && <div className={`notice-bar ${error ? "notice-error" : ""}`} role="status">{error || notice}<button aria-label="Dismiss message" onClick={() => { setError(""); setNotice(""); }}><Icon name="close" size={16} /></button></div>}
          <div className="page-heading"><div><p className="eyebrow">RADIO HEAVEN / {view.toUpperCase()}</p><h1>{viewTitle}</h1></div><div className="page-heading-actions">{isAdmin && view !== "upload" && <button className="primary-action" onClick={() => navigate("upload")}><Icon name="plus" size={18} /> Add music</button>}{view === "library" && <button className="secondary-action" onClick={() => setShowPlaylistForm(value => !value)}><Icon name="plus" size={18} /> New playlist</button>}</div></div>

          {loading && view === "home" && <div className="loading-line">Loading your music…</div>}
          {!loading && view === "home" && <>
            <section className="welcome-banner"><div className="welcome-copy"><p className="eyebrow">A LITTLE SPACE TO LISTEN</p><h2>Every song has<br />a place here.</h2><p>Find a familiar favorite or follow a new sound.</p><button className="light-action" onClick={() => navigate("explore")}>Explore the catalog <span>↗</span></button></div><div className="banner-orbit orbit-one" /><div className="banner-orbit orbit-two" /><img className="banner-logo" src={radioLogo} alt="Radio Heaven sound mark" /><div className="banner-caption">CURATED FOR YOUR DAY <span>01 / 06</span></div></section>
            <MusicShelf title="Trending this week" eyebrow="IN ROTATION" items={trending} onTrackPlay={togglePlayback} />
            <MusicShelf title="Picked for you" eyebrow="YOUR NEXT LISTEN" items={recommendations} onTrackPlay={togglePlayback} />
            <MusicShelf title="Featured albums" eyebrow="THE ALBUM SHELF" type="album" items={featuredAlbums} onAlbumClick={openAlbum} />
            <section className="shelf"><div className="section-heading"><div><p className="eyebrow">START LISTENING</p><h2>All tracks</h2></div><button className="text-action" onClick={() => navigate("explore")}>See all <span>→</span></button></div>{renderTracks(tracks.slice(0, 8))}</section>
          </>}

          {view === "explore" && <><MusicShelf title="Trending now" eyebrow="MOST PLAYED THIS WEEK" items={trending} onTrackPlay={togglePlayback} /><section className="shelf"><div className="section-heading"><div><p className="eyebrow">CATALOG</p><h2>All tracks</h2></div></div>{renderTracks(tracks)}</section></>}
          {view === "artists" && <MusicShelf title="Artists to know" eyebrow="THE PEOPLE BEHIND THE MUSIC" type="artist" items={artists} onArtistClick={openArtist} />}
          {view === "albums" && <MusicShelf title="Albums" eyebrow="FULL-LENGTH LISTENING" type="album" items={albums} onAlbumClick={openAlbum} />}
          {view === "community" && <><MusicShelf title="Artists in the community" eyebrow="LISTENERS START HERE" type="artist" items={artists} onArtistClick={openArtist} />{sermons.length > 0 && <section className="shelf"><div className="section-heading"><div><p className="eyebrow">WORDS & WORSHIP</p><h2>Messages to share</h2></div></div><div className="sermon-grid">{sermons.slice(0, 4).map(sermon => <article className="sermon-card" key={sermon.id}><Artwork src={sermon.coverImageUrl} title={sermon.title} /><div><p className="eyebrow">{sermon.category || "SERMON"}</p><h3>{sermon.title}</h3><span>{sermon.preacher || ""}</span><button type="button" aria-label={`Play ${sermon.title}`} className="sermon-play" onClick={() => togglePlayback({ ...sermon, type: "SERMON" })}><Icon name="play" size={17} /></button></div></article>)}</div></section>}</>}
          {view === "search" && <section className="shelf"><div className="section-heading"><div><p className="eyebrow">{searchText ? `MATCHES FOR “${searchText}”` : "TYPE TO SEARCH THE CATALOG"}</p><h2>Tracks</h2></div></div>{busy ? <p className="empty-note">Searching…</p> : renderTracks(searchResults)}</section>}

          {view === "library" && <>
            {showPlaylistForm && <form className="playlist-form" onSubmit={createPlaylist}><label htmlFor="playlist-name">Playlist name<input id="playlist-name" autoFocus value={playlistName} onChange={event => setPlaylistName(event.target.value)} placeholder="Give it a name" /></label><button className="primary-action" type="submit">Create</button></form>}
            <MusicShelf title="Your favorites" eyebrow="SAVED FOR LATER" items={favoriteTracks} onTrackPlay={togglePlayback} />
            <section className="shelf"><div className="section-heading"><div><p className="eyebrow">MADE BY YOU</p><h2>Playlists</h2></div></div>{playlists.length ? <div className="playlist-grid">{playlists.map(playlist => <article className="playlist-card" key={playlist.id}><div className="playlist-cover"><Icon name="library" size={30} /></div><strong>{playlist.name}</strong><span>{playlist.description || "Your collection"}</span></article>)}</div> : <p className="empty-note">Your playlists will show up here.</p>}</section>
            <section className="shelf"><div className="section-heading"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>Listening history</h2></div></div>{history.length ? <div className="history-list">{history.map(item => { const track = tracks.find(entry => String(entry.id) === String(item.trackId)); return <div className="history-item" key={item.id}><span>{track?.title || `Track ${item.trackId}`}</span><small>{item.startedAt ? new Date(item.startedAt).toLocaleDateString() : "Recently played"}</small></div>; })}</div> : <p className="empty-note">Completed listens will appear here.</p>}</section>
          </>}

          {view === "album" && <section className="detail-view"><div className="detail-hero"><Artwork src={detail?.coverImageUrl || detail?.coverImageURL} title={detail?.title} className="detail-art" /><div><p className="eyebrow">ALBUM</p><h2>{detail?.title}</h2><p>{detail?.artist || "Radio Heaven catalog"} {detail?.releaseYear ? `· ${detail.releaseYear}` : ""}</p><button className="primary-action" onClick={() => detailTracks[0] && playTrack(detailTracks[0])}><Icon name="play" size={17} /> Play album</button></div></div>{busy ? <p className="empty-note">Loading album…</p> : renderTracks(detailTracks)}</section>}
          {view === "artist" && <section className="detail-view"><div className="artist-hero"><Artwork src={detail?.imageUrl} title={detail?.name} className="artist-art" /><div><p className="eyebrow">ARTIST</p><h2>{detail?.name}</h2><p>{detail?.biography || "Explore songs and albums from this artist."}</p></div></div><MusicShelf title="Discography" eyebrow="ALBUMS" type="album" items={detailAlbums} onAlbumClick={openAlbum} />{busy ? <p className="empty-note">Loading tracks…</p> : renderTracks(detailTracks)}</section>}
          {view === "sermons" && <section className="shelf"><div className="section-heading"><div><p className="eyebrow">MESSAGE LIBRARY</p><h2>Recent sermons</h2></div></div>{sermons.length ? <div className="sermon-grid">{sermons.map(sermon => <article className="sermon-card" key={sermon.id}><Artwork src={sermon.coverImageUrl} title={sermon.title} /><div><p className="eyebrow">{sermon.category || "SERMON"}</p><h3>{sermon.title}</h3><span>{sermon.preacher || ""}</span><button type="button" aria-label={`Play ${sermon.title}`} className="sermon-play" onClick={() => togglePlayback({ ...sermon, type: "SERMON" })}><Icon name="play" size={17} /></button></div></article>)}</div> : <p className="empty-note">No sermons are available yet.</p>}</section>}
          {view === "upload" && isAdmin && <section className="upload-section"><div className="section-heading"><div><p className="eyebrow">CATALOG MANAGEMENT</p><h2>Upload a track</h2></div></div><form className="song-upload-form" onSubmit={uploadSong}>
            <label className="upload-file-field" htmlFor="song-audio"><span>Audio file</span><input id="song-audio" name="audioFile" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" required disabled={uploadingSong} /></label>
            <div className="upload-fields">
              <label>Title<input name="title" type="text" maxLength={200} required disabled={uploadingSong} /></label>
              <label>Artist<input name="artist" type="text" maxLength={200} required disabled={uploadingSong} /></label>
              <label>Album<input name="album" type="text" maxLength={200} required disabled={uploadingSong} /></label>
              <label>Duration (seconds)<input name="lengthInSeconds" type="number" min="1" step="1" required disabled={uploadingSong} /></label>
              <label>Track number<input name="trackNumber" type="number" min="1" step="1" disabled={uploadingSong} /></label>
              <label className="upload-wide-field">Cover image URL<input name="coverImageURL" type="url" disabled={uploadingSong} /></label>
            </div>
            <div className="upload-form-footer"><span aria-live="polite">{uploadStatus}</span><button className="primary-action" type="submit" disabled={uploadingSong}><Icon name="plus" size={17} />{uploadingSong ? "Uploading…" : "Upload song"}</button></div>
          </form></section>}
        </div>
      </main>

      {currentTrack && <footer className="player-bar"><div className="player-track"><Artwork src={currentTrack.coverImageUrl || currentTrack.coverImageURL} title={currentTrack.title} className="player-art" /><div><strong>{currentTrack.title}</strong><span>{(currentTrack.artistNames || []).join(", ") || currentTrack.artist || currentTrack.preacher || "Radio Heaven"}</span></div></div><div className="player-controls"><button className="player-play" onClick={() => { if (!audioRef.current) return; if (isPlaying) audioRef.current.pause(); else audioRef.current.play(); }} aria-label={isPlaying ? "Pause" : "Play"}><Icon name={isPlaying ? "pause" : "play"} size={19} /></button><audio ref={audioRef} src={playbackUrl} controls autoPlay={isPlaying} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onEnded={recordFinishedTrack} /></div><button className="player-close" aria-label="Close player" onClick={() => { audioRef.current?.pause(); setCurrentTrack(null); setPlaybackUrl(""); setIsPlaying(false); }}><Icon name="close" /></button></footer>}
    </div>
  );
}