const sidebar = document.getElementById('sidebar');
const menuButton = document.getElementById('menuButton');
const dialog = document.getElementById('hostelDialog');
const addHostelButton = document.getElementById('addHostelButton');
const hostelForm = document.getElementById('hostelForm');
const searchInput = document.getElementById('searchInput');
const cards = [...document.querySelectorAll('.hostel-card')];
const hostelGrid = document.getElementById('hostelGrid');
const savedGrid = document.getElementById('savedGrid');
const savedEmpty = document.getElementById('savedEmpty');
const hostelSort = document.getElementById('hostelSort');
const priceRange = document.getElementById('priceRange');
const priceRangeLabel = document.getElementById('priceRangeLabel');
const themeToggle = document.getElementById('themeToggle');
const roommateList = document.getElementById('roommateList');
const roommateEmpty = document.getElementById('roommateEmpty');
const roommateForm = document.getElementById('roommateForm');
const filterButtons = [...document.querySelectorAll('.filter-pill')];
const distanceNote = document.getElementById('distanceNote');
const changeLocationButton = document.getElementById('changeLocationButton');
const clearLocationButton = document.getElementById('clearLocationButton');
const resultCount = document.getElementById('resultCount');
const appNotice = document.getElementById('appNotice');
const bookingStoreKey = 'knust-hostel-bookings';
const messageStoreKey = 'knust-hostel-messages';
const favoritesStoreKey = 'knust-hostel-favorites';
const themeStoreKey = 'knust-hostel-dark-mode';
const budgetStoreKey = 'knust-hostel-budgets';
const reviewStoreKey = 'knust-hostel-reviews';
const visitedStoreKey = 'knust-hostel-visited';
const roommatePostsStoreKey = 'knust-roommate-posts';
const roommateRequestsStoreKey = 'knust-roommate-requests';
let bookings = readStore(bookingStoreKey);
let messages = readStore(messageStoreKey);
let activeConversation = '';
let noticeTimeout;
let userCoordinates = null;
let locationIntent = 'map';
let savedHostelKeys = readStore(favoritesStoreKey);
if (!Array.isArray(savedHostelKeys)) savedHostelKeys = [];
savedHostelKeys = [...new Set(savedHostelKeys.filter((key) =>
  cards.some((card) => card.dataset.name === key)
))];
let budgetEstimates = readStore(budgetStoreKey);
if (!budgetEstimates || Array.isArray(budgetEstimates) || typeof budgetEstimates !== 'object') budgetEstimates = {};
let reviewsByHostel = readStore(reviewStoreKey);
if (!reviewsByHostel || Array.isArray(reviewsByHostel) || typeof reviewsByHostel !== 'object') reviewsByHostel = {};
let visitedHostelKeys = readStore(visitedStoreKey);
if (!Array.isArray(visitedHostelKeys)) visitedHostelKeys = [];
let roommatePosts = readStore(roommatePostsStoreKey);
if (!Array.isArray(roommatePosts)) roommatePosts = [];
let roommateRequests = readStore(roommateRequestsStoreKey);
if (!Array.isArray(roommateRequests)) roommateRequests = [];
let darkModeEnabled = readStore(themeStoreKey) === true;
document.body.classList.toggle('dark-mode', darkModeEnabled);
const activeFilters = { location: '', price: '', roomType: '', saved: false };

function readStore(key) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    showNotice('Saved data could not be read in this browser.');
    return [];
  }
}

function saveStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    showNotice('Your change could not be saved in this browser. Check its storage settings and try again.');
    return false;
  }
}

function showNotice(message) {
  appNotice.textContent = message;
  appNotice.hidden = false;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => {
    appNotice.hidden = true;
  }, 6000);
}

function updateFavoriteButtons() {
  cards.forEach((card) => {
    const button = card.querySelector('.favorite');
    if (!button) return;
    const isSaved = savedHostelKeys.includes(card.dataset.name);
    const name = card.querySelector('h2').textContent;
    button.classList.toggle('saved', isSaved);
    button.textContent = isSaved ? '♥' : '♡';
    button.setAttribute('aria-pressed', String(isSaved));
    button.setAttribute('aria-label', `${isSaved ? 'Remove' : 'Save'} ${name} ${isSaved ? 'from' : 'to'} saved hostels`);
  });
}

function renderSavedHostels() {
  const savedCards = cards.filter((card) => savedHostelKeys.includes(card.dataset.name));
  savedGrid.replaceChildren();
  savedEmpty.hidden = savedCards.length > 0;

  savedCards.forEach((card) => {
    const item = document.createElement('article');
    item.className = 'saved-hostel-item';
    const information = document.createElement('div');
    const name = document.createElement('h3');
    name.textContent = card.querySelector('h2').textContent;
    const location = document.createElement('p');
    location.textContent = card.querySelector('.hostel-heading p').textContent;
    const price = document.createElement('p');
    price.textContent = card.querySelector('.hostel-bottom strong').textContent.trim();
    information.append(name, location, price);

    const actions = document.createElement('div');
    actions.className = 'saved-hostel-actions';
    const viewButton = document.createElement('button');
    viewButton.className = 'details-button';
    viewButton.type = 'button';
    viewButton.textContent = 'View details';
    viewButton.addEventListener('click', () => openHostelDetails(card));
    const removeButton = document.createElement('button');
    removeButton.className = 'text-button';
    removeButton.type = 'button';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => toggleFavorite(card));
    actions.append(viewButton, removeButton);
    item.append(information, actions);
    savedGrid.append(item);
  });
}

function toggleFavorite(card) {
  const key = card.dataset.name;
  const updatedSavedHostels = savedHostelKeys.includes(key)
    ? savedHostelKeys.filter((savedKey) => savedKey !== key)
    : [...savedHostelKeys, key];
  if (!saveStore(favoritesStoreKey, updatedSavedHostels)) return;
  savedHostelKeys = updatedSavedHostels;
  updateFavoriteButtons();
  renderSavedHostels();
  applyFilters();
}

function makeRoommateRequestForm(post) {
  const details = document.createElement('details');
  details.className = 'roommate-request';
  const summary = document.createElement('summary');
  summary.textContent = 'Request to join';
  const form = document.createElement('form');
  form.className = 'roommate-request-form';
  const nameLabel = document.createElement('label');
  nameLabel.textContent = 'Your name';
  const nameInput = document.createElement('input');
  nameInput.name = 'requesterName';
  nameInput.required = true;
  nameInput.maxLength = 60;
  nameInput.placeholder = 'Display name';
  nameLabel.append(nameInput);
  const messageLabel = document.createElement('label');
  messageLabel.textContent = 'Message';
  const messageInput = document.createElement('textarea');
  messageInput.name = 'message';
  messageInput.required = true;
  messageInput.maxLength = 300;
  messageInput.placeholder = 'Introduce yourself';
  messageLabel.append(messageInput);
  const submit = document.createElement('button');
  submit.className = 'secondary-button';
  submit.type = 'submit';
  submit.textContent = 'Send join request';
  form.append(nameLabel, messageLabel, submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const request = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      postId: post.id,
      requesterName: String(formData.get('requesterName')).trim(),
      message: String(formData.get('message')).trim(),
      createdAt: new Date().toISOString()
    };
    const updatedRequests = [...roommateRequests, request];
    if (!saveStore(roommateRequestsStoreKey, updatedRequests)) return;
    roommateRequests = updatedRequests;
    renderRoommateListings();
    showNotice('Your join request was saved in this browser.');
  });
  details.append(summary, form);
  return details;
}

function renderRoommateListings() {
  roommateList.replaceChildren();
  roommateEmpty.hidden = roommatePosts.length > 0;
  [...roommatePosts].reverse().forEach((post) => {
    const item = document.createElement('article');
    item.className = 'roommate-card';
    const title = document.createElement('h3');
    title.textContent = `${post.displayName} is looking for a roommate`;
    const meta = document.createElement('p');
    meta.textContent = `${post.location} · ${formatRoomType(post.roomType)} · GH₵${Number(post.budget).toLocaleString()} per academic year`;
    const description = document.createElement('p');
    description.textContent = post.description;
    const requests = roommateRequests.filter((request) => request.postId === post.id);
    const requestList = document.createElement('details');
    requestList.className = 'roommate-request-list';
    const requestSummary = document.createElement('summary');
    requestSummary.textContent = `Join requests (${requests.length})`;
    requestList.append(requestSummary);
    requests.forEach((request) => {
      const requestItem = document.createElement('p');
      requestItem.textContent = `${request.requesterName}: ${request.message}`;
      requestList.append(requestItem);
    });
    item.append(title, meta, description, requestList, makeRoommateRequestForm(post));
    roommateList.append(item);
  });
}

const viewByHash = {
  '#explore': 'explore',
  '#saved': 'saved',
  '#messages': 'messages',
  '#bookings': 'bookings',
  '#roommates': 'roommates'
};

function showView() {
  const view = viewByHash[window.location.hash] || 'explore';
  document.getElementById('finderLayout').hidden = view !== 'explore';
  document.getElementById('hostelFilters').hidden = view !== 'explore';
  document.getElementById('savedView').hidden = view !== 'saved';
  document.getElementById('bookingsView').hidden = view !== 'bookings';
  document.getElementById('messagesView').hidden = view !== 'messages';
  document.getElementById('roommatesView').hidden = view !== 'roommates';
  document.querySelectorAll('.nav-item[href^="#"]').forEach((item) => {
    item.classList.toggle('active', item.getAttribute('href') === `#${view}`);
  });
  if (view === 'saved') renderSavedHostels();
  if (view === 'roommates') renderRoommateListings();
  if (view === 'bookings') renderBookings();
  if (view === 'messages') {
    if (!activeConversation && messages.length > 0) {
      activeConversation = messages[messages.length - 1].hostelKey;
    }
    renderMessages();
  }
}

menuButton.addEventListener('click', () => sidebar.classList.toggle('open'));

document.querySelectorAll('.nav-item').forEach((item) => {
  item.addEventListener('click', () => {
    sidebar.classList.remove('open');
  });
});
window.addEventListener('hashchange', showView);
showView();

function updateThemeToggle() {
  document.body.classList.toggle('dark-mode', darkModeEnabled);
  themeToggle.setAttribute('aria-pressed', String(darkModeEnabled));
  themeToggle.textContent = darkModeEnabled ? 'Light mode' : 'Dark mode';
  themeToggle.setAttribute('aria-label', darkModeEnabled ? 'Switch to light mode' : 'Switch to dark mode');
}

updateThemeToggle();
themeToggle.addEventListener('click', () => {
  const updatedTheme = !darkModeEnabled;
  if (!saveStore(themeStoreKey, updatedTheme)) return;
  darkModeEnabled = updatedTheme;
  updateThemeToggle();
});

roommateForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(roommateForm);
  const post = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    displayName: String(formData.get('displayName')).trim(),
    location: String(formData.get('location')),
    roomType: String(formData.get('roomType')),
    budget: Number(formData.get('budget')),
    description: String(formData.get('description')).trim(),
    createdAt: new Date().toISOString()
  };
  if (!post.displayName || !post.description || !Number.isFinite(post.budget) || post.budget < 0) return;
  const updatedPosts = [...roommatePosts, post];
  if (!saveStore(roommatePostsStoreKey, updatedPosts)) return;
  roommatePosts = updatedPosts;
  roommateForm.reset();
  renderRoommateListings();
  showNotice('Your roommate listing was saved in this browser.');
});

addHostelButton.addEventListener('click', () => {
  dialog.showModal();
  document.getElementById('hostelName').focus();
});

hostelForm.addEventListener('submit', (event) => {
  const submitter = event.submitter;
  if (!submitter || submitter.value === 'cancel') return;

  addHostelButton.classList.add('added');
  addHostelButton.innerHTML = '<span>✓</span> Listing submitted';
  setTimeout(() => {
    addHostelButton.innerHTML = '<span>＋</span> List a hostel';
  }, 1800);
  hostelForm.reset();
});

const principlePhotos = [
  { src: 'images/principle-hostel.jpeg', alt: 'Exterior view of Principle Hostel', label: 'Exterior' },
  { src: 'images/principle-bathroom.jpeg', alt: 'Bathroom at Principle Hostel', label: 'Bathroom' },
  { src: 'images/principle-kitchen.jpeg', alt: 'Kitchen at Principle Hostel', label: 'Kitchen' },
  { src: 'images/principle-room.jpeg', alt: 'Room at Principle Hostel', label: 'Room' }
];
const principlePhoto = document.getElementById('principlePhoto');
const principlePhotoCount = document.getElementById('principlePhotoCount');
let principlePhotoIndex = 0;

function updateImageState(image) {
  const container = image.parentElement;
  if (!image.getAttribute('src')) {
    container.classList.remove('image-loaded', 'image-error');
    return;
  }
  if (image.complete && image.naturalWidth > 0) {
    container.classList.add('image-loaded');
    container.classList.remove('image-error');
  } else if (image.complete) {
    container.classList.remove('image-loaded');
    container.classList.add('image-error');
  }
}

function setPhotoSource(image, src) {
  if (image.getAttribute('src') === src) return;
  image.parentElement.classList.remove('image-loaded', 'image-error');
  image.src = src;
}

document.querySelectorAll('.hostel-photo-image, .detail-gallery img').forEach((image) => {
  image.addEventListener('load', () => updateImageState(image));
  image.addEventListener('error', () => updateImageState(image));
  updateImageState(image);
});

function showPrinciplePhoto(index) {
  principlePhotoIndex = (index + principlePhotos.length) % principlePhotos.length;
  const photo = principlePhotos[principlePhotoIndex];
  setPhotoSource(principlePhoto, photo.src);
  principlePhoto.alt = photo.alt;
  principlePhotoCount.textContent = `${principlePhotoIndex + 1} / ${principlePhotos.length} · ${photo.label}`;
}

document.getElementById('previousPrinciplePhoto').addEventListener('click', () => {
  showPrinciplePhoto(principlePhotoIndex - 1);
});
document.getElementById('nextPrinciplePhoto').addEventListener('click', () => {
  showPrinciplePhoto(principlePhotoIndex + 1);
});

const adutwumwaaPhotos = [
  { src: 'images/adutwumwaa-hostel.jpeg', alt: 'Adutwumwaa Hostel exterior at night', label: 'Exterior (night)' },
  { src: 'images/adutwumwaa-hostel-day.jpeg', alt: 'Adutwumwaa Hostel exterior during the day', label: 'Exterior (day)' },
  { src: 'images/adutwumwaa-hostel-interior.jpeg', alt: 'Interior hallway at Adutwumwaa Hostel', label: 'Interior hallway' },
  { src: 'images/adutwumwaa-hostel-bedroom.jpeg', alt: 'Bedroom at Adutwumwaa Hostel', label: 'Bedroom' },
  { src: 'images/adutwumwaa-hostel-bathroom.jpeg', alt: 'Bathroom at Adutwumwaa Hostel', label: 'Bathroom' }
];
const adutwumwaaPhoto = document.getElementById('adutwumwaaPhoto');
const adutwumwaaPhotoCount = document.getElementById('adutwumwaaPhotoCount');
let adutwumwaaPhotoIndex = 0;

function showAdutwumwaaPhoto(index) {
  adutwumwaaPhotoIndex = (index + adutwumwaaPhotos.length) % adutwumwaaPhotos.length;
  const photo = adutwumwaaPhotos[adutwumwaaPhotoIndex];
  adutwumwaaPhoto.src = photo.src;
  adutwumwaaPhoto.alt = photo.alt;
  adutwumwaaPhotoCount.textContent = `${adutwumwaaPhotoIndex + 1} / ${adutwumwaaPhotos.length} · ${photo.label}`;
}

document.getElementById('previousAdutwumwaaPhoto').addEventListener('click', () => {
  showAdutwumwaaPhoto(adutwumwaaPhotoIndex - 1);
});
document.getElementById('nextAdutwumwaaPhoto').addEventListener('click', () => {
  showAdutwumwaaPhoto(adutwumwaaPhotoIndex + 1);
});

const ultimatePhotos = [
  { src: 'images/ultimate-hostel.jpeg', alt: 'Exterior of Ultimate Hostel in Bomso', label: 'Exterior' },
  { src: 'images/ultimate-hostel-exterior-2.jpeg', alt: 'Another exterior view of Ultimate Hostel in Bomso', label: 'Exterior (alternate view)' },
  { src: 'images/ultimate-hostel-room.jpeg', alt: 'Room inside Ultimate Hostel', label: 'Room' },
  { src: 'images/ultimate-hostel-bathroom.jpeg', alt: 'Bathroom at Ultimate Hostel', label: 'Bathroom' },
  { src: 'images/ultimate-hostel-kitchen.jpeg', alt: 'Kitchen at Ultimate Hostel', label: 'Kitchen' }
];
const ultimatePhoto = document.getElementById('ultimatePhoto');
const ultimatePhotoCount = document.getElementById('ultimatePhotoCount');
let ultimatePhotoIndex = 0;

function showUltimatePhoto(index) {
  ultimatePhotoIndex = (index + ultimatePhotos.length) % ultimatePhotos.length;
  const photo = ultimatePhotos[ultimatePhotoIndex];
  ultimatePhoto.src = photo.src;
  ultimatePhoto.alt = photo.alt;
  ultimatePhotoCount.textContent = `${ultimatePhotoIndex + 1} / ${ultimatePhotos.length} · ${photo.label}`;
}

document.getElementById('previousUltimatePhoto').addEventListener('click', () => {
  showUltimatePhoto(ultimatePhotoIndex - 1);
});
document.getElementById('nextUltimatePhoto').addEventListener('click', () => {
  showUltimatePhoto(ultimatePhotoIndex + 1);
});

const wagyingoPhotos = [
  { src: 'images/wagyingo-opal-exterior.jpeg', alt: 'Exterior view of Wagyingo Opal Hostel', label: 'Exterior' },
  { src: 'images/wagyingo-opal-room.jpeg', alt: 'Room at Wagyingo Opal Hostel', label: 'Room' },
  { src: 'images/wagyingo-opal-bathroom.jpeg', alt: 'Bathroom at Wagyingo Opal Hostel', label: 'Bathroom' }
];
const wagyingoPhoto = document.getElementById('wagyingoPhoto');
const wagyingoPhotoCount = document.getElementById('wagyingoPhotoCount');
let wagyingoPhotoIndex = 0;

function showWagyingoPhoto(index) {
  wagyingoPhotoIndex = (index + wagyingoPhotos.length) % wagyingoPhotos.length;
  const photo = wagyingoPhotos[wagyingoPhotoIndex];
  wagyingoPhoto.src = photo.src;
  wagyingoPhoto.alt = photo.alt;
  wagyingoPhotoCount.textContent = `${wagyingoPhotoIndex + 1} / ${wagyingoPhotos.length} · ${photo.label}`;
}

document.getElementById('previousWagyingoPhoto').addEventListener('click', () => {
  showWagyingoPhoto(wagyingoPhotoIndex - 1);
});
document.getElementById('nextWagyingoPhoto').addEventListener('click', () => {
  showWagyingoPhoto(wagyingoPhotoIndex + 1);
});

const liendaPhotos = [
  { src: 'images/lienda-ville-exterior.jpeg', alt: 'Exterior of Lienda Ville', label: 'Exterior' },
  { src: 'images/lienda-ville-atrium.jpeg', alt: 'Multi-storey interior courtyard at Lienda Ville', label: 'Interior courtyard' },
  { src: 'images/lienda-ville-room-one-bed.jpeg', alt: 'Bedroom at Lienda Ville with one bed', label: 'Bedroom (one bed)' },
  { src: 'images/lienda-ville-room-two-beds.jpeg', alt: 'Bedroom at Lienda Ville with two beds', label: 'Bedroom (two beds)' },
  { src: 'images/lienda-ville-bathroom.jpeg', alt: 'Bathroom at Lienda Ville', label: 'Bathroom' },
  { src: 'images/lienda-ville-kitchen.jpeg', alt: 'Kitchen at Lienda Ville', label: 'Kitchen' }
];
const liendaPhoto = document.getElementById('liendaPhoto');
const liendaPhotoCount = document.getElementById('liendaPhotoCount');
let liendaPhotoIndex = 0;

function showLiendaPhoto(index) {
  liendaPhotoIndex = (index + liendaPhotos.length) % liendaPhotos.length;
  const photo = liendaPhotos[liendaPhotoIndex];
  liendaPhoto.src = photo.src;
  liendaPhoto.alt = photo.alt;
  liendaPhotoCount.textContent = `${liendaPhotoIndex + 1} / ${liendaPhotos.length} · ${photo.label}`;
}

document.getElementById('previousLiendaPhoto').addEventListener('click', () => {
  showLiendaPhoto(liendaPhotoIndex - 1);
});
document.getElementById('nextLiendaPhoto').addEventListener('click', () => {
  showLiendaPhoto(liendaPhotoIndex + 1);
});

const photosByHostel = {
  'principle hostel': principlePhotos,
  'adutwumwaa hostel': adutwumwaaPhotos,
  'ultimate hostel': ultimatePhotos,
  'wagyingo opal hostel': wagyingoPhotos,
  'lienda ville': liendaPhotos
};

const photoCategoryOptions = [
  { key: 'kitchen', label: 'Kitchen' },
  { key: 'bathroom', label: 'Bathroom' },
  { key: 'bedroom', label: 'Bedroom' },
  { key: 'other', label: 'Other' }
];

function getPhotoCategory(photo) {
  const description = `${photo.label} ${photo.alt}`.toLowerCase();
  if (description.includes('kitchen')) return 'kitchen';
  if (description.includes('bathroom')) return 'bathroom';
  if (/\b(room|bedroom)\b/.test(description)) return 'bedroom';
  return 'other';
}

function getPhotosInCategory(photos, category) {
  return category === 'all'
    ? photos
    : photos.filter((photo) => getPhotoCategory(photo) === category);
}

function renderPhotoCategories(container, photos, activeCategory, onSelect) {
  const categories = [
    { key: 'all', label: 'All photos', count: photos.length },
    ...photoCategoryOptions
      .map((category) => ({
        ...category,
        count: photos.filter((photo) => getPhotoCategory(photo) === category.key).length
      }))
      .filter((category) => category.count > 0)
  ];

  container.replaceChildren(...categories.map((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'photo-category-button';
    button.classList.toggle('active', category.key === activeCategory);
    button.setAttribute('aria-pressed', String(category.key === activeCategory));
    button.dataset.photoCategory = category.key;
    button.textContent = `${category.label} (${category.count})`;
    button.addEventListener('click', () => onSelect(category.key));
    return button;
  }));
}

const photoDialog = document.getElementById('photoDialog');
const photoViewerTitle = document.getElementById('photoViewerTitle');
const photoViewerImage = document.getElementById('photoViewerImage');
const photoViewerCount = document.getElementById('photoViewerCount');
const photoViewerCategories = document.getElementById('photoViewerCategories');
let viewerPhotos = [];
let viewerPhotoIndex = 0;
let viewerPhotoCategory = 'all';

function showViewerPhoto(index) {
  const photos = getPhotosInCategory(viewerPhotos, viewerPhotoCategory);
  viewerPhotoIndex = (index + photos.length) % photos.length;
  const photo = photos[viewerPhotoIndex];
  photoViewerImage.src = photo.src;
  photoViewerImage.alt = photo.alt;
  photoViewerCount.textContent = `${viewerPhotoIndex + 1} / ${photos.length} · ${photo.label}`;
}

function setViewerPhotoCategory(category) {
  viewerPhotoCategory = category;
  renderPhotoCategories(photoViewerCategories, viewerPhotos, viewerPhotoCategory, setViewerPhotoCategory);
  const activeButton = photoViewerCategories.querySelector(`[data-photo-category="${category}"]`);
  if (activeButton) activeButton.focus();
  showViewerPhoto(0);
}

function openPhotoViewer(photos, index, title, category = 'all') {
  if (!photos.length) return;
  viewerPhotos = photos;
  viewerPhotoCategory = category;
  photoViewerTitle.textContent = title;
  renderPhotoCategories(photoViewerCategories, viewerPhotos, viewerPhotoCategory, setViewerPhotoCategory);
  showViewerPhoto(index);
  photoDialog.showModal();
  document.getElementById('photoViewerClose').focus();
}

document.getElementById('photoViewerClose').addEventListener('click', () => photoDialog.close());
document.getElementById('photoViewerPrevious').addEventListener('click', () => showViewerPhoto(viewerPhotoIndex - 1));
document.getElementById('photoViewerNext').addEventListener('click', () => showViewerPhoto(viewerPhotoIndex + 1));
photoDialog.addEventListener('click', (event) => {
  if (event.target === photoDialog) photoDialog.close();
});
document.addEventListener('keydown', (event) => {
  if (!photoDialog.open) return;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    showViewerPhoto(viewerPhotoIndex - 1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    showViewerPhoto(viewerPhotoIndex + 1);
  }
});

function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  let visibleCount = 0;
  const sortedCards = [...cards];
  if (hostelSort.value === 'near-me' && userCoordinates) {
    sortedCards.sort((first, second) =>
      getCardDistance(first) - getCardDistance(second)
    );
  } else if (hostelSort.value === 'walk-ksb') {
    sortedCards.sort((first, second) =>
      getKsbWalkingMinutes(first) - getKsbWalkingMinutes(second)
    );
  }
  sortedCards.forEach((card) => hostelGrid.append(card));

  cards.forEach((card) => {
    const matchesSearch = `${card.dataset.name || ''} ${card.dataset.location || ''} ${card.dataset.type || ''}`.toLowerCase().includes(query);
    const matchesLocation = !activeFilters.location
      || (card.dataset.location || '').toLowerCase().includes(activeFilters.location);
    const price = Number(card.dataset.price);
    const matchesPrice = !activeFilters.price || (price > 0 && price <= Number(activeFilters.price));
    const matchesRoomType = !activeFilters.roomType || card.dataset.type === activeFilters.roomType;
    const matchesSaved = !activeFilters.saved || savedHostelKeys.includes(card.dataset.name);
    const isVisible = matchesSearch && matchesLocation && matchesPrice && matchesRoomType && matchesSaved;
    card.classList.toggle('hidden', !isVisible);
    if (isVisible) visibleCount += 1;
  });

  resultCount.textContent = `${visibleCount} hostel${visibleCount === 1 ? '' : 's'}`;
}

function updateFilterButtons() {
  filterButtons.forEach((filterButton) => {
    const group = filterButton.dataset.filterGroup;
    const isActive = filterButton.hasAttribute('data-filter-all')
      ? !activeFilters.location && !activeFilters.price && !activeFilters.roomType && !activeFilters.saved
      : group === 'saved'
        ? activeFilters.saved
        : activeFilters[group] === filterButton.dataset.filterValue;
    filterButton.classList.toggle('active', isActive);
    filterButton.setAttribute('aria-pressed', String(isActive));
  });
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (button.hasAttribute('data-filter-all')) {
      activeFilters.location = '';
      activeFilters.price = '';
      activeFilters.roomType = '';
      activeFilters.saved = false;
      priceRange.value = priceRange.max;
      priceRangeLabel.textContent = 'Any price';
    } else {
      const group = button.dataset.filterGroup;
      if (group === 'saved') {
        activeFilters.saved = !activeFilters.saved;
      } else {
        activeFilters[group] = activeFilters[group] === button.dataset.filterValue
          ? ''
          : button.dataset.filterValue;
      }
    }

    updateFilterButtons();
    applyFilters();
  });
});

searchInput.addEventListener('input', applyFilters);
priceRange.addEventListener('input', () => {
  const maximum = Number(priceRange.value);
  const isUnfiltered = maximum === Number(priceRange.max);
  activeFilters.price = isUnfiltered ? '' : String(maximum);
  priceRangeLabel.textContent = isUnfiltered ? 'Any price' : `Up to GH₵${maximum.toLocaleString()}`;
  updateFilterButtons();
  applyFilters();
});
hostelSort.addEventListener('change', () => {
  if (hostelSort.value === 'near-me' && !userCoordinates) {
    hostelSort.value = 'recommended';
    updateDistanceLabels();
    requestLocationConsent('near-me');
    return;
  }
  updateDistanceLabels();
  applyFilters();
});
changeLocationButton.addEventListener('click', () => {
  locationIntent = 'near-me';
  openManualLocationDialog();
});
clearLocationButton.addEventListener('click', () => clearLocation('Location off'));
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
});

const detailDialog = document.getElementById('detailDialog');
const detailTitle = document.getElementById('detailTitle');
const detailMeta = document.getElementById('detailMeta');
const detailAmenities = document.getElementById('detailAmenities');
const detailAmenityIcons = document.getElementById('detailAmenityIcons');
const detailPrice = document.getElementById('detailPrice');
const detailClose = document.getElementById('detailClose');
const bookButton = document.getElementById('bookButton');
const contactButton = document.getElementById('contactButton');
const detailPhoto = document.getElementById('detailPhoto');
const detailPhotoPlaceholder = document.getElementById('detailPhotoPlaceholder');
const detailPhotoCount = document.getElementById('detailPhotoCount');
const detailPhotoCategories = document.getElementById('detailPhotoCategories');
const detailPreviousPhoto = document.getElementById('detailPreviousPhoto');
const detailNextPhoto = document.getElementById('detailNextPhoto');
const callLandlordButton = document.getElementById('callLandlordButton');
const whatsappLandlordButton = document.getElementById('whatsappLandlordButton');
const detailAnnouncements = document.getElementById('detailAnnouncements');
const detailConversationThread = document.getElementById('detailConversationThread');
const compareButton = document.getElementById('compareButton');
const compareCount = document.getElementById('compareCount');
const compareDialog = document.getElementById('compareDialog');
const compareTable = document.getElementById('compareTable');
const compareClose = document.getElementById('compareClose');
const visitedButton = document.getElementById('visitedButton');
const reviewForm = document.getElementById('reviewForm');
const budgetUtilities = document.getElementById('budgetUtilities');
const budgetTransport = document.getElementById('budgetTransport');
let selectedHostel = '';
let selectedHostelKey = '';
let selectedPhotos = [];
let selectedPhotoIndex = 0;
let selectedPhotoCategory = 'all';
const hostelAmenities = [
  { key: 'water', label: 'Water', symbol: '💧' },
  { key: 'wifi', label: 'WiFi', symbol: '⌁' },
  { key: 'generator', label: 'Generator', symbol: 'ϟ' },
  { key: 'kitchen', label: 'Kitchen', symbol: '▱' },
  { key: 'security', label: 'Security', symbol: '◈' }
];

function averageRating(reviews) {
  const ratings = reviews
    .map((review) => Number(review.rating))
    .filter((rating) => Number.isFinite(rating) && rating >= 1 && rating <= 5);
  return ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : null;
}

function formatRoomType(roomType) {
  return typeof roomType === 'string'
    ? roomType.replace(/-in-/g, ' in ')
    : 'Room type not provided';
}

function getHostelReviews(hostelKey) {
  return Array.isArray(reviewsByHostel[hostelKey])
    ? reviewsByHostel[hostelKey].filter((review) =>
      review && typeof review === 'object'
      && Number.isInteger(Number(review.rating))
      && Number(review.rating) >= 1 && Number(review.rating) <= 5
      && typeof review.comment === 'string')
    : [];
}

function renderAmenityIcons(container, card) {
  container.replaceChildren(...hostelAmenities.map((amenity) => {
    const rawValue = card.dataset[`amenity${amenity.key[0].toUpperCase()}${amenity.key.slice(1)}`];
    const value = rawValue === 'yes' || rawValue === 'no' ? rawValue : '';
    const item = document.createElement('span');
    item.className = `amenity-indicator${value ? ` amenity-${value}` : ' amenity-unknown'}`;
    item.setAttribute('aria-label', `${amenity.label}: ${value || 'not listed'}`);
    item.title = `${amenity.label}: ${value || 'not listed'}`;
    const symbol = document.createElement('span');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = amenity.symbol;
    const label = document.createElement('span');
    label.textContent = value === 'yes' ? amenity.label : value === 'no' ? 'No' : `${amenity.label} ?`;
    item.append(symbol, label);
    return item;
  }));
}

function renderAllHostelAmenities() {
  cards.forEach((card) => {
    renderAmenityIcons(card.querySelector('.card-amenity-icons'), card);
    renderStudentRatingOnCard(card);
    updateVisitedBadge(card);
  });
}

function renderStudentRatingOnCard(card) {
  let rating = card.querySelector('.student-rating-badge');
  const average = averageRating(getHostelReviews(card.dataset.name));
  if (!average) {
    if (rating) rating.remove();
    return;
  }
  if (!rating) {
    rating = document.createElement('span');
    rating.className = 'student-rating-badge';
    card.querySelector('.hostel-heading > div').append(rating);
  }
  rating.textContent = `★ ${average.toFixed(1)} (${getHostelReviews(card.dataset.name).length})`;
}

function updateVisitedBadge(card) {
  const titleContainer = card.querySelector('.hostel-heading > div');
  let badge = titleContainer.querySelector('.visit-badge');
  const isVisited = visitedHostelKeys.includes(card.dataset.name);
  if (isVisited && !badge) {
    badge = document.createElement('span');
    badge.className = 'visit-badge';
    badge.textContent = 'Student visited';
    titleContainer.append(badge);
  } else if (!isVisited && badge) {
    badge.remove();
  }
}

function renderReviews(hostelKey) {
  const reviews = getHostelReviews(hostelKey);
  const average = averageRating(reviews);
  const summary = document.getElementById('reviewSummary');
  const reviewList = document.getElementById('reviewList');
  const waterSummary = document.getElementById('waterRatingSummary');
  summary.textContent = average
    ? `★ ${average.toFixed(1)} out of 5 · ${reviews.length} student review${reviews.length === 1 ? '' : 's'}`
    : 'No student reviews yet.';
  reviewList.replaceChildren();
  reviews.slice().reverse().forEach((review) => {
    const item = document.createElement('article');
    item.className = 'review-item';
    const rating = document.createElement('strong');
    rating.textContent = `${'★'.repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)))}${'☆'.repeat(Math.max(0, 5 - (Number(review.rating) || 0)))}`;
    const comment = document.createElement('p');
    comment.textContent = review.comment;
    const date = document.createElement('small');
    date.textContent = review.createdAt ? new Date(review.createdAt).toLocaleDateString() : '';
    item.append(rating, comment, date);
    reviewList.append(item);
  });
  const waterRatings = reviews.map((review) => Number(review.waterRating))
    .filter((rating) => Number.isFinite(rating) && rating >= 1 && rating <= 5);
  const waterAverage = waterRatings.length
    ? waterRatings.reduce((sum, rating) => sum + rating, 0) / waterRatings.length
    : null;
  waterSummary.textContent = waterAverage
    ? `Student-reported water availability: ${waterAverage.toFixed(1)} / 5 · ${waterRatings.length} rating${waterRatings.length === 1 ? '' : 's'}`
    : 'Water availability: Not rated';
}

function renderBudgetTotal() {
  const price = cards.find((card) => card.dataset.name === selectedHostelKey)?.dataset.price;
  const rent = price && Number(price) > 0 ? Number(price) : NaN;
  const utilities = Number(document.getElementById('budgetUtilities').value) || 0;
  const transport = Number(document.getElementById('budgetTransport').value) || 0;
  const total = (Number.isFinite(rent) ? rent : 0) + utilities + transport;
  const rentPrefix = Number.isFinite(rent) ? '' : 'Rent not provided; ';
  document.getElementById('budgetTotal').textContent = `${rentPrefix}Estimated total: GH₵${total.toLocaleString()} per academic year`;
}

function showDetailPhoto(index) {
  const photos = getPhotosInCategory(selectedPhotos, selectedPhotoCategory);
  if (!photos.length) {
    detailPhoto.hidden = true;
    detailPhotoPlaceholder.hidden = false;
    detailPhotoCount.hidden = true;
    detailPreviousPhoto.hidden = true;
    detailNextPhoto.hidden = true;
    return;
  }
  detailPhoto.hidden = false;
  detailPhotoPlaceholder.hidden = true;
  detailPhotoCount.hidden = false;
  detailPreviousPhoto.hidden = false;
  detailNextPhoto.hidden = false;
  selectedPhotoIndex = (index + photos.length) % photos.length;
  const photo = photos[selectedPhotoIndex];
  setPhotoSource(detailPhoto, photo.src);
  detailPhoto.alt = photo.alt;
  detailPhotoCount.textContent = `${selectedPhotoIndex + 1} / ${photos.length} · ${photo.label}`;
}

function setDetailPhotoCategory(category) {
  selectedPhotoCategory = category;
  renderPhotoCategories(detailPhotoCategories, selectedPhotos, selectedPhotoCategory, setDetailPhotoCategory);
  const activeButton = detailPhotoCategories.querySelector(`[data-photo-category="${category}"]`);
  if (activeButton) activeButton.focus();
  showDetailPhoto(0);
}

function openHostelDetails(card) {
  const name = card.querySelector('h2').textContent;
  const location = card.querySelector('.hostel-heading p').textContent;
  const amenities = [...card.querySelectorAll('.amenities span')].map((item) => item.textContent);
  const price = card.dataset.price;

  selectedHostel = name;
  selectedHostelKey = card.dataset.name;
  selectedPhotos = photosByHostel[selectedHostelKey] || [];
  selectedPhotoCategory = 'all';
  selectedPhotoIndex = 0;
  detailPhotoCategories.hidden = selectedPhotos.length === 0;
  renderPhotoCategories(detailPhotoCategories, selectedPhotos, selectedPhotoCategory, setDetailPhotoCategory);
  detailTitle.textContent = name;
  detailMeta.textContent = `${location} · ${formatRoomType(card.dataset.type)}`;
  detailAmenities.replaceChildren(...amenities.map((item) => {
    const tag = document.createElement('span');
    tag.textContent = item;
    return tag;
  }));
  renderAmenityIcons(detailAmenityIcons, card);
  renderReviews(selectedHostelKey);
  visitedButton.setAttribute('aria-pressed', String(visitedHostelKeys.includes(selectedHostelKey)));
  visitedButton.textContent = visitedHostelKeys.includes(selectedHostelKey)
    ? 'Remove my visit report'
    : 'I visited this hostel';
  const estimate = budgetEstimates[selectedHostelKey] || {};
  budgetUtilities.value = Number.isFinite(Number(estimate.utilities)) && estimate.utilities !== ''
    ? estimate.utilities
    : '';
  budgetTransport.value = Number.isFinite(Number(estimate.transport)) && estimate.transport !== ''
    ? estimate.transport
    : '';
  renderBudgetTotal();
  detailPrice.textContent = Number(price) > 0
    ? `GH₵${Number(price).toLocaleString()} / academic year`
    : 'Rent details to be added';
  const phone = normalizeGhanaPhone(card.dataset.phone);
  setContactLink(callLandlordButton, phone ? `tel:+${phone}` : '');
  const whatsappMessage = encodeURIComponent(`Hello, I'm interested in ${name}. Is a room available?`);
  setContactLink(whatsappLandlordButton, phone ? `https://wa.me/${phone}?text=${whatsappMessage}` : '');
  showDetailPhoto(0);
  renderDetailMessages();
  const existingBooking = bookings.find((booking) => booking.hostelKey === selectedHostelKey && booking.status === 'Pending');
  bookButton.textContent = existingBooking ? 'Request pending' : 'Request booking';
  bookButton.disabled = Boolean(existingBooking);
  contactButton.textContent = 'Message hostel';
  detailDialog.showModal();
}

visitedButton.addEventListener('click', () => {
  if (!selectedHostelKey) return;
  const updatedKeys = visitedHostelKeys.includes(selectedHostelKey)
    ? visitedHostelKeys.filter((key) => key !== selectedHostelKey)
    : [...visitedHostelKeys, selectedHostelKey];
  if (!saveStore(visitedStoreKey, updatedKeys)) return;
  visitedHostelKeys = updatedKeys;
  visitedButton.setAttribute('aria-pressed', String(visitedHostelKeys.includes(selectedHostelKey)));
  visitedButton.textContent = visitedHostelKeys.includes(selectedHostelKey)
    ? 'Remove my visit report'
    : 'I visited this hostel';
  const card = cards.find((item) => item.dataset.name === selectedHostelKey);
  if (card) updateVisitedBadge(card);
});

reviewForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!selectedHostelKey) return;
  const rating = Number(document.getElementById('reviewRating').value);
  const waterRatingValue = document.getElementById('waterRating').value;
  const comment = document.getElementById('reviewComment').value.trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) return;
  const review = {
    rating,
    waterRating: waterRatingValue ? Number(waterRatingValue) : null,
    comment,
    createdAt: new Date().toISOString()
  };
  const updatedReviews = {
    ...reviewsByHostel,
    [selectedHostelKey]: [...getHostelReviews(selectedHostelKey), review]
  };
  if (!saveStore(reviewStoreKey, updatedReviews)) return;
  reviewsByHostel = updatedReviews;
  reviewForm.reset();
  renderReviews(selectedHostelKey);
  const card = cards.find((item) => item.dataset.name === selectedHostelKey);
  if (card) renderStudentRatingOnCard(card);
  showNotice('Your review was saved in this browser.');
});

function saveBudgetEstimate() {
  if (!selectedHostelKey) return;
  const utilities = budgetUtilities.value === '' ? '' : Number(budgetUtilities.value);
  const transport = budgetTransport.value === '' ? '' : Number(budgetTransport.value);
  if ((utilities !== '' && (!Number.isFinite(utilities) || utilities < 0))
    || (transport !== '' && (!Number.isFinite(transport) || transport < 0))) return;
  const updatedBudgets = {
    ...budgetEstimates,
    [selectedHostelKey]: { utilities, transport }
  };
  if (saveStore(budgetStoreKey, updatedBudgets)) budgetEstimates = updatedBudgets;
  renderBudgetTotal();
}

budgetUtilities.addEventListener('input', saveBudgetEstimate);
budgetTransport.addEventListener('input', saveBudgetEstimate);

function normalizeGhanaPhone(phone = '') {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('233')) return digits;
  if (digits.length === 10 && digits.startsWith('0')) return `233${digits.slice(1)}`;
  return '';
}

function setContactLink(link, href) {
  if (href) {
    link.href = href;
    link.removeAttribute('aria-disabled');
    link.removeAttribute('tabindex');
    link.removeAttribute('title');
    return;
  }
  link.removeAttribute('href');
  link.setAttribute('aria-disabled', 'true');
  link.tabIndex = -1;
  link.title = 'Landlord contact number not available';
}

function renderDetailMessages() {
  const announcement = document.createElement('p');
  announcement.className = 'detail-message-empty';
  announcement.textContent = 'No announcements are available for this hostel yet.';
  detailAnnouncements.replaceChildren(announcement);

  const hostelMessages = messages.filter((message) => message.hostelKey === selectedHostelKey);
  renderMessageHistory(
    detailConversationThread,
    hostelMessages,
    'No messages yet. Use “Message hostel” to start a conversation.'
  );
}

document.getElementById('detailPreviousPhoto').addEventListener('click', () => {
  showDetailPhoto(selectedPhotoIndex - 1);
});
document.getElementById('detailNextPhoto').addEventListener('click', () => {
  showDetailPhoto(selectedPhotoIndex + 1);
});
detailPhoto.addEventListener('click', () => {
  openPhotoViewer(
    selectedPhotos,
    selectedPhotoIndex,
    selectedHostel,
    selectedPhotoCategory
  );
});

function addContactOwnerAction(card) {
  const hasMissingDetails = [...card.querySelectorAll('.amenities span')]
    .some((item) => /details to be added/i.test(item.textContent));
  if (!hasMissingDetails) return;

  const phone = normalizeGhanaPhone(card.dataset.phone);
  const action = phone
    ? document.createElement('a')
    : document.createElement('button');
  action.className = 'contact-owner-button';
  action.textContent = 'Contact owner';
  if (phone) {
    const name = card.querySelector('h2').textContent;
    const message = encodeURIComponent(`Hello, I'm interested in ${name}. Is a room available?`);
    action.href = `https://wa.me/${phone}?text=${message}`;
    action.target = '_blank';
    action.rel = 'noopener noreferrer';
    action.setAttribute('aria-label', `Contact ${name} owner on WhatsApp`);
  } else {
    action.type = 'button';
    action.disabled = true;
    action.title = 'Add a verified WhatsApp number to enable this button.';
  }
  action.addEventListener('click', (event) => event.stopPropagation());
  card.querySelector('.card-actions').insertBefore(action, card.querySelector('.details-button'));
}

cards.forEach((card) => {
  addContactOwnerAction(card);

  const favoriteButton = card.querySelector('.favorite');
  favoriteButton.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleFavorite(card);
  });

  const cardPhoto = card.querySelector('.hostel-photo-image');
  if (cardPhoto) {
    cardPhoto.tabIndex = 0;
    cardPhoto.setAttribute('role', 'button');
    cardPhoto.setAttribute('aria-label', `View ${card.querySelector('h2').textContent} photo full screen`);
    cardPhoto.addEventListener('click', (event) => {
      event.stopPropagation();
      const photos = photosByHostel[card.dataset.name] || [];
      const currentPhoto = cardPhoto.getAttribute('src');
      const photoIndex = photos.findIndex((photo) => photo.src === currentPhoto);
      openPhotoViewer(photos, Math.max(photoIndex, 0), card.querySelector('h2').textContent);
    });
    cardPhoto.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      const photos = photosByHostel[card.dataset.name] || [];
      const currentPhoto = cardPhoto.getAttribute('src');
      const photoIndex = photos.findIndex((photo) => photo.src === currentPhoto);
      openPhotoViewer(photos, Math.max(photoIndex, 0), card.querySelector('h2').textContent);
    });
  }

  card.addEventListener('click', (event) => {
    if (event.target.closest('.gallery-button')) return;
    openHostelDetails(card);
  });

  card.addEventListener('keydown', (event) => {
    if (event.target !== card) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openHostelDetails(card);
    }
  });

  card.querySelector('.details-button').addEventListener('click', (event) => {
    event.stopPropagation();
    openHostelDetails(card);
  });

  card.querySelector('.hostel-compare').addEventListener('change', (event) => {
    const selected = document.querySelectorAll('.hostel-compare:checked');
    if (selected.length > 3) {
      event.target.checked = false;
      showNotice('Compare up to three hostels at a time.');
    }
    updateCompareButton();
  });
  card.querySelector('.hostel-compare').addEventListener('click', (event) => event.stopPropagation());
});

updateFavoriteButtons();
updateFilterButtons();
renderAllHostelAmenities();

function updateCompareButton() {
  const selected = [...document.querySelectorAll('.hostel-compare:checked')];
  compareCount.textContent = selected.length;
  compareButton.disabled = selected.length < 2 || selected.length > 3;
}

function compareValueRow(label, value) {
  const row = document.createElement('p');
  row.className = 'compare-value';
  const heading = document.createElement('span');
  heading.textContent = label;
  const content = document.createElement('strong');
  content.textContent = value;
  row.append(heading, content);
  return row;
}

compareButton.addEventListener('click', () => {
  const selectedCards = [...document.querySelectorAll('.hostel-compare:checked')]
    .map((checkbox) => checkbox.closest('.hostel-card'))
    .filter(Boolean);
  if (selectedCards.length < 2 || selectedCards.length > 3) return;
  compareTable.style.gridTemplateColumns = `repeat(${selectedCards.length}, minmax(0, 1fr))`;
  compareTable.replaceChildren(...selectedCards.map((card) => {
    const name = card.querySelector('h2').textContent;
    const location = card.querySelector('.hostel-heading p').textContent;
    const price = Number(card.dataset.price) > 0
      ? `GH₵${Number(card.dataset.price).toLocaleString()} / academic year`
      : 'Rent details to be added';
    const walkingTime = card.dataset.walkKsbMinutes
      ? `${card.dataset.walkKsbMinutes} minutes to KSB`
      : 'Not provided';
    const amenitySummary = hostelAmenities.map((amenity) => {
      const key = `amenity${amenity.key[0].toUpperCase()}${amenity.key.slice(1)}`;
      const value = card.dataset[key];
      return `${amenity.label}: ${value || 'not listed'}`;
    }).join(' · ');
    const reviews = getHostelReviews(card.dataset.name);
    const studentRating = averageRating(reviews);
    const waterRatings = reviews.map((review) => Number(review.waterRating))
      .filter((rating) => Number.isFinite(rating) && rating >= 1 && rating <= 5);
    const waterAverage = waterRatings.length
      ? waterRatings.reduce((sum, rating) => sum + rating, 0) / waterRatings.length
      : null;
    const item = document.createElement('article');
    item.className = 'compare-item';
    const title = document.createElement('h3');
    title.textContent = name;
    item.append(
      title,
      compareValueRow('Location', location),
      compareValueRow('Room type', card.dataset.type ? formatRoomType(card.dataset.type) : 'Not provided'),
      compareValueRow('Rent', price),
      compareValueRow('Walking time to KSB', walkingTime),
      compareValueRow('Amenities', amenitySummary),
      compareValueRow('Student rating', studentRating ? `${studentRating.toFixed(1)} / 5 (${reviews.length})` : 'No reviews yet'),
      compareValueRow('Student-reported water availability', waterAverage ? `${waterAverage.toFixed(1)} / 5 (${waterRatings.length})` : 'Not rated')
    );
    return item;
  }));
  compareDialog.showModal();
});

compareClose.addEventListener('click', () => compareDialog.close());
compareDialog.addEventListener('click', (event) => {
  if (event.target === compareDialog) compareDialog.close();
});

detailClose.addEventListener('click', () => detailDialog.close());

detailDialog.addEventListener('click', (event) => {
  if (event.target === detailDialog) detailDialog.close();
});

bookButton.addEventListener('click', () => {
  if (!selectedHostelKey || bookings.some((booking) => booking.hostelKey === selectedHostelKey && booking.status === 'Pending')) return;
  const booking = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    hostelKey: selectedHostelKey,
    hostelName: selectedHostel,
    status: 'Pending',
    requestedAt: new Date().toISOString()
  };
  const updatedBookings = [...bookings, booking];
  if (!saveStore(bookingStoreKey, updatedBookings)) return;
  bookings = updatedBookings;
  bookButton.textContent = 'Request pending';
  bookButton.disabled = true;
  renderBookings();
  showNotice(`Your booking request for ${selectedHostel} is pending hostel approval.`);
});

contactButton.addEventListener('click', () => {
  if (!selectedHostelKey) return;
  activeConversation = selectedHostelKey;
  detailDialog.close();
  window.location.hash = '#messages';
  showView();
});

function renderBookings() {
  const list = document.getElementById('bookingsList');
  const empty = document.getElementById('bookingsEmpty');
  list.replaceChildren();
  empty.hidden = bookings.length > 0;

  [...bookings].reverse().forEach((booking) => {
    const item = document.createElement('article');
    item.className = 'booking-card';
    const details = document.createElement('div');
    details.className = 'booking-details';
    const name = document.createElement('h3');
    name.textContent = booking.hostelName;
    const requested = document.createElement('p');
    requested.textContent = `Requested ${new Date(booking.requestedAt).toLocaleDateString()}`;
    const status = document.createElement('span');
    status.className = `booking-status ${booking.status.toLowerCase()}`;
    status.textContent = booking.status;
    details.append(name, requested, status);

    const actions = document.createElement('div');
    actions.className = 'booking-actions';
    const message = document.createElement('button');
    message.className = 'secondary-button';
    message.type = 'button';
    message.textContent = 'Message hostel';
    message.addEventListener('click', () => {
      activeConversation = booking.hostelKey;
      window.location.hash = '#messages';
      showView();
    });
    actions.append(message);
    if (booking.status === 'Pending') {
      const withdraw = document.createElement('button');
      withdraw.className = 'text-button';
      withdraw.type = 'button';
      withdraw.textContent = 'Withdraw request';
      withdraw.addEventListener('click', () => {
        const updatedBookings = bookings.map((itemToUpdate) =>
          itemToUpdate.id === booking.id ? { ...itemToUpdate, status: 'Cancelled' } : itemToUpdate
        );
        if (saveStore(bookingStoreKey, updatedBookings)) {
          bookings = updatedBookings;
          renderBookings();
          if (selectedHostelKey === booking.hostelKey) {
            bookButton.disabled = false;
            bookButton.textContent = 'Request booking';
          }
        }
      });
      actions.append(withdraw);
    }

    item.append(details, actions);
    list.append(item);
  });
}

function openConversation(hostelKey) {
  activeConversation = hostelKey;
  renderMessages();
  document.getElementById('messageInput').focus();
}

function renderMessageHistory(thread, conversationMessages, emptyText) {
  thread.replaceChildren();
  if (conversationMessages.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'view-empty';
    empty.textContent = emptyText;
    thread.append(empty);
    return;
  }

  conversationMessages.forEach((message) => {
    const bubble = document.createElement('article');
    bubble.className = `message-bubble ${message.sender}`;
    const text = document.createElement('p');
    text.textContent = message.text;
    const time = document.createElement('time');
    time.dateTime = message.sentAt;
    time.textContent = new Date(message.sentAt).toLocaleString();
    bubble.append(text, time);
    thread.append(bubble);
  });
  thread.scrollTop = thread.scrollHeight;
}

function renderMessages() {
  const list = document.getElementById('messageList');
  const empty = document.getElementById('messagesEmpty');
  const panel = document.getElementById('chatPanel');
  const thread = document.getElementById('chatThread');
  const conversations = new Map();
  messages.forEach((message) => conversations.set(message.hostelKey, message.hostelName));
  list.replaceChildren();

  if (conversations.size === 0) {
    empty.hidden = false;
    list.append(empty);
  } else {
    empty.hidden = true;
    [...conversations.entries()].forEach(([hostelKey, hostelName]) => {
      const conversationMessages = messages.filter((message) => message.hostelKey === hostelKey);
      const lastMessage = conversationMessages[conversationMessages.length - 1];
      const button = document.createElement('button');
      button.className = `conversation-item${activeConversation === hostelKey ? ' active' : ''}`;
      button.type = 'button';
      const title = document.createElement('strong');
      title.textContent = hostelName;
      const preview = document.createElement('span');
      preview.textContent = lastMessage.text;
      button.append(title, preview);
      button.addEventListener('click', () => openConversation(hostelKey));
      list.append(button);
    });
  }

  const activeMessages = messages.filter((message) => message.hostelKey === activeConversation);
  const activeHostelName = activeMessages.length
    ? activeMessages[activeMessages.length - 1].hostelName
    : cards.find((card) => card.dataset.name === activeConversation)?.querySelector('h2').textContent || '';
  panel.hidden = !activeConversation;
  if (!activeConversation) return;
  document.getElementById('chatTitle').textContent = activeHostelName;
  renderMessageHistory(thread, activeMessages, 'Start the conversation by sending a message to this hostel.');
}

document.getElementById('messageForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  if (!text || !activeConversation) return;
  const card = cards.find((item) => item.dataset.name === activeConversation);
  const message = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    hostelKey: activeConversation,
    hostelName: card ? card.querySelector('h2').textContent : activeConversation,
    sender: 'student',
    text,
    sentAt: new Date().toISOString()
  };
  const updatedMessages = [...messages, message];
  if (!saveStore(messageStoreKey, updatedMessages)) return;
  messages = updatedMessages;
  input.value = '';
  renderMessages();
});

document.getElementById('chatBackButton').addEventListener('click', () => {
  activeConversation = '';
  renderMessages();
});

document.querySelectorAll('.map-pin').forEach((pin) => {
  pin.addEventListener('click', () => {
    const card = cards.find((item) => item.dataset.name === pin.dataset.cardName);
    if (card) openHostelDetails(card);
  });
});

document.getElementById('mapReset').addEventListener('click', () => {
  searchInput.value = '';
  applyFilters();
  if (liveMap) liveMap.setView(knustCoordinates, 14);
});

const knustCoordinates = [6.6785135, -1.575422];
const locationButton = document.getElementById('locationButton');
const locationStatus = document.getElementById('locationStatus');
const schematicMap = document.getElementById('schematicMap');
const liveMapElement = document.getElementById('liveMap');
const locationConsentDialog = document.getElementById('locationConsentDialog');
const manualLocationDialog = document.getElementById('manualLocationDialog');
const manualLocationForm = document.getElementById('manualLocationForm');
const manualLocationInput = document.getElementById('manualLocationInput');
const manualLocationError = document.getElementById('manualLocationError');
let liveMap = null;
let locationWatchId = null;
let userLocationMarker = null;
let userAccuracyCircle = null;
let hasReceivedLocation = false;

const knownLocations = {
  'knust': { latitude: 6.6785135, longitude: -1.575422, label: 'KNUST' },
  'knust campus': { latitude: 6.6785135, longitude: -1.575422, label: 'KNUST' },
  'kotei': { latitude: 6.6673196, longitude: -1.5600854, label: 'Kotei' },
  'bomso': { latitude: 6.6845316, longitude: -1.5800191, label: 'Bomso' },
  'ayeduase': { latitude: 6.6750494, longitude: -1.5572698, label: 'Ayeduase' }
};
const locationPermissionDeniedCode = 1;
const locationUnavailableCode = 2;

function getCardDistance(card) {
  if (!userCoordinates) return Number.POSITIVE_INFINITY;
  const hostelLatitude = Number(card.dataset.lat);
  const hostelLongitude = Number(card.dataset.lng);
  if (!Number.isFinite(hostelLatitude) || !Number.isFinite(hostelLongitude)) {
    return Number.POSITIVE_INFINITY;
  }
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const latitudeDifference = toRadians(hostelLatitude - userCoordinates.latitude);
  const longitudeDifference = toRadians(hostelLongitude - userCoordinates.longitude);
  const startLatitude = toRadians(userCoordinates.latitude);
  const endLatitude = toRadians(hostelLatitude);
  const haversine = Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(startLatitude) * Math.cos(endLatitude) * Math.sin(longitudeDifference / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function getKsbWalkingMinutes(card) {
  const minutes = Number(card.dataset.walkKsbMinutes);
  return card.dataset.walkKsbMinutes !== ''
    && Number.isFinite(minutes)
    && minutes >= 0
    ? minutes
    : Number.POSITIVE_INFINITY;
}

function updateDistanceLabels() {
  const sortingByKsb = hostelSort.value === 'walk-ksb';
  cards.forEach((card) => {
    const label = card.querySelector('.distance-label');
    if (sortingByKsb) {
      const minutes = getKsbWalkingMinutes(card);
      label.textContent = Number.isFinite(minutes)
        ? `${minutes} min walk to KSB`
        : 'Walking time unavailable';
      label.title = Number.isFinite(minutes)
        ? 'Walking time provided for this hostel.'
        : 'Add a walking time to KSB to include this hostel in the walking-time sort.';
      label.classList.toggle('unavailable', !Number.isFinite(minutes));
      label.hidden = false;
      return;
    }
    if (!userCoordinates) {
      label.hidden = true;
      return;
    }
    if (!Number.isFinite(Number(card.dataset.lat)) || !Number.isFinite(Number(card.dataset.lng))) {
      label.textContent = 'Distance unavailable';
      label.title = 'Hostel location details have not been added.';
      label.classList.add('unavailable');
      label.hidden = false;
      return;
    }
    const distance = getCardDistance(card);
    label.textContent = `≈ ${distance < 0.1 ? '<0.1' : distance.toFixed(1)} km away`;
    label.title = 'Approximate straight-line distance. Hostel locations use neighborhood centers.';
    label.classList.remove('unavailable');
    label.hidden = false;
  });
  distanceNote.hidden = !userCoordinates && !sortingByKsb;
  distanceNote.textContent = sortingByKsb
    ? 'Only supplied walking times are available; hostels without a time appear last.'
    : 'Approximate straight-line distances from hostel area centers; actual routes may differ.';
  changeLocationButton.hidden = !userCoordinates;
  clearLocationButton.hidden = !userCoordinates;
}

function initializeLiveMap() {
  if (!window.L) return false;
  if (liveMap) return true;

  liveMap = L.map(liveMapElement).setView(knustCoordinates, 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(liveMap);
  L.circleMarker(knustCoordinates, {
    radius: 7,
    color: '#ffffff',
    weight: 2,
    fillColor: '#1f7568',
    fillOpacity: 1
  }).bindPopup('KNUST campus').addTo(liveMap);
  return true;
}

function showLiveMap(title, status) {
  schematicMap.hidden = true;
  liveMapElement.hidden = false;
  document.getElementById('locationPrivacy').hidden = false;
  document.getElementById('mapTitle').textContent = title;
  locationStatus.textContent = status;
  requestAnimationFrame(() => liveMap.invalidateSize());
}

function updateUserMarker(coordinates, accuracy, label) {
  if (!userLocationMarker) {
    userLocationMarker = L.circleMarker(coordinates, {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#3186e0',
      fillOpacity: 1
    }).addTo(liveMap);
  } else {
    userLocationMarker.setLatLng(coordinates);
  }

  if (accuracy !== null) {
    if (!userAccuracyCircle) {
      userAccuracyCircle = L.circle(coordinates, {
        radius: accuracy,
        color: '#3186e0',
        fillColor: '#3186e0',
        fillOpacity: 0.12,
        weight: 1
      }).addTo(liveMap);
    } else {
      userAccuracyCircle.setLatLng(coordinates).setRadius(accuracy);
    }
  } else if (userAccuracyCircle) {
    userAccuracyCircle.remove();
    userAccuracyCircle = null;
  }
  userLocationMarker.bindPopup(label);
}

function clearLocation(statusText) {
  if (locationWatchId !== null) {
    navigator.geolocation.clearWatch(locationWatchId);
    locationWatchId = null;
  }
  if (userLocationMarker) userLocationMarker.remove();
  if (userAccuracyCircle) userAccuracyCircle.remove();
  userLocationMarker = null;
  userAccuracyCircle = null;
  hasReceivedLocation = false;
  userCoordinates = null;
  if (liveMap) liveMap.setView(knustCoordinates, 14);
  schematicMap.hidden = false;
  liveMapElement.hidden = true;
  document.getElementById('locationPrivacy').hidden = true;
  document.getElementById('mapTitle').textContent = 'Hostel locations';
  locationButton.textContent = 'Use my location';
  locationStatus.textContent = statusText || 'Location off';
  hostelSort.value = 'recommended';
  updateDistanceLabels();
  applyFilters();
}

function openManualLocationDialog(message) {
  manualLocationError.textContent = message || '';
  manualLocationError.hidden = !message;
  manualLocationDialog.showModal();
  manualLocationInput.focus();
}

function requestLocationConsent(intent) {
  locationIntent = intent;
  locationConsentDialog.showModal();
}

function startLocationTracking() {
  if (!navigator.geolocation) {
    openManualLocationDialog('This browser does not support device location. Enter an area or coordinates instead.');
    return;
  }
  if (!initializeLiveMap()) {
    openManualLocationDialog('The interactive map could not load. Enter an area or coordinates to sort by distance.');
    return;
  }

  showLiveMap('Live map', 'Waiting for location…');
  locationButton.textContent = 'Stop live location';

  try {
    locationWatchId = navigator.geolocation.watchPosition((position) => {
      const { latitude, longitude } = position.coords;
      const coordinates = [latitude, longitude];
      const accuracy = position.coords.accuracy;
      userCoordinates = { latitude, longitude, label: 'Current location' };
      updateUserMarker(coordinates, accuracy, `You are here · accuracy ±${Math.round(accuracy)} m`);
      locationStatus.textContent = `Live · ±${Math.round(accuracy)} m`;
      locationButton.textContent = 'Stop live location';
      updateDistanceLabels();
      if (locationIntent === 'near-me') hostelSort.value = 'near-me';
      if (hostelSort.value === 'near-me') applyFilters();
      if (!hasReceivedLocation) {
        liveMap.setView(coordinates, 16);
        hasReceivedLocation = true;
      } else {
        liveMap.panTo(coordinates);
      }
    }, (error) => {
      const message = error.code === locationPermissionDeniedCode
        ? 'Location permission was denied. Allow location access in your browser settings to try again.'
        : error.code === locationUnavailableCode
          ? 'Your device could not determine a location right now. Try again outdoors or check your device settings.'
          : 'Getting your location took too long. Please try again.';
      clearLocation('Location unavailable');
      openManualLocationDialog(`${message} Enter an area or coordinates instead.`);
    }, {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 15000
    });
  } catch (error) {
    clearLocation('Location unavailable');
    openManualLocationDialog(`Could not start location tracking: ${error.message} Enter an area or coordinates instead.`);
  }
}

function parseManualLocation(value) {
  const normalized = value.trim().toLowerCase().replace(/(?:,\s*(?:kumasi|ghana|ashanti region))+$/, '');
  if (knownLocations[normalized]) return { ...knownLocations[normalized], approximate: true };

  const coordinates = normalized.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!coordinates) return null;
  const latitude = Number(coordinates[1]);
  const longitude = Number(coordinates[2]);
  if (latitude < 4.5 || latitude > 11.5 || longitude < -3.5 || longitude > 1.5) return null;
  return { latitude, longitude, label: 'Entered coordinates', approximate: false };
}

manualLocationForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const location = parseManualLocation(manualLocationInput.value);
  if (!location) {
    manualLocationError.textContent = 'We could not match that location. Try KNUST, Kotei, Bomso, Ayeduase, or latitude, longitude.';
    manualLocationError.hidden = false;
    manualLocationInput.focus();
    return;
  }
  const mapAvailable = initializeLiveMap();
  if (locationWatchId !== null) {
    navigator.geolocation.clearWatch(locationWatchId);
    locationWatchId = null;
  }
  userCoordinates = location;
  manualLocationDialog.close();
  if (mapAvailable) {
    showLiveMap(location.approximate ? 'Approximate location' : 'Entered location',
      location.approximate ? `Area · ${location.label}` : 'Entered coordinates');
    updateUserMarker([location.latitude, location.longitude], null,
      location.approximate ? `Approximate location · ${location.label}` : 'Entered location');
    liveMap.setView([location.latitude, location.longitude], 15);
    locationButton.textContent = 'Use GPS instead';
  } else {
    locationStatus.textContent = 'Map unavailable';
    locationButton.textContent = 'Use my location';
    showNotice('Your distances are available, but the live map could not load. Check your internet connection.');
  }
  updateDistanceLabels();
  if (locationIntent === 'near-me') hostelSort.value = 'near-me';
  if (hostelSort.value === 'near-me') applyFilters();
  locationIntent = 'map';
});

document.getElementById('confirmLocationButton').addEventListener('click', () => {
  locationConsentDialog.close();
  startLocationTracking();
});

document.getElementById('typeLocationButton').addEventListener('click', () => {
  locationConsentDialog.close();
  openManualLocationDialog();
});

function closeLocationConsent() {
  locationConsentDialog.close();
  locationIntent = 'map';
}

document.getElementById('locationConsentClose').addEventListener('click', closeLocationConsent);
document.getElementById('cancelLocationConsent').addEventListener('click', closeLocationConsent);
document.getElementById('manualLocationClose').addEventListener('click', () => manualLocationDialog.close());
document.getElementById('cancelManualLocation').addEventListener('click', () => manualLocationDialog.close());

locationButton.addEventListener('click', () => {
  if (locationWatchId !== null) {
    clearLocation('Location off');
    return;
  }
  requestLocationConsent('map');
});
