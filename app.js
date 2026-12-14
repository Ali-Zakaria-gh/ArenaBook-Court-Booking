// app.js - Controller and Routing Engine for ArenaBook

(function () {
  'use strict';

  // DOM Cache
  const roleSwitcher = document.getElementById('role-switcher');
  const appUserName = document.getElementById('app-user-name');
  const appUserAvatar = document.getElementById('app-user-avatar');
  const appUserRoleLabel = document.getElementById('app-user-role-label');
  const welcomeTitle = document.getElementById('dynamic-welcome-title');
  const welcomeSubtitle = document.getElementById('dynamic-welcome-subtitle');

  // Sidebar Group Views
  const navPlayerGroup = document.getElementById('nav-player-group');
  const navOwnerGroup = document.getElementById('nav-owner-group');
  const navAdminGroup = document.getElementById('nav-admin-group');

  // Views List
  const allViews = [
    'view-player-courts', 'view-player-matching', 'view-player-bookings',
    'view-owner-analytics', 'view-owner-bookings', 'view-owner-listings',
    'view-admin-dashboard', 'view-admin-moderation', 'view-admin-financials'
  ];

  // Current active sub-tab view ID
  let currentActiveTab = 'view-player-courts';

  // Selected Booking Details State
  let selectedCourt = null;
  let selectedSlot = null;
  let selectedDate = null;
  let selectedDuration = 1;

  // Active Promo Code
  let promoDiscount = 0;

  // Mock User Profiles
  const PROFILES = {
    player: { name: 'Ahmad Al-Ghamdi', avatar: 'A', role: 'Premium Player' },
    owner: { name: 'Falcon Sport Arena Owner', avatar: 'F', role: 'Facility Partner' },
    admin: { name: 'Super Administrator', avatar: 'S', role: 'Platform Chief' }
  };

  // --- Initializer ---
  function init() {
    setupEventListeners();
    applyRoleContext(window.AppState.currentRole);
    routeToTab(currentActiveTab);
    
    // Auto-fill today's date in pickers
    const todayStr = new Date('2026-06-14').toISOString().split('T')[0];
    document.getElementById('booking-date-picker').value = todayStr;
    document.getElementById('manual-booking-date').value = todayStr;
    document.getElementById('post-player-date').value = todayStr;
    selectedDate = todayStr;

    // Load initial listings
    renderPlayerCourts();
    renderPlayerMatching();
    renderMyBookings();
  }

  // --- Event Listeners setup ---
  function setupEventListeners() {
    // Role switcher toggle
    roleSwitcher.addEventListener('click', (e) => {
      const btn = e.target.closest('.role-btn');
      if (!btn) return;
      const role = btn.dataset.role;
      window.AppState.setRole(role);
    });

    window.addEventListener('roleChanged', (e) => {
      applyRoleContext(e.detail);
    });

    // Sidebar Navigation Click
    document.querySelectorAll('.sidebar .nav-item').forEach(item => {
      item.addEventListener('click', () => {
        const targetView = item.dataset.target;
        routeToTab(targetView);
      });
    });

    // Search input filtering
    document.getElementById('court-search-input').addEventListener('input', () => {
      renderPlayerCourts();
    });

    // Sports filter pills selection
    document.getElementById('sports-filter-container').addEventListener('click', (e) => {
      const btn = e.target.closest('.sport-filter-btn');
      if (!btn) return;
      document.querySelectorAll('.sport-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderPlayerCourts();
    });

    // Booking Details updates
    document.getElementById('booking-date-picker').addEventListener('change', (e) => {
      selectedDate = e.target.value;
      updateSlotsAvailability();
    });

    document.getElementById('booking-duration-select').addEventListener('change', (e) => {
      selectedDuration = parseInt(e.target.value);
      updateTotalSummary();
    });

    // Checkout button inside Court Details modal
    document.getElementById('checkout-booking-btn').addEventListener('click', () => {
      if (!selectedSlot) {
        showToast('Please select an available time slot first.');
        return;
      }
      openPaymentCheckout();
    });

    // Promo code trigger
    document.getElementById('apply-promo-btn').addEventListener('click', (e) => {
      e.preventDefault();
      const code = document.getElementById('pay-promo-input').value.trim().toUpperCase();
      if (code === 'ARENA50') {
        promoDiscount = 0.5;
        showToast('50% promo code applied successfully!');
        updateTotalSummary();
      } else {
        showToast('Invalid promo code.');
      }
    });

    // Payment Confirm Trigger
    document.getElementById('pay-now-btn').addEventListener('click', () => {
      processPayment();
    });

    // Find Player Hosting Form submission
    document.getElementById('post-player-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const hostName = document.getElementById('post-player-hostname').value;
      const courtId = document.getElementById('post-player-court-select').value;
      const court = window.AppState.courts.find(c => c.id === courtId);
      const date = document.getElementById('post-player-date').value;
      const timeSlot = document.getElementById('post-player-timeslot').value;
      const missingPlayers = document.getElementById('post-player-missing-count').value;
      const requiredPositions = document.getElementById('post-player-positions').value.split(',').map(p => p.trim());

      window.AppState.createPlayerRequest({
        hostName,
        courtId,
        courtName: court.name,
        sport: court.sport,
        date,
        timeSlot,
        missingPlayers,
        requiredPositions
      });

      closeModal('modal-post-player');
      showToast('Matchmaking card published successfully!');
      renderPlayerMatching();
    });

    // Review Submission
    document.getElementById('add-review-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const courtId = document.getElementById('review-court-id').value;
      const userName = document.getElementById('review-username').value;
      const rating = document.querySelector('.star-select-btn.active:last-of-type').dataset.rating || 5;
      const comment = document.getElementById('review-comment').value;

      window.AppState.addReview(courtId, { userName, rating, comment });
      
      closeModal('modal-add-review');
      showToast('Review submitted successfully!');
      
      // Refresh views
      if (selectedCourt && selectedCourt.id === courtId) {
        selectedCourt = window.AppState.courts.find(c => c.id === courtId);
        openCourtDetails(selectedCourt.id);
      }
      renderPlayerCourts();
    });

    // Review Star selectors
    document.getElementById('stars-selector-container').addEventListener('click', (e) => {
      const btn = e.target.closest('.star-select-btn');
      if (!btn) return;
      const rating = parseInt(btn.dataset.rating);
      document.querySelectorAll('.star-select-btn').forEach(b => {
        const r = parseInt(b.dataset.rating);
        if (r <= rating) {
          b.classList.add('active');
        } else {
          b.classList.remove('active');
        }
      });
    });

    // Open matchmaking posting modal
    document.getElementById('open-post-player-modal-btn').addEventListener('click', () => {
      const select = document.getElementById('post-player-court-select');
      select.innerHTML = window.AppState.courts.map(c => `<option value="${c.id}">${c.name} (${c.sport})</option>`).join('');
      document.getElementById('post-player-hostname').value = PROFILES.player.name;
      openModal('modal-post-player');
    });

    // Add Court modal trigger (Owner)
    document.getElementById('open-add-court-modal-btn').addEventListener('click', () => {
      document.getElementById('court-form-title').innerText = 'Add New Court Listing';
      document.getElementById('court-listing-form').reset();
      document.getElementById('edit-court-id').value = '';
      openModal('modal-court-form');
    });

    // Manual offline booking (Owner)
    document.getElementById('open-manual-booking-btn').addEventListener('click', () => {
      const select = document.getElementById('manual-court-select');
      select.innerHTML = window.AppState.courts.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
      document.getElementById('manual-booking-form').reset();
      document.getElementById('manual-client-name').value = 'Walk-in Guest';
      
      // Auto price
      const courtId = select.value;
      const court = window.AppState.courts.find(c => c.id === courtId);
      document.getElementById('manual-booking-price').value = court ? court.price : 50;

      select.addEventListener('change', () => {
        const selected = window.AppState.courts.find(c => c.id === select.value);
        document.getElementById('manual-booking-price').value = selected ? selected.price : 50;
      });

      openModal('modal-manual-booking');
    });

    // Manual booking submission
    document.getElementById('manual-booking-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const userName = document.getElementById('manual-client-name').value;
      const courtId = document.getElementById('manual-court-select').value;
      const court = window.AppState.courts.find(c => c.id === courtId);
      const date = document.getElementById('manual-booking-date').value;
      const timeSlot = document.getElementById('manual-booking-timeslot').value;
      const duration = parseInt(document.getElementById('manual-booking-duration').value);
      const pricePaid = parseFloat(document.getElementById('manual-booking-price').value);

      window.AppState.createBooking({
        courtId,
        courtName: court.name,
        sport: court.sport,
        date,
        timeSlot,
        duration,
        pricePaid,
        userName
      });

      closeModal('modal-manual-booking');
      showToast('Manual reservation added successfully!');
      renderOwnerBookings();
      renderOwnerAnalytics();
    });

    // Court Listing form submission (B2B & Admin)
    document.getElementById('court-listing-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('court-form-name').value;
      const sport = document.getElementById('court-form-sport').value;
      const price = parseFloat(document.getElementById('court-form-price').value);
      const location = document.getElementById('court-form-location').value;
      const image = document.getElementById('court-form-image').value;
      const description = document.getElementById('court-form-description').value;

      // Extract checked amenities
      const amenities = [];
      document.querySelectorAll('#court-form-amenities-grid input[type="checkbox"]:checked').forEach(cb => {
        amenities.push(cb.value);
      });

      const courtId = document.getElementById('edit-court-id').value;

      if (courtId) {
        // Edit mode
        window.AppState.updateCourt(courtId, { name, sport, price, location, image, description, amenities });
        showToast('Court listing updated successfully!');
      } else {
        // Create mode
        window.AppState.addCourt({ name, sport, price, location, image, description, amenities });
        showToast('New court listing added successfully!');
      }

      closeModal('modal-court-form');
      
      // Refresh
      if (window.AppState.currentRole === 'owner') {
        renderOwnerListings();
      } else if (window.AppState.currentRole === 'admin') {
        renderAdminModeration();
      }
      renderPlayerCourts();
    });

    // Timeframe toggle event
    document.getElementById('chart-timeframe-toggles').addEventListener('click', (e) => {
      const btn = e.target.closest('.chart-toggle-btn');
      if (!btn) return;
      document.querySelectorAll('.chart-toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderOwnerAnalytics();
    });

    // Write review button inside Details modal
    document.getElementById('open-add-review-btn').addEventListener('click', () => {
      if (!selectedCourt) return;
      document.getElementById('review-court-id').value = selectedCourt.id;
      document.getElementById('review-court-title-lbl').innerText = `Rate your experience at ${selectedCourt.name}`;
      document.getElementById('review-username').value = PROFILES.player.name;
      document.getElementById('review-comment').value = '';
      openModal('modal-add-review');
    });
  }

  // --- Role contextual UI loading ---
  function applyRoleContext(role) {
    // Modify profile card
    const profile = PROFILES[role];
    appUserName.innerText = profile.name;
    appUserAvatar.innerText = profile.avatar;
    appUserRoleLabel.innerText = profile.role;

    // Apply switcher dataset state for CSS slider motion
    roleSwitcher.dataset.role = role;
    document.querySelectorAll('.role-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.role === role);
    });

    // Set colors root variables
    const colors = {
      player: 'var(--color-football)',
      owner: 'var(--color-basketball)',
      admin: 'var(--color-padel)'
    };
    document.documentElement.style.setProperty('--color-primary', colors[role]);

    // Show/hide Sidebar nav links
    navPlayerGroup.style.display = role === 'player' ? 'block' : 'none';
    navOwnerGroup.style.display = role === 'owner' ? 'block' : 'none';
    navAdminGroup.style.display = role === 'admin' ? 'block' : 'none';

    // Route to appropriate view
    if (role === 'player') {
      welcomeTitle.innerText = 'Find Your Court';
      welcomeSubtitle.innerText = 'Book high-quality sports arenas in seconds';
      routeToTab('view-player-courts');
      renderPlayerCourts();
    } else if (role === 'owner') {
      welcomeTitle.innerText = 'B2B Vendor Console';
      welcomeSubtitle.innerText = 'Monitor occupancy, reservations, and income statistics';
      routeToTab('view-owner-analytics');
      renderOwnerAnalytics();
    } else if (role === 'admin') {
      welcomeTitle.innerText = 'App Control Master';
      welcomeSubtitle.innerText = 'Moderate listings, users, and audit platform finances';
      routeToTab('view-admin-dashboard');
      renderAdminDashboard();
    }
  }

  // --- Tab Routing Logic ---
  function routeToTab(tabId) {
    currentActiveTab = tabId;

    // Hide all views, show selected
    allViews.forEach(v => {
      const element = document.getElementById(v);
      if (element) {
        element.classList.toggle('active', v === tabId);
      }
    });

    // Update active state in sidebar navigation links
    document.querySelectorAll('.sidebar .nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.target === tabId);
    });

    // Specific triggers on tabs loading
    if (tabId === 'view-player-courts') {
      renderPlayerCourts();
    } else if (tabId === 'view-player-matching') {
      renderPlayerMatching();
    } else if (tabId === 'view-player-bookings') {
      renderMyBookings();
    } else if (tabId === 'view-owner-analytics') {
      renderOwnerAnalytics();
    } else if (tabId === 'view-owner-bookings') {
      renderOwnerBookings();
    } else if (tabId === 'view-owner-listings') {
      renderOwnerListings();
    } else if (tabId === 'view-admin-dashboard') {
      renderAdminDashboard();
    } else if (tabId === 'view-admin-moderation') {
      renderAdminModeration();
    } else if (tabId === 'view-admin-financials') {
      renderAdminFinancials();
    }
  }

  // --- Player Interface Renderers ---

  function renderPlayerCourts() {
    const grid = document.getElementById('courts-list-grid');
    grid.innerHTML = '';

    const searchQuery = document.getElementById('court-search-input').value.toLowerCase();
    const activeSportFilter = document.querySelector('.sport-filter-btn.active').dataset.sport;

    const filtered = window.AppState.courts.filter(court => {
      const matchesSearch = court.name.toLowerCase().includes(searchQuery) || court.location.toLowerCase().includes(searchQuery);
      const matchesSport = activeSportFilter === 'all' || court.sport === activeSportFilter;
      return matchesSearch && matchesSport;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column: span 3; text-align: center; color: var(--text-muted); padding: 3rem;">No courts match your search filter criteria.</div>`;
      return;
    }

    filtered.forEach(court => {
      const card = document.createElement('div');
      card.className = `glass-card court-card`;
      card.dataset.sport = court.sport;
      card.innerHTML = `
        <div class="court-image-wrapper">
          <img src="${court.image}" alt="${court.name}">
          <div class="court-badge badge-${court.sport}">
            <span>${court.sport}</span>
          </div>
          <div class="court-price-tag">$${court.price}<span>/hr</span></div>
        </div>
        <div class="court-details">
          <div class="court-title-row">
            <h4 class="court-name">${court.name}</h4>
            <div class="court-rating">
              <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              <span>${court.rating || 'New'}</span>
            </div>
          </div>
          <div class="court-location">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            <span>${court.location}</span>
          </div>
          <div class="court-amenities-pills">
            ${court.amenities.slice(0, 3).map(a => `<span class="amenity-pill">${a}</span>`).join('')}
            ${court.amenities.length > 3 ? `<span class="amenity-pill">+${court.amenities.length - 3}</span>` : ''}
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        openCourtDetails(court.id);
      });
      grid.appendChild(card);
    });
  }

  function renderPlayerMatching() {
    const grid = document.getElementById('matching-posts-grid');
    grid.innerHTML = '';

    const posts = window.AppState.playerRequests;

    if (posts.length === 0) {
      grid.innerHTML = `<div style="grid-column: span 3; text-align: center; color: var(--text-muted); padding: 3rem;">No active matching slots listed at the moment.</div>`;
      return;
    }

    posts.forEach(post => {
      const card = document.createElement('div');
      card.className = `glass-card match-card`;
      
      const joinedAvatarsHtml = post.joinedPlayers.map(name => {
        const letter = name.slice(0,1).toUpperCase();
        return `<div class="joined-avatar-circle" title="${name}">${letter}</div>`;
      }).join('');

      const hasJoined = post.joinedPlayers.includes(PROFILES.player.name);
      const isFilled = post.status === 'filled' || post.missingPlayers === 0;

      card.innerHTML = `
        <div class="match-header-row">
          <div class="host-profile">
            <div class="host-avatar">${post.hostName.slice(0,1).toUpperCase()}</div>
            <div class="host-name-box">
              <span class="host-name" style="font-weight: 700; font-size: 0.9rem;">${post.hostName}</span>
              <span class="host-label">Organizer</span>
            </div>
          </div>
          <span class="match-sport-badge badge-${post.sport}" style="color: var(--color-${post.sport})">${post.sport}</span>
        </div>

        <div class="match-details-table">
          <div class="match-detail-item" style="grid-column: span 2;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><path d="M9 3v18"></path></svg>
            <span><strong>Court:</strong> ${post.courtName}</span>
          </div>
          <div class="match-detail-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            <span>${post.date}</span>
          </div>
          <div class="match-detail-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            <span>${post.timeSlot}</span>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem;">
            <span style="color: var(--text-muted)">Required Positions:</span>
            <span style="color: #fff; font-weight: bold;">${post.requiredPositions.join(', ')}</span>
          </div>
        </div>

        <div class="match-joiners-box">
          <span class="joiners-label">Current Joined:</span>
          <div class="joiners-list">
            <div class="joined-avatars">
              ${joinedAvatarsHtml}
            </div>
            ${post.joinedPlayers.length === 0 ? `<span style="font-size: 0.75rem; color: var(--text-dark)">No players joined yet</span>` : ''}
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: auto; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
          <span style="font-size: 0.85rem; color: var(--color-warning); font-weight: bold;">
            ${isFilled ? 'Slot Full' : `${post.missingPlayers} players needed`}
          </span>
          
          <button class="btn-accent join-match-btn" data-id="${post.id}" ${isFilled || hasJoined ? 'disabled' : ''}>
            ${hasJoined ? 'Joined' : isFilled ? 'Filled' : 'Join Game'}
          </button>
        </div>
      `;

      const joinBtn = card.querySelector('.join-match-btn');
      joinBtn.addEventListener('click', () => {
        window.AppState.joinPlayerRequest(post.id, PROFILES.player.name);
        showToast('Joined group successfully! Get ready to play.');
        renderPlayerMatching();
      });

      grid.appendChild(card);
    });
  }

  function renderMyBookings() {
    const tbody = document.getElementById('player-bookings-table-body');
    tbody.innerHTML = '';

    // Filter bookings belonging to Player profile
    const bookings = window.AppState.bookings.filter(b => b.userName === PROFILES.player.name || b.userName === 'Test User (Solo)');

    if (bookings.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 2rem;">You don't have any bookings yet.</td></tr>`;
      return;
    }

    // Sort by creation date
    bookings.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    bookings.forEach(b => {
      const tr = document.createElement('tr');
      
      const isPast = new Date(b.date) < new Date('2026-06-14');
      let actionBtnHtml = '';
      if (b.status === 'approved') {
        if (isPast) {
          actionBtnHtml = `<button class="btn-accent write-rev-btn-table" data-court-id="${b.courtId}" style="padding: 0.35rem 0.75rem; font-size: 0.75rem;">Rate Court</button>`;
        } else {
          actionBtnHtml = `<button class="btn-accent cancel-booking-btn-table" data-id="${b.id}" style="padding: 0.35rem 0.75rem; font-size: 0.75rem; border-color: var(--color-danger); color: var(--color-danger);">Cancel</button>`;
        }
      }

      tr.innerHTML = `
        <td><strong>#${b.id}</strong></td>
        <td>${b.courtName}</td>
        <td><span class="match-sport-badge badge-${b.sport}" style="color: var(--color-${b.sport})">${b.sport}</span></td>
        <td>${b.date}</td>
        <td>${b.timeSlot}</td>
        <td><strong>$${b.pricePaid}</strong></td>
        <td><span class="status-badge status-${b.status}">${b.status}</span></td>
        <td>${actionBtnHtml}</td>
      `;

      // Wire events
      const reviewBtn = tr.querySelector('.write-rev-btn-table');
      if (reviewBtn) {
        reviewBtn.addEventListener('click', () => {
          selectedCourt = window.AppState.courts.find(c => c.id === b.courtId);
          document.getElementById('review-court-id').value = b.courtId;
          document.getElementById('review-court-title-lbl').innerText = `Rate your experience at ${b.courtName}`;
          document.getElementById('review-username').value = PROFILES.player.name;
          document.getElementById('review-comment').value = '';
          openModal('modal-add-review');
        });
      }

      const cancelBtn = tr.querySelector('.cancel-booking-btn-table');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          if (confirm('Are you sure you want to cancel this booking?')) {
            window.AppState.cancelBooking(b.id);
            showToast('Booking cancelled successfully.');
            renderMyBookings();
          }
        });
      }

      tbody.appendChild(tr);
    });
  }

  // --- Modal Openers ---
  function openCourtDetails(courtId) {
    selectedCourt = window.AppState.courts.find(c => c.id === courtId);
    if (!selectedCourt) return;

    // Reset details selections
    selectedSlot = null;
    promoDiscount = 0;
    document.getElementById('pay-promo-input').value = '';

    document.getElementById('detail-court-img').src = selectedCourt.image;
    
    // Set Badge class based on sport
    const badge = document.getElementById('detail-court-sport-badge');
    badge.className = `court-badge badge-${selectedCourt.sport}`;
    badge.innerText = selectedCourt.sport;

    document.getElementById('detail-court-name').innerText = selectedCourt.name;
    document.getElementById('detail-court-rating-label').querySelector('span').innerText = selectedCourt.rating || 'New';
    document.getElementById('detail-court-location').querySelector('span').innerText = selectedCourt.location;
    document.getElementById('detail-court-desc').innerText = selectedCourt.description;

    // Amenities list
    document.getElementById('detail-court-amenities').innerHTML = selectedCourt.amenities.map(a => `<span class="amenity-pill">${a}</span>`).join('');

    // Reviews list
    const reviewsList = document.getElementById('detail-court-reviews-list');
    if (selectedCourt.reviews && selectedCourt.reviews.length > 0) {
      reviewsList.innerHTML = selectedCourt.reviews.map(r => `
        <div class="review-item">
          <div class="review-meta">
            <span class="review-author">${r.userName}</span>
            <span class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          </div>
          <p class="review-comment">${r.comment}</p>
          <span style="font-size: 0.7rem; color: var(--text-dark); align-self: flex-end;">${r.date}</span>
        </div>
      `).join('');
    } else {
      reviewsList.innerHTML = `<span style="font-size: 0.8rem; color: var(--text-muted); text-align: center; display: block; padding: 1rem;">No reviews yet. Be the first to leave feedback!</span>`;
    }

    // Refresh Slots availability
    updateSlotsAvailability();
    updateTotalSummary();

    openModal('modal-court-details');
  }

  function updateSlotsAvailability() {
    const slotsGrid = document.getElementById('booking-slots-grid');
    slotsGrid.innerHTML = '';

    const allSlots = [
      '09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00',
      '14:00 - 15:00', '15:00 - 16:00', '16:00 - 17:00',
      '17:00 - 18:00', '18:00 - 19:00', '19:00 - 20:00',
      '20:00 - 21:00', '21:00 - 22:00'
    ];

    // Find all active approved bookings for this court and date
    const dateSelectedStr = document.getElementById('booking-date-picker').value;
    const bookedSlots = window.AppState.bookings
      .filter(b => b.courtId === selectedCourt.id && b.date === dateSelectedStr && b.status === 'approved')
      .map(b => b.timeSlot);

    allSlots.forEach(slot => {
      const btn = document.createElement('div');
      btn.className = 'slot-item';
      btn.innerText = slot;

      const isBooked = bookedSlots.includes(slot);
      if (isBooked) {
        btn.classList.add('booked');
      } else {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.slots-container .slot-item').forEach(el => el.classList.remove('selected'));
          btn.classList.add('selected');
          selectedSlot = slot;
          updateTotalSummary();
        });
      }

      slotsGrid.appendChild(btn);
    });
  }

  function updateTotalSummary() {
    if (!selectedCourt) return;
    let base = selectedCourt.price * selectedDuration;
    let discounted = base * (1 - promoDiscount);
    document.getElementById('booking-summary-total').innerText = `$${discounted.toFixed(2)}`;
  }

  function openPaymentCheckout() {
    closeModal('modal-court-details');

    // Reset views
    document.getElementById('payment-step-form').style.display = 'flex';
    document.getElementById('payment-success-screen').style.display = 'none';

    // Auto-fill values
    document.getElementById('pay-card-name').value = PROFILES.player.name;

    openModal('modal-payment');
  }

  function processPayment() {
    const payBtn = document.getElementById('pay-now-btn');
    payBtn.innerText = 'Authorizing Gateway...';
    payBtn.disabled = true;

    // Simulate 1.5s delay
    setTimeout(() => {
      // Complete booking state update
      let finalPrice = selectedCourt.price * selectedDuration * (1 - promoDiscount);

      const booking = window.AppState.createBooking({
        courtId: selectedCourt.id,
        courtName: selectedCourt.name,
        sport: selectedCourt.sport,
        date: selectedDate,
        timeSlot: selectedSlot,
        duration: selectedDuration,
        pricePaid: finalPrice,
        userName: PROFILES.player.name
      });

      // Update success overlay labels
      document.getElementById('success-booking-id-label').innerText = `Booking ID: #${booking.id}`;
      document.getElementById('payment-step-form').style.display = 'none';
      document.getElementById('payment-success-screen').style.display = 'flex';

      showToast(`Booking #${booking.id} created successfully!`);

      // Reset pay button
      payBtn.innerText = 'Pay & Confirm Booking';
      payBtn.disabled = false;

      // Refresh listings
      renderPlayerCourts();
      renderMyBookings();
    }, 1500);
  }

  // --- B2B Court Owner Dashboard Renderers ---

  function renderOwnerAnalytics() {
    const timeframe = document.querySelector('.chart-toggle-btn.active').dataset.timeframe;
    const analytics = window.AppState.getAnalytics(timeframe);

    // Set stats summary
    document.getElementById('owner-stat-revenue').innerText = `$${analytics.summary.totalRevenue.toFixed(0)}`;
    document.getElementById('owner-stat-hours').innerText = `${analytics.summary.bookedHours}h`;
    document.getElementById('owner-stat-days').innerText = analytics.summary.activeDays;
    document.getElementById('owner-stat-occupancy').innerText = `${analytics.summary.occupancyRate}%`;

    // Render SVG Chart
    renderRevenueSVGChart(analytics.chart);

    // Render sport occupancy progress bars
    renderSportOccupancyBars();
  }

  function renderRevenueSVGChart(chartData) {
    const container = document.getElementById('revenue-chart-container');
    container.innerHTML = '';

    const keys = Object.keys(chartData);
    const values = Object.values(chartData);
    const maxVal = Math.max(...values, 100); // Guard division by zero, min scale 100

    const width = container.clientWidth || 500;
    const height = 240;
    const paddingLeft = 40;
    const paddingRight = 10;
    const paddingTop = 20;
    const paddingBottom = 30;

    const chartW = width - paddingLeft - paddingRight;
    const chartH = height - paddingTop - paddingBottom;

    // Create SVG Node
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    // Definitions for chart gradients
    svg.innerHTML = `
      <defs>
        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--color-primary)" stop-opacity="0.8"/>
          <stop offset="100%" stop-color="var(--color-primary)" stop-opacity="0.1"/>
        </linearGradient>
        <linearGradient id="chartGradHover" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--color-primary)" stop-opacity="1"/>
          <stop offset="100%" stop-color="var(--color-primary)" stop-opacity="0.3"/>
        </linearGradient>
      </defs>
    `;

    // Draw grid horizontal lines
    const numGridLines = 4;
    for (let i = 0; i <= numGridLines; i++) {
      const y = paddingTop + (chartH / numGridLines) * i;
      const val = maxVal - (maxVal / numGridLines) * i;

      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", paddingLeft);
      line.setAttribute("y1", y);
      line.setAttribute("x2", width - paddingRight);
      line.setAttribute("y2", y);
      line.setAttribute("class", "chart-gridline");
      svg.appendChild(line);

      // Y-axis Labels
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", paddingLeft - 8);
      text.setAttribute("y", y + 4);
      text.setAttribute("fill", "var(--text-muted)");
      text.setAttribute("font-size", "10px");
      text.setAttribute("text-anchor", "end");
      text.textContent = `$${Math.round(val)}`;
      svg.appendChild(text);
    }

    // Draw bars
    const barSpacing = chartW / keys.length;
    const barWidth = Math.max(barSpacing * 0.5, 12);

    keys.forEach((key, idx) => {
      const val = values[idx];
      const barH = (val / maxVal) * chartH;
      const x = paddingLeft + barSpacing * idx + (barSpacing - barWidth) / 2;
      const y = paddingTop + chartH - barH;

      // Draw Bar Rect
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", x);
      rect.setAttribute("y", paddingTop + chartH); // Start from bottom for animation trigger
      rect.setAttribute("width", barWidth);
      rect.setAttribute("height", 0);
      rect.setAttribute("class", "chart-bar");
      
      // Hover tooltips values
      rect.setAttribute("title", `${key}: $${val}`);

      // Append rect
      svg.appendChild(rect);

      // Trigger animation
      setTimeout(() => {
        rect.setAttribute("y", y);
        rect.setAttribute("height", barH);
      }, 50);

      // X-Axis Labels
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", x + barWidth / 2);
      text.setAttribute("y", paddingTop + chartH + 18);
      text.setAttribute("class", "chart-label-text");
      
      // Trim long dates
      let label = key;
      if (key.length > 8) {
        label = key.slice(5); // Show MM-DD
      }
      text.textContent = label;
      svg.appendChild(text);

      // Draw exact value on hover or just on top if space permits
      if (val > 0) {
        const valText = document.createElementNS("http://www.w3.org/2000/svg", "text");
        valText.setAttribute("x", x + barWidth / 2);
        valText.setAttribute("y", y - 6);
        valText.setAttribute("class", "chart-value-text");
        valText.textContent = `$${val}`;
        svg.appendChild(valText);
      }
    });

    container.appendChild(svg);
  }

  function renderSportOccupancyBars() {
    const barsContainer = document.getElementById('sport-occupancy-progress-bars');
    barsContainer.innerHTML = '';

    const bookings = window.AppState.bookings.filter(b => b.status === 'approved');
    const sportsCounts = { football: 0, basketball: 0, padel: 0, tennis: 0, volleyball: 0 };
    
    bookings.forEach(b => {
      if (sportsCounts[b.sport] !== undefined) {
        sportsCounts[b.sport] += b.duration;
      }
    });

    const totalHours = Object.values(sportsCounts).reduce((sum, h) => sum + h, 0) || 1;

    Object.keys(sportsCounts).forEach(sport => {
      const hours = sportsCounts[sport];
      const percentage = Math.round((hours / totalHours) * 100);

      const row = document.createElement('div');
      row.innerHTML = `
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-bottom: 0.25rem;">
          <span style="text-transform: capitalize; font-weight: 700; color: #fff;">${sport}</span>
          <span style="color: var(--text-muted);">${hours} hrs (${percentage}%)</span>
        </div>
        <div style="width: 100%; height: 8px; background: rgba(255,255,255,0.03); border-radius: 4px; overflow: hidden; border: 1px solid rgba(255,255,255,0.05);">
          <div style="width: ${percentage}%; height: 100%; background: var(--color-${sport}); border-radius: 4px; box-shadow: 0 0 8px var(--color-${sport});"></div>
        </div>
      `;
      barsContainer.appendChild(row);
    });
  }

  function renderOwnerBookings() {
    const tbody = document.getElementById('owner-bookings-table-body');
    tbody.innerHTML = '';

    // Sort by date/time
    const sorted = [...window.AppState.bookings].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    sorted.forEach(b => {
      const tr = document.createElement('tr');

      let actionHtml = '';
      if (b.status === 'approved') {
        actionHtml = `<button class="btn-accent cancel-res-btn" data-id="${b.id}" style="padding: 0.35rem 0.75rem; font-size: 0.75rem; border-color: var(--color-danger); color: var(--color-danger)">Cancel Slot</button>`;
      } else if (b.status === 'pending') {
        actionHtml = `
          <button class="btn-accent approve-res-btn" data-id="${b.id}" style="padding: 0.35rem 0.75rem; font-size: 0.75rem; border-color: var(--color-success); color: var(--color-success)">Approve</button>
          <button class="btn-accent cancel-res-btn" data-id="${b.id}" style="padding: 0.35rem 0.75rem; font-size: 0.75rem; border-color: var(--color-danger); color: var(--color-danger)">Reject</button>
        `;
      }

      tr.innerHTML = `
        <td><strong>#${b.id}</strong></td>
        <td>${b.courtName}</td>
        <td><span class="match-sport-badge badge-${b.sport}" style="color: var(--color-${b.sport})">${b.sport}</span></td>
        <td>${b.userName}</td>
        <td>${b.date}</td>
        <td>${b.timeSlot}</td>
        <td><strong>$${b.pricePaid}</strong></td>
        <td><span class="status-badge status-${b.status}">${b.status}</span></td>
        <td>${actionHtml}</td>
      `;

      // Events
      const cancelBtn = tr.querySelector('.cancel-res-btn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          if (confirm('Cancel this reservation?')) {
            window.AppState.cancelBooking(b.id);
            showToast(`Reservation #${b.id} cancelled.`);
            renderOwnerBookings();
            renderOwnerAnalytics();
          }
        });
      }

      const approveBtn = tr.querySelector('.approve-res-btn');
      if (approveBtn) {
        approveBtn.addEventListener('click', () => {
          window.AppState.approveBooking(b.id);
          showToast(`Reservation #${b.id} approved.`);
          renderOwnerBookings();
          renderOwnerAnalytics();
        });
      }

      tbody.appendChild(tr);
    });
  }

  function renderOwnerListings() {
    const grid = document.getElementById('owner-courts-grid');
    grid.innerHTML = '';

    window.AppState.courts.forEach(court => {
      const card = document.createElement('div');
      card.className = `glass-card court-card`;
      card.dataset.sport = court.sport;
      card.innerHTML = `
        <div class="court-image-wrapper">
          <img src="${court.image}" alt="${court.name}">
          <div class="court-badge badge-${court.sport}">
            <span>${court.sport}</span>
          </div>
          <div class="court-price-tag">$${court.price}<span>/hr</span></div>
        </div>
        <div class="court-details">
          <div class="court-title-row">
            <h4 class="court-name">${court.name}</h4>
            <div class="court-rating">
              <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              <span>${court.rating || 'New'}</span>
            </div>
          </div>
          <div class="court-location">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            <span>${court.location}</span>
          </div>
          
          <div style="display: flex; gap: 0.5rem; margin-top: 1rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
            <button class="btn-accent edit-court-btn" data-id="${court.id}" style="flex-grow: 1; padding: 0.5rem; font-size: 0.8rem;">Edit Court</button>
            <button class="btn-accent delete-court-btn" data-id="${court.id}" style="padding: 0.5rem; font-size: 0.8rem; border-color: var(--color-danger); color: var(--color-danger)">Delete</button>
          </div>
        </div>
      `;

      // Form triggers
      card.querySelector('.edit-court-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openEditCourtForm(court.id);
      });

      card.querySelector('.delete-court-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`Are you sure you want to delete ${court.name}?`)) {
          window.AppState.deleteCourt(court.id);
          showToast(`${court.name} deleted.`);
          renderOwnerListings();
          renderPlayerCourts();
        }
      });

      grid.appendChild(card);
    });
  }

  function openEditCourtForm(courtId) {
    const court = window.AppState.courts.find(c => c.id === courtId);
    if (!court) return;

    document.getElementById('court-form-title').innerText = `Edit: ${court.name}`;
    document.getElementById('edit-court-id').value = court.id;
    document.getElementById('court-form-name').value = court.name;
    document.getElementById('court-form-sport').value = court.sport;
    document.getElementById('court-form-price').value = court.price;
    document.getElementById('court-form-location').value = court.location;
    document.getElementById('court-form-image').value = court.image;
    document.getElementById('court-form-description').value = court.description;

    // Check appropriate checkboxes
    document.querySelectorAll('#court-form-amenities-grid input[type="checkbox"]').forEach(cb => {
      cb.checked = court.amenities.includes(cb.value);
    });

    openModal('modal-court-form');
  }

  // --- Super Admin Console Renderers ---

  function renderAdminDashboard() {
    // Gross revenue counts
    const gross = window.AppState.bookings.reduce((sum, b) => b.status === 'approved' ? sum + b.pricePaid : sum, 0);
    const count = window.AppState.bookings.length;
    const courtsCount = window.AppState.courts.length;

    document.getElementById('admin-stat-revenue').innerText = `$${gross.toFixed(0)}`;
    document.getElementById('admin-stat-bookings').innerText = count;
    document.getElementById('admin-stat-courts').innerText = courtsCount;

    // Populate Platform logs
    const logsBody = document.getElementById('admin-logs-table-body');
    logsBody.innerHTML = '';

    // Create custom logs relative to bookings/courts list
    const logs = [];
    window.AppState.bookings.forEach(b => {
      logs.push({
        time: new Date(b.createdAt).toLocaleString(),
        type: 'Booking Payment Received',
        user: b.userName,
        entity: b.courtName,
        amount: `+$${b.pricePaid.toFixed(2)}`
      });
      if (b.status === 'cancelled') {
        logs.push({
          time: new Date(b.createdAt).toLocaleString(),
          type: 'Booking Cancelled Refund',
          user: b.userName,
          entity: b.courtName,
          amount: `-$${b.pricePaid.toFixed(2)}`
        });
      }
    });

    window.AppState.courts.forEach(c => {
      logs.push({
        time: '2026-06-12 10:14',
        type: 'Court Registered Approved',
        user: 'Owner Core #1',
        entity: c.name,
        amount: '$0.00'
      });
    });

    // Sort by log timestamp
    logs.sort((a,b) => new Date(b.time) - new Date(a.time));

    logs.slice(0, 15).forEach(l => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-family: monospace; font-size: 0.8rem;">${l.time}</td>
        <td><strong>${l.type}</strong></td>
        <td>${l.user}</td>
        <td>${l.entity}</td>
        <td style="color: ${l.amount.startsWith('+') ? '#10b981' : l.amount.startsWith('-') ? '#ef4444' : 'inherit'}; font-weight: bold;">${l.amount}</td>
      `;
      logsBody.appendChild(tr);
    });
  }

  function renderAdminModeration() {
    // Render Courts table
    const courtsBody = document.getElementById('admin-courts-table-body');
    courtsBody.innerHTML = '';

    window.AppState.courts.forEach(c => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>#${c.id}</strong></td>
        <td>${c.name}</td>
        <td><span class="match-sport-badge badge-${c.sport}" style="color: var(--color-${c.sport})">${c.sport}</span></td>
        <td>${c.location}</td>
        <td><strong>$${c.price}</strong></td>
        <td>★ ${c.rating || 'N/A'}</td>
        <td>${c.reviews.length} reviews</td>
        <td>
          <button class="btn-accent admin-edit-court-btn" data-id="${c.id}" style="padding: 0.35rem 0.5rem; font-size: 0.75rem;">Edit</button>
          <button class="btn-accent admin-delete-court-btn" data-id="${c.id}" style="padding: 0.35rem 0.5rem; font-size: 0.75rem; border-color: var(--color-danger); color: var(--color-danger)">Delete</button>
        </td>
      `;

      tr.querySelector('.admin-edit-court-btn').addEventListener('click', () => {
        openEditCourtForm(c.id);
      });

      tr.querySelector('.admin-delete-court-btn').addEventListener('click', () => {
        if (confirm(`Super Admin Delete: Are you sure you want to remove ${c.name}?`)) {
          window.AppState.deleteCourt(c.id);
          showToast(`Super Admin deleted court: ${c.name}`);
          renderAdminModeration();
        }
      });

      courtsBody.appendChild(tr);
    });

    // Render Users Table
    const usersBody = document.getElementById('admin-users-table-body');
    usersBody.innerHTML = '';

    const mockUsers = [
      { username: 'Ahmad Al-Ghamdi', role: 'Player', joined: '2026-01-15', status: 'Active', score: 98 },
      { username: 'Falcon Arena Owner', role: 'Owner', joined: '2026-02-10', status: 'Active', score: 95 },
      { username: 'Sarah Connor', role: 'Player', joined: '2026-03-22', status: 'Active', score: 90 },
      { username: 'Majed Al-Harbi', role: 'Player', joined: '2026-04-18', status: 'Active', score: 85 },
      { username: 'Ali Salem', role: 'Player', joined: '2026-05-01', status: 'Active', score: 92 },
      { username: 'Tariq N.', role: 'Player', joined: '2026-05-15', status: 'Frozen', score: 45 }
    ];

    mockUsers.forEach(u => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${u.username}</strong></td>
        <td>${u.role}</td>
        <td>${u.joined}</td>
        <td><span class="status-badge status-${u.status === 'Active' ? 'approved' : 'cancelled'}">${u.status}</span></td>
        <td>${u.score}/100</td>
        <td>
          <button class="btn-accent toggle-user-status-btn" style="padding: 0.35rem 0.5rem; font-size: 0.75rem;">
            ${u.status === 'Active' ? 'Freeze' : 'Activate'}
          </button>
        </td>
      `;

      tr.querySelector('.toggle-user-status-btn').addEventListener('click', () => {
        showToast(`User status for ${u.username} toggled.`);
      });

      usersBody.appendChild(tr);
    });
  }

  function renderAdminFinancials() {
    const tbody = document.getElementById('admin-financials-table-body');
    tbody.innerHTML = '';

    const approvedBookings = window.AppState.bookings.filter(b => b.status === 'approved');

    if (approvedBookings.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 2rem;">No approved transactions registered.</td></tr>`;
      return;
    }

    approvedBookings.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).forEach(b => {
      const tr = document.createElement('tr');
      
      const adminShare = b.pricePaid * 0.125;
      const ownerNet = b.pricePaid * 0.875;

      tr.innerHTML = `
        <td><strong>#TX-${b.id}</strong></td>
        <td>${b.courtName}</td>
        <td>${b.userName}</td>
        <td><strong>$${b.pricePaid.toFixed(2)}</strong></td>
        <td style="color: #10b981; font-weight: bold;">+$${adminShare.toFixed(2)}</td>
        <td style="color: var(--color-basketball); font-weight: bold;">+$${ownerNet.toFixed(2)}</td>
        <td>${b.date}</td>
        <td><span class="status-badge status-approved">Settled</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  // --- Modal Helpers ---
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
    }
  }

  // Export close helper to global scope for HTML clicks
  window.closeModal = closeModal;

  // --- Toast notifications helper ---
  function showToast(msg) {
    const toast = document.getElementById('app-notification-toast');
    const toastMsg = document.getElementById('app-notification-msg');

    toastMsg.innerText = msg;
    toast.classList.add('show');

    setTimeout(() => {
      toast.classList.remove('show');
    }, 3500);
  }

  // --- Trigger Bootstrapping ---
  window.addEventListener('DOMContentLoaded', init);

})();
