
import { useState } from "react";
import "./App.css";

function App() {
  const [organization, setOrganization] = useState("");
  const [location, setLocation] = useState("");
  const [item, setItem] = useState("Blankets");
  const [quantity, setQuantity] = useState("");
  const [urgency, setUrgency] = useState("Medium");

  const [requests, setRequests] = useState([]);

  function handleSubmit(e) {
    e.preventDefault();

    const newRequest = {
      id: Date.now(),
      organization: organization,
      location: location,
      item: item,
      quantity: Number(quantity),
      urgency: urgency
    };

    setRequests([...requests, newRequest]);

    setOrganization("");
    setLocation("");
    setItem("Blankets");
    setQuantity("");
    setUrgency("Medium");
  }

  return (
    <div className="app">

      <header className="header">
        <h1>Blanket Run ❄️</h1>
        <p>Winter Relief Coordination Platform</p>
      </header>

      <main className="container">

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

            <button type="submit">
              Submit Request
            </button>

          </form>
        </section>

        <section className="requests-section">
          <h2>Winter Relief Requests</h2>

          <div className="request-count">
            Total Requests: {requests.length}
          </div>

          {requests.length === 0 ? (
            <p className="empty">
              No requests submitted yet.
            </p>
          ) : (

            requests.map((request) => (
              <div className="request-card" key={request.id}>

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

              </div>
            ))

          )}

        </section>

      </main>

    </div>
  );
}

export default App;
