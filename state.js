// state.js - Shared Core State Engine for Court Booking & Player Matching

(function (global) {
  'use strict';

  // Base date anchor set to current metadata time (June 14, 2026)
  const NOW_DATE = new Date('2026-06-14T12:17:00');

  // Helper to format date as YYYY-MM-DD
  function formatDate(date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [year, month, day].join('-');
  }

  // Helper to add days to a date
  function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  // Initial Mock Courts
  const INITIAL_COURTS = [
    {
      id: 'c1',
      name: 'Camp Nou Experience',
      sport: 'football',
      location: 'Downtown Sports District',
      price: 50,
      image: 'assets/football.png',
      rating: 4.8,
      ownerId: 'owner1',
      description: 'A premium, professional-grade indoor 5-a-side football turf with professional LED lighting, high-performance shock-absorption turf, and stadium-grade acoustics.',
      amenities: ['Showers', 'Locker Rooms', 'AC', 'Free Parking', 'Equipment Rental', 'Night Lights', 'Water Station'],
      reviews: [
        { id: 'r1', userName: 'Khalid Fahad', rating: 5, comment: 'Best turf in the city! The bounce is perfect and the AC is cold.', date: '2026-06-12' },
        { id: 'r2', userName: 'Yousef A.', rating: 4, comment: 'Great court, but parking is a bit crowded during peak hours.', date: '2026-06-10' }
      ]
    },
    {
      id: 'c2',
      name: 'Apex Arena',
      sport: 'basketball',
      location: 'Heights Indoor Arena',
      price: 60,
      image: 'assets/basketball.png',
      rating: 4.7,
      ownerId: 'owner1',
      description: 'Futuristic hardwood basketball court designed for high-intensity play. Features adjustable hoops, electronic scoreboards, and comfortable spectator seating.',
      amenities: ['AC', 'Showers', 'Scoreboard', 'Spectator Stand', 'Locker Rooms', 'Water Station'],
      reviews: [
        { id: 'r3', userName: 'Majed K.', rating: 5, comment: 'Incredible floor traction. Premium rims and net quality.', date: '2026-06-13' }
      ]
    },
    {
      id: 'c3',
      name: 'Golden Padel Club',
      sport: 'padel',
      location: 'Marina Yacht Club',
      price: 45,
      image: 'assets/padel.png',
      rating: 4.9,
      ownerId: 'owner1',
      description: 'An elite glass-enclosed padel court featuring advanced blue textured turf, panoramic scenic views, and high-intensity glare-free outdoor lighting.',
      amenities: ['Night Lights', 'Equipment Rental', 'Cafe', 'Showers', 'Free Parking'],
      reviews: [
        { id: 'r4', userName: 'Sarah Connor', rating: 5, comment: 'Padel court is stunning. Beautiful view of the marina!', date: '2026-06-11' },
        { id: 'r5', userName: 'Faisal S.', rating: 5, comment: 'Top-tier rackets for rent. Love the cafe next to it.', date: '2026-06-08' }
      ]
    },
    {
      id: 'c4',
      name: 'Clay Court Elite',
      sport: 'tennis',
      location: 'West End Club',
      price: 40,
      image: 'assets/tennis.png',
      rating: 4.6,
      ownerId: 'owner2',
      description: 'Authentic red clay tennis court designed to mimic Roland Garros. Perfect slide texture, wind shields, and professional ball boy/girl services upon request.',
      amenities: ['Locker Rooms', 'Equipment Rental', 'Night Lights', 'Showers'],
      reviews: [
        { id: 'r6', userName: 'Tariq N.', rating: 4, comment: 'Clay is well maintained. Reminds me of European courts.', date: '2026-06-09' }
      ]
    },
    {
      id: 'c5',
      name: 'Sunset Beach Arena',
      sport: 'volleyball',
      location: 'Sunset Beach Club',
      price: 35,
      image: 'assets/volleyball.png',
      rating: 4.5,
      ownerId: 'owner2',
      description: 'Premium beach volleyball court with fine white sand, professional-height nets, and a beachside lounge for post-game refreshments.',
      amenities: ['Beach Lounge', 'Showers', 'Night Lights', 'Water Station', 'Free Parking'],
      reviews: [
        { id: 'r7', userName: 'Ali Salem', rating: 5, comment: 'Very soft sand, didn\'t hurt my knees. Playing under the lights is amazing.', date: '2026-06-05' }
      ]
    }
  ];

  // Helper to generate mock past bookings for analytics
  function generateMockBookings() {
    const bookings = [];
    const courtPrices = { c1: 50, c2: 60, c3: 45, c4: 40, c5: 35 };
    const courtNames = {
      c1: 'Camp Nou Experience',
      c2: 'Apex Arena',
      c3: 'Golden Padel Club',
      c4: 'Clay Court Elite',
      c5: 'Sunset Beach Arena'
    };
    const courtSports = {
      c1: 'football',
      c2: 'basketball',
      c3: 'padel',
      c4: 'tennis',
      c5: 'volleyball'
    };
    const userNames = ['Khalid Fahad', 'Yousef A.', 'Majed K.', 'Sarah Connor', 'Faisal S.', 'Tariq N.', 'Ali Salem', 'Omar R.', 'Nora H.', 'Hassan M.'];
    const timeSlots = ['09:00 - 10:00', '10:00 - 11:00', '14:00 - 15:00', '16:00 - 17:00', '18:00 - 19:00', '20:00 - 21:00', '21:00 - 22:00'];

    // Generate bookings for the last 30 days
    let bookingId = 1000;
    for (let i = -30; i <= 0; i++) {
      const targetDate = addDays(NOW_DATE, i);
      const formattedDateStr = formatDate(targetDate);
      const isWeekend = targetDate.getDay() === 5 || targetDate.getDay() === 6; // Friday/Saturday
      
      // Determine number of bookings on this day (weekends are busier)
      const numBookings = isWeekend ? Math.floor(Math.random() * 4) + 3 : Math.floor(Math.random() * 3) + 1;
      
      // Keep track of taken slots to prevent overlap in mock generation
      const dailySlotsTaken = {};

      for (let j = 0; j < numBookings; j++) {
        const courtId = 'c' + (Math.floor(Math.random() * 5) + 1);
        const slot = timeSlots[Math.floor(Math.random() * timeSlots.length)];
        
        // Skip if court slot already occupied for this day
        if (dailySlotsTaken[courtId] && dailySlotsTaken[courtId].includes(slot)) {
          continue;
        }

        if (!dailySlotsTaken[courtId]) {
          dailySlotsTaken[courtId] = [];
        }
        dailySlotsTaken[courtId].push(slot);

        const price = courtPrices[courtId];
        const userName = userNames[Math.floor(Math.random() * userNames.length)];
        const isPast = i < 0;

        bookings.push({
          id: 'B' + bookingId++,
          courtId: courtId,
          courtName: courtNames[courtId],
          sport: courtSports[courtId],
          date: formattedDateStr,
          timeSlot: slot,
          duration: 1,
          pricePaid: price,
          userName: userName,
          paymentStatus: 'paid',
          status: isPast ? (Math.random() > 0.1 ? 'approved' : 'cancelled') : 'approved',
          createdAt: new Date(targetDate.getTime() - Math.random() * 86400000).toISOString()
        });
      }
    }

    // Add some future bookings for testing
    for (let i = 1; i <= 7; i++) {
      const targetDate = addDays(NOW_DATE, i);
      const formattedDateStr = formatDate(targetDate);
      const courtId = 'c' + (Math.floor(Math.random() * 5) + 1);
      const slot = '18:00 - 19:00';
      const price = courtPrices[courtId];

      bookings.push({
        id: 'B' + bookingId++,
        courtId: courtId,
        courtName: courtNames[courtId],
        sport: courtSports[courtId],
        date: formattedDateStr,
        timeSlot: slot,
        duration: 1,
        pricePaid: price,
        userName: 'Test User (Solo)',
        paymentStatus: 'paid',
        status: 'approved',
        createdAt: NOW_DATE.toISOString()
      });
    }

    return bookings;
  }

  // Initial Find a Player Posts
  function generateMockPlayerRequests() {
    return [
      {
        id: 'p1',
        hostName: 'Ahmed Al-Mansoori',
        courtId: 'c1',
        courtName: 'Camp Nou Experience',
        sport: 'football',
        date: formatDate(addDays(NOW_DATE, 1)),
        timeSlot: '18:00 - 19:00',
        missingPlayers: 3,
        requiredPositions: ['Goalkeeper', 'Defender'],
        joinedPlayers: ['Majed Al-Harbi'],
        status: 'active'
      },
      {
        id: 'p2',
        hostName: 'Rami K.',
        courtId: 'c2',
        courtName: 'Apex Arena',
        sport: 'basketball',
        date: formatDate(addDays(NOW_DATE, 2)),
        timeSlot: '20:00 - 21:00',
        missingPlayers: 2,
        requiredPositions: ['Point Guard', 'Center'],
        joinedPlayers: [],
        status: 'active'
      },
      {
        id: 'p3',
        hostName: 'Sarah Connor',
        courtId: 'c3',
        courtName: 'Golden Padel Club',
        sport: 'padel',
        date: formatDate(addDays(NOW_DATE, 1)),
        timeSlot: '16:00 - 17:00',
        missingPlayers: 1,
        requiredPositions: ['Left-Side Player'],
        joinedPlayers: [],
        status: 'active'
      }
    ];
  }

  // Load state from local storage or set initial
  class AppState {
    constructor() {
      this.load();
    }

    load() {
      try {
        this.courts = JSON.parse(localStorage.getItem('arenabook_courts'));
        this.bookings = JSON.parse(localStorage.getItem('arenabook_bookings'));
        this.playerRequests = JSON.parse(localStorage.getItem('arenabook_player_requests'));
        this.currentRole = localStorage.getItem('arenabook_current_role') || 'player'; // 'player', 'owner', 'admin'
        
        // If empty, pre-populate
        if (!this.courts || this.courts.length === 0) {
          this.courts = INITIAL_COURTS;
          this.saveCourts();
        }
        if (!this.bookings || this.bookings.length === 0) {
          this.bookings = generateMockBookings();
          this.saveBookings();
        }
        if (!this.playerRequests || this.playerRequests.length === 0) {
          this.playerRequests = generateMockPlayerRequests();
          this.savePlayerRequests();
        }
      } catch (e) {
        console.error('Error loading state from localStorage:', e);
        this.courts = INITIAL_COURTS;
        this.bookings = generateMockBookings();
        this.playerRequests = generateMockPlayerRequests();
        this.currentRole = 'player';
      }
    }

    saveCourts() {
      localStorage.setItem('arenabook_courts', JSON.stringify(this.courts));
    }

    saveBookings() {
      localStorage.setItem('arenabook_bookings', JSON.stringify(this.bookings));
    }

    savePlayerRequests() {
      localStorage.setItem('arenabook_player_requests', JSON.stringify(this.playerRequests));
    }

    setRole(role) {
      this.currentRole = role;
      localStorage.setItem('arenabook_current_role', role);
      // Dispatch custom event to let app.js know the role changed
      window.dispatchEvent(new CustomEvent('roleChanged', { detail: role }));
    }

    // --- Court operations ---
    addCourt(courtData) {
      const id = 'c' + (this.courts.length + 1);
      const newCourt = {
        id: id,
        name: courtData.name,
        sport: courtData.sport,
        location: courtData.location,
        price: parseFloat(courtData.price),
        image: courtData.image || 'assets/football.png',
        rating: 5.0,
        ownerId: 'owner1', // Owned by mock owner
        description: courtData.description || 'Premium sport facility with state-of-the-art amenities.',
        amenities: courtData.amenities || ['Showers', 'AC', 'Free Parking'],
        reviews: []
      };
      this.courts.push(newCourt);
      this.saveCourts();
      return newCourt;
    }

    updateCourt(courtId, courtData) {
      const idx = this.courts.findIndex(c => c.id === courtId);
      if (idx !== -1) {
        this.courts[idx] = { ...this.courts[idx], ...courtData };
        this.saveCourts();
        return this.courts[idx];
      }
      return null;
    }

    deleteCourt(courtId) {
      this.courts = this.courts.filter(c => c.id !== courtId);
      this.saveCourts();
      // Remove bookings associated with it? Usually keep for financial data, but mark courtId as inactive
      this.bookings = this.bookings.map(b => b.courtId === courtId ? { ...b, courtName: b.courtName + ' (Deleted)' } : b);
      this.saveBookings();
    }

    // --- Booking operations ---
    createBooking(bookingData) {
      const id = 'B' + (1000 + this.bookings.length);
      const newBooking = {
        id: id,
        courtId: bookingData.courtId,
        courtName: bookingData.courtName,
        sport: bookingData.sport,
        date: bookingData.date,
        timeSlot: bookingData.timeSlot,
        duration: parseInt(bookingData.duration || 1),
        pricePaid: parseFloat(bookingData.pricePaid),
        userName: bookingData.userName || 'Guest User',
        paymentStatus: 'paid',
        status: 'approved',
        createdAt: new Date().toISOString()
      };
      this.bookings.push(newBooking);
      this.saveBookings();
      return newBooking;
    }

    cancelBooking(bookingId) {
      const idx = this.bookings.findIndex(b => b.id === bookingId);
      if (idx !== -1) {
        this.bookings[idx].status = 'cancelled';
        this.saveBookings();
        return this.bookings[idx];
      }
      return null;
    }

    approveBooking(bookingId) {
      const idx = this.bookings.findIndex(b => b.id === bookingId);
      if (idx !== -1) {
        this.bookings[idx].status = 'approved';
        this.saveBookings();
        return this.bookings[idx];
      }
      return null;
    }

    // --- Player requests operations ---
    createPlayerRequest(data) {
      const id = 'p' + (this.playerRequests.length + 1);
      const newRequest = {
        id: id,
        hostName: data.hostName || 'Host Player',
        courtId: data.courtId,
        courtName: data.courtName,
        sport: data.sport,
        date: data.date,
        timeSlot: data.timeSlot,
        missingPlayers: parseInt(data.missingPlayers),
        requiredPositions: data.requiredPositions || [],
        joinedPlayers: [],
        status: 'active'
      };
      this.playerRequests.unshift(newRequest); // Add to top of feed
      this.savePlayerRequests();
      return newRequest;
    }

    joinPlayerRequest(requestId, playerName) {
      const idx = this.playerRequests.findIndex(pr => pr.id === requestId);
      if (idx !== -1) {
        const req = this.playerRequests[idx];
        if (req.missingPlayers > 0 && !req.joinedPlayers.includes(playerName)) {
          req.joinedPlayers.push(playerName);
          req.missingPlayers -= 1;
          if (req.missingPlayers === 0) {
            req.status = 'filled';
          }
          this.savePlayerRequests();
          return req;
        }
      }
      return null;
    }

    // --- Reviews ---
    addReview(courtId, reviewData) {
      const court = this.courts.find(c => c.id === courtId);
      if (court) {
        const review = {
          id: 'r' + (100 + Math.floor(Math.random() * 1000)),
          userName: reviewData.userName || 'Anonymous',
          rating: parseInt(reviewData.rating),
          comment: reviewData.comment || '',
          date: formatDate(new Date())
        };
        court.reviews.unshift(review);
        
        // Recalculate average rating
        const totalRating = court.reviews.reduce((sum, r) => sum + r.rating, 0);
        court.rating = parseFloat((totalRating / court.reviews.length).toFixed(1));
        
        this.saveCourts();
        return court;
      }
      return null;
    }

    // --- Analytics Engine ---
    getAnalytics(timeframe = 'weekly') {
      const approvedBookings = this.bookings.filter(b => b.status === 'approved');
      
      // Calculate basic counters
      let totalRevenue = 0;
      let totalBookedHours = 0;
      const activeDaysSet = new Set();
      
      approvedBookings.forEach(b => {
        totalRevenue += b.pricePaid;
        totalBookedHours += b.duration;
        activeDaysSet.add(b.date);
      });

      const totalBookingsCount = approvedBookings.length;
      const activeDaysCount = activeDaysSet.size;

      // Group revenues by date units depending on timeframe
      const chartData = {};
      const today = new Date(NOW_DATE);

      if (timeframe === 'daily') {
        // Last 7 days, hourly distributions or exact daily totals
        for (let i = 6; i >= 0; i--) {
          const d = formatDate(addDays(today, -i));
          chartData[d] = 0;
        }
        approvedBookings.forEach(b => {
          if (chartData[b.date] !== undefined) {
            chartData[b.date] += b.pricePaid;
          }
        });
      } else if (timeframe === 'weekly') {
        // Last 4 weeks (weekly buckets)
        // Let's create buckets W1, W2, W3, W4 (W4 being current week)
        const weekRanges = [];
        for (let w = 3; w >= 0; w--) {
          const start = addDays(today, -(w * 7 + 6));
          const end = addDays(today, -(w * 7));
          weekRanges.push({
            label: `Week -${w}`,
            start: start,
            end: end,
            revenue: 0
          });
        }
        approvedBookings.forEach(b => {
          const bDate = new Date(b.date);
          weekRanges.forEach(wr => {
            if (bDate >= wr.start && bDate <= wr.end) {
              wr.revenue += b.pricePaid;
            }
          });
        });
        weekRanges.forEach(wr => {
          chartData[wr.label] = wr.revenue;
        });
      } else if (timeframe === 'monthly') {
        // Last 6 months
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        for (let m = 5; m >= 0; m--) {
          const target = new Date(today.getFullYear(), today.getMonth() - m, 1);
          const key = monthNames[target.getMonth()] + ' ' + target.getFullYear().toString().slice(-2);
          chartData[key] = 0;
        }
        
        approvedBookings.forEach(b => {
          const bDate = new Date(b.date);
          const key = monthNames[bDate.getMonth()] + ' ' + bDate.getFullYear().toString().slice(-2);
          if (chartData[key] !== undefined) {
            chartData[key] += b.pricePaid;
          }
        });
      } else if (timeframe === 'yearly') {
        // Last 3 years
        const currentYear = today.getFullYear();
        for (let y = 2; y >= 0; y--) {
          chartData[(currentYear - y).toString()] = 0;
        }
        approvedBookings.forEach(b => {
          const bDate = new Date(b.date);
          const yKey = bDate.getFullYear().toString();
          if (chartData[yKey] !== undefined) {
            chartData[yKey] += b.pricePaid;
          }
        });
      }

      return {
        summary: {
          totalRevenue: totalRevenue,
          bookedHours: totalBookedHours,
          activeDays: activeDaysCount,
          occupancyRate: Math.min(Math.round((totalBookedHours / (this.courts.length * 30 * 14)) * 100), 100) || 45 // 14 hours per day max, 30 days
        },
        chart: chartData
      };
    }
  }

  // Instantiate and bind to global scope
  global.AppState = new AppState();

})(window);
