// Initial sample campus rides
const defaultRides = [
  {
    id: 1,
    name: "Aarav Verma",
    pickup: "Gate 1 (Main)",
    category: "Pari Chowk",
    drop: "Pari Chowk Metro Gate 2",
    time: "17:30",
    vehicle: "Auto",
    totalFare: 120,
    seats: 2,
    contact: "s26cseu0112@bennett.edu.in"
  },
  {
    id: 2,
    name: "Sneha Nair",
    pickup: "D-Block Hostel",
    category: "Metro Station",
    drop: "Knowledge Park II Station",
    time: "18:00",
    vehicle: "Auto",
    totalFare: 90,
    seats: 1,
    contact: "s26cseu0245@bennett.edu.in"
  },
  {
    id: 3,
    name: "Kabir Malhotra",
    pickup: "Gate 2",
    category: "Noida / Delhi",
    drop: "Botanical Garden Metro",
    time: "16:15",
    vehicle: "Cab",
    totalFare: 480,
    seats: 3,
    contact: "s26cseu0398@bennett.edu.in"
  }
];

// Load from localStorage or use defaults
let rides = JSON.parse(localStorage.getItem("commuteMateRides")) || defaultRides;

const ridesGrid = document.getElementById("ridesGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const rideForm = document.getElementById("rideForm");
const totalFareInput = document.getElementById("totalFare");
const seatsInput = document.getElementById("seatsAvailable");
const farePreview = document.getElementById("farePreview");
const formMessage = document.getElementById("formMessage");

const STANDARD_ZONES = [
  "Pari Chowk",
  "Metro Station",
  "Noida / Delhi",
  "Airport / Railway"
];

// Defaults to Bennett University; replaced by the user's live position when granted
let userCoords = { lat: 28.4506, lon: 77.5842 };

function getLivePosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000
    });
  });
}

async function reverseGeocode(lat, lon) {
  const response = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`);
  const data = await response.json();
  const props = data.features && data.features[0] && data.features[0].properties;
  if (!props) return "";
  const parts = [props.name, props.street, props.district || props.city].filter(Boolean);
  return [...new Set(parts)].join(", ");
}

function geoErrorMessage(err) {
  if (err && err.code === 1) return "Location permission denied. Allow access in your browser settings.";
  if (err && err.code === 3) return "Location request timed out. Try again.";
  return (err && err.message) || "Could not get your location.";
}

function setupLocateButtons() {
  const statusEl = document.getElementById("locateStatus");
  const searchBtn = document.getElementById("locateSearchBtn");
  const pickupBtn = document.getElementById("locatePickupBtn");
  const pickupInput = document.getElementById("hostelBlock");

  async function locate(button, onResolved) {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Locating...";
    statusEl.textContent = "";
    try {
      const pos = await getLivePosition();
      userCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      await onResolved(userCoords);
    } catch (err) {
      statusEl.textContent = geoErrorMessage(err);
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  searchBtn.addEventListener("click", () =>
    locate(searchBtn, async () => {
      statusEl.textContent = "Search suggestions now prioritise places near you.";
      searchInput.focus();
    })
  );

  pickupBtn.addEventListener("click", () =>
    locate(pickupBtn, async ({ lat, lon }) => {
      let place = "";
      try {
        place = await reverseGeocode(lat, lon);
      } catch (e) {
        place = "";
      }
      pickupInput.value = place || `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
      statusEl.textContent = place
        ? "Pickup set from your live location."
        : "Got your coordinates, but could not look up the place name.";
    })
  );
}

const suggestionCoords = new Map();

function setupDropMapPicker() {
  const toggleBtn = document.getElementById("toggleMapBtn");
  const wrap = document.getElementById("dropMapWrap");
  const dropInput = document.getElementById("exactDrop");
  let map = null;
  let marker = null;

  function placeMarker(lat, lon, pan) {
    if (!marker) {
      marker = L.marker([lat, lon]).addTo(map);
    } else {
      marker.setLatLng([lat, lon]);
    }
    if (pan) map.setView([lat, lon], 16);
  }

  function initMap() {
    map = L.map("dropMap").setView([userCoords.lat, userCoords.lon], 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);

    map.on("click", async (e) => {
      const { lat, lng } = e.latlng;
      placeMarker(lat, lng, false);
      dropInput.value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const place = await reverseGeocode(lat, lng);
        if (place) dropInput.value = place;
      } catch (err) {
        console.error("Reverse geocode failed:", err);
      }
    });
  }

  toggleBtn.addEventListener("click", () => {
    const opening = wrap.hidden;
    wrap.hidden = !opening;
    toggleBtn.setAttribute("aria-expanded", String(opening));
    toggleBtn.textContent = opening ? "Hide map" : "Pick on map";
    if (opening) {
      if (!map) initMap();
      setTimeout(() => map.invalidateSize(), 0);
    }
  });

  dropInput.addEventListener("change", () => {
    const coords = suggestionCoords.get(dropInput.value);
    if (coords && map) placeMarker(coords.lat, coords.lon, true);
  });
}

function saveRides() {
  localStorage.setItem("commuteMateRides", JSON.stringify(rides));
}

// Free Live Map Autocomplete via OpenStreetMap (Photon API) - Zero API Keys Required
function setupFreeMapAutocomplete(inputId, datalistId, onInputCallback) {
  const input = document.getElementById(inputId);
  const datalist = document.getElementById(datalistId);
  if (!input || !datalist) return;

  let debounceTimer;

  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();

    if (onInputCallback) onInputCallback();

    if (query.length < 3) {
      datalist.innerHTML = "";
      return;
    }

    debounceTimer = setTimeout(async () => {
      try {
        // Biased toward Bennett University coordinates (lat: 28.4506, lon: 77.5842)
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${userCoords.lat}&lon=${userCoords.lon}&limit=6`;
        const response = await fetch(url);
        const data = await response.json();

        datalist.innerHTML = "";

        data.features.forEach((feature) => {
          const props = feature.properties;
          if (props.countrycode && props.countrycode !== "IN") return;

          const name = props.name || "";
          const area = props.city || props.district || props.state || "";
          const label = area && name !== area ? `${name}, ${area}` : name;

          if (label) {
            const [lon, lat] = feature.geometry.coordinates;
            suggestionCoords.set(label, { lat, lon });
            const option = document.createElement("option");
            option.value = label;
            datalist.appendChild(option);
          }
        });
      } catch (err) {
        console.error("Map suggestion error:", err);
      }
    }, 300);
  });
}

// Render ride cards
function renderRides() {
  const query = searchInput.value.toLowerCase().trim();
  const selectedCategory = categoryFilter.value;

  const filtered = rides.filter((ride) => {
    let matchesCategory = false;

    if (selectedCategory === "All") {
      matchesCategory = true;
    } else if (selectedCategory === "Custom") {
      matchesCategory = !STANDARD_ZONES.includes(ride.category);
    } else {
      matchesCategory = ride.category.toLowerCase() === selectedCategory.toLowerCase();
    }

    // Active search across destination, custom zone, pickup block, any rider name, or vehicle
    const matchesQuery =
      ride.drop.toLowerCase().includes(query) ||
      ride.category.toLowerCase().includes(query) ||
      ride.pickup.toLowerCase().includes(query) ||
      ride.name.toLowerCase().includes(query) ||
      ride.vehicle.toLowerCase().includes(query);

    return matchesCategory && matchesQuery;
  });

  ridesGrid.innerHTML = "";

  if (filtered.length === 0) {
    ridesGrid.innerHTML = `<p>No matching rides found. Try clearing filters or post a new ride below!</p>`;
    return;
  }

  filtered.forEach((ride) => {
    const splitCost = Math.ceil(ride.totalFare / (ride.seats + 1));
    const isFull = ride.seats <= 0;

    const card = document.createElement("article");
    card.className = "ride-card";
    card.innerHTML = `
      <div>
        <div class="badge-row">
          <span class="badge">${ride.category} • ${ride.vehicle}</span>
          <span class="badge seats-badge ${isFull ? "full" : ""}">
            ${isFull ? "Ride Full" : `${ride.seats} Seat(s) Left`}
          </span>
        </div>
        <h3>${ride.drop}</h3>
        <p class="ride-meta"><strong>Pickup:</strong> ${ride.pickup} at ${ride.time}</p>
        <p class="ride-meta"><strong>Rider:</strong> ${ride.name}</p>
        <div class="fare-box">
          Total: ₹${ride.totalFare} &nbsp;|&nbsp; Est. Split: ₹${splitCost}/person
        </div>
      </div>
      <button class="btn btn-join" ${isFull ? "disabled" : ""} onclick="joinRide(${ride.id})">
        ${isFull ? "No Seats Available" : "Join Ride"}
      </button>
    `;
    ridesGrid.appendChild(card);
  });
}

// Join a ride & reduce seat count
window.joinRide = function (id) {
  const ride = rides.find((r) => r.id === id);
  if (ride && ride.seats > 0) {
    ride.seats -= 1;
    saveRides();
    renderRides();
    alert(`Seat reserved with ${ride.name}!\nContact: ${ride.contact}`);
  }
};

// Live per-person fare calculator in form
function updateFarePreview() {
  const fare = Number(totalFareInput.value) || 0;
  const openSeats = Number(seatsInput.value) || 1;
  const perPerson = fare > 0 ? Math.ceil(fare / (openSeats + 1)) : 0;
  farePreview.textContent = `Estimated split per person (including you): ₹${perPerson}`;
}

totalFareInput.addEventListener("input", updateFarePreview);
seatsInput.addEventListener("input", updateFarePreview);

// Form validation & submission
rideForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("studentName").value.trim();
  const pickup = document.getElementById("hostelBlock").value.trim();
  const category = document.getElementById("destinationCategory").value.trim();
  const drop = document.getElementById("exactDrop").value.trim();
  const time = document.getElementById("departureTime").value;
  const vehicle = document.getElementById("vehicleType").value;
  const totalFare = Number(totalFareInput.value);
  const seats = Number(seatsInput.value);
  const contact = document.getElementById("contactInfo").value.trim();

  if (!name || !pickup || !category || !drop || !time || totalFare < 20 || seats < 1 || !contact) {
    formMessage.style.color = "#dc2626";
    formMessage.textContent = "Please fill in all fields with valid fare and seat details.";
    return;
  }

  const newRide = {
    id: Date.now(),
    name,
    pickup,
    category,
    drop,
    time,
    vehicle,
    totalFare,
    seats,
    contact
  };

  rides.unshift(newRide);
  saveRides();
  renderRides();

  rideForm.reset();
  updateFarePreview();
  formMessage.style.color = "#16a34a";
  formMessage.textContent = "Ride published! Scroll up to view it on the board.";
});

// Activate live map autocomplete + active filtering
setupFreeMapAutocomplete("searchInput", "searchMapSuggestions", renderRides);
setupFreeMapAutocomplete("exactDrop", "dropMapSuggestions", null);
categoryFilter.addEventListener("change", renderRides);
setupLocateButtons();
setupDropMapPicker();

// Initial render
renderRides();
