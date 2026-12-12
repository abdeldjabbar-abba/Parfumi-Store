# Parfumi — Mobile E-Commerce Application

A mobile e-commerce application for browsing and purchasing perfumes, developed as part of the Web and Mobile Development (WMD) module.

## 1. Project Overview

**Parfumi** is a mobile application that allows users to explore perfume products, view product details, search for perfumes, and manage their shopping cart.

The application uses a React Native frontend connected to a Node.js backend through a REST API. Product and user information is stored in a MongoDB database.

The main objective is to provide a functional mobile shopping experience while applying the technologies studied in the WMD module.

## 2. Technologies Used

### Mobile Development
- **React Native:** Building the mobile application interface.
- **Expo:** Simplifying development and testing.
- **TypeScript:** Adding static types and improving code reliability.
- **Expo Router:** Managing navigation between screens.
- **Redux Toolkit:** Managing shared application state.
- **RTK Query:** Handling API requests and caching server data.

### Backend Development
- **Node.js:** Running JavaScript on the server.
- **Express.js:** Building the backend and REST API.
- **MongoDB:** Storing application data.
- **Mongoose:** Defining database schemas and interacting with MongoDB.
- **JWT:** Handling user authentication.
- **bcryptjs:** Hashing and comparing passwords.

## 3. Application Features

### User Features
- Browse perfume products.
- Search and filter products.
- View product details.
- Register and log in.
- Manage the shopping cart.
- Manage user profile and delivery information.
- Access protected application features.

### Administrator Features
- Access administrator functionality.
- Manage perfume products.
- Manage customer information.
- Manage orders.

## 4. Application Architecture

The project follows a Client–Server architecture.

**Mobile Application (Frontend)**

Built with React Native and Expo. It handles the user interface, navigation, application state, and API communication.

**Backend (Server)**

Built with Node.js and Express.js. It receives HTTP requests, processes application logic, handles authentication, and communicates with the database.

**Database**

MongoDB stores application information, including users, products, carts, and other supported resources.

### Communication Flow

1. The user interacts with the mobile application.
2. The frontend sends an HTTP request to the REST API.
3. Express.js receives and processes the request.
4. The backend communicates with MongoDB when necessary.
5. The server returns a JSON response.
6. The mobile application processes the response and updates the interface.

## 5. API Integration

The mobile application communicates with the backend through REST API endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/products` | Retrieve products |
| GET | `/api/products/:id` | Retrieve product details |

Protected requests use JWT authentication through the HTTP Authorization header.

## 6. Authentication and Security

The application uses local authentication with JWT and bcryptjs.

- Passwords are hashed before being stored in MongoDB.
- Login credentials are verified by the backend.
- A signed JWT is generated after successful authentication.
- The mobile application securely stores the authentication token.
- Protected API endpoints verify the token before allowing access.
- Role-based authorization separates customer and administrator permissions.

## 7. Code Organization

The project separates the mobile application and backend responsibilities.

### Mobile Application

- `app/` — Screens and navigation.
- `components/` — Reusable interface components.
- `features/` — Application feature logic.
- `services/` — API communication and endpoints.
- `store/` — Redux configuration and state management.
- `hooks/` — Reusable React hooks.
- `theme/` — Colors, typography and design settings.
- `types/` — TypeScript definitions.
- `utils/` — Helper functions.

### Backend

- `config/` — Database and application configuration.
- `routes/` — API endpoint definitions.
- `controllers/` — Request and response handling.
- `services/` — Business logic.
- `models/` — MongoDB schemas and models.
- `middleware/` — Authentication, authorization and error handling.
- `utils/` — Reusable backend utilities.

## 8. Running the Application

### Prerequisites

- Node.js and npm.
- MongoDB connection.
- Expo Go or an Android emulator.
- Visual Studio Code.

### Backend

Start the existing backend using its configured startup command. Make sure MongoDB is connected and the environment variables are configured.

### Mobile Application
```bash
npm install
```

```bash
npx expo start
```

Open the application using Expo Go or an Android emulator.

Make sure the mobile API configuration points to the correct backend address. When using a physical smartphone, use the computer's local network IP address instead of `localhost`.

## 9. Conclusion

Parfumi demonstrates the integration of mobile application development, backend programming, database management, API communication, and authentication.

The project applies the concepts and technologies studied in the Web and Mobile Development module, with an emphasis on understanding how the different parts of a full-stack application work together.