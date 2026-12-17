
import { useState, useEffect } from "react";
import "./App.css";

const API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/requests";

const DONATION_API_URL =
  "https://rvbt2o5yrg.execute-api.eu-north-1.amazonaws.com/prod/donations";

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
  const [availability, setAvailability] = useState("Available immediately");

  const [donationLoading, setDonationLoading] = useState(false);
  const [donationSuccess, setDonationSuccess] = useState("");
  const [donationError, setDonationError] = useState("");

  // Load saved NGO requests from AWS
  useEffect(() => {
    async function fetchRequests() {
      try {
        const response = await fetch(API_URL);
        const result = await response.json();

        if (!response.ok) {
          throw new Error("Unable to load requests.");
        }

        setRequests(result.requests || []);
      } catch (err) {
        console.error("Fetch error:", err);
        setError("Unable to load saved requests. Please refresh.");
      } finally {
        setFetching(false);
      }
    }

    fetchRequests();
  }, []);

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
        throw new Error(result.message || "Donation submission failed.");
      }

      setDonationSuccess(
        "Thank you! Your donation has been saved successfully."
      );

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
              </div>
            ))
          )}

        </section>

      </main>

    </div>
  );
}

export default App;
