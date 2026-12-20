# ❄️ Blanket Run
### Winter Relief Coordination Platform

**Connecting people in need with people who care.**

Blanket Run is a cloud-based winter relief coordination platform designed to help NGOs, donors, and volunteers work together to distribute essential winter supplies to communities in need.

The platform simplifies the process of collecting winter relief requests, managing donations, matching available supplies, assigning volunteers, and tracking deliveries.

## 🌍 Problem Statement

During winter, many vulnerable communities lack essential supplies such as blankets, jackets, sweaters, and warm clothing.

Relief efforts often face challenges such as:
- Difficulty identifying communities in need.
- Lack of coordination between NGOs and donors.
- Poor visibility of available donation stock.
- Challenges in tracking volunteers and deliveries.
- Limited transparency in relief distribution.

## 💡 Our Solution

Blanket Run provides a centralized platform that connects NGOs, donors, and volunteers through a coordinated winter relief workflow.

It helps ensure that available winter supplies can be matched with requests and tracked until delivery.

## ✨ Key Features

### 1. NGO Relief Requests
- NGOs can submit winter relief requirements.
- Specify location, item, quantity, and urgency.
- Track request allocation status.

### 2. Donor Management
- Donors can contribute winter supplies.
- View available donations and remaining stock.
- Track donation availability.

### 3. Smart Donation Matching
- Matches donations with NGO requests using item and location.
- Calculates available supply and remaining shortage.
- Supports partial and complete allocation.

### 4. Donation Allocation
- Allocates available donations to pending requests.
- Updates donation stock.
- Records allocation details using DynamoDB transactions.

### 5. Volunteer Management
- Assign volunteers to allocated requests.
- Store volunteer contact details.
- Track assigned deliveries.

### 6. Delivery Tracking
- Track delivery progress:
  - Assigned
  - Picked Up
  - Delivered

### 7. Delivery Proof
- Volunteers can submit delivery proof notes.
- Track proof submission status.

## 🛠️ Technology Stack

**Frontend**
- React.js
- JavaScript
- HTML
- CSS
- Vite

**Backend and Cloud**
- AWS Lambda
- Amazon API Gateway
- Amazon DynamoDB
- AWS Amplify Hosting

**Development Tools**
- Visual Studio Code
- Git
- GitHub
- npm

## ☁️ AWS Architecture

Blanket Run uses AWS serverless services.

- **AWS Amplify:** Hosts the React frontend.
- **Amazon API Gateway:** Exposes backend REST API endpoints.
- **AWS Lambda:** Handles requests, donations, allocations, volunteer assignments, and delivery updates.
- **Amazon DynamoDB:** Stores NGO requests, donations, allocations, and delivery records.

### Application Workflow

NGO Request → Donor Contribution → Smart Matching → Donation Allocation → Volunteer Assignment → Delivery Tracking → Delivery Proof

## 🔗 Project Links

- **Live Website:** https://blanket-run-ksrusi.amplify.app
- **GitHub Repository:** https://github.com/Krushnai373/blanket-run

## 🚀 Run Locally

### Prerequisites
- Node.js
- npm
- Git

### Installation

```bash
git clone https://github.com/Krushnai373/blanket-run.git
```

```bash
cd blanket-run
```

```bash
npm install
```

### Start Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

### Production Build

```bash
npm run build
```

## 🔮 Future Enhancements

- NGO and donor authentication.
- Verified NGO registration.
- Image-based delivery proof uploads.
- Real-time delivery notifications.
- Interactive relief distribution maps.
- AI-powered demand forecasting.
- Multilingual support.

## ⚠️ Current Prototype Limitations

- The current prototype does not include user authentication or verified NGO accounts.
- Delivery proof is submitted as a text note, not an independently verified photograph.
- Donation matching currently uses exact item and location matching.

## ❤️ Our Mission

To make winter relief distribution more organized, transparent, and accessible by connecting communities in need with people willing to help.

**Every blanket matters. Every contribution counts.**

---

*Built with ❤️ for AWS Winter Hacks 2026.*