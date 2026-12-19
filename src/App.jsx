import { useEffect, useMemo, useState } from "react";
import "./App.css";

const BASE_URL = "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod";
const API_URL = `${BASE_URL}/requests`;
const DONATION_API_URL = `${BASE_URL}/donations`;
const ALLOCATION_API_URL = `${BASE_URL}/allocations`;
const DELIVERY_API_URL = `${BASE_URL}/deliveries`;
const DELIVERY_STATUS_API_URL = `${BASE_URL}/delivery-status`;
const LIST_DELIVERIES_API_URL = `${BASE_URL}/deliveries`;

const NAV_ITEMS = [
  { id: "dashboard", label: "Overview", icon: "⌂" },
  { id: "requests", label: "NGO Requests", icon: "▤" },
  { id: "donations", label: "Donations", icon: "♡" },
  { id: "matching", label: "Smart Matching", icon: "◎" },
  { id: "volunteers", label: "Volunteers", icon: "♙" },
  { id: "deliveries", label: "Deliveries", icon: "↗" },
  { id: "proof", label: "Delivery Proof", icon: "✓" }
];

function calculateDonationMatches(requests, donations) {
  const remainingDonations = donations.map((donation) => ({
    ...donation,
    remainingQuantity: Math.max(0, Number(donation.remainingQuantity ?? donation.quantity) || 0)
  }));
  const urgencyPriority = { High: 1, Medium: 2, Low: 3 };
  const sortedRequests = [...requests].sort(
    (a, b) => (urgencyPriority[a.urgency] || 4) - (urgencyPriority[b.urgency] || 4)
  );
  const results = new Map();

  sortedRequests.forEach((request) => {
    let remainingNeeded = Math.max(0, Number(request.quantity) || 0);
    const matchedDonations = [];

    for (const donation of remainingDonations) {
      if (remainingNeeded <= 0) break;
      const sameItem = (donation.item || "").trim().toLowerCase() === (request.item || "").trim().toLowerCase();
      const sameLocation = (donation.location || "").trim().toLowerCase() === (request.location || "").trim().toLowerCase();
      const isAvailable = !donation.status || donation.status.toLowerCase() === "available";

      if (sameItem && sameLocation && isAvailable && donation.remainingQuantity > 0) {
        const allocated = Math.min(remainingNeeded, donation.remainingQuantity);
        matchedDonations.push({ donorName: donation.donorName, quantity: allocated });
        donation.remainingQuantity -= allocated;
        remainingNeeded -= allocated;
      }
    }

    const requestedQuantity = Math.max(0, Number(request.quantity) || 0);
    results.set(request.requestId, {
      matchedDonations,
      totalMatched: requestedQuantity - remainingNeeded,
      shortage: remainingNeeded
    });
  });

  return requests.map((request) => ({
    request,
    ...(results.get(request.requestId) || {
      matchedDonations: [],
      totalMatched: 0,
      shortage: Math.max(0, Number(request.quantity) || 0)
    })
  }));
}

function StatCard({ label, value, note, icon, tone = "blue" }) {
  return (
    <article className={`stat-card ${tone}`}>
      <div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function StatusPill({ children, tone = "neutral" }) {
  return <span className={`status-pill ${tone}`}>{children || "Pending"}</span>;
}

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // NGO request form
  const [organization, setOrganization] = useState("");
  const [location, setLocation] = useState("");
  const [item, setItem] = useState("Blankets");
  const [quantity, setQuantity] = useState("");
  const [urgency, setUrgency] = useState("Medium");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Donation form and records
  const [donorName, setDonorName] = useState("");
  const [donorLocation, setDonorLocation] = useState("");
  const [donationItem, setDonationItem] = useState("Blankets");
  const [donationQuantity, setDonationQuantity] = useState("");
  const [availability, setAvailability] = useState("Available immediately");
  const [donationLoading, setDonationLoading] = useState(false);
  const [donationSuccess, setDonationSuccess] = useState("");
  const [donationError, setDonationError] = useState("");
  const [donationRecords, setDonationRecords] = useState([]);
  const [fetchingDonations, setFetchingDonations] = useState(false);
  const [donationFetchError, setDonationFetchError] = useState("");

  // Allocation
  const [allocatingRequestId, setAllocatingRequestId] = useState("");
  const [allocationMessages, setAllocationMessages] = useState({});
  const [allocationErrors, setAllocationErrors] = useState({});

  // Volunteer and delivery
  const [volunteerName, setVolunteerName] = useState("");
  const [volunteerPhone, setVolunteerPhone] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [deliveryLoading, setDeliveryLoading] = useState(false);
  const [deliverySuccess, setDeliverySuccess] = useState("");
  const [deliveryError, setDeliveryError] = useState("");
  const [trackingDeliveryId, setTrackingDeliveryId] = useState("");
  const [trackingStatus, setTrackingStatus] = useState("Picked Up");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingMessage, setTrackingMessage] = useState("");
  const [deliveries, setDeliveries] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);
  const [deliveriesError, setDeliveriesError] = useState("");
  const [proofDeliveryId, setProofDeliveryId] = useState("");
  const [proofNote, setProofNote] = useState("");
  const [proofLoading, setProofLoading] = useState(false);
  const [proofMessage, setProofMessage] = useState("");

  const matchingResults = useMemo(
    () => calculateDonationMatches(requests, donationRecords),
    [requests, donationRecords]
  );

  async function fetchRequests() {
    setFetching(true);
    setError("");
    try {
      const response = await fetch(API_URL);
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load requests.");
      setRequests(result.requests || []);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Unable to load saved requests. Please refresh.");
    } finally {
      setFetching(false);
    }
  }

  async function fetchDonations() {
    setFetchingDonations(true);
    setDonationFetchError("");
    try {
      const response = await fetch(DONATION_API_URL);
      if (!response.ok) throw new Error("Failed to fetch donations.");
      const result = await response.json();
      setDonationRecords(result.donations || []);
    } catch (err) {
      console.error("Donation fetch error:", err);
      setDonationFetchError("Unable to load donations. Please refresh.");
    } finally {
      setFetchingDonations(false);
    }
  }

  async function fetchDeliveries() {
    setDeliveriesLoading(true);
    setDeliveriesError("");
    try {
      const response = await fetch(LIST_DELIVERIES_API_URL);
      const result = await response.json();
      let data = result;
      if (typeof result.body === "string") data = JSON.parse(result.body);
      else if (result.body) data = result.body;
      if (!response.ok || (result.statusCode && result.statusCode >= 400)) {
        throw new Error(data.message || "Unable to fetch deliveries.");
      }
      setDeliveries(data.deliveries || []);
    } catch (err) {
      console.error("Fetch deliveries error:", err);
      setDeliveriesError(err.message || "Unable to load deliveries.");
    } finally {
      setDeliveriesLoading(false);
    }
  }

  useEffect(() => {
    fetchRequests();
    fetchDonations();
    fetchDeliveries();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true); setSuccess(""); setError("");
    const newRequest = { organization, location, item, quantity: Number(quantity), urgency };
    try {
      const response = await fetch(API_URL, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newRequest)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to submit request.");
      setRequests((prev) => [{ ...newRequest, requestId: result.requestId, status: "Pending" }, ...prev]);
      setSuccess("Request successfully saved to AWS DynamoDB!");
      setOrganization(""); setLocation(""); setItem("Blankets"); setQuantity(""); setUrgency("Medium");
    } catch (err) {
      console.error("Submission error:", err);
      setError(err.message || "Something went wrong.");
    } finally { setLoading(false); }
  }

  async function handleDonationSubmit(e) {
    e.preventDefault();
    setDonationLoading(true); setDonationSuccess(""); setDonationError("");
    const donation = { donorName, location: donorLocation, item: donationItem, quantity: Number(donationQuantity), availability };
    try {
      const response = await fetch(DONATION_API_URL, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(donation)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Donation submission failed.");
      setDonationSuccess("Thank you! Your donation has been saved successfully.");
      await fetchDonations();
      setDonorName(""); setDonorLocation(""); setDonationItem("Blankets"); setDonationQuantity(""); setAvailability("Available immediately");
    } catch (err) {
      console.error("Donation error:", err);
      setDonationError(err.message || "Unable to submit donation.");
    } finally { setDonationLoading(false); }
  }

  async function handleAllocate(requestId) {
    setAllocatingRequestId(requestId);
    setAllocationMessages((prev) => ({ ...prev, [requestId]: "" }));
    setAllocationErrors((prev) => ({ ...prev, [requestId]: "" }));
    try {
      const response = await fetch(ALLOCATION_API_URL, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId })
      });
      const rawResult = await response.json();
      let result = rawResult;
      if (typeof rawResult.body === "string") {
        try { result = JSON.parse(rawResult.body); } catch { result = { message: rawResult.body }; }
      } else if (rawResult.body && typeof rawResult.body === "object") result = rawResult.body;
      if (!response.ok || (rawResult.statusCode && rawResult.statusCode >= 400)) {
        throw new Error(result.message || rawResult.message || "Allocation failed.");
      }
      setAllocationMessages((prev) => ({
        ...prev, [requestId]: `Allocation completed. Allocated ${result.totalAllocated ?? 0} units. Remaining shortage: ${result.shortage ?? 0}.`
      }));
      await fetchRequests();
      await fetchDonations();
    } catch (err) {
      console.error("Allocation error:", err);
      setAllocationErrors((prev) => ({ ...prev, [requestId]: err.message || "Unable to allocate donations." }));
    } finally { setAllocatingRequestId(""); }
  }

  async function handleDeliverySubmit(e) {
    e.preventDefault();
    setDeliveryLoading(true); setDeliverySuccess(""); setDeliveryError("");
    try {
      const response = await fetch(DELIVERY_API_URL, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: selectedRequestId, volunteerName, volunteerPhone })
      });
      const rawResult = await response.json();
      let result = rawResult;
      if (typeof rawResult.body === "string") result = JSON.parse(rawResult.body);
      else if (rawResult.body) result = rawResult.body;
      if (!response.ok || (rawResult.statusCode && rawResult.statusCode >= 400)) {
        throw new Error(result.message || "Unable to assign volunteer.");
      }
      setDeliverySuccess(`Volunteer ${volunteerName} successfully assigned! Delivery ID: ${result.delivery.deliveryId}`);
      setVolunteerName(""); setVolunteerPhone(""); setSelectedRequestId("");
      await fetchDeliveries();
    } catch (err) {
      console.error("Delivery assignment error:", err);
      setDeliveryError(err.message || "Unable to create delivery assignment.");
    } finally { setDeliveryLoading(false); }
  }

  async function handleTrackingSubmit(e) {
    e.preventDefault();
    if (!trackingDeliveryId.trim()) { setTrackingMessage("Please enter a Delivery ID."); return; }
    setTrackingLoading(true); setTrackingMessage("");
    try {
      const response = await fetch(DELIVERY_STATUS_API_URL, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryId: trackingDeliveryId.trim(), status: trackingStatus })
      });
      const rawResult = await response.json();
      let result = rawResult;
      if (typeof rawResult.body === "string") result = JSON.parse(rawResult.body);
      else if (rawResult.body) result = rawResult.body;
      if (!response.ok || (rawResult.statusCode && rawResult.statusCode >= 400)) {
        throw new Error(result.message || "Unable to update delivery status.");
      }
      setTrackingMessage(`Success! Delivery status updated to ${trackingStatus}.`);
      setTrackingDeliveryId("");
      await fetchDeliveries();
    } catch (err) {
      console.error("Tracking update error:", err);
      setTrackingMessage(err.message || "Unable to update delivery status.");
    } finally { setTrackingLoading(false); }
  }

  async function handleProofSubmit(e) {
    e.preventDefault();
    setProofLoading(true); setProofMessage("");
    try {
      const response = await fetch(DELIVERY_STATUS_API_URL, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryId: proofDeliveryId.trim(), proofNote: proofNote.trim() })
      });
      const rawResult = await response.json();
      let result = rawResult;
      if (typeof rawResult.body === "string") result = JSON.parse(rawResult.body);
      else if (rawResult.body) result = rawResult.body;
      if (!response.ok || (rawResult.statusCode && rawResult.statusCode >= 400)) {
        throw new Error(result.message || "Proof submission failed.");
      }
      setProofMessage("Delivery proof submitted successfully! ✅");
      setProofDeliveryId(""); setProofNote("");
      await fetchDeliveries();
    } catch (err) {
      console.error("Proof submission error:", err);
      setProofMessage(err.message || "Unable to submit delivery proof.");
    } finally { setProofLoading(false); }
  }

  const totalDonated = donationRecords.reduce((sum, d) => sum + Number(d.quantity || 0), 0);
  const availableUnits = donationRecords.reduce((sum, d) => sum + Number(d.remainingQuantity ?? d.quantity ?? 0), 0);
  const completedDeliveries = deliveries.filter((d) => d.status === "Delivered").length;
  const activeDeliveries = deliveries.filter((d) => d.status !== "Delivered").length;
  const pendingRequests = requests.filter((r) => r.status === "Pending").length;
  const pageTitle = NAV_ITEMS.find((item) => item.id === activePage)?.label || "Overview";

  function navigate(page) {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const requestForm = (
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">COMMUNITY NEEDS</span><h2>Submit winter relief request</h2><p>Tell us what your community needs this winter.</p></div><span className="panel-emoji">❄️</span></div>
      <form onSubmit={handleSubmit} className="app-form">
        <label>Organization name<input value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Enter NGO name" required /></label>
        <label>Location<input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Village, district or city" required /></label>
        <div className="form-grid">
          <label>Required item<select value={item} onChange={(e) => setItem(e.target.value)}><option>Blankets</option><option>Jackets</option><option>Sweaters</option><option>Winter Clothes</option></select></label>
          <label>Quantity<input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 100" required /></label>
        </div>
        <label>Urgency<select value={urgency} onChange={(e) => setUrgency(e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select></label>
        <button className="primary-btn" disabled={loading}>{loading ? "Submitting request..." : "Submit request"}</button>
        {success && <p className="feedback success">{success}</p>}{error && <p className="feedback error">{error}</p>}
      </form>
    </section>
  );

  const donationForm = (
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">MAKE A DIFFERENCE</span><h2>Donate winter supplies</h2><p>Your contribution can help someone stay warm.</p></div><span className="panel-emoji">♡</span></div>
      <form onSubmit={handleDonationSubmit} className="app-form">
        <label>Donor name<input value={donorName} onChange={(e) => setDonorName(e.target.value)} placeholder="Enter your name" required /></label>
        <label>Location<input value={donorLocation} onChange={(e) => setDonorLocation(e.target.value)} placeholder="City or village" required /></label>
        <div className="form-grid">
          <label>Donation item<select value={donationItem} onChange={(e) => setDonationItem(e.target.value)}><option>Blankets</option><option>Jackets</option><option>Sweaters</option><option>Winter Clothes</option></select></label>
          <label>Quantity<input type="number" min="1" value={donationQuantity} onChange={(e) => setDonationQuantity(e.target.value)} placeholder="e.g. 50" required /></label>
        </div>
        <label>Availability<select value={availability} onChange={(e) => setAvailability(e.target.value)}><option>Available immediately</option><option>Available within 2 days</option><option>Available within a week</option></select></label>
        <button className="primary-btn" disabled={donationLoading}>{donationLoading ? "Saving donation..." : "Donate supplies"}</button>
        {donationSuccess && <p className="feedback success">{donationSuccess}</p>}{donationError && <p className="feedback error">{donationError}</p>}
      </form>
    </section>
  );

  function renderRequests() {
    return <div className="page-stack">
      {requestForm}
      <section className="panel"><div className="section-title"><div><span className="eyebrow">REQUEST MANAGEMENT</span><h2>Winter relief requests</h2></div><button className="secondary-btn" onClick={fetchRequests}>↻ Refresh</button></div>
        <div className="inline-stats"><span>{requests.length} total requests</span><span>{pendingRequests} awaiting allocation</span></div>
        {fetching ? <p className="empty-state">Loading saved requests...</p> : error && requests.length === 0 ? <p className="feedback error">{error}</p> : requests.length === 0 ? <p className="empty-state">No requests submitted yet.</p> : <div className="record-list">{requests.map((r) => <article className="record-card" key={r.requestId}><div className="record-top"><div><h3>{r.organization}</h3><p>{r.location} · {r.item}</p></div><StatusPill tone={r.urgency === "High" ? "danger" : r.urgency === "Medium" ? "warning" : "success"}>{r.urgency} priority</StatusPill></div><div className="record-meta"><span>Requested: <b>{r.quantity}</b></span><span>Status: <b>{r.status || "Pending"}</b></span></div>{r.status === "Pending" && <button className="primary-btn compact" onClick={() => handleAllocate(r.requestId)} disabled={allocatingRequestId === r.requestId}>{allocatingRequestId === r.requestId ? "Allocating..." : "Allocate donations"}</button>}{allocationMessages[r.requestId] && <p className="feedback success">{allocationMessages[r.requestId]}</p>}{allocationErrors[r.requestId] && <p className="feedback error">{allocationErrors[r.requestId]}</p>}</article>)}</div>}
      </section>
    </div>;
  }

  function renderDonations() {
    return <div className="page-stack">{donationForm}<section className="panel"><div className="section-title"><div><span className="eyebrow">COMMUNITY CONTRIBUTIONS</span><h2>Available winter donations</h2></div><button className="secondary-btn" onClick={fetchDonations} disabled={fetchingDonations}>↻ Refresh</button></div><div className="inline-stats"><span>{donationRecords.length} donations</span><span>{availableUnits} units available</span></div>{fetchingDonations ? <p className="empty-state">Loading donations...</p> : donationFetchError ? <p className="feedback error">{donationFetchError}</p> : donationRecords.length === 0 ? <p className="empty-state">No donations submitted yet.</p> : <div className="record-list">{donationRecords.map((d, i) => <article className="record-card" key={d.donationId || `${d.donorName}-${i}`}><div className="record-top"><div><h3>{d.item}</h3><p>Donated by {d.donorName} · {d.location}</p></div><StatusPill tone={d.status === "Exhausted" ? "neutral" : "success"}>{d.status || "Available"}</StatusPill></div><div className="record-meta"><span>Remaining: <b>{d.remainingQuantity ?? d.quantity}</b></span><span>{d.availability}</span></div></article>)}</div>}</section></div>;
  }

  function renderMatching() {
    return <section className="panel"><div className="panel-heading"><div><span className="eyebrow">SUPPLY INTELLIGENCE</span><h2>Smart donation matching</h2><p>Potential matches based on exact item and location, prioritizing urgent requests.</p></div><span className="panel-emoji">◎</span></div>{matchingResults.length === 0 ? <p className="empty-state">No NGO requests available for matching.</p> : <div className="record-list">{matchingResults.map((m) => <article className="record-card" key={m.request.requestId}><div className="record-top"><div><h3>{m.request.organization}</h3><p>{m.request.location} · {m.request.item}</p></div><StatusPill tone={m.request.urgency === "High" ? "danger" : m.request.urgency === "Medium" ? "warning" : "success"}>{m.request.urgency} priority</StatusPill></div><div className="match-metrics"><div><strong>{m.totalMatched}</strong><span>Potential supply</span></div><div><strong>{m.shortage}</strong><span>Estimated shortage</span></div><div><strong>{m.request.quantity}</strong><span>Requested</span></div></div>{m.matchedDonations.length ? <div className="donor-list"><b>Potential donor contributions</b>{m.matchedDonations.map((d, i) => <span key={i}>{d.donorName} <b>{d.quantity} units</b></span>)}</div> : <p className="muted-note">No matching donations found yet.</p>}</article>)}</div>}<p className="notice">These are provisional matching estimates. Supplies are not reserved or confirmed as delivered until an allocation is processed.</p></section>;
  }

  function renderVolunteers() {
    const allocatedRequests = requests.filter((r) => r.status === "Allocated" || r.status === "Partially Allocated");
    return <div className="page-stack"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">LAST-MILE COORDINATION</span><h2>Volunteer delivery assignment</h2><p>Assign a volunteer to an allocated winter relief request.</p></div><span className="panel-emoji">♙</span></div><form onSubmit={handleDeliverySubmit} className="app-form"><label>Volunteer name<input value={volunteerName} onChange={(e) => setVolunteerName(e.target.value)} placeholder="Enter volunteer name" required /></label><label>Volunteer phone<input type="tel" value={volunteerPhone} onChange={(e) => setVolunteerPhone(e.target.value)} placeholder="10-digit phone number" pattern="[0-9]{10}" title="Enter a 10-digit phone number" required /></label><label>Select allocated NGO request<select value={selectedRequestId} onChange={(e) => setSelectedRequestId(e.target.value)} required><option value="">Choose an allocated request</option>{allocatedRequests.map((r) => <option key={r.requestId} value={r.requestId}>{r.organization} - {r.item} ({r.allocatedQuantity || 0} units)</option>)}</select></label>{allocatedRequests.length === 0 && <p className="muted-note">There are no allocated requests ready for volunteer assignment.</p>}<button className="primary-btn" disabled={deliveryLoading || allocatedRequests.length === 0}>{deliveryLoading ? "Assigning volunteer..." : "Assign volunteer"}</button>{deliverySuccess && <p className="feedback success">{deliverySuccess}</p>}{deliveryError && <p className="feedback error">{deliveryError}</p>}</form></section><section className="panel"><div className="section-title"><div><span className="eyebrow">VOLUNTEER NETWORK</span><h2>Assigned deliveries</h2></div><button className="secondary-btn" onClick={fetchDeliveries}>↻ Refresh</button></div><DeliveryList deliveries={deliveries} loading={deliveriesLoading} error={deliveriesError} /></section></div>;
  }

  function renderDeliveries() {
    return <div className="page-stack"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">LIVE DELIVERY OPERATIONS</span><h2>Delivery tracking</h2><p>Update the progress of an assigned winter relief delivery.</p></div><span className="panel-emoji">↗</span></div><form onSubmit={handleTrackingSubmit} className="app-form"><label>Delivery ID<input value={trackingDeliveryId} onChange={(e) => setTrackingDeliveryId(e.target.value)} placeholder="Enter delivery ID" required /></label><label>Update delivery status<select value={trackingStatus} onChange={(e) => setTrackingStatus(e.target.value)}><option value="Picked Up">Picked Up</option><option value="Delivered">Delivered</option></select></label><button className="primary-btn" disabled={trackingLoading}>{trackingLoading ? "Updating status..." : "Update delivery status"}</button>{trackingMessage && <p className="feedback">{trackingMessage}</p>}</form></section><section className="panel"><div className="section-title"><div><span className="eyebrow">DELIVERY MONITOR</span><h2>Volunteer delivery dashboard</h2></div><button className="secondary-btn" onClick={fetchDeliveries} disabled={deliveriesLoading}>↻ Refresh</button></div><DeliveryList deliveries={deliveries} loading={deliveriesLoading} error={deliveriesError} /></section></div>;
  }

  function renderProof() {
    return <section className="panel"><div className="panel-heading"><div><span className="eyebrow">ACCOUNTABILITY</span><h2>Submit delivery proof</h2><p>Submit a confirmation note after the delivery is marked Delivered.</p></div><span className="panel-emoji">✓</span></div><form onSubmit={handleProofSubmit} className="app-form"><label>Delivery ID<input value={proofDeliveryId} onChange={(e) => setProofDeliveryId(e.target.value)} placeholder="Enter delivered delivery ID" required /></label><label>Delivery proof note<textarea value={proofNote} onChange={(e) => setProofNote(e.target.value)} placeholder="Describe where and to whom the supplies were delivered." rows="5" minLength="5" maxLength="500" required /></label><button className="primary-btn" disabled={proofLoading}>{proofLoading ? "Submitting proof..." : "Submit delivery proof"}</button>{proofMessage && <p className="feedback">{proofMessage}</p>}</form><p className="notice">A submitted note is recorded as proof information; it is not independently verified or a photo upload.</p></section>;
  }

  function renderDashboard() {
    return <div className="page-stack">
      <section className="welcome-banner"><div><span className="eyebrow light">WINTER RELIEF, COORDINATED</span><h2>Every warm layer makes a difference.</h2><p>Bring community needs, generous donors and local volunteers together in one place.</p><button className="banner-btn" onClick={() => navigate("requests")}>Manage relief requests <span>→</span></button></div><div className="winter-art" aria-hidden="true">❄️<span>♡</span></div></section>
      <div className="stats-grid">
        <StatCard label="Total NGO requests" value={requests.length} note={`${pendingRequests} pending allocation`} icon="▤" tone="blue" />
        <StatCard label="Donations received" value={donationRecords.length} note={`${totalDonated} total items pledged`} icon="♡" tone="peach" />
        <StatCard label="Available supplies" value={availableUnits} note="Units remaining in stock" icon="▦" tone="mint" />
        <StatCard label="Active deliveries" value={activeDeliveries} note={`${completedDeliveries} marked delivered`} icon="↗" tone="lavender" />
      </div>
      <div className="dashboard-columns">
        <section className="panel"><div className="section-title"><div><span className="eyebrow">RECENT ACTIVITY</span><h2>Latest NGO requests</h2></div><button className="text-btn" onClick={() => navigate("requests")}>View all →</button></div>{fetching ? <p className="empty-state">Loading requests...</p> : requests.length === 0 ? <p className="empty-state">New requests will appear here.</p> : <div className="record-list">{requests.slice(0, 4).map((r) => <article className="compact-record" key={r.requestId}><div className="avatar-bubble">{(r.organization || "N").charAt(0).toUpperCase()}</div><div className="compact-info"><b>{r.organization}</b><span>{r.location} · {r.item} · {r.quantity} units</span></div><StatusPill tone={r.status === "Allocated" ? "success" : r.urgency === "High" ? "danger" : "warning"}>{r.status || "Pending"}</StatusPill></article>)}</div>}</section>
        <section className="panel"><div className="section-title"><div><span className="eyebrow">QUICK ACTIONS</span><h2>Get things moving</h2></div></div><div className="quick-actions"><button onClick={() => navigate("requests")}><span>＋</span><div><b>New NGO request</b><small>Register a community need</small></div><i>→</i></button><button onClick={() => navigate("donations")}><span>♡</span><div><b>Record a donation</b><small>Add available winter supplies</small></div><i>→</i></button><button onClick={() => navigate("volunteers")}><span>♙</span><div><b>Assign a volunteer</b><small>Coordinate last-mile delivery</small></div><i>→</i></button></div></section>
      </div>
      <section className="impact-strip"><div><span className="impact-icon">✦</span><div><b>Small acts. Warmer communities.</b><p>Blanket Run helps coordinate winter relief from request to delivery.</p></div></div><button className="text-btn" onClick={() => navigate("matching")}>Explore smart matching →</button></section>
    </div>;
  }

  let pageContent;
  if (activePage === "dashboard") pageContent = renderDashboard();
  else if (activePage === "requests") pageContent = renderRequests();
  else if (activePage === "donations") pageContent = renderDonations();
  else if (activePage === "matching") pageContent = renderMatching();
  else if (activePage === "volunteers") pageContent = renderVolunteers();
  else if (activePage === "deliveries") pageContent = renderDeliveries();
  else pageContent = renderProof();

  return (
    <div className="app-shell">
      {mobileMenuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`sidebar ${mobileMenuOpen ? "open" : ""}`}>
        <button className="brand" onClick={() => navigate("dashboard")}><span className="brand-mark">❄</span><span><b>blanket run</b><small>WINTER RELIEF NETWORK</small></span></button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="side-nav">{NAV_ITEMS.map((item) => <button key={item.id} className={`nav-link ${activePage === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}><span className="nav-icon">{item.icon}</span>{item.label}{activePage === item.id && <span className="nav-active-dot" />}</button>)}</nav>
        <div className="sidebar-bottom"><div className="help-card"><span>❄️</span><b>Help keep communities warm</b><p>Every contribution moves relief forward.</p><button onClick={() => navigate("donations")}>Support the mission →</button></div><div className="sidebar-foot"><span className="online-dot" /> AWS-connected workspace</div></div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation">☰</button>
          <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{pageTitle}</strong></div>
          <div className="topbar-right"><span className="live-indicator"><i /> Live data</span><div className="profile-avatar">BR</div></div>
        </header>
        <main className="content-area">
          <div className="page-heading"><div><span className="eyebrow">BLANKET RUN / WINTER 2026</span><h1>{pageTitle}</h1><p>{activePage === "dashboard" ? "A clear view of your winter relief operations." : `Manage ${pageTitle.toLowerCase()} across your winter relief network.`}</p></div>{activePage !== "dashboard" && <button className="secondary-btn page-action" onClick={() => navigate("dashboard")}>← Overview</button>}</div>
          {pageContent}
          <footer className="app-footer"><span>❄ Blanket Run</span><span>Connecting kindness with communities in need.</span></footer>
        </main>
      </div>
    </div>
  );
}

function DeliveryList({ deliveries, loading, error }) {
  if (loading) return <p className="empty-state">Loading delivery records...</p>;
  if (error) return <p className="feedback error">{error}</p>;
  if (!deliveries.length) return <p className="empty-state">No delivery records found.</p>;
  return <div className="record-list">{deliveries.map((d) => <article className="record-card" key={d.deliveryId}><div className="record-top"><div><h3>{d.organization}</h3><p>{d.location} · {d.item}</p></div><StatusPill tone={d.status === "Delivered" ? "success" : d.status === "Picked Up" ? "info" : "warning"}>{d.status}</StatusPill></div><div className="record-meta"><span>Volunteer: <b>{d.volunteerName}</b></span><span>Phone: <b>{d.volunteerPhone}</b></span><span>Quantity: <b>{d.quantity}</b></span></div><div className="delivery-id">Delivery ID: {d.deliveryId}</div><div className="record-meta"><span>Proof: <b>{d.proofStatus || "Pending"}</b></span></div></article>)}</div>;
}

export default App;
