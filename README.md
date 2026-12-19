# Korean Dewdrop Server

**Korean Dewdrop Server** is the backend service for the Korean Dewdrop e-commerce platform. It provides server-side functionality and API infrastructure using Node.js, Express.js, and MongoDB.

The project integrates authentication, cloud-based media management, and cookie handling to support the application's backend operations.

## Live Server

🌐 **API Base URL:**  
https://yafaa-hop-server.vercel.app/

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js 5 | Backend framework |
| MongoDB | Database management |
| JSON Web Token (JWT) | Token-based authentication |
| Cloudinary | Cloud media storage |
| Multer | File upload handling |
| Multer Storage Cloudinary | Cloudinary file storage integration |
| Cookie Parser | Cookie handling |
| CORS | Cross-origin resource sharing |
| Dotenv | Environment configuration |

## Key Backend Capabilities

- RESTful API infrastructure for an e-commerce application.
- MongoDB database integration.
- JWT-based authentication support.
- Cookie parsing and management.
- Cloudinary integration for media storage.
- File upload handling with Multer.
- Environment-based configuration for sensitive credentials.
- Cross-origin request handling.
- Deployment on Vercel.

## Getting Started

Follow these instructions to run the server locally.

### 1. Clone the Repository

```bash
git clone https://github.com/Moez1913/koreanDewdrop_server.git
```

### 2. Navigate to the Project

```bash
cd koreanDewdrop_server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Environment Configuration

Create a `.env` file in the root directory.

Add the environment variables required by your application:

```env
PORT=5000
DB_USER=your_mongodb_username
DB_PASS=your_mongodb_password
JWT_SECRET=your_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

**Important:** Use the exact variable names expected by your source code. Never commit your `.env` file or expose secret credentials publicly.

### 5. Run the Server

```bash
npm start
```

The server will start using the configured port.

## Deployment

The backend is deployed on **Vercel**.

Live endpoint: https://yafaa-hop-server.vercel.app/

## Repository

GitHub: https://github.com/Moez1913/koreanDewdrop_server

## Author

**Md. Moez Uddin**

GitHub: [@Moez1913](https://github.com/Moez1913)

---

If you find this project interesting, feel free to explore the repository.

⭐ Thanks for visiting!
