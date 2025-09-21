// ---- State ----
let tracks = []; // [{id, title, artist, genre, filename}]
let playlists = {}; // {playlistName: [trackId,...]}
let currentPlaylist = [];
let currentTrackIndex = 0;
let darkMode = false;

// ---- DOM elements ----
const audioPlayer = document.getElementById("audio-player");
const trackListEl = document.getElementById("track-list");
const playlistSelect = document.getElementById("playlist-select");
const currentTrackInfo = document.getElementById("current-track-info");

// ---- Theme Toggle ----
document.getElementById("theme-toggle").onclick = () => {
  document.body.classList.toggle('dark');
  darkMode = !darkMode;
  document.getElementById("theme-toggle").textContent = darkMode ? "☀️" : "🌙";
};

// ---- Upload Music ----
document.getElementById("upload-btn").onclick = async () => {
  const files = document.getElementById("music-upload").files;
  if (files.length === 0) return;
  const formData = new FormData();
  for (let file of files) formData.append('music', file);

  let res = await fetch('/api/upload', {
    method: 'POST',
    body: formData
  });
  let data = await res.json();
  if (data.success) {
    await fetchTracks();
    document.getElementById("music-upload").value = '';
  }
};

// ---- Playlist Management ----
document.getElementById("create-playlist-btn").onclick = async () => {
  const name = document.getElementById("playlist-name").value.trim();
  if (name && !playlists[name]) {
    await fetch('/api/playlists', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ name })
    });
    await fetchPlaylists();
    playlistSelect.value = name;
    currentPlaylist = [];
    renderTrackList();
    document.getElementById("playlist-name").value = '';
  }
};

playlistSelect.onchange = () => {
  const name = playlistSelect.value;
  currentPlaylist = playlists[name] || [];
  renderTrackList();
};

// ---- Add tracks to playlist & Play track ----
trackListEl.onclick = async (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const idx = +li.dataset.index;
  if (playlistSelect.value) {
    // Add to playlist
    const playlistName = playlistSelect.value;
    await fetch(`/api/playlists/${playlistName}/add`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ trackId: idx })
    });
    await fetchPlaylists();
    currentPlaylist = playlists[playlistName];
    renderTrackList();
  } else {
    playTrack(idx);
  }
};

// ---- Render Track List ----
function renderTrackList(filter = "") {
  let displayTracks = tracks;
  if (filter) {
    filter = filter.toLowerCase();
    displayTracks = tracks.filter(t =>
      t.title.toLowerCase().includes(filter) ||
      t.artist.toLowerCase().includes(filter) ||
      t.genre.toLowerCase().includes(filter)
    );
  }
  trackListEl.innerHTML = "";
  (playlistSelect.value ? currentPlaylist : displayTracks.map(t=>t.id)).forEach(idx => {
    const t = tracks.find(tr => tr.id === idx);
    if (!t) return;
    const li = document.createElement("li");
    li.textContent = `${t.title} (${t.artist}, ${t.genre})`;
    li.dataset.index = t.id;
    if (t.id === currentTrackIndex) li.classList.add("active");
    trackListEl.appendChild(li);
  });
}

// ---- Playlist Select ----
function renderPlaylistSelect() {
  playlistSelect.innerHTML = '<option value="">All Tracks</option>';
  Object.keys(playlists).forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    playlistSelect.appendChild(opt);
  });
}

// ---- Player Controls ----
document.getElementById("play-btn").onclick = () => audioPlayer.play();
document.getElementById("pause-btn").onclick = () => audioPlayer.pause();

document.getElementById("next-btn").onclick = () => nextTrack();
document.getElementById("prev-btn").onclick = () => prevTrack();
document.getElementById("volume-slider").oninput = (e) => {
  audioPlayer.volume = e.target.value;
};

// ---- Play/Skip Logic ----
function playTrack(idx) {
  currentTrackIndex = idx;
  const t = tracks.find(tr => tr.id === idx);
  if (!t) return;
  audioPlayer.src = `/api/music/${t.filename}`;
  audioPlayer.play();
  renderTrackList();
  currentTrackInfo.textContent = `Playing: ${t.title} (${t.artist}, ${t.genre})`;
}

function nextTrack() {
  let arr = playlistSelect.value ? currentPlaylist : tracks.map(t=>t.id);
  let idx = arr.indexOf(currentTrackIndex);
  if (idx < arr.length - 1) playTrack(arr[idx+1]);
}

function prevTrack() {
  let arr = playlistSelect.value ? currentPlaylist : tracks.map(t=>t.id);
  let idx = arr.indexOf(currentTrackIndex);
  if (idx > 0) playTrack(arr[idx-1]);
}

audioPlayer.onended = nextTrack;

// ---- Search ----
document.getElementById("search-bar").oninput = (e) => {
  renderTrackList(e.target.value);
};

// ---- Fetch API data ----
async function fetchTracks() {
  let res = await fetch('/api/tracks');
  tracks = await res.json();
  renderTrackList();
}

async function fetchPlaylists() {
  let res = await fetch('/api/playlists');
  playlists = await res.json();
  renderPlaylistSelect();
}

// ---- Initial Render ----
(async function init() {
  await fetchTracks();
  await fetchPlaylists();
  audioPlayer.volume = 0.5;
})();