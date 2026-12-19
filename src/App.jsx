
import { useState, useEffect } from "react";
import "./App.css";

const API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/requests";

const DONATION_API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/donations";

const ALLOCATION_API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/allocations";

const DELIVERY_API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/deliveries";

const DELIVERY_STATUS_API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/delivery-status";

const LIST_DELIVERIES_API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/deliveries";


function calculateDonationMatches(requests, donations) {
  const remainingDonations = donations.map((donation) => ({
    ...donation,
    remainingQuantity: Math.max(
      0,
      Number(donation.remainingQuantity ?? donation.quantity) || 0
    )
  }));

  const urgencyPriority = {
    High: 1,
    Medium: 2,
    Low: 3
  };

  // Process high-priority requests first
  const sortedRequests = [...requests].sort(
    (a, b) =>
      (urgencyPriority[a.urgency] || 4) -
      (urgencyPriority[b.urgency] || 4)
  );

  const results = new Map();

  sortedRequests.forEach((request) => {
    let remainingNeeded = Math.max(0, Number(request.quantity) || 0);
    const matchedDonations = [];

    for (const donation of remainingDonations) {
      if (remainingNeeded <= 0) break;

      const sameItem =
        (donation.item || "").trim().toLowerCase() ===
        (request.item || "").trim().toLowerCase();

      const sameLocation =
        (donation.location || "").trim().toLowerCase() ===
        (request.location || "").trim().toLowerCase();

      const isAvailable =
        !donation.status ||
        donation.status.toLowerCase() === "available";

      if (
        sameItem &&
        sameLocation &&
        isAvailable &&
        donation.remainingQuantity > 0
      ) {
        const allocated = Math.min(
          remainingNeeded,
          donation.remainingQuantity
        );

        matchedDonations.push({
          donorName: donation.donorName,
          quantity: allocated
        });

        donation.remainingQuantity -= allocated;
        remainingNeeded -= allocated;
      }
    }

    const requestedQuantity = Math.max(
      0,
      Number(request.quantity) || 0
    );

    results.set(request.requestId, {
      matchedDonations,
      totalMatched: requestedQuantity - remainingNeeded,
      shortage: remainingNeeded
    });
  });

  // Return results in the original request order
  return requests.map((request) => ({
    request,
    ...(
      results.get(request.requestId) || {
        matchedDonations: [],
        totalMatched: 0,
        shortage: Math.max(0, Number(request.quantity) || 0)
      }
    )
  }));
}


function App() {
  // NGO Request States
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

  // Donation States
  const [donorName, setDonorName] = useState("");
  const [donorLocation, setDonorLocation] = useState("");
  const [donationItem, setDonationItem] = useState("Blankets");
  const [donationQuantity, setDonationQuantity] = useState("");
  const [availability, setAvailability] = useState(
    "Available immediately"
  );

  const [donationLoading, setDonationLoading] = useState(false);
  const [donationSuccess, setDonationSuccess] = useState("");
  const [donationError, setDonationError] = useState("");

  // Donation Dashboard States
  const [donationRecords, setDonationRecords] = useState([]);
  const [fetchingDonations, setFetchingDonations] = useState(false);
  const [donationFetchError, setDonationFetchError] = useState("");

  // Allocation States
  const [allocatingRequestId, setAllocatingRequestId] = useState("");
  const [allocationMessages, setAllocationMessages] = useState({});
  const [allocationErrors, setAllocationErrors] = useState({});

  // Volunteer Delivery States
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

const matchingResults = calculateDonationMatches(
  requests,
  donationRecords
);

  // Fetch NGO Requests from AWS
  async function fetchRequests() {
    setFetching(true);
    setError("");

    try {
      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load requests.");
      }

      setRequests(result.requests || []);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Unable to load saved requests. Please refresh.");
    } finally {
      setFetching(false);
    }
  }

  // Load NGO Requests When Website Opens
useEffect(() => {
  fetchRequests();
  fetchDeliveries();
}, []);

  // Fetch Donations from AWS
  async function fetchDonations() {
    setFetchingDonations(true);
    setDonationFetchError("");

    try {
      const response = await fetch(DONATION_API_URL);

      if (!response.ok) {
        throw new Error("Failed to fetch donations.");
      }

      const result = await response.json();

      setDonationRecords(result.donations || []);
    } catch (err) {
      console.error("Donation fetch error:", err);
      setDonationFetchError("Unable to load donations. Please refresh.");
    } finally {
      setFetchingDonations(false);
    }
  }

  // Load Donations When Website Opens
  useEffect(() => {
    fetchDonations();
  }, []);

  // Allocate available donations to an NGO request
  async function handleAllocate(requestId) {
    setAllocatingRequestId(requestId);
    setAllocationMessages((previous) => ({
      ...previous,
      [requestId]: ""
    }));
    setAllocationErrors((previous) => ({
      ...previous,
      [requestId]: ""
    }));

    try {
      const response = await fetch(ALLOCATION_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ requestId })
      });

      const rawResult = await response.json();
      let result = rawResult;

      // Handle the JSON body returned by API Gateway Lambda proxy integration
      if (typeof rawResult.body === "string") {
        try {
          result = JSON.parse(rawResult.body);
        } catch {
          result = { message: rawResult.body };
        }
      } else if (rawResult.body && typeof rawResult.body === "object") {
        result = rawResult.body;
      }

      if (
        !response.ok ||
        (rawResult.statusCode && rawResult.statusCode >= 400)
      ) {
        throw new Error(
          result.message || rawResult.message || "Allocation failed."
        );
      }

      setAllocationMessages((previous) => ({
        ...previous,
        [requestId]: `Allocation completed. Allocated ${result.totalAllocated ?? 0} units. Remaining shortage: ${result.shortage ?? 0}.`
      }));

      // Refresh both dashboards using the latest AWS records
      await fetchRequests();
      await fetchDonations();
    } catch (err) {
      console.error("Allocation error:", err);
      setAllocationErrors((previous) => ({
        ...previous,
        [requestId]: err.message || "Unable to allocate donations."
      }));
    } finally {
      setAllocatingRequestId("");
    }
  }


async function fetchDeliveries() {
  setDeliveriesLoading(true);
  setDeliveriesError("");

  try {
    const response = await fetch(LIST_DELIVERIES_API_URL);

    const result = await response.json();

    let data = result;

    if (typeof result.body === "string") {
      data = JSON.parse(result.body);
    } else if (result.body) {
      data = result.body;
    }

    if (!response.ok || (result.statusCode && result.statusCode >= 400)) {
      throw new Error(data.message || "Unable to fetch deliveries.");
    }

    setDeliveries(data.deliveries || []);

  } catch (error) {
    console.error("Fetch deliveries error:", error);
    setDeliveriesError(error.message || "Unable to load deliveries.");
  } finally {
    setDeliveriesLoading(false);
  }
}

async function handleTrackingSubmit(e) {
  e.preventDefault();

  if (!trackingDeliveryId.trim()) {
    setTrackingMessage("Please enter a Delivery ID.");
    return;
  }

  setTrackingLoading(true);
  setTrackingMessage("");

  try {
    const response = await fetch(DELIVERY_STATUS_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        deliveryId: trackingDeliveryId.trim(),
        status: trackingStatus
      })
    });

    const rawResult = await response.json();

    let result = rawResult;

    if (typeof rawResult.body === "string") {
      result = JSON.parse(rawResult.body);
    } else if (rawResult.body) {
      result = rawResult.body;
    }

    if (!response.ok || (rawResult.statusCode && rawResult.statusCode >= 400)) {
      throw new Error(result.message || "Unable to update delivery status.");
    }

    setTrackingMessage(
      `Success! Delivery status updated to ${trackingStatus}.`
    );

    setTrackingDeliveryId("");

    // Refresh the delivery dashboard after status update
    await fetchDeliveries();

  } catch (error) {
    console.error("Tracking update error:", error);
    setTrackingMessage(error.message || "Unable to update delivery status.");
  } finally {
    setTrackingLoading(false);
  }
}


  // Submit delivery proof after a delivery is marked Delivered
  async function handleProofSubmit(e) {
    e.preventDefault();

    setProofLoading(true);
    setProofMessage("");

    try {
      const response = await fetch(DELIVERY_STATUS_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          deliveryId: proofDeliveryId.trim(),
          proofNote: proofNote.trim()
        })
      });

      const rawResult = await response.json();
      let result = rawResult;

      if (typeof rawResult.body === "string") {
        result = JSON.parse(rawResult.body);
      } else if (rawResult.body) {
        result = rawResult.body;
      }

      if (!response.ok || (rawResult.statusCode && rawResult.statusCode >= 400)) {
        throw new Error(result.message || "Proof submission failed.");
      }

      setProofMessage("Delivery proof submitted successfully! ✅");
      setProofDeliveryId("");
      setProofNote("");

      await fetchDeliveries();
    } catch (error) {
      console.error("Proof submission error:", error);
      setProofMessage(error.message || "Unable to submit delivery proof.");
    } finally {
      setProofLoading(false);
    }
  }

  // Create Volunteer Delivery Assignment
  async function handleDeliverySubmit(e) {
    e.preventDefault();

    setDeliveryLoading(true);
    setDeliverySuccess("");
    setDeliveryError("");

    try {
      const response = await fetch(DELIVERY_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          requestId: selectedRequestId,
          volunteerName,
          volunteerPhone
        })
      });

      const rawResult = await response.json();

      let result = rawResult;

      if (typeof rawResult.body === "string") {
        result = JSON.parse(rawResult.body);
      } else if (rawResult.body) {
        result = rawResult.body;
      }

      if (
        !response.ok ||
        (rawResult.statusCode && rawResult.statusCode >= 400)
      ) {
        throw new Error(
          result.message || "Unable to assign volunteer."
        );
      }

      setDeliverySuccess(
        `Volunteer ${volunteerName} successfully assigned! Delivery ID: ${result.delivery.deliveryId}`
      );

      setVolunteerName("");
      setVolunteerPhone("");
      setSelectedRequestId("");

      // Refresh the delivery dashboard after successful assignment
      await fetchDeliveries();

    } catch (err) {
      console.error("Delivery assignment error:", err);
      setDeliveryError(
        err.message || "Unable to create delivery assignment."
      );
    } finally {
      setDeliveryLoading(false);
    }
  }

  // Submit NGO Request
  async function handleSubmit(e) {
    e.preventDefault();

    setLoading(true);
    setSuccess("");
    setError("");

    const newRequest = {
      organization,
      location,
      item,
      quantity: Number(quantity),
      urgency
    };

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newRequest)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to submit request.");
      }

      setRequests((previousRequests) => [
        {
          ...newRequest,
          requestId: result.requestId,
          status: "Pending"
        },
        ...previousRequests
      ]);

      setSuccess("Request successfully saved to AWS DynamoDB!");

      setOrganization("");
      setLocation("");
      setItem("Blankets");
      setQuantity("");
      setUrgency("Medium");

    } catch (err) {
      console.error("Submission error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // Submit Donation
  async function handleDonationSubmit(e) {
    e.preventDefault();

    setDonationLoading(true);
    setDonationSuccess("");
    setDonationError("");

    const donation = {
      donorName,
      location: donorLocation,
      item: donationItem,
      quantity: Number(donationQuantity),
      availability
    };

    try {
      const response = await fetch(DONATION_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(donation)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Donation submission failed."
        );
      }

      setDonationSuccess(
        "Thank you! Your donation has been saved successfully."
      );

      // Refresh donations from AWS after successful submission
      await fetchDonations();

      // Reset Donation Form
      setDonorName("");
      setDonorLocation("");
      setDonationItem("Blankets");
      setDonationQuantity("");
      setAvailability("Available immediately");

    } catch (err) {
      console.error("Donation error:", err);
      setDonationError(err.message || "Unable to submit donation.");
    } finally {
      setDonationLoading(false);
    }
  }

  return (
    <div className="app">

      <header className="header">
        <h1>Blanket Run ❄️</h1>
        <p>Winter Relief Coordination Platform</p>
      </header>

      <main className="container">


{/* VOLUNTEER DELIVERY ASSIGNMENT */}

<section className="form-section">
  <h2>Volunteer Delivery Assignment 🚚</h2>

  <p className="description">
    Assign volunteers to NGO requests with allocated winter supplies.
  </p>

  <form onSubmit={handleDeliverySubmit}>
    <label>Volunteer Name</label>
    <input
      type="text"
      placeholder="Enter volunteer name"
      value={volunteerName}
      onChange={(e) => setVolunteerName(e.target.value)}
      required
    />

    <label>Volunteer Phone</label>
    <input
      type="tel"
      placeholder="Enter phone number"
      value={volunteerPhone}
      onChange={(e) => setVolunteerPhone(e.target.value)}
      pattern="[0-9]{10}"
      title="Enter a 10-digit phone number"
      required
    />

    <label>Select NGO Request</label>
    <select
      value={selectedRequestId}
      onChange={(e) => setSelectedRequestId(e.target.value)}
      required
    >
      <option value="">Choose an allocated request</option>

      {requests
        .filter(
          (request) =>
            request.status === "Allocated" ||
            request.status === "Partially Allocated"
        )
        .map((request) => (
          <option
            key={request.requestId}
            value={request.requestId}
          >
            {request.organization} - {request.item} (
            {request.allocatedQuantity || 0} units)
          </option>
        ))}
    </select>

    <button type="submit" disabled={deliveryLoading}>
      {deliveryLoading
        ? "Assigning Volunteer..."
        : "Assign Volunteer"}
    </button>

    {deliverySuccess && (
      <p className="success">{deliverySuccess}</p>
    )}

    {deliveryError && (
      <p className="error">{deliveryError}</p>
    )}
  </form>
</section>


{/* DELIVERY TRACKING SECTION */}

<section className="form-section">
  <h2>🚚 Delivery Tracking</h2>
  <p>Update the progress of an assigned winter relief delivery.</p>

  <form onSubmit={handleTrackingSubmit}>
    <label>Delivery ID</label>
    <input
      type="text"
      value={trackingDeliveryId}
      onChange={(e) => setTrackingDeliveryId(e.target.value)}
      placeholder="Enter Delivery ID"
      required
    />

    <label>Update Delivery Status</label>
    <select
      value={trackingStatus}
      onChange={(e) => setTrackingStatus(e.target.value)}
    >
      <option value="Picked Up">Picked Up</option>
      <option value="Delivered">Delivered</option>
    </select>

    <button type="submit" disabled={trackingLoading}>
      {trackingLoading ? "Updating..." : "Update Delivery Status"}
    </button>

    {trackingMessage && (
      <p>{trackingMessage}</p>
    )}
  </form>
</section>



        {/* DELIVERY PROOF SUBMISSION */}

        <section className="form-section">
          <h2>📸 Submit Delivery Proof</h2>
          <p className="description">
            Submit a short confirmation note after the delivery is marked Delivered.
          </p>

          <form onSubmit={handleProofSubmit}>
            <label>Delivery ID</label>
            <input
              type="text"
              value={proofDeliveryId}
              onChange={(e) => setProofDeliveryId(e.target.value)}
              placeholder="Enter delivered Delivery ID"
              required
            />

            <label>Delivery Proof Note</label>
            <textarea
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder="Describe where and to whom the supplies were delivered."
              rows="4"
              minLength="5"
              maxLength="500"
              required
            />

            <button type="submit" disabled={proofLoading}>
              {proofLoading ? "Submitting Proof..." : "Submit Delivery Proof"}
            </button>

            {proofMessage && <p>{proofMessage}</p>}
          </form>
        </section>

        {/* NGO REQUEST FORM */}

        <section className="form-section">
          <h2>Submit Winter Relief Request</h2>

          <p className="description">
            Help us identify communities that need winter supplies.
          </p>

          <form onSubmit={handleSubmit}>

            <label>Organization Name</label>
            <input
              type="text"
              placeholder="Enter NGO name"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              required
            />

            <label>Location</label>
            <input
              type="text"
              placeholder="Enter village or city"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />

            <label>Required Item</label>
            <select
              value={item}
              onChange={(e) => setItem(e.target.value)}
            >
              <option>Blankets</option>
              <option>Jackets</option>
              <option>Sweaters</option>
              <option>Winter Clothes</option>
            </select>

            <label>Required Quantity</label>
            <input
              type="number"
              min="1"
              placeholder="Enter quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />

            <label>Urgency</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>

            <button type="submit" disabled={loading}>
              {loading ? "Submitting..." : "Submit Request"}
            </button>

            {success && <p className="success">{success}</p>}
            {error && <p className="error">{error}</p>}

          </form>
        </section>

        {/* DONATION FORM */}

        <section className="form-section">
          <h2>Donate Winter Supplies ❤️</h2>

          <p className="description">
            Help communities stay warm by donating winter essentials.
          </p>

          <form onSubmit={handleDonationSubmit}>

            <label>Donor Name</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              required
            />

            <label>Location</label>
            <input
              type="text"
              placeholder="Enter your city or village"
              value={donorLocation}
              onChange={(e) => setDonorLocation(e.target.value)}
              required
            />

            <label>Donation Item</label>
            <select
              value={donationItem}
              onChange={(e) => setDonationItem(e.target.value)}
            >
              <option>Blankets</option>
              <option>Jackets</option>
              <option>Sweaters</option>
              <option>Winter Clothes</option>
            </select>

            <label>Donation Quantity</label>
            <input
              type="number"
              min="1"
              placeholder="Enter quantity"
              value={donationQuantity}
              onChange={(e) => setDonationQuantity(e.target.value)}
              required
            />

            <label>Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
            >
              <option>Available immediately</option>
              <option>Available within 2 days</option>
              <option>Available within a week</option>
            </select>

            <button type="submit" disabled={donationLoading}>
              {donationLoading ? "Submitting..." : "Donate Supplies"}
            </button>

            {donationSuccess && (
              <p className="success">{donationSuccess}</p>
            )}

            {donationError && (
              <p className="error">{donationError}</p>
            )}

          </form>
        </section>

        {/* DONATION DASHBOARD */}

        <section className="requests-section">
          <h2>Available Winter Donations ❤️</h2>

          <div className="request-count">
            Total Donations: {donationRecords.length}
          </div>

          {fetchingDonations ? (
            <p>Loading donations...</p>
          ) : donationFetchError ? (
            <p className="error">{donationFetchError}</p>
          ) : donationRecords.length === 0 ? (
            <p className="empty">
              No donations submitted yet.
            </p>
          ) : (
            donationRecords.map((donation, index) => (
              <div
                className="request-card"
                key={
                  donation.donationId ||
                  `${donation.donorName}-${index}`
                }
              >
                <h3>{donation.item}</h3>

                <p>Donor: {donation.donorName}</p>
                <p>Location: {donation.location}</p>
                <p>
                  Available Quantity: {donation.remainingQuantity ?? donation.quantity}
                </p>
                <p>Availability: {donation.availability}</p>
                <p>Status: {donation.status || "Available"}</p>
              </div>
            ))
          )}

          <button
            type="button"
            onClick={fetchDonations}
            disabled={fetchingDonations}
          >
            {fetchingDonations ? "Refreshing..." : "Refresh Donations"}
          </button>

        </section>

        
{/* SMART DONATION MATCHING DASHBOARD */}

<section className="requests-section">
  <h2>Smart Donation Matching 🎯</h2>

  <p className="description">
    Matching NGO requirements with available donations
    based on item and location.
  </p>

  {matchingResults.length === 0 ? (
    <p>No NGO requests available for matching.</p>
  ) : (
    matchingResults.map((match) => (
      <div
        className="request-card"
        key={match.request.requestId}
      >
        <h3>{match.request.organization}</h3>

        <p>Location: {match.request.location}</p>
        <p>Required Item: {match.request.item}</p>
        <p>Required Quantity: {match.request.quantity}</p>
        <p>Urgency: {match.request.urgency}</p>

        <hr />

        <h3>Matching Results</h3>

        <p>
          Potential Supply: {match.totalMatched}
        </p>

        <p>
          Estimated Shortage: {match.shortage}
        </p>

        {match.matchedDonations.length > 0 ? (
          <>
            <h4>Potential Donor Contributions</h4>

            {match.matchedDonations.map((donation, index) => (
              <p key={index}>
                {donation.donorName}: {donation.quantity} units
              </p>
            ))}
          </>
        ) : (
          <p>No matching donations found yet.</p>
        )}
      </div>
    ))
  )}

  <p className="description">
    Note: These are provisional matching estimates.
    Supplies are not reserved or confirmed as delivered.
  </p>
</section>


{/* VOLUNTEER DELIVERY DASHBOARD */}

<section className="form-section">
  <h2>📦 Volunteer Delivery Dashboard</h2>

  <p>Monitor all assigned winter relief deliveries.</p>

  <button
    type="button"
    onClick={fetchDeliveries}
    disabled={deliveriesLoading}
  >
    {deliveriesLoading ? "Loading..." : "Refresh Deliveries"}
  </button>

  {deliveriesError && (
    <p style={{ color: "red" }}>{deliveriesError}</p>
  )}

  {deliveriesLoading && <p>Loading delivery records...</p>}

  {!deliveriesLoading && deliveries.length === 0 && (
    <p>No delivery records found.</p>
  )}

  {deliveries.map((delivery) => (
    <div
      key={delivery.deliveryId}
      className="dashboard-card"
    >
      <h3>{delivery.organization}</h3>

      <p><strong>Volunteer:</strong> {delivery.volunteerName}</p>
      <p><strong>Phone:</strong> {delivery.volunteerPhone}</p>
      <p><strong>Location:</strong> {delivery.location}</p>
      <p><strong>Item:</strong> {delivery.item}</p>
      <p><strong>Quantity:</strong> {delivery.quantity}</p>
      <p><strong>Delivery ID:</strong> {delivery.deliveryId}</p>

      <p>
        <strong>Status:</strong> {delivery.status}
      </p>
    </div>
  ))}
</section>

        {/* NGO REQUEST DASHBOARD */}

        <section className="requests-section">
          <h2>Winter Relief Requests</h2>

          <div className="request-count">
            Total Requests: {requests.length}
          </div>

          {fetching ? (
            <p>Loading saved requests...</p>
          ) : requests.length === 0 ? (
            <p className="empty">
              No requests submitted yet.
            </p>
          ) : (
            requests.map((request) => (
              <div
                className="request-card"
                key={request.requestId}
              >
                <h3>{request.organization}</h3>

                <p>Location: {request.location}</p>
                <p>Item: {request.item}</p>
                <p>Quantity: {request.quantity}</p>

                <p>
                  Urgency:
                  <span className={`urgency ${request.urgency.toLowerCase()}`}>
                    {request.urgency}
                  </span>
                </p>

                <p>Status: {request.status || "Pending"}</p>

                {request.status === "Pending" && (
                  <button
                    type="button"
                    onClick={() => handleAllocate(request.requestId)}
                    disabled={allocatingRequestId === request.requestId}
                  >
                    {allocatingRequestId === request.requestId
                      ? "Allocating..."
                      : "Allocate Donations"}
                  </button>
                )}

                {allocationMessages[request.requestId] && (
                  <p className="success">
                    {allocationMessages[request.requestId]}
                  </p>
                )}

                {allocationErrors[request.requestId] && (
                  <p className="error">
                    {allocationErrors[request.requestId]}
                  </p>
                )}
              </div>
            ))
          )}

        </section>

      </main>

    </div>
  );
}

export default App;
